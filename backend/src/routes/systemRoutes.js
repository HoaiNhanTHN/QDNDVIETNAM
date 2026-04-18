const express = require('express');
const systemController = require('../controllers/systemController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const adminOnly = roleGuard([ROLES.ADMIN, ROLES.COMMANDER]);

router.use(authGuard);
router.get('/users', adminOnly, systemController.listUsers);
router.patch('/users/:userId', adminOnly, systemController.updateUser);
router.delete('/users/:userId', adminOnly, systemController.deleteUser);

// Đổi mật khẩu cho user bất kỳ (chỉ admin)
router.post('/users/:userId/change-password', adminOnly, systemController.adminChangePassword);
// Lấy thời gian đổi mật khẩu gần nhất
router.get('/users/:userId/password-activity', adminOnly, systemController.getPasswordChangeActivity);

router.get('/sessions', adminOnly, systemController.listSessions);
router.get('/audit-logs', adminOnly, systemController.listAuditLogs);

module.exports = router;
