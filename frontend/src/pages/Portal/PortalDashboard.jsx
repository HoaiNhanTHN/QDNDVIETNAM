import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT, formatDateBySystemSettings, getLocaleFromLanguage } from '../../utils/systemSettings.js';
import './PortalDashboard.css';
import { Icon } from './portalIcons.jsx';

const PORTAL_DASHBOARD_TRANSLATIONS = {
  'Hồ sơ cá nhân': 'Personal profile',
  'Thông tin cá nhân': 'Personal details',
  'Lịch huấn luyện': 'Training schedule',
  'Nghĩa vụ & Lịch trực': 'Duty tasks',
  'Thông báo': 'Notifications',
  'Chào buổi sáng': 'Good morning',
  'Chào buổi chiều': 'Good afternoon',
  'Chào buổi tối': 'Good evening',
  'Quản trị cao nhất': 'System super admin',
  'Chỉ huy': 'Commander',
  'Quân nhân': 'Soldier',
  'Cổng thông tin cá nhân': 'Personal portal',
  'Chiến sĩ': 'Soldier',
  'Hôm nay là': 'Today is',
  'Bạn có thể xem hồ sơ, lịch huấn luyện, nhiệm vụ và gửi yêu cầu ngay tại đây.': 'You can review your profile, training, duties, and submit requests here.',
  'Xem thông tin cá nhân': 'View personal info',
  'Không có lịch trực nào sắp tới.': 'No upcoming duties.',
  'Hoàn thành': 'Completed',
  'Đang thực hiện': 'In progress',
  'Chờ': 'Pending',
  'Truy cập nhanh': 'Quick access',
  'Lịch trực sắp tới': 'Upcoming duties',
  'Thông báo gần đây': 'Recent notifications',
  'Không có thông báo mới.': 'No new notifications.',
  'Xem hồ sơ': 'View profile',
  'Trung đoàn': 'Regiment',
  'Tiểu đoàn': 'Battalion',
  'Chưa cập nhật': 'Not updated',
  'Xem tất cả': 'View all',
  'Cảnh báo': 'Warning',
  'Không có dữ liệu': 'No data',
  'Trực': 'Shift',
  'Nhiệm vụ & Lịch trực': 'Tasks & Duty schedule'
};

function Card({ title, titleIcon, children, className = '', footer }) {
  return (
    <section className={`pd-card ${className}`}>
      {title ? (
        <header className="pd-card__header">
          <h3>
            {titleIcon ? <span className="pd-card__header-icon">{titleIcon}</span> : null}
            {title}
          </h3>
        </header>
      ) : null}
      {children}
      {footer ? <footer className="pd-card__footer">{footer}</footer> : null}
    </section>
  );
}

function Avatar({ name = '', imageUrl = '' }) {
  if (imageUrl) {
    return <img className="pd-avatar" src={imageUrl} alt={name || 'avatar'} />;
  }
  return <div className="pd-avatar pd-avatar--fallback">{(name || 'U')[0].toUpperCase()}</div>;
}

function QuickItem({ icon, label, onClick }) {
  return (
    <button className="pd-quick-item" onClick={onClick}>
      <span className="pd-quick-item__icon"><Icon name={icon} size={18} /></span>
      <span>{label}</span>
    </button>
  );
}

function ListItem({ date, label, status }) {
  return (
    <div className="pd-list-item">
      <div className="pd-list-item__date">{date}</div>
      <div className="pd-list-item__label">{label}</div>
      <div className="pd-list-item__status">{status}</div>
    </div>
  );
}

function NotificationItem({ title, message }) {
  return (
    <article className="pd-notification-item">
      <h4>{title}</h4>
      <p>{message}</p>
    </article>
  );
}

function PortalDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [soldier, setSoldier] = useState(null);
  const [stats, setStats] = useState({ duties: 0, trainings: 0, requests: 0, notifications: 0 });
  const [upcomingDuties, setUpcomingDuties] = useState([]);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const locale = getLocaleFromLanguage(systemSettings?.general?.language || 'vi');
  const t = (value) => (isEnglish ? (PORTAL_DASHBOARD_TRANSLATIONS[value] || value) : value);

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
    const load = async () => {
      try {
        const profile = await api.soldiers.myProfile().catch(() => null);
        setSoldier(profile);
        const soldierId = profile?.soldier_id;

        const [duties, notifs, trainingResults, requests] = await Promise.all([
          soldierId ? api.dutySchedules.list({ soldier_id: soldierId }).catch(() => []) : api.dutySchedules.list().catch(() => []),
          api.support.notifications().catch(() => []),
          soldierId ? api.training.results.list({ soldier_id: soldierId }).catch(() => []) : api.training.results.list().catch(() => []),
          api.personnelRequests.list().catch(() => []),
        ]);

        const dutyList = Array.isArray(duties) ? duties : [];
        const notifList = Array.isArray(notifs) ? notifs : [];
        const trainingList = Array.isArray(trainingResults) ? trainingResults : [];
        const requestList = Array.isArray(requests)
          ? requests.filter((r) => {
            const owner = String(r.soldier_name || '').trim().toLowerCase();
            return !user?.full_name || owner === String(user.full_name).trim().toLowerCase();
          })
          : [];

        setUpcomingDuties(dutyList.slice(0, 5));
        setRecentNotifications(notifList.slice(0, 5));
        setStats({
          duties: dutyList.length,
          trainings: trainingList.length,
          requests: requestList.length,
          notifications: notifList.length,
        });
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.full_name]);

  useEffect(() => {
    const handleProfileUpdated = (event) => {
      const detail = event?.detail || {};
      setSoldier((prev) => ({
        ...(prev || {}),
        ...(detail.full_name ? { full_name: detail.full_name } : {}),
        ...(detail.work_email ? { work_email: detail.work_email } : {}),
        ...(detail.unit ? { unit: detail.unit } : {}),
        soldier_photo: detail.soldier_photo || ''
      }));
    };

    window.addEventListener('portal-profile-updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('portal-profile-updated', handleProfileUpdated);
    };
  }, []);

  const quickLinks = [
    { label: t('Hồ sơ cá nhân'), path: '/app/personal-info', icon: 'idCard' },
    { label: t('Thông tin cá nhân'), path: '/app/profile', icon: 'profile' },
    { label: t('Lịch huấn luyện'), path: '/app/training-schedule', icon: 'calendar' },
    { label: t('Nghĩa vụ & trực'), path: '/app/duty', icon: 'duty' },
    { label: t('Thông báo'), path: '/app/notifications', icon: 'notifications' },
  ];

  const now = new Date();
  const greeting = now.getHours() < 12 ? t('Chào buổi sáng') : now.getHours() < 18 ? t('Chào buổi chiều') : t('Chào buổi tối');
  const roleLabel = user?.role === 'system_admin' ? t('Quản trị cao nhất') : user?.role === 'commander' ? t('Chỉ huy') : t('Quân nhân');

  const welcomeActions = [
    { label: t('Xem thông tin cá nhân'), path: '/app/profile', icon: 'idCard', primary: true },
    { label: t('Lịch huấn luyện'), path: '/app/training-schedule', icon: 'calendar', count: stats.trainings },
    { label: t('Nhiệm vụ & Lịch trực'), path: '/app/duty', icon: 'duty', count: stats.duties },
  ];

  return (
    <div className="portal-dashboard pd-dashboard">
      <div className="pd-main">
        <section className="pd-left">
          <Card className="pd-welcome">
            <div className="pd-welcome__badge">
              <span className="pd-welcome__dot" />
              {t('Cổng thông tin cá nhân')}
            </div>

            <h2 className="pd-welcome__title">{greeting}, {user?.full_name || t('Chiến sĩ')}!</h2>
            <p className="pd-welcome__subtitle">
              {t('Hôm nay là')} {now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}. {t('Bạn có thể xem hồ sơ, lịch huấn luyện, nhiệm vụ và gửi yêu cầu ngay tại đây.')}
            </p>

            <div className="pd-welcome__actions">
              {welcomeActions.map((item) => (
                <button
                  key={item.path}
                  className={`pd-action-btn ${item.primary ? 'is-primary' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <span className="pd-action-btn__icon"><Icon name={item.icon} size={17} /></span>
                  <span>{item.label}</span>
                  {item.count !== undefined ? <strong>{loading ? '...' : item.count}</strong> : null}
                </button>
              ))}
            </div>
          </Card>

          <Card title={t('Truy cập nhanh')} titleIcon={<Icon name="home" size={16} />}>
            <div className="pd-quick-grid">
              {quickLinks.map((link) => (
                <QuickItem
                  key={`${link.path}-${link.label}`}
                  icon={link.icon}
                  label={link.label}
                  onClick={() => navigate(link.path)}
                />
              ))}
            </div>
          </Card>

          <Card title={t('Lịch trực sắp tới')} titleIcon={<Icon name="duty" size={16} />}>
            {upcomingDuties.length === 0 ? (
              <p className="pd-empty">{t('Không có lịch trực nào sắp tới.')}</p>
            ) : (
              <div className="pd-list">
                {upcomingDuties.map((d, i) => (
                  <ListItem
                    key={d.id || i}
                    date={d.date ? formatDateBySystemSettings(d.date, systemSettings) : '--'}
                    label={d.shift || d.type || t('Trực')}
                    status={d.status === 'completed' ? t('Hoàn thành') : d.status === 'in_progress' ? t('Đang thực hiện') : t('Chờ')}
                  />
                ))}
              </div>
            )}
          </Card>
        </section>

        <aside className="pd-right">
          <Card className="pd-profile-card">
            <Avatar
              name={user?.full_name || t('Chiến sĩ')}
              imageUrl={soldier?.soldier_photo || soldier?.avatar_url || user?.avatar_url || user?.avatar || ''}
            />
            <h3>{user?.full_name || t('Chiến sĩ')}</h3>
            <p className="pd-profile-card__role">{roleLabel}</p>

            <div className="pd-profile-card__info">
              <p><strong>{t('Trung đoàn')}:</strong> {soldier?.unit || user?.unit || t('Chưa cập nhật')}</p>
              <p><strong>{t('Tiểu đoàn')}:</strong> {soldier?.branch || t('Chưa cập nhật')}</p>
              <p><strong>Email:</strong> {user?.email || '--'}</p>
            </div>

            <button className="pd-action-btn is-primary is-full" onClick={() => navigate('/app/profile')}>
              {t('Xem hồ sơ')}
            </button>
          </Card>

          <Card
            title={t('Thông báo gần đây')}
            titleIcon={<Icon name="notifications" size={16} />}
            footer={<button className="pd-view-all" onClick={() => navigate('/app/notifications')}>{t('Xem tất cả')}</button>}
          >
            {recentNotifications.length === 0 ? (
              <p className="pd-empty">{t('Không có thông báo mới.')}</p>
            ) : (
              <div className="pd-notification-list">
                {recentNotifications.map((n, i) => (
                  <NotificationItem
                    key={n.id || i}
                    title={`${t('Cảnh báo')}: ${n.title || t('Thông báo')}`}
                    message={n.message || t('Không có dữ liệu')}
                  />
                ))}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default PortalDashboard;
