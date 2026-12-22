import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { Doctor, DoctorStatus } from "../models/doctorModel.js";
import {
  countActiveConsultationTokensByDoctor,
  countActiveTokensForDoctor,
  countDoctorsByStatus,
  createDoctor,
  deleteDoctorById,
  findDoctorById,
  findDoctorByLinkedUserId,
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

export interface CreateDoctorInput {
  name: string;
  qualification: string;
  specialty: string;
  room: string;
  shiftHours: string;
  status?: DoctorStatus;
  linkedUserId?: string | null;
}

export interface UpdateDoctorInput {
  name?: string;
  qualification?: string;
  specialty?: string;
  room?: string;
  shiftHours?: string;
  status?: DoctorStatus;
  linkedUserId?: string | null;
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

  const created = await createDoctor({
    name: input.name.trim(),
    qualification: input.qualification.trim(),
    specialty: input.specialty.trim(),
    room: input.room.trim(),
    shiftHours: input.shiftHours.trim(),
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

  const updated = await updateDoctorById(id, {
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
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
      name: updated.name,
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
