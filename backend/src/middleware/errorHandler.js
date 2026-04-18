const { logEvent } = require('../utils/logger');

function errorHandler(err, req, res, next) {
  logEvent('API_ERROR', {
    requestId: req.context?.requestId,
    path: req.originalUrl,
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack
  });

  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || 500;
  return res.status(status).json({
    message: err.message || 'Lỗi hệ thống',
    requestId: req.context?.requestId
  });
}

module.exports = errorHandler;
