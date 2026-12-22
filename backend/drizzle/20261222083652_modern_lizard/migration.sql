CREATE TYPE "user_role" AS ENUM('Admin', 'Receptionist', 'Vitals Nurse', 'Doctor');--> statement-breakpoint
CREATE TYPE "user_status" AS ENUM('Active', 'Disabled');--> statement-breakpoint
CREATE TYPE "doctor_status" AS ENUM('Available', 'In Consultation', 'On Break', 'Offline');--> statement-breakpoint
CREATE TYPE "token_stage" AS ENUM('Reception', 'Vital Signs', 'Consultation', 'Completed');--> statement-breakpoint
CREATE TYPE "token_status" AS ENUM('Waiting', 'In Progress', 'On Hold', 'Delayed', 'Completed');--> statement-breakpoint
CREATE TYPE "visit_type" AS ENUM('Walk-in', 'Appointment');--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL UNIQUE,
	"phone" varchar(50) DEFAULT '—' NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"role" "user_role" NOT NULL,
	"assigned_station" varchar(255) NOT NULL,
	"status" "user_status" DEFAULT 'Active'::"user_status" NOT NULL,
	"last_login_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "doctors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" varchar(255) NOT NULL,
	"qualification" varchar(255) NOT NULL,
	"specialty" varchar(255) NOT NULL,
	"room" varchar(100) NOT NULL,
	"shift_hours" varchar(100) NOT NULL,
	"status" "doctor_status" DEFAULT 'Available'::"doctor_status" NOT NULL,
	"linked_user_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"token_number" varchar(50) NOT NULL,
	"patient_name" varchar(255) NOT NULL,
	"patient_meta" varchar(255) NOT NULL,
	"visit_type" "visit_type" NOT NULL,
	"stage" "token_stage" DEFAULT 'Reception'::"token_stage" NOT NULL,
	"status" "token_status" DEFAULT 'Waiting'::"token_status" NOT NULL,
	"assigned_to" varchar(255) NOT NULL,
	"doctor_id" uuid,
	"vitals" jsonb,
	"consultation_notes" text,
	"slot_date" varchar(50),
	"slot_time" varchar(50),
	"issued_at" timestamp DEFAULT now() NOT NULL,
	"stage_updated_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "role_permissions" (
	"id" varchar(50) PRIMARY KEY,
	"capability" varchar(255) NOT NULL,
	"description" varchar(500) NOT NULL,
	"admin_enabled" boolean DEFAULT true NOT NULL,
	"receptionist_enabled" boolean DEFAULT false NOT NULL,
	"vitals_nurse_enabled" boolean DEFAULT false NOT NULL,
	"doctor_enabled" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_linked_user_id_users_id_fkey" FOREIGN KEY ("linked_user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "tokens" ADD CONSTRAINT "tokens_doctor_id_doctors_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE SET NULL;