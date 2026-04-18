import { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import { Icon } from './portalIcons.jsx';
import './PortalPages.css';

const TYPE_MAP = {
  huan_luyen: { icon: 'training', cls: 'primary', label: 'Huấn luyện' },
  he_thong: { icon: 'security', cls: 'default', label: 'Hệ thống' },
  announcement: { icon: 'notifications', cls: 'primary', label: 'Thông báo' },
};

function PortalNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.support.notifications();
        setNotifications(Array.isArray(data) ? data : []);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const isEquipmentInternalAlert = (item) => {
    const haystack = `${item?.title || ''} ${item?.message || ''}`.toLowerCase();
    const normalizedType = String(item?.type || '').toLowerCase();
    const normalizedTarget = String(item?.target_type || '').toLowerCase();
    if (normalizedType === 'bao_duong' || normalizedType === 'equipment') return true;
    if (normalizedTarget === 'equipment') return true;
    return /(trang bị|trang bi|bảo trì|bao tri|tồn kho|ton kho|thiếu hụt|thieu hut|ưu tiên nhu cầu ai|uu tien nhu cau ai|mức dự báo|muc du bao|thiếu hụt ước tính|thieu hut uoc tinh|cần chốt phương án nhập|can chot phuong an nhap)/.test(haystack);
  };

  const markAsRead = (id) => {
    setNotifications(prev => prev.map(n => (n.notification_id || n.id) === id ? { ...n, is_read: true, read: true } : n));
  };
  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true, read: true })));
  };

  const timeAgo = (date) => {
    if (!date) return '';
    const diff = (Date.now() - new Date(date).getTime()) / 1000;
    if (diff < 60) return 'Vừa xong';
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} ngày trước`;
    return new Date(date).toLocaleDateString('vi-VN');
  };

  const visibleNotifications = notifications.filter((n) => !isEquipmentInternalAlert(n));

  const filtered = visibleNotifications.filter(n => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.is_read && !n.read;
    return n.type === filter;
  });

  const unreadCount = visibleNotifications.filter(n => !n.is_read && !n.read).length;

  const toggleExpand = (id) => {
    setExpandedId(prev => prev === id ? null : id);
    markAsRead(id);
  };

  if (loading) return <div className="portal-page"><div className="portal-page__loading">Đang tải thông báo...</div></div>;

  return (
    <div className="portal-page">
      <div className="portal-page__header">
        <div>
          <h2 className="portal-page__title">
            Thông báo
            {unreadCount > 0 && <span className="portal-page__badge-count">{unreadCount}</span>}
          </h2>
          <p className="portal-page__subtitle">Cập nhật thông tin từ hệ thống và đơn vị</p>
        </div>
        <div className="portal-page__actions">
          {unreadCount > 0 && (
            <button className="portal-page__btn portal-page__btn--secondary" onClick={markAllRead}>
              <Icon name="approve" size={14} /> Đánh dấu tất cả đã đọc
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="portal-page__stat-row">
        <div className="portal-page__mini-stat portal-page__mini-stat--primary">
          <span className="portal-page__mini-stat-value">{visibleNotifications.length}</span>
          <span className="portal-page__mini-stat-label">Tổng thông báo</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--danger">
          <span className="portal-page__mini-stat-value">{unreadCount}</span>
          <span className="portal-page__mini-stat-label">Chưa đọc</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--success">
          <span className="portal-page__mini-stat-value">{Math.max(visibleNotifications.length - unreadCount, 0)}</span>
          <span className="portal-page__mini-stat-label">Đã đọc</span>
        </div>
      </div>

      {/* Filters */}
      <div className="portal-page__filter-row">
        {[
          { v: 'all', l: 'Tất cả' },
          { v: 'unread', l: `Chưa đọc (${unreadCount})` },
          { v: 'huan_luyen', l: 'Huấn luyện' },
          { v: 'he_thong', l: 'Hệ thống' },
          { v: 'announcement', l: 'Thông báo' },
        ].map(f => (
          <button key={f.v} className={`portal-page__filter-btn ${filter === f.v ? 'is-active' : ''}`} onClick={() => setFilter(f.v)}>{f.l}</button>
        ))}
      </div>

      {/* Notification Cards */}
      <div className="portal-page__section">
        {filtered.length === 0 ? (
          <div className="portal-page__empty-state"><p>Không có thông báo nào.</p></div>
        ) : (
          <div className="pn-card-list">
            {filtered.map((n, i) => {
              const isRead = n.is_read || n.read;
              const nId = n.notification_id || n.id || i;
              const tm = TYPE_MAP[n.type] || { icon: 'notifications', cls: 'default', label: n.type || 'Khác' };
              const isExpanded = expandedId === nId;
              return (
                <div key={nId} className={`pn-card ${!isRead ? 'pn-card--unread' : ''} ${isExpanded ? 'pn-card--expanded' : ''}`}
                  onClick={() => toggleExpand(nId)}>
                  <div className="pn-card__icon-wrap">
                    <div className={`pn-card__icon pn-card__icon--${tm.cls}`}>
                      <Icon name={tm.icon} size={18} />
                    </div>
                    {!isRead && <span className="pn-card__unread-dot" />}
                  </div>
                  <div className="pn-card__body">
                    <div className="pn-card__top">
                      <h4 className="pn-card__title">{n.title || 'Thông báo'}</h4>
                      <span className="pn-card__time">{timeAgo(n.created_at || n.date)}</span>
                    </div>
                    <p className={`pn-card__text ${isExpanded ? '' : 'pn-card__text--truncate'}`}>{n.message || n.content || '—'}</p>
                    <div className="pn-card__footer">
                      <span className={`portal-page__badge portal-page__badge--${tm.cls}`}>{tm.label}</span>
                      {n.priority && <span className={`portal-page__badge portal-page__badge--${n.priority === 'high' ? 'danger' : n.priority === 'medium' ? 'warning' : 'default'}`}>{n.priority === 'high' ? 'Ưu tiên cao' : n.priority === 'medium' ? 'Trung bình' : 'Thường'}</span>}
                      {n.sender && <span className="pn-card__sender">Từ: {n.sender}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default PortalNotificationsPage;
