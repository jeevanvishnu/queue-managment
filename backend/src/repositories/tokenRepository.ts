import { and, count, eq, gte, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  tokens,
  type NewToken,
  type Token,
  type TokenStage,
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

/**
 * Finds tokens currently In Progress for a given stage (and doctor when in Consultation).
 */
export async function findInProgressTokensByScope(
  stage: TokenStage,
  doctorId?: string | null,
): Promise<Token[]> {
  const db = getDatabase();
  const conditions: SQL[] = [
    eq(tokens.stage, stage),
    eq(tokens.status, "In Progress"),
  ];

  if (stage === "Consultation" && doctorId) {
    conditions.push(eq(tokens.doctorId, doctorId));
  }

  return db
    .select()
    .from(tokens)
    .where(and(...conditions));
}

/**
 * Deletes a token by UUID and returns the removed record.
 */
export async function deleteTokenById(id: string): Promise<Token | null> {
  const db = getDatabase();
  const rows = await db.delete(tokens).where(eq(tokens.id, id)).returning();
  return rows[0] ?? null;
}
