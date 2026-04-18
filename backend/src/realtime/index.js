const WebSocket = require('ws');
const url = require('url');
const { v4: uuid } = require('uuid');
const { verifyAccessToken } = require('../utils/token');
let Redis = null;
try {
  Redis = require('ioredis');
} catch (e) {
  // optional dependency - ioredis may not be installed in all environments
}

let wss = null;
const clients = new Map(); // clientId -> { ws, user, scopes }
const recentEvents = new Set();
const RECENT_LIMIT = 500;
let metrics = { emitted: 0, connections: 0, authFails: 0 };
metrics.dropped = 0;

// Redis pub/sub (optional) to support multi-instance fanout
let redisPub = null;
let redisSub = null;
const REDIS_CHANNEL = process.env.REALTIME_CHANNEL || 'realtime:events';
const INSTANCE_ID = process.env.REALTIME_INSTANCE_ID || uuid();

function init(server, opts = {}) {
  if (wss) return wss;
  wss = new WebSocket.Server({ server, path: '/realtime' });

  // initialize Redis pub/sub when available
  try {
    if (Redis && process.env.REDIS_URL) {
      redisPub = new Redis(process.env.REDIS_URL);
      redisSub = new Redis(process.env.REDIS_URL);
      redisSub.subscribe(REDIS_CHANNEL).catch(() => {});
      redisSub.on('message', (channel, message) => {
        if (channel !== REDIS_CHANNEL) return;
        try {
          const payload = JSON.parse(message);
          // ignore events originated from this instance
          if (payload.origin && payload.origin === INSTANCE_ID) return;
          const ev = payload.event;
          // dedupe by event_id
          if (ev && ev.event_id && recentEvents.has(ev.event_id)) return;
          if (ev && ev.event_id) recentEvents.add(ev.event_id);
          broadcastLocal(ev);
        } catch (e) {
          // ignore parse errors
        }
      });
      redisSub.on('error', () => {});
      redisPub.on && redisPub.on('error', () => {});
    }
  } catch (e) {
    // ignore redis init failures
  }

  wss.on('connection', (ws, req) => {
    const parsed = url.parse(req.url, true);
    const token = parsed.query && parsed.query.token ? String(parsed.query.token) : null;
    const clientId = uuid();
    // Validate JWT token properly and attach user info
    let user = null;
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        user = { user_id: payload.sub || payload?.user_id, role: payload.role || null, raw: payload };
      } catch (err) {
        metrics.authFails += 1;
        try { ws.send(JSON.stringify({ type: 'error', message: 'Auth failure' })); } catch {}
        return ws.close();
      }
    }
    // derive default scopes from user profile (unit, role, user)
    const derivedScopes = deriveScopesFromUser(user);
    clients.set(clientId, { ws, user, scopes: derivedScopes });
    metrics.connections = Math.max(0, metrics.connections) + 1;

    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });

    ws.on('message', (msg) => {
      try {
        const data = JSON.parse(String(msg));
        if (data && data.type === 'subscribe' && Array.isArray(data.scopes)) {
          // accept only scopes that intersect with derived/allowed scopes for security
          const allowed = clients.get(clientId).scopes || [];
          const requested = data.scopes || [];
          const filtered = requested.filter((s) => allowed.includes(s));
          clients.get(clientId).scopes = Array.from(new Set([...allowed, ...filtered]));
        }
      } catch (e) {
        // ignore
      }
    });

    ws.on('close', () => { clients.delete(clientId); });
  });

  // heartbeat
  const interval = setInterval(() => {
    if (!wss) return clearInterval(interval);
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) return ws.terminate();
      ws.isAlive = false;
      ws.ping(() => {});
    });
  }, 30000);

  return wss;
}

function deriveScopesFromUser(user) {
  const scopes = [];
  if (!user) return scopes;
  try {
    const unit = (user.raw && (user.raw.unit || user.raw?.unit_id)) || user.unit || (user.raw && user.raw.unit_id) || null;
    if (unit) scopes.push(`unit:${String(unit)}`);
  } catch (e) {}
  if (user.role) scopes.push(`role:${String(user.role)}`);
  if (user.user_id) scopes.push(`user:${String(user.user_id)}`);
  return scopes;
}

function broadcastLocal(event) {
  // local broadcast to connected clients
  const message = JSON.stringify({ type: 'event', event });
  for (const [clientId, client] of clients.entries()) {
    try {
      if (event.scope && client.scopes && client.scopes.length) {
        if (!client.scopes.includes(event.scope)) continue;
      }
      if (client.ws && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(message);
      }
    } catch (e) {
      metrics.dropped = (metrics.dropped || 0) + 1;
      // ignore send errors
    }
  }
}

function buildEvent({ event_type, entity, entity_id, changed_fields = [], actor_id = null, scope = null, payload = {} }) {
  return {
    event_id: uuid(),
    event_type,
    entity,
    entity_id,
    changed_fields,
    actor_id,
    scope,
    payload_version: '1.0',
    timestamp: new Date().toISOString(),
    payload
  };
}

function emit(event) {
  if (!wss) return false;
  const id = event.event_id || uuid();
  if (recentEvents.has(id)) return false;
  recentEvents.add(id);
  if (recentEvents.size > RECENT_LIMIT) {
    // drop oldest roughly by clearing half (simple strategy)
    const it = recentEvents.values();
    for (let i = 0; i < Math.floor(RECENT_LIMIT / 2); i++) it.next() && recentEvents.delete(it.value);
  }

  // publish to redis for cluster fanout if available
  try {
    if (redisPub) {
      const payload = { origin: INSTANCE_ID, event };
      redisPub.publish(REDIS_CHANNEL, JSON.stringify(payload)).catch(() => {});
    }
  } catch (e) {}

  // broadcast locally as well
  broadcastLocal(event);
  metrics.emitted += 1;
  return true;
}

function getMetrics() {
  return {
    emitted: metrics.emitted,
    connections: metrics.connections,
    authFails: metrics.authFails,
    clients: clients.size,
    dropped: metrics.dropped || 0
  };
}

module.exports = { init, emit, buildEvent, getMetrics };
