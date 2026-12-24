ALTER TABLE "doctors" ADD COLUMN "first_name" varchar(120) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "doctors" ADD COLUMN "last_name" varchar(120) DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "doctors" SET "first_name" = split_part(trim("name"), ' ', 1), "last_name" = CASE WHEN position(' ' in trim("name")) > 0 THEN trim(substring(trim("name") from position(' ' in trim("name")) + 1)) ELSE '' END WHERE "first_name" = '' AND "name" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "doctors" DROP COLUMN "name";