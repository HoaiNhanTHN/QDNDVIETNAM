import { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT, getLocaleFromLanguage, formatDateBySystemSettings, formatDateTimeBySystemSettings } from '../../utils/systemSettings.js';
import './PortalPages.css';
import { Icon } from './portalIcons.jsx';

const PORTAL_ACTIVITY_TRANSLATIONS = {
  'Đăng nhập': 'Sign in',
  'Đăng xuất': 'Sign out',
  'Tạo mới': 'Create',
  'Cập nhật': 'Update',
  'Xóa': 'Delete',
  'Xem': 'View',
  'Xuất': 'Export',
  'Duyệt': 'Approve',
  'Từ chối': 'Reject',
  'Vừa xong': 'Just now',
  'phút trước': 'minutes ago',
  'giờ trước': 'hours ago',
  'ngày trước': 'days ago',
  'Không rõ': 'Unknown',
  'Đang tải hoạt động cá nhân...': 'Loading personal activities...',
  'Hoạt động cá nhân': 'Personal activity',
  'Theo dõi các thao tác và lịch sử truy cập': 'Track operations and access history',
  'Tổng hoạt động': 'Total activities',
  'Hôm nay': 'Today',
  'Thao tác': 'Operations',
  'Tìm kiếm hoạt động...': 'Search activities...',
  'Tất cả': 'All',
  'Không có hoạt động nào.': 'No activities found.',
};

function PortalActivityPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const locale = getLocaleFromLanguage(systemSettings?.general?.language || 'vi');
  const t = (value) => (isEnglish ? (PORTAL_ACTIVITY_TRANSLATIONS[value] || value) : value);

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
        const data = await api.auth.myActivity(120);
        setLogs(Array.isArray(data) ? data : []);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const getActionIcon = (action) => {
    const normalized = String(action || '').toLowerCase();
    const map = {
      login: 'login', logout: 'logout', create: 'create', update: 'update',
      delete: 'delete', view: 'view', export: 'export', import: 'export',
      approve: 'approve', reject: 'reject',
    };
    const matched = Object.keys(map).find((key) => normalized.includes(key));
    return <Icon name={map[matched] || 'activity'} size={16} />;
  };

  const getActionBadge = (action) => {
    const normalized = String(action || '').toLowerCase();
    const map = {
      login: { cls: 'success', label: 'Đăng nhập' },
      logout: { cls: 'default', label: 'Đăng xuất' },
      create: { cls: 'primary', label: 'Tạo mới' },
      update: { cls: 'warning', label: 'Cập nhật' },
      delete: { cls: 'danger', label: 'Xóa' },
      view: { cls: 'info', label: 'Xem' },
      export: { cls: 'info', label: 'Xuất' },
      approve: { cls: 'success', label: 'Duyệt' },
      reject: { cls: 'danger', label: 'Từ chối' },
    };
    const matched = Object.keys(map).find((key) => normalized.includes(key));
    const m = map[matched] || { cls: 'default', label: action || '—' };
    return <span className={`portal-page__badge portal-page__badge--${m.cls}`}>{t(m.label)}</span>;
  };

  const formatDate = (d) => (d ? formatDateTimeBySystemSettings(d, systemSettings) : '—');

  const timeAgo = (date) => {
    if (!date) return '';
    const diff = (Date.now() - new Date(date).getTime()) / 1000;
    if (diff < 60) return t('Vừa xong');
    if (diff < 3600) return `${Math.floor(diff / 60)} ${t('phút trước')}`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ${t('giờ trước')}`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} ${t('ngày trước')}`;
    return formatDateBySystemSettings(date, systemSettings);
  };

  const filtered = logs.filter(l => {
    const actionRaw = String(l.action || '').toLowerCase();
    const matchFilter = filter === 'all' || actionRaw.includes(filter);
    const haystack = `${l.description || ''} ${l.details || ''} ${l.action || ''} ${l.resource || ''}`.toLowerCase();
    const matchSearch = !search || haystack.includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  // Group by date
  const groupByDate = (items) => {
    const groups = {};
    items.forEach(item => {
      const dateKey = item.created_at || item.timestamp ? formatDateBySystemSettings(item.created_at || item.timestamp, systemSettings) : t('Không rõ');
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(item);
    });
    return Object.entries(groups);
  };

  const grouped = groupByDate(filtered);

  const stats = {
    total: logs.length,
    today: logs.filter(l => {
      const d = new Date(l.created_at || l.timestamp);
      const today = new Date();
      return d.toDateString() === today.toDateString();
    }).length,
    logins: logs.filter(l => l.action === 'login').length,
    updates: logs.filter(l => l.action === 'update' || l.action === 'create').length,
  };

  if (loading) return <div className="portal-page"><div className="portal-page__loading">{t('Đang tải hoạt động cá nhân...')}</div></div>;

  return (
    <div className="portal-page">
      <div className="portal-page__header">
        <div>
          <h2 className="portal-page__title">{t('Hoạt động cá nhân')}</h2>
          <p className="portal-page__subtitle">{t('Theo dõi các thao tác và lịch sử truy cập')}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="portal-page__stat-row">
        <div className="portal-page__mini-stat portal-page__mini-stat--primary">
          <span className="portal-page__mini-stat-value">{stats.total}</span>
          <span className="portal-page__mini-stat-label">{t('Tổng hoạt động')}</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--success">
          <span className="portal-page__mini-stat-value">{stats.today}</span>
          <span className="portal-page__mini-stat-label">{t('Hôm nay')}</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--warning">
          <span className="portal-page__mini-stat-value">{stats.logins}</span>
          <span className="portal-page__mini-stat-label">{t('Đăng nhập')}</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--info">
          <span className="portal-page__mini-stat-value">{stats.updates}</span>
          <span className="portal-page__mini-stat-label">{t('Thao tác')}</span>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="portal-page__toolbar">
        <div className="portal-page__search-box">
          <input type="text" placeholder={t('Tìm kiếm hoạt động...')} value={search} onChange={e => setSearch(e.target.value)} className="portal-page__search-input" />
        </div>
        <div className="portal-page__filter-row">
          {[
            { v: 'all', l: t('Tất cả') },
            { v: 'login', l: t('Đăng nhập') },
            { v: 'update', l: t('Cập nhật') },
            { v: 'create', l: t('Tạo mới') },
            { v: 'delete', l: t('Xóa') },
          ].map(f => (
            <button key={f.v} className={`portal-page__filter-btn ${filter === f.v ? 'is-active' : ''}`} onClick={() => setFilter(f.v)}>{f.l}</button>
          ))}
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="portal-page__section">
        {grouped.length === 0 ? (
          <div className="portal-page__empty-state"><p>{t('Không có hoạt động nào.')}</p></div>
        ) : (
          <div className="portal-page__timeline">
            {grouped.map(([dateKey, items]) => (
              <div key={dateKey} className="portal-page__timeline-group">
                <div className="portal-page__timeline-date">{dateKey}</div>
                {items.map((log, i) => (
                  <div key={log.log_id || log.id || i} className="portal-page__timeline-item">
                    <div className="portal-page__timeline-icon">{getActionIcon(log.action)}</div>
                    <div className="portal-page__timeline-content">
                      <div className="portal-page__timeline-top">
                        {getActionBadge(log.action)}
                        <span className="portal-page__timeline-time">{timeAgo(log.created_at || log.timestamp)}</span>
                      </div>
                      <p className="portal-page__timeline-desc">{log.description || log.details || `${log.action || t('Thao tác')} - ${log.resource || log.module || ''}`}</p>
                      <span className="portal-page__timeline-meta">{formatDate(log.created_at || log.timestamp)}</span>
                      {log.ip_address && <span className="portal-page__timeline-meta">IP: {log.ip_address}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default PortalActivityPage;
