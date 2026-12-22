import { asc, count, eq } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  rolePermissions,
  type RolePermission,
} from "../models/rolePermissionModel.js";
import { users, type UserRole } from "../models/userModel.js";

export interface RoleActiveCountRow {
  role: UserRole;
  activeCount: number;
}

export type RolePermissionColumnUpdates = Partial<
  Pick<
    RolePermission,
    "receptionistEnabled" | "vitalsNurseEnabled" | "doctorEnabled"
  >
>;

/**
 * Counts active staff users grouped by role.
 */
export async function countActiveUsersByRole(): Promise<RoleActiveCountRow[]> {
  const db = getDatabase();
  const rows = await db
    .select({
      role: users.role,
      activeCount: count(users.id),
    })
    .from(users)
    .where(eq(users.status, "Active"))
    .groupBy(users.role);

  return rows.map((row) => ({
    role: row.role,
    activeCount: Number(row.activeCount),
  }));
}

/**
 * Returns all role permission matrix rows ordered by capability ID.
 */
export async function findAllRolePermissions(): Promise<RolePermission[]> {
  const db = getDatabase();
  return db.select().from(rolePermissions).orderBy(asc(rolePermissions.id));
}

/**
 * Finds a single role permission row by capability ID.
 */
export async function findRolePermissionById(
  id: string,
): Promise<RolePermission | null> {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(rolePermissions)
    .where(eq(rolePermissions.id, id))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Updates toggleable role permission flags for a capability ID.
 */
export async function updateRolePermissionById(
  id: string,
  updates: RolePermissionColumnUpdates,
): Promise<RolePermission | null> {
  const db = getDatabase();
  const rows = await db
    .update(rolePermissions)
    .set(updates)
    .where(eq(rolePermissions.id, id))
    .returning();
  return rows[0] ?? null;
}
