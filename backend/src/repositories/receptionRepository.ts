import { asc, count, eq, inArray } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import { tokens, type Token } from "../models/tokenModel.js";

/**
 * Returns all tokens currently in Reception ordered strictly FIFO (stageUpdatedAt ASC, issuedAt ASC).
 */
export async function findReceptionTokensFifo(): Promise<Token[]> {
  const db = getDatabase();
  return db
    .select()
    .from(tokens)
    .where(eq(tokens.stage, "Reception"))
    .orderBy(asc(tokens.stageUpdatedAt), asc(tokens.issuedAt));
}

/**
 * Counts tokens that have been sent past Reception (Vital Signs, Consultation, or Completed).
 */
export async function countTokensSentToVitalSigns(): Promise<number> {
  const db = getDatabase();
  const rows = await db
    .select({ total: count(tokens.id) })
    .from(tokens)
    .where(inArray(tokens.stage, ["Vital Signs", "Consultation", "Completed"]));

  return Number(rows[0]?.total ?? 0);
}
