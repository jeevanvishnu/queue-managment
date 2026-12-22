import path from "node:path";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import winston from "winston";

const envFile =
  process.env.NODE_ENV === "production"
    ? ".env.production"
    : ".env.development";

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.printf(
      ({ level, message, timestamp }) => `${timestamp} [${level}]: ${message}`,
    ),
  ),
  transports: [new winston.transports.Console()],
});

async function seedAdmin() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const sql = neon(databaseUrl);
  const email = "admin@gmail.com";
  const passwordHash = await bcrypt.hash("admin@123", 10);

  const existing = await sql`
    SELECT id FROM users WHERE email = ${email} LIMIT 1
  `;

  if (existing.length > 0) {
    logger.info(`Admin user already exists: ${email}`);
    return;
  }

  await sql`
    INSERT INTO users (name, email, password_hash, role, assigned_station, status)
    VALUES ('Admin', ${email}, ${passwordHash}, 'Admin', 'All Stations', 'Active')
  `;

  logger.info(`Admin user seeded: ${email}`);
}

seedAdmin().catch((error) => {
  const message =
    error instanceof Error ? (error.stack ?? error.message) : String(error);
  logger.error(`Failed to seed admin user: ${message}`);
  process.exit(1);
});
