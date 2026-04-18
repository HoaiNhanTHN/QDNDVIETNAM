-- Payroll adjustment linkage migration
-- Adds reward/disciplinary payroll impact fields and normalized payroll adjustment table.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

ALTER TABLE "reward_records"
  ADD COLUMN IF NOT EXISTS "payroll_impact_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "payroll_impact_type" TEXT,
  ADD COLUMN IF NOT EXISTS "payroll_impact_amount" INTEGER,
  ADD COLUMN IF NOT EXISTS "payroll_impact_start_period" TEXT,
  ADD COLUMN IF NOT EXISTS "payroll_impact_end_period" TEXT;

ALTER TABLE "disciplinary_records"
  ADD COLUMN IF NOT EXISTS "payroll_impact_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "payroll_impact_type" TEXT,
  ADD COLUMN IF NOT EXISTS "payroll_impact_amount" INTEGER,
  ADD COLUMN IF NOT EXISTS "payroll_impact_start_period" TEXT,
  ADD COLUMN IF NOT EXISTS "payroll_impact_end_period" TEXT;

CREATE TABLE IF NOT EXISTS "payroll_adjustments" (
  "adjustment_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "soldier_id" TEXT NOT NULL,
  "period" TEXT NOT NULL,
  "source_type" TEXT NOT NULL,
  "source_record_id" TEXT NOT NULL,
  "decision_number" TEXT,
  "decision_date" TIMESTAMPTZ,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "direction" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active',
  "effective_from" TIMESTAMPTZ,
  "effective_to" TIMESTAMPTZ,
  "metadata" JSONB,
  "created_by" TEXT,
  "updated_by" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "payroll_adjustments_pkey" PRIMARY KEY ("adjustment_id")
);

CREATE INDEX IF NOT EXISTS "payroll_adjustments_period_idx" ON "payroll_adjustments"("period");
CREATE INDEX IF NOT EXISTS "payroll_adjustments_soldier_period_status_idx" ON "payroll_adjustments"("soldier_id", "period", "status");
CREATE INDEX IF NOT EXISTS "payroll_adjustments_source_type_source_record_id_idx" ON "payroll_adjustments"("source_type", "source_record_id");
CREATE UNIQUE INDEX IF NOT EXISTS "payroll_adjustments_source_period_unique" ON "payroll_adjustments"("soldier_id", "period", "source_type", "source_record_id");

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'soldiers') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.table_constraints
      WHERE constraint_name = 'payroll_adjustments_soldier_id_fkey'
    ) THEN
      ALTER TABLE "payroll_adjustments"
      ADD CONSTRAINT "payroll_adjustments_soldier_id_fkey"
      FOREIGN KEY ("soldier_id") REFERENCES "soldiers"("soldier_id")
      ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END IF;
END $$;

-- Backfill active monthly adjustments from existing reward/disciplinary records that already carry impact flags.
INSERT INTO "payroll_adjustments" (
  "adjustment_id", "soldier_id", "period", "source_type", "source_record_id", "decision_number", "decision_date",
  "title", "description", "direction", "amount", "status", "effective_from", "effective_to", "metadata"
)
SELECT
  gen_random_uuid(),
  r."soldier_id",
  COALESCE(NULLIF(r."payroll_impact_start_period", ''), to_char(r."decision_date", 'YYYY-MM')),
  'reward',
  r."reward_id",
  r."decision_number",
  r."decision_date",
  COALESCE(NULLIF(r."reward_type", ''), 'Khen thưởng'),
  r."reason",
  CASE LOWER(COALESCE(r."payroll_impact_type", 'bonus')) WHEN 'deduction' THEN 'deduction' ELSE 'bonus' END,
  GREATEST(COALESCE(r."payroll_impact_amount", 0), 0),
  CASE WHEN LOWER(COALESCE(r."status", 'pending')) = 'revoked' THEN 'canceled' ELSE 'active' END,
  r."effective_from",
  r."effective_to",
  jsonb_build_object('backfill', true)
FROM "reward_records" r
WHERE r."payroll_impact_enabled" = true
  AND COALESCE(r."payroll_impact_amount", 0) > 0
ON CONFLICT ("soldier_id", "period", "source_type", "source_record_id") DO NOTHING;

INSERT INTO "payroll_adjustments" (
  "adjustment_id", "soldier_id", "period", "source_type", "source_record_id", "decision_number", "decision_date",
  "title", "description", "direction", "amount", "status", "effective_from", "effective_to", "metadata"
)
SELECT
  gen_random_uuid(),
  d."soldier_id",
  COALESCE(NULLIF(d."payroll_impact_start_period", ''), to_char(d."decision_date", 'YYYY-MM')),
  'discipline',
  d."disciplinary_id",
  d."decision_number",
  d."decision_date",
  COALESCE(NULLIF(d."disciplinary_action", ''), 'Kỷ luật'),
  d."reason",
  CASE LOWER(COALESCE(d."payroll_impact_type", 'deduction')) WHEN 'bonus' THEN 'bonus' ELSE 'deduction' END,
  GREATEST(COALESCE(d."payroll_impact_amount", 0), 0),
  CASE WHEN LOWER(COALESCE(d."status", 'pending')) = 'revoked' THEN 'canceled' ELSE 'active' END,
  d."effective_from",
  d."effective_to",
  jsonb_build_object('backfill', true)
FROM "disciplinary_records" d
WHERE d."payroll_impact_enabled" = true
  AND COALESCE(d."payroll_impact_amount", 0) > 0
ON CONFLICT ("soldier_id", "period", "source_type", "source_record_id") DO NOTHING;
