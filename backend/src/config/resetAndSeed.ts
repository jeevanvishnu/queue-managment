import path from "node:path";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { sql } from "drizzle-orm";
import { getDatabase } from "./db.js";
import logger from "./logger.js";
import { getUaeOperationalDate } from "./uaeTime.js";
import { displaySettings } from "../models/displaySettingsModel.js";
import { doctors } from "../models/doctorModel.js";
import { patients } from "../models/patientModel.js";
import { rolePermissions } from "../models/rolePermissionModel.js";
import { tokens, type NewToken } from "../models/tokenModel.js";
import { users } from "../models/userModel.js";

const envFile =
  process.env.NODE_ENV === "production"
    ? ".env.production"
    : ".env.development";

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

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

const PATIENT_SEED_DATA = [
  // 10 Reception patients (5 Walk-in, 5 Appointment)
  { patientName: "Aarav Sharma", phone: "+971501000001" },
  { patientName: "Fatima Al Zahra", phone: "+971501000002" },
  { patientName: "Omar Hassan", phone: "+971501000003" },
  { patientName: "Priya Nair", phone: "+971501000004" },
  { patientName: "Zaid Al Mazrouei", phone: "+971501000005" },
  { patientName: "Mariam Al Suwaidi", phone: "+971501000006" },
  { patientName: "Rohan Verma", phone: "+971501000007" },
  { patientName: "Layla Mahmoud", phone: "+971501000008" },
  { patientName: "Tariq Al Nuaimi", phone: "+971501000009" },
  { patientName: "Nadia Al Hashimi", phone: "+971501000010" },
  // 10 Doctor patients (5 Walk-in, 5 Appointment)
  { patientName: "Khalid Al Dhaheri", phone: "+971502000001" },
  { patientName: "Ananya Iyer", phone: "+971502000002" },
  { patientName: "Youssef Ibrahim", phone: "+971502000003" },
  { patientName: "Hessa Al Qasimi", phone: "+971502000004" },
  { patientName: "Vikram Menon", phone: "+971502000005" },
  { patientName: "Salma Al Shamsi", phone: "+971502000006" },
  { patientName: "Bilal Siddiqui", phone: "+971502000007" },
  { patientName: "Reem Al Ketbi", phone: "+971502000008" },
  { patientName: "Karthik Rajan", phone: "+971502000009" },
  { patientName: "Amina Alblooshi", phone: "+971502000010" },
  // 10 Kiosk patients (5 Walk-in, 5 Appointment)
  { patientName: "Saeed Al Maktoum", phone: "+971503000001" },
  { patientName: "Meera Krishnan", phone: "+971503000002" },
  { patientName: "Hamdan Al Zaabi", phone: "+971503000003" },
  { patientName: "Deepa Kulkarni", phone: "+971503000004" },
  { patientName: "Rashed Al Kaabi", phone: "+971503000005" },
  { patientName: "Noora Al Falasi", phone: "+971503000006" },
  { patientName: "Arjun Pillai", phone: "+971503000007" },
  { patientName: "Shamma Al Muhairi", phone: "+971503000008" },
  { patientName: "Imran Qureshi", phone: "+971503000009" },
  { patientName: "Yasmin Al Balushi", phone: "+971503000010" },
];

const APPOINTMENT_SLOTS = [
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
];

async function resetAndSeed(): Promise<void> {
  const db = getDatabase();

  logger.info("Truncating all database tables...");
  await db.execute(sql`
    TRUNCATE TABLE
      tokens,
      patient_otps,
      patients,
      doctors,
      users,
      ads,
      ad_bottom_texts,
      display_settings,
      role_permissions
    RESTART IDENTITY CASCADE
  `);

  logger.info("Seeding baseline role permissions and display settings...");
  await db.insert(rolePermissions).values(DEFAULT_ROLE_PERMISSIONS);
  await db.insert(displaySettings).values({ id: "default" });

  const [adminPasswordHash, receptionPasswordHash, doctorPasswordHash] =
    await Promise.all([
      bcrypt.hash("admin@123", 10),
      bcrypt.hash("reception@123", 10),
      bcrypt.hash("doctor@123", 10),
    ]);

  logger.info("Seeding baseline users (Admin, Receptionist, Doctors)...");
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        firstName: "Admin",
        lastName: "User",
        email: "admin@gmail.com",
        phone: "+971500000001",
        passwordHash: adminPasswordHash,
        role: "Admin",
        assignedStation: "All Stations",
        status: "Active",
      },
      {
        firstName: "Reception",
        lastName: "Staff",
        email: "reception@gmail.com",
        phone: "+971500000002",
        passwordHash: receptionPasswordHash,
        role: "Receptionist",
        assignedStation: "Reception Desk 1",
        status: "Active",
      },
      {
        firstName: "Ahmed",
        lastName: "Al Mansoori",
        email: "dr.ahmed@gmail.com",
        phone: "+971500000003",
        passwordHash: doctorPasswordHash,
        role: "Doctor",
        assignedStation: "Room 101",
        status: "Active",
      },
      {
        firstName: "Sara",
        lastName: "Khalid",
        email: "dr.sara@gmail.com",
        phone: "+971500000004",
        passwordHash: doctorPasswordHash,
        role: "Doctor",
        assignedStation: "Room 102",
        status: "Active",
      },
    ])
    .returning();

  const drAhmedUser = insertedUsers.find(
    (u) => u.email === "dr.ahmed@gmail.com",
  );
  const drSaraUser = insertedUsers.find((u) => u.email === "dr.sara@gmail.com");

  logger.info("Seeding doctors...");
  const insertedDoctors = await db
    .insert(doctors)
    .values([
      {
        firstName: "Ahmed",
        lastName: "Al Mansoori",
        specialty: "General Medicine",
        room: "Room 101",
        shiftHours: "08:00 AM - 04:00 PM",
        tokenPrefix: "DR",
        status: "Available",
        linkedUserId: drAhmedUser?.id ?? null,
      },
      {
        firstName: "Sara",
        lastName: "Khalid",
        specialty: "Cardiology",
        room: "Room 102",
        shiftHours: "09:00 AM - 05:00 PM",
        tokenPrefix: "CD",
        status: "Available",
        linkedUserId: drSaraUser?.id ?? null,
      },
    ])
    .returning();

  const drAhmed = insertedDoctors[0];
  const drSara = insertedDoctors[1];

  logger.info("Seeding 30 patients...");
  const insertedPatients = await db
    .insert(patients)
    .values(PATIENT_SEED_DATA)
    .returning();

  const now = new Date();
  const tokenDate = getUaeOperationalDate(now);
  const baseMs = now.getTime() - 60 * 60 * 1000;

  const tokenRows: NewToken[] = [];

  // 10 Reception tokens (CR01-CR05 Walk-in, CR06-CR10 Appointment)
  for (let i = 0; i < 10; i += 1) {
    const patient = insertedPatients[i];
    const isAppointment = i >= 5;
    const timestamp = new Date(baseMs + i * 60_000);
    tokenRows.push({
      tokenNumber: `CR${String(i + 1).padStart(2, "0")}`,
      tokenDate,
      patientName: patient.patientName,
      patientMeta: patient.phone,
      visitType: isAppointment ? "Appointment" : "Walk-in",
      stage: "Reception",
      status: "Waiting",
      assignedTo: "Reception Desk 1",
      doctorId: null,
      patientId: patient.id,
      slotDate: isAppointment ? tokenDate : null,
      slotTime: isAppointment ? APPOINTMENT_SLOTS[i - 5] : null,
      issuedAt: timestamp,
      stageUpdatedAt: timestamp,
    });
  }

  // 10 Doctor tokens (5 Walk-in, 5 Appointment split across Dr. Ahmed [DR] and Dr. Sara [CD])
  const doctorAssignments = [
    { doctor: drAhmed, seq: 1, visitType: "Walk-in" as const, slotIdx: null },
    { doctor: drAhmed, seq: 2, visitType: "Walk-in" as const, slotIdx: null },
    { doctor: drAhmed, seq: 3, visitType: "Walk-in" as const, slotIdx: null },
    { doctor: drSara, seq: 1, visitType: "Walk-in" as const, slotIdx: null },
    { doctor: drSara, seq: 2, visitType: "Walk-in" as const, slotIdx: null },
    {
      doctor: drAhmed,
      seq: 4,
      visitType: "Appointment" as const,
      slotIdx: 0,
    },
    {
      doctor: drAhmed,
      seq: 5,
      visitType: "Appointment" as const,
      slotIdx: 1,
    },
    { doctor: drSara, seq: 3, visitType: "Appointment" as const, slotIdx: 2 },
    { doctor: drSara, seq: 4, visitType: "Appointment" as const, slotIdx: 3 },
    { doctor: drSara, seq: 5, visitType: "Appointment" as const, slotIdx: 4 },
  ];

  for (let i = 0; i < 10; i += 1) {
    const patient = insertedPatients[10 + i];
    const assignment = doctorAssignments[i];
    const timestamp = new Date(baseMs + (10 + i) * 60_000);
    tokenRows.push({
      tokenNumber: `${assignment.doctor.tokenPrefix}${String(assignment.seq).padStart(2, "0")}`,
      tokenDate,
      patientName: patient.patientName,
      patientMeta: patient.phone,
      visitType: assignment.visitType,
      stage: "Consultation",
      status: "Waiting",
      assignedTo: assignment.doctor.room,
      doctorId: assignment.doctor.id,
      patientId: patient.id,
      slotDate: assignment.slotIdx !== null ? tokenDate : null,
      slotTime:
        assignment.slotIdx !== null
          ? APPOINTMENT_SLOTS[assignment.slotIdx]
          : null,
      issuedAt: timestamp,
      stageUpdatedAt: timestamp,
    });
  }

  // 10 Kiosk tokens (KS01-KS05 Walk-in, KS06-KS10 Appointment)
  for (let i = 0; i < 10; i += 1) {
    const patient = insertedPatients[20 + i];
    const isAppointment = i >= 5;
    const timestamp = new Date(baseMs + (20 + i) * 60_000);
    tokenRows.push({
      tokenNumber: `KS${String(i + 1).padStart(2, "0")}`,
      tokenDate,
      patientName: patient.patientName,
      patientMeta: patient.phone,
      visitType: isAppointment ? "Appointment" : "Walk-in",
      stage: "Reception",
      status: "Waiting",
      assignedTo: "Reception Desk 1",
      doctorId: null,
      patientId: patient.id,
      slotDate: isAppointment ? tokenDate : null,
      slotTime: isAppointment ? APPOINTMENT_SLOTS[i - 5] : null,
      issuedAt: timestamp,
      stageUpdatedAt: timestamp,
    });
  }

  logger.info("Seeding 30 tokens (10 Reception, 10 Doctor, 10 Kiosk)...");
  await db.insert(tokens).values(tokenRows);

  logger.info("Database reset and seed completed successfully.");
}

resetAndSeed().catch((error) => {
  const message =
    error instanceof Error ? (error.stack ?? error.message) : String(error);
  logger.error(`Failed to reset and seed database: ${message}`);
  process.exit(1);
});
