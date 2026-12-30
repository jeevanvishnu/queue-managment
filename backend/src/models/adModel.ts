import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const adMediaTypeEnum = pgEnum("ad_media_type", ["image", "video"]);

export const adDisplayTargetEnum = pgEnum("ad_display_target", [
  "all",
  "kiosk",
  "reception",
  "doctor",
  "floor",
]);

export type AdMediaType = (typeof adMediaTypeEnum.enumValues)[number];
export type AdDisplayTarget = (typeof adDisplayTargetEnum.enumValues)[number];

export const ads = pgTable("ads", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 255 }).notNull(),
  mediaType: adMediaTypeEnum("media_type").notNull(),
  cloudinaryPublicId: varchar("cloudinary_public_id", {
    length: 500,
  }).notNull(),
  cloudinaryUrl: varchar("cloudinary_url", { length: 1000 }).notNull(),
  durationSec: integer("duration_sec").notNull().default(10),
  displayTarget: adDisplayTargetEnum("display_target").notNull().default("all"),
  targetFloor: varchar("target_floor", { length: 100 }),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Ad = typeof ads.$inferSelect;
export type NewAd = typeof ads.$inferInsert;

export const adBottomTexts = pgTable("ad_bottom_texts", {
  id: uuid("id").primaryKey().defaultRandom(),
  text: text("text").notNull(),
  displayTarget: adDisplayTargetEnum("display_target").notNull().default("all"),
  targetFloor: varchar("target_floor", { length: 100 }),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type AdBottomText = typeof adBottomTexts.$inferSelect;
export type NewAdBottomText = typeof adBottomTexts.$inferInsert;
