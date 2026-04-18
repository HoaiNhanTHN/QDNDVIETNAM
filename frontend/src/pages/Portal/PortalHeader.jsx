import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from '../../utils/systemSettings.js';
import './PortalHeader.css';

const pageTitles = {
  '/app': { title: 'Trang chủ', sub: 'Cổng thông tin cá nhân' },
  '/app/personal-info': { title: 'Hồ sơ cá nhân', sub: 'Hồ sơ quân nhân đầy đủ và thông tin gia đình' },
  '/app/profile': { title: 'Thông tin cá nhân', sub: 'Thông tin tài khoản, ảnh đại diện và bảo mật tài khoản' },
  '/app/account-security': { title: 'Tài khoản & bảo mật', sub: 'Được gộp vào mục Thông tin cá nhân' },
  '/app/training-schedule': { title: 'Lịch huấn luyện', sub: 'Thời khóa biểu và lịch tập của bạn' },
  '/app/training-results': { title: 'Kết quả huấn luyện', sub: 'Đánh giá và kết quả rèn luyện' },
  '/app/health': { title: 'Sức khỏe quân nhân', sub: 'BMI theo thời gian và xu hướng sức khỏe' },
  '/app/duty': { title: 'Nhiệm vụ & phân công', sub: 'Lịch trực và nhiệm vụ được giao' },
  '/app/equipment': { title: 'Trang bị cá nhân', sub: 'Trang bị được cấp và tình trạng' },
  '/app/requests': { title: 'Đơn từ cá nhân', sub: 'Đơn xin phép, nghỉ phép và yêu cầu' },
  '/app/notifications': { title: 'Thông báo', sub: 'Thông báo và tin nhắn hệ thống' },
  '/app/activity': { title: 'Hoạt động cá nhân', sub: 'Nhật ký đăng nhập và hoạt động cá nhân' },
};

const pageTitlesEn = {
  '/app': { title: 'Home', sub: 'Personal portal' },
  '/app/personal-info': { title: 'Personal profile', sub: 'Complete profile and family information' },
  '/app/profile': { title: 'Personal details', sub: 'Account information, avatar and account security' },
  '/app/account-security': { title: 'Account & security', sub: 'Merged into Personal details' },
  '/app/training-schedule': { title: 'Training schedule', sub: 'Your timetable and training plan' },
  '/app/training-results': { title: 'Training results', sub: 'Assessment and performance results' },
  '/app/health': { title: 'Health overview', sub: 'BMI timeline and health trends' },
  '/app/duty': { title: 'Missions & assignments', sub: 'Duty roster and assigned tasks' },
  '/app/equipment': { title: 'Personal equipment', sub: 'Issued equipment and status' },
  '/app/requests': { title: 'Personal requests', sub: 'Leave, forms and requests' },
  '/app/notifications': { title: 'Notifications', sub: 'System alerts and messages' },
  '/app/activity': { title: 'Personal activity', sub: 'Login and activity history' },
};

const PORTAL_HEADER_TRANSLATIONS = {
  'Cổng thông tin': 'Portal',
  'Quản trị viên': 'Administrator',
  'Chỉ huy': 'Commander',
  'Quân nhân': 'Soldier',
  'Người dùng': 'User',
  'Tìm nhanh trong cổng cá nhân...': 'Quick search in portal...',
  'Làm mới': 'Refresh',
  'Thông báo': 'Notifications',
  'Tài khoản nội bộ': 'Internal account',
  'Hồ sơ cá nhân': 'Personal profile',
  'Thông tin cá nhân': 'Personal details',
  'Hoạt động cá nhân': 'Personal activity',
  'Trang quản trị': 'Admin dashboard',
  'Đăng xuất': 'Sign out'
};

function PortalHeader({ onToggleSidebar, onToggleMobile }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showUser, setShowUser] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [soldierAvatar, setSoldierAvatar] = useState('');
  const [notificationCount, setNotificationCount] = useState(0);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());
  const userRef = useRef(null);

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = (value) => (isEnglish ? (PORTAL_HEADER_TRANSLATIONS[value] || value) : value);
  const page = (isEnglish ? pageTitlesEn : pageTitles)[location.pathname] || { title: t('Cổng thông tin'), sub: '' };

  const isEquipmentInternalAlert = (item) => {
    const haystack = `${item?.title || ''} ${item?.message || ''}`.toLowerCase();
    const normalizedType = String(item?.type || '').toLowerCase();
    const normalizedTarget = String(item?.target_type || '').toLowerCase();
    if (normalizedType === 'bao_duong' || normalizedType === 'equipment') return true;
    if (normalizedTarget === 'equipment') return true;
    return /(trang bị|trang bi|bảo trì|bao tri|tồn kho|ton kho|thiếu hụt|thieu hut|ưu tiên nhu cầu ai|uu tien nhu cau ai|mức dự báo|muc du bao|thiếu hụt ước tính|thieu hut uoc tinh|cần chốt phương án nhập|can chot phuong an nhap)/.test(haystack);
  };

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
      if (nextAvatar) {
        setSoldierAvatar(nextAvatar);
      }
    };

    loadSoldierProfile();
    window.addEventListener('portal-profile-updated', handleProfileUpdated);

    return () => {
      ignore = true;
      window.removeEventListener('portal-profile-updated', handleProfileUpdated);
    };
  }, [location.pathname]);

  useEffect(() => {
    let ignore = false;

    const loadNotifications = async () => {
      try {
        const data = await api.support.notifications();
        if (!ignore) {
          const list = Array.isArray(data) ? data : [];
          const visible = list.filter((n) => !isEquipmentInternalAlert(n));
          setNotificationCount(visible.length);
        }
      } catch {
        if (!ignore) setNotificationCount(0);
      }
    };

    loadNotifications();
    const timer = window.setInterval(loadNotifications, 60000);

    return () => {
      ignore = true;
      window.clearInterval(timer);
    };
  }, [location.pathname]);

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
    const handler = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setShowUser(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const roleLabel = {
    system_admin: t('Quản trị viên'),
    admin: t('Quản trị viên'),
    commander: t('Chỉ huy'),
    operator: t('Quân nhân')
  }[user?.role] || t('Người dùng');

  const avatarUrl = soldierAvatar || user?.avatar_url || user?.avatar || '';

  return (
    <header className="portal-header">
      <div className="portal-header__left">
        <button type="button" className="portal-header__menu-btn portal-header__menu-mobile" onClick={onToggleMobile}>
          <svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <button type="button" className="portal-header__menu-btn portal-header__menu-desktop" onClick={onToggleSidebar}>
          <svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <div className="portal-header__title-group">
          <h1 className="portal-header__title">{page.title}</h1>
          {page.sub && <p className="portal-header__subtitle">{page.sub}</p>}
        </div>
      </div>

      <div className="portal-header__right">
        <div className="portal-header__search">
          <svg viewBox="0 0 24 24" className="portal-header__search-icon">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder={t('Tìm nhanh trong cổng cá nhân...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="portal-header__quick-actions">
          <button type="button" className="portal-header__action-btn" title={t('Làm mới')} onClick={() => window.location.reload()}>
            <svg viewBox="0 0 24 24">
              <path d="M23 4v6h-6" />
              <path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
            </svg>
          </button>
          <button type="button" className="portal-header__action-btn" title={t('Thông báo')} onClick={() => navigate('/app/notifications')}>
            <svg viewBox="0 0 24 24">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 01-3.46 0" />
            </svg>
            {notificationCount > 0 && (
              <span className="portal-header__notif-badge" aria-label={`Có ${notificationCount} thông báo`}>
                {notificationCount > 99 ? '99+' : notificationCount}
              </span>
            )}
          </button>
        </div>

        <div ref={userRef} className="portal-header__user-wrap">
          <button type="button" className="portal-header__user-btn" onClick={() => setShowUser(v => !v)}>
            <div className="portal-header__user-avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt={user?.full_name || 'Avatar'} />
              ) : (
                (user?.full_name || 'U')[0].toUpperCase()
              )}
            </div>
            <div className="portal-header__user-text">
              <span className="portal-header__user-name">{user?.full_name || t('Người dùng')}</span>
              <span className="portal-header__user-role">{roleLabel}</span>
            </div>
            <svg className={`portal-header__chevron${showUser ? ' is-open' : ''}`} viewBox="0 0 24 24"><polyline points="6,9 12,15 18,9"/></svg>
          </button>
          {showUser && (
            <div className="portal-header__user-dropdown">
              <div className="portal-header__user-dropdown-header">
                <div className="portal-header__dropdown-identity">
                  <div className="portal-header__dropdown-avatar">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={user?.full_name || 'Avatar'} />
                    ) : (
                      (user?.full_name || 'U')[0].toUpperCase()
                    )}
                  </div>
                  <div className="portal-header__dropdown-info">
                    <span className="portal-header__dropdown-badge">{roleLabel.toUpperCase()}</span>
                    <div className="portal-header__dropdown-name">{user?.full_name || t('Người dùng')}</div>
                    <div className="portal-header__dropdown-email">{user?.email || t('Tài khoản nội bộ')}</div>
                    {user?.unit && <div className="portal-header__dropdown-unit">{user.unit}</div>}
                  </div>
                </div>
              </div>
              <div className="portal-header__dropdown-menu">
                <button onClick={() => { setShowUser(false); navigate('/app/personal-info'); }}>
                  <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  {t('Hồ sơ cá nhân')}
                </button>
                <button onClick={() => { setShowUser(false); navigate('/app/profile'); }}>
                  <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 10h8M8 14h5"/></svg>
                  {t('Thông tin cá nhân')}
                </button>
                <button onClick={() => { setShowUser(false); navigate('/app/activity'); }}>
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                  {t('Hoạt động cá nhân')}
                </button>
                {(user?.role === 'admin' || user?.role === 'system_admin' || user?.role === 'commander') && (
                  <button onClick={() => { setShowUser(false); navigate('/admin'); }}>
                    <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
                    {t('Trang quản trị')}
                  </button>
                )}
              </div>
              <div className="portal-header__user-dropdown-divider" />
              <div className="portal-header__dropdown-logout">
                <button className="portal-header__logout-btn" onClick={handleLogout}>
                  <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                  {t('Đăng xuất')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default PortalHeader;
