const prisma = require('../config/db');

const SYSTEM_SETTINGS_CONFIG_KEY = 'forceops.settings.global.v1';

const DEFAULT_SYSTEM_SETTINGS = {
  general: {
    siteName: 'He thong Quan ly Quan doi',
    siteDescription: 'Quan ly quan nhan va trang bi voi AI',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    dateFormat: 'DD/MM/YYYY'
  },
  notifications: {
    emailNotifications: true,
    maintenanceAlerts: true,
    trainingReminders: true,
    aiRecommendations: true,
    systemUpdates: false,
    dailyReport: true
  },
  security: {
    twoFactorAuth: false,
    sessionTimeout: 30,
    passwordExpiry: 90,
    loginAttempts: 5,
    ipWhitelist: true,
    auditLog: true
  },
  ai: {
    autoAnalysis: true,
    analysisFrequency: 'daily',
    fitnessThreshold: 70,
    maintenanceThreshold: 60,
    smartRecommendations: true,
    predictiveAlerts: true
  }
};

const normalizeText = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

function mergeSystemSettings(rawValue = {}) {
  const source = rawValue && typeof rawValue === 'object' ? rawValue : {};
  const materialized = source.settings && typeof source.settings === 'object' ? source.settings : source;
  return {
    general: { ...DEFAULT_SYSTEM_SETTINGS.general, ...(materialized.general || {}) },
    notifications: { ...DEFAULT_SYSTEM_SETTINGS.notifications, ...(materialized.notifications || {}) },
    security: { ...DEFAULT_SYSTEM_SETTINGS.security, ...(materialized.security || {}) },
    ai: { ...DEFAULT_SYSTEM_SETTINGS.ai, ...(materialized.ai || {}) }
  };
}

async function getSystemSettings() {
  const row = await prisma.systemConfig.findUnique({ where: { key: SYSTEM_SETTINGS_CONFIG_KEY } });
  return mergeSystemSettings(row?.value || {});
}

function resolveNotificationSettingKey(payload = {}) {
  const explicitKey = String(payload.settingKey || payload.setting_key || '').trim();
  if (explicitKey) return explicitKey;

  const haystack = normalizeText(`${payload.type || ''} ${payload.title || ''} ${payload.message || ''}`);

  if (haystack.includes('bao duong') || haystack.includes('maintenance')) return 'maintenanceAlerts';
  if (haystack.includes('huan luyen') || haystack.includes('training')) return 'trainingReminders';
  if (haystack.includes('bao cao hang ngay') || haystack.includes('daily report')) return 'dailyReport';
  if (haystack.includes('cap nhat he thong') || haystack.includes('system update') || haystack.includes('phien ban')) return 'systemUpdates';
  if (haystack.includes('ai') || haystack.includes('du doan') || haystack.includes('goi y') || haystack.includes('khuyen nghi') || haystack.includes('forecast') || haystack.includes('intelligence')) {
    return 'aiRecommendations';
  }

  return null;
}

function assertNotificationAllowed(payload = {}, settings = DEFAULT_SYSTEM_SETTINGS) {
  const notifications = settings.notifications || DEFAULT_SYSTEM_SETTINGS.notifications;
  const channel = String(payload.channel || 'in-app').trim().toLowerCase();

  if (channel === 'email' && notifications.emailNotifications === false) {
    const error = new Error('Thong bao email dang tat trong Cai dat he thong.');
    error.status = 409;
    error.code = 'NOTIFICATION_CHANNEL_DISABLED';
    throw error;
  }

  const settingKey = resolveNotificationSettingKey(payload);
  if (settingKey && notifications[settingKey] === false) {
    const error = new Error(`Loai thong bao nay dang tat trong Cai dat he thong (${settingKey}).`);
    error.status = 409;
    error.code = 'NOTIFICATION_TYPE_DISABLED';
    error.meta = { settingKey };
    throw error;
  }
}

module.exports = {
  SYSTEM_SETTINGS_CONFIG_KEY,
  DEFAULT_SYSTEM_SETTINGS,
  mergeSystemSettings,
  getSystemSettings,
  resolveNotificationSettingKey,
  assertNotificationAllowed
};
