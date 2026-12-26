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

async function seedAdmin(sql) {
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
    INSERT INTO users (first_name, last_name, email, password_hash, role, assigned_station, status)
    VALUES ('Admin', 'User', ${email}, ${passwordHash}, 'Admin', 'All Stations', 'Active')
  `;

  logger.info(`Admin user seeded: ${email}`);
}

const DEFAULT_ROLE_PERMISSIONS = [
  {
    id: "perm-1",
    capability: "View Live Dashboard & Bottlenecks",
    description: "Access clinic-wide token analytics and stage bottlenecks",
    adminEnabled: true,
    receptionistEnabled: true,
    vitalsNurseEnabled: false,
    doctorEnabled: false,
  },
  {
    id: "perm-2",
    capability: "Issue Walk-in & Appointment Tokens",
    description: "Register patients and generate queue tokens at reception",
    adminEnabled: true,
    receptionistEnabled: true,
    vitalsNurseEnabled: false,
    doctorEnabled: false,
  },
  {
    id: "perm-3",
    capability: "Record Vital Signs & Advance Queue",
    description: "Log BP, temperature, SpO2 and route tokens to doctors",
    adminEnabled: true,
    receptionistEnabled: false,
    vitalsNurseEnabled: true,
    doctorEnabled: false,
  },
  {
    id: "perm-4",
    capability: "Call & Complete Consultations",
    description: "Call next waiting patient and mark consultation complete",
    adminEnabled: true,
    receptionistEnabled: false,
    vitalsNurseEnabled: false,
    doctorEnabled: true,
  },
  {
    id: "perm-5",
    capability: "Manage Doctors, Staff & Roles",
    description: "Create logins, assign roles, and edit doctor profiles",
    adminEnabled: true,
    receptionistEnabled: false,
    vitalsNurseEnabled: false,
    doctorEnabled: false,
  },
  {
    id: "perm-6",
    capability: "Configure Kiosk & TV Displays",
    description: "Modify self-service kiosk flows and waiting-room TV boards",
    adminEnabled: true,
    receptionistEnabled: false,
    vitalsNurseEnabled: false,
    doctorEnabled: false,
  },
  {
    id: "perm-7",
    capability: "Update Own Doctor Availability Status",
    description:
      "Change own doctor availability status (Available, In Consultation, On Break, Offline)",
    adminEnabled: true,
    receptionistEnabled: false,
    vitalsNurseEnabled: false,
    doctorEnabled: true,
  },
];

async function seedRolePermissions(sql) {
  for (const perm of DEFAULT_ROLE_PERMISSIONS) {
    await sql`
      INSERT INTO role_permissions (
        id,
        capability,
        description,
        admin_enabled,
        receptionist_enabled,
        vitals_nurse_enabled,
        doctor_enabled
      )
      VALUES (
        ${perm.id},
        ${perm.capability},
        ${perm.description},
        ${perm.adminEnabled},
        ${perm.receptionistEnabled},
        ${perm.vitalsNurseEnabled},
        ${perm.doctorEnabled}
      )
      ON CONFLICT (id) DO NOTHING
    `;
  }

  logger.info(
    `Role permissions seeded (${DEFAULT_ROLE_PERMISSIONS.length} capabilities ensured)`,
  );
}

async function runSeed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const sql = neon(databaseUrl);
  await seedAdmin(sql);
  await seedRolePermissions(sql);
}

runSeed().catch((error) => {
  const message =
    error instanceof Error ? (error.stack ?? error.message) : String(error);
  logger.error(`Failed to seed database: ${message}`);
  process.exit(1);
});
