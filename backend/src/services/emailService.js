const nodemailer = require('nodemailer');
const { Resend } = require('resend');
const fs = require('fs');
const path = require('path');

// Multi-Provider Email Service
// Priority: SMTP -> Brevo API -> Resend API

function createSMTPTransporter() {
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  if (!user || !pass) return null;

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;

  return {
    type: 'smtp',
    label: `SMTP (${host})`,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      tls: { rejectUnauthorized: false }
    }),
    from: `"Quan doi - Phong Chinh sach" <${user}>`
  };
}

function createBrevoProvider() {
  const apiKey = process.env.BREVO_API_KEY || '';
  if (!apiKey) return null;
  const senderEmail = process.env.EMAIL_FROM || process.env.SMTP_USER || 'noreply@example.com';
  return {
    type: 'brevo',
    label: 'Brevo API',
    apiKey,
    senderEmail,
    senderName: 'Quan doi - Phong Chinh sach'
  };
}

function createResendProvider() {
  const apiKey = process.env.RESEND_API_KEY || '';
  if (!apiKey) return null;
  return {
    type: 'resend',
    label: 'Resend API',
    client: new Resend(apiKey)
  };
}

function getConfiguredProviders() {
  return [
    createSMTPTransporter(),
    createBrevoProvider(),
    createResendProvider()
  ].filter(Boolean);
}

async function sendViaProvider(provider, { to, subject, html, attachments }) {
  if (provider.type === 'smtp') {
    const info = await provider.transporter.sendMail({
      from: provider.from,
      to,
      subject,
      html,
      attachments: Array.isArray(attachments) ? attachments : undefined
    });
    return { messageId: info.messageId, provider: provider.label };
  }

  if (provider.type === 'brevo') {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': provider.apiKey
      },
      body: JSON.stringify({
        sender: { name: provider.senderName, email: provider.senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || `Brevo HTTP ${res.status}`);
    return { messageId: data.messageId, provider: provider.label };
  }

  if (provider.type === 'resend') {
    const { data, error } = await provider.client.emails.send({
      from: 'Quan Doi <onboarding@resend.dev>',
      to: [to],
      subject,
      html
    });
    if (error) throw new Error(error.message);
    return { messageId: data.id, provider: provider.label };
  }

  throw new Error('Unknown provider type');
}

function fmtVND(amount) {
  if (amount == null) return '0 VND';
  return Number(amount).toLocaleString('vi-VN') + ' VND';
}

let cachedMilitaryLogoDataUri = null;
let cachedMilitaryLogoPath = null;

function resolveMilitaryLogoPath() {
  if (cachedMilitaryLogoPath !== null) return cachedMilitaryLogoPath;

  const candidates = [
    path.resolve(__dirname, '../../image/logo.png'),
    path.resolve(__dirname, '../../image/logo.jpg'),
    path.resolve(__dirname, '../../image/logo.jpeg'),
    path.resolve(__dirname, '../../image/logo.webp'),
    path.resolve(__dirname, '../../../frontend/src/image/logo.png'),
    path.resolve(__dirname, '../../../frontend/src/image/logo.jpg'),
    path.resolve(__dirname, '../../../frontend/src/image/logo.jpeg'),
    path.resolve(__dirname, '../../../frontend/src/image/logo.webp'),
    path.resolve(__dirname, '../../../frontend/src/Images/Logo.png'),
    path.resolve(__dirname, '../../../frontend/src/img/logo.png'),
    path.resolve(__dirname, '../../../frontend/src/img/logo.jpg'),
    path.resolve(__dirname, '../../../frontend/src/img/logo.jpeg'),
    path.resolve(__dirname, '../../../frontend/src/img/logo.webp')
  ];

  cachedMilitaryLogoPath = candidates.find((candidate) => fs.existsSync(candidate)) || '';
  return cachedMilitaryLogoPath;
}

function getMimeTypeFromExt(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  return 'application/octet-stream';
}

function getMilitaryLogoDataUri() {
  if (cachedMilitaryLogoDataUri) return cachedMilitaryLogoDataUri;

  const logoPath = resolveMilitaryLogoPath();
  if (!logoPath) return '';

  try {
    const bytes = fs.readFileSync(logoPath);
    const mimeType = getMimeTypeFromExt(logoPath);
    cachedMilitaryLogoDataUri = `data:${mimeType};base64,${bytes.toString('base64')}`;
    return cachedMilitaryLogoDataUri;
  } catch (error) {
    console.warn(`[EmailService] Không thể tải logo quân đội: ${error.message}`);
    return '';
  }
}

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendEmailWithFallback({ to, subject, html, attachments, emptyConfigMessage }) {
  const providers = getConfiguredProviders();

  if (providers.length === 0) {
    const err = new Error(emptyConfigMessage ||
      'Email chua duoc cau hinh. Vui long thiet lap it nhat 1 trong cac bien sau trong .env:\n' +
      '- SMTP_USER + SMTP_PASS\n' +
      '- BREVO_API_KEY\n' +
      '- RESEND_API_KEY');
    err.status = 503;
    throw err;
  }

  const errors = [];
  for (const provider of providers) {
    try {
      console.log(`[EmailService] Trying ${provider.label}...`);
      const result = await sendViaProvider(provider, { to, subject, html, attachments });
      console.log(`[EmailService] Sent to ${to} via ${result.provider} - ID: ${result.messageId}`);
      return {
        messageId: result.messageId,
        accepted: [to],
        recipientEmail: to,
        provider: result.provider
      };
    } catch (err) {
      console.warn(`[EmailService] ${provider.label} failed: ${err.message}`);
      errors.push({ provider: provider.label, error: err.message });
    }
  }

  const details = errors.map((item) => `${item.provider}: ${item.error}`).join('; ');
  const finalErr = new Error(`Khong the gui email. Da thu ${errors.length} provider(s): ${details}`);
  finalErr.status = 503;
  throw finalErr;
}

function buildTwoFactorOtpHtml({ fullName, otpCode, expiresAt }) {
  const displayName = String(fullName || 'đồng chí').trim();
  const expiryText = expiresAt
    ? new Date(expiresAt).toLocaleString('vi-VN', { hour12: false })
    : '';

  return `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mã xác thực đăng nhập</title>
</head>
<body style="margin:0;padding:0;background:#f2f5f4;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;background:#f2f5f4;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #d8e4dc;box-shadow:0 8px 24px rgba(15,73,49,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#0A5C36,#0f7f52);padding:22px 26px;">
              <div style="font-size:20px;font-weight:800;color:#ffffff;">XÁC THỰC 2 YẾU TỐ</div>
              <div style="font-size:12px;color:rgba(255,255,255,0.86);margin-top:4px;">Hệ thống quản lý quân nhân</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 26px;">
              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">Chào ${displayName},</p>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Đây là mã xác thực OTP để đăng nhập tài khoản của đồng chí:</p>
              <div style="font-size:34px;font-weight:900;letter-spacing:6px;color:#0A5C36;text-align:center;background:#eef8f2;border:1px dashed #98c8ad;border-radius:10px;padding:14px 10px;margin:10px 0 14px;">${otpCode}</div>
              <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#4b5563;">Mã có hiệu lực trong <strong>${process.env.OTP_TTL_MINUTES || 5} phút</strong>${expiryText ? ` (đến ${expiryText})` : ''}.</p>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#4b5563;">Nếu đồng chí không thực hiện đăng nhập, vui lòng bỏ qua email này và đổi mật khẩu ngay lập tức.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendTwoFactorOtpEmail({ recipientEmail, fullName, otpCode, expiresAt }) {
  if (!recipientEmail) {
    const err = new Error('Khong xac dinh duoc email nguoi dung de gui ma OTP.');
    err.status = 400;
    throw err;
  }

  const safeOtp = String(otpCode || '').trim();
  if (!safeOtp) {
    const err = new Error('Thieu ma OTP de gui email xac thuc.');
    err.status = 400;
    throw err;
  }

  const html = buildTwoFactorOtpHtml({ fullName, otpCode: safeOtp, expiresAt });
  const subject = '[Quân đội] Mã xác thực 2 yếu tố (OTP)';

  return sendEmailWithFallback({
    to: recipientEmail,
    subject,
    html,
    emptyConfigMessage:
      'Email OTP chua duoc cau hinh. Vui long thiet lap it nhat 1 trong cac bien sau trong .env:\n' +
      '- SMTP_USER + SMTP_PASS\n' +
      '- BREVO_API_KEY\n' +
      '- RESEND_API_KEY'
  });
}

function buildContactReplyHtml({ recipientName, subject, message, responderName }) {
  const safeRecipient = escapeHtml(String(recipientName || 'đồng chí').trim());
  const safeSubject = escapeHtml(String(subject || 'Phản hồi liên hệ').trim());
  const safeMessage = escapeHtml(String(message || '').trim()).replace(/\n/g, '<br/>');
  const safeResponder = escapeHtml(String(responderName || 'Ban quản trị').trim());

  return `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Phản hồi liên hệ</title>
</head>
<body style="margin:0;padding:0;background:#f2f5f4;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;background:#f2f5f4;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #d8e4dc;box-shadow:0 8px 24px rgba(15,73,49,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#0A5C36,#0f7f52);padding:22px 26px;">
              <div style="font-size:20px;font-weight:800;color:#ffffff;">PHẢN HỒI LIÊN HỆ</div>
              <div style="font-size:12px;color:rgba(255,255,255,0.86);margin-top:4px;">Hệ thống quản lý quân nhân</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 26px;">
              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">Chào ${safeRecipient},</p>
              <p style="margin:0 0 10px;font-size:14px;line-height:1.6;">Chúng tôi đã tiếp nhận liên hệ của bạn với chủ đề:</p>
              <div style="margin:0 0 14px;padding:10px 12px;border-radius:8px;background:#eef8f2;border:1px solid #cde8d8;font-size:13px;font-weight:700;color:#0A5C36;">${safeSubject}</div>
              <p style="margin:0 0 8px;font-size:14px;line-height:1.6;">Nội dung phản hồi:</p>
              <div style="margin:0 0 14px;padding:12px;border-radius:8px;background:#f9fbfa;border:1px solid #e5efe9;font-size:13px;line-height:1.6;color:#374151;">${safeMessage}</div>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#4b5563;">Trân trọng,<br/><strong>${safeResponder}</strong></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendContactReplyEmail({ recipientEmail, recipientName, subject, message, responderName }) {
  if (!recipientEmail) {
    const err = new Error('Khong xac dinh duoc email nguoi nhan de phan hoi lien he.');
    err.status = 400;
    throw err;
  }

  const safeMessage = String(message || '').trim();
  if (!safeMessage) {
    const err = new Error('Noi dung phan hoi khong duoc de trong.');
    err.status = 400;
    throw err;
  }

  const safeSubject = String(subject || 'Phản hồi liên hệ').trim();
  const html = buildContactReplyHtml({ recipientName, subject: safeSubject, message: safeMessage, responderName });

  return sendEmailWithFallback({
    to: recipientEmail,
    subject: `[Quân đội] ${safeSubject}`,
    html,
    emptyConfigMessage:
      'Email phan hoi lien he chua duoc cau hinh. Vui long thiet lap it nhat 1 trong cac bien sau trong .env:\n' +
      '- SMTP_USER + SMTP_PASS\n' +
      '- BREVO_API_KEY\n' +
      '- RESEND_API_KEY'
  });
}

function buildPayslipHTML(record, period, logoSrc = '') {
  const baseSalary = record.base_salary || 0;
  const positionAllowance = record.position_allowance || 0;
  const readinessBonus = record.readiness_bonus || 0;
  const totalSalary = record.total_salary || 0;
  const deductions = record.deductions || 0;
  const netSalary = record.net_salary || 0;
  const insuranceSocial = record.bhxh || Math.round(baseSalary * 0.08);
  const insuranceHealth = record.bhyt || Math.round(baseSalary * 0.015);
  const seniorityAllowance = record.tham_nien_allowance || record.overtime_hours || 0;
  const taskAllowance = record.truc_allowance || Math.max(totalSalary - baseSalary - positionAllowance - seniorityAllowance - readinessBonus, 0);
  const soldierName = record.soldier_name || record.full_name || 'Quan nhan';
  const soldierCode = record.service_number || '---';
  const rank = record.rank || '---';
  const unit = record.unit || '---';
  const position = record.position || '---';
  const refCode = record.payroll_id ? record.payroll_id.slice(-8).toUpperCase() : soldierCode;
  const now = new Date();
  const generatedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

  return `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Phiếu Lương Quân Nhân - ${soldierCode}</title>
</head>
<body style="margin:0;padding:0;background:#f2f5f4;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5f4;padding:28px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="680" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(15,73,49,0.12);border:1px solid #d8e4dc;">
          <tr>
            <td style="background:linear-gradient(135deg,#0A5C36,#0f7f52);padding:28px 34px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:top;">
                    <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                      <tr>
                        ${logoSrc ? `<td style="vertical-align:top;padding-right:12px;"><img src="${logoSrc}" alt="Logo quân đội" style="display:block;width:68px;height:68px;object-fit:contain;background:rgba(255,255,255,0.10);border-radius:50%;padding:4px;border:1px solid rgba(255,255,255,0.35);" /></td>` : ''}
                        <td style="vertical-align:top;">
                          <div style="font-size:21px;font-weight:800;color:#ffffff;letter-spacing:-0.2px;">PHIẾU LƯƠNG QUÂN NHÂN</div>
                          <div style="font-size:12px;color:rgba(255,255,255,0.86);margin-top:4px;">Bảng lương tháng của quân nhân</div>
                          <div style="font-size:11px;color:rgba(255,255,255,0.76);margin-top:8px;">Cơ quan phát hành: Phòng Chính sách, Ban Nhân sự</div>
                          <div style="font-size:11px;color:rgba(255,255,255,0.76);margin-top:2px;">Đơn vị phát hành: Phòng Chính sách, Ban Nhân sự</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:top;">
                    <div style="display:inline-block;text-align:left;background:rgba(255,255,255,0.12);padding:10px 12px;border-radius:10px;min-width:170px;">
                      <div style="font-size:10px;letter-spacing:1px;text-transform:uppercase;color:rgba(255,255,255,0.75);">Kỳ lương</div>
                      <div style="font-size:19px;font-weight:700;color:#ffffff;margin-top:2px;">${period}</div>
                      <div style="font-size:11px;color:rgba(255,255,255,0.78);margin-top:6px;">Mã tham chiếu: ${refCode}</div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 34px 0;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dce6df;border-radius:12px;overflow:hidden;">
                <tr>
                  <td width="50%" style="padding:12px 14px;border-right:1px solid #edf2ee;border-bottom:1px solid #edf2ee;">
                    <div style="font-size:10px;text-transform:uppercase;color:#6b7280;letter-spacing:0.6px;">Mã quân nhân</div>
                    <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:4px;font-family:Consolas,monospace;">${soldierCode}</div>
                  </td>
                  <td width="50%" style="padding:12px 14px;border-bottom:1px solid #edf2ee;">
                    <div style="font-size:10px;text-transform:uppercase;color:#6b7280;letter-spacing:0.6px;">Họ và tên</div>
                    <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:4px;">${soldierName}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 14px;border-right:1px solid #edf2ee;">
                    <div style="font-size:10px;text-transform:uppercase;color:#6b7280;letter-spacing:0.6px;">Cấp bậc - Đơn vị</div>
                    <div style="font-size:13px;font-weight:600;color:#1f2937;margin-top:4px;">${rank} - ${unit}</div>
                  </td>
                  <td style="padding:12px 14px;">
                    <div style="font-size:10px;text-transform:uppercase;color:#6b7280;letter-spacing:0.6px;">Chức vụ</div>
                    <div style="font-size:13px;font-weight:600;color:#1f2937;margin-top:4px;">${position}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 34px 0;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="33%" style="padding:10px;background:#f5f9f7;border-radius:10px;text-align:center;">
                    <div style="font-size:10px;color:#6b7280;text-transform:uppercase;">Ngày công</div>
                    <div style="font-size:17px;font-weight:700;color:#0A5C36;margin-top:3px;">${record.days_worked || 0}</div>
                  </td>
                  <td width="2%"></td>
                  <td width="33%" style="padding:10px;background:#f5f9f7;border-radius:10px;text-align:center;">
                    <div style="font-size:10px;color:#6b7280;text-transform:uppercase;">Phụ cấp nhiệm vụ</div>
                    <div style="font-size:17px;font-weight:700;color:#0A5C36;margin-top:3px;">${fmtVND(taskAllowance)}</div>
                  </td>
                  <td width="2%"></td>
                  <td width="33%" style="padding:10px;background:#f5f9f7;border-radius:10px;text-align:center;">
                    <div style="font-size:10px;color:#6b7280;text-transform:uppercase;">Thâm niên</div>
                    <div style="font-size:17px;font-weight:700;color:#0A5C36;margin-top:3px;">${record.service_days ? (record.service_days / 365).toFixed(1) + ' năm' : '---'}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 34px 0;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="49%" valign="top">
                    <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#0A5C36;margin-bottom:10px;">Khoản thu nhập</div>
                    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
                      <tr><td style="padding:7px 0;border-bottom:1px dashed #e5ece8;">Lương theo hệ số</td><td align="right" style="padding:7px 0;border-bottom:1px dashed #e5ece8;font-weight:600;">${fmtVND(baseSalary)}</td></tr>
                      <tr><td style="padding:7px 0;border-bottom:1px dashed #e5ece8;">Phụ cấp chức vụ</td><td align="right" style="padding:7px 0;border-bottom:1px dashed #e5ece8;font-weight:600;">${fmtVND(positionAllowance)}</td></tr>
                      <tr><td style="padding:7px 0;border-bottom:1px dashed #e5ece8;">Phụ cấp thâm niên</td><td align="right" style="padding:7px 0;border-bottom:1px dashed #e5ece8;font-weight:600;">${fmtVND(seniorityAllowance)}</td></tr>
                      <tr><td style="padding:7px 0;border-bottom:1px dashed #e5ece8;">Phụ cấp nhiệm vụ</td><td align="right" style="padding:7px 0;border-bottom:1px dashed #e5ece8;font-weight:600;">${fmtVND(taskAllowance)}</td></tr>
                      <tr><td style="padding:7px 0;">Phụ cấp SSCĐ</td><td align="right" style="padding:7px 0;font-weight:600;">${fmtVND(readinessBonus)}</td></tr>
                      <tr><td colspan="2" style="padding-top:8px;border-top:2px solid #0A5C36;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:12px;font-weight:700;color:#0A5C36;">Tổng thu nhập</td><td align="right" style="font-size:14px;font-weight:800;color:#0A5C36;">${fmtVND(totalSalary)}</td></tr></table></td></tr>
                    </table>
                  </td>
                  <td width="2%"></td>
                  <td width="49%" valign="top">
                    <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#b42318;margin-bottom:10px;">Khoản khấu trừ</div>
                    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
                      <tr><td style="padding:7px 0;border-bottom:1px dashed #e5ece8;">BHXH</td><td align="right" style="padding:7px 0;border-bottom:1px dashed #e5ece8;font-weight:600;">-${fmtVND(insuranceSocial)}</td></tr>
                      <tr><td style="padding:7px 0;border-bottom:1px dashed #e5ece8;">BHYT</td><td align="right" style="padding:7px 0;border-bottom:1px dashed #e5ece8;font-weight:600;">-${fmtVND(insuranceHealth)}</td></tr>
                      <tr><td style="padding:7px 0;">Khấu trừ khác</td><td align="right" style="padding:7px 0;font-weight:600;">-${fmtVND(Math.max(deductions - insuranceSocial - insuranceHealth, 0))}</td></tr>
                      <tr><td colspan="2" style="padding-top:8px;border-top:2px solid #ef4444;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:12px;font-weight:700;color:#ef4444;">Tổng khấu trừ</td><td align="right" style="font-size:14px;font-weight:800;color:#ef4444;">-${fmtVND(deductions)}</td></tr></table></td></tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 34px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#eef9f3,#e4f3ea);border:2px solid #0A5C36;border-radius:14px;">
                <tr>
                  <td style="padding:24px 16px;text-align:center;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#6b7280;">Thực lĩnh</div>
                    <div style="font-size:35px;font-weight:900;color:#0A5C36;margin-top:7px;letter-spacing:-1px;">${fmtVND(netSalary)}</div>
                    <div style="font-size:12px;color:#5f6f66;margin-top:6px;">Kỳ ${period}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:0 34px 22px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e6ece8;">
                <tr>
                  <td style="padding:10px 12px;background:#f8faf9;font-size:10px;text-transform:uppercase;color:#6b7280;letter-spacing:0.7px;">Xác nhận đơn vị</td>
                  <td style="padding:10px 12px;background:#f8faf9;font-size:10px;text-transform:uppercase;color:#6b7280;letter-spacing:0.7px;">Ngày lập</td>
                </tr>
                <tr>
                  <td style="padding:26px 12px 36px;font-size:12px;color:#6b7280;vertical-align:top;">Chỉ huy đơn vị ký xác nhận</td>
                  <td style="padding:26px 12px 36px;font-size:12px;color:#1f2937;vertical-align:top;">${generatedDate}</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="background:#f5faf7;padding:14px 34px;border-top:1px solid #dce6df;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:11px;color:#6b7280;line-height:1.45;">
                    Tài liệu được phát hành tự động bởi hệ thống quản lý quân nhân. Nếu có sai lệch, liên hệ Phòng Chính sách trong vòng 03 ngày làm việc.<br/>
                    Văn bản được tạo tự động bởi hệ thống quản lý quân nhân. Nếu có sai lệch, vui lòng liên hệ Phòng Chính sách trong vòng 03 ngày làm việc.
                  </td>
                  <td align="right" style="font-size:11px;color:#9ca3af;white-space:nowrap;">Mã tham chiếu: ${refCode}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendPayslipEmail({ record, recipientEmail, period }) {
  if (!recipientEmail) {
    const err = new Error('Quân nhân chưa có email. Vui lòng cập nhật email trước khi gửi.');
    err.status = 400;
    throw err;
  }

  const soldierName = record.soldier_name || record.full_name || 'Quân nhân';
  const soldierCode = record.service_number || '---';
  const logoPath = resolveMilitaryLogoPath();
  const logoSrc = logoPath ? 'cid:military-logo' : getMilitaryLogoDataUri();
  const html = buildPayslipHTML(record, period, logoSrc);
  const subject = `[Quân đội] Phiếu lương kỳ ${period} - ${soldierCode} - ${soldierName}`;

  const attachments = logoPath
    ? [{ filename: path.basename(logoPath), path: logoPath, cid: 'military-logo' }]
    : undefined;

  return sendEmailWithFallback({
    to: recipientEmail,
    subject,
    html,
    attachments
  });
}

function buildBirthdayGreetingHtml({ soldierName, soldierCode, unitName, rank, customMessage, logoSrc }) {
  const safeName = escapeHtml(soldierName || 'đồng chí');
  const safeCode = escapeHtml(soldierCode || '--');
  const safeUnit = escapeHtml(unitName || '--');
  const safeRank = escapeHtml(rank || '--');
  const safeCustom = escapeHtml(customMessage || '');
  const safeLogo = logoSrc ? `<img src="${logoSrc}" alt="Quân đội Nhân dân Việt Nam" style="width:68px;height:68px;object-fit:contain;" />` : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lời chúc sinh nhật</title>
</head>
<body style="margin:0;padding:0;background:#edf3ef;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:26px 0;background:#edf3ef;">
    <tr>
      <td align="center">
        <table role="presentation" width="620" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #d8e4dc;box-shadow:0 10px 28px rgba(15,73,49,0.12);">
          <tr>
            <td style="background:linear-gradient(135deg,#0A5C36,#0f7f52);padding:18px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width:80px;vertical-align:middle;">${safeLogo}</td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:22px;font-weight:900;letter-spacing:0.4px;color:#ffffff;">CHÚC MỪNG SINH NHẬT</div>
                    <div style="font-size:12px;color:rgba(255,255,255,0.88);margin-top:4px;">Hệ thống quản lý quân nhân - Phòng Chính sách</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 24px 16px;">
              <p style="margin:0 0 10px;font-size:15px;line-height:1.65;">Kính gửi đồng chí <strong>${safeName}</strong>,</p>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.7;color:#1f2937;">
                Nhân dịp sinh nhật, tập thể chỉ huy và đồng đội xin gửi đến đồng chí lời chúc sức khỏe, bình an và hoàn thành xuất sắc mọi nhiệm vụ được giao.
              </p>
              ${safeCustom ? `<p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#1f2937;"><em>${safeCustom}</em></p>` : ''}
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #dfe7e2;border-radius:10px;overflow:hidden;">
                <tr>
                  <td style="padding:10px 12px;background:#f4faf7;font-size:12px;color:#385249;">Mã quân nhân</td>
                  <td style="padding:10px 12px;font-size:13px;color:#0f172a;font-weight:700;">${safeCode}</td>
                </tr>
                <tr>
                  <td style="padding:10px 12px;background:#f4faf7;font-size:12px;color:#385249;">Cấp bậc</td>
                  <td style="padding:10px 12px;font-size:13px;color:#0f172a;">${safeRank}</td>
                </tr>
                <tr>
                  <td style="padding:10px 12px;background:#f4faf7;font-size:12px;color:#385249;">Đơn vị</td>
                  <td style="padding:10px 12px;font-size:13px;color:#0f172a;">${safeUnit}</td>
                </tr>
              </table>
              <p style="margin:14px 0 0;font-size:13px;line-height:1.7;color:#4b5563;">
                Chúc đồng chí tiếp tục giữ vững bản lĩnh, kỷ luật, đoàn kết, sẵn sàng nhận và hoàn thành thắng lợi mọi nhiệm vụ.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f5faf7;padding:12px 24px;border-top:1px solid #dce6df;font-size:11px;color:#6b7280;line-height:1.6;">
              Thông báo được phát hành tự động từ hệ thống quản lý quân nhân. Nếu nhận nhầm, vui lòng phản hồi email này.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendBirthdayGreetingEmail({ soldier, recipientEmail, customMessage }) {
  if (!recipientEmail) {
    const err = new Error('Quân nhân chưa có email để gửi lời chúc sinh nhật.');
    err.status = 400;
    throw err;
  }

  const logoPath = resolveMilitaryLogoPath();
  const logoSrc = logoPath ? 'cid:military-logo' : getMilitaryLogoDataUri();
  const html = buildBirthdayGreetingHtml({
    soldierName: soldier?.full_name,
    soldierCode: soldier?.service_number,
    unitName: soldier?.unit,
    rank: soldier?.rank,
    customMessage,
    logoSrc
  });
  const subject = `[Quân đội] Chúc mừng sinh nhật - ${soldier?.service_number || '--'} - ${soldier?.full_name || 'Quân nhân'}`;

  const attachments = logoPath
    ? [{ filename: path.basename(logoPath), path: logoPath, cid: 'military-logo' }]
    : undefined;

  return sendEmailWithFallback({
    to: recipientEmail,
    subject,
    html,
    attachments
  });
}

async function verifyConnection() {
  const results = [];

  const smtp = createSMTPTransporter();
  if (smtp) {
    try {
      await smtp.transporter.verify();
      results.push({ provider: smtp.label, ok: true });
    } catch (err) {
      results.push({ provider: smtp.label, ok: false, reason: err.message });
    }
  }

  const brevo = createBrevoProvider();
  if (brevo) {
    try {
      const res = await fetch('https://api.brevo.com/v3/account', {
        headers: { 'api-key': brevo.apiKey }
      });
      if (res.ok) {
        results.push({ provider: 'Brevo API', ok: true });
      } else {
        const body = await res.json();
        results.push({ provider: 'Brevo API', ok: false, reason: body.message });
      }
    } catch (err) {
      results.push({ provider: 'Brevo API', ok: false, reason: err.message });
    }
  }

  const resend = createResendProvider();
  if (resend) {
    try {
      await resend.client.domains.list();
      results.push({ provider: 'Resend API', ok: true });
    } catch (err) {
      results.push({ provider: 'Resend API', ok: false, reason: err.message });
    }
  }

  if (results.length === 0) return { ok: false, reason: 'No email providers configured' };
  return { ok: results.some((item) => item.ok), providers: results };
}

module.exports = {
  sendPayslipEmail,
  sendBirthdayGreetingEmail,
  sendTwoFactorOtpEmail,
  sendContactReplyEmail,
  verifyConnection,
  buildPayslipHTML,
  buildBirthdayGreetingHtml
};
