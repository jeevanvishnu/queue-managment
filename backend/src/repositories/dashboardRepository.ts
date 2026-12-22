import { and, desc, eq, gte, lt, ne, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  tokens,
  type Token,
  type TokenStage,
  type VisitType,
} from "../models/tokenModel.js";

export interface DashboardTokenFilters {
  stage?: TokenStage;
  visitType?: VisitType;
  assignedTo?: string;
}

/**
 * Returns tokens issued within [start, end).
 */
export async function findTokensIssuedInRange(
  start: Date,
  end: Date,
): Promise<Token[]> {
  const db = getDatabase();
  return db
    .select()
    .from(tokens)
    .where(and(gte(tokens.issuedAt, start), lt(tokens.issuedAt, end)));
}

/**
 * Returns all currently pending (non-completed) tokens.
 */
export async function findActivePendingTokens(): Promise<Token[]> {
  const db = getDatabase();
  return db
    .select()
    .from(tokens)
    .where(and(ne(tokens.stage, "Completed"), ne(tokens.status, "Completed")));
}

/**
 * Returns live tokens matching optional stage, visitType, and assignedTo filters.
 */
export async function findDashboardTokens(
  filters: DashboardTokenFilters,
): Promise<Token[]> {
  const db = getDatabase();
  const conditions: SQL[] = [];

  if (filters.stage) {
    conditions.push(eq(tokens.stage, filters.stage));
  }

  if (filters.visitType) {
    conditions.push(eq(tokens.visitType, filters.visitType));
  }

  if (filters.assignedTo) {
    conditions.push(eq(tokens.assignedTo, filters.assignedTo));
  }

  return db
    .select()
    .from(tokens)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(tokens.issuedAt));
}
