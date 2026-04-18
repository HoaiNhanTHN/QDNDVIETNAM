UAT Scenarios for Reward & Discipline Module

1) Reward - individual (salary increase)
- Steps:
  1. Create reward for a soldier with `payroll_impact_enabled=true`, `payroll_impact_type=bonus`, `payroll_impact_calc_type=fixed_amount`, amount=500000, start_period=2026-04, scope=one-time.
  2. Approve the reward (status -> approved) if approval flow exists.
  3. Run payroll sync for period 2026-04.
  4. Verify payroll record for soldier includes adjustment amount + metadata breakdown.
- Expected: payroll total increased by 500000 and `payroll_adjustments` metadata shows the record id and period.

2) Discipline - individual (salary deduction)
- Steps:
  1. Create disciplinary record for a soldier with `payroll_impact_enabled=true`, `payroll_impact_type=deduction`, `payroll_impact_calc_type=fixed_amount`, amount=200000, start_period=2026-04.
  2. Change status to `executed`.
  3. Run payroll sync for 2026-04.
  4. Verify payroll decreased and metadata shows deduction.
- Expected: payroll total decreased by 200000 and metadata reflects source.

3) Unit-level application
- Steps:
  1. Create a reward record with `target_type=unit` targeting a unit with multiple soldiers.
  2. Ensure `preview` endpoint returns impacted_count matching unit roster.
  3. Approve/execute and run payroll sync.
  4. Verify each impacted soldier has adjustment in their payroll metadata.
- Expected: adjustments applied per soldier in the unit.

4) Status change reversal
- Steps:
  1. Create reward with payroll impact; approve and run payroll sync.
  2. Change reward status to `revoked` or other non-applicable status.
  3. Run payroll recompute for affected period.
  4. Verify adjustments are canceled/reversed and payroll totals revert.
- Expected: adjustments marked `canceled` or `reversed` and payroll totals updated.

5) Concurrency & idempotency
- Steps:
  1. Simulate two concurrent upserts of the same source (e.g., background job and manual save).
  2. Ensure only one adjustment record per soldier+period exists.
- Expected: no duplicates; auditing entries show single upsert and no duplicates created.

6) Export integrity
- Steps:
  1. Export reward/discipline CSV for soldier/unit with filters.
  2. Inspect exported CSV for `target_type`, `target_unit` and `target_soldier_id` fields.
- Expected: CSV has correct target fields and matches DB.

Notes
- Use a dedicated test DB and run migrations before UAT.
- Capture logs for `payroll.adjustment.*` audit events during UAT.
