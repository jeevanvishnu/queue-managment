import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { sql } from "drizzle-orm";
import logger from "./logger.js";

export type AppDatabase = NeonHttpDatabase;

let dbInstance: AppDatabase | null = null;

/**
 * Returns the singleton Drizzle ORM database instance backed by Neon Postgres.
 */
export function getDatabase(): AppDatabase {
  if (dbInstance) {
    return dbInstance;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const client = neon(databaseUrl);
  dbInstance = drizzle({ client });
  return dbInstance;
}

/**
 * Verifies connectivity to Neon Postgres and logs the connection status.
 */
export async function connectDatabase(): Promise<AppDatabase> {
  const database = getDatabase();
  await database.execute(sql`SELECT 1`);
  logger.info("database connected");
  return database;
}
