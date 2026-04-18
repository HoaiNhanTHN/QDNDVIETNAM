Realtime Event Catalog

Core event envelope:

- event_id: string (uuid)
- event_type: string (domain.action) e.g. "reward.created"
- entity: string e.g. "reward", "discipline", "soldier", "payroll"
- entity_id: string|null
- changed_fields: array[string]
- actor_id: string|null
- timestamp: ISO8601
- scope: string|null (unit id or logical scope)
- payload_version: string (semver-ish)
- payload: object (event-specific)

Primary events

- soldier.created / updated / deleted
  - payload: { soldier_id, changes: {...} }
- reward.created / updated / deleted
  - payload: { reward_id, soldier_id, target_type, target_unit, decision_number, decision_date, status }
- discipline.created / updated / deleted
  - payload: { disciplinary_id, soldier_id, target_type, target_unit, decision_number, decision_date, status }
- payroll.synced / payroll.updated
  - payload: { payroll_id, period, status, affected_soldiers_count }
- payroll.adjustment.created / updated / deleted / status_changed / recomputed
  - payload: { adjustment_id, payroll_id, soldier_id, amount, status }
- calendar.event.created / updated / deleted
  - payload: { event_id, title, start, end, participants }

Versioning

- `payload_version` allows clients to handle upgrades. Bump minor for additive fields, major for breaking changes.
