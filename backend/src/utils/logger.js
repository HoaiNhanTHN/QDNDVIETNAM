const { getTraceContext } = require('./trace');

function logEvent(message, meta = {}) {
  const trace = getTraceContext();
  const payload = {
    timestamp: new Date().toISOString(),
    message,
    traceId: trace?.traceId,
    requestId: trace?.requestId,
    ...meta
  };
  if (process.env.NODE_ENV === 'test') {
    return payload;
  }
  console.log(JSON.stringify(payload));
  return payload;
}

module.exports = {
  logEvent
};
