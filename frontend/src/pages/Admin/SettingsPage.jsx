import { useEffect, useRef, useState } from 'react';
import './SettingsPage.css';
import { api } from '../../services/api.js';
import {
  applySystemSettings,
  defaultSystemSettings,
  SETTINGS_STORAGE_KEY,
  getLocaleFromLanguage,
  formatDateBySystemSettings,
  formatDateTimeBySystemSettings,
} from '../../utils/systemSettings.js';

// SVG Icons
const Icons = {
  settings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  shield: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  cpu: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>,
  database: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>,
  globe: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  mail: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  calendar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  zap: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  lock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  key: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>,
  activity: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  target: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
  save: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
  download: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  upload: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  archive: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  chevronRight: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>,
  server: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>,
  hardDrive: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/></svg>,
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  info: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
};

const buildNavSections = (isEnglish) => [
  { id: 'general', name: isEnglish ? 'General' : 'Cài đặt chung', icon: Icons.settings, color: '#1F7A4C', desc: isEnglish ? 'System information' : 'Thông tin hệ thống' },
  { id: 'notifications', name: isEnglish ? 'Notifications' : 'Thông báo', icon: Icons.bell, color: '#6FAF8F', desc: isEnglish ? 'Email & alerts' : 'Email & cảnh báo' },
  { id: 'security', name: isEnglish ? 'Security' : 'Bảo mật', icon: Icons.shield, color: '#D4A017', desc: isEnglish ? 'Auth & access' : 'Xác thực & quyền' },
  { id: 'ai', name: isEnglish ? 'AI Configuration' : 'Cấu hình AI', icon: Icons.cpu, color: '#4E7A61', desc: isEnglish ? 'Automated analysis' : 'Phân tích tự động' },
  { id: 'backup', name: isEnglish ? 'Backups' : 'Sao lưu', icon: Icons.database, color: '#1F4F38', desc: isEnglish ? 'Backup & restore' : 'Backup & restore' },
];

const BACKUPS_STORAGE_KEY = 'forceops.settings.backups.v1';
const SYSTEM_SETTINGS_CONFIG_KEY = 'forceops.settings.global.v1';
const SYSTEM_SETTINGS_CONFIG_DESC = 'Cau hinh tong hop cua module Cai dat he thong';

const defaultSettings = defaultSystemSettings;

const readJsonStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const parseStoredSystemSettings = (configs) => {
  if (!Array.isArray(configs)) return null;
  const config = configs.find((item) => item?.key === SYSTEM_SETTINGS_CONFIG_KEY);
  if (!config || typeof config.value !== 'object' || config.value === null) return null;

  // Backward-compatible with old backup-style payload { settings: { ... } }
  if (config.value.settings && typeof config.value.settings === 'object') {
    return config.value.settings;
  }

  return config.value;
};

const formatUptimeFromSessions = (sessions, isEnglish = false) => {
  if (!Array.isArray(sessions) || sessions.length === 0) return '--';

  const timestamps = sessions
    .map((session) => session?.issued_at || session?.created_at)
    .map((value) => (value ? new Date(value).getTime() : NaN))
    .filter((value) => Number.isFinite(value));

  if (timestamps.length === 0) return '--';

  const oldest = Math.min(...timestamps);
  const diffMs = Date.now() - oldest;
  if (!Number.isFinite(diffMs) || diffMs <= 0) return isEnglish ? '< 1 hour' : '< 1 giờ';

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 24) return isEnglish ? `${hours} hours` : `${hours} giờ`;
  const days = Math.floor(hours / 24);
  return isEnglish ? `${days} days` : `${days} ngày`;
};

const toRgb = (hexColor) => {
  const hex = hexColor.replace('#', '');
  const fullHex = hex.length === 3 ? hex.split('').map((c) => `${c}${c}`).join('') : hex;
  const intVal = Number.parseInt(fullHex, 16);
  if (Number.isNaN(intVal)) return '31, 122, 76';
  const r = (intVal >> 16) & 255;
  const g = (intVal >> 8) & 255;
  const b = intVal & 255;
  return `${r}, ${g}, ${b}`;
};

const makeBackupName = () => {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `backup_${datePart}_${hh}-${mm}.json`;
};

const estimateSize = (obj) => {
  const bytes = new Blob([JSON.stringify(obj)]).size;
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const makeBackup = (settings, name = makeBackupName(), locale = 'vi-VN') => {
  const createdAt = new Date().toISOString();
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    date: new Date(createdAt).toLocaleString(locale),
    size: estimateSize(settings),
    createdAt,
    settings,
  };
};

const downloadJson = (filename, payload) => {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const SettingsPage = () => {
  const fileInputRef = useRef(null);
  const [activeSection, setActiveSection] = useState('general');
  const [toast, setToast] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [settings, setSettings] = useState(() => readJsonStorage(SETTINGS_STORAGE_KEY, defaultSettings));
  const [backups, setBackups] = useState(() => readJsonStorage(BACKUPS_STORAGE_KEY, []));
  const [systemInfo, setSystemInfo] = useState({
    version: import.meta.env.VITE_APP_VERSION || 'v2.5.1',
    uptime: '--',
    activeUsers: null,
  });

  const isEnglish = String(settings?.general?.language || 'vi').toLowerCase() === 'en';
  const locale = getLocaleFromLanguage(settings?.general?.language);
  const navSections = buildNavSections(isEnglish);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    localStorage.setItem(BACKUPS_STORAGE_KEY, JSON.stringify(backups));
  }, [backups]);

  useEffect(() => {
    let cancelled = false;

    const bootstrapSettings = async () => {
      const localSettings = readJsonStorage(SETTINGS_STORAGE_KEY, defaultSettings);
      const currentIsEnglish = String(localSettings?.general?.language || 'vi').toLowerCase() === 'en';
      setSettings(localSettings);
      applySystemSettings(localSettings, { broadcast: false });

      const [configsResult, usersResult, sessionsResult] = await Promise.allSettled([
        api.support.configs(),
        api.system.users(),
        api.system.sessions(),
      ]);

      if (cancelled) return;

      if (configsResult.status === 'fulfilled') {
        const serverSettings = parseStoredSystemSettings(configsResult.value);
        if (serverSettings) {
          const serverIsEnglish = String(serverSettings?.general?.language || 'vi').toLowerCase() === 'en';
          setSettings(serverSettings);
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(serverSettings));
          applySystemSettings(serverSettings);

          setSystemInfo((prev) => ({
            ...prev,
            uptime: formatUptimeFromSessions(sessionsResult.status === 'fulfilled' ? sessionsResult.value : [], serverIsEnglish),
          }));
        }
      }

      const users = usersResult.status === 'fulfilled' && Array.isArray(usersResult.value)
        ? usersResult.value
        : [];
      const sessions = sessionsResult.status === 'fulfilled' && Array.isArray(sessionsResult.value)
        ? sessionsResult.value
        : [];

      const activeUsers = users.length > 0
        ? users.filter((user) => String(user?.status || '').toLowerCase() === 'active').length || users.length
        : null;

      setSystemInfo((prev) => ({
        ...prev,
        uptime: formatUptimeFromSessions(sessions, currentIsEnglish),
        activeUsers,
      }));
    };

    bootstrapSettings().catch(() => {
      // Keep local settings when APIs are unavailable
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const persistSystemSettings = async (nextSettings) => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    applySystemSettings(nextSettings);

    await api.support.updateConfig(SYSTEM_SETTINGS_CONFIG_KEY, {
      value: nextSettings,
      description: SYSTEM_SETTINGS_CONFIG_DESC,
    });
  };

  const handleToggle = (section, key) => {
    setSettings(prev => ({
      ...prev,
      [section]: { ...prev[section], [key]: !prev[section][key] },
    }));
  };

  const handleChange = (section, key, value) => {
    setSettings(prev => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await persistSystemSettings(settings);
      await new Promise(resolve => setTimeout(resolve, 250));
      showToast('Đã lưu và đồng bộ cài đặt thành công!');
    } catch {
      showToast('Đã lưu cục bộ nhưng chưa đồng bộ lên máy chủ.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    const stored = readJsonStorage(SETTINGS_STORAGE_KEY, defaultSettings);
    setSettings(stored);
    applySystemSettings(stored);
    showToast('Đã hoàn tác về cấu hình đã lưu.', 'success');
  };

  const handleCreateBackup = () => {
    const backup = makeBackup(settings, makeBackupName(), locale);
    setBackups((prev) => [backup, ...prev]);
    downloadJson(backup.name, { createdAt: backup.createdAt, settings });
    showToast('Đã tạo và tải xuống bản sao lưu.');
  };

  const handleDownloadBackup = (backup) => {
    downloadJson(backup.name, { createdAt: backup.createdAt, settings: backup.settings });
  };

  const handleRestoreBackup = (backup) => {
    const restored = backup.settings || defaultSettings;
    setSettings(restored);
    persistSystemSettings(restored)
      .then(() => showToast(`Đã khôi phục bản sao lưu: ${backup.name}`))
      .catch(() => showToast('Đã khôi phục cục bộ nhưng chưa đồng bộ lên máy chủ.', 'error'));
  };

  const handleDeleteBackup = (backupId) => {
    setBackups((prev) => prev.filter((item) => item.id !== backupId));
    showToast('Đã xóa bản sao lưu.');
  };

  const handleImportBackup = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      if (!parsed?.settings) {
        showToast('File backup không hợp lệ.', 'error');
        return;
      }
      const importedBackup = makeBackup(parsed.settings, file.name || makeBackupName());
      setSettings(parsed.settings);
      await persistSystemSettings(parsed.settings);
      setBackups((prev) => [importedBackup, ...prev]);
      showToast('Đã nhập và áp dụng backup thành công.');
    } catch {
      showToast('Không thể đọc file backup.', 'error');
    } finally {
      event.target.value = '';
    }
  };

  const handleExportSettings = () => {
    downloadJson(`settings_${new Date().toISOString().slice(0, 10)}.json`, { settings });
    showToast('Đã xuất cấu hình hiện tại.');
  };

  const getActiveConfig = () => navSections.find(s => s.id === activeSection);
  const colorVars = (color) => ({ '--section-color': color, '--section-color-rgb': toRgb(color) });

  return (
    <div className="settings-page">
      {toast && <div className={`settings-toast ${toast.type}`}>{toast.message}</div>}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        style={{ display: 'none' }}
        onChange={handleImportBackup}
      />

      {/* Header */}
      <header className="settings-header">
        <div className="settings-header-content">
          <div className="settings-icon-box">{Icons.settings}</div>
          <div className="settings-header-text">
            <h1>{isEnglish ? 'System Settings' : 'Cài Đặt Hệ Thống'}</h1>
            <p>{isEnglish ? 'Manage configuration and customize military management platform' : 'Quản lý cấu hình và tùy chỉnh hệ thống quản lý quân đội'}</p>
          </div>
        </div>
        <div className="settings-header-actions">
          <button className="settings-btn outline" onClick={handleReset}>
            {Icons.refresh}
            <span>{isEnglish ? 'Reset' : 'Hoàn tác'}</span>
          </button>
          <button className="settings-btn outline" onClick={handleExportSettings}>
            {Icons.download}
            <span>{isEnglish ? 'Export config' : 'Xuất cấu hình'}</span>
          </button>
          <button className="settings-btn primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <span className="settings-spinner"></span> : Icons.save}
            <span>{isSaving ? (isEnglish ? 'Saving...' : 'Đang lưu...') : (isEnglish ? 'Save settings' : 'Lưu cài đặt')}</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="settings-layout">
        {/* Sidebar */}
        <aside className="settings-sidebar">
          <div className="settings-nav">
            {navSections.map(section => (
              <button
                key={section.id}
                className={`settings-nav-item ${activeSection === section.id ? 'active' : ''}`}
                style={colorVars(section.color)}
                onClick={() => setActiveSection(section.id)}
              >
                <div className="settings-nav-icon">{section.icon}</div>
                <div className="settings-nav-info">
                  <span className="settings-nav-name">{section.name}</span>
                  <span className="settings-nav-desc">{section.desc}</span>
                </div>
                <div className="settings-nav-arrow">{Icons.chevronRight}</div>
              </button>
            ))}
          </div>

          {/* System Info */}
          <div className="settings-system-info">
            <div className="settings-info-row">
              {Icons.server}
              <div>
                <span>{isEnglish ? 'Version' : 'Phiên bản'}</span>
                <strong>{systemInfo.version}</strong>
              </div>
            </div>
            <div className="settings-info-row">
              {Icons.clock}
              <div>
                <span>Uptime</span>
                <strong>{systemInfo.uptime}</strong>
              </div>
            </div>
            <div className="settings-info-row">
              {Icons.users}
              <div>
                <span>{isEnglish ? 'Users' : 'Người dùng'}</span>
                <strong>{systemInfo.activeUsers == null ? '--' : (isEnglish ? `${systemInfo.activeUsers} active` : `${systemInfo.activeUsers} đang hoạt động`)}</strong>
              </div>
            </div>
            <div className="settings-info-row">
              {Icons.calendar}
              <div>
                <span>{isEnglish ? 'Date format' : 'Định dạng ngày'}</span>
                <strong>{formatDateBySystemSettings(new Date(), settings)}</strong>
              </div>
            </div>
            <div className="settings-info-row">
              {Icons.globe}
              <div>
                <span>{isEnglish ? 'Time zone preview' : 'Xem trước múi giờ'}</span>
                <strong>{formatDateTimeBySystemSettings(new Date(), settings)}</strong>
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="settings-content">
          {/* Section Header */}
          <div className="settings-section-header" style={{ '--color': getActiveConfig()?.color, '--color-rgb': toRgb(getActiveConfig()?.color || '#1F7A4C') }}>
            <div className="settings-section-icon">{getActiveConfig()?.icon}</div>
            <div>
              <h2>{getActiveConfig()?.name}</h2>
              <p>
                {activeSection === 'general' && (isEnglish ? 'Configure core platform information' : 'Cấu hình thông tin cơ bản của hệ thống quản lý quân đội')}
                {activeSection === 'notifications' && (isEnglish ? 'Manage alerts, notifications and automated emails' : 'Quản lý thông báo, cảnh báo và email tự động')}
                {activeSection === 'security' && (isEnglish ? 'Configure security, authentication and access rules' : 'Cấu hình bảo mật, xác thực và quyền truy cập')}
                {activeSection === 'ai' && (isEnglish ? 'Adjust AI parameters for analysis and forecasting' : 'Điều chỉnh tham số AI phân tích thể lực và trang bị')}
                {activeSection === 'backup' && (isEnglish ? 'Manage backup and restore operations' : 'Quản lý sao lưu và phục hồi dữ liệu hệ thống')}
              </p>
            </div>
          </div>

          {/* General Settings */}
          {activeSection === 'general' && (
            <div className="settings-section">
              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.globe}
                  <h3>Thông tin hệ thống</h3>
                </div>
                <div className="settings-card-body">
                  <div className="settings-field">
                    <label>Tên hệ thống</label>
                    <p>Tên hiển thị chính của hệ thống</p>
                    <input
                      type="text"
                      value={settings.general.siteName}
                      onChange={(e) => handleChange('general', 'siteName', e.target.value)}
                    />
                  </div>
                  <div className="settings-field">
                    <label>Mô tả hệ thống</label>
                    <p>Mô tả ngắn về chức năng của hệ thống</p>
                    <input
                      type="text"
                      value={settings.general.siteDescription}
                      onChange={(e) => handleChange('general', 'siteDescription', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.clock}
                  <h3>Khu vực & Ngôn ngữ</h3>
                </div>
                <div className="settings-card-body">
                  <div className="settings-row">
                    <div className="settings-field">
                      <label>Múi giờ</label>
                      <select
                        value={settings.general.timezone}
                        onChange={(e) => handleChange('general', 'timezone', e.target.value)}
                      >
                        <option value="Asia/Ho_Chi_Minh">Việt Nam (GMT+7)</option>
                        <option value="Asia/Bangkok">Bangkok (GMT+7)</option>
                        <option value="Asia/Singapore">Singapore (GMT+8)</option>
                      </select>
                    </div>
                    <div className="settings-field">
                      <label>Ngôn ngữ</label>
                      <select
                        value={settings.general.language}
                        onChange={(e) => handleChange('general', 'language', e.target.value)}
                      >
                        <option value="vi">🇻🇳 Tiếng Việt</option>
                        <option value="en">🇺🇸 English</option>
                      </select>
                    </div>
                    <div className="settings-field">
                      <label>Định dạng ngày</label>
                      <select
                        value={settings.general.dateFormat}
                        onChange={(e) => handleChange('general', 'dateFormat', e.target.value)}
                      >
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Settings */}
          {activeSection === 'notifications' && (
            <div className="settings-section">
              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.mail}
                  <h3>Thông báo Email</h3>
                  <button className="settings-icon-btn" type="button" onClick={() => showToast('Đã gửi thử thông báo email thành công!')} title="Kiểm tra thông báo">{Icons.check}</button>
                </div>
                <div className="settings-card-body">
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Bật thông báo email</span>
                      <span className="settings-toggle-desc">Gửi thông báo quan trọng qua email</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.notifications.emailNotifications}
                        onChange={() => handleToggle('notifications', 'emailNotifications')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Báo cáo hàng ngày</span>
                      <span className="settings-toggle-desc">Gửi email tổng hợp mỗi sáng lúc 8:00</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.notifications.dailyReport}
                        onChange={() => handleToggle('notifications', 'dailyReport')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.bell}
                  <h3>Cảnh báo hệ thống</h3>
                </div>
                <div className="settings-card-body">
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Cảnh báo bảo dưỡng</span>
                      <span className="settings-toggle-desc">Thông báo khi trang bị cần bảo dưỡng</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.notifications.maintenanceAlerts}
                        onChange={() => handleToggle('notifications', 'maintenanceAlerts')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Nhắc nhở huấn luyện</span>
                      <span className="settings-toggle-desc">Thông báo lịch huấn luyện sắp tới</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.notifications.trainingReminders}
                        onChange={() => handleToggle('notifications', 'trainingReminders')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Gợi ý từ AI</span>
                      <span className="settings-toggle-desc">Thông báo khi AI có gợi ý mới</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.notifications.aiRecommendations}
                        onChange={() => handleToggle('notifications', 'aiRecommendations')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Cập nhật hệ thống</span>
                      <span className="settings-toggle-desc">Thông báo khi có phiên bản mới</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.notifications.systemUpdates}
                        onChange={() => handleToggle('notifications', 'systemUpdates')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeSection === 'security' && (
            <div className="settings-section">
              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.lock}
                  <h3>Xác thực đăng nhập</h3>
                </div>
                <div className="settings-card-body">
                  <div className="settings-toggle-item highlight">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">
                        Xác thực 2 lớp (2FA)
                        <span className="settings-badge">Khuyến nghị</span>
                      </span>
                      <span className="settings-toggle-desc">Yêu cầu mã OTP khi đăng nhập</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.security.twoFactorAuth}
                        onChange={() => handleToggle('security', 'twoFactorAuth')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-row">
                    <div className="settings-field compact">
                      <label>Thời gian phiên</label>
                      <div className="settings-input-group">
                        <input
                          type="number"
                          value={settings.security.sessionTimeout}
                          onChange={(e) => handleChange('security', 'sessionTimeout', parseInt(e.target.value))}
                          min="5"
                          max="120"
                        />
                        <span>phút</span>
                      </div>
                    </div>
                    <div className="settings-field compact">
                      <label>Đăng nhập sai tối đa</label>
                      <div className="settings-input-group">
                        <input
                          type="number"
                          value={settings.security.loginAttempts}
                          onChange={(e) => handleChange('security', 'loginAttempts', parseInt(e.target.value))}
                          min="3"
                          max="10"
                        />
                        <span>lần</span>
                      </div>
                    </div>
                    <div className="settings-field compact">
                      <label>Thời hạn mật khẩu</label>
                      <div className="settings-input-group">
                        <input
                          type="number"
                          value={settings.security.passwordExpiry}
                          onChange={(e) => handleChange('security', 'passwordExpiry', parseInt(e.target.value))}
                          min="30"
                          max="365"
                        />
                        <span>ngày</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.eye}
                  <h3>Giám sát & Kiểm toán</h3>
                </div>
                <div className="settings-card-body">
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Whitelist IP</span>
                      <span className="settings-toggle-desc">Chỉ cho phép đăng nhập từ IP được phép</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.security.ipWhitelist}
                        onChange={() => handleToggle('security', 'ipWhitelist')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Ghi log kiểm toán</span>
                      <span className="settings-toggle-desc">Ghi lại mọi thao tác trong hệ thống</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.security.auditLog}
                        onChange={() => handleToggle('security', 'auditLog')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Settings */}
          {activeSection === 'ai' && (
            <div className="settings-section">
              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.zap}
                  <h3>Phân tích tự động</h3>
                </div>
                <div className="settings-card-body">
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Bật phân tích tự động</span>
                      <span className="settings-toggle-desc">AI tự động chạy phân tích theo lịch</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.ai.autoAnalysis}
                        onChange={() => handleToggle('ai', 'autoAnalysis')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-field">
                    <label>Tần suất phân tích</label>
                    <select
                      value={settings.ai.analysisFrequency}
                      onChange={(e) => handleChange('ai', 'analysisFrequency', e.target.value)}
                    >
                      <option value="hourly">Mỗi giờ</option>
                      <option value="daily">Hàng ngày</option>
                      <option value="weekly">Hàng tuần</option>
                    </select>
                  </div>
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Gợi ý thông minh</span>
                      <span className="settings-toggle-desc">AI đưa ra gợi ý cải thiện</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.ai.smartRecommendations}
                        onChange={() => handleToggle('ai', 'smartRecommendations')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                  <div className="settings-toggle-item">
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-label">Cảnh báo dự đoán</span>
                      <span className="settings-toggle-desc">AI dự đoán và cảnh báo sớm</span>
                    </div>
                    <label className="settings-switch">
                      <input
                        type="checkbox"
                        checked={settings.ai.predictiveAlerts}
                        onChange={() => handleToggle('ai', 'predictiveAlerts')}
                      />
                      <span className="settings-switch-slider"></span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.target}
                  <h3>Ngưỡng cảnh báo</h3>
                </div>
                <div className="settings-card-body">
                  <div className="settings-slider-item">
                    <div className="settings-slider-header">
                      <span>Ngưỡng thể lực quân nhân</span>
                      <span className="settings-slider-value">{settings.ai.fitnessThreshold}%</span>
                    </div>
                    <p>Cảnh báo khi điểm thể lực dưới ngưỡng này</p>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={settings.ai.fitnessThreshold}
                      onChange={(e) => handleChange('ai', 'fitnessThreshold', parseInt(e.target.value))}
                      className="settings-slider"
                    />
                    <div className="settings-slider-labels">
                      <span>0%</span>
                      <span>50%</span>
                      <span>100%</span>
                    </div>
                  </div>
                  <div className="settings-slider-item">
                    <div className="settings-slider-header">
                      <span>Ngưỡng tình trạng trang bị</span>
                      <span className="settings-slider-value">{settings.ai.maintenanceThreshold}%</span>
                    </div>
                    <p>Cảnh báo khi tình trạng trang bị dưới ngưỡng này</p>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={settings.ai.maintenanceThreshold}
                      onChange={(e) => handleChange('ai', 'maintenanceThreshold', parseInt(e.target.value))}
                      className="settings-slider"
                    />
                    <div className="settings-slider-labels">
                      <span>0%</span>
                      <span>50%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Backup Settings */}
          {activeSection === 'backup' && (
            <div className="settings-section">
              <div className="settings-backup-actions">
                <div className="settings-backup-card blue">
                  <div className="settings-backup-icon">{Icons.download}</div>
                  <h4>Sao lưu thủ công</h4>
                  <p>Tạo bản sao lưu ngay lập tức</p>
                  <button className="settings-btn primary" onClick={handleCreateBackup}>
                    {Icons.download}
                    <span>Sao lưu ngay</span>
                  </button>
                </div>
                <div className="settings-backup-card purple">
                  <div className="settings-backup-icon">{Icons.upload}</div>
                  <h4>Phục hồi dữ liệu</h4>
                  <p>Khôi phục từ file backup</p>
                  <button className="settings-btn outline" onClick={() => fileInputRef.current?.click()}>
                    {Icons.upload}
                    <span>Chọn file</span>
                  </button>
                </div>
                <div className="settings-backup-card green">
                  <div className="settings-backup-icon">{Icons.calendar}</div>
                  <h4>Tự động sao lưu</h4>
                  <p>Mỗi ngày lúc 00:00</p>
                  <div className="settings-backup-status">
                    {Icons.check}
                    <span>Đang hoạt động</span>
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <div className="settings-card-header">
                  {Icons.archive}
                  <h3>Lịch sử sao lưu</h3>
                  <span className="settings-card-badge">{backups.length} bản</span>
                </div>
                <div className="settings-card-body">
                  <div className="settings-backup-list">
                    {backups.map(backup => (
                      <div key={backup.id} className="settings-backup-item">
                        <div className="settings-backup-file">
                          <div className="settings-backup-file-icon">{Icons.hardDrive}</div>
                          <div className="settings-backup-file-info">
                            <span className="settings-backup-name">{backup.name}</span>
                            <span className="settings-backup-meta">{backup.size} • {backup.date}</span>
                          </div>
                        </div>
                        <div className="settings-backup-btns">
                          <button className="settings-icon-btn" title="Khôi phục" onClick={() => handleRestoreBackup(backup)}>{Icons.refresh}</button>
                          <button className="settings-icon-btn" title="Tải xuống" onClick={() => handleDownloadBackup(backup)}>{Icons.download}</button>
                          <button className="settings-icon-btn danger" title="Xóa" onClick={() => handleDeleteBackup(backup.id)}>{Icons.trash}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SettingsPage;
