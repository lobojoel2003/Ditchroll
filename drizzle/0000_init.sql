CREATE TABLE "assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text DEFAULT 'other' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"acquired_on" date,
	"cost_cents" integer,
	"condition" text DEFAULT 'good' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" integer NOT NULL,
	"parciante_id" integer NOT NULL,
	"peones" integer DEFAULT 1 NOT NULL,
	"method" text DEFAULT 'manual' NOT NULL,
	"checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	"client_id" text
);
--> statement-breakpoint
CREATE TABLE "charges" (
	"id" serial PRIMARY KEY NOT NULL,
	"parciante_id" integer NOT NULL,
	"kind" text NOT NULL,
	"year" integer NOT NULL,
	"description" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"due_date" date,
	"cleaning_event_id" integer,
	"voided" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cleaning_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"date" date NOT NULL,
	"meet_time" text DEFAULT '07:00' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"fines_assessed_at" timestamp with time zone,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meetings" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text DEFAULT 'regular' NOT NULL,
	"held_on" date NOT NULL,
	"start_time" text DEFAULT '18:00' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"agenda" text DEFAULT '' NOT NULL,
	"present_officer_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"public_attendees" text DEFAULT '' NOT NULL,
	"minutes" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"draft_ready_on" date,
	"approved_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "motions" (
	"id" serial PRIMARY KEY NOT NULL,
	"meeting_id" integer NOT NULL,
	"seq" integer NOT NULL,
	"text" text NOT NULL,
	"moved_by" integer,
	"seconded_by" integer,
	"votes" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "officers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"title" text DEFAULT 'commissioner' NOT NULL,
	"term_start" date,
	"term_end" date,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parciantes" (
	"id" serial PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"locale" text DEFAULT 'es' NOT NULL,
	"sms_opt_in" boolean DEFAULT true NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "parciantes_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"parciante_id" integer NOT NULL,
	"receipt_no" integer NOT NULL,
	"paid_on" date NOT NULL,
	"amount_cents" integer NOT NULL,
	"method" text DEFAULT 'cash' NOT NULL,
	"reference" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_by" integer,
	"voided" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_receipt_no_unique" UNIQUE("receipt_no")
);
--> statement-breakpoint
CREATE TABLE "records_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"requester_name" text NOT NULL,
	"contact" text DEFAULT '' NOT NULL,
	"received_on" date NOT NULL,
	"description" text NOT NULL,
	"status" text DEFAULT 'received' NOT NULL,
	"acknowledged_on" date,
	"closed_on" date,
	"response_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"acequia_name" text NOT NULL,
	"county" text DEFAULT '' NOT NULL,
	"state" text DEFAULT 'NM' NOT NULL,
	"timezone" text DEFAULT 'America/Denver' NOT NULL,
	"default_locale" text DEFAULT 'es' NOT NULL,
	"fiscal_year_start_month" integer DEFAULT 1 NOT NULL,
	"dues_mode" text DEFAULT 'per_acre' NOT NULL,
	"dues_rate_cents" integer DEFAULT 2500 NOT NULL,
	"dues_base_cents" integer DEFAULT 0 NOT NULL,
	"labor_mode" text DEFAULT 'per_acre' NOT NULL,
	"labor_rate" double precision DEFAULT 1 NOT NULL,
	"labor_minimum" integer DEFAULT 1 NOT NULL,
	"fine_cents_per_peon" integer DEFAULT 5000 NOT NULL,
	"turn_lead_minutes" integer DEFAULT 60 NOT NULL,
	"turn_min_minutes" integer DEFAULT 15 NOT NULL,
	"turn_rounding_minutes" integer DEFAULT 5 NOT NULL,
	"auditor_tier1_max_cents" integer DEFAULT 1000000 NOT NULL,
	"auditor_tier2_max_cents" integer DEFAULT 5000000 NOT NULL,
	"holidays" text DEFAULT '' NOT NULL,
	"sms_signature" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sms_outbox" (
	"id" serial PRIMARY KEY NOT NULL,
	"to" text NOT NULL,
	"body" text NOT NULL,
	"kind" text NOT NULL,
	"parciante_id" integer,
	"turn_id" integer,
	"status" text DEFAULT 'queued' NOT NULL,
	"provider" text DEFAULT '' NOT NULL,
	"provider_id" text DEFAULT '' NOT NULL,
	"error" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sync_receipts" (
	"client_id" text PRIMARY KEY NOT NULL,
	"applied_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tracts" (
	"id" serial PRIMARY KEY NOT NULL,
	"parciante_id" integer NOT NULL,
	"name" text NOT NULL,
	"acres" double precision DEFAULT 0 NOT NULL,
	"shares" double precision DEFAULT 1 NOT NULL,
	"water_right_file" text DEFAULT '' NOT NULL,
	"priority_date" text DEFAULT '' NOT NULL,
	"headgate" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"kind" text NOT NULL,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"payee" text DEFAULT '' NOT NULL,
	"reference" text DEFAULT '' NOT NULL,
	"payment_id" integer,
	"voided" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "turn_schedules" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"cycle_hours" double precision NOT NULL,
	"cycles" integer DEFAULT 1 NOT NULL,
	"supply_percent" integer DEFAULT 100 NOT NULL,
	"basis" text DEFAULT 'acres' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "turns" (
	"id" serial PRIMARY KEY NOT NULL,
	"schedule_id" integer NOT NULL,
	"tract_id" integer NOT NULL,
	"parciante_id" integer NOT NULL,
	"cycle" integer DEFAULT 1 NOT NULL,
	"seq" integer NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"minutes" integer NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"notified_at" timestamp with time zone,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"locale" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_event_id_cleaning_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."cleaning_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_parciante_id_parciantes_id_fk" FOREIGN KEY ("parciante_id") REFERENCES "public"."parciantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charges" ADD CONSTRAINT "charges_parciante_id_parciantes_id_fk" FOREIGN KEY ("parciante_id") REFERENCES "public"."parciantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charges" ADD CONSTRAINT "charges_cleaning_event_id_cleaning_events_id_fk" FOREIGN KEY ("cleaning_event_id") REFERENCES "public"."cleaning_events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motions" ADD CONSTRAINT "motions_meeting_id_meetings_id_fk" FOREIGN KEY ("meeting_id") REFERENCES "public"."meetings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motions" ADD CONSTRAINT "motions_moved_by_officers_id_fk" FOREIGN KEY ("moved_by") REFERENCES "public"."officers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motions" ADD CONSTRAINT "motions_seconded_by_officers_id_fk" FOREIGN KEY ("seconded_by") REFERENCES "public"."officers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_parciante_id_parciantes_id_fk" FOREIGN KEY ("parciante_id") REFERENCES "public"."parciantes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sms_outbox" ADD CONSTRAINT "sms_outbox_parciante_id_parciantes_id_fk" FOREIGN KEY ("parciante_id") REFERENCES "public"."parciantes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sms_outbox" ADD CONSTRAINT "sms_outbox_turn_id_turns_id_fk" FOREIGN KEY ("turn_id") REFERENCES "public"."turns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracts" ADD CONSTRAINT "tracts_parciante_id_parciantes_id_fk" FOREIGN KEY ("parciante_id") REFERENCES "public"."parciantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turns" ADD CONSTRAINT "turns_schedule_id_turn_schedules_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."turn_schedules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turns" ADD CONSTRAINT "turns_tract_id_tracts_id_fk" FOREIGN KEY ("tract_id") REFERENCES "public"."tracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turns" ADD CONSTRAINT "turns_parciante_id_parciantes_id_fk" FOREIGN KEY ("parciante_id") REFERENCES "public"."parciantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_event_parciante_uq" ON "attendance" USING btree ("event_id","parciante_id");--> statement-breakpoint
CREATE INDEX "charges_parciante_idx" ON "charges" USING btree ("parciante_id");--> statement-breakpoint
CREATE INDEX "charges_year_idx" ON "charges" USING btree ("year");--> statement-breakpoint
CREATE INDEX "parciantes_name_idx" ON "parciantes" USING btree ("last_name","first_name");--> statement-breakpoint
CREATE INDEX "payments_parciante_idx" ON "payments" USING btree ("parciante_id");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sms_outbox_created_idx" ON "sms_outbox" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "tracts_parciante_idx" ON "tracts" USING btree ("parciante_id");--> statement-breakpoint
CREATE INDEX "transactions_date_idx" ON "transactions" USING btree ("date");--> statement-breakpoint
CREATE INDEX "transactions_payment_idx" ON "transactions" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "turns_schedule_idx" ON "turns" USING btree ("schedule_id","starts_at");--> statement-breakpoint
CREATE INDEX "turns_starts_idx" ON "turns" USING btree ("starts_at");