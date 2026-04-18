import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import './PortalPages.css';
import { Icon, PortalIcons } from './portalIcons.jsx';

const REQUEST_TYPE_CONFIG = [
  { value: 'transfer', label: 'Điều chuyển', icon: 'transfer', color: 'info', desc: 'Chuyển đơn vị công tác' },
  { value: 'leave', label: 'Nghỉ phép', icon: 'leave', color: 'warning', desc: 'Xin nghỉ phép có thời hạn' },
  { value: 'promotion', label: 'Thăng cấp', icon: 'promotion', color: 'success', desc: 'Đề xuất thăng cấp bậc' },
  { value: 'training', label: 'Huấn luyện', icon: 'training', color: 'primary', desc: 'Cử đi huấn luyện' },
];

function PortalRequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [newRequest, setNewRequest] = useState({
    type: 'transfer',
    soldier_name: user?.full_name || '',
    from_unit: user?.unit || '',
    to_unit: '',
    reason: '',
    duration: '',
    training_type: '',
  });

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await api.personnelRequests.list();
      const allRequests = Array.isArray(data) ? data : [];
      const ownRequests = allRequests.filter((r) => {
        const owner = String(r.soldier_name || '').trim().toLowerCase();
        return !user?.full_name || owner === String(user.full_name).trim().toLowerCase();
      });
      setRequests(ownRequests);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newRequest.soldier_name.trim() || !newRequest.reason.trim()) {
      setToast({ type: 'error', message: 'Vui lòng điền đầy đủ thông tin bắt buộc.' });
      return;
    }
    try {
      const created = await api.personnelRequests.create(newRequest);
      setRequests(prev => [...prev, created]);
      setNewRequest({
        type: 'transfer',
        soldier_name: user?.full_name || '',
        from_unit: user?.unit || '',
        to_unit: '', reason: '', duration: '', training_type: '',
      });
      setShowModal(false);
      setToast({ type: 'success', message: 'Tạo yêu cầu thành công!' });
    } catch {
      setToast({ type: 'error', message: 'Tạo yêu cầu thất bại.' });
    }
  };

  const handleDelete = async (req) => {
    if (!window.confirm(`Xóa yêu cầu này?`)) return;
    try {
      await api.personnelRequests.remove(req.request_id || req.id);
      setRequests(prev => prev.filter(r => (r.request_id || r.id) !== (req.request_id || req.id)));
      setToast({ type: 'success', message: 'Đã xóa yêu cầu.' });
    } catch {
      setToast({ type: 'error', message: 'Xóa thất bại.' });
    }
  };

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN') : '—';

  const filtered = requests.filter(r => filter === 'all' || r.status === filter);

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length,
  };

  if (loading) return <div className="portal-page"><div className="portal-page__loading">Đang tải yêu cầu...</div></div>;

  return (
    <div className="portal-page">
      {toast && <div className={`portal-page__toast portal-page__toast--${toast.type}`}>{toast.message}</div>}

      {/* Toolbar */}
      <div className="pp-req-toolbar">
        <div className="pp-req-filter-tabs">
          {[
            { id: 'all', label: 'Tất cả', count: stats.total },
            { id: 'pending', label: 'Chờ duyệt', count: stats.pending },
            { id: 'approved', label: 'Đã duyệt', count: stats.approved },
            { id: 'rejected', label: 'Từ chối', count: stats.rejected },
          ].map(tab => (
            <button
              key={tab.id}
              className={`pp-req-filter-tab ${filter === tab.id ? 'active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
              <span className="pp-req-filter-count">{tab.count}</span>
            </button>
          ))}
        </div>
        <button className="pp-req-create-btn" onClick={() => setShowModal(true)}>
          <Icon name="plus" size={16} />
          Tạo yêu cầu
        </button>
      </div>

      {/* Request Cards */}
      {filtered.length === 0 ? (
        <div className="portal-page__empty-state"><p>Chưa có yêu cầu nào.</p></div>
      ) : (
        <div className="pp-req-cards">
          {filtered.map((req) => (
            <div key={req.request_id || req.id} className={`pp-req-card pp-req-card--${req.status || 'pending'}`}>
              <div className="pp-req-card-header">
                <span className={`pp-req-type pp-req-type--${req.type}`}>
                  {req.type === 'transfer' && 'Điều chuyển'}
                  {req.type === 'leave' && 'Nghỉ phép'}
                  {req.type === 'promotion' && 'Thăng cấp'}
                  {req.type === 'training' && 'Huấn luyện'}
                  {!['transfer', 'leave', 'promotion', 'training'].includes(req.type) && (req.type || 'Khác')}
                </span>
                <span className={`pp-req-status pp-req-status--${req.status === 'pending' ? 'warning' : req.status === 'approved' ? 'success' : 'danger'}`}>
                  {req.status === 'pending' && 'Chờ duyệt'}
                  {req.status === 'approved' && 'Đã duyệt'}
                  {req.status === 'rejected' && 'Từ chối'}
                  {!['pending', 'approved', 'rejected'].includes(req.status) && (req.status || '—')}
                </span>
              </div>
              <div className="pp-req-card-body">
                <h4>{req.soldier_name || req.title || '—'}</h4>
                <p className="pp-req-card-unit">{req.from_unit || '—'}</p>
                {req.type === 'transfer' && req.to_unit && <p>Chuyển đến: <strong>{req.to_unit}</strong></p>}
                {req.type === 'leave' && req.duration && <p>Thời gian: <strong>{req.duration}</strong></p>}
                {req.type === 'promotion' && <p>Thăng cấp: <strong>{req.current_rank} → {req.new_rank}</strong></p>}
                {req.type === 'training' && req.training_type && <p>Loại: <strong>{req.training_type}</strong></p>}
                {req.reason && <p className="pp-req-card-reason">{req.reason}</p>}
                {req.content && !req.reason && <p className="pp-req-card-reason">{req.content}</p>}
              </div>
              <div className="pp-req-card-footer">
                <span className="pp-req-card-date">{formatDate(req.created_at)}</span>
                {req.status === 'pending' && (
                  <button className="pp-req-delete-btn" onClick={() => handleDelete(req)} title="Xóa yêu cầu">
                    <Icon name="trash" size={14} />
                    Xóa
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="pp-req-overlay" onClick={() => setShowModal(false)}>
          <div className="pp-req-modal" onClick={e => e.stopPropagation()}>
            <div className="pp-req-modal-header">
              <div className="pp-req-modal-header-icon">
                <Icon name="requests" size={22} />
              </div>
              <div className="pp-req-modal-header-text">
                <h3>Tạo yêu cầu mới</h3>
                <p>Điều chuyển, nghỉ phép, thăng cấp, huấn luyện...</p>
              </div>
              <button className="pp-req-modal-close" onClick={() => setShowModal(false)}>
                <Icon name="x" size={18} />
              </button>
            </div>
            <form className="pp-req-modal-body" onSubmit={handleSubmit}>
              {/* Type Selector */}
              <div className="pp-req-form-section">
                <div className="pp-req-form-section-title">
                  <Icon name="requests" size={16} />
                  <span>Loại yêu cầu</span>
                </div>
                <div className="pp-req-type-selector">
                  {REQUEST_TYPE_CONFIG.map(type => (
                    <button
                      key={type.value}
                      type="button"
                      className={`pp-req-type-btn pp-req-type-btn--${type.color} ${newRequest.type === type.value ? 'active' : ''}`}
                      onClick={() => setNewRequest(prev => ({ ...prev, type: type.value }))}
                    >
                      <span className="pp-req-type-btn-icon">
                        {PortalIcons[type.icon] || PortalIcons.requests}
                      </span>
                      <span className="pp-req-type-btn-label">{type.label}</span>
                      <span className="pp-req-type-btn-desc">{type.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Info */}
              <div className="pp-req-form-section">
                <div className="pp-req-form-section-title">
                  <Icon name="profile" size={16} />
                  <span>Thông tin</span>
                </div>
                <div className="pp-req-form-grid">
                  <div className="pp-req-form-group">
                    <label>Họ tên <span className="pp-req-required">*</span></label>
                    <input
                      type="text"
                      value={newRequest.soldier_name}
                      onChange={e => setNewRequest(prev => ({ ...prev, soldier_name: e.target.value }))}
                      placeholder="Nhập họ tên..."
                      required
                    />
                  </div>
                  <div className="pp-req-form-group">
                    <label>Đơn vị hiện tại</label>
                    <input
                      type="text"
                      value={newRequest.from_unit}
                      onChange={e => setNewRequest(prev => ({ ...prev, from_unit: e.target.value }))}
                      placeholder="Đơn vị..."
                    />
                  </div>
                  {newRequest.type === 'transfer' && (
                    <div className="pp-req-form-group">
                      <label>Đơn vị chuyển đến <span className="pp-req-required">*</span></label>
                      <input
                        type="text"
                        value={newRequest.to_unit}
                        onChange={e => setNewRequest(prev => ({ ...prev, to_unit: e.target.value }))}
                        placeholder="Đơn vị đích..."
                        required
                      />
                    </div>
                  )}
                  {newRequest.type === 'leave' && (
                    <div className="pp-req-form-group">
                      <label>Thời gian nghỉ phép <span className="pp-req-required">*</span></label>
                      <select
                        value={newRequest.duration}
                        onChange={e => setNewRequest(prev => ({ ...prev, duration: e.target.value }))}
                        required
                      >
                        <option value="">-- Chọn thời gian --</option>
                        <option value="3 ngày">3 ngày</option>
                        <option value="5 ngày">5 ngày</option>
                        <option value="7 ngày">7 ngày</option>
                        <option value="10 ngày">10 ngày</option>
                        <option value="14 ngày">14 ngày</option>
                        <option value="30 ngày">30 ngày</option>
                      </select>
                    </div>
                  )}
                  {newRequest.type === 'training' && (
                    <div className="pp-req-form-group">
                      <label>Loại huấn luyện <span className="pp-req-required">*</span></label>
                      <input
                        type="text"
                        value={newRequest.training_type}
                        onChange={e => setNewRequest(prev => ({ ...prev, training_type: e.target.value }))}
                        placeholder="Ví dụ: Bắn súng, Chiến thuật..."
                        required
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Reason */}
              <div className="pp-req-form-section">
                <div className="pp-req-form-section-title">
                  <Icon name="update" size={16} />
                  <span>Lý do yêu cầu</span>
                </div>
                <div className="pp-req-form-group pp-req-form-group--full">
                  <label>Nội dung lý do <span className="pp-req-required">*</span></label>
                  <textarea
                    value={newRequest.reason}
                    onChange={e => setNewRequest(prev => ({ ...prev, reason: e.target.value }))}
                    placeholder="Trình bày chi tiết lý do..."
                    required
                    rows={4}
                  />
                </div>
              </div>

              <div className="pp-req-modal-actions">
                <button type="button" className="pp-req-btn-ghost" onClick={() => setShowModal(false)}>Huỷ bỏ</button>
                <button type="submit" className="pp-req-btn-primary">
                  <Icon name="plus" size={16} />
                  Tạo yêu cầu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PortalRequestsPage;
