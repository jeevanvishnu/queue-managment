import { getUaeOperationalDate } from "../config/uaeTime.js";
import type { Token } from "../models/tokenModel.js";
import {
  countTokensForwardedToDoctors,
  findVitalsTokensFifo,
} from "../repositories/vitalsRepository.js";

export interface VitalsSummaryResult {
  waitingForVitals: number;
  inProgress: string | null;
  forwardedToDoctors: number;
}

export interface VitalsQueueItem extends Token {
  waitMinutes: number;
}

export interface VitalsQueueResult {
  tokens: VitalsQueueItem[];
}

function computeElapsedMinutes(from: Date, now: Date): number {
  return Math.max(0, Math.round((now.getTime() - from.getTime()) / 60000));
}

/**
 * Returns Vital Signs Station KPI summary.
 */
export async function getVitalsSummary(): Promise<VitalsSummaryResult> {
  const today = getUaeOperationalDate();
  const [vitalsTokens, forwardedToDoctors] = await Promise.all([
    findVitalsTokensFifo(today),
    countTokensForwardedToDoctors(today),
  ]);

  const activeCall = vitalsTokens.find(
    (token) => token.status === "In Progress",
  );
  const waitingForVitals = vitalsTokens.filter(
    (token) => token.status !== "In Progress",
  ).length;

  return {
    waitingForVitals,
    inProgress: activeCall?.tokenNumber ?? null,
    forwardedToDoctors,
  };
}

/**
 * Returns Vital Signs queue ordered FIFO with computed waitMinutes.
 */
export async function getVitalsQueue(): Promise<VitalsQueueResult> {
  const today = getUaeOperationalDate();
  const vitalsTokens = await findVitalsTokensFifo(today);
  const now = new Date();

  const items: VitalsQueueItem[] = vitalsTokens.map((token) => ({
    ...token,
    waitMinutes: computeElapsedMinutes(token.stageUpdatedAt, now),
  }));

  return {
    tokens: items,
  };
}
