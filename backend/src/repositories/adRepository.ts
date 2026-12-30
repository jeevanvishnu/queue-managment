import { and, asc, desc, eq, inArray, isNull, or, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  type Ad,
  type AdBottomText,
  type AdDisplayTarget,
  type NewAd,
  type NewAdBottomText,
  adBottomTexts,
  ads,
} from "../models/adModel.js";
import { toFloorSlug } from "./floorRepository.js";

export interface FindAdsFilters {
  displayTarget?: AdDisplayTarget;
  targetFloor?: string;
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

  if (filters.targetFloor !== undefined && filters.targetFloor.trim().length > 0) {
    conditions.push(eq(ads.targetFloor, filters.targetFloor.trim()));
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
 * Lists active advertisements for a specific floor display (all displays + all floors + matching floor slug).
 */
export async function findActiveAdsForFloor(floorSlug: string): Promise<Ad[]> {
  const db = getDatabase();
  const normalizedSlug = toFloorSlug(floorSlug);
  const rows = await db
    .select()
    .from(ads)
    .where(
      and(
        eq(ads.active, true),
        or(eq(ads.displayTarget, "all"), eq(ads.displayTarget, "floor")),
      ),
    )
    .orderBy(asc(ads.sortOrder), desc(ads.createdAt));

  return rows.filter((ad) => {
    if (ad.displayTarget === "all") return true;
    if (!ad.targetFloor) return true;
    return toFloorSlug(ad.targetFloor) === normalizedSlug;
  });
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

/**
 * Lists bottom screen text items ordered by sortOrder ASC, createdAt DESC with optional filters.
 */
export async function findBottomTexts(
  filters: FindAdsFilters = {},
): Promise<AdBottomText[]> {
  const db = getDatabase();
  const conditions: SQL[] = [];

  if (filters.displayTarget !== undefined) {
    conditions.push(eq(adBottomTexts.displayTarget, filters.displayTarget));
  }

  if (filters.targetFloor !== undefined && filters.targetFloor.trim().length > 0) {
    conditions.push(eq(adBottomTexts.targetFloor, filters.targetFloor.trim()));
  }

  if (filters.active !== undefined) {
    conditions.push(eq(adBottomTexts.active, filters.active));
  }

  const query = db.select().from(adBottomTexts);
  if (conditions.length > 0) {
    return query
      .where(and(...conditions))
      .orderBy(asc(adBottomTexts.sortOrder), desc(adBottomTexts.createdAt));
  }

  return query.orderBy(
    asc(adBottomTexts.sortOrder),
    desc(adBottomTexts.createdAt),
  );
}

/**
 * Lists active bottom screen text items matching any of the given display targets.
 */
export async function findActiveBottomTextsForTargets(
  targets: AdDisplayTarget[],
): Promise<AdBottomText[]> {
  const db = getDatabase();
  return db
    .select()
    .from(adBottomTexts)
    .where(
      and(
        eq(adBottomTexts.active, true),
        inArray(adBottomTexts.displayTarget, targets),
      ),
    )
    .orderBy(asc(adBottomTexts.sortOrder), desc(adBottomTexts.createdAt));
}

/**
 * Lists active bottom screen text items for a specific floor display (all displays + all floors + matching floor slug).
 */
export async function findActiveBottomTextsForFloor(
  floorSlug: string,
): Promise<AdBottomText[]> {
  const db = getDatabase();
  const normalizedSlug = toFloorSlug(floorSlug);
  const rows = await db
    .select()
    .from(adBottomTexts)
    .where(
      and(
        eq(adBottomTexts.active, true),
        or(
          eq(adBottomTexts.displayTarget, "all"),
          and(
            eq(adBottomTexts.displayTarget, "floor"),
            or(
              isNull(adBottomTexts.targetFloor),
              eq(adBottomTexts.targetFloor, adBottomTexts.targetFloor),
            ),
          ),
        ),
      ),
    )
    .orderBy(asc(adBottomTexts.sortOrder), desc(adBottomTexts.createdAt));

  return rows.filter((item) => {
    if (item.displayTarget === "all") return true;
    if (!item.targetFloor) return true;
    return toFloorSlug(item.targetFloor) === normalizedSlug;
  });
}

/**
 * Finds a single bottom screen text item by ID.
 */
export async function findBottomTextById(
  id: string,
): Promise<AdBottomText | null> {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(adBottomTexts)
    .where(eq(adBottomTexts.id, id))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Inserts a new bottom screen text item.
 */
export async function createBottomText(
  data: NewAdBottomText,
): Promise<AdBottomText> {
  const db = getDatabase();
  const rows = await db.insert(adBottomTexts).values(data).returning();
  return rows[0];
}

/**
 * Updates a bottom screen text item by ID.
 */
export async function updateBottomTextById(
  id: string,
  patch: Partial<Omit<NewAdBottomText, "id" | "createdAt">>,
): Promise<AdBottomText | null> {
  const db = getDatabase();
  const rows = await db
    .update(adBottomTexts)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(adBottomTexts.id, id))
    .returning();

  return rows[0] ?? null;
}

/**
 * Deletes a bottom screen text item by ID.
 */
export async function deleteBottomTextById(
  id: string,
): Promise<AdBottomText | null> {
  const db = getDatabase();
  const rows = await db
    .delete(adBottomTexts)
    .where(eq(adBottomTexts.id, id))
    .returning();
  return rows[0] ?? null;
}
