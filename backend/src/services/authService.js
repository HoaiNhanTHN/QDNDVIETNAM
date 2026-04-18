const { v4: uuid } = require('uuid');
const crypto = require('crypto');
const { addHours, addMinutes, addDays } = require('date-fns');
const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { ROLES, ROLE_PERMISSIONS } = require('../constants/roles');
const { signAccessToken, fingerprintToken } = require('../utils/token');
const { recordAudit } = require('./auditService');
const { sendTwoFactorOtpEmail } = require('./emailService');

const SESSION_DURATION_HOURS = Number(process.env.SESSION_DURATION_HOURS || 8);
const EXTENDED_SESSION_DURATION_HOURS = Number(process.env.EXTENDED_SESSION_DURATION_HOURS || 24);
const CAPTCHA_TTL_MINUTES = Number(process.env.CAPTCHA_TTL_MINUTES || 5);
const OTP_TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES || 5);
const REFRESH_TOKEN_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 14);
const USER_SECURITY_CONFIG_KEY_PREFIX = 'forceops.settings.user-security.v1:';

const DEFAULT_USER_SECURITY_SETTINGS = {
  mfa: true,
  deviceAlerts: true,
  loginShield: true,
  trusted_devices: {}
};

function buildUserSecurityConfigKey(userId) {
  return `${USER_SECURITY_CONFIG_KEY_PREFIX}${userId}`;
}

function normalizeTrustedDevices(rawMap) {
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return {};
  return Object.entries(rawMap).reduce((acc, [key, value]) => {
    const normalizedKey = String(key || '').trim();
    if (!normalizedKey) return acc;
    acc[normalizedKey] = Boolean(value);
    return acc;
  }, {});
}

function normalizeUserSecuritySettings(raw = {}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    mfa: source.mfa !== false,
    deviceAlerts: source.deviceAlerts !== false,
    loginShield: source.loginShield !== false,
    trusted_devices: normalizeTrustedDevices(source.trusted_devices)
  };
}

async function getUserSecuritySettings(userId) {
  const key = buildUserSecurityConfigKey(userId);
  const row = await prisma.systemConfig.findUnique({ where: { key } });
  return normalizeUserSecuritySettings(row?.value || DEFAULT_USER_SECURITY_SETTINGS);
}

async function saveUserSecuritySettings(userId, partial = {}) {
  const key = buildUserSecurityConfigKey(userId);
  const current = await getUserSecuritySettings(userId);
  const merged = normalizeUserSecuritySettings({ ...current, ...partial });
  await prisma.systemConfig.upsert({
    where: { key },
    create: {
      key,
      value: merged,
      description: 'User security settings'
    },
    update: {
      value: merged,
      description: 'User security settings'
    }
  });
  return merged;
}

function buildDeviceKey({ userAgent, ipAddress }) {
  return `${String(userAgent || '').trim().toLowerCase()}__${String(ipAddress || '').trim()}`;
}

function normalizeLoginIdentifier(value) {
  return String(value || '').trim();
}

function resolveLoginEmail(identifier) {
  const normalized = normalizeLoginIdentifier(identifier);
  if (!normalized) {
    return '';
  }
  if (normalized.includes('@')) {
    return normalized.toLowerCase();
  }
  // Soldier default account convention: SERVICE_NUMBER@qn.local
  return `${normalized.toLowerCase()}@qn.local`;
}

function isDeliverableEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (!email) return false;
  const basicEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicEmailPattern.test(email)) return false;
  const domain = email.split('@')[1] || '';
  if (!domain) return false;
  if (domain === 'localhost' || domain.endsWith('.local')) return false;
  return true;
}

async function findSoldierForOtp(user, options = {}) {
  const loginIdentifier = String(options.loginIdentifier || '').trim();
  const knownSoldierId = String(options.soldierId || '').trim();

  if (knownSoldierId) {
    const byId = await prisma.soldier.findUnique({
      where: { soldier_id: knownSoldierId },
      select: {
        soldier_id: true,
        service_number: true,
        work_email: true
      }
    });
    if (byId) return byId;
  }

  const candidates = new Set();
  const normalizedIdentifier = loginIdentifier;
  if (normalizedIdentifier && !normalizedIdentifier.includes('@')) {
    candidates.add(normalizedIdentifier);
  }

  const emailLocalPart = String(user?.email || '').split('@')[0] || '';
  if (emailLocalPart) {
    candidates.add(emailLocalPart.trim());
  }

  const soldierRefs = [...candidates].filter(Boolean);
  const userEmail = String(user?.email || '').trim();

  if (!soldierRefs.length && !userEmail) return null;

  return prisma.soldier.findFirst({
    where: {
      OR: [
        ...soldierRefs.map((value) => ({ service_number: { equals: value, mode: 'insensitive' } })),
        ...soldierRefs.map((value) => ({ soldier_id: { equals: value, mode: 'insensitive' } })),
        ...(userEmail ? [{ work_email: { equals: userEmail, mode: 'insensitive' } }] : [])
      ]
    },
    select: {
      soldier_id: true,
      service_number: true,
      work_email: true
    }
  });
}

async function resolveOtpRecipient(user, options = {}) {
  const preferredRecipient = String(options.preferredRecipient || '').trim();
  if (isDeliverableEmail(preferredRecipient)) {
    return { recipientEmail: preferredRecipient, soldier: null };
  }

  const soldier = await findSoldierForOtp(user, options);
  const workEmail = String(soldier?.work_email || '').trim();
  if (isDeliverableEmail(workEmail)) {
    return { recipientEmail: workEmail, soldier };
  }

  // When login is initiated by service number, OTP must go to the soldier's work email only.
  if (options.requireWorkEmail) {
    const error = new Error('Tài khoản đăng nhập bằng Mã hiệu quân nhân phải có Email công việc hợp lệ để nhận OTP. Vui lòng cập nhật Email công việc cho quân nhân này.');
    error.status = 422;
    throw error;
  }

  const userEmail = String(user?.email || '').trim();
  if (isDeliverableEmail(userEmail)) {
    return { recipientEmail: userEmail, soldier };
  }

  const error = new Error('Tài khoản chưa có Email công việc hợp lệ để nhận OTP. Vui lòng cập nhật Email công việc trong hồ sơ quân nhân hoặc liên hệ Quản trị viên.');
  error.status = 422;
  throw error;
}

function toSafeUser(user) {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    unit: user.unit,
    status: user.status,
    permissions: user.permissions,
    last_login_at: user.last_login_at
  };
}

async function registerUser(payload, actorContext = null) {
  if (!payload.password) {
    const error = new Error('Mật khẩu là bắt buộc');
    error.status = 400;
    throw error;
  }

  const existing = await prisma.user.findUnique({ where: { email: payload.email } });
  if (existing) {
    const error = new Error('Email đã tồn tại trong hệ thống');
    error.status = 400;
    throw error;
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const role = payload.role || ROLES.OPERATOR;
  const user = await prisma.user.create({
    data: {
      user_id: uuid(),
      full_name: payload.full_name,
      email: payload.email,
      password_hash: passwordHash,
      role,
      unit: payload.unit || 'Bộ Tư lệnh mô phỏng',
      permissions: payload.permissions || ROLE_PERMISSIONS[role]
    }
  });

  await recordAudit({
    actorId: actorContext?.user_id || user.user_id,
    actorRole: actorContext?.role || user.role,
    action: 'user.register',
    target: user.user_id,
    detail: `Tạo mới tài khoản ${user.email}`
  });

  return toSafeUser(user);
}

async function createRefreshTokenRecord({ userId, sessionId, req, ttlDays = REFRESH_TOKEN_TTL_DAYS }) {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = fingerprintToken(rawToken);
  const expiresAt = addDays(new Date(), ttlDays);
  await prisma.refreshToken.create({
    data: {
      token_id: uuid(),
      user_id: userId,
      session_id: sessionId,
      token_hash: tokenHash,
      expires_at: expiresAt,
      metadata: {
        ip: req?.ip || null,
        user_agent: req?.headers?.['user-agent'] || null
      }
    }
  });

  return { token: rawToken, expires_at: expiresAt };
}

async function issueSession(user, req, options = {}) {
  const sessionId = uuid();
  const sessionDurationHours = Number(options.sessionDurationHours) > 0
    ? Number(options.sessionDurationHours)
    : SESSION_DURATION_HOURS;
  const token = signAccessToken(
    { sub: user.user_id, role: user.role, jti: sessionId },
    { expiresIn: `${sessionDurationHours}h` }
  );
  const fingerprint = fingerprintToken(token);
  const issuedAt = new Date();
  const expiresAt = addHours(issuedAt, sessionDurationHours);
  await prisma.sessionLog.create({
    data: {
      session_id: sessionId,
      user_id: user.user_id,
      role: user.role,
      token_fingerprint: fingerprint,
      ip_address: req.ip,
      user_agent: req.headers['user-agent'] || 'unknown',
      issued_at: issuedAt,
      expires_at: expiresAt
    }
  });

  await prisma.user.update({ where: { user_id: user.user_id }, data: { last_login_at: new Date() } });

  const refresh = await createRefreshTokenRecord({ userId: user.user_id, sessionId, req });

  if (!options.skipAudit) {
    await recordAudit({
      actorId: user.user_id,
      actorRole: user.role,
      action: options.auditAction || 'user.login',
      detail: options.auditDetail || 'Đăng nhập hệ thống',
      metadata: { unit: user.unit }
    });
  }

  return {
    token,
    access_token: token,
    token_type: 'Bearer',
    expires_in: Math.round((expiresAt.getTime() - issuedAt.getTime()) / 1000),
    expires_at: expiresAt,
    refresh_token: refresh.token,
    refresh_expires_at: refresh.expires_at,
    session_id: sessionId
  };
}

async function maybeRecordDeviceAlert(user, req, securitySettings) {
  if (!securitySettings?.deviceAlerts) return;
  const userAgent = req?.headers?.['user-agent'] || 'unknown';
  const ipAddress = req?.ip || null;
  const deviceKey = buildDeviceKey({ userAgent, ipAddress });
  if (securitySettings?.trusted_devices?.[deviceKey]) return;

  const previousSession = await prisma.sessionLog.findFirst({
    where: {
      user_id: user.user_id,
      user_agent: userAgent,
      ip_address: ipAddress
    },
    select: { session_id: true }
  });

  if (previousSession) return;

  await recordAudit({
    actorId: user.user_id,
    actorRole: user.role,
    action: 'user.security.device_alert',
    detail: 'Phát hiện đăng nhập từ thiết bị hoặc IP lạ',
    metadata: { ip: ipAddress, user_agent: userAgent }
  });
}

function buildTextCaptcha(length = 5) {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let value = '';
  for (let i = 0; i < length; i += 1) {
    const idx = crypto.randomInt(0, charset.length);
    value += charset[idx];
  }
  return {
    prompt: value,
    answer: value
  };
}

async function createChallenge({ type, identifier, code, ttlMinutes, payload }) {
  const expiresAt = addMinutes(new Date(), ttlMinutes);
  const challenge = await prisma.authChallenge.create({
    data: {
      challenge_id: uuid(),
      type,
      identifier,
      code_hash: await bcrypt.hash(String(code), 10),
      payload: payload || {},
      expires_at: expiresAt
    }
  });
  return challenge;
}

async function validateChallenge(challengeId, code, expectedType) {
  const normalizedChallengeId = String(challengeId || '').trim();
  if (!normalizedChallengeId) {
    const error = new Error('Thiếu challenge_id xác thực');
    error.status = 400;
    throw error;
  }
  const challenge = await prisma.authChallenge.findUnique({ where: { challenge_id: normalizedChallengeId } });
  if (!challenge || challenge.type !== expectedType) {
    const error = new Error('Thử thách không hợp lệ');
    error.status = 400;
    throw error;
  }
  if (challenge.consumed_at) {
    const error = new Error('Thử thách đã được sử dụng');
    error.status = 400;
    throw error;
  }
  if (challenge.expires_at < new Date()) {
    const error = new Error('Thử thách đã hết hạn');
    error.status = 400;
    throw error;
  }
  const ok = await bcrypt.compare(String(code), challenge.code_hash);
  if (!ok) {
    const error = new Error('Mã xác thực không đúng');
    error.status = 401;
    throw error;
  }
  await prisma.authChallenge.update({ where: { challenge_id: challenge.challenge_id }, data: { consumed_at: new Date() } });
  return challenge;
}

async function requestCaptcha(identifier) {
  const textCaptcha = buildTextCaptcha(5);
  const challenge = await createChallenge({
    type: 'captcha',
    identifier,
    code: textCaptcha.answer,
    ttlMinutes: CAPTCHA_TTL_MINUTES,
    payload: { prompt: textCaptcha.prompt, kind: 'distorted_text' }
  });
  return {
    challenge_id: challenge.challenge_id,
    prompt: textCaptcha.prompt,
    kind: 'distorted_text',
    expires_at: challenge.expires_at
  };
}

async function issueOtpChallengeForUser(user, options = {}) {
  const loginIdentifier = String(options.loginIdentifier || '').trim();
  const { recipientEmail, soldier } = await resolveOtpRecipient(user, options);
  const otpCode = String(crypto.randomInt(100000, 999999));
  const challenge = await createChallenge({
    type: 'otp',
    identifier: user.user_id,
    code: otpCode,
    ttlMinutes: OTP_TTL_MINUTES,
    payload: {
      user_id: user.user_id,
      recipient_email: recipientEmail,
      login_identifier: loginIdentifier || null,
      soldier_id: soldier?.soldier_id || null
    }
  });

  await sendTwoFactorOtpEmail({
    recipientEmail,
    fullName: user.full_name,
    otpCode,
    expiresAt: challenge.expires_at
  });

  return {
    challenge_id: challenge.challenge_id,
    expires_at: challenge.expires_at,
    user_hint: { full_name: user.full_name, email: recipientEmail },
    mfa_required: true
  };
}

async function loginUser({ email, identifier, password, captcha_id: captchaId, captcha_answer: captchaAnswer }, req) {
  if (!captchaId || typeof captchaAnswer === 'undefined') {
    const error = new Error('Thiếu thông tin captcha');
    error.status = 400;
    throw error;
  }

  await validateChallenge(captchaId, String(captchaAnswer || '').trim().toUpperCase(), 'captcha');

  const loginEmail = resolveLoginEmail(identifier || email);
  const user = await prisma.user.findUnique({ where: { email: loginEmail } });
  if (!user) {
    const error = new Error('Sai thông tin đăng nhập');
    error.status = 401;
    throw error;
  }

  const passwordOk = await bcrypt.compare(password, user.password_hash);
  if (!passwordOk) {
    const error = new Error('Sai thông tin đăng nhập');
    error.status = 401;
    throw error;
  }

  if (user.status !== 'active') {
    const error = new Error('Tài khoản đã bị khóa');
    error.status = 403;
    throw error;
  }

  const securitySettings = await getUserSecuritySettings(user.user_id);

  const sessionDurationHours = securitySettings.loginShield
    ? SESSION_DURATION_HOURS
    : Math.max(SESSION_DURATION_HOURS, EXTENDED_SESSION_DURATION_HOURS);

  if (!securitySettings.mfa) {
    const session = await issueSession(user, req, {
      sessionDurationHours,
      auditDetail: 'Đăng nhập hệ thống (không yêu cầu OTP)'
    });
    await maybeRecordDeviceAlert(user, req, securitySettings);
    return {
      ...session,
      user: toSafeUser(user),
      mfa_required: false
    };
  }

  const rawLoginIdentifier = String(identifier || email || '').trim();
  const isServiceNumberLogin = Boolean(rawLoginIdentifier) && !rawLoginIdentifier.includes('@');

  return issueOtpChallengeForUser(user, {
    loginIdentifier: rawLoginIdentifier,
    requireWorkEmail: isServiceNumberLogin
  });
}

async function resendOtp(challengeId, req) {
  const normalizedChallengeId = String(challengeId || '').trim();
  if (!normalizedChallengeId) {
    const error = new Error('Thiếu challenge_id để gửi lại mã OTP');
    error.status = 400;
    throw error;
  }

  const challenge = await prisma.authChallenge.findUnique({
    where: { challenge_id: normalizedChallengeId }
  });

  if (!challenge || challenge.type !== 'otp') {
    const error = new Error('Phiên xác thực OTP không hợp lệ');
    error.status = 400;
    throw error;
  }

  if (challenge.consumed_at) {
    const error = new Error('Phiên OTP đã được sử dụng, vui lòng đăng nhập lại');
    error.status = 400;
    throw error;
  }

  if (challenge.expires_at < new Date()) {
    const error = new Error('Phiên OTP đã hết hạn, vui lòng đăng nhập lại');
    error.status = 400;
    throw error;
  }

  const userId = challenge.payload?.user_id;
  if (!userId) {
    const error = new Error('Không tìm thấy người dùng cho phiên OTP');
    error.status = 400;
    throw error;
  }

  const user = await prisma.user.findUnique({ where: { user_id: userId } });
  if (!user || user.status !== 'active') {
    const error = new Error('Tài khoản không hoạt động');
    error.status = 401;
    throw error;
  }

  await prisma.authChallenge.update({
    where: { challenge_id: challenge.challenge_id },
    data: { consumed_at: new Date() }
  });

  const next = await issueOtpChallengeForUser(user, {
    loginIdentifier: challenge.payload?.login_identifier || '',
    soldierId: challenge.payload?.soldier_id || '',
    preferredRecipient: challenge.payload?.recipient_email || ''
  });

  await recordAudit({
    actorId: user.user_id,
    actorRole: user.role,
    action: 'user.otp.resend',
    detail: 'Gửi lại mã OTP đăng nhập',
    metadata: {
      ip: req?.ip || null,
      user_agent: req?.headers?.['user-agent'] || null,
      previous_challenge_id: challenge.challenge_id,
      challenge_id: next.challenge_id
    }
  });

  return next;
}

async function verifyOtp(challengeId, code, req) {
  const challenge = await validateChallenge(challengeId, code, 'otp');
  const userId = challenge.payload?.user_id;
  if (!userId) {
    const error = new Error('Không tìm thấy người dùng cho OTP');
    error.status = 400;
    throw error;
  }
  const user = await prisma.user.findUnique({ where: { user_id: userId } });
  if (!user) {
    const error = new Error('Tài khoản không tồn tại');
    error.status = 404;
    throw error;
  }
  const securitySettings = await getUserSecuritySettings(user.user_id);
  const sessionDurationHours = securitySettings.loginShield
    ? SESSION_DURATION_HOURS
    : Math.max(SESSION_DURATION_HOURS, EXTENDED_SESSION_DURATION_HOURS);
  const session = await issueSession(user, req, { sessionDurationHours });
  await maybeRecordDeviceAlert(user, req, securitySettings);
  return {
    ...session,
    user: toSafeUser(user)
  };
}

async function refreshSession(refreshToken, req) {
  if (!refreshToken) {
    const error = new Error('Thiếu refresh token');
    error.status = 400;
    throw error;
  }

  const tokenHash = fingerprintToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { token_hash: tokenHash } });

  if (!stored || stored.revoked_at) {
    const error = new Error('Refresh token không hợp lệ');
    error.status = 401;
    throw error;
  }

  if (stored.expires_at < new Date()) {
    await prisma.refreshToken.update({ where: { token_id: stored.token_id }, data: { revoked_at: new Date() } });
    const error = new Error('Refresh token đã hết hạn');
    error.status = 401;
    throw error;
  }

  const user = await prisma.user.findUnique({ where: { user_id: stored.user_id } });
  if (!user || user.status !== 'active') {
    const error = new Error('Tài khoản không hoạt động');
    error.status = 401;
    throw error;
  }

  if (stored.session_id) {
    const session = await prisma.sessionLog.findUnique({ where: { session_id: stored.session_id } });
    if (!session || session.status !== 'active') {
      const error = new Error('Phiên làm mới không còn hiệu lực');
      error.status = 401;
      throw error;
    }
  }

  await prisma.refreshToken.update({ where: { token_id: stored.token_id }, data: { revoked_at: new Date() } });

  const securitySettings = await getUserSecuritySettings(user.user_id);
  const sessionDurationHours = securitySettings.loginShield
    ? SESSION_DURATION_HOURS
    : Math.max(SESSION_DURATION_HOURS, EXTENDED_SESSION_DURATION_HOURS);
  const session = await issueSession(user, req, {
    sessionDurationHours,
    auditAction: 'user.refresh',
    auditDetail: 'Làm mới phiên đăng nhập'
  });

  return {
    ...session,
    user: toSafeUser(user)
  };
}

async function logoutUser(sessionId, actor) {
  await prisma.sessionLog.updateMany({ where: { session_id: sessionId }, data: { status: 'revoked' } });
  await prisma.refreshToken.updateMany({ where: { session_id: sessionId, revoked_at: null }, data: { revoked_at: new Date() } });
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'user.logout',
    detail: 'Đăng xuất hệ thống'
  });
}

async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { user_id: userId } });
  if (!user) {
    const error = new Error('Không tìm thấy người dùng');
    error.status = 404;
    throw error;
  }
  return toSafeUser(user);
}

async function updateProfile(userId, payload = {}) {
  const user = await prisma.user.findUnique({ where: { user_id: userId } });
  if (!user) {
    const error = new Error('Không tìm thấy người dùng');
    error.status = 404;
    throw error;
  }

  const nextEmail = payload.email ? String(payload.email).trim().toLowerCase() : user.email;
  if (!nextEmail) {
    const error = new Error('Email không hợp lệ');
    error.status = 400;
    throw error;
  }

  if (nextEmail !== user.email) {
    const existing = await prisma.user.findUnique({ where: { email: nextEmail } });
    if (existing && existing.user_id !== userId) {
      const error = new Error('Email đã tồn tại trong hệ thống');
      error.status = 400;
      throw error;
    }
  }

  const data = {
    full_name: payload.full_name ? String(payload.full_name).trim() : user.full_name,
    email: nextEmail,
    unit: Object.prototype.hasOwnProperty.call(payload, 'unit') ? (payload.unit ? String(payload.unit).trim() : null) : user.unit
  };

  const updated = await prisma.user.update({ where: { user_id: userId }, data });

  await recordAudit({
    actorId: updated.user_id,
    actorRole: updated.role,
    action: 'user.profile.update',
    target: updated.user_id,
    detail: 'Cập nhật hồ sơ cá nhân'
  });

  return toSafeUser(updated);
}

async function changePassword(userId, { currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    const error = new Error('Thiếu thông tin mật khẩu');
    error.status = 400;
    throw error;
  }

  if (String(newPassword).length < 6) {
    const error = new Error('Mật khẩu mới phải có ít nhất 6 ký tự');
    error.status = 400;
    throw error;
  }

  const user = await prisma.user.findUnique({ where: { user_id: userId } });
  if (!user) {
    const error = new Error('Không tìm thấy người dùng');
    error.status = 404;
    throw error;
  }

  const matched = await bcrypt.compare(String(currentPassword), user.password_hash);
  if (!matched) {
    const error = new Error('Mật khẩu hiện tại không đúng');
    error.status = 401;
    throw error;
  }

  const nextHash = await bcrypt.hash(String(newPassword), 10);
  await prisma.user.update({ where: { user_id: userId }, data: { password_hash: nextHash } });

  await recordAudit({
    actorId: user.user_id,
    actorRole: user.role,
    action: 'user.password.change',
    detail: 'Đổi mật khẩu tài khoản'
  });

  return { success: true };
}

async function listMyActivities(userId, limit = 80) {
  const take = Math.min(Math.max(Number(limit) || 80, 1), 300);
  const [audits, sessions] = await Promise.all([
    prisma.auditLog.findMany({
      where: { actor_id: userId },
      orderBy: { created_at: 'desc' },
      take
    }),
    prisma.sessionLog.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
      take: Math.min(take, 120)
    })
  ]);

  const sessionEvents = sessions.map((s) => ({
    id: `session-${s.session_id}`,
    action: s.status === 'revoked' ? 'logout' : 'login',
    details: s.status === 'revoked' ? 'Kết thúc phiên đăng nhập' : 'Bắt đầu phiên đăng nhập',
    description: s.user_agent || 'Thiết bị không xác định',
    resource: 'session',
    ip_address: s.ip_address,
    created_at: s.created_at,
    metadata: {
      issued_at: s.issued_at,
      expires_at: s.expires_at,
      status: s.status
    }
  }));

  const auditEvents = audits.map((a) => ({
    id: a.event_id,
    action: a.action || 'activity',
    details: a.detail || '',
    description: a.detail || a.action || 'Hoạt động hệ thống',
    resource: a.target || null,
    ip_address: a.metadata?.ip || null,
    created_at: a.created_at,
    metadata: a.metadata || null
  }));

  const merged = [...auditEvents, ...sessionEvents]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, take);

  return merged;
}

async function getMySecuritySettings(userId) {
  return getUserSecuritySettings(userId);
}

async function updateMySecuritySettings(userId, payload = {}) {
  const next = {};
  if (Object.prototype.hasOwnProperty.call(payload, 'mfa')) {
    next.mfa = payload.mfa !== false;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'deviceAlerts')) {
    next.deviceAlerts = payload.deviceAlerts !== false;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'loginShield')) {
    next.loginShield = payload.loginShield !== false;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'trusted_devices')) {
    next.trusted_devices = normalizeTrustedDevices(payload.trusted_devices);
  }

  const saved = await saveUserSecuritySettings(userId, next);

  await recordAudit({
    actorId: userId,
    actorRole: 'user',
    action: 'user.security.settings.update',
    detail: 'Cập nhật cài đặt bảo mật cá nhân'
  });

  return saved;
}

module.exports = {
  registerUser,
  loginUser,
  requestCaptcha,
  resendOtp,
  verifyOtp,
  refreshSession,
  logoutUser,
  getProfile,
  updateProfile,
  changePassword,
  listMyActivities,
  getMySecuritySettings,
  updateMySecuritySettings
};
