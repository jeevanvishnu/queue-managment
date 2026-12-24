import { getUaeOperationalDayBounds } from "../config/uaeTime.js";
import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { Doctor, DoctorStatus } from "../models/doctorModel.js";
import type { Token } from "../models/tokenModel.js";
import {
  countActiveConsultationTokensByDoctor,
  countActiveTokensForDoctor,
  countDoctorCompletedToday,
  countDoctorsByStatus,
  createDoctor,
  deleteDoctorById,
  findAllDoctorTokenPrefixes,
  findDoctorById,
  findDoctorByLinkedUserId,
  findDoctorConsultationTokensFifo,
  findDoctors,
  updateDoctorById,
  type DoctorListFilters,
} from "../repositories/doctorRepository.js";
import { findUserById } from "../repositories/userRepository.js";

export interface DoctorSummary {
  totalDoctors: number;
  availableNow: number;
  inConsultation: number;
  onBreakOrOffline: number;
}

export interface DoctorWithQueueLoad extends Doctor {
  queueLoad: number;
}

export interface ListDoctorsResult {
  summary: DoctorSummary;
  doctors: DoctorWithQueueLoad[];
}

export interface DoctorConsoleTokenItem extends Token {
  waitMinutes: number;
}

export interface DoctorConsoleResult {
  doctor: Doctor;
  kpis: {
    myWaitingQueue: number;
    currentPatientToken: string | null;
    completedToday: number;
  };
  currentPatient: DoctorConsoleTokenItem | null;
  waitingQueue: DoctorConsoleTokenItem[];
}

export interface CreateDoctorInput {
  firstName: string;
  lastName: string;
  qualification: string;
  specialty: string;
  room: string;
  shiftHours: string;
  status?: DoctorStatus;
  linkedUserId?: string | null;
}

export interface UpdateDoctorInput {
  firstName?: string;
  lastName?: string;
  qualification?: string;
  specialty?: string;
  room?: string;
  shiftHours?: string;
  status?: DoctorStatus;
  linkedUserId?: string | null;
}

export function formatDoctorFullName(doctor: {
  firstName: string;
  lastName: string;
}): string {
  return `${doctor.firstName} ${doctor.lastName}`.trim();
}

export function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstName: "Doctor", lastName: "" };
  }
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

const RESERVED_TOKEN_PREFIXES = new Set(["CR", "VT", "KS"]);

/**
 * Generates a unique uppercase token prefix from a doctor's name (e.g., JV, JAV).
 */
export async function generateUniqueDoctorTokenPrefix(
  name: string,
  excludeDoctorId?: string,
): Promise<string> {
  const existingPrefixes = await findAllDoctorTokenPrefixes(excludeDoctorId);
  const taken = new Set<string>([
    ...RESERVED_TOKEN_PREFIXES,
    ...existingPrefixes.map((p) => p.toUpperCase()),
  ]);

  const cleaned = name
    .trim()
    .replace(/^dr\.?\s+/i, "")
    .split(/\s+/)
    .map((part) => part.replace(/[^a-zA-Z0-9]/g, "").toUpperCase())
    .filter((part) => part.length > 0);

  const candidates: string[] = [];

  if (cleaned.length >= 2) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    const lastInitial = last[0];

    for (let i = 1; i <= first.length; i += 1) {
      candidates.push(`${first.slice(0, i)}${lastInitial}`.slice(0, 20));
    }
    for (let j = 2; j <= last.length; j += 1) {
      candidates.push(`${first}${last.slice(0, j)}`.slice(0, 20));
    }
  } else if (cleaned.length === 1) {
    const single = cleaned[0];
    const minLen = Math.min(2, single.length);
    for (let i = minLen; i <= single.length; i += 1) {
      candidates.push(single.slice(0, i).slice(0, 20));
    }
  } else {
    candidates.push("DR");
  }

  for (const candidate of candidates) {
    if (!taken.has(candidate)) {
      return candidate;
    }
  }

  const fallbackBase = (candidates[0] ?? "DR").slice(0, 16);
  let suffix = 2;
  while (taken.has(`${fallbackBase}${suffix}`)) {
    suffix += 1;
  }
  return `${fallbackBase}${suffix}`;
}

/**
 * Validates that a linkedUserId points to an existing Doctor user not linked elsewhere.
 */
async function validateLinkedDoctorUser(
  linkedUserId: string,
  excludeDoctorId?: string,
): Promise<void> {
  const user = await findUserById(linkedUserId);
  if (!user) {
    throw new AppError(404, `Linked staff user not found: ${linkedUserId}`);
  }

  if (user.role !== "Doctor") {
    throw new AppError(400, "Linked staff user must have the 'Doctor' role");
  }

  const existingLink = await findDoctorByLinkedUserId(linkedUserId);
  if (existingLink && existingLink.id !== excludeDoctorId) {
    throw new AppError(
      409,
      "This staff user is already linked to another doctor profile",
    );
  }
}

/**
 * Returns summary counts and filtered doctors with live consultation queueLoad.
 */
export async function listDoctors(
  filters: DoctorListFilters,
): Promise<ListDoctorsResult> {
  const [statusCounts, doctorRows, queueLoadRows] = await Promise.all([
    countDoctorsByStatus(),
    findDoctors(filters),
    countActiveConsultationTokensByDoctor(),
  ]);

  const statusMap = new Map<DoctorStatus, number>();
  for (const row of statusCounts) {
    statusMap.set(row.status, row.count);
  }

  const availableNow = statusMap.get("Available") ?? 0;
  const inConsultation = statusMap.get("In Consultation") ?? 0;
  const onBreak = statusMap.get("On Break") ?? 0;
  const offline = statusMap.get("Offline") ?? 0;

  const queueMap = new Map<string, number>();
  for (const row of queueLoadRows) {
    queueMap.set(row.doctorId, row.queueLoad);
  }

  return {
    summary: {
      totalDoctors: availableNow + inConsultation + onBreak + offline,
      availableNow,
      inConsultation,
      onBreakOrOffline: onBreak + offline,
    },
    doctors: doctorRows.map((doctor) => ({
      ...doctor,
      queueLoad: queueMap.get(doctor.id) ?? 0,
    })),
  };
}

/**
 * Creates a new doctor profile.
 */
export async function createDoctorProfile(
  input: CreateDoctorInput,
): Promise<DoctorWithQueueLoad> {
  if (input.linkedUserId) {
    await validateLinkedDoctorUser(input.linkedUserId);
  }

  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const fullName = formatDoctorFullName({ firstName, lastName });
  const tokenPrefix = await generateUniqueDoctorTokenPrefix(fullName);

  const created = await createDoctor({
    firstName,
    lastName,
    qualification: input.qualification.trim(),
    specialty: input.specialty.trim(),
    room: input.room.trim(),
    shiftHours: input.shiftHours.trim(),
    tokenPrefix,
    status: input.status ?? "Available",
    linkedUserId: input.linkedUserId ?? null,
  });

  return {
    ...created,
    queueLoad: 0,
  };
}

/**
 * Updates an existing doctor profile and broadcasts status changes via WebSocket.
 */
export async function updateDoctorProfile(
  id: string,
  input: UpdateDoctorInput,
): Promise<Doctor> {
  const existing = await findDoctorById(id);
  if (!existing) {
    throw new AppError(404, `Doctor not found: ${id}`);
  }

  if (input.linkedUserId) {
    await validateLinkedDoctorUser(input.linkedUserId, id);
  }

  const nextFirstName =
    input.firstName !== undefined
      ? input.firstName.trim()
      : existing.firstName;
  const nextLastName =
    input.lastName !== undefined ? input.lastName.trim() : existing.lastName;
  const prevFullName = formatDoctorFullName(existing);
  const nextFullName = formatDoctorFullName({
    firstName: nextFirstName,
    lastName: nextLastName,
  });
  const nextTokenPrefix =
    nextFullName !== prevFullName
      ? await generateUniqueDoctorTokenPrefix(nextFullName, id)
      : undefined;

  const updated = await updateDoctorById(id, {
    ...(input.firstName !== undefined ? { firstName: nextFirstName } : {}),
    ...(input.lastName !== undefined ? { lastName: nextLastName } : {}),
    ...(nextTokenPrefix !== undefined ? { tokenPrefix: nextTokenPrefix } : {}),
    ...(input.qualification !== undefined
      ? { qualification: input.qualification.trim() }
      : {}),
    ...(input.specialty !== undefined
      ? { specialty: input.specialty.trim() }
      : {}),
    ...(input.room !== undefined ? { room: input.room.trim() } : {}),
    ...(input.shiftHours !== undefined
      ? { shiftHours: input.shiftHours.trim() }
      : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.linkedUserId !== undefined
      ? { linkedUserId: input.linkedUserId }
      : {}),
  });

  if (!updated) {
    throw new AppError(404, `Doctor not found: ${id}`);
  }

  if (input.status !== undefined && input.status !== existing.status) {
    broadcastEvent("doctor:status_changed", {
      id: updated.id,
      name: formatDoctorFullName(updated),
      status: updated.status,
      room: updated.room,
    });
  }

  return updated;
}

/**
 * Deletes a doctor profile if they have no active non-completed tokens in queue.
 */
export async function deleteDoctorProfile(id: string): Promise<Doctor> {
  const existing = await findDoctorById(id);
  if (!existing) {
    throw new AppError(404, `Doctor not found: ${id}`);
  }

  const activeTokens = await countActiveTokensForDoctor(id);
  if (activeTokens > 0) {
    throw new AppError(
      409,
      "Cannot delete doctor while active tokens remain in their queue",
    );
  }

  const deleted = await deleteDoctorById(id);
  if (!deleted) {
    throw new AppError(404, `Doctor not found: ${id}`);
  }

  return deleted;
}

function computeElapsedMinutes(from: Date, now: Date): number {
  return Math.max(0, Math.round((now.getTime() - from.getTime()) / 60000));
}

/**
 * Returns Doctor Consultation Console KPIs, active patient token, and FIFO waiting queue.
 */
export async function getDoctorConsole(
  doctorId: string,
): Promise<DoctorConsoleResult> {
  const doctor = await findDoctorById(doctorId);
  if (!doctor) {
    throw new AppError(404, `Doctor not found: ${doctorId}`);
  }

  const now = new Date();
  const { startOfDay: startOfToday, endOfDay: startOfTomorrow } =
    getUaeOperationalDayBounds(now);

  const [consultationTokens, completedToday] = await Promise.all([
    findDoctorConsultationTokensFifo(doctorId),
    countDoctorCompletedToday(doctorId, startOfToday, startOfTomorrow),
  ]);

  const withWaitMinutes: DoctorConsoleTokenItem[] = consultationTokens.map(
    (token) => ({
      ...token,
      waitMinutes: computeElapsedMinutes(token.stageUpdatedAt, now),
    }),
  );

  const currentPatient =
    withWaitMinutes.find((token) => token.status === "In Progress") ?? null;
  const waitingQueue = withWaitMinutes.filter(
    (token) => token.status !== "In Progress",
  );

  return {
    doctor,
    kpis: {
      myWaitingQueue: waitingQueue.length,
      currentPatientToken: currentPatient?.tokenNumber ?? null,
      completedToday,
    },
    currentPatient,
    waitingQueue,
  };
}
