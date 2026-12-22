import { broadcastEvent, type TokenEventPayload } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type {
  Token,
  TokenStage,
  TokenStatus,
  TokenVitals,
  VisitType,
} from "../models/tokenModel.js";
import { findDoctorById } from "../repositories/doctorRepository.js";
import {
  countTodayTokensByVisitType,
  createToken,
  findTokenById,
  updateTokenStageById,
} from "../repositories/tokenRepository.js";

export interface CreateTokenInput {
  patientName: string;
  patientMeta?: string;
  visitType: VisitType;
  assignedTo?: string;
  doctorId?: string | null;
  slotDate?: string | null;
  slotTime?: string | null;
}

export interface UpdateTokenStageInput {
  stage: TokenStage;
  status?: TokenStatus;
  assignedTo?: string;
  doctorId?: string | null;
  vitals?: TokenVitals | null;
  consultationNotes?: string | null;
}

function toTokenEventPayload(token: Token): TokenEventPayload {
  return {
    id: token.id,
    tokenNumber: token.tokenNumber,
    patientName: token.patientName,
    visitType: token.visitType,
    stage: token.stage,
    status: token.status,
    assignedTo: token.assignedTo,
    doctorId: token.doctorId,
    stageUpdatedAt: token.stageUpdatedAt,
    completedAt: token.completedAt,
  };
}

function formatTokenNumber(visitType: VisitType, todayCount: number): string {
  if (visitType === "Walk-in") {
    return `W-${100 + todayCount + 1}`;
  }
  return `A-${String(todayCount + 1).padStart(3, "0")}`;
}

/**
 * Creates a new Walk-in or Appointment token and broadcasts token:created.
 */
export async function createNewToken(input: CreateTokenInput): Promise<Token> {
  if (input.doctorId) {
    const doctor = await findDoctorById(input.doctorId);
    if (!doctor) {
      throw new AppError(404, `Doctor not found: ${input.doctorId}`);
    }
  }

  const todayCount = await countTodayTokensByVisitType(input.visitType);
  const tokenNumber = formatTokenNumber(input.visitType, todayCount);

  const created = await createToken({
    tokenNumber,
    patientName: input.patientName.trim(),
    patientMeta: input.patientMeta?.trim() || "—",
    visitType: input.visitType,
    stage: "Reception",
    status: "Waiting",
    assignedTo: input.assignedTo?.trim() || "Reception Desk 1",
    doctorId: input.doctorId ?? null,
    slotDate: input.slotDate ?? null,
    slotTime: input.slotTime ?? null,
  });

  broadcastEvent("token:created", toTokenEventPayload(created));

  return created;
}

/**
 * Advances or updates a token's stage and broadcasts real-time updates.
 */
export async function updateTokenStage(
  id: string,
  input: UpdateTokenStageInput,
): Promise<Token> {
  const existing = await findTokenById(id);
  if (!existing) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (input.doctorId) {
    const doctor = await findDoctorById(input.doctorId);
    if (!doctor) {
      throw new AppError(404, `Doctor not found: ${input.doctorId}`);
    }
  }

  const isCompleted = input.stage === "Completed";
  const nextStatus: TokenStatus = isCompleted
    ? "Completed"
    : (input.status ??
      (existing.status === "Completed" ? "Waiting" : existing.status));

  const updated = await updateTokenStageById(id, {
    stage: input.stage,
    status: nextStatus,
    stageUpdatedAt: new Date(),
    completedAt: isCompleted ? new Date() : null,
    ...(input.assignedTo !== undefined
      ? { assignedTo: input.assignedTo.trim() }
      : {}),
    ...(input.doctorId !== undefined ? { doctorId: input.doctorId } : {}),
    ...(input.vitals !== undefined ? { vitals: input.vitals } : {}),
    ...(input.consultationNotes !== undefined
      ? { consultationNotes: input.consultationNotes }
      : {}),
  });

  if (!updated) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  const eventPayload = toTokenEventPayload(updated);
  broadcastEvent("token:stage_changed", eventPayload);

  if (updated.status !== existing.status) {
    broadcastEvent("token:status_changed", eventPayload);
  }

  return updated;
}
