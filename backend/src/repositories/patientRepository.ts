import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  type NewPatient,
  type Patient,
  patients,
} from "../models/patientModel.js";

export interface FindPatientsFilters {
  search?: string;
}

export interface UpdatePatientData {
  patientName?: string;
  phone?: string;
  visitCount?: number;
  lastVisitAt?: Date;
}

/**
 * Lists registered patients ordered by most recent visit, with optional search filter.
 */
export async function findPatients(
  filters: FindPatientsFilters = {},
): Promise<Patient[]> {
  const db = getDatabase();
  const search = filters.search?.trim();

  if (search) {
    const pattern = `%${search}%`;
    return db
      .select()
      .from(patients)
      .where(
        or(
          ilike(patients.patientName, pattern),
          ilike(patients.phone, pattern),
        ),
      )
      .orderBy(desc(patients.lastVisitAt), desc(patients.createdAt));
  }

  return db
    .select()
    .from(patients)
    .orderBy(desc(patients.lastVisitAt), desc(patients.createdAt));
}

/**
 * Finds a registered patient by ID.
 */
export async function findPatientById(id: string): Promise<Patient | null> {
  const db = getDatabase();
  const [row] = await db.select().from(patients).where(eq(patients.id, id));
  return row ?? null;
}

/**
 * Finds a registered patient matching normalized name (case-insensitive) and phone.
 */
export async function findPatientByNameAndPhone(
  patientName: string,
  phone: string,
): Promise<Patient | null> {
  const db = getDatabase();
  const normalizedName = patientName.trim().toLowerCase();
  const [row] = await db
    .select()
    .from(patients)
    .where(
      and(
        sql`lower(trim(${patients.patientName})) = ${normalizedName}`,
        eq(patients.phone, phone),
      ),
    );
  return row ?? null;
}

/**
 * Creates a new patient record.
 */
export async function createPatient(data: NewPatient): Promise<Patient> {
  const db = getDatabase();
  const [created] = await db.insert(patients).values(data).returning();
  return created;
}

/**
 * Increments a patient's visitCount by 1 and updates lastVisitAt.
 */
export async function incrementPatientVisit(
  id: string,
): Promise<Patient | null> {
  const db = getDatabase();
  const now = new Date();
  const [updated] = await db
    .update(patients)
    .set({
      visitCount: sql`${patients.visitCount} + 1`,
      lastVisitAt: now,
      updatedAt: now,
    })
    .where(eq(patients.id, id))
    .returning();
  return updated ?? null;
}

/**
 * Updates an existing patient record by ID.
 */
export async function updatePatientById(
  id: string,
  data: UpdatePatientData,
): Promise<Patient | null> {
  const db = getDatabase();
  const [updated] = await db
    .update(patients)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(patients.id, id))
    .returning();
  return updated ?? null;
}

/**
 * Deletes a patient record by ID.
 */
export async function deletePatientById(id: string): Promise<Patient | null> {
  const db = getDatabase();
  const [deleted] = await db
    .delete(patients)
    .where(eq(patients.id, id))
    .returning();
  return deleted ?? null;
}
