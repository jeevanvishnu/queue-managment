import { and, asc, count, eq, inArray } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import { tokens, type Token } from "../models/tokenModel.js";

/**
 * Returns all tokens currently in Vital Signs for the given operational date ordered strictly FIFO.
 */
export async function findVitalsTokensFifo(
  tokenDate: string,
): Promise<Token[]> {
  const db = getDatabase();
  return db
    .select()
    .from(tokens)
    .where(and(eq(tokens.stage, "Vital Signs"), eq(tokens.tokenDate, tokenDate)))
    .orderBy(asc(tokens.stageUpdatedAt), asc(tokens.issuedAt));
}

/**
 * Counts tokens for the given operational date that have been forwarded to doctors.
 */
export async function countTokensForwardedToDoctors(
  tokenDate: string,
): Promise<number> {
  const db = getDatabase();
  const rows = await db
    .select({ total: count(tokens.id) })
    .from(tokens)
    .where(
      and(
        eq(tokens.tokenDate, tokenDate),
        inArray(tokens.stage, ["Consultation", "Completed"]),
      ),
    );

  return Number(rows[0]?.total ?? 0);
}
