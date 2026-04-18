const client = require('prom-client');

client.collectDefaultMetrics({ prefix: 'defense_' });

const httpRequestDuration = new client.Histogram({
  name: 'defense_http_request_duration_seconds',
  help: 'Thời gian xử lý HTTP theo route',
  labelNames: ['method', 'route', 'status_code']
});

const httpRequestCounter = new client.Counter({
  name: 'defense_http_requests_total',
  help: 'Tổng số request HTTP',
  labelNames: ['method', 'route', 'status_code']
});

function normalizeRoute(route) {
  if (!route) {
    return 'unknown';
  }
  return route.replace(/\d+/g, ':id');
}

function recordHttpTiming({ method = 'get', route = 'unknown', statusCode = 200, durationMs = 0 }) {
  const labels = {
    method: method.toLowerCase(),
    route: normalizeRoute(route),
    status_code: String(statusCode)
  };
  httpRequestCounter.inc(labels);
  httpRequestDuration.observe(labels, durationMs / 1000);
}

async function getMetricsSnapshot() {
  try {
    // include realtime gateway metrics if available
    const realtime = require('../realtime');
    if (realtime && typeof realtime.getMetrics === 'function') {
      const r = realtime.getMetrics() || {};
      const gConn = new client.Gauge({ name: 'defense_realtime_connections', help: 'Active realtime connections' });
      const gEmitted = new client.Gauge({ name: 'defense_realtime_emitted_total', help: 'Total realtime events emitted' });
      const gAuthFails = new client.Gauge({ name: 'defense_realtime_auth_failures_total', help: 'Realtime auth failures' });
      gConn.set(Number(r.connections || 0));
      gEmitted.set(Number(r.emitted || 0));
      gAuthFails.set(Number(r.authFails || 0));
    }
  } catch (e) {
    // ignore metrics instrumentation failures
  }
  return client.register.metrics();
}

module.exports = {
  recordHttpTiming,
  getMetricsSnapshot,
  register: client.register
};
