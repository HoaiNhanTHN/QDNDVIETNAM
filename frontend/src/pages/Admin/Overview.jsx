import { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import LogoPng from '../../Images/Logo.png';
import './Overview.css';

// ============================================
// SVG ICONS
// ============================================
const Icons = {
  soldiers: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  equipment: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  ),
  training: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  maintenance: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  activity: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
  ai: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3m9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3" />
    </svg>
  ),
  trendUp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
  trendDown: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
      <polyline points="17 18 23 18 23 12" />
    </svg>
  ),
  health: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  chevronRight: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
  zap: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  target: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  print: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9"/>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
      <rect x="6" y="14" width="12" height="8"/>
    </svg>
  ),
  bell: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  filter: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  chart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/>
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  eye: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  running: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="17" cy="4" r="2"/>
      <path d="m15 11-1.5 5 2.5 4"/>
      <path d="m8 15 2-3 3.5-1 1.5-3"/>
      <path d="m6 18 1.5-5"/>
    </svg>
  )
};

// ============================================
// HELPER FUNCTIONS
// ============================================
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

const formatTime = (date) => {
  return new Date(date).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getTimeAgo = (date) => {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now - past;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Vừa xong';
  if (diffMins < 60) return `${diffMins} phút trước`;
  if (diffHours < 24) return `${diffHours} giờ trước`;
  return `${diffDays} ngày trước`;
};

const normalizeStatusKey = (value) => String(value || '')
  .trim()
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .replace(/[\s-]+/g, '_');

const toVietnameseDisplay = (value) => {
  let text = String(value || '').trim();
  if (!text) return '';
  const replacements = [
    [/\bTieu doan\b/gi, 'Tiểu đoàn'],
    [/\bDai doi\b/gi, 'Đại đội'],
    [/\bBo binh\b/gi, 'Bộ binh'],
    [/\bHuan luyen\b/gi, 'Huấn luyện'],
    [/\bCo gioi\b/gi, 'Cơ giới'],
    [/\bCong binh\b/gi, 'Công binh'],
    [/\bLu doan\b/gi, 'Lữ đoàn'],
    [/\bLữ doàn\b/gi, 'Lữ đoàn'],
    [/\bPhuong tien\b/gi, 'Phương tiện'],
    [/\bVu khi\b/gi, 'Vũ khí'],
    [/\bcong dong\b/gi, 'cộng đồng'],
    [/\bca nhan\b/gi, 'cá nhân'],
    [/\bKhac\b/gi, 'Khác']
  ];
  replacements.forEach(([pattern, replacement]) => {
    text = text.replace(pattern, replacement);
  });
  return text;
};

const parseDateValue = (value) => {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const raw = String(value).trim();
  if (!raw) return null;

  // Keep YYYY-MM-DD in local timezone to avoid day-shift when filtering.
  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    const parsed = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 12, 0, 0, 0);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const normalizeTrainingStatus = (value) => {
  const key = normalizeStatusKey(value);
  if (['scheduled', 'pending', 'da_len_lich', 'cho_thuc_hien'].includes(key)) return 'scheduled';
  if (['in_progress', 'inprogress', 'in-progress', 'dang_dien_ra', 'dang_thuc_hien'].includes(key)) return 'in_progress';
  if (['completed', 'done', 'hoan_thanh', 'da_hoan_thanh'].includes(key)) return 'completed';
  if (['cancelled', 'canceled', 'da_huy', 'huy'].includes(key)) return 'cancelled';
  return key || 'scheduled';
};

const normalizeRequestStatus = (value) => {
  const key = normalizeStatusKey(value);
  if (['pending', 'cho_duyet', 'cho_phe_duyet'].includes(key)) return 'pending';
  if (['approved', 'da_duyet', 'chap_thuan'].includes(key)) return 'approved';
  if (['rejected', 'tu_choi', 'bi_tu_choi'].includes(key)) return 'rejected';
  return key || 'pending';
};

const normalizeDutyStatus = (value) => {
  const key = normalizeStatusKey(value);
  if (['hoan_thanh', 'completed', 'done'].includes(key)) return 'completed';
  return key || 'scheduled';
};

const toEquipmentStatusLabel = (value) => {
  const key = normalizeStatusKey(value);
  const map = {
    operational: 'Hoạt động',
    active: 'Hoạt động',
    san_sang: 'Hoạt động',
    ready: 'Hoạt động',
    maintenance: 'Bảo dưỡng',
    bao_duong: 'Bảo dưỡng',
    can_bao_duong: 'Bảo dưỡng',
    repair: 'Sửa chữa',
    broken: 'Hỏng',
    standby: 'Dự phòng',
    reserve: 'Dự phòng',
    inactive: 'Ngừng hoạt động'
  };
  return map[key] || value || 'Chưa cập nhật';
};

const toScheduleStatusLabel = (value) => {
  const key = normalizeStatusKey(value);
  const map = {
    completed: 'Hoàn thành',
    in_progress: 'Đang diễn ra',
    inprogress: 'Đang diễn ra',
    pending: 'Chờ thực hiện',
    scheduled: 'Đã lên lịch',
    cancelled: 'Đã hủy'
  };
  return map[key] || value || 'Chờ thực hiện';
};

// ============================================
// MAIN COMPONENT
// ============================================
function Overview() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [insights, setInsights] = useState(null);
  const [soldiers, setSoldiers] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [fitness, setFitness] = useState([]);
  const [training, setTraining] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [personnelRequests, setPersonnelRequests] = useState([]);
  const [dutySchedules, setDutySchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [timeFilter, setTimeFilter] = useState('month');
  const [showExportModal, setShowExportModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [newNotification, setNewNotification] = useState({ title: '', message: '', type: 'info' });

  // Check if user has admin/commander role
  const isAdmin = useMemo(() => {
    return user?.role === 'admin' || user?.role === 'commander' || user?.role === 'system_admin';
  }, [user]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch aggregate KPI from backend first
      let insightRes = null;
      try {
        insightRes = await api.reports.dashboard();
      } catch (e) {
        insightRes = null;
      }
      setInsights(insightRes);

      // Fetch basic data that all users can access
      const [soldierRes, equipmentRes] = await Promise.all([
        api.soldiers.list().catch(() => []),
        api.equipment.list().catch(() => [])
      ]);
      setSoldiers(soldierRes || []);
      setEquipment(equipmentRes || []);

      // Fetch AI data (may fail if endpoints don't exist)
      const [aiInsightRes, fitnessRes] = await Promise.all([
        api.ai.insights().catch(() => null),
        api.ai.fitnessData().catch(() => [])
      ]);
      // Only use AI insights for AI blocks, not for main KPI
      setFitness(fitnessRes || []);

      // Fetch training data
      const trainingScheduleRes = await api.training.schedule().catch(() => []);
      if (Array.isArray(trainingScheduleRes) && trainingScheduleRes.length > 0) {
        setTraining(trainingScheduleRes);
      } else {
        const trainingSessionRes = await api.training.sessions.list().catch(() => []);
        const normalizedSessions = Array.isArray(trainingSessionRes)
          ? trainingSessionRes.map((item) => ({
              ...item,
              training_date: item.training_date || item.date || item.start_date || item.created_at
            }))
          : [];
        setTraining(normalizedSessions);
      }

      // Only fetch management data if user has permission
      if (isAdmin) {
        const [notifRes, requestRes, dutyRes] = await Promise.all([
          api.support.notifications().catch(() => []),
          api.personnelRequests.list().catch(() => []),
          api.dutySchedules.list().catch(() => [])
        ]);
        setNotifications(notifRes || []);
        setPersonnelRequests(requestRes || []);
        setDutySchedules(dutyRes || []);
      }

      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchData();
    // Auto refresh every 5 minutes
    const interval = setInterval(fetchData, 300000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Export functions - only for admin/commander
  const handleExport = async (type) => {
    if (!isAdmin) {
      alert('Bạn không có quyền xuất dữ liệu!');
      return;
    }
    setExporting(true);
    try {
      const data = await api.support.exportData(type);
      // Create and download file
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}_export_${formatDate(new Date()).replace(/\//g, '-')}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setShowExportModal(false);
    } catch (error) {
      console.error('Export error:', error);
      if (error.status === 403) {
        alert('Bạn không có quyền thực hiện thao tác này!');
      } else {
        alert('Xuất dữ liệu thất bại!');
      }
    } finally {
      setExporting(false);
    }
  };

  // Create notification - only for admin/commander
  const handleCreateNotification = async () => {
    if (!isAdmin) {
      alert('Bạn không có quyền tạo thông báo!');
      return;
    }
    if (!newNotification.title || !newNotification.message) {
      alert('Vui lòng điền đầy đủ thông tin!');
      return;
    }
    try {
      await api.support.createNotification({
        ...newNotification,
        created_at: new Date().toISOString()
      });
      setShowNotificationModal(false);
      setNewNotification({ title: '', message: '', type: 'info' });
      fetchData();
    } catch (error) {
      console.error('Create notification error:', error);
      if (error.status === 403) {
        alert('Bạn không có quyền tạo thông báo!');
      } else {
        alert('Tạo thông báo thất bại!');
      }
    }
  };

  // Print function  
  const handlePrint = () => {
    window.print();
  };

  const periodRange = useMemo(() => {
    const now = new Date();
    const end = new Date(now);
    if (timeFilter === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      end.setHours(23, 59, 59, 999);
      return { start, end, label: 'Hôm nay' };
    }
    if (timeFilter === 'week') {
      const day = now.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
      end.setTime(start.getTime());
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      return { start, end, label: 'Tuần này' };
    }
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    end.setMonth(now.getMonth() + 1, 0);
    end.setHours(23, 59, 59, 999);
    return { start, end, label: 'Tháng này' };
  }, [timeFilter]);

  const inPeriod = useCallback((dateValue) => {
    if (!dateValue) return false;
    const date = parseDateValue(dateValue);
    if (!date) return false;
    return date >= periodRange.start && date <= periodRange.end;
  }, [periodRange]);

  // Chuẩn hóa field ngày cho đúng nghiệp vụ
  const periodTraining = useMemo(() => training.filter((t) => inPeriod(t.training_date || t.date || t.start_date || t.created_at)), [training, inPeriod]);
  const periodDuties = useMemo(() => dutySchedules.filter((d) => inPeriod(d.date)), [dutySchedules, inPeriod]);
  const periodRequests = useMemo(() => personnelRequests.filter((r) => inPeriod(r.updated_at || r.created_at)), [personnelRequests, inPeriod]);
  const periodNotifications = useMemo(() => notifications.filter((n) => inPeriod(n.created_at || n.updated_at)), [notifications, inPeriod]);
  const periodEquipment = useMemo(() => equipment.filter((e) => inPeriod(e.updated_at || e.created_at)), [equipment, inPeriod]);

  // Computed values
  const unitDistribution = useMemo(() => {
    const counts = soldiers.reduce((acc, soldier) => {
      const unit = soldier.unit || 'Chưa phân công';
      acc[unit] = (acc[unit] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts)
      .map(([unit, count]) => ({ unit, count }))
      .sort((a, b) => b.count - a.count);
  }, [soldiers]);

  // Chuẩn hóa status quân nhân
  const statusDistribution = useMemo(() => {
    const counts = soldiers.reduce((acc, s) => {
      const status = normalizeStatusKey(s.status || 'unknown');
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});
    return {
      active: counts.active || counts['dang_cong_tac'] || 0,
      training: counts.training || counts['dang_huan_luyen'] || 0,
      leave: counts.leave || counts['nghi_phep'] || 0,
      reserve: counts.reserve || counts['du_bi'] || 0
    };
  }, [soldiers]);

  const readinessDistribution = useMemo(() => {
    const counts = soldiers.reduce((acc, s) => {
      const level = (s.readiness_level || 'NA').toUpperCase();
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    }, {});
    return {
      A: counts.A || 0,
      B: counts.B || 0,
      C: counts.C || 0,
      NA: counts.NA || 0
    };
  }, [soldiers]);

  // Chuẩn hóa status trang bị
  const equipmentStatus = useMemo(() => {
    const source = periodEquipment.length ? periodEquipment : equipment;
    const counts = source.reduce((acc, e) => {
      const status = normalizeStatusKey(e.status || 'unknown');
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});
    return {
      operational: counts.operational || counts['hoat_dong'] || counts['san_sang'] || counts['ready'] || 0,
      maintenance: counts.maintenance || counts['bao_duong'] || counts['can_bao_duong'] || 0,
      repair: counts.repair || counts['sua_chua'] || 0
    };
  }, [equipment, periodEquipment]);

  const avgBmi = useMemo(() => {
    if (!fitness.length) return null;
    const validRecords = fitness.filter(r => r.height_cm && r.weight_kg);
    if (!validRecords.length) return null;
    const total = validRecords.reduce((sum, r) => {
      const heightM = r.height_cm / 100;
      return sum + r.weight_kg / (heightM * heightM);
    }, 0);
    return (total / validRecords.length).toFixed(1);
  }, [fitness]);

  // Today's schedule
  const todaySchedule = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return periodTraining.filter(t => {
      const scheduleDate = parseDateValue(t.training_date || t.date || t.start_date || t.created_at);
      if (!scheduleDate) return false;
      return scheduleDate >= today && scheduleDate < tomorrow;
    }).slice(0, 5);
  }, [periodTraining]);

  // Dynamic AI Alerts based on real data
  const aiAlerts = useMemo(() => {
    const alerts = [];
    
    // Check BMI alerts
    const highBmiSoldiers = fitness.filter(r => {
      if (!r.height_cm || !r.weight_kg) return false;
      const heightM = r.height_cm / 100;
      const bmi = r.weight_kg / (heightM * heightM);
      return bmi > 27;
    });
    if (highBmiSoldiers.length > 0) {
      alerts.push({
        id: 'bmi-alert',
        type: 'training',
        icon: Icons.running,
        title: 'Cảnh báo BMI',
        message: `${highBmiSoldiers.length} quân nhân có BMI > 27, cần điều chỉnh chế độ luyện tập.`,
        severity: 'warning',
        time: getTimeAgo(new Date()),
        count: highBmiSoldiers.length
      });
    }

    // Check equipment maintenance alerts
    const needMaintenance = equipment.filter(e => 
      (e.status || '').toLowerCase().includes('bảo dưỡng') || 
      (e.status || '').toLowerCase().includes('maintenance')
    );
    if (needMaintenance.length > 0) {
      alerts.push({
        id: 'maintenance-alert',
        type: 'equipment',
        icon: Icons.equipment,
        title: 'Bảo dưỡng trang bị',
        message: `${needMaintenance.length} trang bị cần được bảo dưỡng định kỳ.`,
        severity: 'danger',
        time: getTimeAgo(new Date()),
        count: needMaintenance.length
      });
    }

    // Check soldiers on leave
    const onLeave = soldiers.filter(s => (s.status || '').toLowerCase() === 'leave');
    if (onLeave.length > 0) {
      alerts.push({
        id: 'leave-alert',
        type: 'personnel',
        icon: Icons.users,
        title: 'Quân nhân nghỉ phép',
        message: `${onLeave.length} quân nhân đang nghỉ phép, cần theo dõi ngày trở lại.`,
        severity: 'info',
        time: getTimeAgo(new Date()),
        count: onLeave.length
      });
    }

    // Check training upcoming
    if (todaySchedule.length > 0) {
      alerts.push({
        id: 'training-alert',
        type: 'training',
        icon: Icons.calendar,
        title: 'Lịch huấn luyện hôm nay',
        message: `Có ${todaySchedule.length} buổi huấn luyện được lên lịch trong hôm nay.`,
        severity: 'info',
        time: 'Hôm nay',
        count: todaySchedule.length
      });
    }

    // Check low readiness
    const lowReadiness = soldiers.filter(s => 
      (s.readiness_level || '').toUpperCase() === 'C'
    );
    if (lowReadiness.length > 0) {
      alerts.push({
        id: 'readiness-alert',
        type: 'readiness',
        icon: Icons.shield,
        title: 'Sẵn sàng chiến đấu',
        message: `${lowReadiness.length} quân nhân có mức sẵn sàng C, cần đánh giá lại.`,
        severity: 'warning',
        time: getTimeAgo(new Date()),
        count: lowReadiness.length
      });
    }

    return alerts.length > 0 ? alerts : [
      {
        id: 'no-alert',
        type: 'info',
        icon: Icons.check,
        title: 'Hệ thống ổn định',
        message: 'Không có cảnh báo nào cần xử lý.',
        severity: 'info',
        time: 'Vừa kiểm tra'
      }
    ];
  }, [fitness, equipment, soldiers, todaySchedule]);

  // Real recent activities from notifications + generated
  const recentActivities = useMemo(() => {
    const activities = [];
    
    // Add from notifications
    periodNotifications.slice(0, 3).forEach((n, idx) => {
      activities.push({
        id: `notif-${idx}`,
        action: n.title || 'Thông báo',
        target: n.message || '',
        time: n.created_at ? getTimeAgo(n.created_at) : 'Gần đây',
        icon: Icons.bell
      });
    });

    // Add dynamic activities based on data
    if (soldiers.length > 0) {
      const lastSoldier = soldiers[soldiers.length - 1];
      activities.push({
        id: 'soldier-1',
        action: 'Cập nhật',
        target: `hồ sơ quân nhân ${lastSoldier.full_name || lastSoldier.name || 'mới'}`,
        time: getTimeAgo(lastSoldier.updated_at || lastSoldier.created_at || new Date()),
        icon: Icons.soldiers
      });
    }

    if (equipment.length > 0) {
      const lastEquip = equipment[equipment.length - 1];
      activities.push({
        id: 'equip-1',
        action: 'Kiểm tra',
        target: `trang bị ${lastEquip.name || 'mới'}`,
        time: getTimeAgo(lastEquip.updated_at || lastEquip.created_at || new Date()),
        icon: Icons.equipment
      });
    }

    if (todaySchedule.length > 0) {
      activities.push({
        id: 'training-1',
        action: 'Lên lịch',
        target: `${todaySchedule.length} buổi huấn luyện`,
        time: 'Hôm nay',
        icon: Icons.training
      });
    }

    return activities.slice(0, 5);
  }, [periodNotifications, soldiers, equipment, todaySchedule]);

  // Stats cards
  // KPI chính lấy từ backend nếu có, fallback sang list nếu API lỗi
  const statCards = useMemo(() => [
    {
      label: 'Tổng quân số',
      value: insights?.soldierCount ?? soldiers.length,
      icon: Icons.soldiers,
      color: 'primary',
      trend: periodRange.label,
      trendUp: null,
      link: '/admin/soldiers'
    },
    {
      label: 'Trang bị cập nhật',
      value: insights?.equipmentCount ?? equipment.length,
      icon: Icons.equipment,
      color: 'success',
      trend: periodRange.label,
      trendUp: null,
      link: '/admin/equipment'
    },
    {
      label: 'Lịch trực',
      value: periodDuties.length,
      icon: Icons.calendar,
      color: 'warning',
      trend: periodRange.label,
      trendUp: null,
      link: '/admin/soldiers'
    },
    {
      label: 'Yêu cầu chờ duyệt',
      value: personnelRequests.filter((r) => normalizeRequestStatus(r.status) === 'pending').length,
      icon: Icons.bell,
      color: 'danger',
      trend: `${periodRequests.length} yêu cầu trong kỳ`,
      trendUp: false,
      link: '/admin/soldiers'
    }
  ], [insights, soldiers.length, equipment.length, periodDuties.length, personnelRequests, periodRequests.length, periodRange.label]);

  const moduleSnapshot = useMemo(() => {
    const pendingRequests = personnelRequests.filter((r) => normalizeRequestStatus(r.status) === 'pending').length;
    const rejectedRequests = personnelRequests.filter((r) => normalizeRequestStatus(r.status) === 'rejected').length;
    const doneDuties = periodDuties.filter((d) => normalizeDutyStatus(d.status) === 'completed').length;
    return [
      { label: 'Huấn luyện trong kỳ', value: periodTraining.length, icon: Icons.training },
      { label: 'Thông báo mới', value: periodNotifications.length, icon: Icons.bell },
      { label: 'Yêu cầu bị từ chối', value: rejectedRequests, icon: Icons.warning },
      { label: 'Lịch trực hoàn thành', value: doneDuties, icon: Icons.check },
      { label: 'Yêu cầu chờ duyệt', value: pendingRequests, icon: Icons.clock }
    ];
  }, [personnelRequests, periodDuties, periodNotifications.length, periodTraining.length]);

  const readinessPercent = useMemo(() => {
    const total = soldiers.length || 1;
    return {
      A: Math.round((readinessDistribution.A / total) * 100),
      B: Math.round((readinessDistribution.B / total) * 100),
      C: Math.round((readinessDistribution.C / total) * 100)
    };
  }, [soldiers.length, readinessDistribution]);

  const trainingDutyHighlights = useMemo(() => {
    const doneDuties = periodDuties.filter((d) => normalizeDutyStatus(d.status) === 'completed').length;
    const pendingDuties = Math.max(periodDuties.length - doneDuties, 0);
    const alertCount = aiAlerts.length;

    return {
      training: {
        total: periodTraining.length,
        today: todaySchedule.length,
        alert: alertCount
      },
      duty: {
        total: periodDuties.length,
        done: doneDuties,
        pending: pendingDuties
      }
    };
  }, [periodDuties, periodTraining.length, todaySchedule.length, aiAlerts.length]);

  const trainingStatusChart = useMemo(() => {
    const total = training.length;
    const countByStatus = training.reduce((acc, item) => {
      const key = normalizeTrainingStatus(item.status);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return [
      { key: 'scheduled', label: 'Kế hoạch', count: countByStatus.scheduled || 0, color: '#f59e0b' },
      { key: 'in_progress', label: 'Đang diễn ra', count: countByStatus.in_progress || 0, color: '#3b82f6' },
      { key: 'completed', label: 'Hoàn thành', count: countByStatus.completed || 0, color: '#22c55e' },
      { key: 'cancelled', label: 'Đã hủy', count: countByStatus.cancelled || 0, color: '#ef4444' }
    ].map((item) => ({
      ...item,
      percent: total > 0 ? Math.round((item.count / total) * 100) : 0
    }));
  }, [training]);

  const requestStatusChart = useMemo(() => {
    const pending = personnelRequests.filter((r) => normalizeRequestStatus(r.status) === 'pending').length;
    const approved = personnelRequests.filter((r) => normalizeRequestStatus(r.status) === 'approved').length;
    const rejected = personnelRequests.filter((r) => normalizeRequestStatus(r.status) === 'rejected').length;
    const total = pending + approved + rejected;
    const dataset = [
      { key: 'pending', label: 'Chờ duyệt', count: pending, color: '#f59e0b' },
      { key: 'approved', label: 'Đã duyệt', count: approved, color: '#22c55e' },
      { key: 'rejected', label: 'Từ chối', count: rejected, color: '#ef4444' }
    ];
    let current = 0;
    const gradientStops = dataset
      .map((item) => {
        const span = total > 0 ? (item.count / total) * 100 : 0;
        const from = current;
        const to = current + span;
        current = to;
        return `${item.color} ${from.toFixed(2)}% ${to.toFixed(2)}%`;
      })
      .join(', ');

    return {
      total,
      dataset,
      gradient: total > 0 ? `conic-gradient(${gradientStops})` : 'conic-gradient(#dbe7e0 0% 100%)'
    };
  }, [personnelRequests]);

  const unitChartData = useMemo(() => {
    const topUnits = unitDistribution.slice(0, 6);
    const total = topUnits.reduce((sum, item) => sum + Number(item.count || 0), 0);
    return topUnits.map((item) => ({
      ...item,
      percent: total > 0 ? Math.round((Number(item.count || 0) / total) * 100) : 0
    }));
  }, [unitDistribution]);

  const alertSeverityChart = useMemo(() => {
    const data = aiAlerts.reduce((acc, alert) => {
      const level = normalizeStatusKey(alert?.severity || 'info');
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    }, {});
    const total = Object.values(data).reduce((sum, value) => sum + Number(value || 0), 0);
    const items = [
      { key: 'danger', label: 'Nguy cơ cao', count: data.danger || 0, color: '#ef4444' },
      { key: 'warning', label: 'Cảnh báo', count: data.warning || 0, color: '#f59e0b' },
      { key: 'info', label: 'Thông tin', count: data.info || 0, color: '#3b82f6' }
    ];
    return {
      total,
      items
    };
  }, [aiAlerts]);

  const equipmentPieChart = useMemo(() => {
    const items = [
      { key: 'operational', label: 'Hoạt động', count: equipmentStatus.operational, color: '#22c55e' },
      { key: 'maintenance', label: 'Bảo dưỡng', count: equipmentStatus.maintenance, color: '#f59e0b' },
      { key: 'repair', label: 'Sửa chữa', count: equipmentStatus.repair, color: '#ef4444' }
    ];
    const total = items.reduce((sum, item) => sum + Number(item.count || 0), 0);
    let current = 0;
    const stops = items.map((item) => {
      const span = total > 0 ? (item.count / total) * 100 : 0;
      const from = current;
      const to = current + span;
      current = to;
      return `${item.color} ${from.toFixed(2)}% ${to.toFixed(2)}%`;
    }).join(', ');

    return {
      total,
      items,
      gradient: total > 0 ? `conic-gradient(${stops})` : 'conic-gradient(#dbe7e0 0% 100%)'
    };
  }, [equipmentStatus]);

  const healthStatusChart = useMemo(() => {
    const items = [
      { key: 'active', label: 'Đang công tác', count: statusDistribution.active, color: '#16a34a' },
      { key: 'training', label: 'Đang huấn luyện', count: statusDistribution.training, color: '#2563eb' },
      { key: 'leave', label: 'Nghỉ phép', count: statusDistribution.leave, color: '#f59e0b' },
      { key: 'reserve', label: 'Dự bị', count: statusDistribution.reserve, color: '#6b7280' }
    ];
    const total = items.reduce((sum, item) => sum + Number(item.count || 0), 0);
    return items.map((item) => ({
      ...item,
      percent: total > 0 ? Math.round((item.count / total) * 100) : 0
    }));
  }, [statusDistribution]);

  return (
    <div className="ov-container admin-portal-theme">
      {/* Header */}
      <header className="ov-header">
        <div className="ov-header__content">
          <div className="ov-header__brand">
            <div className="ov-header__logo-wrap">
              <img src={LogoPng} alt="Logo hệ thống" className="ov-header__logo" />
            </div>
          </div>
          <div className="ov-header__text">
            <h1 className="ov-header__title">Trung tâm Điều hành</h1>
            <p className="ov-header__subtitle">Giám sát toàn diện quân nhân, trang bị và hoạt động tác chiến</p>
          </div>
        </div>
        <div className="ov-header__actions">
          <div className="ov-time-filter">
            <button 
              className={`ov-time-filter__btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => setTimeFilter('today')}
            >
              Hôm nay
            </button>
            <button 
              className={`ov-time-filter__btn ${timeFilter === 'week' ? 'active' : ''}`}
              onClick={() => setTimeFilter('week')}
            >
              Tuần này
            </button>
            <button 
              className={`ov-time-filter__btn ${timeFilter === 'month' ? 'active' : ''}`}
              onClick={() => setTimeFilter('month')}
            >
              Tháng này
            </button>
          </div>
          <div className="ov-header__time" title="Thời điểm đồng bộ dữ liệu gần nhất">
            {Icons.clock}
            <span>Cập nhật: {lastUpdated.toLocaleTimeString('vi-VN')} · {lastUpdated.toLocaleDateString('vi-VN')}</span>
          </div>
          {isAdmin && (
            <button className="ov-btn ov-btn--ghost" onClick={() => setShowExportModal(true)}>
              {Icons.download}
              Xuất báo cáo
            </button>
          )}
          <button className="ov-btn ov-btn--ghost" onClick={handlePrint}>
            {Icons.print}
          </button>
          <button className="ov-btn ov-btn--ghost" onClick={fetchData} disabled={loading}>
            {Icons.refresh}
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
        </div>
      </header>

      {/* Stats Grid */}
      <section className="ov-stats">
        {statCards.map((card) => (
          <article 
            key={card.label} 
            className={`ov-stat-card ov-stat-card--${card.color}`}
            onClick={() => navigate(card.link)}
          >
            <div className="ov-stat-card__icon">
              {card.icon}
            </div>
            <div className="ov-stat-card__content">
              <span className="ov-stat-card__value">{card.value}</span>
              <span className="ov-stat-card__label">{card.label}</span>
            </div>
            {card.trend && (
              <div className={`ov-stat-card__trend ${card.trendUp === true ? 'up' : card.trendUp === false ? 'down' : ''}`}>
                {card.trendUp === true && Icons.trendUp}
                {card.trendUp === false && Icons.trendDown}
                <span>{card.trend}</span>
              </div>
            )}
          </article>
        ))}
      </section>

      <section className="ov-module-strip">
        {moduleSnapshot.map((item) => (
          <article key={item.label} className="ov-module-strip__item">
            <span className="ov-module-strip__icon">{item.icon}</span>
            <div>
              <span className="ov-module-strip__value">{item.value}</span>
              <span className="ov-module-strip__label">{item.label}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="ov-focus-panels">
        <article className="ov-focus-card">
          <div className="ov-focus-card__head">
            <span className="ov-focus-card__icon">{Icons.training}</span>
            <h3>Huấn luyện</h3>
          </div>
          <div className="ov-focus-card__stats">
            <div>
              <strong>{trainingDutyHighlights.training.total}</strong>
              <span>Trong kỳ</span>
            </div>
            <div>
              <strong>{trainingDutyHighlights.training.today}</strong>
              <span>Hôm nay</span>
            </div>
            <div>
              <strong>{trainingDutyHighlights.training.alert}</strong>
              <span>Cảnh báo AI</span>
            </div>
          </div>
        </article>

        <article className="ov-focus-card">
          <div className="ov-focus-card__head">
            <span className="ov-focus-card__icon">{Icons.calendar}</span>
            <h3>Lịch trực</h3>
          </div>
          <div className="ov-focus-card__stats">
            <div>
              <strong>{trainingDutyHighlights.duty.total}</strong>
              <span>Trong kỳ</span>
            </div>
            <div>
              <strong>{trainingDutyHighlights.duty.done}</strong>
              <span>Hoàn thành</span>
            </div>
            <div>
              <strong>{trainingDutyHighlights.duty.pending}</strong>
              <span>Đang chờ</span>
            </div>
          </div>
        </article>
      </section>

      <section className="ov-chart-row">
        <article className="ov-panel ov-panel--chart">
          <div className="ov-panel__header">
            <div className="ov-panel__title">
              <span className="ov-panel__icon">{Icons.chart}</span>
              <h2>Biểu đồ cột Huấn luyện</h2>
            </div>
          </div>
          <div className="ov-bar-chart">
            {trainingStatusChart.map((item) => (
              <div key={item.key} className="ov-bar-chart__item">
                <span className="ov-bar-chart__value">{item.count}</span>
                <div className="ov-bar-chart__track">
                  <div
                    className="ov-bar-chart__bar"
                    style={{ height: `${Math.max(item.percent, item.count > 0 ? 12 : 0)}%`, background: item.color }}
                    title={`${item.label}: ${item.count}`}
                  ></div>
                </div>
                <span className="ov-bar-chart__label">{item.label}</span>
                <span className="ov-bar-chart__percent">{item.percent}%</span>
              </div>
            ))}
          </div>
        </article>

        <article className="ov-panel ov-panel--chart">
          <div className="ov-panel__header">
            <div className="ov-panel__title">
              <span className="ov-panel__icon">{Icons.target}</span>
              <h2>Biểu đồ tròn Yêu cầu nhân sự</h2>
            </div>
          </div>
          <div className="ov-pie-chart">
            <div className="ov-pie-chart__ring" style={{ background: requestStatusChart.gradient }}>
              <div className="ov-pie-chart__center">
                <strong>{requestStatusChart.total}</strong>
                <span>Yêu cầu</span>
              </div>
            </div>
            <div className="ov-pie-chart__legend">
              {requestStatusChart.dataset.map((item) => {
                const percent = requestStatusChart.total > 0
                  ? Math.round((item.count / requestStatusChart.total) * 100)
                  : 0;
                return (
                  <div key={item.key} className="ov-pie-chart__legend-item">
                    <span className="ov-pie-chart__dot" style={{ background: item.color }}></span>
                    <span className="ov-pie-chart__legend-label">{item.label}</span>
                    <strong>{item.count}</strong>
                    <span className="ov-pie-chart__legend-percent">{percent}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </article>
      </section>

      {/* Main Content Grid */}
      <div className="ov-grid">
        {/* Left Column */}
        <div className="ov-grid__col">
          {/* Readiness Overview */}
          <section className="ov-panel ov-panel--readiness">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon">{Icons.shield}</span>
                <h2>Mức Sẵn sàng Chiến đấu</h2>
              </div>
              <button className="ov-btn ov-btn--sm" onClick={() => navigate('/admin/soldiers')}>
                Chi tiết {Icons.chevronRight}
              </button>
            </div>
            <div className="ov-readiness">
              <div className="ov-readiness__chart">
                <div className="ov-readiness__ring">
                  <svg viewBox="0 0 100 100">
                    <circle className="ov-readiness__ring-bg" cx="50" cy="50" r="40" />
                    <circle 
                      className="ov-readiness__ring-a" 
                      cx="50" cy="50" r="40" 
                      strokeDasharray={`${readinessPercent.A * 2.51} 251`}
                      strokeDashoffset="0"
                    />
                    <circle 
                      className="ov-readiness__ring-b" 
                      cx="50" cy="50" r="40" 
                      strokeDasharray={`${readinessPercent.B * 2.51} 251`}
                      strokeDashoffset={`${-readinessPercent.A * 2.51}`}
                    />
                    <circle 
                      className="ov-readiness__ring-c" 
                      cx="50" cy="50" r="40" 
                      strokeDasharray={`${readinessPercent.C * 2.51} 251`}
                      strokeDashoffset={`${-(readinessPercent.A + readinessPercent.B) * 2.51}`}
                    />
                  </svg>
                  <div className="ov-readiness__center">
                    <span className="ov-readiness__total">{soldiers.length}</span>
                    <span className="ov-readiness__label">Quân nhân</span>
                  </div>
                </div>
              </div>
              <div className="ov-readiness__legend">
                <div className="ov-readiness__item ov-readiness__item--a">
                  <div className="ov-readiness__item-header">
                    <span className="ov-readiness__dot"></span>
                    <span>Mức A - Sẵn sàng cao</span>
                  </div>
                  <div className="ov-readiness__item-value">
                    <strong>{readinessDistribution.A}</strong>
                    <span>{readinessPercent.A}%</span>
                  </div>
                </div>
                <div className="ov-readiness__item ov-readiness__item--b">
                  <div className="ov-readiness__item-header">
                    <span className="ov-readiness__dot"></span>
                    <span>Mức B - Sẵn sàng</span>
                  </div>
                  <div className="ov-readiness__item-value">
                    <strong>{readinessDistribution.B}</strong>
                    <span>{readinessPercent.B}%</span>
                  </div>
                </div>
                <div className="ov-readiness__item ov-readiness__item--c">
                  <div className="ov-readiness__item-header">
                    <span className="ov-readiness__dot"></span>
                    <span>Mức C - Hạn chế</span>
                  </div>
                  <div className="ov-readiness__item-value">
                    <strong>{readinessDistribution.C}</strong>
                    <span>{readinessPercent.C}%</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Unit Distribution */}
          <section className="ov-panel">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon">{Icons.users}</span>
                <h2>Phân bố Lực lượng</h2>
              </div>
            </div>
            <div className="ov-unit-chart">
              {unitChartData.map((item) => (
                <div key={item.unit} className="ov-unit-chart__row">
                  <span className="ov-unit-chart__name">{toVietnameseDisplay(item.unit)}</span>
                  <div className="ov-unit-chart__bar">
                    <div className="ov-unit-chart__fill" style={{ width: `${item.percent}%` }}></div>
                  </div>
                  <span className="ov-unit-chart__count">{item.count}</span>
                </div>
              ))}
            </div>
            <div className="ov-unit-list">
              {unitDistribution.slice(0, 6).map((item, idx) => {
                const maxCount = unitDistribution[0]?.count || 1;
                const percent = Math.round((item.count / maxCount) * 100);
                return (
                  <div key={item.unit} className="ov-unit-item" style={{ '--delay': `${idx * 0.05}s` }}>
                    <div className="ov-unit-item__header">
                      <span className="ov-unit-item__name">{toVietnameseDisplay(item.unit)}</span>
                      <span className="ov-unit-item__count">{item.count} người</span>
                    </div>
                    <div className="ov-unit-item__bar">
                      <div className="ov-unit-item__fill" style={{ width: `${percent}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Middle Column */}
        <div className="ov-grid__col">
          {/* AI Alerts */}
          <section className="ov-panel ov-panel--alerts">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon ov-panel__icon--ai">{Icons.ai}</span>
                <h2>Cảnh báo AI</h2>
              </div>
              <div className="ov-panel__actions">
                <span className="ov-badge ov-badge--danger">{aiAlerts.length} cảnh báo</span>
                {isAdmin && (
                  <button className="ov-btn ov-btn--sm" onClick={() => setShowNotificationModal(true)}>
                    {Icons.plus} Tạo
                  </button>
                )}
              </div>
            </div>
            <div className="ov-alert-chart">
              {alertSeverityChart.items.map((item) => {
                const percent = alertSeverityChart.total > 0 ? Math.round((item.count / alertSeverityChart.total) * 100) : 0;
                return (
                  <div key={item.key} className="ov-alert-chart__item">
                    <div className="ov-alert-chart__head">
                      <span className="ov-alert-chart__dot" style={{ background: item.color }}></span>
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="ov-alert-chart__track">
                      <div className="ov-alert-chart__fill" style={{ width: `${percent}%`, background: item.color }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="ov-alerts">
              {aiAlerts.map((alert) => (
                <div key={alert.id} className={`ov-alert ov-alert--${alert.severity}`}>
                  <div className="ov-alert__icon">
                    {alert.icon}
                  </div>
                  <div className="ov-alert__content">
                    <h4 className="ov-alert__title">{alert.title}</h4>
                    <p className="ov-alert__message">{alert.message}</p>
                    <span className="ov-alert__time">{alert.time}</span>
                  </div>
                  {alert.count && (
                    <span className="ov-alert__count">{alert.count}</span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Equipment Status */}
          <section className="ov-panel">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon">{Icons.equipment}</span>
                <h2>Tình trạng Trang bị</h2>
              </div>
              <button className="ov-btn ov-btn--sm" onClick={() => navigate('/admin/equipment')}>
                Xem tất cả {Icons.chevronRight}
              </button>
            </div>
            <div className="ov-equipment-pie">
              <div className="ov-equipment-pie__ring" style={{ background: equipmentPieChart.gradient }}>
                <div className="ov-equipment-pie__center">
                  <strong>{equipmentPieChart.total}</strong>
                  <span>Tổng TB</span>
                </div>
              </div>
              <div className="ov-equipment-pie__legend">
                {equipmentPieChart.items.map((item) => (
                  <div key={item.key} className="ov-equipment-pie__legend-item">
                    <span className="ov-equipment-pie__dot" style={{ background: item.color }}></span>
                    <span>{item.label}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="ov-equipment-stats">
              <div className="ov-equipment-stat ov-equipment-stat--operational">
                <div className="ov-equipment-stat__icon">{Icons.check}</div>
                <div className="ov-equipment-stat__info">
                  <span className="ov-equipment-stat__value">{equipmentStatus.operational}</span>
                  <span className="ov-equipment-stat__label">Hoạt động</span>
                </div>
              </div>
              <div className="ov-equipment-stat ov-equipment-stat--maintenance">
                <div className="ov-equipment-stat__icon">{Icons.clock}</div>
                <div className="ov-equipment-stat__info">
                  <span className="ov-equipment-stat__value">{equipmentStatus.maintenance}</span>
                  <span className="ov-equipment-stat__label">Bảo dưỡng</span>
                </div>
              </div>
              <div className="ov-equipment-stat ov-equipment-stat--repair">
                <div className="ov-equipment-stat__icon">{Icons.warning}</div>
                <div className="ov-equipment-stat__info">
                  <span className="ov-equipment-stat__value">{equipmentStatus.repair}</span>
                  <span className="ov-equipment-stat__label">Sửa chữa</span>
                </div>
              </div>
            </div>
            <div className="ov-equipment-list">
              <h4>Trang bị gần đây</h4>
              {equipment.slice(0, 4).map((item) => (
                <div key={item.equipment_id} className="ov-equipment-item">
                  <div className="ov-equipment-item__info">
                    <span className="ov-equipment-item__name">{toVietnameseDisplay(item.name)}</span>
                    <span className="ov-equipment-item__category">{toVietnameseDisplay(item.category)}</span>
                  </div>
                  <span className={`ov-equipment-item__status ov-equipment-item__status--${normalizeStatusKey(item.status).replace(/_/g, '-')}`}>
                    {toEquipmentStatusLabel(item.status)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="ov-grid__col">
          {/* Health Overview */}
          <section className="ov-panel ov-panel--health">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon">{Icons.health}</span>
                <h2>Sức khỏe Tổng hợp</h2>
              </div>
            </div>
            <div className="ov-health-chart">
              {healthStatusChart.map((item) => (
                <div key={item.key} className="ov-health-chart__row">
                  <span className="ov-health-chart__label">{item.label}</span>
                  <div className="ov-health-chart__track">
                    <div className="ov-health-chart__fill" style={{ width: `${item.percent}%`, background: item.color }}></div>
                  </div>
                  <span className="ov-health-chart__value">{item.count}</span>
                </div>
              ))}
            </div>
            <div className="ov-health">
              <div className="ov-health__bmi">
                <div className="ov-health__bmi-value">
                  <span>{avgBmi || '--'}</span>
                  <small>BMI TB</small>
                </div>
                <p className="ov-health__bmi-desc">
                  {avgBmi && parseFloat(avgBmi) < 25 
                    ? 'Chỉ số BMI trung bình đang ở mức tốt. Duy trì chế độ luyện tập hiện tại.'
                    : 'AI gợi ý tăng bài tập cardio cho nhóm BMI > 25.'
                  }
                </p>
              </div>
              <div className="ov-health__status">
                <div className="ov-health__status-item">
                  <span className="ov-health__status-label">Đang công tác</span>
                  <span className="ov-health__status-value ov-health__status-value--active">{statusDistribution.active}</span>
                </div>
                <div className="ov-health__status-item">
                  <span className="ov-health__status-label">Đang huấn luyện</span>
                  <span className="ov-health__status-value ov-health__status-value--training">{statusDistribution.training}</span>
                </div>
                <div className="ov-health__status-item">
                  <span className="ov-health__status-label">Nghỉ phép</span>
                  <span className="ov-health__status-value ov-health__status-value--leave">{statusDistribution.leave}</span>
                </div>
                <div className="ov-health__status-item">
                  <span className="ov-health__status-label">Dự bị</span>
                  <span className="ov-health__status-value ov-health__status-value--reserve">{statusDistribution.reserve}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Recent Activities */}
          <section className="ov-panel">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon">{Icons.activity}</span>
                <h2>Hoạt động Gần đây</h2>
              </div>
            </div>
            <div className="ov-activities">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="ov-activity">
                  <div className="ov-activity__icon">
                    {activity.icon}
                  </div>
                  <div className="ov-activity__content">
                    <p>
                      <strong>{activity.action}</strong> {activity.target}
                    </p>
                    <span className="ov-activity__time">{activity.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>

      {/* Pipeline Row: Training + Requests */}
      {isAdmin && (
        <div className="ov-pipeline-row">
          {/* Training Pipeline */}
          <section className="ov-panel">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon">{Icons.training}</span>
                <h2>Tiến độ Huấn luyện</h2>
              </div>
              <button className="ov-btn ov-btn--sm" onClick={() => navigate('/admin/training')}>
                Chi tiết {Icons.chevronRight}
              </button>
            </div>
            <div className="ov-pipeline">
              {(() => {
                const scheduled = training.filter(t => normalizeTrainingStatus(t.status) === 'scheduled').length;
                const inProgress = training.filter(t => normalizeTrainingStatus(t.status) === 'in_progress').length;
                const completed = training.filter(t => normalizeTrainingStatus(t.status) === 'completed').length;
                const cancelled = training.filter(t => normalizeTrainingStatus(t.status) === 'cancelled').length;
                const total = training.length || 1;
                const steps = [
                  { label: 'Lên kế hoạch', count: scheduled, color: '#F59E0B', pct: Math.round((scheduled / total) * 100) },
                  { label: 'Đang diễn ra', count: inProgress, color: '#3B82F6', pct: Math.round((inProgress / total) * 100) },
                  { label: 'Hoàn thành', count: completed, color: '#22C55E', pct: Math.round((completed / total) * 100) },
                  { label: 'Đã hủy', count: cancelled, color: '#EF4444', pct: Math.round((cancelled / total) * 100) },
                ];
                return (
                  <>
                    <div className="ov-pipeline__stats">
                      {steps.map(s => (
                        <div key={s.label} className="ov-pipeline__stat">
                          <span className="ov-pipeline__stat-value" style={{ color: s.color }}>{s.count}</span>
                          <span className="ov-pipeline__stat-label">{s.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="ov-pipeline__bar">
                      {steps.map(s => s.count > 0 && (
                        <div key={s.label} className="ov-pipeline__bar-seg" style={{ width: `${s.pct}%`, background: s.color }} title={`${s.label}: ${s.count}`} />
                      ))}
                    </div>
                    <div className="ov-pipeline__meta">
                      <span>Tổng: <strong>{training.length}</strong> buổi</span>
                      <span>Kỳ này: <strong>{periodTraining.length}</strong></span>
                      <span>Hoàn thành: <strong>{Math.round((completed / total) * 100)}%</strong></span>
                    </div>
                  </>
                );
              })()}
            </div>
          </section>

          {/* Personnel Requests Pipeline */}
          <section className="ov-panel">
            <div className="ov-panel__header">
              <div className="ov-panel__title">
                <span className="ov-panel__icon">{Icons.bell}</span>
                <h2>Yêu cầu Nhân sự</h2>
              </div>
              <span className="ov-badge ov-badge--warning">
                {personnelRequests.filter(r => normalizeRequestStatus(r.status) === 'pending').length} chờ duyệt
              </span>
            </div>
            <div className="ov-pipeline">
              {(() => {
                const pending = personnelRequests.filter(r => normalizeRequestStatus(r.status) === 'pending').length;
                const approved = personnelRequests.filter(r => normalizeRequestStatus(r.status) === 'approved').length;
                const rejected = personnelRequests.filter(r => normalizeRequestStatus(r.status) === 'rejected').length;
                const total = personnelRequests.length || 1;
                const steps = [
                  { label: 'Chờ duyệt', count: pending, color: '#F59E0B' },
                  { label: 'Đã duyệt', count: approved, color: '#22C55E' },
                  { label: 'Từ chối', count: rejected, color: '#EF4444' },
                ];
                return (
                  <>
                    <div className="ov-pipeline__stats">
                      {steps.map(s => (
                        <div key={s.label} className="ov-pipeline__stat">
                          <span className="ov-pipeline__stat-value" style={{ color: s.color }}>{s.count}</span>
                          <span className="ov-pipeline__stat-label">{s.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="ov-pipeline__funnel">
                      {steps.map((s, i) => (
                        <div key={s.label} className="ov-pipeline__funnel-step">
                          <div className="ov-pipeline__funnel-bar" style={{ background: s.color, height: `${Math.max(Math.round((s.count / total) * 60) + 20, 20)}px` }} />
                          <span className="ov-pipeline__funnel-count" style={{ color: s.color }}>{s.count}</span>
                          <span className="ov-pipeline__funnel-label">{s.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="ov-pipeline__meta">
                      <span>Tổng: <strong>{personnelRequests.length}</strong></span>
                      <span>Kỳ này: <strong>{periodRequests.length}</strong></span>
                      <span>Tỉ lệ duyệt: <strong>{personnelRequests.length > 0 ? Math.round((approved / personnelRequests.length) * 100) : 0}%</strong></span>
                    </div>
                  </>
                );
              })()}
            </div>
          </section>
        </div>
      )}

      <section className="ov-panel ov-panel--actions ov-panel--actions-row">
        <div className="ov-panel__header">
          <div className="ov-panel__title">
            <span className="ov-panel__icon">{Icons.zap}</span>
            <h2>Thao tác Nhanh</h2>
          </div>
        </div>
        <div className="ov-quick-actions">
          <button className="ov-quick-action" onClick={() => navigate('/admin/soldiers')}>
            <span className="ov-quick-action__icon">{Icons.soldiers}</span>
            <span>Quản lý Quân nhân</span>
          </button>
          <button className="ov-quick-action" onClick={() => navigate('/admin/equipment')}>
            <span className="ov-quick-action__icon">{Icons.equipment}</span>
            <span>Quản lý Trang bị</span>
          </button>
          <button className="ov-quick-action" onClick={() => navigate('/admin/ai-maintenance')}>
            <span className="ov-quick-action__icon">{Icons.target}</span>
            <span>AI Bảo dưỡng</span>
          </button>
        </div>
      </section>

      {/* Today's Schedule Panel */}
      {todaySchedule.length > 0 && (
        <section className="ov-panel ov-panel--schedule">
          <div className="ov-panel__header">
            <div className="ov-panel__title">
              <span className="ov-panel__icon">{Icons.calendar}</span>
              <h2>Lịch Huấn luyện Hôm nay</h2>
            </div>
            <span className="ov-badge ov-badge--primary">{todaySchedule.length} buổi</span>
          </div>
          <div className="ov-schedule-list">
            {todaySchedule.map((item, idx) => (
              <div key={idx} className="ov-schedule-item">
                <div className="ov-schedule-item__time">
                  <span className="ov-schedule-item__hour">
                    {item.start_time || '08:00'}
                  </span>
                </div>
                <div className="ov-schedule-item__content">
                  <h4 className="ov-schedule-item__title">{item.title || item.program_name || 'Huấn luyện'}</h4>
                  <p className="ov-schedule-item__desc">{item.description || item.location || 'Sân tập'}</p>
                </div>
                <div className="ov-schedule-item__status">
                  <span className={`ov-schedule-status ov-schedule-status--${normalizeStatusKey(item.status || 'pending').replace(/_/g, '-')}`}>
                    {toScheduleStatusLabel(item.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="ov-modal-overlay" onClick={() => setShowExportModal(false)}>
          <div className="ov-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ov-modal__header">
              <h3>{Icons.download} Xuất Báo cáo</h3>
              <button className="ov-modal__close" onClick={() => setShowExportModal(false)}>
                {Icons.close}
              </button>
            </div>
            <div className="ov-modal__body">
              <p className="ov-modal__desc">Chọn loại dữ liệu cần xuất:</p>
              <div className="ov-export-options">
                <button 
                  className="ov-export-btn" 
                  onClick={() => handleExport('soldiers')}
                  disabled={exporting}
                >
                  <span className="ov-export-btn__icon">{Icons.soldiers}</span>
                  <span className="ov-export-btn__label">Quân nhân</span>
                  <span className="ov-export-btn__count">{soldiers.length} bản ghi</span>
                </button>
                <button 
                  className="ov-export-btn" 
                  onClick={() => handleExport('equipment')}
                  disabled={exporting}
                >
                  <span className="ov-export-btn__icon">{Icons.equipment}</span>
                  <span className="ov-export-btn__label">Trang bị</span>
                  <span className="ov-export-btn__count">{equipment.length} bản ghi</span>
                </button>
                <button 
                  className="ov-export-btn" 
                  onClick={() => handleExport('training')}
                  disabled={exporting}
                >
                  <span className="ov-export-btn__icon">{Icons.training}</span>
                  <span className="ov-export-btn__label">Huấn luyện</span>
                  <span className="ov-export-btn__count">{training.length} bản ghi</span>
                </button>
                <button 
                  className="ov-export-btn" 
                  onClick={() => handleExport('maintenance')}
                  disabled={exporting}
                >
                  <span className="ov-export-btn__icon">{Icons.maintenance}</span>
                  <span className="ov-export-btn__label">Bảo dưỡng</span>
                  <span className="ov-export-btn__count">Tất cả</span>
                </button>
              </div>
              {exporting && (
                <div className="ov-export-loading">
                  <div className="ov-spinner"></div>
                  <span>Đang xuất dữ liệu...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Notification Modal */}
      {showNotificationModal && (
        <div className="ov-modal-overlay" onClick={() => setShowNotificationModal(false)}>
          <div className="ov-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ov-modal__header">
              <h3>{Icons.bell} Tạo Thông báo mới</h3>
              <button className="ov-modal__close" onClick={() => setShowNotificationModal(false)}>
                {Icons.close}
              </button>
            </div>
            <div className="ov-modal__body">
              <div className="ov-form-group">
                <label>Loại thông báo</label>
                <div className="ov-notif-types">
                  {['info', 'warning', 'danger'].map(type => (
                    <button
                      key={type}
                      className={`ov-notif-type ov-notif-type--${type} ${newNotification.type === type ? 'active' : ''}`}
                      onClick={() => setNewNotification(prev => ({ ...prev, type }))}
                    >
                      {type === 'info' ? Icons.info : type === 'warning' ? Icons.warning : Icons.maintenance}
                      <span>{type === 'info' ? 'Thông tin' : type === 'warning' ? 'Cảnh báo' : 'Khẩn cấp'}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="ov-form-group">
                <label>Tiêu đề</label>
                <input
                  type="text"
                  className="ov-input"
                  placeholder="Nhập tiêu đề thông báo..."
                  value={newNotification.title}
                  onChange={(e) => setNewNotification(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="ov-form-group">
                <label>Nội dung</label>
                <textarea
                  className="ov-textarea"
                  placeholder="Nhập nội dung thông báo..."
                  rows={4}
                  value={newNotification.message}
                  onChange={(e) => setNewNotification(prev => ({ ...prev, message: e.target.value }))}
                />
              </div>
              <div className="ov-modal__actions">
                <button className="ov-btn ov-btn--ghost" onClick={() => setShowNotificationModal(false)}>
                  Hủy
                </button>
                <button className="ov-btn ov-btn--primary" onClick={handleCreateNotification}>
                  {Icons.plus} Tạo thông báo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Overview;
