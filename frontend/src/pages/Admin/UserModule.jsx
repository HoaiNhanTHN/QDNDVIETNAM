import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api.js';
import './UserModule.css';

// SVG Icons
const Icons = {
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  userPlus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>,
  shield: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  mail: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  activity: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  chevronLeft: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
  chevronRight: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>,
  x: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  key: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>,
  edit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  lock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  unlock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
  download: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
};

function UserModule() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [passwordForm, setPasswordForm] = useState({ newPassword: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordActivity, setPasswordActivity] = useState(null);
    // Lấy thời gian đổi mật khẩu gần nhất
    const fetchPasswordActivity = async (userId) => {
      try {
        const data = await api.system.getPasswordActivity(userId);
        setPasswordActivity(data);
      } catch {
        setPasswordActivity(null);
      }
    };
  const [currentPage, setCurrentPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [editForm, setEditForm] = useState({ role: '', status: '' });
    const [showLockModal, setShowLockModal] = useState(false);
    const [pendingLockUser, setPendingLockUser] = useState(null);
  const itemsPerPage = 8;

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.system.users();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      const payload = {};
      if (editForm.role && editForm.role !== selectedUser.role) payload.role = editForm.role;
      if (editForm.status && editForm.status !== selectedUser.status) payload.status = editForm.status;
      if (Object.keys(payload).length === 0) {
        setShowEditModal(false);
        return;
      }
      await api.system.updateUser(selectedUser.user_id, payload);
      showToast('Cập nhật thành công');
      setShowEditModal(false);
      fetchUsers();
    } catch (err) {
      showToast(err.message || 'Cập nhật thất bại', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (user) => {
    setPendingLockUser(user);
    setShowLockModal(true);
  };

  const confirmToggleStatus = async () => {
    const user = pendingLockUser;
    const newStatus = user.status === 'active' ? 'locked' : 'active';
    const label = newStatus === 'locked' ? 'khóa' : 'mở khóa';
    setSaving(true);
    try {
      await api.system.updateUser(user.user_id, { status: newStatus });
      showToast(`Đã ${label} tài khoản thành công`);
      setShowLockModal(false);
      setPendingLockUser(null);
      fetchUsers();
    } catch (err) {
      showToast(err.message || `Không thể ${label} tài khoản`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!user?.user_id) return;
    const ok = window.confirm(`Bạn có chắc muốn xóa tài khoản "${user.full_name}"?`);
    if (!ok) return;

    setSaving(true);
    try {
      await api.system.deleteUser(user.user_id);
      showToast('Đã xóa tài khoản thành công');
      if (selectedUser?.user_id === user.user_id) {
        setShowViewModal(false);
        setShowEditModal(false);
        setSelectedUser(null);
      }
      fetchUsers();
    } catch (err) {
      showToast(err.message || 'Không thể xóa tài khoản', 'error');
    } finally {
      setSaving(false);
    }
  };

  const stats = {
    total: users.length,
    active: users.filter(u => u.status === 'active').length,
    locked: users.filter(u => u.status === 'locked').length,
    admins: users.filter(u => u.role === 'system_admin').length,
  };

  const filteredUsers = users.filter(user => {
    const matchSearch = (user.full_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                       (user.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                       (user.unit || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchRole = filterRole === 'all' || user.role === filterRole;
    const matchStatus = filterStatus === 'all' || user.status === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [searchQuery, filterRole, filterStatus]);

  const getRoleInfo = (role) => {
    const roles = {
      system_admin: { label: 'Quản trị viên', icon: Icons.shield, color: '#1f7a4c' },
      commander: { label: 'Chỉ huy', icon: Icons.users, color: '#0ea5e9' },
      operator: { label: 'Quân nhân', icon: Icons.activity, color: '#6b7b72' }
    };
    return roles[role] || roles.operator;
  };

  const getStatusInfo = (status) => {
    const statuses = {
      active: { label: 'Hoạt động', color: '#0A5C36' },
      locked: { label: 'Đã khóa', color: '#0A5C36' }
    };
    return statuses[status] || statuses.active;
  };

  const getDisplayRole = (user) => {
    const position = user?.position || user?.military_position || user?.job_title || user?.title;
    const rank = user?.rank;
    if (position && rank) return `${rank} - ${position}`;
    if (position) return position;
    if (rank) return rank;
    return getRoleInfo(user?.role).label;
  };

  const exportUsersExcel = () => {
    const headers = ['Họ tên', 'Email', 'Vai trò', 'Đơn vị', 'Trạng thái', 'Đăng nhập cuối', 'User ID'];
    const rows = filteredUsers.map((user) => [
      user.full_name || '',
      user.email || '',
      getDisplayRole(user),
      user.unit || '',
      getStatusInfo(user.status).label,
      formatDate(user.last_login_at),
      user.user_id || ''
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `danh_sach_nguoi_dung_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('Xuất Excel thành công');
  };

  const openViewModal = (user) => {
    setSelectedUser(user);
    setShowViewModal(true);
    fetchPasswordActivity(user.user_id);
  };
    // Đổi mật khẩu user
    const openPasswordModal = (user) => {
      setSelectedUser(user);
      setPasswordForm({ newPassword: '' });
      setPasswordError('');
      setShowPasswordModal(true);
    };

    const handleChangePassword = async () => {
      if (!selectedUser || !passwordForm.newPassword || passwordForm.newPassword.length < 6) {
        setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự');
        return;
      }
      setPasswordSaving(true);
      setPasswordError('');
      try {
        await api.system.changeUserPassword(selectedUser.user_id, passwordForm.newPassword);
        showToast('Đổi mật khẩu thành công');
        setShowPasswordModal(false);
        fetchPasswordActivity(selectedUser.user_id);
      } catch (err) {
        setPasswordError(err.message || 'Đổi mật khẩu thất bại');
      } finally {
        setPasswordSaving(false);
      }
    };
  const openEditModal = (user) => { setSelectedUser(user); setEditForm({ role: user.role, status: user.status }); setShowEditModal(true); };

  const formatDate = (val) => {
    if (!val) return '—';
    return new Date(val).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="usm">
      {/* Toast */}
      {toast && <div className={`usm-toast usm-toast--${toast.type}`}>{toast.msg}</div>}

      {/* Header */}
      <header className="usm-header">
        <div className="usm-header-left">
          <div className="usm-logo">{Icons.users}</div>
          <div>
            <h1>Quản lý Người dùng</h1>
            <span>Quản lý tài khoản, vai trò và quyền hạn người dùng</span>
          </div>
        </div>
        <div className="usm-header-actions">
          <button className="usm-btn ghost usm-btn--export" onClick={exportUsersExcel} title="Xuất Excel">
            {Icons.download}
            <span>Xuất Excel</span>
          </button>
        </div>
      </header>

      {/* Stats */}
      <section className="usm-stats">
        <div className="usm-stat blue">
          <div className="usm-stat-icon">{Icons.users}</div>
          <div className="usm-stat-info">
            <span className="usm-stat-num">{stats.total}</span>
            <span className="usm-stat-label">Tổng người dùng</span>
          </div>
        </div>
        <div className="usm-stat green">
          <div className="usm-stat-icon">{Icons.check}</div>
          <div className="usm-stat-info">
            <span className="usm-stat-num">{stats.active}</span>
            <span className="usm-stat-label">Đang hoạt động</span>
          </div>
        </div>
        <div className="usm-stat red">
          <div className="usm-stat-icon">{Icons.shield}</div>
          <div className="usm-stat-info">
            <span className="usm-stat-num">{stats.admins}</span>
            <span className="usm-stat-label">Quản trị viên</span>
          </div>
        </div>
        <div className="usm-stat amber">
          <div className="usm-stat-icon">{Icons.clock}</div>
          <div className="usm-stat-info">
            <span className="usm-stat-num">{stats.locked}</span>
            <span className="usm-stat-label">Đã khóa</span>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <section className="usm-toolbar">
        <div className="usm-search">
          {Icons.search}
          <input
            type="text"
            placeholder="Tìm kiếm theo tên, email, đơn vị..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="usm-filters">
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
            <option value="all">Tất cả vai trò</option>
            <option value="system_admin">Quản trị viên</option>
            <option value="commander">Chỉ huy</option>
            <option value="operator">Quân nhân</option>
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="locked">Đã khóa</option>
          </select>
        </div>
      </section>

      {/* Loading / Error */}
      {loading && <div className="usm-loading">Đang tải dữ liệu...</div>}
      {error && <div className="usm-error">{error} <button onClick={fetchUsers}>Thử lại</button></div>}

      {/* Table */}
      {!loading && !error && (
        <section className="usm-table-section">
          <div className="usm-table-header">
            <h3>{Icons.users} Danh sách người dùng</h3>
            <span>{filteredUsers.length} người dùng</span>
          </div>
          <div className="usm-table-wrap">
            <table className="usm-table">
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th>Vai trò</th>
                  <th>Đơn vị</th>
                  <th>Trạng thái</th>
                  <th>Đăng nhập cuối</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map(user => {
                  const roleInfo = getRoleInfo(user.role);
                  const statusInfo = getStatusInfo(user.status);
                  return (
                    <tr key={user.user_id}>
                      <td>
                        <div className="usm-user-cell">
                          <div className="usm-avatar" style={{ background: roleInfo.color }}>
                            {(user.full_name || '?').charAt(0)}
                          </div>
                          <div className="usm-user-info">
                            <span className="usm-user-name">{user.full_name}</span>
                            <span className="usm-user-email">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="usm-role" style={{ '--c': roleInfo.color }}>
                          {roleInfo.icon}
                          {getDisplayRole(user)}
                        </span>
                      </td>
                      <td>{user.unit || '—'}</td>
                      <td>
                        <span className="usm-status" style={{ '--c': statusInfo.color }}>
                          <span className="usm-status-dot" />
                          {statusInfo.label}
                        </span>
                      </td>
                      <td>{formatDate(user.last_login_at)}</td>
                      <td>
                        <div className="usm-actions">
                          <button className="usm-action view" title="Xem chi tiết" onClick={() => openViewModal(user)}>{Icons.eye}</button>
                          <button className="usm-action edit" title="Chỉnh sửa vai trò" onClick={() => openEditModal(user)}>{Icons.edit}</button>
                          <button className="usm-action key" title="Đổi mật khẩu" onClick={() => openPasswordModal(user)}>{Icons.key}</button>
                          <button
                            className={`usm-action ${user.status === 'active' ? 'lock' : 'unlock'}`}
                            title={user.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa'}
                            onClick={() => handleToggleStatus(user)}
                          >
                            {user.status === 'active' ? Icons.unlock : Icons.lock}
                          </button>
                          <button
                            className="usm-action delete"
                            title="Xóa tài khoản"
                            onClick={() => handleDeleteUser(user)}
                            disabled={saving}
                          >
                            {Icons.trash}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <div className="usm-empty">
                {Icons.users}
                <span>Không tìm thấy người dùng nào</span>
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="usm-pagination">
              <span>Trang {currentPage} / {totalPages}</span>
              <div className="usm-pagination-btns">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)}>{Icons.chevronLeft}</button>
                {[...Array(totalPages)].map((_, i) => (
                  <button key={i} className={currentPage === i + 1 ? 'active' : ''} onClick={() => setCurrentPage(i + 1)}>{i + 1}</button>
                ))}
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)}>{Icons.chevronRight}</button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* View Modal */}
      {showViewModal && selectedUser && (
        <div className="usm-modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="usm-modal usm-modal--view" onClick={e => e.stopPropagation()}>
            <div className="usm-view-banner" style={{ '--role-color': getRoleInfo(selectedUser.role).color }}>
              <div className="usm-view-avatar">
                {(selectedUser.full_name || '?').charAt(0)}
              </div>
              <div className="usm-view-info">
                <h2>{selectedUser.full_name}</h2>
                <span className="usm-view-role">
                  {getRoleInfo(selectedUser.role).icon}
                  {getDisplayRole(selectedUser)}
                </span>
                <span className="usm-view-email">{selectedUser.email}</span>
              </div>
              <button className="usm-modal-close usm-close-light" onClick={() => setShowViewModal(false)}>{Icons.x}</button>
            </div>
            <div className="usm-modal-body usm-view-body">
              <div className="usm-info-grid">
                <div className="usm-info-cell">
                  <div className="usm-info-icon-wrap">{Icons.users}</div>
                  <div className="usm-info-content">
                    <span className="usm-info-key">Đơn vị</span>
                    <span className="usm-info-val">{selectedUser.unit || '—'}</span>
                  </div>
                </div>
                <div className="usm-info-cell">
                  <div className="usm-info-icon-wrap" style={{ color: getStatusInfo(selectedUser.status).color, background: `color-mix(in srgb, ${getStatusInfo(selectedUser.status).color} 12%, transparent)` }}>
                    {selectedUser.status === 'active' ? Icons.check : Icons.lock}
                  </div>
                  <div className="usm-info-content">
                    <span className="usm-info-key">Trạng thái</span>
                    <span className="usm-status" style={{ '--c': getStatusInfo(selectedUser.status).color }}>
                      <span className="usm-status-dot" />{getStatusInfo(selectedUser.status).label}
                    </span>
                  </div>
                </div>
                <div className="usm-info-cell">
                  <div className="usm-info-icon-wrap">{Icons.clock}</div>
                  <div className="usm-info-content">
                    <span className="usm-info-key">Đăng nhập cuối</span>
                    <span className="usm-info-val">{formatDate(selectedUser.last_login_at)}</span>
                  </div>
                </div>
                <div className="usm-info-cell">
                  <div className="usm-info-icon-wrap" style={{ color: getRoleInfo(selectedUser.role).color, background: `color-mix(in srgb, ${getRoleInfo(selectedUser.role).color} 12%, transparent)` }}>
                    {Icons.shield}
                  </div>
                  <div className="usm-info-content">
                    <span className="usm-info-key">Vai trò hệ thống</span>
                    <span className="usm-role" style={{ '--c': getRoleInfo(selectedUser.role).color }}>
                      {getRoleInfo(selectedUser.role).label}
                    </span>
                  </div>
                </div>
                <div className="usm-info-cell usm-info-cell--wide">
                  <div className="usm-info-icon-wrap">{Icons.key}</div>
                  <div className="usm-info-content">
                    <span className="usm-info-key">User ID</span>
                    <span className="usm-info-val usm-detail-mono">{selectedUser.user_id}</span>
                  </div>
                </div>
                <div className="usm-info-cell usm-info-cell--wide">
                  <div className="usm-info-icon-wrap">{Icons.key}</div>
                  <div className="usm-info-content">
                    <span className="usm-info-key">Đổi mật khẩu gần nhất</span>
                    <span className="usm-info-val">{passwordActivity?.changed_at ? formatDate(passwordActivity.changed_at) : '—'}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="usm-modal-footer">
              <button className="usm-btn ghost" onClick={() => setShowViewModal(false)}>Đóng</button>
              <button className="usm-btn primary" onClick={() => { setShowViewModal(false); openEditModal(selectedUser); }}>
                {Icons.edit} Chỉnh sửa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal đổi mật khẩu đẹp hơn */}
      {showPasswordModal && selectedUser && (
        <div className="usm-modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="usm-modal usm-modal--password" onClick={e => e.stopPropagation()}>
            <div className="usm-password-modal-header">
              {Icons.key}
              <span className="usm-password-modal-title">Đổi mật khẩu cho {selectedUser.full_name}</span>
            </div>
            <div className="usm-password-modal-body">
              <div className="usm-password-modal-label">Mật khẩu mới</div>
              <input
                className="usm-password-modal-input"
                type="password"
                placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                value={passwordForm.newPassword}
                onChange={e => setPasswordForm({ newPassword: e.target.value })}
                disabled={passwordSaving}
              />
              <div className="usm-password-modal-info">Mật khẩu phải có ít nhất 6 ký tự. Sau khi đổi, người dùng sẽ đăng nhập bằng mật khẩu mới này.</div>
              <div className="usm-password-modal-time">
                {passwordActivity?.changed_at
                  ? `Đổi mật khẩu gần nhất: ${formatDate(passwordActivity.changed_at)}`
                  : 'Chưa từng đổi mật khẩu'}
              </div>
              {passwordError && <div className="usm-error">{passwordError}</div>}
              <div className="usm-password-modal-actions">
                <button className="usm-btn primary" onClick={handleChangePassword} disabled={passwordSaving}>Lưu</button>
                <button className="usm-btn ghost" onClick={() => setShowPasswordModal(false)} disabled={passwordSaving}>Hủy</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedUser && (
        <div className="usm-modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="usm-modal usm-modal--edit" onClick={e => e.stopPropagation()}>
            <div className="usm-modal-header">
              <div className="usm-edit-user-header">
                <div className="usm-avatar" style={{ background: getRoleInfo(selectedUser.role).color }}>
                  {(selectedUser.full_name || '?').charAt(0)}
                </div>
                <div>
                  <h2>{selectedUser.full_name}</h2>
                  <span>{selectedUser.email}</span>
                </div>
              </div>
              <button className="usm-modal-close" onClick={() => setShowEditModal(false)}>{Icons.x}</button>
            </div>
            <div className="usm-modal-body">
              <p className="usm-edit-hint">Thay đổi vai trò và trạng thái tài khoản. Hiệu lực ngay lập tức.</p>
              <div className="usm-edit-form">
                <div className="usm-form-section">
                  <span className="usm-form-section-label">{Icons.shield} Vai tr�</span>
                  <div className="usm-choice-group">
                    {[
                      { value: 'system_admin', label: 'Quản trị viên', color: '#ef4444' },
                      { value: 'commander', label: 'Chỉ huy', color: '#f59e0b' },
                      { value: 'operator', label: 'Quân nhân', color: '#3b82f6' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`usm-choice-btn ${editForm.role === opt.value ? 'usm-choice-btn--active' : ''}`}
                        style={{ '--c': opt.color }}
                        onClick={() => setEditForm(f => ({ ...f, role: opt.value }))}
                      >
                        <span className="usm-choice-dot" />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="usm-form-section">
                  <span className="usm-form-section-label">{Icons.activity} Trạng thái</span>
                  <div className="usm-choice-group">
                    {[
                      { value: 'active', label: 'Hoạt động', color: '#10b981' },
                      { value: 'locked', label: 'Đã khóa', color: '#ef4444' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`usm-choice-btn ${editForm.status === opt.value ? 'usm-choice-btn--active' : ''}`}
                        style={{ '--c': opt.color }}
                        onClick={() => setEditForm(f => ({ ...f, status: opt.value }))}
                      >
                        <span className="usm-choice-dot" />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="usm-modal-footer">
              <button className="usm-btn ghost" onClick={() => setShowEditModal(false)}>Hủy</button>
              <button className="usm-btn primary" onClick={handleUpdateUser} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Lock Confirm Modal */}
      {showLockModal && pendingLockUser && (
        <div className="usm-modal-overlay" onClick={() => { setShowLockModal(false); setPendingLockUser(null); }}>
          <div className="usm-modal usm-modal--sm" onClick={e => e.stopPropagation()}>
            <div
              className="usm-confirm-top"
              style={{ '--confirm-color': pendingLockUser.status === 'active' ? '#ef4444' : '#10b981' }}
            >
              {pendingLockUser.status === 'active' ? Icons.lock : Icons.unlock}
            </div>
            <div className="usm-confirm-body">
              <h3>{pendingLockUser.status === 'active' ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?'}</h3>
              <p>
                Bạn có chắc muốn <strong>{pendingLockUser.status === 'active' ? 'khóa' : 'mở khóa'}</strong> tài khoản&nbsp;
                <strong>"{pendingLockUser.full_name}"</strong>?
              </p>
              {pendingLockUser.status === 'active' && (
                <p className="usm-confirm-warn">Tài khoản bị khóa sẽ không thể đăng nhập vào hệ thống.</p>
              )}
            </div>
            <div className="usm-modal-footer">
              <button className="usm-btn ghost" onClick={() => { setShowLockModal(false); setPendingLockUser(null); }}>
                Hủy
              </button>
              <button
                className={`usm-btn ${pendingLockUser.status === 'active' ? 'usm-btn--danger' : 'primary'}`}
                onClick={confirmToggleStatus}
                disabled={saving}
              >
                {saving ? 'Đang xử lý...' : (pendingLockUser.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserModule;