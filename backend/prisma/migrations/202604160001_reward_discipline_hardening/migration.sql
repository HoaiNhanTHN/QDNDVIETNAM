-- Reward/Discipline hardening migration
-- Safe for existing data: dedupe before unique index creation.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS "reward_records" (
  "reward_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "soldier_id" TEXT NOT NULL,
  "decision_number" TEXT NOT NULL,
  "decision_date" TIMESTAMPTZ NOT NULL,
  "issued_by" TEXT,
  "attachments" JSONB,
  "effective_from" TIMESTAMPTZ,
  "effective_to" TIMESTAMPTZ,
  "reward_type" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "level" TEXT,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "notes" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "reward_records_pkey" PRIMARY KEY ("reward_id")
);

CREATE TABLE IF NOT EXISTS "disciplinary_records" (
  "disciplinary_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "soldier_id" TEXT NOT NULL,
  "decision_number" TEXT NOT NULL,
  "decision_date" TIMESTAMPTZ NOT NULL,
  "issued_by" TEXT,
  "attachments" JSONB,
  "effective_from" TIMESTAMPTZ,
  "effective_to" TIMESTAMPTZ,
  "violation_type" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "disciplinary_action" TEXT NOT NULL,
  "level" TEXT,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "notes" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "disciplinary_records_pkey" PRIMARY KEY ("disciplinary_id")
);

ALTER TABLE "reward_records"
  ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS "notes" TEXT,
  ADD COLUMN IF NOT EXISTS "level" TEXT,
  ADD COLUMN IF NOT EXISTS "issued_by" TEXT,
  ADD COLUMN IF NOT EXISTS "attachments" JSONB,
  ADD COLUMN IF NOT EXISTS "effective_from" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "effective_to" TIMESTAMPTZ;

ALTER TABLE "disciplinary_records"
  ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS "notes" TEXT,
  ADD COLUMN IF NOT EXISTS "level" TEXT,
  ADD COLUMN IF NOT EXISTS "issued_by" TEXT,
  ADD COLUMN IF NOT EXISTS "attachments" JSONB,
  ADD COLUMN IF NOT EXISTS "effective_from" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "effective_to" TIMESTAMPTZ;

-- Keep the newest row by updated_at/created_at for duplicated decision tuple.
DELETE FROM "reward_records" t
USING (
  SELECT ctid,
         ROW_NUMBER() OVER (
           PARTITION BY "soldier_id", "decision_number", "decision_date"
           ORDER BY COALESCE("updated_at", NOW()) DESC, COALESCE("created_at", NOW()) DESC
         ) AS rn
  FROM "reward_records"
) d
WHERE t.ctid = d.ctid
  AND d.rn > 1;

DELETE FROM "disciplinary_records" t
USING (
  SELECT ctid,
         ROW_NUMBER() OVER (
           PARTITION BY "soldier_id", "decision_number", "decision_date"
           ORDER BY COALESCE("updated_at", NOW()) DESC, COALESCE("created_at", NOW()) DESC
         ) AS rn
  FROM "disciplinary_records"
) d
WHERE t.ctid = d.ctid
  AND d.rn > 1;

CREATE INDEX IF NOT EXISTS "reward_records_soldier_id_idx" ON "reward_records"("soldier_id");
CREATE INDEX IF NOT EXISTS "reward_records_decision_date_idx" ON "reward_records"("decision_date");
CREATE INDEX IF NOT EXISTS "reward_records_status_idx" ON "reward_records"("status");
CREATE UNIQUE INDEX IF NOT EXISTS "reward_records_soldier_decision_unique" ON "reward_records"("soldier_id", "decision_number", "decision_date");

CREATE INDEX IF NOT EXISTS "disciplinary_records_soldier_id_idx" ON "disciplinary_records"("soldier_id");
CREATE INDEX IF NOT EXISTS "disciplinary_records_decision_date_idx" ON "disciplinary_records"("decision_date");
CREATE INDEX IF NOT EXISTS "disciplinary_records_status_idx" ON "disciplinary_records"("status");
CREATE UNIQUE INDEX IF NOT EXISTS "disciplinary_records_soldier_decision_unique" ON "disciplinary_records"("soldier_id", "decision_number", "decision_date");

-- Optional FK hardening if soldiers table exists and FK missing.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'soldiers') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.table_constraints
      WHERE constraint_name = 'reward_records_soldier_id_fkey'
    ) THEN
      ALTER TABLE "reward_records"
      ADD CONSTRAINT "reward_records_soldier_id_fkey"
      FOREIGN KEY ("soldier_id") REFERENCES "soldiers"("soldier_id")
      ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.table_constraints
      WHERE constraint_name = 'disciplinary_records_soldier_id_fkey'
    ) THEN
      ALTER TABLE "disciplinary_records"
      ADD CONSTRAINT "disciplinary_records_soldier_id_fkey"
      FOREIGN KEY ("soldier_id") REFERENCES "soldiers"("soldier_id")
      ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END IF;
END $$;
