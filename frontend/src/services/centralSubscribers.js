// Central subscribers: map generic realtime invalidations to targeted refresh events
const map = {
  'soldier.reward.record': 'refresh:rewards',
  'soldier.discipline.record': 'refresh:discipline',
  'payroll.record': 'refresh:payroll',
  'payroll.adjustment': 'refresh:payroll-adjustments',
  'calendar.event': 'refresh:calendar',
  'duty.schedule': 'refresh:duty',
  'equipment.item': 'refresh:equipment',
  'equipment.movement': 'refresh:equipment-movement',
  'equipment.maintenance.schedule': 'refresh:equipment-maintenance',
  'equipment.inventory': 'refresh:equipment-inventory',
  'training.program': 'refresh:training-programs',
  'training.session': 'refresh:training-sessions',
  'training.assignment': 'refresh:training',
  'training.result': 'refresh:training-results',
  'ai.prediction': 'refresh:ai-predictions',
  'ai.workflow.action': 'refresh:ai-workflows',
  'report.dataset': 'refresh:reports',
  'personnel.request': 'refresh:requests',
  'support.notification': 'refresh:notifications',
  'system.user': 'refresh:users',
  'system.config': 'refresh:system-config',
  'audit.log': 'refresh:audit-logs',
  'soldier.profile': 'refresh:soldiers'
};

function onInvalidate(e) {
  const mapped = e?.detail || e;
  if (!mapped || !mapped.domain) return;
  const key = `${mapped.domain}.${mapped.entity}`; // e.g., 'soldier.profile'
  const target = map[key] || map[mapped.domain] || null;
  if (target) {
    try { window.dispatchEvent(new CustomEvent(target, { detail: mapped })); } catch (err) {}
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('realtime:invalidate', onInvalidate);
}

export default { };
