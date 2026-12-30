import {
  assertWithinUaeWorkingHours,
  getUaeOperationalDate,
} from "../config/uaeTime.js";
import { broadcastEvent, type TokenEventPayload } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type {
  NewToken,
  Token,
  TokenStage,
  TokenStatus,
  VisitType,
} from "../models/tokenModel.js";
import {
  findDoctorById,
  updateDoctorById,
} from "../repositories/doctorRepository.js";
import { formatDoctorFullName } from "./doctorService.js";
import {
  createToken,
  deleteTokenById,
  findInProgressTokensByScope,
  findTokenById,
  findTokenByNumberAndDate,
  findTokenNumbersByPrefixAndDate,
  updateAssignedToForStageStation,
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

export interface CreateReportTokenInput {
  patientName: string;
  doctorId: string;
  comments?: string | null;
  visitType?: VisitType;
}

export interface CreateRevisitTokenInput {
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
  patientId?: string | null;
  doctorId?: string | null;
}

export interface UpdateTokenStageInput {
  stage: TokenStage;
  status?: TokenStatus;
  assignedTo?: string;
  doctorId?: string | null;
}

export interface TransferTokenInput {
  doctorId: string;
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

const MAX_TOKEN_INSERT_ATTEMPTS = 5;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getNextSequenceNumber(
  prefix: string,
  existingNumbers: string[],
): number {
  const pattern = new RegExp(`^${escapeRegex(prefix)}(\\d+)$`);
  let maxSequence = 0;

  for (const tokenNumber of existingNumbers) {
    const match = pattern.exec(tokenNumber);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxSequence) {
        maxSequence = parsed;
      }
    }
  }

  return maxSequence + 1;
}

function formatTokenNumber(prefix: string, sequence: number): string {
  return `${prefix}${String(sequence).padStart(2, "0")}`;
}

function isUniqueConstraintError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const errRecord = error as { code?: unknown; cause?: { code?: unknown } };
  return errRecord.code === "23505" || errRecord.cause?.code === "23505";
}

async function createUniqueTokenForDay(
  prefix: string,
  buildPayload: (tokenNumber: string, tokenDate: string) => NewToken,
): Promise<Token> {
  const now = new Date();
  assertWithinUaeWorkingHours(now);
  const tokenDate = getUaeOperationalDate(now);

  for (let attempt = 0; attempt < MAX_TOKEN_INSERT_ATTEMPTS; attempt += 1) {
    const existingNumbers = await findTokenNumbersByPrefixAndDate(
      prefix,
      tokenDate,
    );
    const nextSequence =
      getNextSequenceNumber(prefix, existingNumbers) + attempt;
    const tokenNumber = formatTokenNumber(prefix, nextSequence);

    const duplicate = await findTokenByNumberAndDate(tokenNumber, tokenDate);
    if (duplicate) {
      continue;
    }

    try {
      return await createToken(buildPayload(tokenNumber, tokenDate));
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        continue;
      }
      throw error;
    }
  }

  throw new AppError(
    409,
    "Unable to allocate a unique token number; please retry",
  );
}

/**
 * Creates a new Walk-in or Appointment token and broadcasts token:created.
 */
export async function createNewToken(input: CreateTokenInput): Promise<Token> {
  let prefix = "VT";
  if (input.doctorId) {
    const doctor = await findDoctorById(input.doctorId);
    if (!doctor) {
      throw new AppError(404, `Doctor not found: ${input.doctorId}`);
    }
    prefix = doctor.tokenPrefix;
  }

  const created = await createUniqueTokenForDay(
    prefix,
    (tokenNumber, tokenDate) => ({
      tokenNumber,
      tokenDate,
      patientName: input.patientName.trim(),
      patientMeta: input.patientMeta?.trim() || null,
      visitType: input.visitType,
      stage: "Reception",
      status: "Waiting",
      assignedTo: input.assignedTo?.trim() || "Reception Desk 1",
      doctorId: input.doctorId ?? null,
      slotDate: input.slotDate ?? null,
      slotTime: input.slotTime ?? null,
    }),
  );

  broadcastEvent("token:created", toTokenEventPayload(created));

  return created;
}

async function createReceptionStageToken(
  prefix: "CR" | "KS",
  input: CreateReceptionTokenInput,
): Promise<Token> {
  const visitType: VisitType = input.visitType ?? "Walk-in";

  const created = await createUniqueTokenForDay(
    prefix,
    (tokenNumber, tokenDate) => ({
      tokenNumber,
      tokenDate,
      patientName: input.patientName.trim(),
      patientMeta: input.comments?.trim() || null,
      visitType,
      stage: "Reception",
      status: "Waiting",
      assignedTo: "Reception Desk 1",
      doctorId: input.doctorId ?? null,
      patientId: input.patientId ?? null,
      slotDate: input.slotDate ?? null,
      slotTime: input.slotTime ?? null,
    }),
  );

  broadcastEvent("token:created", toTokenEventPayload(created));

  return created;
}

/**
 * Creates a new token directly in the Reception stage (`CR01`, ...) and broadcasts token:created.
 */
export async function createNewReceptionToken(
  input: CreateReceptionTokenInput,
): Promise<Token> {
  return createReceptionStageToken("CR", input);
}

/**
 * Creates a new self-service kiosk token in the Reception stage (`KS01`, ...) and broadcasts token:created.
 */
export async function createNewKioskToken(
  input: CreateReceptionTokenInput,
): Promise<Token> {
  return createReceptionStageToken("KS", input);
}

/**
 * Creates a new token directly in the Vital Signs stage and broadcasts token:created.
 */
export async function createNewVitalToken(
  input: CreateVitalTokenInput,
): Promise<Token> {
  let prefix = "VT";
  if (input.doctorId) {
    const doctor = await findDoctorById(input.doctorId);
    if (!doctor) {
      throw new AppError(404, `Doctor not found: ${input.doctorId}`);
    }
    prefix = doctor.tokenPrefix;
  }

  const visitType: VisitType = input.visitType ?? "Walk-in";

  const created = await createUniqueTokenForDay(
    prefix,
    (tokenNumber, tokenDate) => ({
      tokenNumber,
      tokenDate,
      patientName: input.patientName.trim(),
      patientMeta: input.comments?.trim() || null,
      visitType,
      stage: "Vital Signs",
      status: "Waiting",
      assignedTo: "Vital Signs Bay 1",
      doctorId: input.doctorId ?? null,
      slotDate: null,
      slotTime: null,
    }),
  );

  broadcastEvent("token:created", toTokenEventPayload(created));

  return created;
}

/**
 * Creates a new Report token directly in Consultation for the selected doctor and broadcasts token:created.
 */
export async function createNewReportToken(
  input: CreateReportTokenInput,
): Promise<Token> {
  const doctor = await findDoctorById(input.doctorId);
  if (!doctor) {
    throw new AppError(404, `Doctor not found: ${input.doctorId}`);
  }

  if (doctor.status === "On Break" || doctor.status === "Offline") {
    throw new AppError(
      400,
      `Cannot assign report token to ${formatDoctorFullName(doctor)} while doctor is ${doctor.status}`,
    );
  }

  const visitType: VisitType = input.visitType ?? "Walk-in";

  const created = await createUniqueTokenForDay(
    "RP",
    (tokenNumber, tokenDate) => ({
      tokenNumber,
      tokenDate,
      patientName: input.patientName.trim(),
      patientMeta: input.comments?.trim() || null,
      visitType,
      stage: "Consultation",
      status: "Waiting",
      assignedTo: formatDoctorFullName(doctor),
      doctorId: doctor.id,
      slotDate: null,
      slotTime: null,
    }),
  );

  broadcastEvent("token:created", toTokenEventPayload(created));

  return created;
}

/**
 * Creates a new Revisit token in Vital Signs so Vitals can assign a doctor later, and broadcasts token:created.
 */
export async function createNewRevisitToken(
  input: CreateRevisitTokenInput,
): Promise<Token> {
  if (input.doctorId) {
    const doctor = await findDoctorById(input.doctorId);
    if (!doctor) {
      throw new AppError(404, `Doctor not found: ${input.doctorId}`);
    }
  }

  const visitType: VisitType = input.visitType ?? "Walk-in";

  const created = await createUniqueTokenForDay(
    "RV",
    (tokenNumber, tokenDate) => ({
      tokenNumber,
      tokenDate,
      patientName: input.patientName.trim(),
      patientMeta: input.comments?.trim() || null,
      visitType,
      stage: "Vital Signs",
      status: "Waiting",
      assignedTo: "Vital Signs Bay 1",
      doctorId: input.doctorId ?? null,
      slotDate: null,
      slotTime: null,
    }),
  );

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
  callerStation?: string,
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

  const trimmedCallerStation = callerStation?.trim();
  const shouldUseCallerStation =
    (existing.stage === "Vital Signs" || existing.stage === "Reception") &&
    Boolean(trimmedCallerStation) &&
    trimmedCallerStation !== "All Stations";

  const effectiveAssignedTo =
    assignedTo !== undefined
      ? assignedTo.trim()
      : shouldUseCallerStation
        ? trimmedCallerStation
        : undefined;

  const updated = await updateTokenStageById(id, {
    status: "In Progress",
    ...(effectiveAssignedTo !== undefined
      ? { assignedTo: effectiveAssignedTo }
      : {}),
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
        name: formatDoctorFullName(updatedDoctor),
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
 * Synchronizes active tokens' assignedTo when a Vitals Nurse or Receptionist station/room is renamed.
 */
export async function syncStageStationTokens(
  stage: TokenStage,
  previousStation: string,
  nextStation: string,
): Promise<void> {
  const trimmedPrev = previousStation.trim();
  const trimmedNext = nextStation.trim();
  if (!trimmedPrev || !trimmedNext || trimmedPrev === trimmedNext) {
    return;
  }

  const updatedTokens = await updateAssignedToForStageStation(
    stage,
    trimmedPrev,
    trimmedNext,
  );

  for (const token of updatedTokens) {
    broadcastEvent("token:status_changed", toTokenEventPayload(token));
  }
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
 * Transfers a token from Vital Signs to Consultation for a selected doctor
 * and broadcasts WebSocket updates.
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

  if (doctor.status === "On Break" || doctor.status === "Offline") {
    throw new AppError(
      400,
      `Cannot transfer token to ${formatDoctorFullName(doctor)} while doctor is ${doctor.status}`,
    );
  }

  const updated = await updateTokenStageById(id, {
    stage: "Consultation",
    status: "Waiting",
    doctorId: doctor.id,
    assignedTo: formatDoctorFullName(doctor),
    stageUpdatedAt: new Date(),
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
 * Completes a consultation token,
 * sets the assigned doctor's status back to Available, and broadcasts WebSocket updates.
 */
export async function completeToken(id: string): Promise<Token> {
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
        name: formatDoctorFullName(updatedDoctor),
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
