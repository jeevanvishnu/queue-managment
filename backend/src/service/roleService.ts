import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { RolePermission } from "../models/rolePermissionModel.js";
import { userRoleEnum, type UserRole } from "../models/userModel.js";
import {
  countActiveUsersByRole,
  findAllRolePermissions,
  findRolePermissionById,
  updateRolePermissionById,
  type RolePermissionColumnUpdates,
} from "../repositories/roleRepository.js";

export interface RoleSummaryItem {
  role: UserRole;
  activeLogins: number;
}

const ROLE_TO_COLUMN_MAP: Record<
  Exclude<UserRole, "Admin">,
  keyof RolePermissionColumnUpdates
> = {
  Receptionist: "receptionistEnabled",
  "Vitals Nurse": "vitalsNurseEnabled",
  Doctor: "doctorEnabled",
};

/**
 * Returns the 4 system roles with their active login counts.
 */
export async function getRoleSummary(): Promise<RoleSummaryItem[]> {
  const counts = await countActiveUsersByRole();
  const countMap = new Map<UserRole, number>();

  for (const row of counts) {
    countMap.set(row.role, row.activeCount);
  }

  return userRoleEnum.enumValues.map((role) => ({
    role,
    activeLogins: countMap.get(role) ?? 0,
  }));
}

/**
 * Returns all capabilities and their permission matrix per role.
 */
export async function getRolePermissions(): Promise<RolePermission[]> {
  return findAllRolePermissions();
}

/**
 * Updates a capability toggle for a non-Admin role and broadcasts the change.
 */
export async function updateRolePermission(
  id: string,
  role: UserRole,
  enabled: boolean,
): Promise<RolePermission> {
  if (role === "Admin") {
    throw new AppError(
      400,
      "Admin permissions are locked and cannot be modified",
    );
  }

  const existing = await findRolePermissionById(id);
  if (!existing) {
    throw new AppError(404, `Role permission not found: ${id}`);
  }

  const columnKey = ROLE_TO_COLUMN_MAP[role];
  const updated = await updateRolePermissionById(id, {
    [columnKey]: enabled,
  });

  if (!updated) {
    throw new AppError(404, `Role permission not found: ${id}`);
  }

  broadcastEvent("role_permissions:updated", updated);

  return updated;
}
