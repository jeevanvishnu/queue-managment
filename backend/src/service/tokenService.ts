import { broadcastEvent, type TokenEventPayload } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type {
  Token,
  TokenStage,
  TokenStatus,
  TokenVitals,
  VisitType,
} from "../models/tokenModel.js";
import {
  findDoctorById,
  updateDoctorById,
} from "../repositories/doctorRepository.js";
import {
  countTodayTokensByVisitType,
  createToken,
  deleteTokenById,
  findInProgressTokensByScope,
  findTokenById,
  updateTokenStageById,
} from "../repositories/tokenRepository.js";

export interface CreateTokenInput {
  patientName: string;
  patientMeta?: string | null;
  visitType: VisitType;
  assignedTo?: string;
  doctorId?: string | null;
  slotDate?: string | null;
  slotTime?: string | null;
}

export interface CreateVitalTokenInput {
  patientName: string;
  comments?: string | null;
  visitType?: VisitType;
  doctorId?: string | null;
}

export interface CreateReceptionTokenInput {
  patientName: string;
  comments?: string | null;
  visitType?: VisitType;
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

export interface TransferTokenInput {
  doctorId: string;
  vitals?: TokenVitals | null;
}

export interface CompleteTokenInput {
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
    patientMeta: input.patientMeta?.trim() || null,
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
 * Creates a new token directly in the Reception stage and broadcasts token:created.
 */
export async function createNewReceptionToken(
  input: CreateReceptionTokenInput,
): Promise<Token> {
  const visitType: VisitType = input.visitType ?? "Walk-in";
  const todayCount = await countTodayTokensByVisitType(visitType);
  const tokenNumber = formatTokenNumber(visitType, todayCount);

  const created = await createToken({
    tokenNumber,
    patientName: input.patientName.trim(),
    patientMeta: input.comments?.trim() || null,
    visitType,
    stage: "Reception",
    status: "Waiting",
    assignedTo: "Reception Desk 1",
    doctorId: null,
    slotDate: input.slotDate ?? null,
    slotTime: input.slotTime ?? null,
  });

  broadcastEvent("token:created", toTokenEventPayload(created));

  return created;
}

/**
 * Creates a new token directly in the Vital Signs stage and broadcasts token:created.
 */
export async function createNewVitalToken(
  input: CreateVitalTokenInput,
): Promise<Token> {
  if (input.doctorId) {
    const doctor = await findDoctorById(input.doctorId);
    if (!doctor) {
      throw new AppError(404, `Doctor not found: ${input.doctorId}`);
    }
  }

  const visitType: VisitType = input.visitType ?? "Walk-in";
  const todayCount = await countTodayTokensByVisitType(visitType);
  const tokenNumber = formatTokenNumber(visitType, todayCount);

  const created = await createToken({
    tokenNumber,
    patientName: input.patientName.trim(),
    patientMeta: input.comments?.trim() || null,
    visitType,
    stage: "Vital Signs",
    status: "Waiting",
    assignedTo: "Vital Signs Bay 1",
    doctorId: input.doctorId ?? null,
    slotDate: null,
    slotTime: null,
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

/**
 * Marks a token as In Progress at its current stage, clears any previous active call
 * in the same stage/doctor scope, syncs doctor status if in Consultation, and broadcasts.
 */
export async function callToken(
  id: string,
  assignedTo?: string,
): Promise<Token> {
  const existing = await findTokenById(id);
  if (!existing) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (existing.stage === "Completed" || existing.status === "Completed") {
    throw new AppError(400, "Cannot call a completed token");
  }

  const activeInProgress = await findInProgressTokensByScope(
    existing.stage,
    existing.doctorId,
  );

  for (const activeToken of activeInProgress) {
    if (activeToken.id === existing.id) {
      continue;
    }

    const resetToken = await updateTokenStageById(activeToken.id, {
      status: "Waiting",
    });

    if (resetToken) {
      broadcastEvent("token:status_changed", toTokenEventPayload(resetToken));
    }
  }

  const updated = await updateTokenStageById(id, {
    status: "In Progress",
    ...(assignedTo !== undefined ? { assignedTo: assignedTo.trim() } : {}),
  });

  if (!updated) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (updated.stage === "Consultation" && updated.doctorId) {
    const updatedDoctor = await updateDoctorById(updated.doctorId, {
      status: "In Consultation",
    });

    if (updatedDoctor) {
      broadcastEvent("doctor:status_changed", {
        id: updatedDoctor.id,
        name: updatedDoctor.name,
        status: updatedDoctor.status,
        room: updatedDoctor.room,
      });
    }
  }

  const eventPayload = toTokenEventPayload(updated);
  broadcastEvent("token:called", eventPayload);

  if (updated.status !== existing.status) {
    broadcastEvent("token:status_changed", eventPayload);
  }

  return updated;
}

/**
 * Broadcasts a WebSocket recall event for TV/audio display without changing token stage or status.
 */
export async function recallToken(id: string): Promise<Token> {
  const existing = await findTokenById(id);
  if (!existing) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (existing.stage === "Completed" || existing.status === "Completed") {
    throw new AppError(400, "Cannot recall a completed token");
  }

  broadcastEvent("token:recalled", toTokenEventPayload(existing));
  return existing;
}

/**
 * Places a token On Hold and broadcasts WebSocket updates.
 */
export async function holdToken(id: string): Promise<Token> {
  const existing = await findTokenById(id);
  if (!existing) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (existing.stage === "Completed" || existing.status === "Completed") {
    throw new AppError(400, "Cannot place a completed token on hold");
  }

  const updated = await updateTokenStageById(id, {
    status: "On Hold",
  });

  if (!updated) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  const eventPayload = toTokenEventPayload(updated);
  broadcastEvent("token:held", eventPayload);

  if (updated.status !== existing.status) {
    broadcastEvent("token:status_changed", eventPayload);
  }

  return updated;
}

/**
 * Deletes/cancels a token from the queue and broadcasts token:deleted.
 */
export async function removeToken(id: string): Promise<Token> {
  const deleted = await deleteTokenById(id);
  if (!deleted) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  broadcastEvent("token:deleted", toTokenEventPayload(deleted));
  return deleted;
}

/**
 * Transfers a token from Vital Signs to Consultation for a selected doctor,
 * optionally saving vitals, and broadcasts WebSocket updates.
 */
export async function transferTokenToDoctor(
  id: string,
  input: TransferTokenInput,
): Promise<Token> {
  const existing = await findTokenById(id);
  if (!existing) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (existing.stage === "Completed" || existing.status === "Completed") {
    throw new AppError(400, "Cannot transfer a completed token");
  }

  const doctor = await findDoctorById(input.doctorId);
  if (!doctor) {
    throw new AppError(404, `Doctor not found: ${input.doctorId}`);
  }

  const updated = await updateTokenStageById(id, {
    stage: "Consultation",
    status: "Waiting",
    doctorId: doctor.id,
    assignedTo: doctor.name,
    stageUpdatedAt: new Date(),
    ...(input.vitals !== undefined ? { vitals: input.vitals } : {}),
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

/**
 * Completes a consultation token, saves optional consultationNotes,
 * sets the assigned doctor's status back to Available, and broadcasts WebSocket updates.
 */
export async function completeToken(
  id: string,
  input: CompleteTokenInput,
): Promise<Token> {
  const existing = await findTokenById(id);
  if (!existing) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (existing.stage === "Completed" || existing.status === "Completed") {
    throw new AppError(400, "Token is already completed");
  }

  const now = new Date();
  const updated = await updateTokenStageById(id, {
    stage: "Completed",
    status: "Completed",
    stageUpdatedAt: now,
    completedAt: now,
    ...(input.consultationNotes !== undefined
      ? { consultationNotes: input.consultationNotes }
      : {}),
  });

  if (!updated) {
    throw new AppError(404, `Token not found: ${id}`);
  }

  if (updated.doctorId) {
    const updatedDoctor = await updateDoctorById(updated.doctorId, {
      status: "Available",
    });

    if (updatedDoctor) {
      broadcastEvent("doctor:status_changed", {
        id: updatedDoctor.id,
        name: updatedDoctor.name,
        status: updatedDoctor.status,
        room: updatedDoctor.room,
      });
    }
  }

  const eventPayload = toTokenEventPayload(updated);
  broadcastEvent("token:completed", eventPayload);
  broadcastEvent("token:stage_changed", eventPayload);
  broadcastEvent("token:status_changed", eventPayload);

  return updated;
}
