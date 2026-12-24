import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const adsLayoutModeEnum = pgEnum("ads_layout_mode", [
  "Split Screen",
  "Side by Side",
  "Bottom Banner",
  "Full Screen",
  "Off",
]);

export const tvLayoutModeEnum = pgEnum("tv_layout_mode", [
  "Split View",
  "Stage-wise Board",
  "Doctor-wise Grid",
]);

export type AdsLayoutMode = (typeof adsLayoutModeEnum.enumValues)[number];
export type TvLayoutMode = (typeof tvLayoutModeEnum.enumValues)[number];

export const displaySettings = pgTable("display_settings", {
  id: varchar("id", { length: 50 }).primaryKey().default("default"),
  kioskDisplayEnabled: boolean("kiosk_display_enabled").notNull().default(true),
  kioskOfflineMessage: text("kiosk_offline_message")
    .notNull()
    .default(
      "Self-service kiosk is currently unavailable. Please proceed to the Reception desk.",
    ),
  headline: varchar("headline", { length: 255 })
    .notNull()
    .default("Get Your Queue Token"),
  showLogo: boolean("show_logo").notNull().default(true),
  enableWalkIn: boolean("enable_walk_in").notNull().default(true),
  enableAppointment: boolean("enable_appointment").notNull().default(true),
  footerNote: varchar("footer_note", { length: 500 })
    .notNull()
    .default("Please take a seat after receiving your token."),
  languages: jsonb("languages")
    .$type<string[]>()
    .notNull()
    .default(["en", "ar"]),
  adsScreenText: text("ads_screen_text")
    .notNull()
    .default("Clinic Promotion & Health Awareness Display"),
  adsLayoutMode: adsLayoutModeEnum("ads_layout_mode")
    .notNull()
    .default("Split Screen"),
  tvDisplayEnabled: boolean("tv_display_enabled").notNull().default(true),
  receptionTvEnabled: boolean("reception_tv_enabled").notNull().default(true),
  doctorTvEnabled: boolean("doctor_tv_enabled").notNull().default(true),
  tvOfflineMessage: text("tv_offline_message")
    .notNull()
    .default(
      "Waiting-room display is currently paused. Please listen for staff announcements.",
    ),
  layoutMode: tvLayoutModeEnum("layout_mode").notNull().default("Split View"),
  showRoomNumber: boolean("show_room_number").notNull().default(true),
  showDoctorName: boolean("show_doctor_name").notNull().default(true),
  showWaitEstimate: boolean("show_wait_estimate").notNull().default(true),
  tickerEnabled: boolean("ticker_enabled").notNull().default(true),
  tickerText: text("ticker_text")
    .notNull()
    .default("Welcome to Metro Starcare. Please keep your token ready."),
  chimeEnabled: boolean("chime_enabled").notNull().default(true),
  voiceCalloutEnabled: boolean("voice_callout_enabled")
    .notNull()
    .default(false),
  refreshSeconds: integer("refresh_seconds").notNull().default(5),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type DisplaySettings = typeof displaySettings.$inferSelect;
export type NewDisplaySettings = typeof displaySettings.$inferInsert;
