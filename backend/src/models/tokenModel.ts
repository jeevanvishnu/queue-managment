import {
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { doctors } from "./doctorModel.js";
import { patients } from "./patientModel.js";

export const visitTypeEnum = pgEnum("visit_type", ["Walk-in", "Appointment"]);

export const tokenStageEnum = pgEnum("token_stage", [
  "Reception",
  "Vital Signs",
  "Consultation",
  "Completed",
]);

export const tokenStatusEnum = pgEnum("token_status", [
  "Waiting",
  "In Progress",
  "On Hold",
  "Delayed",
  "Completed",
]);

export const tokens = pgTable(
  "tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tokenNumber: varchar("token_number", { length: 50 }).notNull(),
    tokenDate: varchar("token_date", { length: 10 }).notNull(),
    patientName: varchar("patient_name", { length: 255 }).notNull(),
    patientMeta: varchar("patient_meta", { length: 255 }),
    visitType: visitTypeEnum("visit_type").notNull(),
    stage: tokenStageEnum("stage").notNull().default("Reception"),
    status: tokenStatusEnum("status").notNull().default("Waiting"),
    assignedTo: varchar("assigned_to", { length: 255 }).notNull(),
    doctorId: uuid("doctor_id").references(() => doctors.id, {
      onDelete: "set null",
    }),
    patientId: uuid("patient_id").references(() => patients.id, {
      onDelete: "set null",
    }),
    slotDate: varchar("slot_date", { length: 50 }),
    slotTime: varchar("slot_time", { length: 50 }),
    issuedAt: timestamp("issued_at").notNull().defaultNow(),
    stageUpdatedAt: timestamp("stage_updated_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
  },
  (table) => [
    uniqueIndex("tokens_number_date_unique").on(
      table.tokenNumber,
      table.tokenDate,
    ),
  ],
);

export type Token = typeof tokens.$inferSelect;
export type NewToken = typeof tokens.$inferInsert;
export type VisitType = (typeof visitTypeEnum.enumValues)[number];
export type TokenStage = (typeof tokenStageEnum.enumValues)[number];
export type TokenStatus = (typeof tokenStatusEnum.enumValues)[number];
