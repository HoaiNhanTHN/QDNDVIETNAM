const prisma = require('../config/db');
const { ROLES, ROLE_PERMISSIONS } = require('../constants/roles');
const { recordAudit } = require('./auditService');

async function listUsers(filters = {}) {
  const query = {};
  if (filters.role) {
    query.role = filters.role;
  }
  if (filters.status) {
    query.status = filters.status;
  }
  const users = await prisma.user.findMany({ where: query, orderBy: { created_at: 'desc' } });
  return users.map((user) => ({
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    unit: user.unit,
    status: user.status,
    last_login_at: user.last_login_at
  }));
}

async function updateUserRole(targetUserId, updates, actor) {
  const user = await prisma.user.findUnique({ where: { user_id: targetUserId } });
  if (!user) {
    const error = new Error('Không tìm thấy tài khoản');
    error.status = 404;
    throw error;
  }

  if (updates.role && !Object.values(ROLES).includes(updates.role)) {
    const error = new Error('Vai trò không hợp lệ');
    error.status = 400;
    throw error;
  }

  const data = {};
  if (updates.role) {
    data.role = updates.role;
    data.permissions = ROLE_PERMISSIONS[updates.role];
  }
  if (updates.status) {
    data.status = updates.status;
  }
  const updated = await prisma.user.update({ where: { user_id: targetUserId }, data });

  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'user.update',
    target: targetUserId,
    detail: 'Cập nhật vai trò hoặc trạng thái tài khoản'
  });

  return {
    user_id: updated.user_id,
    full_name: updated.full_name,
    email: updated.email,
    role: updated.role,
    unit: updated.unit,
    status: updated.status,
    permissions: updated.permissions,
    last_login_at: updated.last_login_at
  };
}

async function deleteUser(targetUserId, actor) {
  const user = await prisma.user.findUnique({ where: { user_id: targetUserId } });
  if (!user) {
    const error = new Error('Không tìm thấy tài khoản');
    error.status = 404;
    throw error;
  }

  if (actor?.user_id === targetUserId) {
    const error = new Error('Không thể xóa chính tài khoản đang đăng nhập');
    error.status = 400;
    throw error;
  }

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.deleteMany({ where: { user_id: targetUserId } });
    await tx.sessionLog.deleteMany({ where: { user_id: targetUserId } });
    await tx.user.delete({ where: { user_id: targetUserId } });
  });

  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'user.delete',
    target: targetUserId,
    detail: `Xóa tài khoản ${user.full_name || targetUserId}`
  });

  return { success: true };
}

async function listSessions(filters = {}) {
  const query = {};
  if (filters.status) {
    query.status = filters.status;
  }
  const sessions = await prisma.sessionLog.findMany({
    where: query,
    orderBy: { created_at: 'desc' },
    take: Number(filters.limit || 50)
  });
  return sessions;
}

async function listAuditLogs(limit = 50) {
  const logs = await prisma.auditLog.findMany({ orderBy: { created_at: 'desc' }, take: Number(limit) });
  return logs;
}


const bcrypt = require('bcryptjs');

// Đổi mật khẩu cho user bất kỳ (chỉ admin)
async function adminChangePassword(targetUserId, newPassword, actor) {
  if (!actor || actor.role !== ROLES.ADMIN) {
    const error = new Error('Chỉ quản trị viên mới được đổi mật khẩu người khác');
    error.status = 403;
    throw error;
  }
  if (!newPassword || String(newPassword).length < 6) {
    const error = new Error('Mật khẩu mới phải có ít nhất 6 ký tự');
    error.status = 400;
    throw error;
  }
  const user = await prisma.user.findUnique({ where: { user_id: targetUserId } });
  if (!user) {
    const error = new Error('Không tìm thấy người dùng');
    error.status = 404;
    throw error;
  }
  const nextHash = await bcrypt.hash(String(newPassword), 10);
  await prisma.user.update({ where: { user_id: targetUserId }, data: { password_hash: nextHash } });
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'user.password.admin_change',
    target: targetUserId,
    detail: 'Quản trị viên đổi mật khẩu tài khoản',
  });
  return true;
}

// Lấy thời gian đổi mật khẩu gần nhất
async function getPasswordChangeActivity(targetUserId) {
  // Tìm audit log gần nhất với action user.password.change hoặc user.password.admin_change
  const log = await prisma.auditLog.findFirst({
    where: {
      target: targetUserId,
      action: { in: ['user.password.change', 'user.password.admin_change'] }
    },
    orderBy: { created_at: 'desc' }
  });
  return log ? { changed_at: log.created_at, by: log.actor_id, action: log.action } : { changed_at: null };
}

module.exports = {
  listUsers,
  updateUserRole,
  deleteUser,
  listSessions,
  listAuditLogs,
  adminChangePassword,
  getPasswordChangeActivity
};
