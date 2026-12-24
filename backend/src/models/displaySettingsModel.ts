import {
  boolean,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const displaySettings = pgTable("display_settings", {
  id: varchar("id", { length: 50 }).primaryKey().default("default"),
  kioskDisplayEnabled: boolean("kiosk_display_enabled").notNull().default(true),
  kioskOfflineMessage: text("kiosk_offline_message")
    .notNull()
    .default(
      "Self-service kiosk is currently unavailable. Please proceed to the Reception desk.",
    ),
  tvDisplayEnabled: boolean("tv_display_enabled").notNull().default(true),
  receptionTvEnabled: boolean("reception_tv_enabled").notNull().default(true),
  doctorTvEnabled: boolean("doctor_tv_enabled").notNull().default(true),
  tvOfflineMessage: text("tv_offline_message")
    .notNull()
    .default(
      "Waiting-room display is currently paused. Please listen for staff announcements.",
    ),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type DisplaySettings = typeof displaySettings.$inferSelect;
export type NewDisplaySettings = typeof displaySettings.$inferInsert;
