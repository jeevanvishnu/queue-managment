import { and, count, eq, gte } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  tokens,
  type NewToken,
  type Token,
  type VisitType,
} from "../models/tokenModel.js";

/**
 * Counts tokens issued today for a given visit type.
 */
export async function countTodayTokensByVisitType(
  visitType: VisitType,
): Promise<number> {
  const db = getDatabase();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const rows = await db
    .select({ total: count(tokens.id) })
    .from(tokens)
    .where(
      and(eq(tokens.visitType, visitType), gte(tokens.issuedAt, startOfToday)),
    );

  return Number(rows[0]?.total ?? 0);
}

/**
 * Finds a token by UUID.
 */
export async function findTokenById(id: string): Promise<Token | null> {
  const db = getDatabase();
  const rows = await db.select().from(tokens).where(eq(tokens.id, id)).limit(1);
  return rows[0] ?? null;
}

/**
 * Inserts a new token into the database.
 */
export async function createToken(data: NewToken): Promise<Token> {
  const db = getDatabase();
  const rows = await db.insert(tokens).values(data).returning();
  return rows[0];
}

/**
 * Updates a token's stage, status, timestamps, and optional clinical/assignment fields.
 */
export async function updateTokenStageById(
  id: string,
  updates: Partial<NewToken>,
): Promise<Token | null> {
  const db = getDatabase();
  const rows = await db
    .update(tokens)
    .set(updates)
    .where(eq(tokens.id, id))
    .returning();
  return rows[0] ?? null;
}
