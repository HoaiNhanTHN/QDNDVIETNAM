import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import logo from '../../Images/Logo.png';
import './PortalSidebar.css';
import { Icon } from './portalIcons.jsx';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../../utils/systemSettings.js';

const portalNav = [
  {
    group: 'TỔNG QUAN',
    items: [
      { path: '/app', label: 'Trang chủ', icon: 'home', end: true },
    ]
  },
  {
    group: 'CÁ NHÂN',
    items: [
      { path: '/app/personal-info', label: 'Hồ sơ cá nhân', icon: 'idCard' },
      { path: '/app/profile', label: 'Thông tin cá nhân', icon: 'profile' },
    ]
  },
  {
    group: 'HUẤN LUYỆN',
    items: [
      { path: '/app/training-schedule', label: 'Lịch huấn luyện', icon: 'calendar' },
      { path: '/app/training-results', label: 'Kết quả huấn luyện', icon: 'results' },
      { path: '/app/health', label: 'Sức khỏe quân nhân', icon: 'health' },
    ]
  },
  {
    group: 'NHIỆM VỤ & TRANG BỊ',
    items: [
      { path: '/app/duty', label: 'Nhiệm vụ & phân công', icon: 'duty' },
      { path: '/app/equipment', label: 'Trang bị cá nhân', icon: 'equipment' },
    ]
  },
  {
    group: 'KHÁC',
    items: [
      { path: '/app/requests', label: 'Đơn từ cá nhân', icon: 'requests' },
      { path: '/app/notifications', label: 'Thông báo', icon: 'notifications' },
      { path: '/app/activity', label: 'Hoạt động cá nhân', icon: 'activity' },
    ]
  },
];

const PORTAL_TRANSLATIONS = {
  'TỔNG QUAN': 'OVERVIEW',
  'CÁ NHÂN': 'PERSONAL',
  'HUẤN LUYỆN': 'TRAINING',
  'NHIỆM VỤ & TRANG BỊ': 'MISSIONS & EQUIPMENT',
  'KHÁC': 'OTHERS',
  'Trang chủ': 'Home',
  'Hồ sơ cá nhân': 'Personal profile',
  'Thông tin cá nhân': 'Personal details',
  'Lịch huấn luyện': 'Training schedule',
  'Kết quả huấn luyện': 'Training results',
  'Sức khỏe quân nhân': 'Health overview',
  'Nhiệm vụ & phân công': 'Missions & assignments',
  'Trang bị cá nhân': 'Personal equipment',
  'Đơn từ cá nhân': 'Personal requests',
  'Thông báo': 'Notifications',
  'Hoạt động cá nhân': 'Personal activity',
  'Người dùng': 'User',
  'Quản trị viên': 'Administrator',
  'Chiến sĩ': 'Soldier',
  'Quản trị hệ thống': 'System administration'
};

function PortalSidebar({ collapsed, mobileOpen, onCloseMobile }) {
  const { user } = useAuth();
  const [soldierAvatar, setSoldierAvatar] = useState('');
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());
  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (PORTAL_TRANSLATIONS[value] || value) : value);

  useEffect(() => {
    let ignore = false;

    const loadSoldierProfile = async () => {
      try {
        const profile = await api.soldiers.myProfile();
        if (!ignore) {
          setSoldierAvatar(profile?.soldier_photo || profile?.avatar_url || '');
        }
      } catch {
        if (!ignore) {
          setSoldierAvatar('');
        }
      }
    };

    const handleProfileUpdated = (event) => {
      const nextAvatar = event?.detail?.soldier_photo || event?.detail?.avatar_url || '';
      if (nextAvatar || nextAvatar === '') {
        setSoldierAvatar(nextAvatar);
      }
    };

    loadSoldierProfile();
    window.addEventListener('portal-profile-updated', handleProfileUpdated);

    return () => {
      ignore = true;
      window.removeEventListener('portal-profile-updated', handleProfileUpdated);
    };
  }, []);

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

  const avatarUrl = soldierAvatar || user?.avatar_url || user?.avatar || '';

  return (
    <aside className={`portal-sidebar${collapsed ? ' portal-sidebar--collapsed' : ''}${mobileOpen ? ' portal-sidebar--mobile-open' : ''}`}>
      <div className="portal-sidebar__brand">
        <div className="portal-sidebar__logo">
          <img src={logo} alt="Logo" className="portal-sidebar__logo-img" />
          {!collapsed && (
            <div className={`portal-sidebar__brand-text${isEnglish ? '' : ' portal-sidebar__brand-text--vi'}`}>
              {isEnglish ? (
                <>
                  <span className="portal-sidebar__brand-name">MILITARY</span>
                  <span className="portal-sidebar__brand-sub">{systemSettings.general.siteName}</span>
                </>
              ) : (
                <>
                  <span className="portal-sidebar__brand-line portal-sidebar__brand-line--top">Quân Đội</span>
                  <span className="portal-sidebar__brand-line portal-sidebar__brand-line--mid">Hệ thống quản lý</span>
                  <span className="portal-sidebar__brand-line portal-sidebar__brand-line--bottom">quân đội</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <nav className="portal-sidebar__nav">
        {portalNav.map((section, idx) => (
          <div key={idx} className="portal-sidebar__group">
            {!collapsed && <span className="portal-sidebar__group-label">{t(section.group)}</span>}
            {section.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `portal-sidebar__link${isActive ? ' is-active' : ''}`
                }
                onClick={onCloseMobile}
                title={collapsed ? t(item.label) : undefined}
              >
                <span className="portal-sidebar__link-icon">
                  <Icon name={item.icon} size={18} />
                </span>
                {!collapsed && <span className="portal-sidebar__link-text">{t(item.label)}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {!collapsed && (
        <div className="portal-sidebar__footer">
          <div className="portal-sidebar__user-card">
            <div className="portal-sidebar__user-avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt={user?.full_name || 'Avatar'} />
              ) : (
                (user?.full_name || 'U')[0].toUpperCase()
              )}
            </div>
            <div className="portal-sidebar__user-info">
              <span className="portal-sidebar__user-name">{user?.full_name || t('Người dùng')}</span>
              <span className="portal-sidebar__user-role">
                {user?.role === 'admin' || user?.role === 'system_admin' ? t('Quản trị viên') : user?.role === 'commander' ? t('Chỉ huy') : t('Chiến sĩ')}
              </span>
            </div>
          </div>
          {(['admin', 'system_admin', 'commander'].includes(user?.role)) && (
            <NavLink to="/admin" className="portal-sidebar__admin-link">
              <Icon name="security" size={16} />
              {t('Quản trị hệ thống')}
            </NavLink>
          )}
        </div>
      )}
    </aside>
  );
}

export default PortalSidebar;
