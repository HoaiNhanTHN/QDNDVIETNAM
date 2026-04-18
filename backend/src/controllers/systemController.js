const systemService = require('../services/systemService');

async function listUsers(req, res, next) {
  try {
    const data = await systemService.listUsers(req.query);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    const updated = await systemService.updateUserRole(req.params.userId, req.body, req.user);
    res.json(updated);
  } catch (error) {
    next(error);
  }
}

async function deleteUser(req, res, next) {
  try {
    const result = await systemService.deleteUser(req.params.userId, req.user);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function listSessions(req, res, next) {
  try {
    const sessions = await systemService.listSessions(req.query);
    res.json(sessions);
  } catch (error) {
    next(error);
  }
}

async function listAuditLogs(req, res, next) {
  try {
    const logs = await systemService.listAuditLogs(req.query.limit);
    res.json(logs);
  } catch (error) {
    next(error);
  }
}


// Đổi mật khẩu cho user bất kỳ (chỉ admin)
async function adminChangePassword(req, res, next) {
  try {
    const { newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }
    await systemService.adminChangePassword(req.params.userId, newPassword, req.user);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

// Lấy thời gian đổi mật khẩu gần nhất
async function getPasswordChangeActivity(req, res, next) {
  try {
    const result = await systemService.getPasswordChangeActivity(req.params.userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listUsers,
  updateUser,
  deleteUser,
  listSessions,
  listAuditLogs,
  adminChangePassword,
  getPasswordChangeActivity
};
