-- Equipment manager_id upgrade for Kho trang bi
-- Run manually on PostgreSQL before deploying new backend if schema is not yet updated.

ALTER TABLE equipment ADD COLUMN IF NOT EXISTS manager_id text;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS manager_name text;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS purchase_date text;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS purchase_cost double precision;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS warranty_until text;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS commissioning_date text;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS maintenance_interval_days integer DEFAULT 45;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS maintenance_interval_hours integer;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS maintenance_interval_usage_count integer;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS criticality_level text DEFAULT 'Trung bình';

-- Backfill display cache for old records that only had manager text.
UPDATE equipment
SET manager_name = manager
WHERE manager_name IS NULL
  AND manager IS NOT NULL
  AND btrim(manager) <> '';

-- Ensure positive default for maintenance interval.
UPDATE equipment
SET maintenance_interval_days = 45
WHERE maintenance_interval_days IS NULL OR maintenance_interval_days < 1;

-- Optional FK (safe to run after soldier table is stable).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'equipment_manager_id_fkey'
  ) THEN
    ALTER TABLE equipment
    ADD CONSTRAINT equipment_manager_id_fkey
    FOREIGN KEY (manager_id) REFERENCES soldiers(soldier_id)
    ON DELETE SET NULL;
  END IF;
END $$;

-- Unit hierarchy table for assignment scope by unit.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'UnitType') THEN
    CREATE TYPE "UnitType" AS ENUM (
      'QUAN_KHU',
      'QUAN_DOAN',
      'SU_DOAN',
      'TRUNG_DOAN',
      'TIEU_DOAN',
      'DAI_DOI',
      'TRUNG_DOI',
      'TIEU_DOI'
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS units (
  unit_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  code text UNIQUE,
  type "UnitType" NOT NULL DEFAULT 'TIEU_DOI',
  parent_unit_id uuid NULL,
  level integer DEFAULT 1,
  status text NOT NULL DEFAULT 'active',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'units_parent_unit_id_fkey'
  ) THEN
    ALTER TABLE units
    ADD CONSTRAINT units_parent_unit_id_fkey
    FOREIGN KEY (parent_unit_id) REFERENCES units(unit_id)
    ON DELETE SET NULL;
  END IF;
END $$;

-- Assignment lifecycle for equipment manager governance.
CREATE TABLE IF NOT EXISTS equipment_manager_assignments (
  assignment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  soldier_id text NOT NULL,
  assignment_type text NOT NULL DEFAULT 'equipment_manager',
  scope_type text NOT NULL,
  scope_value text NOT NULL,
  managing_unit text,
  status text NOT NULL DEFAULT 'pending',
  approved_by uuid,
  approved_at timestamptz,
  effective_from timestamptz,
  effective_to timestamptz,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'equipment_manager_assignments_soldier_id_fkey'
  ) THEN
    ALTER TABLE equipment_manager_assignments
    ADD CONSTRAINT equipment_manager_assignments_soldier_id_fkey
    FOREIGN KEY (soldier_id) REFERENCES soldiers(soldier_id)
    ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'equipment_manager_assignments_approved_by_fkey'
  ) THEN
    ALTER TABLE equipment_manager_assignments
    ADD CONSTRAINT equipment_manager_assignments_approved_by_fkey
    FOREIGN KEY (approved_by) REFERENCES users(user_id)
    ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_eqm_assignments_soldier_type_status
  ON equipment_manager_assignments (soldier_id, assignment_type, status);
CREATE INDEX IF NOT EXISTS idx_eqm_assignments_scope_status
  ON equipment_manager_assignments (scope_type, scope_value, status);
CREATE INDEX IF NOT EXISTS idx_eqm_assignments_unit_status
  ON equipment_manager_assignments (managing_unit, status);

ALTER TABLE soldiers ADD COLUMN IF NOT EXISTS unit_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'soldiers_unit_id_fkey'
  ) THEN
    ALTER TABLE soldiers
    ADD CONSTRAINT soldiers_unit_id_fkey
    FOREIGN KEY (unit_id) REFERENCES units(unit_id)
    ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_soldiers_unit_id ON soldiers (unit_id);
