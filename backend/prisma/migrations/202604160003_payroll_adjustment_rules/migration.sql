-- Add full payroll adjustment business rule fields

ALTER TABLE "reward_records"
  ADD COLUMN IF NOT EXISTS "payroll_impact_calc_type" TEXT NOT NULL DEFAULT 'fixed_amount',
  ADD COLUMN IF NOT EXISTS "payroll_impact_scope" TEXT NOT NULL DEFAULT 'one-time',
  ADD COLUMN IF NOT EXISTS "payroll_impact_apply_statuses" TEXT[] NOT NULL DEFAULT ARRAY['approved','executed'],
  ADD COLUMN IF NOT EXISTS "payroll_impact_value" DOUBLE PRECISION;

ALTER TABLE "disciplinary_records"
  ADD COLUMN IF NOT EXISTS "payroll_impact_calc_type" TEXT NOT NULL DEFAULT 'fixed_amount',
  ADD COLUMN IF NOT EXISTS "payroll_impact_scope" TEXT NOT NULL DEFAULT 'one-time',
  ADD COLUMN IF NOT EXISTS "payroll_impact_apply_statuses" TEXT[] NOT NULL DEFAULT ARRAY['approved','executed'],
  ADD COLUMN IF NOT EXISTS "payroll_impact_value" DOUBLE PRECISION;

ALTER TABLE "payroll_adjustments"
  ADD COLUMN IF NOT EXISTS "source_id" TEXT,
  ADD COLUMN IF NOT EXISTS "calc_type" TEXT NOT NULL DEFAULT 'fixed_amount',
  ADD COLUMN IF NOT EXISTS "value" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "amount_resolved" INTEGER;

UPDATE "payroll_adjustments"
SET "source_id" = COALESCE("source_id", "source_record_id"),
    "calc_type" = COALESCE("calc_type", 'fixed_amount'),
    "value" = COALESCE("value", "amount"::double precision),
    "amount_resolved" = COALESCE("amount_resolved", "amount")
WHERE "source_id" IS NULL OR "value" IS NULL OR "amount_resolved" IS NULL;

ALTER TABLE "payroll_adjustments"
  ALTER COLUMN "source_id" SET NOT NULL;
