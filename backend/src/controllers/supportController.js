const supportService = require('../services/supportService');

async function search(req, res, next) {
  try {
    const data = await supportService.unifiedSearch(req.query.q || '');
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function listNotifications(req, res, next) {
  try {
    const notifications = await supportService.listNotifications(req.user || null);
    res.json(notifications);
  } catch (error) {
    next(error);
  }
}

async function createNotification(req, res, next) {
  try {
    const notification = await supportService.createNotification(req.body);
    res.status(201).json(notification);
  } catch (error) {
    next(error);
  }
}

async function updateNotification(req, res, next) {
  try {
    const notification = await supportService.updateNotification(req.params.notificationId, req.body, req.user);
    res.json(notification);
  } catch (error) {
    next(error);
  }
}

async function replyToContactNotification(req, res, next) {
  try {
    const result = await supportService.replyToContactNotification(req.params.notificationId, req.body || {}, req.user || null);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function deleteNotification(req, res, next) {
  try {
    await supportService.deleteNotification(req.params.notificationId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function deleteAllNotifications(req, res, next) {
  try {
    const result = await supportService.deleteAllNotifications();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function listConfigs(req, res, next) {
  try {
    const configs = await supportService.listConfigs();
    res.json(configs);
  } catch (error) {
    next(error);
  }
}

async function updateConfig(req, res, next) {
  try {
    const config = await supportService.updateConfig(req.params.key, req.body.value, req.body.description);
    res.json(config);
  } catch (error) {
    next(error);
  }
}

async function exportData(req, res, next) {
  try {
    const file = await supportService.exportData(req.query.type);
    res.json(file);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  search,
  listNotifications,
  createNotification,
  updateNotification,
  replyToContactNotification,
  deleteNotification,
  deleteAllNotifications,
  listConfigs,
  updateConfig,
  exportData
};
