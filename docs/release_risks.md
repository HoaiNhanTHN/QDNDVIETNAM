Release Risks — Reward & Discipline Module

1) Frontend dev startup failing (exit code 1)
- Severity: High (blocks UAT)
- Mitigation: Collect terminal logs; reinstall node_modules; run in WSL; fix esbuild/node versions.

2) DB migration mismatch
- Severity: High
- Mitigation: Test migrations in staging, keep backups, use soft rollback via statuses.

3) Concurrent adjustments duplication
- Severity: Medium
- Mitigation: Upsert fallback and P2002 handling implemented; audit logs to detect duplicates.

4) Incorrect payroll calculations for percent_base
- Severity: Medium
- Mitigation: Input validation (<=100), unit tests for percent calculations, manual spot checks.

5) Large unit operations causing timeouts
- Severity: Medium
- Mitigation: Server preview endpoint for impacted count; paginate operations; background jobs for recompute.

6) EPERM / spawn errors on Windows CI
- Severity: Low-Medium
- Mitigation: Recommend Linux-based CI or WSL; provide TESTING.md guidance.
