const express = require('express');
const supportController = require('../controllers/supportController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const commanderOnly = roleGuard([ROLES.ADMIN, ROLES.COMMANDER, 'admin']);

router.use(authGuard);
router.get('/search', supportController.search);
router.get('/notifications', supportController.listNotifications);
router.post('/notifications', commanderOnly, supportController.createNotification);
router.delete('/notifications', commanderOnly, supportController.deleteAllNotifications);
router.patch('/notifications/:notificationId', supportController.updateNotification);
router.post('/notifications/:notificationId/reply', commanderOnly, supportController.replyToContactNotification);
router.delete('/notifications/:notificationId', commanderOnly, supportController.deleteNotification);
router.get('/configs', commanderOnly, supportController.listConfigs);
router.patch('/configs/:key', commanderOnly, supportController.updateConfig);
router.get('/export', commanderOnly, supportController.exportData);

module.exports = router;
