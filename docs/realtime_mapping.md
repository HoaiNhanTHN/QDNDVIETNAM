Realtime -> UI Mapping

This file lists the default mapping from event types to UI reactions. The frontend `eventRouter` dispatches `realtime:entity:action` and a generic `realtime:invalidate` event for modules to handle.

- reward.* -> refresh reward lists and summary cards
  - Listen to `realtime:reward:created`, `realtime:reward:updated`, `realtime:reward:deleted`
  - Action: call `loadRewardRecords(currentFilters)`; if currently viewing a soldier detail, refresh that soldier's reward list.

- discipline.* -> refresh discipline lists and summary cards
  - Listen to `realtime:discipline:*`
  - Action: call `loadDisciplinaryRecords(currentFilters)`

- payroll.* / payroll.adjustment.* -> refresh payroll tables and payslip details
  - Listen to `realtime:payroll:*` and `realtime:payroll.adjustment:*`
  - Action: refresh payroll overview, invalidate cached payslip for affected `soldier_id`

- calendar.* / duty.schedule.* -> refresh calendar view
  - Listen to `realtime:calendar:*`, `realtime:duty.schedule:*`
  - Action: call `loadCalendarEvents()` when calendar is active

- soldier.updated -> refresh soldier lists and profile panels
  - Action: reload soldier list and current profile view

- notifications.* -> bump header badge and refresh notifications list

Frontend integration points

- `frontend/src/services/eventRouter.js` dispatches events; modules register via `window.addEventListener('realtime:invalidate', handler)` or `window.addEventListener('realtime:reward:created', handler)`.
