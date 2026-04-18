const svc = require('../services/forceMonitoringService');

exports.summary = async (req, res, next) => {
  try {
    const data = await svc.getSummary(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.alerts = async (req, res, next) => {
  try {
    const data = await svc.getAlerts(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.unitStatus = async (req, res, next) => {
  try {
    const data = await svc.getUnitStatus(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.aiInsights = async (req, res, next) => {
  try {
    const data = await svc.getAiInsights(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.missions = async (req, res, next) => {
  try {
    const data = await svc.getMissions(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.snapshot = async (req, res, next) => {
  try {
    const data = await svc.getSnapshot(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.stream = async (req, res, next) => {
  try {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const query = req.query || {};

    const sendSnapshot = async () => {
      const payload = await svc.getSnapshot(query);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    await sendSnapshot();

    let inFlight = false;
    const intervalId = setInterval(async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        await sendSnapshot();
      } catch (error) {
        res.write(`event: error\ndata: ${JSON.stringify({ message: error.message })}\n\n`);
      } finally {
        inFlight = false;
      }
    }, 10000);

    req.on('close', () => {
      clearInterval(intervalId);
      res.end();
    });
  } catch (error) {
    next(error);
  }
};
