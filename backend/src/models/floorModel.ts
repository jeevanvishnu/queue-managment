import {
  boolean,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { doctors } from "./doctorModel.js";

export const floorAssignments = pgTable("floor_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  floor: varchar("floor", { length: 100 }).notNull(),
  roomNo: varchar("room_no", { length: 100 }).notNull().default(""),
  specialist: varchar("specialist", { length: 255 }).notNull(),
  doctorId: uuid("doctor_id").references(() => doctors.id, {
    onDelete: "set null",
  }),
  doctorName: varchar("doctor_name", { length: 255 }).notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type FloorAssignment = typeof floorAssignments.$inferSelect;
export type NewFloorAssignment = typeof floorAssignments.$inferInsert;
