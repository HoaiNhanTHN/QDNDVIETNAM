import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { emitNotificationMutated } from '../../utils/notificationEvents.js';
import ViDatePicker from '../../components/ViDatePicker.jsx';
import './NotificationsPage.css';

const typeOptions = [
  { value: 'he_thong', label: 'Cảnh báo hệ thống' },
  { value: 'contact', label: 'Liên hệ công khai' },
  { value: 'bao_duong', label: 'Bảo trì - Trang bị' },
  { value: 'huan_luyen', label: 'Lịch huấn luyện' }
];

const targetOptions = [
  { value: 'global', label: 'Toàn bộ lực lượng' },
  { value: 'unit', label: 'Theo đơn vị' },
  { value: 'soldier', label: 'Theo quân nhân' },
  { value: 'equipment', label: 'Theo trang bị' },
  { value: 'public_contact', label: 'Liên hệ từ trang công khai' }
];

const channelOptions = [
  { value: 'in-app', label: 'Trong hệ thống' },
  { value: 'email', label: 'Email cảnh báo' },
  { value: 'web-form', label: 'Form liên hệ công khai' }
];

const statusLabel = {
  pending: 'Chờ gửi',
  sent: 'Đã phát',
  acknowledged: 'Đã xác nhận'
};

const statusTone = {
  pending: 'pending',
  sent: 'sent',
  acknowledged: 'done'
};

const HeroIcons = {
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  download: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>,
  total: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16v16H4z"/><path d="M9 9h6"/><path d="M9 12h6"/><path d="M9 15h4"/></svg>,
  pending: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  maintenance: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 1 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/></svg>,
  training: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 10-10-5L2 10l10 5 10-5z"/><path d="m6 12 6 3 6-3"/><path d="M2 17l10 5 10-5"/></svg>,
  reply: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>
};

const typeTone = {
  bao_duong: 'maintenance',
  huan_luyen: 'training',
  contact: 'contact',
  he_thong: 'system'
};

function extractContactEmail(notification) {
  const ref = String(notification?.target_ref || '').trim();
  if (ref.toLowerCase().startsWith('contact-email:')) {
    return ref.slice('contact-email:'.length).trim().toLowerCase();
  }
  const match = String(notification?.message || '').match(/(^|\n)Email:\s*([^\s\n]+)/i);
  return match?.[2] ? String(match[2]).trim().toLowerCase() : '';
}

function formatTimeAgo(input) {
  if (!input) return 'Vừa tạo';
  const date = new Date(input);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffMinutes = Math.round(diffMs / 60000);
  const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });
  if (Math.abs(diffMinutes) < 60) {
    return rtf.format(diffMinutes, 'minute');
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return rtf.format(diffHours, 'hour');
  }
  const diffDays = Math.round(diffHours / 24);
  return rtf.format(diffDays, 'day');
}

function NotificationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'commander' || user?.role === 'system_admin';

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [filter, setFilter] = useState('all');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [replyingId, setReplyingId] = useState('');
  const [pendingReply, setPendingReply] = useState(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [replyForm, setReplyForm] = useState({ subject: '', message: '' });
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'he_thong',
    target_type: 'global',
    channel: 'in-app',
    due_date: '',
    target_ref: ''
  });

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await api.support.notifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      setFetchError(error.message || 'Không thể tải danh sách thông báo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // realtime refresh hook
  useEffect(() => {
    const onRefresh = (e) => { fetchNotifications(); };
    window.addEventListener('refresh:notifications', onRefresh);
    return () => window.removeEventListener('refresh:notifications', onRefresh);
  }, [fetchNotifications]);

  const summary = useMemo(() => {
    const total = notifications.length;
    const pending = notifications.filter((item) => item.status !== 'acknowledged').length;
    const maintenance = notifications.filter((item) => item.type === 'bao_duong').length;
    const training = notifications.filter((item) => item.type === 'huan_luyen').length;
    const contact = notifications.filter((item) => item.type === 'contact' || item.target_type === 'public_contact').length;
    return { total, pending, maintenance, training, contact };
  }, [notifications]);

  const isCriticalNotification = useCallback((item) => {
    const haystack = `${item?.title || ''} ${item?.message || ''}`.toLowerCase();
    const hasUrgentKeyword = /(khẩn|ngay lập tức|ưu tiên|critical|khẩn cấp|lỗi nghiêm trọng)/.test(haystack);
    return hasUrgentKeyword || (item?.status === 'pending' && item?.type === 'bao_duong');
  }, []);

  const filterCounts = useMemo(() => {
    const acknowledged = notifications.filter((item) => item.status === 'acknowledged').length;
    const maintenance = notifications.filter((item) => item.type === 'bao_duong').length;
    const training = notifications.filter((item) => item.type === 'huan_luyen').length;
    const contact = notifications.filter((item) => item.type === 'contact' || item.target_type === 'public_contact').length;
    const critical = notifications.filter((item) => isCriticalNotification(item)).length;
    return {
      all: notifications.length,
      bao_duong: maintenance,
      huan_luyen: training,
      contact,
      acknowledged,
      critical
    };
  }, [notifications, isCriticalNotification]);

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'critical') {
      return notifications.filter((item) => isCriticalNotification(item));
    }
    if (filter === 'acknowledged') {
      return notifications.filter((item) => item.status === 'acknowledged');
    }
    if (filter === 'contact') {
      return notifications.filter((item) => item.type === 'contact' || item.target_type === 'public_contact');
    }
    return notifications.filter((item) => item.type === filter);
  }, [notifications, filter, isCriticalNotification]);

  const openReplyModal = (item) => {
    const defaultSubject = String(item?.title || '').replace(/^Liên hệ công khai:\s*/i, '').trim();
    setReplyForm({
      subject: defaultSubject ? `Phản hồi: ${defaultSubject}` : 'Phản hồi liên hệ',
      message: ''
    });
    setPendingReply(item);
    setFormError('');
    setFormSuccess('');
  };

  const submitReply = async () => {
    if (!canManage || !pendingReply) return;

    const subject = String(replyForm.subject || '').trim();
    const message = String(replyForm.message || '').trim();
    if (!message) {
      setFormError('Vui lòng nhập nội dung phản hồi email.');
      return;
    }

    setReplyingId(pendingReply.notification_id);
    setFormError('');
    try {
      const result = await api.support.replyContactNotification(pendingReply.notification_id, {
        subject,
        message
      });
      await fetchNotifications();
      emitNotificationMutated();
      setPendingReply(null);
      const sentTo = result?.recipient_email ? ` (${result.recipient_email})` : '';
      setFormSuccess(`Đã gửi phản hồi liên hệ${sentTo}.`);
      setTimeout(() => setFormSuccess(''), 3500);
    } catch (error) {
      setFormError(error.message || 'Không thể gửi phản hồi email.');
    } finally {
      setReplyingId('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canManage) {
      setFormError('Bạn cần quyền Chỉ huy hoặc Quản trị để tạo thông báo.');
      return;
    }
    if (!formData.title.trim() || !formData.message.trim()) {
      setFormError('Vui lòng điền đầy đủ tiêu đề và nội dung.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    setFormSuccess('');
    try {
      await api.support.createNotification({
        ...formData,
        due_date: formData.due_date || null,
        target_ref: formData.target_ref || null
      });
      setFormSuccess('Đã tạo thông báo mới.');
      setFormData({
        title: '',
        message: '',
        type: 'he_thong',
        target_type: 'global',
        channel: 'in-app',
        due_date: '',
        target_ref: ''
      });
      await fetchNotifications();
      emitNotificationMutated();
      setTimeout(() => setFormSuccess(''), 3000);
    } catch (error) {
      setFormError(error.message || 'Không thể tạo thông báo mới.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (notificationId) => {
    if (!canManage) return;
    try {
      await api.support.updateNotification(notificationId, { status: 'acknowledged' });
      await fetchNotifications();
      emitNotificationMutated();
    } catch (error) {
      setFetchError(error.message || 'Không thể cập nhật trạng thái.');
    }
  };

  const confirmDeleteNotification = async () => {
    if (!canManage || !pendingDelete) return;
    const notificationId = pendingDelete.notification_id;
    setDeletingId(notificationId);
    setFetchError('');
    try {
      await api.support.deleteNotification(notificationId);
      await fetchNotifications();
      emitNotificationMutated();
      setPendingDelete(null);
    } catch (error) {
      setFetchError(error.message || 'Không thể xóa thông báo.');
    } finally {
      setDeletingId('');
    }
  };

  const handleDeleteAllNotifications = async () => {
    if (!canManage) return;
    if (!notifications.length) {
      setFormError('Hiện không có thông báo để xóa.');
      return;
    }

    const confirmed = window.confirm(`Bạn có chắc muốn xóa toàn bộ ${notifications.length} thông báo?`);
    if (!confirmed) return;

    setClearingAll(true);
    setFetchError('');
    try {
      await api.support.deleteAllNotifications();
      await fetchNotifications();
      emitNotificationMutated();
      setFormSuccess('Đã xóa toàn bộ thông báo.');
      setTimeout(() => setFormSuccess(''), 3000);
    } catch (error) {
      setFetchError(error.message || 'Không thể xóa toàn bộ thông báo.');
    } finally {
      setClearingAll(false);
    }
  };

  const exportNotificationsExcel = () => {
    const headers = ['Tiêu đề', 'Nội dung', 'Nhóm', 'Trạng thái', 'Đích', 'Kênh', 'Ngày tạo', 'Hạn xử lý'];
    const rows = notifications.map((item) => [
      item.title || '',
      item.message || '',
      typeOptions.find((opt) => opt.value === item.type)?.label || 'Thông báo khác',
      statusLabel[item.status] || 'Đang xử lý',
      targetOptions.find((opt) => opt.value === item.target_type)?.label || 'Toàn hệ thống',
      channelOptions.find((opt) => opt.value === item.channel)?.label || 'Trong hệ thống',
      item.created_at ? new Date(item.created_at).toLocaleString('vi-VN') : '',
      item.due_date || ''
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `thong_bao_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="notif-center">
      <header className="notif-center__hero">
        <div className="notif-center__hero-left">
          <div className="notif-center__logo">{HeroIcons.bell}</div>
          <div className="notif-center__hero-copy">
            <h1>Thông báo chiến thuật</h1>
            <span>Theo dõi các cảnh báo bảo trì, huấn luyện và cập nhật hệ thống.</span>
          </div>
        </div>
        <div className="notif-center__hero-actions">
          <button className="notif-btn ghost notif-btn--export" type="button" onClick={exportNotificationsExcel} title="Xuất Excel">
            {HeroIcons.download}
            <span>Xuất Excel</span>
          </button>
        </div>
      </header>

      <section className="notif-center__stats">
        <article className="notif-center__stat-card notif-center__stat-card--blue">
          <div className="notif-center__stat-icon">{HeroIcons.total}</div>
          <div className="notif-center__stat-info">
            <strong>{summary.total}</strong>
            <p>Thông báo đã phát hành</p>
          </div>
        </article>
        <article className="notif-center__stat-card notif-center__stat-card--green">
          <div className="notif-center__stat-icon">{HeroIcons.pending}</div>
          <div className="notif-center__stat-info">
            <strong>{summary.pending}</strong>
            <p>Chưa xác nhận</p>
          </div>
        </article>
        <article className="notif-center__stat-card notif-center__stat-card--amber">
          <div className="notif-center__stat-icon">{HeroIcons.maintenance}</div>
          <div className="notif-center__stat-info">
            <strong>{summary.maintenance}</strong>
            <p>Cảnh báo trang bị</p>
          </div>
        </article>
        <article className="notif-center__stat-card notif-center__stat-card--red">
          <div className="notif-center__stat-icon">{HeroIcons.training}</div>
          <div className="notif-center__stat-info">
            <strong>{summary.training}</strong>
            <p>Lịch & yêu cầu</p>
          </div>
        </article>
      </section>

      <div className="notif-center__grid">
        <section className="notif-stream">
          <header className="notif-stream__header">
            <div>
              <h2>Dòng sự kiện</h2>
              <p>Thông báo mới nhất trong 72 giờ</p>
            </div>
            <div className="notif-stream__filters">
              <button type="button" className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>
                Tất cả <span>{filterCounts.all}</span>
              </button>
              <button type="button" className={filter === 'bao_duong' ? 'is-active' : ''} onClick={() => setFilter('bao_duong')}>
                Bảo trì <span>{filterCounts.bao_duong}</span>
              </button>
              <button type="button" className={filter === 'huan_luyen' ? 'is-active' : ''} onClick={() => setFilter('huan_luyen')}>
                Huấn luyện <span>{filterCounts.huan_luyen}</span>
              </button>
              <button type="button" className={filter === 'contact' ? 'is-active' : ''} onClick={() => setFilter('contact')}>
                Liên hệ <span>{filterCounts.contact}</span>
              </button>
              <button type="button" className={filter === 'acknowledged' ? 'is-active' : ''} onClick={() => setFilter('acknowledged')}>
                Đã chốt <span>{filterCounts.acknowledged}</span>
              </button>
              <button type="button" className={filter === 'critical' ? 'is-active' : ''} onClick={() => setFilter('critical')}>
                Khẩn cấp <span>{filterCounts.critical}</span>
              </button>
            </div>
          </header>

          {fetchError && <div className="notif-stream__error">{fetchError}</div>}
          {loading && <div className="notif-stream__loading">Đang tải thông báo...</div>}

          {!loading && filteredNotifications.length === 0 && (
            <div className="notif-empty">
              <p>Chưa có thông báo phù hợp bộ lọc.</p>
              {canManage && (
                <button type="button" onClick={() => setFilter('all')}>
                  Hiển thị tất cả
                </button>
              )}
            </div>
          )}

          <div className="notif-stream__list">
            {filteredNotifications.map((item) => (
              <article key={item.notification_id} className={`notif-card notif-card--${item.type} ${isCriticalNotification(item) ? 'notif-card--critical' : ''}`}>
                <div className="notif-card__top">
                  <span className={`notif-card__type notif-card__type--${typeTone[item.type] || 'system'}`}>
                    {typeOptions.find((opt) => opt.value === item.type)?.label || 'Thông báo khác'}
                  </span>
                  <span className={`notif-card__status notif-card__status--${statusTone[item.status] || 'pending'}`}>
                    {statusLabel[item.status] || 'Đang xử lý'}
                  </span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.message}</p>
                <div className="notif-card__tags">
                  <span className={`notif-card__tag notif-card__tag--${typeTone[item.type] || 'system'}`}>
                    {item.type === 'bao_duong' ? 'Bảo trì' : item.type === 'huan_luyen' ? 'Huấn luyện' : item.type === 'contact' ? 'Liên hệ' : 'Hệ thống'}
                  </span>
                  {item.status === 'acknowledged' && <span className="notif-card__tag notif-card__tag--done">Đã chốt</span>}
                  {isCriticalNotification(item) && <span className="notif-card__tag notif-card__tag--critical">Khẩn cấp</span>}
                </div>
                <div className="notif-card__meta">
                  <span>Đích: {targetOptions.find((opt) => opt.value === item.target_type)?.label || 'Toàn hệ thống'}</span>
                  <span>Kênh: {channelOptions.find((opt) => opt.value === item.channel)?.label || 'Trong hệ thống'}</span>
                  {(item.type === 'contact' || item.target_type === 'public_contact') && extractContactEmail(item) && (
                    <span>Email người gửi: {extractContactEmail(item)}</span>
                  )}
                  <span>{formatTimeAgo(item.created_at)}</span>
                </div>
                {(item.due_date || (item.target_ref && !String(item.target_ref).toLowerCase().startsWith('contact-email:'))) && (
                  <div className="notif-card__details">
                    {item.due_date && <div>Hạn xử lý: <strong>{item.due_date}</strong></div>}
                    {item.target_ref && !String(item.target_ref).toLowerCase().startsWith('contact-email:') && (
                      <button type="button" onClick={() => navigate(item.target_ref)}>
                        Điều hướng đến khu vực liên quan →
                      </button>
                    )}
                  </div>
                )}
                {canManage && (
                  <footer>
                    {(item.type === 'contact' || item.target_type === 'public_contact') && extractContactEmail(item) && (
                      <button type="button" onClick={() => openReplyModal(item)}>
                        {HeroIcons.reply}
                        Phản hồi email
                      </button>
                    )}
                    {item.status !== 'acknowledged' && (
                      <button type="button" onClick={() => handleStatusChange(item.notification_id)}>
                        {HeroIcons.check}
                        Đánh dấu đã hoàn tất
                      </button>
                    )}
                    <button
                      type="button"
                      className="notif-card__delete"
                      onClick={() => setPendingDelete(item)}
                    >
                      {HeroIcons.trash}
                      Xóa thông báo
                    </button>
                  </footer>
                )}
              </article>
            ))}
          </div>

          {canManage && (
            <div className="notif-stream__danger-wrap">
              <button
                className="notif-btn ghost notif-btn--danger notif-stream__danger-btn"
                type="button"
                onClick={handleDeleteAllNotifications}
                disabled={clearingAll || deletingId !== ''}
                title="Xóa tất cả thông báo"
              >
                {HeroIcons.trash}
                <span>{clearingAll ? 'Đang xóa...' : 'Xóa tất cả thông báo'}</span>
              </button>
            </div>
          )}
        </section>

        <section className="notif-composer">
          <header>
            <h2>Tạo thông báo mới</h2>
            <p>Phát hành cảnh báo đến các đơn vị với SLA rõ ràng.</p>
          </header>
          {!canManage && (
            <div className="notif-composer__lock">
              <p>Bạn không có quyền tạo thông báo. Vui lòng liên hệ quản trị viên.</p>
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <label>
              <span>Tiêu đề</span>
              <input
                type="text"
                value={formData.title}
                onChange={(event) => setFormData({ ...formData, title: event.target.value })}
                placeholder="Ví dụ: Kích hoạt chế độ bảo trì xe thiết giáp"
              />
            </label>
            <label>
              <span>Nội dung</span>
              <textarea
                rows="4"
                value={formData.message}
                onChange={(event) => setFormData({ ...formData, message: event.target.value })}
                placeholder="Mô tả hành động cần triển khai, mốc thời gian và người phụ trách"
              />
            </label>
            <div className="notif-composer__row">
              <label>
                <span>Nhóm thông báo</span>
                <select value={formData.type} onChange={(event) => setFormData({ ...formData, type: event.target.value })}>
                  {typeOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Phạm vi</span>
                <select value={formData.target_type} onChange={(event) => setFormData({ ...formData, target_type: event.target.value })}>
                  {targetOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="notif-composer__row">
              <label>
                <span>Kênh phát</span>
                <select value={formData.channel} onChange={(event) => setFormData({ ...formData, channel: event.target.value })}>
                  {channelOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Hạn xử lý</span>
                <ViDatePicker
                  value={formData.due_date}
                  onChange={(event) => setFormData({ ...formData, due_date: event.target.value })}
                />
              </label>
            </div>
            <label>
              <span>Liên kết điều hướng (tuỳ chọn)</span>
              <input
                type="text"
                value={formData.target_ref}
                onChange={(event) => setFormData({ ...formData, target_ref: event.target.value })}
                placeholder="/admin/equipment hoặc ID mục tiêu"
              />
            </label>
            {formError && <p className="notif-form__error">{formError}</p>}
            {formSuccess && <p className="notif-form__success">{formSuccess}</p>}
            <button type="submit" disabled={submitting || !canManage}>
              {submitting ? 'Đang phát hành...' : 'Phát hành thông báo'}
            </button>
          </form>
        </section>
      </div>

      {pendingDelete && (
        <div className="notif-modal">
          <div className="notif-modal__card">
            <h3>Xóa thông báo?</h3>
            <p>
              Bạn sắp xóa thông báo "{pendingDelete.title}". Hành động này không thể hoàn tác.
            </p>
            <div className="notif-modal__actions">
              <button
                type="button"
                className="notif-modal__btn notif-modal__btn--danger"
                onClick={confirmDeleteNotification}
                disabled={deletingId === pendingDelete.notification_id}
              >
                {deletingId === pendingDelete.notification_id ? 'Đang xóa...' : 'Xóa ngay'}
              </button>
              <button
                type="button"
                className="notif-modal__btn"
                onClick={() => setPendingDelete(null)}
                disabled={deletingId === pendingDelete.notification_id}
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingReply && (
        <div className="notif-modal">
          <div className="notif-modal__card">
            <h3>Phản hồi liên hệ qua email</h3>
            <p>
              Người nhận: <strong>{extractContactEmail(pendingReply) || 'Không xác định'}</strong>
            </p>
            <div className="notif-reply-form">
              <label>
                <span>Tiêu đề email</span>
                <input
                  type="text"
                  value={replyForm.subject}
                  onChange={(event) => setReplyForm((prev) => ({ ...prev, subject: event.target.value }))}
                  placeholder="Phản hồi liên hệ"
                />
              </label>
              <label>
                <span>Nội dung phản hồi</span>
                <textarea
                  rows="5"
                  value={replyForm.message}
                  onChange={(event) => setReplyForm((prev) => ({ ...prev, message: event.target.value }))}
                  placeholder="Nhập nội dung phản hồi gửi đến người dùng..."
                />
              </label>
            </div>
            <div className="notif-modal__actions">
              <button
                type="button"
                className="notif-modal__btn notif-modal__btn--danger"
                onClick={submitReply}
                disabled={replyingId === pendingReply.notification_id}
              >
                {replyingId === pendingReply.notification_id ? 'Đang gửi...' : 'Gửi phản hồi'}
              </button>
              <button
                type="button"
                className="notif-modal__btn"
                onClick={() => setPendingReply(null)}
                disabled={replyingId === pendingReply.notification_id}
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
