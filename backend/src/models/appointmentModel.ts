import { pgEnum, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { doctors } from "./doctorModel.js";
import { patients } from "./patientModel.js";
import { tokens } from "./tokenModel.js";

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "Booked",
  "Checked-In",
  "Cancelled",
]);

export const appointments = pgTable("appointments", {
  id: uuid("id").defaultRandom().primaryKey(),
  doctorId: uuid("doctor_id")
    .notNull()
    .references(() => doctors.id, { onDelete: "cascade" }),
  patientId: uuid("patient_id").references(() => patients.id, {
    onDelete: "set null",
  }),
  patientName: varchar("patient_name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }).notNull(),
  slotDate: varchar("slot_date", { length: 10 }).notNull(),
  slotTime: varchar("slot_time", { length: 10 }).notNull(),
  status: appointmentStatusEnum("status").notNull().default("Booked"),
  tokenId: uuid("token_id").references(() => tokens.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Appointment = typeof appointments.$inferSelect;
export type NewAppointment = typeof appointments.$inferInsert;
export type AppointmentStatus = (typeof appointmentStatusEnum.enumValues)[number];
