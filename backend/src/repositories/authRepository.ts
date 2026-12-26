import { eq } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import { doctors } from "../models/doctorModel.js";
import {
  rolePermissions,
  type RolePermission,
} from "../models/rolePermissionModel.js";
import { users, type User } from "../models/userModel.js";

/**
 * Finds a staff user by their unique email address.
 */
export async function findUserByEmail(email: string): Promise<User | null> {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Finds a staff user by their UUID.
 */
export async function findUserById(id: string): Promise<User | null> {
  const db = getDatabase();
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
}

/**
 * Updates a user's lastLoginAt timestamp to the current time.
 */
export async function updateUserLastLogin(id: string): Promise<void> {
  const db = getDatabase();
  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, id));
}

/**
 * Returns all configured role permission matrix rows.
 */
export async function findAllRolePermissions(): Promise<RolePermission[]> {
  const db = getDatabase();
  return db.select().from(rolePermissions);
}

/**
 * Finds the linked doctor profile ID for a Doctor user account.
 */
export async function findDoctorIdByLinkedUserId(
  userId: string,
): Promise<string | null> {
  const db = getDatabase();
  const rows = await db
    .select({ id: doctors.id })
    .from(doctors)
    .where(eq(doctors.linkedUserId, userId))
    .limit(1);
  return rows[0]?.id ?? null;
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
