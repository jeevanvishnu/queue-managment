import bcrypt from "bcrypt";
import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { Doctor, DoctorStatus } from "../models/doctorModel.js";
import type { UserRole, UserStatus } from "../models/userModel.js";
import {
  createLinkedDoctor,
  createUser,
  findDoctorByLinkedUserId,
  findUserByEmail,
  findUserById,
  findUsers,
  updateLinkedDoctorById,
  updateUserById,
  type SafeUser,
  type UserListFilters,
} from "../repositories/userRepository.js";

const BCRYPT_SALT_ROUNDS = 10;

export interface CreateStaffUserInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  assignedStation: string;
  status?: UserStatus;
}

export interface UpdateStaffUserInput {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  role?: UserRole;
  assignedStation?: string;
  status?: UserStatus;
}

/**
 * Synchronizes a Doctor staff user with their linked doctors profile.
 */
async function syncLinkedDoctor(user: SafeUser): Promise<Doctor | null> {
  if (user.role !== "Doctor") {
    return null;
  }

  const existingDoctor = await findDoctorByLinkedUserId(user.id);
  const targetStatus: DoctorStatus =
    user.status === "Disabled" ? "Offline" : "Available";

  if (!existingDoctor) {
    return createLinkedDoctor({
      name: user.name,
      qualification: "MD",
      specialty: "General Medicine",
      room: user.assignedStation,
      shiftHours: "09:00 – 17:00",
      status: targetStatus,
      linkedUserId: user.id,
    });
  }

  const doctorUpdates: {
    name: string;
    room: string;
    status?: DoctorStatus;
  } = {
    name: user.name,
    room: user.assignedStation,
  };

  if (user.status === "Disabled") {
    doctorUpdates.status = "Offline";
  } else if (existingDoctor.status === "Offline") {
    doctorUpdates.status = "Available";
  }

  return updateLinkedDoctorById(existingDoctor.id, doctorUpdates);
}

/**
 * Lists staff users with optional role, status, and search filters.
 */
export async function listUsers(filters: UserListFilters): Promise<SafeUser[]> {
  return findUsers(filters);
}

/**
 * Creates a new staff user, hashes their password, and syncs a linked doctor if role is Doctor.
 */
export async function createStaffUser(
  input: CreateStaffUserInput,
): Promise<SafeUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw new AppError(409, "A staff user with this email already exists");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const created = await createUser({
    name: input.name.trim(),
    email: normalizedEmail,
    phone: input.phone?.trim() || "—",
    passwordHash,
    role: input.role,
    assignedStation: input.assignedStation.trim(),
    status: input.status ?? "Active",
  });

  await syncLinkedDoctor(created);

  return created;
}

/**
 * Updates a staff user and synchronizes any linked doctor profile.
 */
export async function updateStaffUser(
  id: string,
  input: UpdateStaffUserInput,
): Promise<SafeUser> {
  const existing = await findUserById(id);
  if (!existing) {
    throw new AppError(404, `Staff user not found: ${id}`);
  }

  let normalizedEmail: string | undefined;
  if (input.email !== undefined) {
    normalizedEmail = input.email.trim().toLowerCase();
    if (normalizedEmail !== existing.email) {
      const duplicate = await findUserByEmail(normalizedEmail);
      if (duplicate) {
        throw new AppError(409, "A staff user with this email already exists");
      }
    }
  }

  const passwordHash =
    input.password !== undefined
      ? await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS)
      : undefined;

  const updated = await updateUserById(id, {
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
    ...(input.phone !== undefined ? { phone: input.phone.trim() || "—" } : {}),
    ...(passwordHash !== undefined ? { passwordHash } : {}),
    ...(input.role !== undefined ? { role: input.role } : {}),
    ...(input.assignedStation !== undefined
      ? { assignedStation: input.assignedStation.trim() }
      : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
  });

  if (!updated) {
    throw new AppError(404, `Staff user not found: ${id}`);
  }

  const syncedDoctor = await syncLinkedDoctor(updated);
  if (syncedDoctor && input.status !== undefined) {
    broadcastEvent("doctor:status_changed", {
      id: syncedDoctor.id,
      name: syncedDoctor.name,
      status: syncedDoctor.status,
      room: syncedDoctor.room,
    });
  }

  return updated;
}

/**
 * Updates a staff user's Active/Disabled status and syncs linked doctor availability.
 */
export async function updateStaffUserStatus(
  id: string,
  status: UserStatus,
): Promise<SafeUser> {
  const existing = await findUserById(id);
  if (!existing) {
    throw new AppError(404, `Staff user not found: ${id}`);
  }

  const updated = await updateUserById(id, { status });
  if (!updated) {
    throw new AppError(404, `Staff user not found: ${id}`);
  }

  if (updated.role === "Doctor") {
    const linkedDoctor = await findDoctorByLinkedUserId(updated.id);
    if (linkedDoctor) {
      const doctorStatus: DoctorStatus =
        status === "Disabled" ? "Offline" : "Available";
      const updatedDoctor = await updateLinkedDoctorById(linkedDoctor.id, {
        status: doctorStatus,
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
  }

  return updated;
}
