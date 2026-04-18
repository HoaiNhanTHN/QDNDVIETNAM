# Payroll Adjustments Rollout (Reward/Discipline -> Payroll)

## Phase 1 - Schema + Backend

### 1) Migration
- Added migration: `backend/prisma/migrations/202604160002_payroll_adjustments/migration.sql`
- New table: `payroll_adjustments`
- Added fields on `reward_records` and `disciplinary_records`:
  - `payroll_impact_enabled`
  - `payroll_impact_type`
  - `payroll_impact_amount`
  - `payroll_impact_start_period`
  - `payroll_impact_end_period`

### 2) New backend service
- Added: `backend/src/services/payrollAdjustmentService.js`
- Responsibilities:
  - validate and normalize payroll impact config
  - upsert adjustments from reward/discipline lifecycle
  - reverse adjustments when source is deleted
  - list/update/recompute adjustments

### 3) Integrated flows
- `soldierService` now syncs adjustments on:
  - create/update/delete reward record
  - create/update/delete disciplinary record
- `payrollService` now applies active adjustments into payroll calculation and metadata.

### 4) New APIs
- `GET /payrolls/adjustments`
- `PATCH /payrolls/adjustments/:adjustmentId/status`
- `POST /payrolls/adjustments/recompute`

## Phase 2 - Frontend UX

### 1) Reward/Discipline forms
- Added payroll impact controls in both forms:
  - impact toggle
  - direction (bonus/deduction)
  - amount
  - start period / end period

### 2) Payslip breakdown
- Added adjustment totals to income/deduction breakdown.
- Added drill-down section listing adjustment sources.

### 3) API client
- Added payroll adjustment API methods in `frontend/src/services/api.js`.

## Phase 3 - QA + Validation

### Test commands run
- Backend: `npm test`
- Frontend test: `npm test -- --runInBand`
- Frontend build: `npm run build`

All passed successfully in this rollout.

## UAT Checklist
- [ ] Create reward with payroll impact enabled and verify payroll increases for selected period.
- [ ] Create discipline with payroll impact enabled and verify payroll deductions for selected period.
- [ ] Update reward/discipline impact period and verify stale periods are canceled.
- [ ] Revoke reward/discipline and verify related adjustments are canceled.
- [ ] Delete reward/discipline and verify related adjustments are reversed.
- [ ] Open payroll payslip and verify adjustment drill-down details are visible.
- [ ] Run recompute API and verify adjustments are recreated from source records.

## Post-deploy steps
1. Run DB migration.
2. Regenerate Prisma client.
3. Restart backend service.
4. Smoke test payroll sync for one month.

## April 2026 Hardening Update
- Added migration: `backend/prisma/migrations/202604160004_reward_discipline_targeting/migration.sql`
- Added target-aware APIs for reward/discipline (`target_type=individual|unit`) and target preview endpoints.
- Updated reward/discipline UI to separate filter panel, target preview, and impact preview before submit.
- Added calendar events loading/error/retry state to align with module-wide interaction pattern.
