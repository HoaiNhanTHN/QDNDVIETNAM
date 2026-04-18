GO-LIVE Checklist — Reward & Discipline Module

Pre-deploy (CI)
- [ ] All backend unit and integration tests pass in CI (`npm run test`, `npm run test:integration`).
- [ ] Lint and static checks pass.
- [ ] Migration scripts validated in staging DB.
- [ ] Create DB backup snapshot of production before migration.

Migration & Deploy
- [ ] Ensure `prisma migrate deploy` or SQL migrations applied on target DB in maintenance window.
- [ ] Run `prisma generate` after migration.
- [ ] Deploy backend services (zero-downtime preferred) and run smoke tests.

Smoke tests (post-deploy)
- [ ] API health endpoint returns OK.
- [ ] Create a test reward (non-production soldier id) and verify response.
- [ ] Create a test discipline and verify response.
- [ ] Run payroll sync for a test period and verify adjustments persisted.
- [ ] Export sample CSV for soldier and verify fields.

Monitoring & Rollback
- [ ] Ensure application logs (audit) show `payroll.adjustment.*` events.
- [ ] Monitor error rate & CPU/memory for 30 minutes.
- [ ] If critical errors: rollback by restoring DB snapshot and redeploy previous release.
- [ ] Soft rollback plan: mark problematic records with status `reversed` or `canceled`.

UAT Sign-off
- [ ] UAT scenarios executed and all PASS (see docs/reward_discipline_uat.md)
- [ ] Business stakeholder sign-off recorded.
