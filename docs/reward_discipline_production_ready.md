# Reward-Discipline-Payroll-Calendar Production Rollout

## 1) Scope Delivered
- Reward and discipline now support explicit target model: `individual` or `unit`.
- Unit target now supports multi-soldier impact (auto-create per soldier in selected unit).
- Payroll linkage supports `bonus/deduction`, `fixed_amount/percent_base`, `one-time/recurring`, status-gated application.
- Filter UX split into standalone filter panel with active-condition badge, quick chips, and clear action.
- Form UX restructured by sections with helper texts and pre-submit impact preview.
- Calendar events tab now has consistent `loading/empty/error + retry` behavior.

## 2) Migration
- Added migration: `backend/prisma/migrations/202604160004_reward_discipline_targeting/migration.sql`

### DB changes
- `reward_records`
  - added `target_type`, `target_soldier_id`, `target_unit`, `source_scope_id`
  - added indexes for `target_type`, `target_unit`, `source_scope_id`
  - added unique constraint: `(target_type, target_soldier_id, target_unit, decision_number, decision_date)`
- `disciplinary_records`
  - added `target_type`, `target_soldier_id`, `target_unit`, `source_scope_id`
  - added indexes for `target_type`, `target_unit`, `source_scope_id`
  - added unique constraint: `(target_type, target_soldier_id, target_unit, decision_number, decision_date)`

### Run steps
1. `cd backend`
2. `npx prisma migrate deploy`
3. `npx prisma generate`
4. restart backend service

## 3) New/Updated API Endpoints

### New lookups/preview
- `GET /soldiers/lookups/reward-discipline`
- `GET /soldiers/rewards/target-preview`
- `GET /soldiers/discipline/target-preview`

### New target-aware record APIs
- `GET /soldiers/rewards/records`
- `POST /soldiers/rewards/records`
- `GET /soldiers/discipline/records`
- `POST /soldiers/discipline/records`

### Backward-compatible legacy APIs kept
- `GET/POST/PUT/DELETE /soldiers/:soldierId/rewards...`
- `GET/POST/PUT/DELETE /soldiers/:soldierId/discipline...`

## 4) Seed Data
- Updated `backend/src/scripts/seedDemoSoldiersAndEquipment.js` to include target metadata for reward/discipline demo rows.
- To reseed:
1. `cd backend`
2. run your existing seed command (or the script entry configured in `package.json`).

## 5) QA Commands
- Backend tests: `cd backend && npm test`
- Frontend tests: `cd frontend && npm test`
- Frontend build: `cd frontend && npm run build`

## 6) UAT Checklist By Role

### Commander/Admin
- [ ] Create reward with `target_type=individual` and verify only selected soldier receives record.
- [ ] Create reward with `target_type=unit` and verify impacted soldier preview and generated records count.
- [ ] Create discipline with `target_type=individual` and `target_type=unit` and verify outputs.
- [ ] Verify duplicate decision is rejected for same target + same date.
- [ ] Verify filter panel badge count changes with each applied condition.
- [ ] Verify clear filter resets conditions and list reloads.
- [ ] Verify calendar events tab shows loading skeleton then data.
- [ ] Simulate API error and verify calendar error panel + retry works.

### Payroll Operator
- [ ] Create reward impact `fixed_amount` and verify payslip plus amount.
- [ ] Create discipline impact `fixed_amount` and verify payslip minus amount.
- [ ] Create `percent_base` case and validate computed amount.
- [ ] Verify status-gated logic (`approved/executed`) controls whether adjustment is active.
- [ ] Verify recurring range applies across periods.
- [ ] Verify breakdown can trace source record (`reward/discipline`).

### End User (New User Experience)
- [ ] Open reward/discipline form and identify required fields at first glance.
- [ ] Verify helper texts explain each section purpose.
- [ ] Verify invalid target blocks submit with clear warning.
- [ ] Verify keyboard-only traversal reaches all primary controls and action buttons.

## 7) Operational Notes
- Existing soldier-scoped APIs remain available for compatibility and phased migration.
- New lookup endpoint currently returns temporary standardized options.
- TODO: replace temporary lookup source with centralized master-data service.

## 8) Residual Risks and Mitigation
- Risk: unit membership is resolved by soldier `unit` text matching.
  - Mitigation: migrate to strict unit-id relationship in Soldier model when master data stabilizes.
- Risk: large unit target may create many records in one request.
  - Mitigation: introduce async batch job + progress tracking for very large units.
- Risk: frontend list chunk size warnings in Vite build.
  - Mitigation: continue splitting heavy module chunks using route-level and feature-level dynamic imports.
