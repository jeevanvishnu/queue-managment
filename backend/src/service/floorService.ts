import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { FloorAssignment } from "../models/floorModel.js";
import {
  type FindFloorsFilters,
  createFloorRecord,
  deleteFloorRecord,
  findAllFloors,
  findFloorById,
  updateFloorRecord,
} from "../repositories/floorRepository.js";

export interface CreateFloorInput {
  floor: string;
  roomNo?: string;
  specialist: string;
  doctorId?: string | null;
  doctorName: string;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateFloorInput {
  floor?: string;
  roomNo?: string;
  specialist?: string;
  doctorId?: string | null;
  doctorName?: string;
  active?: boolean;
  sortOrder?: number;
}

/**
 * Lists all floor assignments with optional filters.
 */
export async function getAdminFloors(
  filters: FindFloorsFilters = {},
): Promise<FloorAssignment[]> {
  return findAllFloors(filters);
}

/**
 * Creates a new floor assignment and broadcasts floors:updated.
 */
export async function createAdminFloor(
  input: CreateFloorInput,
): Promise<FloorAssignment> {
  const created = await createFloorRecord({
    floor: input.floor.trim(),
    roomNo: input.roomNo?.trim() ?? "",
    specialist: input.specialist.trim(),
    doctorId: input.doctorId ?? null,
    doctorName: input.doctorName.trim(),
    active: input.active ?? true,
    sortOrder: input.sortOrder ?? 0,
  });

  broadcastEvent("floors:updated", {
    action: "created",
    floorId: created.id,
  });

  return created;
}

/**
 * Updates an existing floor assignment and broadcasts floors:updated.
 */
export async function updateAdminFloor(
  id: string,
  input: UpdateFloorInput,
): Promise<FloorAssignment> {
  const existing = await findFloorById(id);
  if (!existing) {
    throw new AppError(404, "FLOOR_NOT_FOUND", "Floor assignment not found");
  }

  const updated = await updateFloorRecord(id, {
    floor: input.floor !== undefined ? input.floor.trim() : existing.floor,
    roomNo: input.roomNo !== undefined ? input.roomNo.trim() : existing.roomNo,
    specialist:
      input.specialist !== undefined
        ? input.specialist.trim()
        : existing.specialist,
    doctorId: input.doctorId !== undefined ? input.doctorId : existing.doctorId,
    doctorName:
      input.doctorName !== undefined
        ? input.doctorName.trim()
        : existing.doctorName,
    active: input.active !== undefined ? input.active : existing.active,
    sortOrder:
      input.sortOrder !== undefined ? input.sortOrder : existing.sortOrder,
  });

  if (!updated) {
    throw new AppError(404, "FLOOR_NOT_FOUND", "Floor assignment not found");
  }

  broadcastEvent("floors:updated", {
    action: "updated",
    floorId: updated.id,
  });

  return updated;
}

/**
 * Toggles or sets the active status of a floor assignment and broadcasts floors:updated.
 */
export async function updateAdminFloorStatus(
  id: string,
  active?: boolean,
): Promise<FloorAssignment> {
  const existing = await findFloorById(id);
  if (!existing) {
    throw new AppError(404, "FLOOR_NOT_FOUND", "Floor assignment not found");
  }

  const nextActive = active !== undefined ? active : !existing.active;
  const updated = await updateFloorRecord(id, { active: nextActive });
  if (!updated) {
    throw new AppError(404, "FLOOR_NOT_FOUND", "Floor assignment not found");
  }

  broadcastEvent("floors:updated", {
    action: "status_changed",
    floorId: updated.id,
  });

  return updated;
}

/**
 * Deletes a floor assignment and broadcasts floors:updated.
 */
export async function deleteAdminFloor(id: string): Promise<FloorAssignment> {
  const deleted = await deleteFloorRecord(id);
  if (!deleted) {
    throw new AppError(404, "FLOOR_NOT_FOUND", "Floor assignment not found");
  }

  broadcastEvent("floors:updated", {
    action: "deleted",
    floorId: deleted.id,
  });

  return deleted;
}
