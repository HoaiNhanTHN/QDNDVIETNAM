-- Reward/discipline targeting hardening for individual vs unit workflows
ALTER TABLE "reward_records"
  ADD COLUMN IF NOT EXISTS "target_type" TEXT NOT NULL DEFAULT 'individual',
  ADD COLUMN IF NOT EXISTS "target_soldier_id" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "target_unit" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "source_scope_id" UUID;

ALTER TABLE "disciplinary_records"
  ADD COLUMN IF NOT EXISTS "target_type" TEXT NOT NULL DEFAULT 'individual',
  ADD COLUMN IF NOT EXISTS "target_soldier_id" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "target_unit" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "source_scope_id" UUID;

-- Backfill existing rows as individual-target records
UPDATE "reward_records"
SET
  "target_type" = 'individual',
  "target_soldier_id" = COALESCE(NULLIF("target_soldier_id", ''), "soldier_id"),
  "target_unit" = COALESCE("target_unit", '')
WHERE COALESCE("target_soldier_id", '') = '';

UPDATE "disciplinary_records"
SET
  "target_type" = 'individual',
  "target_soldier_id" = COALESCE(NULLIF("target_soldier_id", ''), "soldier_id"),
  "target_unit" = COALESCE("target_unit", '')
WHERE COALESCE("target_soldier_id", '') = '';

CREATE INDEX IF NOT EXISTS "reward_records_target_type_idx" ON "reward_records"("target_type");
CREATE INDEX IF NOT EXISTS "reward_records_target_unit_idx" ON "reward_records"("target_unit");
CREATE INDEX IF NOT EXISTS "reward_records_source_scope_id_idx" ON "reward_records"("source_scope_id");

CREATE INDEX IF NOT EXISTS "disciplinary_records_target_type_idx" ON "disciplinary_records"("target_type");
CREATE INDEX IF NOT EXISTS "disciplinary_records_target_unit_idx" ON "disciplinary_records"("target_unit");
CREATE INDEX IF NOT EXISTS "disciplinary_records_source_scope_id_idx" ON "disciplinary_records"("source_scope_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'reward_records_target_decision_unique'
  ) THEN
    ALTER TABLE "reward_records"
      ADD CONSTRAINT "reward_records_target_decision_unique"
      UNIQUE ("target_type", "target_soldier_id", "target_unit", "decision_number", "decision_date");
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'disciplinary_records_target_decision_unique'
  ) THEN
    ALTER TABLE "disciplinary_records"
      ADD CONSTRAINT "disciplinary_records_target_decision_unique"
      UNIQUE ("target_type", "target_soldier_id", "target_unit", "decision_number", "decision_date");
  END IF;
END $$;
