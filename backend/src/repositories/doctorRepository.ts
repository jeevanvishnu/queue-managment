import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  isNotNull,
  lt,
  ne,
  or,
  type SQL,
} from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  doctors,
  type Doctor,
  type DoctorStatus,
  type NewDoctor,
} from "../models/doctorModel.js";
import { tokens, type Token } from "../models/tokenModel.js";

export interface DoctorListFilters {
  status?: DoctorStatus;
  search?: string;
}

export interface DoctorStatusCountRow {
  status: DoctorStatus;
  count: number;
}

export interface DoctorQueueLoadRow {
  doctorId: string;
  queueLoad: number;
}

/**
 * Returns doctor profiles matching optional status and search filters.
 */
export async function findDoctors(
  filters: DoctorListFilters,
): Promise<Doctor[]> {
  const db = getDatabase();
  const conditions: SQL[] = [];

  if (filters.status) {
    conditions.push(eq(doctors.status, filters.status));
  }

  if (filters.search) {
    const pattern = `%${filters.search}%`;
    const searchCondition = or(
      ilike(doctors.firstName, pattern),
      ilike(doctors.lastName, pattern),
      ilike(doctors.specialty, pattern),
      ilike(doctors.room, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  return db
    .select()
    .from(doctors)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(doctors.createdAt));
}

/**
 * Counts all doctors grouped by availability status.
 */
export async function countDoctorsByStatus(): Promise<DoctorStatusCountRow[]> {
  const db = getDatabase();
  const rows = await db
    .select({
      status: doctors.status,
      count: count(doctors.id),
    })
    .from(doctors)
    .groupBy(doctors.status);

  return rows.map((row) => ({
    status: row.status,
    count: Number(row.count),
  }));
}

/**
 * Counts active Consultation tokens per doctor for live queueLoad.
 */
export async function countActiveConsultationTokensByDoctor(): Promise<
  DoctorQueueLoadRow[]
> {
  const db = getDatabase();
  const rows = await db
    .select({
      doctorId: tokens.doctorId,
      queueLoad: count(tokens.id),
    })
    .from(tokens)
    .where(
      and(
        isNotNull(tokens.doctorId),
        eq(tokens.stage, "Consultation"),
        ne(tokens.status, "Completed"),
      ),
    )
    .groupBy(tokens.doctorId);

  return rows
    .filter((row): row is { doctorId: string; queueLoad: number } =>
      Boolean(row.doctorId),
    )
    .map((row) => ({
      doctorId: row.doctorId,
      queueLoad: Number(row.queueLoad),
    }));
}

/**
 * Counts non-completed tokens assigned to a specific doctor.
 */
export async function countActiveTokensForDoctor(
  doctorId: string,
): Promise<number> {
  const db = getDatabase();
  const rows = await db
    .select({ activeCount: count(tokens.id) })
    .from(tokens)
    .where(
      and(
        eq(tokens.doctorId, doctorId),
        ne(tokens.stage, "Completed"),
        ne(tokens.status, "Completed"),
      ),
    );
  return Number(rows[0]?.activeCount ?? 0);
}

/**
 * Finds a doctor profile by UUID.
 */
export async function findDoctorById(id: string): Promise<Doctor | null> {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(doctors)
    .where(eq(doctors.id, id))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Finds a doctor profile by linked staff user UUID.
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
 * Returns all existing doctor token prefixes, optionally excluding one doctor ID.
 */
export async function findAllDoctorTokenPrefixes(
  excludeDoctorId?: string,
): Promise<string[]> {
  const db = getDatabase();
  const rows = await db
    .select({ tokenPrefix: doctors.tokenPrefix })
    .from(doctors)
    .where(excludeDoctorId ? ne(doctors.id, excludeDoctorId) : undefined);

  return rows.map((row) => row.tokenPrefix);
}

/**
 * Inserts a new doctor profile.
 */
export async function createDoctor(data: NewDoctor): Promise<Doctor> {
  const db = getDatabase();
  const rows = await db.insert(doctors).values(data).returning();
  return rows[0];
}

/**
 * Updates a doctor profile by UUID.
 */
export async function updateDoctorById(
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

/**
 * Deletes a doctor profile by UUID.
 */
export async function deleteDoctorById(id: string): Promise<Doctor | null> {
  const db = getDatabase();
  const rows = await db.delete(doctors).where(eq(doctors.id, id)).returning();
  return rows[0] ?? null;
}

/**
 * Returns Consultation tokens for a doctor on the given operational date ordered strictly FIFO.
 */
export async function findDoctorConsultationTokensFifo(
  doctorId: string,
  tokenDate: string,
): Promise<Token[]> {
  const db = getDatabase();
  return db
    .select()
    .from(tokens)
    .where(
      and(
        eq(tokens.doctorId, doctorId),
        eq(tokens.stage, "Consultation"),
        eq(tokens.tokenDate, tokenDate),
      ),
    )
    .orderBy(asc(tokens.stageUpdatedAt), asc(tokens.issuedAt));
}

/**
 * Counts tokens completed today by a specific doctor.
 */
export async function countDoctorCompletedToday(
  doctorId: string,
  startOfToday: Date,
  startOfTomorrow: Date,
): Promise<number> {
  const db = getDatabase();
  const rows = await db
    .select({ total: count(tokens.id) })
    .from(tokens)
    .where(
      and(
        eq(tokens.doctorId, doctorId),
        eq(tokens.stage, "Completed"),
        isNotNull(tokens.completedAt),
        gte(tokens.completedAt, startOfToday),
        lt(tokens.completedAt, startOfTomorrow),
      ),
    );
  return Number(rows[0]?.total ?? 0);
}
