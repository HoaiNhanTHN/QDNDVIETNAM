import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import LogoPng from '../../Images/Logo.png';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT, formatDateBySystemSettings } from '../../utils/systemSettings.js';
import './Sidebar.css';
import './SidebarRescueOverrides.css';

const ADMIN_AVATAR_STORAGE_PREFIX = 'admin-avatar:';
const ADMIN_AVATAR_EVENT = 'admin-avatar-updated';

const avatarStorageKey = (userId) => `${ADMIN_AVATAR_STORAGE_PREFIX}${userId || 'anonymous'}`;

const readStoredAvatar = (userId) => {
  if (typeof window === 'undefined') return '';
  try {
    return (
      window.localStorage.getItem(avatarStorageKey(userId))
      || window.localStorage.getItem(avatarStorageKey('anonymous'))
      || ''
    );
  } catch {
    return '';
  }
};

const primaryNav = [
  { path: '/admin', label: 'Tổng quan', icon: 'grid' },
  {
    path: '/admin/soldiers', label: 'Quân nhân', icon: 'users', key: 'soldiers',
    children: [
      { path: '/admin/soldiers', label: 'Bảng điều hành', id: 'dashboard', icon: 'grid' },
      { path: '/admin/soldiers/organization', label: 'Cơ cấu đơn vị', id: 'organization', icon: 'organization' },
      { path: '/admin/soldiers/requests', label: 'Yêu cầu quân nhân', id: 'requests', icon: 'reports' },
      { path: '/admin/soldiers/calendar', label: 'Lịch tác chiến', id: 'calendar', icon: 'calendar' },
      { path: '/admin/soldiers/attendance', label: 'Giám sát lực lượng', id: 'attendance', icon: 'users' },
      { path: '/admin/soldiers/payrolls', label: 'Chế độ đãi ngộ', id: 'payrolls', icon: 'payrolls' },
      { path: '/admin/soldiers/soldiers', label: 'Trung tâm quân nhân', id: 'soldiers', icon: 'soldiers' },
    ]
  },
  {
    path: '/admin/training', label: 'Huấn luyện', icon: 'training', key: 'training',
    children: [
      { path: '/admin/training', label: 'Tổng quan', id: 'dashboard', icon: 'grid' },
      { path: '/admin/training/programs', label: 'Chương trình', id: 'programs', icon: 'training' },
      { path: '/admin/training/assignments', label: 'Phân công', id: 'assignments', icon: 'reports' },
      { path: '/admin/training/results', label: 'Kết quả huấn luyện', id: 'results', icon: 'skills' },
      { path: '/admin/training/ai', label: 'Phân tích AI', id: 'ai', icon: 'ai' },
      { path: '/admin/training/reports', label: 'Báo cáo', id: 'reports', icon: 'reports' },
    ]
  },
  {
    path: '/admin/equipment', label: 'Trang bị', icon: 'equipment', key: 'equipment',
    children: [
      { path: '/admin/equipment', label: 'Tổng quan', id: 'dashboard', icon: 'grid' },
      { path: '/admin/equipment/inventory', label: 'Kho trang bị', id: 'inventory', icon: 'equipment' },
      { path: '/admin/equipment/maintenance', label: 'Bảo dưỡng', id: 'maintenance', icon: 'maintenance' },
      { path: '/admin/equipment/history', label: 'Lịch sử', id: 'history', icon: 'logs' },
      { path: '/admin/equipment/ai', label: 'AI Phân tích', id: 'ai', icon: 'ai' },
    ]
  },
  {
    path: '/admin/ai-maintenance', label: 'Bảo trì', icon: 'maintenance', key: 'ai-maintenance',
    children: [
      { path: '/admin/ai-maintenance', label: 'Tổng quan', id: 'dashboard', icon: 'grid' },
      { path: '/admin/ai-maintenance/predict', label: 'Dự đoán AI', id: 'predict', icon: 'ai' },
      { path: '/admin/ai-maintenance/alerts', label: 'Cảnh báo', id: 'alerts', icon: 'notifications' },
      { path: '/admin/ai-maintenance/history', label: 'Lịch sử dự đoán', id: 'history', icon: 'logs' },
      { path: '/admin/ai-maintenance/analytics', label: 'Phân tích', id: 'analytics', icon: 'skills' },
    ]
  },
  {
    path: '/admin/reports', label: 'Báo cáo', icon: 'reports', key: 'reports',
    children: [
      { path: '/admin/reports', label: 'Tổng quan', id: 'dashboard', icon: 'grid' },
      { path: '/admin/reports/soldiers', label: 'Quân nhân', id: 'soldiers', icon: 'users' },
      { path: '/admin/reports/training', label: 'Huấn luyện', id: 'training', icon: 'training' },
      { path: '/admin/reports/equipment', label: 'Trang bị', id: 'equipment', icon: 'equipment' },
      { path: '/admin/reports/maintenance', label: 'Bảo dưỡng', id: 'maintenance', icon: 'maintenance' },
      { path: '/admin/reports/export', label: 'Xuất báo cáo', id: 'export', icon: 'reports' },
    ]
  },
  { path: '/admin/notifications', label: 'Thông báo', icon: 'notifications' }
];

const secondaryNav = [
  { path: '/admin/users', label: 'Quản lý người dùng', icon: 'user-manage' },
  { path: '/admin/logs', label: 'Nhật ký hệ thống', icon: 'logs' }
];

const SIDEBAR_TRANSLATIONS = {
  'Tổng quan': 'Overview',
  'Quân nhân': 'Personnel',
  'Bảng điều hành': 'Dashboard',
  'Cơ cấu đơn vị': 'Unit structure',
  'Yêu cầu quân nhân': 'Personnel requests',
  'Lịch tác chiến': 'Operation calendar',
  'Giám sát lực lượng': 'Force monitoring',
  'Chế độ đãi ngộ': 'Benefits & payroll',
  'Khen thưởng': 'Rewards',
  'Kỷ luật': 'Discipline',
  'Trung tâm quân nhân': 'Personnel hub',
  'Huấn luyện': 'Training',
  'Chương trình': 'Programs',
  'Phân công': 'Assignments',
  'Kết quả huấn luyện': 'Training results',
  'Phân tích AI': 'AI analytics',
  'Báo cáo': 'Reports',
  'Trang bị': 'Equipment',
  'Kho trang bị': 'Equipment inventory',
  'Bảo dưỡng': 'Maintenance',
  'Lịch sử': 'History',
  'AI Phân tích': 'AI analytics',
  'Bảo trì': 'Maintenance AI',
  'Dự đoán AI': 'AI predictions',
  'Cảnh báo': 'Alerts',
  'Lịch sử dự đoán': 'Prediction history',
  'Phân tích': 'Analytics',
  'Dữ liệu chiến sĩ': 'Soldier data',
  'Lịch sử phân tích': 'Analysis history',
  'Khuyến nghị': 'Recommendations',
  'Kỹ năng': 'Skills',
  'Hệ thống': 'System',
  'Thông báo': 'Notifications',
  'Xuất báo cáo': 'Export reports',
  'Quản lý người dùng': 'User management',
  'Nhật ký hệ thống': 'System logs',
  'Bộ Tư lệnh tác chiến': 'Operations Command',
  'Quản trị viên hệ thống': 'System Administrator',
  'Cài đặt hệ thống': 'System settings'
};

const iconMap = {
  grid: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
  training: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
      <path d="M8 7h8" />
      <path d="M8 11h5" />
    </svg>
  ),
  equipment: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
      <path d="M3.27 6.96L12 12.01l8.73-5.05" />
      <path d="M12 22.08V12" />
    </svg>
  ),
  maintenance: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
    </svg>
  ),
  ai: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2a4 4 0 014 4v1h2a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V9a2 2 0 012-2h2V6a4 4 0 014-4z" />
      <circle cx="9" cy="13" r="1.5" />
      <circle cx="15" cy="13" r="1.5" />
      <path d="M9 17h6" />
    </svg>
  ),
  reports: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
      <path d="M10 9H8" />
    </svg>
  ),
  notifications: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 01-3.46 0" />
    </svg>
  ),
  'user-manage': (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <path d="M20 8v6" />
      <path d="M23 11h-6" />
    </svg>
  ),
  skills: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  logs: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  ),
  organization: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  payrolls: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
    </svg>
  ),
  soldiers: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  )
};

const renderIcon = (name) => iconMap[name] || iconMap.grid;

function Sidebar({ collapsed = false, mobileOpen = false, onCloseMobile }) {
  const { user } = useAuth();
  const location = useLocation();
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());
  const [sidebarAvatar, setSidebarAvatar] = useState(() => readStoredAvatar(user?.user_id));

  // Track which menus have been explicitly toggled by user
  const [manualToggle, setManualToggle] = useState({});

  // Determine expanded state: manual toggle takes priority, otherwise auto-expand if on route
  const isMenuExpanded = (key, basePath) => {
    if (manualToggle[key] !== undefined) return manualToggle[key];
    return location.pathname.startsWith(basePath);
  };

  const toggleMenu = (key) => {
    setManualToggle(prev => {
      const current = prev[key];
      // If already explicitly set, toggle it; otherwise set opposite of auto state
      return { ...prev, [key]: current !== undefined ? !current : !location.pathname.startsWith(primaryNav.find(n => n.key === key)?.path || '') };
    });
  };

  // Reset manual toggle when navigating to/from a module
  useEffect(() => {
    setManualToggle({});
  }, [location.pathname.split('/')[2]]);

  useEffect(() => {
    const syncSettings = (event) => {
      setSystemSettings(event?.detail || readSystemSettings());
    };

    const handleStorage = (event) => {
      if (!event.key || event.key === SETTINGS_STORAGE_KEY) {
        syncSettings();
      }
    };

    window.addEventListener(SYSTEM_SETTINGS_EVENT, syncSettings);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(SYSTEM_SETTINGS_EVENT, syncSettings);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const next = user?.avatar_url || user?.avatar || readStoredAvatar(user?.user_id);
    setSidebarAvatar(next || '');
  }, [user?.user_id, user?.avatar_url, user?.avatar]);

  useEffect(() => {
    const syncAvatar = (targetUserId) => {
      const userAvatar = user?.avatar_url || user?.avatar || '';
      const stored = readStoredAvatar(targetUserId ?? user?.user_id);
      setSidebarAvatar(userAvatar || stored || '');
    };

    const handleAvatarUpdated = (event) => {
      const detail = event?.detail || {};
      if (detail.userId && user?.user_id && String(detail.userId) !== String(user.user_id)) {
        return;
      }
      syncAvatar(detail.userId);
    };

    const handleStorage = (event) => {
      const expectedKey = avatarStorageKey(user?.user_id);
      const anonymousKey = avatarStorageKey('anonymous');
      if (!event.key || event.key === expectedKey || event.key === anonymousKey) {
        syncAvatar();
      }
    };

    window.addEventListener(ADMIN_AVATAR_EVENT, handleAvatarUpdated);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(ADMIN_AVATAR_EVENT, handleAvatarUpdated);
      window.removeEventListener('storage', handleStorage);
    };
  }, [user?.user_id, user?.avatar_url, user?.avatar]);

  const isRouteActive = (basePath) => location.pathname.startsWith(basePath);
  const profileInitials = (user?.full_name || 'QT').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (SIDEBAR_TRANSLATIONS[value] || value) : value);
  const profileDate = formatDateBySystemSettings(new Date(), systemSettings);

  // Quyền quản trị viên hệ thống
  const isSystemAdmin = user?.role === 'system_admin';

  return (
    <aside className={`sidebar sidebar--rescue${collapsed ? ' sidebar--collapsed' : ''}${mobileOpen ? ' sidebar--mobile-open' : ''}`}>
      <div className="rescue-brand">
        <img src={LogoPng} alt="Logo" className="rescue-emblem-img" />
        <div>
          <p>{isEnglish ? 'MILITARY' : 'Quân Đội'}</p>
          <span className="rescue-brand__line">{systemSettings?.general?.siteName || 'Hệ thống Quản lý'}</span>
          <span className="rescue-brand__sub">{systemSettings?.general?.siteDescription || 'Quân nhân'}</span>
        </div>
      </div>
      <div className="rescue-profile">
        <div className="rescue-profile__top">
          <p>{t('Bộ Tư lệnh tác chiến')}</p>
          <span className="rescue-profile__date">{profileDate}</span>
        </div>
        <div className="rescue-profile__identity">
          <span className="rescue-profile__avatar">
            {sidebarAvatar ? (
              <img src={sidebarAvatar} alt={user?.full_name || 'Avatar'} className="rescue-profile__avatar-image" />
            ) : (
              profileInitials
            )}
          </span>
          <div className="rescue-profile__text">
            <strong>{user?.full_name || t('Quản trị viên hệ thống')}</strong>
          </div>
        </div>
      </div>
      <div className="sidebar-scrollable">
        <nav className="rescue-nav">
          {primaryNav.map((link) => {
            // Không lọc primaryNav, commander được xem hết các mục chính
            if (link.children && !collapsed) {
              const menuKey = link.key;
              const isActive = isRouteActive(link.path);
              const isExpanded = isMenuExpanded(menuKey, link.path);
              return (
                <div key={link.path} className="rescue-dropdown">
                  <button
                    className={`rescue-link rescue-link--dropdown ${isActive ? 'is-parent-active' : ''}`}
                    onClick={() => toggleMenu(menuKey)}
                    type="button"
                  >
                    <span className="rescue-icon">{renderIcon(link.icon)}</span>
                    {t(link.label)}
                    <span className={`rescue-dropdown__arrow ${isExpanded ? 'rescue-dropdown__arrow--open' : ''}`}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </button>
                  <div className={`rescue-dropdown__menu ${isExpanded ? 'rescue-dropdown__menu--open' : ''}`}>
                    {link.children.map((child) => (
                      <NavLink
                        key={child.path}
                        to={child.path}
                        className={({ isActive: childActive }) => `rescue-dropdown__item ${childActive ? 'is-active' : ''}`}
                        end
                        onClick={e => {
                          onCloseMobile?.();
                          const btn = e.currentTarget;
                          const ripple = document.createElement('span');
                          ripple.className = 'rescue-dropdown__ripple';
                          const rect = btn.getBoundingClientRect();
                          ripple.style.left = (e.clientX - rect.left) + 'px';
                          ripple.style.top = (e.clientY - rect.top) + 'px';
                          btn.appendChild(ripple);
                          setTimeout(() => ripple.remove(), 500);
                        }}
                      >
                        {child.icon && <span className="rescue-dropdown__icon">{renderIcon(child.icon)}</span>}
                        {!child.icon && <span className="rescue-dropdown__dot" />}
                        {t(child.label)}
                      </NavLink>
                    ))}
                  </div>
                </div>
              );
            }
            return (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) => `rescue-link ${isActive ? 'is-active' : ''}`}
                end={link.path === '/admin'}
                onClick={() => onCloseMobile?.()}
              >
                <span className="rescue-icon">{renderIcon(link.icon)}</span>
                {t(link.label)}
              </NavLink>
            );
          })}
          {/* Chỉ system_admin mới thấy các mục quản lý người dùng, nhật ký hệ thống */}
          {isSystemAdmin && secondaryNav.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) => `rescue-link ${isActive ? 'is-active' : ''}`}
              onClick={() => onCloseMobile?.()}
            >
              <span className="rescue-icon">{renderIcon(link.icon)}</span>
              {t(link.label)}
            </NavLink>
          ))}
        </nav>
      </div>
      {/* Chỉ system_admin mới thấy mục cài đặt hệ thống */}
      {isSystemAdmin && (
        <div className="sidebar-fixed-overlay">
          <NavLink to="/admin/settings" className="settings-link" onClick={() => onCloseMobile?.()}>
            <span className="rescue-icon rescue-icon--settings">{renderIcon('settings')}</span>
            {t('Cài đặt hệ thống')}
          </NavLink>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;

