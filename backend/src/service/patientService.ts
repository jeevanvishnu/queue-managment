import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { Patient } from "../models/patientModel.js";
import {
  type UpdatePatientData,
  deletePatientById,
  findPatientById,
  findPatientByNameAndPhone,
  findPatients,
  updatePatientById,
} from "../repositories/patientRepository.js";

const UAE_MOBILE_REGEX = /^\+9715\d{8}$/;

/**
 * Normalizes a mobile number by trimming and removing whitespace.
 */
export function normalizePhone(phone: string): string {
  return phone.trim().replace(/\s+/g, "");
}

/**
 * Validates that a phone number is a UAE mobile number (+971 followed by 5 and 8 digits).
 */
export function isValidUaeMobile(phone: string): boolean {
  return UAE_MOBILE_REGEX.test(normalizePhone(phone));
}

export interface RegisteredPatientsListDto {
  totalCount: number;
  patients: Patient[];
}

export interface UpdateRegisteredPatientInput {
  patientName?: string;
  phone?: string;
  visitCount?: number;
}

/**
 * Lists all registered patients with optional search by name or phone.
 */
export async function getRegisteredPatients(
  search?: string,
): Promise<RegisteredPatientsListDto> {
  const rows = await findPatients({ search });
  return {
    totalCount: rows.length,
    patients: rows,
  };
}

/**
 * Updates a registered patient's name, phone, or visit count and broadcasts patients:updated.
 */
export async function updateRegisteredPatient(
  id: string,
  input: UpdateRegisteredPatientInput,
): Promise<Patient> {
  const existing = await findPatientById(id);
  if (!existing) {
    throw new AppError(404, `Patient not found: ${id}`);
  }

  const nextName =
    input.patientName !== undefined
      ? input.patientName.trim()
      : existing.patientName;
  const nextPhone =
    input.phone !== undefined ? normalizePhone(input.phone) : existing.phone;

  if (
    nextName.toLowerCase() !== existing.patientName.trim().toLowerCase() ||
    nextPhone !== existing.phone
  ) {
    const conflict = await findPatientByNameAndPhone(nextName, nextPhone);
    if (conflict && conflict.id !== id) {
      throw new AppError(
        409,
        "Another patient with this name and mobile number already exists.",
      );
    }
  }

  const updates: UpdatePatientData = {
    ...(input.patientName !== undefined ? { patientName: nextName } : {}),
    ...(input.phone !== undefined ? { phone: nextPhone } : {}),
    ...(input.visitCount !== undefined ? { visitCount: input.visitCount } : {}),
  };

  const updated = await updatePatientById(id, updates);
  if (!updated) {
    throw new AppError(404, `Patient not found: ${id}`);
  }

  broadcastEvent("patients:updated", {
    action: "updated",
    patientId: updated.id,
  });

  return updated;
}

/**
 * Deletes a registered patient record and broadcasts patients:updated.
 */
export async function deleteRegisteredPatient(id: string): Promise<Patient> {
  const deleted = await deletePatientById(id);
  if (!deleted) {
    throw new AppError(404, `Patient not found: ${id}`);
  }

  broadcastEvent("patients:updated", {
    action: "deleted",
    patientId: deleted.id,
  });

  return deleted;
}
