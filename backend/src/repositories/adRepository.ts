import { and, asc, desc, eq, inArray, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  type Ad,
  type AdDisplayTarget,
  type NewAd,
  ads,
} from "../models/adModel.js";

export interface FindAdsFilters {
  displayTarget?: AdDisplayTarget;
  active?: boolean;
}

/**
 * Lists advertisements ordered by sortOrder ASC, createdAt DESC with optional filters.
 */
export async function findAds(filters: FindAdsFilters = {}): Promise<Ad[]> {
  const db = getDatabase();
  const conditions: SQL[] = [];

  if (filters.displayTarget !== undefined) {
    conditions.push(eq(ads.displayTarget, filters.displayTarget));
  }

  if (filters.active !== undefined) {
    conditions.push(eq(ads.active, filters.active));
  }

  const query = db.select().from(ads);
  if (conditions.length > 0) {
    return query
      .where(and(...conditions))
      .orderBy(asc(ads.sortOrder), desc(ads.createdAt));
  }

  return query.orderBy(asc(ads.sortOrder), desc(ads.createdAt));
}

/**
 * Lists active advertisements matching any of the given display targets.
 */
export async function findActiveAdsForTargets(
  targets: AdDisplayTarget[],
): Promise<Ad[]> {
  const db = getDatabase();
  return db
    .select()
    .from(ads)
    .where(and(eq(ads.active, true), inArray(ads.displayTarget, targets)))
    .orderBy(asc(ads.sortOrder), desc(ads.createdAt));
}

/**
 * Finds a single advertisement by ID.
 */
export async function findAdById(id: string): Promise<Ad | null> {
  const db = getDatabase();
  const rows = await db.select().from(ads).where(eq(ads.id, id)).limit(1);
  return rows[0] ?? null;
}

/**
 * Inserts a new advertisement record.
 */
export async function createAd(data: NewAd): Promise<Ad> {
  const db = getDatabase();
  const rows = await db.insert(ads).values(data).returning();
  return rows[0];
}

/**
 * Updates an advertisement record by ID.
 */
export async function updateAdById(
  id: string,
  patch: Partial<Omit<NewAd, "id" | "createdAt">>,
): Promise<Ad | null> {
  const db = getDatabase();
  const rows = await db
    .update(ads)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(ads.id, id))
    .returning();

  return rows[0] ?? null;
}

/**
 * Deletes an advertisement record by ID.
 */
export async function deleteAdById(id: string): Promise<Ad | null> {
  const db = getDatabase();
  const rows = await db.delete(ads).where(eq(ads.id, id)).returning();
  return rows[0] ?? null;
}
