// Lightweight WebSocket realtime client with reconnect, dedupe, and cross-tab sync
const DEFAULT_WS_PATH = '/realtime';
let ws = null;
let backoff = 1000;
let maxBackoff = 30000;
let reconnectTimer = null;
const processedEvents = new Set();
const RECENT = 200;
const bc = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('realtime-events') : null;

function getWsUrl() {
  try {
    const base = window.__API_BASE__ || (typeof window !== 'undefined' && window.location.origin) || '';
    const url = new URL(base);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname = DEFAULT_WS_PATH;
    const token = sessionStorage.getItem('sessionToken');
    if (token) url.searchParams.set('token', token);
    return url.toString();
  } catch (e) {
    return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${DEFAULT_WS_PATH}?token=${encodeURIComponent(sessionStorage.getItem('sessionToken')||'')}`;
  }
}

function handleMessage(raw) {
  let msg = null;
  try { msg = JSON.parse(raw); } catch { return; }
  if (!msg || msg.type !== 'event' || !msg.event) return;
  const e = msg.event;
  if (!e.event_id) return;
  if (processedEvents.has(e.event_id)) return;
  processedEvents.add(e.event_id);
  if (processedEvents.size > RECENT) {
    const it = processedEvents.values();
    for (let i=0;i<Math.floor(RECENT/2);i++) { const v=it.next().value; processedEvents.delete(v); }
  }

  // broadcast across tabs
  if (bc) bc.postMessage(e);

  // dispatch DOM event for app listeners
  try {
    window.dispatchEvent(new CustomEvent('realtime:event', { detail: e }));
  } catch (err) {
    // ignore
  }
}

function connect() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  const url = getWsUrl();
  ws = new WebSocket(url);
  ws.addEventListener('open', () => {
    backoff = 1000;
    // subscribe to default scopes if any
    try { const scopes = []; ws.send(JSON.stringify({ type: 'subscribe', scopes })); } catch {}
    window.dispatchEvent(new CustomEvent('realtime:status', { detail: { status: 'connected' } }));
  });
  ws.addEventListener('message', (m) => handleMessage(m.data));
  ws.addEventListener('close', () => scheduleReconnect());
  ws.addEventListener('error', () => scheduleReconnect());
}

function scheduleReconnect() {
  window.dispatchEvent(new CustomEvent('realtime:status', { detail: { status: 'reconnecting' } }));
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, backoff + Math.floor(Math.random() * 500));
  backoff = Math.min(maxBackoff, backoff * 1.8);
}

function disconnect() {
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  if (ws) { try { ws.close(); } catch {} ws = null; }
  window.dispatchEvent(new CustomEvent('realtime:status', { detail: { status: 'disconnected' } }));
}

if (bc) {
  bc.onmessage = (ev) => {
    // received event from other tab
    try { window.dispatchEvent(new CustomEvent('realtime:event', { detail: ev.data })); } catch {}
  };
}

// auto-connect when token present
try {
  if (typeof window !== 'undefined' && sessionStorage.getItem('sessionToken')) {
    connect();
  }
} catch (e) {}

export default { connect, disconnect };
