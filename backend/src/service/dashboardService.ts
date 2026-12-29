import {
  getUaeOperationalDateRange,
  type UaeOperationalPeriod,
} from "../config/uaeTime.js";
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
 * Computes admin dashboard KPIs and stage counts for the requested operational period.
 */
export async function getDashboardSummary(
  period: UaeOperationalPeriod = "today",
): Promise<DashboardSummaryResult> {
  const now = new Date();
  const { startDate, endDate, startAt, endAt, prevStartAt, prevEndAt } =
    getUaeOperationalDateRange(period, now);

  const [periodTokens, previousTokens, pendingTokens] = await Promise.all([
    findTokensIssuedInRange(startAt, endAt),
    findTokensIssuedInRange(prevStartAt, prevEndAt),
    findActivePendingTokens(startDate, endDate),
  ]);

  const totalCurrent = periodTokens.length;
  const totalPrevious = previousTokens.length;

  const deltaPctVsYesterday =
    totalPrevious === 0
      ? totalCurrent > 0
        ? 100
        : 0
      : Math.round(((totalCurrent - totalPrevious) / totalPrevious) * 100);

  let walkInCount = 0;
  let appointmentCount = 0;
  const stageCounts: Record<TokenStage, number> = {
    Reception: 0,
    "Vital Signs": 0,
    Consultation: 0,
    Completed: 0,
  };

  for (const token of periodTokens) {
    if (token.visitType === "Walk-in") {
      walkInCount += 1;
    } else {
      appointmentCount += 1;
    }
    stageCounts[token.stage] += 1;
  }

  const walkInSharePct =
    totalCurrent === 0 ? 0 : Math.round((walkInCount / totalCurrent) * 100);
  const appointmentSharePct =
    totalCurrent === 0 ? 0 : Math.round((appointmentCount / totalCurrent) * 100);

  const pendingCount = pendingTokens.length;
  const totalWaitMinutes = pendingTokens.reduce(
    (sum, token) => sum + computeElapsedMinutes(token.stageUpdatedAt, now),
    0,
  );
  const avgWaitMinutes =
    pendingCount === 0 ? 0 : Math.round(totalWaitMinutes / pendingCount);

  return {
    totalTokensToday: {
      count: totalCurrent,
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
 * Returns filtered live tokens with computed waitMinutes scoped to the requested operational period.
 */
export async function getDashboardTokens(
  filters: DashboardTokenFilters & { period?: UaeOperationalPeriod },
): Promise<DashboardTokenItem[]> {
  const now = new Date();
  const { startDate, endDate } = getUaeOperationalDateRange(
    filters.period ?? "today",
    now,
  );
  const rows = await findDashboardTokens({
    stage: filters.stage,
    visitType: filters.visitType,
    assignedTo: filters.assignedTo,
    startDate,
    endDate,
  });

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
export async function getDashboardBottlenecks(
  period: UaeOperationalPeriod = "today",
): Promise<BottleneckRow[]> {
  const now = new Date();
  const { startDate, endDate } = getUaeOperationalDateRange(period, now);
  const [pendingTokens, allDoctors] = await Promise.all([
    findActivePendingTokens(startDate, endDate),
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
