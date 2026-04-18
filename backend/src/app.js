require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const apiRoutes = require('./routes');
const prisma = require('./config/db');
const requestContext = require('./middleware/requestContext');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { getMetricsSnapshot, register } = require('./telemetry/metrics');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : undefined,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(compression());
app.use(morgan('combined'));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false
  })
);
app.use(requestContext);
app.use(requestLogger);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    requestId: req.context?.requestId,
    traceId: req.context?.traceId
  });
});

app.get('/api/readyz', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ready', db: 'ok', requestId: req.context?.requestId });
  } catch (error) {
    res.status(503).json({ status: 'degraded', db: 'unreachable', error: error.message });
  }
});

app.get('/api/metrics', async (req, res, next) => {
  try {
    if (process.env.METRICS_TOKEN) {
      const authHeader = req.headers.authorization || '';
      if (authHeader !== `Bearer ${process.env.METRICS_TOKEN}`) {
        return res.status(401).json({ message: 'Metrics token không hợp lệ' });
      }
    }
    const metrics = await getMetricsSnapshot();
    res.setHeader('Content-Type', register.contentType);
    return res.send(metrics);
  } catch (error) {
    return next(error);
  }
});

app.use('/api', apiRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
