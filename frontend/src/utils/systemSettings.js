export const SETTINGS_STORAGE_KEY = 'forceops.settings.v1';
export const SYSTEM_SETTINGS_EVENT = 'forceops:settings-changed';

export const defaultSystemSettings = {
  general: {
    siteName: 'Hệ thống Quản lý Quân đội',
    siteDescription: 'Quản lý quân nhân và trang bị với AI',
    timezone: 'Asia/Ho_Chi_Minh',
    language: 'vi',
    dateFormat: 'DD/MM/YYYY',
  },
  notifications: {
    emailNotifications: true,
    maintenanceAlerts: true,
    trainingReminders: true,
    aiRecommendations: true,
    systemUpdates: false,
    dailyReport: true,
  },
  security: {
    twoFactorAuth: false,
    sessionTimeout: 30,
    passwordExpiry: 90,
    loginAttempts: 5,
    ipWhitelist: true,
    auditLog: true,
  },
  ai: {
    autoAnalysis: true,
    analysisFrequency: 'daily',
    fitnessThreshold: 70,
    maintenanceThreshold: 60,
    smartRecommendations: true,
    predictiveAlerts: true,
  },
};

const mergeSettings = (raw = {}) => ({
  general: { ...defaultSystemSettings.general, ...(raw.general || {}) },
  notifications: { ...defaultSystemSettings.notifications, ...(raw.notifications || {}) },
  security: { ...defaultSystemSettings.security, ...(raw.security || {}) },
  ai: { ...defaultSystemSettings.ai, ...(raw.ai || {}) },
});

export const readSystemSettings = () => {
  if (typeof window === 'undefined') return defaultSystemSettings;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? mergeSettings(JSON.parse(raw)) : defaultSystemSettings;
  } catch {
    return defaultSystemSettings;
  }
};

export const applySystemSettings = (incomingSettings, options = {}) => {
  const { broadcast = true } = options;
  const settings = mergeSettings(incomingSettings);

  if (typeof document !== 'undefined') {
    document.documentElement.lang = settings.general.language || 'vi';
    document.documentElement.dataset.timezone = settings.general.timezone || defaultSystemSettings.general.timezone;
    document.documentElement.dataset.dateFormat = settings.general.dateFormat || defaultSystemSettings.general.dateFormat;
    document.title = settings.general.siteName || defaultSystemSettings.general.siteName;
  }

  if (broadcast && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYSTEM_SETTINGS_EVENT, { detail: settings }));
  }

  return settings;
};

export const getLocaleFromLanguage = (language = 'vi') => (
  String(language || '').toLowerCase() === 'en' ? 'en-US' : 'vi-VN'
);

const normalizeToDate = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toIntlDateFormat = (format = 'DD/MM/YYYY') => {
  if (format === 'MM/DD/YYYY') {
    return { month: '2-digit', day: '2-digit', year: 'numeric' };
  }
  if (format === 'YYYY-MM-DD') {
    return { year: 'numeric', month: '2-digit', day: '2-digit' };
  }
  return { day: '2-digit', month: '2-digit', year: 'numeric' };
};

export const formatDateBySystemSettings = (value, incomingSettings = null) => {
  const date = normalizeToDate(value);
  if (!date) return '--';

  const settings = incomingSettings || readSystemSettings();
  const language = settings?.general?.language || defaultSystemSettings.general.language;
  const timezone = settings?.general?.timezone || defaultSystemSettings.general.timezone;
  const dateFormat = settings?.general?.dateFormat || defaultSystemSettings.general.dateFormat;

  return new Intl.DateTimeFormat(getLocaleFromLanguage(language), {
    ...toIntlDateFormat(dateFormat),
    timeZone: timezone
  }).format(date);
};

export const formatDateTimeBySystemSettings = (value, incomingSettings = null) => {
  const date = normalizeToDate(value);
  if (!date) return '--';

  const settings = incomingSettings || readSystemSettings();
  const language = settings?.general?.language || defaultSystemSettings.general.language;
  const timezone = settings?.general?.timezone || defaultSystemSettings.general.timezone;

  return new Intl.DateTimeFormat(getLocaleFromLanguage(language), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: timezone
  }).format(date);
};