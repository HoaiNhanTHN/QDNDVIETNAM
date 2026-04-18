const { logEvent } = require('../utils/logger');

function requestLogger(req, res, next) {
  logEvent('API_REQUEST', {
    requestId: req.context?.requestId,
    method: req.method,
    path: req.originalUrl,
    actor: req.user?.user_id || 'anonymous'
  });
  next();
}

module.exports = requestLogger;
