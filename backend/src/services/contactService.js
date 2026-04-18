const { v4: uuid } = require('uuid');
const prisma = require('../config/db');

function normalizeText(value, maxLen = 4000) {
  const text = String(value || '').trim();
  return text.slice(0, maxLen);
}

async function createContactRequest(payload = {}, req = null) {
  const fullName = normalizeText(payload.name, 200);
  const email = normalizeText(payload.email, 200).toLowerCase();
  const phone = normalizeText(payload.phone, 50);
  const subject = normalizeText(payload.subject, 200);
  const message = normalizeText(payload.message, 4000);

  if (!fullName || !email || !subject || !message) {
    const error = new Error('Thiếu thông tin liên hệ bắt buộc');
    error.status = 400;
    throw error;
  }

  const composedMessage = [
    `Người gửi: ${fullName}`,
    `Email: ${email}`,
    phone ? `SĐT: ${phone}` : '',
    `Chủ đề: ${subject}`,
    `Nội dung: ${message}`,
    req?.ip ? `IP: ${req.ip}` : ''
  ].filter(Boolean).join('\n');

  const saved = await prisma.notification.create({
    data: {
      notification_id: uuid(),
      type: 'contact',
      title: `Liên hệ công khai: ${subject}`,
      message: composedMessage,
      target_type: 'public_contact',
      target_ref: `contact-email:${email}`,
      due_date: null,
      channel: 'web-form',
      status: 'pending'
    }
  });

  return {
    request_id: saved.notification_id,
    status: 'received'
  };
}

module.exports = {
  createContactRequest
};
