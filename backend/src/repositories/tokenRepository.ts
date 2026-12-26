import { and, eq, inArray, like, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  tokens,
  type NewToken,
  type Token,
  type TokenStage,
} from "../models/tokenModel.js";

/**
 * Returns existing token numbers for a given prefix on an operational UAE date.
 */
export async function findTokenNumbersByPrefixAndDate(
  prefix: string,
  tokenDate: string,
): Promise<string[]> {
  const db = getDatabase();
  const rows = await db
    .select({ tokenNumber: tokens.tokenNumber })
    .from(tokens)
    .where(
      and(
        eq(tokens.tokenDate, tokenDate),
        like(tokens.tokenNumber, `${prefix}%`),
      ),
    );

  return rows.map((row) => row.tokenNumber);
}

/**
 * Finds a token by tokenNumber and operational UAE tokenDate.
 */
export async function findTokenByNumberAndDate(
  tokenNumber: string,
  tokenDate: string,
): Promise<Token | null> {
  const db = getDatabase();
  const rows = await db
    .select()
    .from(tokens)
    .where(
      and(eq(tokens.tokenNumber, tokenNumber), eq(tokens.tokenDate, tokenDate)),
    )
    .limit(1);
  return rows[0] ?? null;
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
 * Updates assignedTo on active (non-completed) tokens in a stage when a station/room is renamed.
 */
export async function updateAssignedToForStageStation(
  stage: TokenStage,
  previousStation: string,
  nextStation: string,
): Promise<Token[]> {
  const db = getDatabase();
  return db
    .update(tokens)
    .set({ assignedTo: nextStation })
    .where(
      and(
        eq(tokens.stage, stage),
        eq(tokens.assignedTo, previousStation),
        inArray(tokens.status, [
          "Waiting",
          "In Progress",
          "On Hold",
          "Delayed",
        ]),
      ),
    )
    .returning();
}

/**
 * Deletes a token by UUID and returns the removed record.
 */
export async function deleteTokenById(id: string): Promise<Token | null> {
  const db = getDatabase();
  const rows = await db.delete(tokens).where(eq(tokens.id, id)).returning();
  return rows[0] ?? null;
}
