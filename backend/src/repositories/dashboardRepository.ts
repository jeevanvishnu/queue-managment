import { and, desc, eq, gte, lt, lte, ne, type SQL } from "drizzle-orm";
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
  startDate?: string;
  endDate?: string;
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
 * Returns currently pending (non-completed) tokens within optional operational date bounds.
 */
export async function findActivePendingTokens(
  startDate?: string,
  endDate?: string,
): Promise<Token[]> {
  const db = getDatabase();
  const conditions: SQL[] = [
    ne(tokens.stage, "Completed"),
    ne(tokens.status, "Completed"),
  ];

  if (startDate) {
    conditions.push(gte(tokens.tokenDate, startDate));
  }

  if (endDate) {
    conditions.push(lte(tokens.tokenDate, endDate));
  }

  return db
    .select()
    .from(tokens)
    .where(and(...conditions));
}

/**
 * Returns live tokens matching optional stage, visitType, assignedTo, and operational date filters.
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

  if (filters.startDate) {
    conditions.push(gte(tokens.tokenDate, filters.startDate));
  }

  if (filters.endDate) {
    conditions.push(lte(tokens.tokenDate, filters.endDate));
  }

  return db
    .select()
    .from(tokens)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(tokens.issuedAt));
}
