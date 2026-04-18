import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api.js';
import ViDatePicker from '../../components/ViDatePicker.jsx';
import './SystemLogModule.css';

// SVG Icons
const Icons = {
  logs: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>,
  activity: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  info: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
  warning: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  error: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>,
  success: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
  debug: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>,
  user: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  login: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>,
  logout: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  database: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>,
  server: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>,
  shield: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  settings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  api: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>,
  filter: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  calendar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
  download: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  close: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  chevronLeft: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>,
  chevronRight: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
  terminal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>,
  pen: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>,
  copy: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  zap: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
};

// Log types configuration
const logTypes = [
  { id: 'all', name: 'Tất cả', icon: Icons.logs, color: '#0A5C36' },
  { id: 'info', name: 'Thông tin', icon: Icons.info, color: '#0A5C36' },
  { id: 'success', name: 'Thành công', icon: Icons.success, color: '#0A5C36' },
  { id: 'warning', name: 'Cảnh báo', icon: Icons.warning, color: '#D4B24C' },
  { id: 'error', name: 'Lỗi', icon: Icons.error, color: '#C62828' },
];

// Log domain categories (derived from audit action)
const logDomains = [
  { id: 'user', name: 'Người dùng', icon: Icons.user, color: '#6366f1' },
  { id: 'training', name: 'Huấn luyện', icon: Icons.activity, color: '#22c55e' },
  { id: 'duty', name: 'Lịch trực', icon: Icons.calendar, color: '#f59e0b' },
  { id: 'personnel', name: 'Nhân sự', icon: Icons.database, color: '#8b5cf6' },
  { id: 'payroll', name: 'Lương', icon: Icons.api, color: '#ec4899' },
  { id: 'calendar', name: 'Sự kiện', icon: Icons.clock, color: '#0ea5e9' },
  { id: 'system', name: 'Hệ thống', icon: Icons.settings, color: '#64748b' },
];

function deriveDomain(action) {
  if (!action) return 'system';
  const a = action.toLowerCase();
  if (a.startsWith('user.') || a.includes('login') || a.includes('logout') || a.includes('register')) return 'user';
  if (a.startsWith('training.')) return 'training';
  if (a.includes('duty')) return 'duty';
  if (a.startsWith('personnel_request.')) return 'personnel';
  if (a.startsWith('payroll.')) return 'payroll';
  if (a.startsWith('calendar_event.')) return 'calendar';
  return 'system';
}

function deriveLogType(action) {
  if (!action) return 'info';
  const a = action.toLowerCase();
  if (a.includes('delete') || a.includes('remove') || a.includes('fail')) return 'error';
  if (a.includes('create') || a.includes('register') || a.includes('sync') || a.includes('send')) return 'success';
  if (a.includes('logout')) return 'warning';
  return 'info';
}

function SystemLogModule() {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedType, setSelectedType] = useState('all');
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [viewModal, setViewModal] = useState(null);
  const [toast, setToast] = useState(null);
  const itemsPerPage = 10;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.system.auditLogs();
      const mapped = (data || []).map(log => ({
        id: log.event_id,
        timestamp: log.created_at,
        type: deriveLogType(log.action),
        domain: deriveDomain(log.action),
        user: log.actor_role || 'System',
        userId: log.actor_id || '—',
        action: log.action || '',
        message: log.detail || log.action || '',
        target: log.target || '',
        details: log.metadata || {},
      }));
      setLogs(mapped);
    } catch (err) {
      setError(err.message || 'Không thể tải nhật ký hệ thống');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  // Filter logs
  useEffect(() => {
    let result = [...logs];

    if (selectedType !== 'all') {
      result = result.filter(log => log.type === selectedType);
    }

    if (selectedDomain !== 'all') {
      result = result.filter(log => log.domain === selectedDomain);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(log =>
        log.message.toLowerCase().includes(query) ||
        log.user.toLowerCase().includes(query) ||
        log.action.toLowerCase().includes(query) ||
        log.target.toLowerCase().includes(query)
      );
    }

    if (dateRange.from) {
      result = result.filter(log => log.timestamp >= dateRange.from);
    }
    if (dateRange.to) {
      result = result.filter(log => log.timestamp <= dateRange.to + 'T23:59:59');
    }

    setFilteredLogs(result);
    setCurrentPage(1);
  }, [logs, selectedType, selectedDomain, searchQuery, dateRange]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const formatDateTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getTypeConfig = (type) => {
    return logTypes.find(t => t.id === type) || logTypes[1];
  };

  const getDomainConfig = (domain) => {
    return logDomains.find(d => d.id === domain) || logDomains[logDomains.length - 1];
  };

  const formatActionLabel = (action) => {
    if (!action) return 'Sự kiện hệ thống';
    return action
      .split('.')
      .map(part => part.replace(/_/g, ' '))
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' > ');
  };

  const formatMetadataValue = (value) => {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'object') return JSON.stringify(value, null, 2);
    return String(value);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Đã sao chép vào clipboard');
  };

  const exportLogs = () => {
    const data = JSON.stringify(filteredLogs, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `system_logs_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Xuất logs thành công');
  };

  const clearFilters = () => {
    setSelectedType('all');
    setSelectedDomain('all');
    setSearchQuery('');
    setDateRange({ from: '', to: '' });
  };

  // Stats
  const stats = {
    total: logs.length,
    errors: logs.filter(l => l.type === 'error').length,
    warnings: logs.filter(l => l.type === 'warning').length,
    today: logs.filter(l => {
      const today = new Date().toISOString().split('T')[0];
      return l.timestamp && l.timestamp.startsWith(today);
    }).length,
  };

  // Pagination
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const activeTypeConfig = viewModal ? getTypeConfig(viewModal.type) : null;
  const activeDomainConfig = viewModal ? getDomainConfig(viewModal.domain) : null;
  const metadataEntries = viewModal?.details ? Object.entries(viewModal.details) : [];

  if (loading) {
    return (
      <div className="slm">
        <div className="slm-loading">
          {Icons.refresh}
          <p>Đang tải nhật ký hệ thống...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="slm">
        <div className="slm-error">
          {Icons.error}
          <p>{error}</p>
          <button className="slm-btn primary" onClick={fetchLogs}>Thử lại</button>
        </div>
      </div>
    );
  }

  return (
    <div className="slm">
      {toast && <div className={`slm-toast ${toast.type}`}>{toast.message}</div>}

      {/* Header */}
      <header className="slm-header">
        <div className="slm-header-left">
          <div className="slm-logo">{Icons.pen}</div>
          <div>
            <h1>Nhật Ký Hệ Thống</h1>
            <span>Theo dõi sự kiện, truy vết thao tác và cảnh báo vận hành</span>
          </div>
        </div>
        <div className="slm-header-actions">
          <button className="slm-btn ghost" onClick={fetchLogs}>
            {Icons.refresh}
            <span>Làm mới</span>
          </button>
          <button className="slm-btn primary" onClick={exportLogs}>
            {Icons.download}
            <span>Xuất Logs</span>
          </button>
        </div>
      </header>

      {/* Stats */}
      <div className="slm-stats">
        <div className="slm-stat blue">
          <div className="slm-stat-icon">{Icons.logs}</div>
          <div className="slm-stat-info">
            <span className="slm-stat-num">{stats.total}</span>
            <span className="slm-stat-label">Tổng bản ghi</span>
          </div>
        </div>
        <div className="slm-stat red">
          <div className="slm-stat-icon">{Icons.error}</div>
          <div className="slm-stat-info">
            <span className="slm-stat-num">{stats.errors}</span>
            <span className="slm-stat-label">Lỗi</span>
          </div>
        </div>
        <div className="slm-stat amber">
          <div className="slm-stat-icon">{Icons.warning}</div>
          <div className="slm-stat-info">
            <span className="slm-stat-num">{stats.warnings}</span>
            <span className="slm-stat-label">Cảnh báo</span>
          </div>
        </div>
        <div className="slm-stat green">
          <div className="slm-stat-icon">{Icons.clock}</div>
          <div className="slm-stat-info">
            <span className="slm-stat-num">{stats.today}</span>
            <span className="slm-stat-label">Hôm nay</span>
          </div>
        </div>
      </div>

      {/* Type Pills */}
      <div className="slm-types">
        {logTypes.map(type => (
          <button
            key={type.id}
            className={`slm-type-pill ${selectedType === type.id ? 'active' : ''}`}
            style={{ '--type-color': type.color }}
            onClick={() => setSelectedType(type.id)}
          >
            {type.icon}
            <span>{type.name}</span>
            {type.id !== 'all' && (
              <span className="slm-type-count">
                {logs.filter(l => l.type === type.id).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="slm-toolbar">
        <div className="slm-search">
          {Icons.search}
          <input
            type="text"
            placeholder="Tìm kiếm theo nội dung, người dùng, hành động..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="slm-filters">
          <select
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
          >
            <option value="all">Tất cả lĩnh vực</option>
            {logDomains.map(domain => (
              <option key={domain.id} value={domain.id}>{domain.name}</option>
            ))}
          </select>
          <div className="slm-date-filter">
            <ViDatePicker
              value={dateRange.from}
              onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
              placeholder="Từ ngày"
            />
            <span>—</span>
            <ViDatePicker
              value={dateRange.to}
              onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
              placeholder="Đến ngày"
            />
          </div>
          {(selectedType !== 'all' || selectedDomain !== 'all' || searchQuery || dateRange.from) && (
            <button className="slm-clear-btn" onClick={clearFilters}>
              {Icons.trash}
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>

      {/* Log Table */}
      <div className="slm-table-section">
        <div className="slm-table-header">
          <h3>
            {Icons.activity}
            Danh sách Logs
          </h3>
          <span>{filteredLogs.length} bản ghi</span>
        </div>

        <div className="slm-table-wrap">
          <table className="slm-table">
            <thead>
              <tr>
                <th style={{ width: '160px' }}>Thời gian</th>
                <th style={{ width: '100px' }}>Loại</th>
                <th style={{ width: '120px' }}>Lĩnh vực</th>
                <th style={{ width: '140px' }}>Người thực hiện</th>
                <th>Nội dung</th>
                <th style={{ width: '80px' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    <div className="slm-empty">
                      {Icons.logs}
                      <p>Không tìm thấy log nào</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map(log => {
                  const typeConfig = getTypeConfig(log.type);
                  const domainConfig = getDomainConfig(log.domain);
                  return (
                    <tr key={log.id} className={`slm-row-${log.type}`}>
                      <td>
                        <div className="slm-time-cell">
                          <span className="slm-time">{formatTime(log.timestamp)}</span>
                          <span className="slm-date">
                            {new Date(log.timestamp).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className="slm-type-badge"
                          style={{ '--badge-color': typeConfig.color }}
                        >
                          {typeConfig.icon}
                          {typeConfig.name}
                        </span>
                      </td>
                      <td>
                        <span className="slm-source-badge" style={{ '--domain-color': domainConfig.color }}>
                          {domainConfig.icon}
                          {domainConfig.name}
                        </span>
                      </td>
                      <td>
                        <div className="slm-user-cell">
                          <span className="slm-user-avatar">
                            {log.user === 'System' ? Icons.server : Icons.user}
                          </span>
                          <div>
                            <span className="slm-user-name">{log.user}</span>
                            <span className="slm-user-id" title={log.userId}>
                              {String(log.userId || '—').length > 12 ? String(log.userId || '—').slice(0, 8) + '…' : String(log.userId || '—')}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="slm-message-cell">
                          <span className="slm-action-tag">{log.action}</span>
                          <span className="slm-message">{log.message}</span>
                        </div>
                      </td>
                      <td>
                        <div className="slm-actions">
                          <button
                            className="slm-action view"
                            onClick={() => setViewModal(log)}
                            title="Xem chi tiết"
                          >
                            {Icons.eye}
                          </button>
                          <button
                            className="slm-action copy"
                            onClick={() => copyToClipboard(JSON.stringify(log, null, 2))}
                            title="Sao chép"
                          >
                            {Icons.copy}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="slm-pagination">
            <span>
              Hiển thị {(currentPage - 1) * itemsPerPage + 1}-
              {Math.min(currentPage * itemsPerPage, filteredLogs.length)} / {filteredLogs.length}
            </span>
            <div className="slm-pagination-btns">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
              >
                {Icons.chevronLeft}
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    className={currentPage === pageNum ? 'active' : ''}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => prev + 1)}
              >
                {Icons.chevronRight}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Modal */}
      {viewModal && (
        <div className="slm-modal-overlay" onClick={() => setViewModal(null)}>
          <div className="slm-modal slm-modal-lg slm-modal--detail" onClick={(e) => e.stopPropagation()}>
            <div className="slm-detail-hero" style={{ '--type-color': activeTypeConfig.color }}>
              <div className="slm-detail-hero-icon">{activeTypeConfig.icon}</div>
              <div className="slm-detail-hero-content">
                <div className="slm-detail-hero-tags">
                  <span className="slm-detail-type-chip">{activeTypeConfig.name}</span>
                  <span className="slm-detail-domain-chip" style={{ '--c': activeDomainConfig.color }}>
                    {activeDomainConfig.icon}
                    {activeDomainConfig.name}
                  </span>
                </div>
                <h3>{formatActionLabel(viewModal.action)}</h3>
                <p>{formatDateTime(viewModal.timestamp)}</p>
              </div>
              <button className="slm-modal-close slm-modal-close--hero" onClick={() => setViewModal(null)}>
                {Icons.close}
              </button>
            </div>

            <div className="slm-modal-body slm-detail-content">
              <div className="slm-detail-content-grid">
                <section className="slm-detail-card slm-detail-card--message">
                  <h4>{Icons.info} Tóm tắt sự kiện</h4>
                  <p className="slm-detail-message-text">{viewModal.message || 'Không có mô tả chi tiết.'}</p>
                  <div className="slm-detail-summary-grid">
                    <div className="slm-detail-summary-item">
                      <label>Người dùng</label>
                      <strong>{viewModal.user || 'System'}</strong>
                    </div>
                    <div className="slm-detail-summary-item">
                      <label>Đối tượng</label>
                      <strong className="slm-detail-mono">{viewModal.target || 'Không có'}</strong>
                    </div>
                    <div className="slm-detail-summary-item">
                      <label>Mã sự kiện</label>
                      <strong className="slm-detail-mono">{viewModal.id || '—'}</strong>
                    </div>
                  </div>
                  <div className="slm-detail-action-line">
                    <span>Action key</span>
                    <code>{viewModal.action || '—'}</code>
                  </div>
                </section>

                <section className="slm-detail-card slm-detail-card--facts">
                  <h4>{Icons.activity} Thông tin chính</h4>
                  <div className="slm-detail-fact-list">
                    <div className="slm-detail-fact-row">
                      <span className="slm-detail-fact-key">{Icons.user} Người thực hiện</span>
                      <strong className="slm-detail-fact-value">{viewModal.user || 'System'}</strong>
                    </div>
                    <div className="slm-detail-fact-row">
                      <span className="slm-detail-fact-key">{Icons.shield} ID người dùng</span>
                      <strong className="slm-detail-fact-value slm-detail-mono">{viewModal.userId || '—'}</strong>
                    </div>
                    <div className="slm-detail-fact-row">
                      <span className="slm-detail-fact-key">{Icons.clock} Thời gian</span>
                      <strong className="slm-detail-fact-value">{formatDateTime(viewModal.timestamp)}</strong>
                    </div>
                    <div className="slm-detail-fact-row">
                      <span className="slm-detail-fact-key">{Icons.database} Đối tượng</span>
                      <strong className="slm-detail-fact-value slm-detail-mono">{viewModal.target || 'Không có'}</strong>
                    </div>
                  </div>
                </section>
              </div>

              {metadataEntries.length > 0 && (
                <section className="slm-detail-card slm-detail-card--metadata">
                  <h4>{Icons.terminal} Metadata ({metadataEntries.length})</h4>
                  <div className="slm-detail-meta-grid">
                    {metadataEntries.slice(0, 24).map(([key, value]) => (
                      <div key={key} className="slm-detail-meta-item">
                        <strong>{key}</strong>
                        <span>{formatMetadataValue(value)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <div className="slm-modal-footer">
              <button
                className="slm-btn ghost"
                onClick={() => copyToClipboard(JSON.stringify(viewModal, null, 2))}
              >
                {Icons.copy}
                Sao chép JSON
              </button>
              <button className="slm-btn primary" onClick={() => setViewModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SystemLogModule;
