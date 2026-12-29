import { sql } from "drizzle-orm";
import {
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const patients = pgTable(
  "patients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    patientName: varchar("patient_name", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 64 }).notNull(),
    visitCount: integer("visit_count").notNull().default(1),
    lastVisitAt: timestamp("last_visit_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("patients_name_phone_unique").on(
      sql`lower(trim(${table.patientName}))`,
      table.phone,
    ),
  ],
);

export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;
