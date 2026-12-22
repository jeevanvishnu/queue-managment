import { boolean, pgTable, varchar } from "drizzle-orm/pg-core";

export const rolePermissions = pgTable("role_permissions", {
  id: varchar("id", { length: 50 }).primaryKey(),
  capability: varchar("capability", { length: 255 }).notNull(),
  description: varchar("description", { length: 500 }).notNull(),
  adminEnabled: boolean("admin_enabled").notNull().default(true),
  receptionistEnabled: boolean("receptionist_enabled").notNull().default(false),
  vitalsNurseEnabled: boolean("vitals_nurse_enabled").notNull().default(false),
  doctorEnabled: boolean("doctor_enabled").notNull().default(false),
});

export type RolePermission = typeof rolePermissions.$inferSelect;
export type NewRolePermission = typeof rolePermissions.$inferInsert;
