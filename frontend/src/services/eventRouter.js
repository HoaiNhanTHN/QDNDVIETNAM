// Central event router: maps incoming realtime events to domain-level events
const handlers = new Map();

function defaultMapper(event) {
  // event: { event_id, event_type, entity, entity_id, changed_fields, actor_id, timestamp, scope, payload_version, payload }
  const parts = String(event.event_type || '').split('.');
  // expected format: domain.entity.action (e.g., soldier.profile.updated)
  const domain = parts[0] || 'unknown';
  const entity = parts[1] || event.entity || domain;
  const action = parts[2] || parts[1] || 'updated';
  return {
    domain,
    action,
    entity,
    id: event.entity_id || null,
    raw: event
  };
}

function dispatchDomainEvent(mapped) {
  const name = `realtime:${mapped.entity}:${mapped.action}`;
  try {
    window.dispatchEvent(new CustomEvent(name, { detail: mapped }));
  } catch (e) {
    // ignore
  }

  // generic invalidate event
  try {
    window.dispatchEvent(new CustomEvent('realtime:invalidate', { detail: mapped }));
  } catch (e) {}

  // call registered handlers
  const list = handlers.get(mapped.entity) || [];
  for (const fn of list) {
    try { fn(mapped); } catch (err) { console.error('eventRouter handler error', err); }
  }
}

function onRawEvent(e) {
  const ev = e?.detail || e;
  if (!ev || !ev.event_type) return;
  const mapped = defaultMapper(ev);
  dispatchDomainEvent(mapped);
}

function register(entity, fn) {
  if (!handlers.has(entity)) handlers.set(entity, []);
  handlers.get(entity).push(fn);
  return () => {
    const arr = handlers.get(entity) || [];
    handlers.set(entity, arr.filter((f) => f !== fn));
  };
}

// Listen to window-level realtime events (emitted by realtime client)
if (typeof window !== 'undefined') {
  window.addEventListener('realtime:event', onRawEvent);
}

export default { register };
