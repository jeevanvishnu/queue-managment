import { getUaeOperationalDayBounds } from "../config/uaeTime.js";
import type { Token, TokenStage } from "../models/tokenModel.js";
import {
  findActivePendingTokens,
  findDashboardTokens,
  findTokensIssuedInRange,
  type DashboardTokenFilters,
} from "../repositories/dashboardRepository.js";
import { findDoctors } from "../repositories/doctorRepository.js";
import { formatDoctorFullName } from "./doctorService.js";

const STATION_CAPACITY = 10;
const DOCTOR_CAPACITY = 6;

export interface BottleneckRow {
  station: string;
  stage: Exclude<TokenStage, "Completed">;
  doctorId: string | null;
  waitingCount: number;
  avgWaitMinutes: number;
  oldestPendingToken: string | null;
  loadPct: number;
}

export type SlaStatus = "On Track" | "At Risk" | "Breached";

export interface DashboardSummaryResult {
  totalTokensToday: {
    count: number;
    deltaPctVsYesterday: number;
  };
  walkInTokens: {
    count: number;
    sharePct: number;
  };
  appointmentTokens: {
    count: number;
    sharePct: number;
  };
  currentlyPending: {
    count: number;
    avgWaitMinutes: number;
    slaStatus: SlaStatus;
  };
  stageCounts: Record<TokenStage, number>;
}

export interface DashboardTokenItem extends Token {
  waitMinutes: number;
}

function computeElapsedMinutes(from: Date, now: Date): number {
  return Math.max(0, Math.round((now.getTime() - from.getTime()) / 60000));
}

function computeSlaStatus(avgWaitMinutes: number): SlaStatus {
  if (avgWaitMinutes <= 15) {
    return "On Track";
  }
  if (avgWaitMinutes <= 30) {
    return "At Risk";
  }
  return "Breached";
}

/**
 * Computes today's admin dashboard KPIs and stage counts.
 */
export async function getDashboardSummary(): Promise<DashboardSummaryResult> {
  const now = new Date();
  const { startOfDay: startOfToday, endOfDay: startOfTomorrow } =
    getUaeOperationalDayBounds(now);

  const startOfYesterday = new Date(
    startOfToday.getTime() - 24 * 60 * 60 * 1000,
  );

  const [todayTokens, yesterdayTokens, pendingTokens] = await Promise.all([
    findTokensIssuedInRange(startOfToday, startOfTomorrow),
    findTokensIssuedInRange(startOfYesterday, startOfToday),
    findActivePendingTokens(),
  ]);

  const totalToday = todayTokens.length;
  const totalYesterday = yesterdayTokens.length;

  const deltaPctVsYesterday =
    totalYesterday === 0
      ? totalToday > 0
        ? 100
        : 0
      : Math.round(((totalToday - totalYesterday) / totalYesterday) * 100);

  let walkInCount = 0;
  let appointmentCount = 0;
  const stageCounts: Record<TokenStage, number> = {
    Reception: 0,
    "Vital Signs": 0,
    Consultation: 0,
    Completed: 0,
  };

  for (const token of todayTokens) {
    if (token.visitType === "Walk-in") {
      walkInCount += 1;
    } else {
      appointmentCount += 1;
    }
    stageCounts[token.stage] += 1;
  }

  const walkInSharePct =
    totalToday === 0 ? 0 : Math.round((walkInCount / totalToday) * 100);
  const appointmentSharePct =
    totalToday === 0 ? 0 : Math.round((appointmentCount / totalToday) * 100);

  const pendingCount = pendingTokens.length;
  const totalWaitMinutes = pendingTokens.reduce(
    (sum, token) => sum + computeElapsedMinutes(token.stageUpdatedAt, now),
    0,
  );
  const avgWaitMinutes =
    pendingCount === 0 ? 0 : Math.round(totalWaitMinutes / pendingCount);

  return {
    totalTokensToday: {
      count: totalToday,
      deltaPctVsYesterday,
    },
    walkInTokens: {
      count: walkInCount,
      sharePct: walkInSharePct,
    },
    appointmentTokens: {
      count: appointmentCount,
      sharePct: appointmentSharePct,
    },
    currentlyPending: {
      count: pendingCount,
      avgWaitMinutes,
      slaStatus: computeSlaStatus(avgWaitMinutes),
    },
    stageCounts,
  };
}

/**
 * Returns filtered live tokens with computed waitMinutes.
 */
export async function getDashboardTokens(
  filters: DashboardTokenFilters,
): Promise<DashboardTokenItem[]> {
  const now = new Date();
  const rows = await findDashboardTokens(filters);

  return rows.map((token) => ({
    ...token,
    waitMinutes:
      token.stage === "Completed" || token.status === "Completed"
        ? 0
        : computeElapsedMinutes(token.stageUpdatedAt, now),
  }));
}

function buildBottleneckRow(
  station: string,
  stage: Exclude<TokenStage, "Completed">,
  doctorId: string | null,
  matchedTokens: Token[],
  capacity: number,
  now: Date,
): BottleneckRow {
  const waitingCount = matchedTokens.length;
  if (waitingCount === 0) {
    return {
      station,
      stage,
      doctorId,
      waitingCount: 0,
      avgWaitMinutes: 0,
      oldestPendingToken: null,
      loadPct: 0,
    };
  }

  let totalWait = 0;
  let oldestToken = matchedTokens[0];

  for (const token of matchedTokens) {
    totalWait += computeElapsedMinutes(token.stageUpdatedAt, now);
    if (token.stageUpdatedAt.getTime() < oldestToken.stageUpdatedAt.getTime()) {
      oldestToken = token;
    }
  }

  return {
    station,
    stage,
    doctorId,
    waitingCount,
    avgWaitMinutes: Math.round(totalWait / waitingCount),
    oldestPendingToken: oldestToken.tokenNumber,
    loadPct: Math.min(100, Math.round((waitingCount / capacity) * 100)),
  };
}

/**
 * Computes bottleneck metrics for Reception, Vital Signs, and each doctor, sorted by waitingCount descending.
 */
export async function getDashboardBottlenecks(): Promise<BottleneckRow[]> {
  const now = new Date();
  const [pendingTokens, allDoctors] = await Promise.all([
    findActivePendingTokens(),
    findDoctors({}),
  ]);

  const receptionTokens = pendingTokens.filter((t) => t.stage === "Reception");
  const vitalsTokens = pendingTokens.filter((t) => t.stage === "Vital Signs");
  const consultationTokens = pendingTokens.filter(
    (t) => t.stage === "Consultation",
  );

  const rows: BottleneckRow[] = [
    buildBottleneckRow(
      "Reception",
      "Reception",
      null,
      receptionTokens,
      STATION_CAPACITY,
      now,
    ),
    buildBottleneckRow(
      "Vital Signs",
      "Vital Signs",
      null,
      vitalsTokens,
      STATION_CAPACITY,
      now,
    ),
    ...allDoctors.map((doctor) =>
      buildBottleneckRow(
        formatDoctorFullName(doctor),
        "Consultation",
        doctor.id,
        consultationTokens.filter((t) => t.doctorId === doctor.id),
        DOCTOR_CAPACITY,
        now,
      ),
    ),
  ];

  return rows.sort(
    (a, b) =>
      b.waitingCount - a.waitingCount || b.avgWaitMinutes - a.avgWaitMinutes,
  );
}
