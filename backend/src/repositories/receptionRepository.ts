import { and, asc, count, eq, inArray } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import { tokens, type Token } from "../models/tokenModel.js";

/**
 * Returns all tokens currently in Reception for the given operational date ordered strictly FIFO.
 */
export async function findReceptionTokensFifo(
  tokenDate: string,
): Promise<Token[]> {
  const db = getDatabase();
  return db
    .select()
    .from(tokens)
    .where(and(eq(tokens.stage, "Reception"), eq(tokens.tokenDate, tokenDate)))
    .orderBy(asc(tokens.stageUpdatedAt), asc(tokens.issuedAt));
}

/**
 * Counts tokens for the given operational date that have been sent past Reception.
 */
export async function countTokensSentToVitalSigns(
  tokenDate: string,
): Promise<number> {
  const db = getDatabase();
  const rows = await db
    .select({ total: count(tokens.id) })
    .from(tokens)
    .where(
      and(
        eq(tokens.tokenDate, tokenDate),
        inArray(tokens.stage, ["Vital Signs", "Consultation", "Completed"]),
      ),
    );

  return Number(rows[0]?.total ?? 0);
}
