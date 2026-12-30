import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./userModel.js";

export const doctorStatusEnum = pgEnum("doctor_status", [
  "Available",
  "In Consultation",
  "On Break",
  "Offline",
]);

export const doctors = pgTable("doctors", {
  id: uuid("id").defaultRandom().primaryKey(),
  firstName: varchar("first_name", { length: 120 }).notNull().default(""),
  lastName: varchar("last_name", { length: 120 }).notNull().default(""),
  specialty: varchar("specialty", { length: 255 }).notNull(),
  room: varchar("room", { length: 100 }).notNull(),
  shiftHours: varchar("shift_hours", { length: 100 }).notNull(),
  tokenPrefix: varchar("token_prefix", { length: 20 }).notNull().unique(),
  status: doctorStatusEnum("status").notNull().default("Available"),
  appointmentEnabled: boolean("appointment_enabled").notNull().default(false),
  slotDurationMinutes: integer("slot_duration_minutes").notNull().default(30),
  linkedUserId: uuid("linked_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Doctor = typeof doctors.$inferSelect;
export type NewDoctor = typeof doctors.$inferInsert;
export type DoctorStatus = (typeof doctorStatusEnum.enumValues)[number];
