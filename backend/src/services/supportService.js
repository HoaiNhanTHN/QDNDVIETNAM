const { v4: uuid } = require('uuid');
const prisma = require('../config/db');
const { ROLES } = require('../constants/roles');
const { getSystemSettings, assertNotificationAllowed } = require('./systemSettingsService');
const { sendContactReplyEmail } = require('./emailService');

function isManagerRole(role = '') {
  const normalized = String(role || '').trim().toLowerCase();
  return normalized === ROLES.ADMIN || normalized === ROLES.COMMANDER || normalized === 'admin';
}

function extractContactEmail(notification = {}) {
  const ref = String(notification.target_ref || '').trim();
  if (ref.toLowerCase().startsWith('contact-email:')) {
    return ref.slice('contact-email:'.length).trim().toLowerCase();
  }

  const message = String(notification.message || '');
  const match = message.match(/(^|\n)Email:\s*([^\s\n]+)/i);
  return match?.[2] ? String(match[2]).trim().toLowerCase() : '';
}

function extractContactSenderName(notification = {}) {
  const message = String(notification.message || '');
  const match = message.match(/(^|\n)Người gửi:\s*(.+)/i);
  return match?.[2] ? String(match[2]).trim() : '';
}

async function unifiedSearch(term = '') {
  const [soldiers, equipment] = await Promise.all([
    prisma.soldier.findMany({
      where: term
        ? {
            OR: [
              { full_name: { contains: term, mode: 'insensitive' } },
              { unit: { contains: term, mode: 'insensitive' } },
              { service_number: { contains: term, mode: 'insensitive' } }
            ]
          }
        : undefined,
      take: 10,
      orderBy: { created_at: 'desc' }
    }),
    prisma.equipment.findMany({
      where: term
        ? {
            OR: [
              { name: { contains: term, mode: 'insensitive' } },
              { category: { contains: term, mode: 'insensitive' } },
              { serial_number: { contains: term, mode: 'insensitive' } }
            ]
          }
        : undefined,
      take: 10,
      orderBy: { created_at: 'desc' }
    })
  ]);
  return { soldiers, equipment };
}

async function purgeLegacyDemandNotification() {
  await prisma.notification.deleteMany({
    where: {
      title: {
        contains: 'Điều phối nhu cầu: Xe chiến đấu'
      },
      message: {
        contains: 'AI dự báo 83 lượt'
      }
    }
  });
}

async function listNotifications(actor = null) {
  await purgeLegacyDemandNotification();

  const role = String(actor?.role || '');
  const isManager = isManagerRole(role);

  if (isManager) {
    return prisma.notification.findMany({ orderBy: { created_at: 'desc' } });
  }

  // Soldier/operator side only receives broadcast notifications from command
  // and does not receive maintenance/equipment internal alerts.
  return prisma.notification.findMany({
    where: {
      type: {
        in: ['announcement', 'he_thong', 'huan_luyen']
      },
      target_type: {
        in: ['global', 'unit', 'soldier']
      },
      NOT: [
        { target_type: 'equipment' },
        { type: { in: ['bao_duong', 'equipment'] } },
        {
          OR: [
            { title: { contains: 'trang bị', mode: 'insensitive' } },
            { title: { contains: 'trang bi', mode: 'insensitive' } },
            { title: { contains: 'bảo trì', mode: 'insensitive' } },
            { title: { contains: 'bao tri', mode: 'insensitive' } },
            { title: { contains: 'tồn kho', mode: 'insensitive' } },
            { title: { contains: 'ton kho', mode: 'insensitive' } },
            { message: { contains: 'trang bị', mode: 'insensitive' } },
            { message: { contains: 'trang bi', mode: 'insensitive' } },
            { message: { contains: 'bảo trì', mode: 'insensitive' } },
            { message: { contains: 'bao tri', mode: 'insensitive' } },
            { message: { contains: 'tồn kho', mode: 'insensitive' } },
            { message: { contains: 'ton kho', mode: 'insensitive' } },
            { message: { contains: 'thiếu hụt', mode: 'insensitive' } },
            { message: { contains: 'thieu hut', mode: 'insensitive' } },
            { title: { contains: 'ưu tiên nhu cầu ai', mode: 'insensitive' } },
            { title: { contains: 'uu tien nhu cau ai', mode: 'insensitive' } },
            { message: { contains: 'mức dự báo', mode: 'insensitive' } },
            { message: { contains: 'muc du bao', mode: 'insensitive' } },
            { message: { contains: 'thiếu hụt ước tính', mode: 'insensitive' } },
            { message: { contains: 'thieu hut uoc tinh', mode: 'insensitive' } },
            { message: { contains: 'cần chốt phương án nhập', mode: 'insensitive' } },
            { message: { contains: 'can chot phuong an nhap', mode: 'insensitive' } }
          ]
        }
      ]
    },
    orderBy: { created_at: 'desc' }
  });
}

async function createNotification(payload) {
  const settings = await getSystemSettings();
  assertNotificationAllowed(payload, settings);

  return prisma.notification.create({
    data: {
      notification_id: uuid(),
      type: payload.type || 'he_thong',
      title: payload.title,
      message: payload.message,
      target_type: payload.target_type || 'global',
      target_ref: payload.target_ref || null,
      due_date: payload.due_date || null,
      channel: payload.channel || 'in-app',
      status: payload.status || 'pending'
    }
  });
}

async function updateNotification(notificationId, updates, actor = null) {
  const role = String(actor?.role || '');
  const isManager = isManagerRole(role);
  const keys = Object.keys(updates || {});

  if (!isManager) {
    const onlyAcknowledge = keys.length === 1 && keys[0] === 'status' && String(updates?.status || '') === 'acknowledged';
    if (!onlyAcknowledge) {
      const forbidden = new Error('Ban chi duoc danh dau da doc thong bao.');
      forbidden.status = 403;
      throw forbidden;
    }
  }

  try {
    return await prisma.notification.update({ where: { notification_id: notificationId }, data: updates });
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy thông báo');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function replyToContactNotification(notificationId, payload = {}, actor = null) {
  const role = String(actor?.role || '');
  if (!isManagerRole(role)) {
    const forbidden = new Error('Bạn không có quyền phản hồi liên hệ.');
    forbidden.status = 403;
    throw forbidden;
  }

  const notification = await prisma.notification.findUnique({ where: { notification_id: notificationId } });
  if (!notification) {
    const notFound = new Error('Không tìm thấy thông báo liên hệ.');
    notFound.status = 404;
    throw notFound;
  }

  const isContact = String(notification.type || '').toLowerCase() === 'contact'
    || String(notification.target_type || '').toLowerCase() === 'public_contact';
  if (!isContact) {
    const invalid = new Error('Thông báo này không phải yêu cầu liên hệ công khai.');
    invalid.status = 400;
    throw invalid;
  }

  const responseMessage = String(payload.message || '').trim();
  if (!responseMessage) {
    const invalid = new Error('Vui lòng nhập nội dung phản hồi.');
    invalid.status = 400;
    throw invalid;
  }

  const recipientEmail = extractContactEmail(notification);
  if (!recipientEmail) {
    const invalid = new Error('Không xác định được email người gửi để phản hồi.');
    invalid.status = 400;
    throw invalid;
  }

  const senderName = extractContactSenderName(notification) || 'đồng chí';
  const responseSubject = String(payload.subject || notification.title || 'Phản hồi liên hệ').trim();
  const responderName = String(payload.responder_name || actor?.full_name || actor?.name || 'Ban quản trị').trim();

  const emailResult = await sendContactReplyEmail({
    recipientEmail,
    recipientName: senderName,
    subject: responseSubject,
    message: responseMessage,
    responderName
  });

  const now = new Date().toLocaleString('vi-VN', { hour12: false });
  const appended = [
    String(notification.message || '').trim(),
    '',
    `[Phản hồi lúc ${now}]`,
    `Người phản hồi: ${responderName}`,
    `Tiêu đề phản hồi: ${responseSubject}`,
    `Nội dung phản hồi: ${responseMessage}`
  ].join('\n');

  const updated = await prisma.notification.update({
    where: { notification_id: notificationId },
    data: {
      status: 'acknowledged',
      channel: 'email',
      message: appended
    }
  });

  return {
    success: true,
    recipient_email: recipientEmail,
    provider: emailResult.provider,
    message_id: emailResult.messageId,
    notification: updated
  };
}

async function deleteNotification(notificationId) {
  try {
    await prisma.notification.delete({ where: { notification_id: notificationId } });
    return { success: true };
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy thông báo');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function deleteAllNotifications() {
  const result = await prisma.notification.deleteMany({});
  return { deletedCount: result.count || 0 };
}

async function listConfigs() {
  return prisma.systemConfig.findMany();
}

async function updateConfig(key, value, description = '') {
  return prisma.systemConfig.upsert({
    where: { key },
    update: { value, description },
    create: { key, value, description }
  });
}

function toCsv(rows = [], columns = []) {
  const header = columns.join(',');
  const body = rows
    .map((row) => columns.map((col) => (row[col] !== undefined ? String(row[col]).replace(/,/g, ';') : '')).join(','))
    .join('\n');
  return `${header}\n${body}`;
}

async function exportData(type = 'soldiers') {
  if (type === 'equipment') {
    const data = await prisma.equipment.findMany();
    const csv = toCsv(data, ['equipment_id', 'name', 'category', 'status', 'last_maintenance', 'next_maintenance_due']);
    return { filename: 'equipment-report.csv', mime: 'text/csv', content: csv };
  }
  if (type === 'maintenance') {
    const data = await prisma.equipment.findMany({ where: { status: 'Bảo dưỡng' } });
    const csv = toCsv(data, ['equipment_id', 'name', 'status', 'location']);
    return { filename: 'maintenance-plan.csv', mime: 'text/csv', content: csv };
  }
  const soldiers = await prisma.soldier.findMany();
  const csv = toCsv(soldiers, ['soldier_id', 'service_number', 'full_name', 'unit', 'rank', 'status']);
  return { filename: 'soldiers-report.csv', mime: 'text/csv', content: csv };
}

module.exports = {
  unifiedSearch,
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
