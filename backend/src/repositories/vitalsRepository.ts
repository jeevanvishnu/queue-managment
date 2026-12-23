import { asc, count, eq, inArray } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import { tokens, type Token } from "../models/tokenModel.js";

/**
 * Returns all tokens currently in Vital Signs ordered strictly FIFO (stageUpdatedAt ASC, issuedAt ASC).
 */
export async function findVitalsTokensFifo(): Promise<Token[]> {
  const db = getDatabase();
  return db
    .select()
    .from(tokens)
    .where(eq(tokens.stage, "Vital Signs"))
    .orderBy(asc(tokens.stageUpdatedAt), asc(tokens.issuedAt));
}

/**
 * Counts tokens that have been forwarded to doctors (Consultation or Completed).
 */
export async function countTokensForwardedToDoctors(): Promise<number> {
  const db = getDatabase();
  const rows = await db
    .select({ total: count(tokens.id) })
    .from(tokens)
    .where(inArray(tokens.stage, ["Consultation", "Completed"]));

  return Number(rows[0]?.total ?? 0);
}
