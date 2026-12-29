import { getUaeOperationalDate } from "../config/uaeTime.js";
import type { Token, VisitType } from "../models/tokenModel.js";
import {
  countTokensSentToVitalSigns,
  findReceptionTokensFifo,
} from "../repositories/receptionRepository.js";

export type ReceptionQueueFilter = "All" | VisitType;

export interface ReceptionSummaryResult {
  waitingAtReception: number;
  nowCalling: string | null;
  sentToVitalSigns: number;
}

export interface ReceptionQueueItem extends Token {
  waitMinutes: number;
}

export interface ReceptionQueueResult {
  tokens: ReceptionQueueItem[];
  appointmentWaitingCount: number;
}

function computeElapsedMinutes(from: Date, now: Date): number {
  return Math.max(0, Math.round((now.getTime() - from.getTime()) / 60000));
}

/**
 * Returns Receptionist Console KPI summary.
 */
export async function getReceptionSummary(): Promise<ReceptionSummaryResult> {
  const today = getUaeOperationalDate();
  const [receptionTokens, sentToVitalSigns] = await Promise.all([
    findReceptionTokensFifo(today),
    countTokensSentToVitalSigns(today),
  ]);

  const activeCall = receptionTokens.find(
    (token) => token.status === "In Progress",
  );
  const waitingAtReception = receptionTokens.filter(
    (token) => token.status !== "In Progress",
  ).length;

  return {
    waitingAtReception,
    nowCalling: activeCall?.tokenNumber ?? null,
    sentToVitalSigns,
  };
}

/**
 * Returns Reception queue ordered FIFO with optional visitType filter and appointmentWaitingCount.
 */
export async function getReceptionQueue(
  visitType?: ReceptionQueueFilter,
): Promise<ReceptionQueueResult> {
  const today = getUaeOperationalDate();
  const receptionTokens = await findReceptionTokensFifo(today);
  const now = new Date();

  const appointmentWaitingCount = receptionTokens.filter(
    (token) =>
      token.visitType === "Appointment" && token.status !== "In Progress",
  ).length;

  const filteredTokens =
    visitType && visitType !== "All"
      ? receptionTokens.filter((token) => token.visitType === visitType)
      : receptionTokens;

  const items: ReceptionQueueItem[] = filteredTokens.map((token) => ({
    ...token,
    waitMinutes: computeElapsedMinutes(token.stageUpdatedAt, now),
  }));

  return {
    tokens: items,
    appointmentWaitingCount,
  };
}
