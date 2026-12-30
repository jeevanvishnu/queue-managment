import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  type FloorAssignment,
  type NewFloorAssignment,
  floorAssignments,
} from "../models/floorModel.js";

export interface FindFloorsFilters {
  floor?: string;
  active?: boolean;
}

/**
 * Lists floor assignments ordered by sortOrder ASC, createdAt DESC with optional filters.
 */
export async function findAllFloors(
  filters: FindFloorsFilters = {},
): Promise<FloorAssignment[]> {
  const db = getDatabase();
  const conditions: SQL[] = [];

  if (filters.floor !== undefined && filters.floor.trim().length > 0) {
    conditions.push(eq(floorAssignments.floor, filters.floor.trim()));
  }

  if (filters.active !== undefined) {
    conditions.push(eq(floorAssignments.active, filters.active));
  }

  const query = db.select().from(floorAssignments);
  if (conditions.length > 0) {
    return query
      .where(and(...conditions))
      .orderBy(
        asc(floorAssignments.sortOrder),
        desc(floorAssignments.createdAt),
      );
  }

  return query.orderBy(
    asc(floorAssignments.sortOrder),
    desc(floorAssignments.createdAt),
  );
}

/**
 * Finds a single floor assignment by ID.
 */
export async function findFloorById(
  id: string,
): Promise<FloorAssignment | null> {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(floorAssignments)
    .where(eq(floorAssignments.id, id))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Inserts a new floor assignment record.
 */
export async function createFloorRecord(
  data: NewFloorAssignment,
): Promise<FloorAssignment> {
  const db = getDatabase();
  const rows = await db.insert(floorAssignments).values(data).returning();
  return rows[0];
}

/**
 * Updates a floor assignment record by ID.
 */
export async function updateFloorRecord(
  id: string,
  patch: Partial<Omit<NewFloorAssignment, "id" | "createdAt">>,
): Promise<FloorAssignment | null> {
  const db = getDatabase();
  const rows = await db
    .update(floorAssignments)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(floorAssignments.id, id))
    .returning();

  return rows[0] ?? null;
}

/**
 * Normalizes a floor label into a URL-safe slug (e.g., "1st Floor" -> "1st-floor").
 */
export function toFloorSlug(floor: string): string {
  return floor
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Lists active floor assignments matching a normalized floor slug.
 */
export async function findActiveFloorsBySlug(
  floorSlug: string,
): Promise<FloorAssignment[]> {
  const normalizedSlug = toFloorSlug(floorSlug);
  if (!normalizedSlug) {
    return [];
  }

  const db = getDatabase();
  const activeRows = await db
    .select()
    .from(floorAssignments)
    .where(eq(floorAssignments.active, true))
    .orderBy(asc(floorAssignments.sortOrder), desc(floorAssignments.createdAt));

  return activeRows.filter((row) => toFloorSlug(row.floor) === normalizedSlug);
}

/**
 * Deletes a floor assignment record by ID.
 */
export async function deleteFloorRecord(
  id: string,
): Promise<FloorAssignment | null> {
  const db = getDatabase();
  const rows = await db
    .delete(floorAssignments)
    .where(eq(floorAssignments.id, id))
    .returning();
  return rows[0] ?? null;
}
