ALTER TABLE "doctors" ADD COLUMN "token_prefix" varchar(20);--> statement-breakpoint
WITH numbered_doctors AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at, id) AS rn
  FROM "doctors"
)
UPDATE "doctors" d
SET "token_prefix" = 'DR' || nd.rn
FROM numbered_doctors nd
WHERE d.id = nd.id AND d."token_prefix" IS NULL;--> statement-breakpoint
ALTER TABLE "doctors" ALTER COLUMN "token_prefix" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "tokens" ADD COLUMN "token_date" varchar(10);--> statement-breakpoint
UPDATE "tokens"
SET "token_date" = TO_CHAR(
  (issued_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Dubai') - INTERVAL '6 hours 30 minutes',
  'YYYY-MM-DD'
)
WHERE "token_date" IS NULL;--> statement-breakpoint
ALTER TABLE "tokens" ALTER COLUMN "token_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_token_prefix_key" UNIQUE("token_prefix");--> statement-breakpoint
CREATE UNIQUE INDEX "tokens_number_date_unique" ON "tokens" ("token_number","token_date");
