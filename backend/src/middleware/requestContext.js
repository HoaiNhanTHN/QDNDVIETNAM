const { v4: uuid } = require('uuid');
const { runWithTrace } = require('../utils/trace');
const { recordHttpTiming } = require('../telemetry/metrics');

function resolveRoute(req) {
  if (req.route?.path) {
    return `${req.baseUrl || ''}${req.route.path}`;
  }
  if (req.originalUrl) {
    return req.originalUrl.split('?')[0];
  }
  return 'unknown';
}

function requestContext(req, res, next) {
  const traceContext = {
    traceId: uuid(),
    requestId: uuid(),
    spanId: uuid(),
    receivedAt: Date.now()
  };

  runWithTrace(traceContext, () => {
    req.context = traceContext;
    res.setHeader('x-request-id', traceContext.requestId);
    res.setHeader('x-trace-id', traceContext.traceId);

    const startedAt = process.hrtime.bigint();
    res.on('finish', () => {
      const durationNs = process.hrtime.bigint() - startedAt;
      const durationMs = Number(durationNs) / 1e6;
      traceContext.durationMs = durationMs;
      recordHttpTiming({
        method: req.method,
        route: resolveRoute(req),
        statusCode: res.statusCode,
        durationMs
      });
    });

    next();
  });
}

module.exports = requestContext;
