import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import { doctors, type Doctor, type NewDoctor } from "../models/doctorModel.js";
import {
  users,
  type NewUser,
  type User,
  type UserRole,
  type UserStatus,
} from "../models/userModel.js";

export type SafeUser = Omit<User, "passwordHash">;

export interface UserListFilters {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
}

const safeUserColumns = {
  id: users.id,
  firstName: users.firstName,
  lastName: users.lastName,
  email: users.email,
  phone: users.phone,
  role: users.role,
  assignedStation: users.assignedStation,
  status: users.status,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

/**
 * Returns staff users matching optional role, status, and search filters without passwordHash.
 */
export async function findUsers(filters: UserListFilters): Promise<SafeUser[]> {
  const db = getDatabase();
  const conditions: SQL[] = [];

  if (filters.role) {
    conditions.push(eq(users.role, filters.role));
  }

  if (filters.status) {
    conditions.push(eq(users.status, filters.status));
  }

  if (filters.search) {
    const pattern = `%${filters.search}%`;
    const searchCondition = or(
      ilike(users.firstName, pattern),
      ilike(users.lastName, pattern),
      ilike(users.email, pattern),
      ilike(users.assignedStation, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  return db
    .select(safeUserColumns)
    .from(users)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(users.createdAt));
}

/**
 * Finds a staff user by UUID without passwordHash.
 */
export async function findUserById(id: string): Promise<SafeUser | null> {
  const db = getDatabase();
  const rows = await db
    .select(safeUserColumns)
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Finds a staff user by email without passwordHash.
 */
export async function findUserByEmail(email: string): Promise<SafeUser | null> {
  const db = getDatabase();
  const rows = await db
    .select(safeUserColumns)
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Inserts a new staff user and returns the created record without passwordHash.
 */
export async function createUser(data: NewUser): Promise<SafeUser> {
  const db = getDatabase();
  const rows = await db.insert(users).values(data).returning(safeUserColumns);
  return rows[0];
}

/**
 * Updates a staff user by UUID and returns the updated record without passwordHash.
 */
export async function updateUserById(
  id: string,
  updates: Partial<NewUser>,
): Promise<SafeUser | null> {
  const db = getDatabase();
  const rows = await db
    .update(users)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning(safeUserColumns);
  return rows[0] ?? null;
}

/**
 * Finds a doctor profile linked to a staff user ID.
 */
export async function findDoctorByLinkedUserId(
  linkedUserId: string,
): Promise<Doctor | null> {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(doctors)
    .where(eq(doctors.linkedUserId, linkedUserId))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Creates a linked doctor profile for a Doctor staff user.
 */
export async function createLinkedDoctor(data: NewDoctor): Promise<Doctor> {
  const db = getDatabase();
  const rows = await db.insert(doctors).values(data).returning();
  return rows[0];
}

/**
 * Updates a linked doctor profile by its UUID.
 */
export async function updateLinkedDoctorById(
  id: string,
  updates: Partial<NewDoctor>,
): Promise<Doctor | null> {
  const db = getDatabase();
  const rows = await db
    .update(doctors)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(doctors.id, id))
    .returning();
  return rows[0] ?? null;
}
