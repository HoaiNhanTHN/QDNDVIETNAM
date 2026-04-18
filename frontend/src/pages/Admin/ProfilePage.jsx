import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import ServiceRoleSummary from '../../components/profile/ServiceRoleSummary.jsx';
import './ProfilePage.css';
import './ProfileSidebarSecurity.css';
import './ProfileAccountSecurity.css';
import './ProfilePagePortalOverrides.css';

// Icons cho Profile Page
const ProfileIcons = {
  user: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2"/>
      <path d="M5 20C5 16.134 8.134 13 12 13C15.866 13 19 16.134 19 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  email: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
      <path d="M3 7L12 13L21 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  building: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 21H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M5 21V7L13 3V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M13 21V11L19 8V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9 9V9.01M9 13V13.01M9 17V17.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  badge: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L14.4 4.4H17.6L19.6 6.4V9.6L22 12L19.6 14.4V17.6L17.6 19.6H14.4L12 22L9.6 19.6H6.4L4.4 17.6V14.4L2 12L4.4 9.6V6.4L6.4 4.4H9.6L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  location: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="12" cy="9" r="3" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
      <path d="M16 2V6M8 2V6M3 10H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 11.08V12a10 10 0 11-5.93-9.14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <polyline points="22,4 12,14.01 9,11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L4 6V12C4 16.42 7.4 20.52 12 22C16.6 20.52 20 16.42 20 12V6L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9 12L11 14L15 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  camera: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2v11z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  edit: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  save: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points="17,21 17,13 7,13 7,21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points="7,3 7,8 15,8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  eye: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 12C4.6 7.8 8.1 5.7 12 5.7C15.9 5.7 19.4 7.8 22 12C19.4 16.2 15.9 18.3 12 18.3C8.1 18.3 4.6 16.2 2 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  eyeOff: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 3L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M10.6 6C11.05 5.88 11.51 5.82 12 5.82C15.9 5.82 19.4 7.9 22 12C21.06 13.47 20.02 14.66 18.88 15.58" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6.08 8.16C4.55 9.23 3.2 10.57 2 12C4.6 16.1 8.1 18.18 12 18.18C13.57 18.18 15.07 17.84 16.49 17.16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.88 9.88C9.36 10.4 9.04 11.12 9.04 11.92C9.04 13.51 10.33 14.8 11.92 14.8C12.72 14.8 13.44 14.48 13.96 13.96" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
};
const toMaintenanceProfile = (profile) => {
  const raw = profile?.ai_recommendation?.maintenance_profile;
  if (!raw || typeof raw !== 'object') {
    return {
      is_maintenance_technician: false,
      maintenance_level: 'intermediate',
      assigned_workshop_unit: '',
      availability_status: 'available',
      current_workload: 0,
      is_team_lead: false,
      technical_specialties: [],
      equipment_categories_supported: [],
      notes: ''
    };
  }

  return {
    is_maintenance_technician: raw.is_maintenance_technician === true,
    maintenance_level: raw.maintenance_level || 'intermediate',
    assigned_workshop_unit: raw.assigned_workshop_unit || '',
    availability_status: raw.availability_status || 'available',
    current_workload: Number(raw.current_workload || 0),
    is_team_lead: raw.is_team_lead === true,
    technical_specialties: Array.isArray(raw.technical_specialties) ? raw.technical_specialties : [],
    equipment_categories_supported: Array.isArray(raw.equipment_categories_supported) ? raw.equipment_categories_supported : [],
    notes: raw.notes || ''
  };
};

const ADMIN_AVATAR_STORAGE_PREFIX = 'admin-avatar:';
const ADMIN_AVATAR_EVENT = 'admin-avatar-updated';
const ADMIN_AVATAR_MAX_SIDE = 360;
const ADMIN_AVATAR_QUALITY = 0.82;

function ProfilePage({ showAccountSecurity = false }) {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);
  const DEFAULT_SECURITY_SETTINGS = { mfa: true, deviceAlerts: true, loginShield: true };

  const localKey = (suffix) => `profile-security:${suffix}:${user?.user_id || 'anonymous'}`;
  const readLocalObject = (key, fallback) => {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch {
      return fallback;
    }
  };
  const writeLocalObject = (key, value) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore localStorage failures
    }
  };

  const avatarStorageKey = () => `${ADMIN_AVATAR_STORAGE_PREFIX}${user?.user_id || 'anonymous'}`;
  const readAvatarStorage = () => {
    const fallback = user?.avatar_url || user?.avatar || '';
    if (typeof window === 'undefined') return fallback;
    try {
      const scoped = window.localStorage.getItem(avatarStorageKey());
      if (scoped) return scoped;
      const anonymous = window.localStorage.getItem(`${ADMIN_AVATAR_STORAGE_PREFIX}anonymous`);
      return anonymous || fallback;
    } catch {
      return fallback;
    }
  };
  const writeAvatarStorage = (value) => {
    const normalized = typeof value === 'string' ? value : '';
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(avatarStorageKey(), normalized);
        if (user?.user_id) {
          window.localStorage.setItem(`${ADMIN_AVATAR_STORAGE_PREFIX}anonymous`, normalized);
        }
      } catch {
        // ignore localStorage failures
      }
    }
    window.dispatchEvent(new CustomEvent(ADMIN_AVATAR_EVENT, {
      detail: {
        userId: user?.user_id,
        avatar_url: normalized,
        avatar: normalized
      }
    }));
  };

  const parseDate = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const formatRelativeTime = (value) => {
    const date = parseDate(value);
    if (!date) return 'Không rõ thời gian';
    const diffMs = Date.now() - date.getTime();
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Hôm qua';
    if (days < 30) return `${days} ngày trước`;
    return date.toLocaleDateString('vi-VN');
  };

  const formatSyncTime = (value) => {
    if (!value) return 'Chưa đồng bộ';
    return `Đồng bộ ${formatRelativeTime(value)}`;
  };

  const parseBrowser = (userAgent = '') => {
    const ua = String(userAgent).toLowerCase();
    if (ua.includes('edg')) return 'Edge';
    if (ua.includes('chrome')) return 'Chrome';
    if (ua.includes('firefox')) return 'Firefox';
    if (ua.includes('safari')) return 'Safari';
    if (ua.includes('opera') || ua.includes('opr')) return 'Opera';
    return 'Trình duyệt khác';
  };

  const deviceKeyFromSession = (session) => {
    const ua = String(session?.user_agent || session?.description || '').trim().toLowerCase();
    const ip = String(session?.ip_address || '').trim();
    return `${ua}__${ip}`;
  };

  const buildSessionRowsFromActivities = (activities = []) => (
    activities
      .filter((item) => item?.resource === 'session')
      .map((item) => ({
        session_id: item.id,
        user_agent: item.description || 'Thiết bị không xác định',
        ip_address: item.ip_address || '—',
        created_at: item.created_at,
        status: item?.metadata?.status || (item.action === 'logout' ? 'revoked' : 'active'),
        is_active: (item?.metadata?.status || '').toLowerCase() === 'active'
      }))
  );

  const buildTrustedDevices = (sessions = [], trustedMap = {}) => {
    const sorted = [...sessions].sort((a, b) => {
      const ta = parseDate(a.created_at)?.getTime() || 0;
      const tb = parseDate(b.created_at)?.getTime() || 0;
      return tb - ta;
    });

    const byDevice = new Map();
    sorted.forEach((session) => {
      const key = deviceKeyFromSession(session);
      if (!key || byDevice.has(key)) return;
      const browser = parseBrowser(session.user_agent);
      const trusted = Boolean(trustedMap[key]);
      byDevice.set(key, {
        id: key,
        name: browser,
        meta: `${session.ip_address || 'IP không rõ'} • ${formatRelativeTime(session.created_at)}`,
        status: trusted ? 'Tin cậy' : 'Đang giám sát',
        statusKey: trusted ? 'trusted' : 'monitor',
        trusted,
        lastSeen: session.created_at
      });
    });

    return Array.from(byDevice.values()).slice(0, 8);
  };

  const computeSecurityMetrics = ({ sessions = [], trustedMap = {}, settings = {}, lastSyncedAt = null }) => {
    const now = Date.now();
    const last30DaysSessions = sessions.filter((session) => {
      const t = parseDate(session.created_at)?.getTime();
      return t ? now - t <= 30 * 24 * 60 * 60 * 1000 : false;
    });

    const untrustedRecent = last30DaysSessions.filter((session) => !trustedMap[deviceKeyFromSession(session)]);
    const abnormalSessions = untrustedRecent.length;

    const configRisks = [
      settings.mfa === false ? 1 : 0,
      settings.deviceAlerts === false ? 1 : 0,
      settings.loginShield === false ? 1 : 0
    ].reduce((sum, item) => sum + item, 0);

    const riskCount = Math.max(0, abnormalSessions + configRisks - 1);
    const scoreRaw = 100 - (abnormalSessions * 9) - (configRisks * 8);
    const score = Math.max(55, Math.min(100, scoreRaw));

    return {
      score,
      riskCount,
      abnormalSessions,
      lastSyncedAt,
      lastSyncedLabel: formatSyncTime(lastSyncedAt)
    };
  };
  const buildFallbackForm = (authUser) => {
    if (showAccountSecurity) {
      return {
        full_name: authUser?.full_name || 'Quân nhân',
        email: authUser?.email || '',
        phone: authUser?.phone || '',
        department: authUser?.unit || authUser?.department || '',
        position: authUser?.position || '',
        address: authUser?.address || ''
      };
    }
    const roleLabels = {
      system_admin: 'Quản trị hệ thống',
      admin: 'Quản trị viên',
      commander: 'Chỉ huy',
      officer: 'Sĩ quan',
      user: 'Người dùng'
    };
    return {
      full_name: authUser?.full_name || 'Quản trị viên',
      email: authUser?.email || '',
      phone: authUser?.phone || '',
      department: authUser?.unit || authUser?.department || '',
      position: roleLabels[authUser?.role] || authUser?.position || '',
      address: authUser?.address || ''
    };
  };

  const toProfileForm = (profile, authUser) => ({
    maintenance_is_technician: Boolean(profile?.ai_recommendation?.maintenance_profile?.is_maintenance_technician),
    maintenance_level: profile?.ai_recommendation?.maintenance_profile?.maintenance_level || 'intermediate',
    maintenance_workshop_unit: profile?.ai_recommendation?.maintenance_profile?.assigned_workshop_unit || '',
    maintenance_availability: profile?.ai_recommendation?.maintenance_profile?.availability_status || 'available',
    maintenance_current_workload: Number(profile?.ai_recommendation?.maintenance_profile?.current_workload || 0),
    maintenance_is_team_lead: Boolean(profile?.ai_recommendation?.maintenance_profile?.is_team_lead),
    maintenance_specialties: Array.isArray(profile?.ai_recommendation?.maintenance_profile?.technical_specialties)
      ? profile.ai_recommendation.maintenance_profile.technical_specialties
      : [],
    maintenance_equipment_categories: Array.isArray(profile?.ai_recommendation?.maintenance_profile?.equipment_categories_supported)
      ? profile.ai_recommendation.maintenance_profile.equipment_categories_supported
      : [],
    maintenance_notes: profile?.ai_recommendation?.maintenance_profile?.notes || '',
    full_name: profile?.full_name || authUser?.full_name || 'Quân nhân',
    email: profile?.work_email || profile?.personal_email || authUser?.email || '',
    phone: profile?.contact_phone || profile?.phone || authUser?.phone || '',
    department: profile?.unit || authUser?.unit || authUser?.department || '',
    position: profile?.position || profile?.rank || authUser?.position || '',
    address: profile?.address || authUser?.address || ''
  });

  const isSoldierRole = () => {
    const role = user?.role;
    return !role || role === 'user' || role === 'officer' || role === 'operator' || role === 'soldier';
  };

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(() => buildFallbackForm(user));
  const [avatarPreview, setAvatarPreview] = useState(() => readAvatarStorage());
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarDirty, setAvatarDirty] = useState(false);
  const [securitySettings, setSecuritySettings] = useState(DEFAULT_SECURITY_SETTINGS);
  const [trustedDeviceMap, setTrustedDeviceMap] = useState({});
  const [securityMetrics, setSecurityMetrics] = useState({
    score: 100,
    riskCount: 0,
    abnormalSessions: 0,
    lastSyncedAt: null,
    lastSyncedLabel: 'Chưa đồng bộ'
  });
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securitySaving, setSecuritySaving] = useState(false);
  const [securityEndpointAvailable, setSecurityEndpointAvailable] = useState(true);
  const [accountTab, setAccountTab] = useState('password');
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [maintenanceProfile, setMaintenanceProfile] = useState(() => toMaintenanceProfile(null));
  const [serviceRoleProfile, setServiceRoleProfile] = useState(null);
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [accountToast, setAccountToast] = useState(null);
  const [profileToast, setProfileToast] = useState(null);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwVisible, setPwVisible] = useState({ current: false, next: false, confirm: false });

  const securityControls = [
    {
      key: 'mfa',
      title: 'Xác thực 2 lớp',
      desc: 'OTP bắt buộc cho mọi phiên đăng nhập.',
      offImpact: 'Nếu tắt: chỉ còn mật khẩu, tài khoản dễ bị chiếm đoạt hơn khi lộ mật khẩu.'
    },
    {
      key: 'deviceAlerts',
      title: 'Cảnh báo thiết bị lạ',
      desc: 'Cảnh báo tức thời với thiết bị không tin cậy.',
      offImpact: 'Nếu tắt: đăng nhập từ thiết bị/IP lạ sẽ không được cảnh báo tức thời.'
    },
    {
      key: 'loginShield',
      title: 'Bảo vệ phiên đăng nhập',
      desc: 'Khóa phiên tự động sau 15 phút không hoạt động.',
      offImpact: 'Nếu tắt: phiên có thể tồn tại lâu hơn, tăng nguy cơ bị lợi dụng khi quên đăng xuất.'
    }
  ];

  const trustedDevices = buildTrustedDevices(sessions, trustedDeviceMap);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const isMaintenanceTechnician = Boolean(maintenanceProfile?.is_maintenance_technician);
  const isWarehouseManager = Boolean(
    serviceRoleProfile?.warehouse_is_manager === true
    || serviceRoleProfile?.ai_recommendation?.equipment_manager_profile?.is_equipment_manager === true
  );

  const handleSave = async () => {
    if (profileSaving) return;

    if (!showAccountSecurity || !isSoldierRole()) {
      const payload = {
        full_name: formData.full_name || '',
        email: formData.email || '',
        unit: formData.department || ''
      };

      setProfileSaving(true);
      try {
        const updatedUser = await api.auth.updateMe(payload);
        const nextAvatar = avatarPreview || '';

        updateUser({
          full_name: updatedUser?.full_name || formData.full_name,
          email: updatedUser?.email || formData.email,
          unit: updatedUser?.unit || formData.department,
          position: formData.position,
          avatar_url: nextAvatar,
          avatar: nextAvatar
        });

        setFormData((prev) => ({
          ...prev,
          full_name: updatedUser?.full_name || prev.full_name,
          email: updatedUser?.email || prev.email,
          department: updatedUser?.unit || prev.department
        }));
        writeAvatarStorage(nextAvatar);
        setIsEditing(false);
        setProfileToast({ type: 'success', message: 'Đã lưu thông tin thành công.' });
      } catch (error) {
        setProfileToast({ type: 'error', message: error?.message || 'Không thể lưu thông tin. Vui lòng thử lại.' });
      } finally {
        setProfileSaving(false);
      }
      return;
    }

    const payload = {
      full_name: formData.full_name || '',
      work_email: formData.email || '',
      contact_phone: formData.phone || '',
      unit: formData.department || '',
      position: formData.position || '',
      address: formData.address || '',
      soldier_photo: avatarPreview || null
    };

    setProfileSaving(true);
    try {
      const updatedProfile = await api.soldiers.updateMyProfile(payload);
      const nextAvatar = updatedProfile?.soldier_photo || updatedProfile?.avatar_url || avatarPreview || '';

      setFormData(toProfileForm(updatedProfile, user));
      setMaintenanceProfile(toMaintenanceProfile(updatedProfile));
      setServiceRoleProfile(updatedProfile);
      setAvatarPreview(nextAvatar);
      setAvatarFile(null);
      setAvatarDirty(false);
      setIsEditing(false);

      updateUser({
        full_name: updatedProfile?.full_name || formData.full_name,
        email: updatedProfile?.work_email || formData.email,
        unit: updatedProfile?.unit || formData.department,
        position: updatedProfile?.position || formData.position,
        avatar_url: nextAvatar,
        avatar: nextAvatar
      });
      writeAvatarStorage(nextAvatar || '');

      window.dispatchEvent(new CustomEvent('portal-profile-updated', {
        detail: {
          soldier_photo: nextAvatar,
          full_name: updatedProfile?.full_name || formData.full_name,
          work_email: updatedProfile?.work_email || formData.email,
          unit: updatedProfile?.unit || formData.department
        }
      }));

      setProfileToast({ type: 'success', message: 'Đã lưu thông tin thành công.' });
    } catch (error) {
      setProfileToast({ type: 'error', message: error?.message || 'Không thể lưu thông tin. Vui lòng thử lại.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });

  const compressImageFile = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(1, ADMIN_AVATAR_MAX_SIDE / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không thể xử lý ảnh.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const output = canvas.toDataURL('image/jpeg', ADMIN_AVATAR_QUALITY);
        resolve(output);
      };
      img.onerror = () => reject(new Error('Không thể tải ảnh để xử lý.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setProfileToast({ type: 'error', message: 'Vui lòng chọn tệp ảnh hợp lệ.' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileToast({ type: 'error', message: 'Ảnh tối đa 5MB. Vui lòng chọn ảnh nhỏ hơn.' });
      return;
    }

    try {
      const previewData = await compressImageFile(file);
      const safeData = previewData || await readFileAsDataUrl(file);
      setAvatarFile(file);
      setAvatarDirty(true);
      setAvatarPreview(safeData);
      writeAvatarStorage(safeData);
      updateUser({ avatar_url: safeData, avatar: safeData });
    } catch (error) {
      setProfileToast({ type: 'error', message: error?.message || 'Không thể xử lý ảnh đại diện.' });
    }

    if (event.target) {
      event.target.value = '';
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview('');
    setAvatarDirty(true);
    setIsEditing(true);
    writeAvatarStorage('');
    updateUser({ avatar_url: '', avatar: '' });
  };

  const handleToggleSetting = async (key) => {
    if (securitySaving) return;
    const nextValue = !securitySettings[key];
    const optimistic = { ...securitySettings, [key]: nextValue };
    setSecuritySettings(optimistic);

    if (!securityEndpointAvailable) {
      writeLocalObject(localKey('settings'), optimistic);
      return;
    }

    setSecuritySaving(true);
    try {
      const saved = await api.auth.updateSecuritySettings({ [key]: nextValue });
      setSecuritySettings({
        mfa: saved?.mfa !== false,
        deviceAlerts: saved?.deviceAlerts !== false,
        loginShield: saved?.loginShield !== false
      });
    } catch {
      // If backend does not have this endpoint yet, fallback to local persistence.
      setSecurityEndpointAvailable(false);
      writeLocalObject(localKey('settings'), optimistic);
      setSecuritySettings(optimistic);
    } finally {
      setSecuritySaving(false);
    }
  };

  const handleToggleTrustedDevice = async (deviceId) => {
    if (securitySaving) return;
    const nextMap = { ...trustedDeviceMap, [deviceId]: !trustedDeviceMap[deviceId] };
    setTrustedDeviceMap(nextMap);

    if (!securityEndpointAvailable) {
      writeLocalObject(localKey('trusted-devices'), nextMap);
      return;
    }

    setSecuritySaving(true);
    try {
      const saved = await api.auth.updateSecuritySettings({ trusted_devices: nextMap });
      setTrustedDeviceMap(saved?.trusted_devices && typeof saved.trusted_devices === 'object' ? saved.trusted_devices : nextMap);
    } catch {
      setSecurityEndpointAvailable(false);
      writeLocalObject(localKey('trusted-devices'), nextMap);
      setTrustedDeviceMap(nextMap);
    } finally {
      setSecuritySaving(false);
    }
  };

  const loadSecurityTelemetry = async () => {
    setSecurityLoading(true);
    try {
      const activities = await api.auth.myActivity(180);
      let savedSettings = null;
      if (securityEndpointAvailable) {
        try {
          savedSettings = await api.auth.getSecuritySettings();
          setSecurityEndpointAvailable(true);
        } catch (error) {
          if (error?.status === 404) {
            setSecurityEndpointAvailable(false);
          }
          savedSettings = {
            ...readLocalObject(localKey('settings'), DEFAULT_SECURITY_SETTINGS),
            trusted_devices: readLocalObject(localKey('trusted-devices'), {})
          };
        }
      } else {
        savedSettings = {
          ...readLocalObject(localKey('settings'), DEFAULT_SECURITY_SETTINGS),
          trusted_devices: readLocalObject(localKey('trusted-devices'), {})
        };
      }

      const rows = buildSessionRowsFromActivities(Array.isArray(activities) ? activities : []);
      const nextSettings = {
        mfa: savedSettings?.mfa !== false,
        deviceAlerts: savedSettings?.deviceAlerts !== false,
        loginShield: savedSettings?.loginShield !== false
      };
      const nextTrustedDevices = savedSettings?.trusted_devices && typeof savedSettings.trusted_devices === 'object'
        ? savedSettings.trusted_devices
        : {};

      setSessions(rows);
      setSecuritySettings(nextSettings);
      setTrustedDeviceMap(nextTrustedDevices);
      const nowIso = new Date().toISOString();
      setSecurityMetrics(computeSecurityMetrics({
        sessions: rows,
        trustedMap: nextTrustedDevices,
        settings: nextSettings,
        lastSyncedAt: nowIso
      }));
    } catch {
      setSessions([]);
      setSecurityMetrics((prev) => ({
        ...prev,
        lastSyncedAt: new Date().toISOString(),
        lastSyncedLabel: 'Không thể đồng bộ tự động'
      }));
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleSecurityScan = () => {
    loadSecurityTelemetry();
  };

  useEffect(() => {
    if (!accountToast) return undefined;
    const timeout = setTimeout(() => setAccountToast(null), 3000);
    return () => clearTimeout(timeout);
  }, [accountToast]);

  useEffect(() => {
    if (!showAccountSecurity || accountTab !== 'sessions') {
      return;
    }
    const loadSessions = async () => {
      setSessionsLoading(true);
      try {
        const activities = await api.auth.myActivity(180);
        const rows = buildSessionRowsFromActivities(Array.isArray(activities) ? activities : []);
        setSessions(rows);
      } catch {
        setSessions([]);
      } finally {
        setSessionsLoading(false);
      }
    };
    loadSessions();
  }, [accountTab, showAccountSecurity]);

  useEffect(() => {
    setSecurityMetrics((prev) => computeSecurityMetrics({
      sessions,
      trustedMap: trustedDeviceMap,
      settings: securitySettings,
      lastSyncedAt: prev.lastSyncedAt
    }));
  }, [securitySettings]);

  useEffect(() => {
    setSecurityMetrics((prev) => computeSecurityMetrics({
      sessions,
      trustedMap: trustedDeviceMap,
      settings: securitySettings,
      lastSyncedAt: prev.lastSyncedAt
    }));
  }, [trustedDeviceMap, sessions]);

  useEffect(() => {
    setSecurityEndpointAvailable(true);
    loadSecurityTelemetry();
  }, [user?.user_id]);

  useEffect(() => {
    let ignore = false;
    const syncProfile = async () => {
      const fallback = buildFallbackForm(user);
      if (!ignore) {
        setFormData(fallback);
        setMaintenanceProfile(toMaintenanceProfile(null));
        setServiceRoleProfile(null);
        if (!avatarDirty) {
          setAvatarPreview(readAvatarStorage());
        }
      }

      if (!showAccountSecurity) {
        return;
      }

      if (isSoldierRole()) {
        try {
          const profile = await api.soldiers.myProfile();
          if (!ignore && profile) {
            setFormData(toProfileForm(profile, user));
            setMaintenanceProfile(toMaintenanceProfile(profile));
            setServiceRoleProfile(profile);
            if (!avatarDirty) {
              setAvatarPreview(profile.soldier_photo || profile.avatar_url || readAvatarStorage());
            }
          }
        } catch {
          // Keep fallback values when soldier profile is unavailable.
        }
      } else {
        try {
          const profile = await api.auth.me();
          if (!ignore && profile) {
            setFormData((prev) => ({
              ...prev,
              full_name: profile?.full_name || prev.full_name,
              email: profile?.email || prev.email,
              department: profile?.unit || prev.department
            }));
          }
        } catch {
          // Keep fallback values when user profile endpoint is unavailable.
        }
      }
    };

    syncProfile();
    return () => {
      ignore = true;
    };
  }, [showAccountSecurity, user, avatarDirty]);

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    if (!pwForm.current || !pwForm.next || !pwForm.confirm) {
      setAccountToast({ type: 'error', message: 'Vui lòng nhập đầy đủ thông tin mật khẩu.' });
      return;
    }
    if (pwForm.next.length < 6) {
      setAccountToast({ type: 'error', message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setAccountToast({ type: 'error', message: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    setPwSubmitting(true);
    try {
      await api.auth.changePassword({
        currentPassword: pwForm.current,
        newPassword: pwForm.next
      });
      setPwForm({ current: '', next: '', confirm: '' });
      setAccountToast({ type: 'success', message: 'Đổi mật khẩu thành công.' });
    } catch (error) {
      setAccountToast({ type: 'error', message: error.message || 'Đổi mật khẩu thất bại.' });
    } finally {
      setPwSubmitting(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setPwVisible((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const formatDateTime = (value) => {
    if (!value) return '—';
    return new Date(value).toLocaleString('vi-VN');
  };

  // Lấy chữ cái đầu cho avatar
  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const renderAccountSecurity = () => (
    <section className="mil-account-security mil-account-security--standalone">
      <div className="mil-account-security__head">
        <div>
          <h3>Tài khoản & bảo mật</h3>
          <p>Đổi mật khẩu và theo dõi phiên đăng nhập một cách gọn gàng.</p>
        </div>
        <div className="mil-account-security__tabs">
          <button
            type="button"
            className={`mil-account-security__tab ${accountTab === 'password' ? 'is-active' : ''}`}
            onClick={() => setAccountTab('password')}
          >
            Đổi mật khẩu
          </button>
          <button
            type="button"
            className={`mil-account-security__tab ${accountTab === 'sessions' ? 'is-active' : ''}`}
            onClick={() => setAccountTab('sessions')}
          >
            Phiên đăng nhập
          </button>
        </div>
      </div>

      {accountToast && (
        <div className={`mil-account-security__toast mil-account-security__toast--${accountToast.type}`}>
          {accountToast.message}
        </div>
      )}

      {accountTab === 'password' && (
        <form onSubmit={handlePasswordChange} className="mil-account-security__form mil-account-security__form--compact">
          <label className="mil-account-security__field">
            Mật khẩu hiện tại
            <div className="mil-password-field">
              <input
                type={pwVisible.current ? 'text' : 'password'}
                autoComplete="current-password"
                value={pwForm.current}
                onChange={(event) => setPwForm((prev) => ({ ...prev, current: event.target.value }))}
              />
              <button
                type="button"
                className="mil-password-field__toggle"
                onClick={() => togglePasswordVisibility('current')}
                aria-label={pwVisible.current ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
              >
                {pwVisible.current ? ProfileIcons.eyeOff : ProfileIcons.eye}
              </button>
            </div>
          </label>
          <label className="mil-account-security__field">
            Mật khẩu mới
            <div className="mil-password-field">
              <input
                type={pwVisible.next ? 'text' : 'password'}
                autoComplete="new-password"
                value={pwForm.next}
                onChange={(event) => setPwForm((prev) => ({ ...prev, next: event.target.value }))}
              />
              <button
                type="button"
                className="mil-password-field__toggle"
                onClick={() => togglePasswordVisibility('next')}
                aria-label={pwVisible.next ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
              >
                {pwVisible.next ? ProfileIcons.eyeOff : ProfileIcons.eye}
              </button>
            </div>
          </label>
          <label className="mil-account-security__field mil-account-security__field--full">
            Xác nhận mật khẩu mới
            <div className="mil-password-field">
              <input
                type={pwVisible.confirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={pwForm.confirm}
                onChange={(event) => setPwForm((prev) => ({ ...prev, confirm: event.target.value }))}
              />
              <button
                type="button"
                className="mil-password-field__toggle"
                onClick={() => togglePasswordVisibility('confirm')}
                aria-label={pwVisible.confirm ? 'Ẩn xác nhận mật khẩu mới' : 'Hiện xác nhận mật khẩu mới'}
              >
                {pwVisible.confirm ? ProfileIcons.eyeOff : ProfileIcons.eye}
              </button>
            </div>
          </label>
          <div className="mil-account-security__actions mil-account-security__actions--compact">
            <button type="submit" className="mil-profile__btn mil-profile__btn--edit" disabled={pwSubmitting}>
              {pwSubmitting ? 'Đang xử lý...' : 'Đổi mật khẩu'}
            </button>
          </div>
        </form>
      )}

      {accountTab === 'sessions' && (
        <div className="mil-account-security__sessions">
          {sessionsLoading ? (
            <p className="mil-account-security__empty">Đang tải phiên đăng nhập...</p>
          ) : sessions.length === 0 ? (
            <p className="mil-account-security__empty">Không có dữ liệu phiên đăng nhập.</p>
          ) : (
            <div className="mil-account-security__table-wrap">
              <table className="mil-account-security__table">
                <thead>
                  <tr>
                    <th>Thiết bị</th>
                    <th>IP</th>
                    <th>Đăng nhập</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session, index) => (
                    <tr key={session.session_id || index}>
                      <td>{session.device || session.user_agent || 'Không rõ'}</td>
                      <td>{session.ip_address || session.ip || '—'}</td>
                      <td>{formatDateTime(session.login_at || session.created_at)}</td>
                      <td>{session.is_active || session.status === 'active' ? 'Đang hoạt động' : 'Đã hết hạn'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );

  return (
    <div className={`mil-profile${showAccountSecurity ? ' mil-profile--portal' : ''}`}>
      {/* Header Section */}
      <div className="mil-profile__header">
        <div className="mil-profile__header-content">
          <div className="mil-profile__header-icon">
            {ProfileIcons.shield}
          </div>
          <div className="mil-profile__header-text">
            <h1>{showAccountSecurity ? 'Thông tin cá nhân' : 'Hồ Sơ Cán Bộ'}</h1>
            <p>{showAccountSecurity ? 'Quản lý thông tin tài khoản và bảo mật cá nhân' : 'Quản lý thông tin tài khoản và hồ sơ cá nhân'}</p>
          </div>
        </div>
        <div className="mil-profile__header-badge">
          <span className="mil-profile__status-dot"></span>
          Đang hoạt động
        </div>
      </div>

      <div className="mil-profile__body">
        <div className="mil-profile__main-column">
        {/* Left Section - Main Info Card */}
        <div className="mil-profile__main">
          {profileToast && (
            <div className={`mil-account-security__toast mil-account-security__toast--${profileToast.type}`} role="status" aria-live="polite">
              {profileToast.message}
            </div>
          )}

          {/* Avatar & Identity Section */}
          <div className="mil-profile__identity">
            <div className="mil-profile__avatar-wrapper">
              <div className="mil-profile__avatar">
                {avatarPreview ? (
                  <img src={avatarPreview} alt={`Ảnh đại diện của ${formData.full_name}`} />
                ) : (
                  <span>{getInitials(formData.full_name)}</span>
                )}
              </div>
              <button type="button" className="mil-profile__avatar-edit" onClick={handleAvatarClick} aria-label="Cập nhật ảnh đại diện">
                {ProfileIcons.camera}
              </button>
              {avatarPreview && (
                <button type="button" className="mil-profile__avatar-remove" onClick={handleRemoveAvatar} aria-label="Xóa ảnh đại diện">
                  {ProfileIcons.x}
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarChange}
              />
            </div>
            <div className="mil-profile__identity-info">
              <div className="mil-profile__rank-badge">
                {ProfileIcons.badge}
                <span>{formData.position}</span>
              </div>
              <h2 className="mil-profile__name">{formData.full_name}</h2>
              <p className="mil-profile__unit">
                {ProfileIcons.building}
                <span>{formData.department}</span>
              </p>
            </div>
          </div>

          {/* Info Fields */}
          <div className="mil-profile__fields">
            <div className="mil-profile__field">
              <div className="mil-profile__field-icon">
                {ProfileIcons.user}
              </div>
              <div className="mil-profile__field-content">
                <label>Họ và tên</label>
                {isEditing ? (
                  <input type="text" name="full_name" value={formData.full_name} onChange={handleChange} />
                ) : (
                  <span>{formData.full_name}</span>
                )}
              </div>
            </div>

            <div className="mil-profile__field">
              <div className="mil-profile__field-icon">
                {ProfileIcons.email}
              </div>
              <div className="mil-profile__field-content">
                <label>Email liên hệ</label>
                {isEditing ? (
                  <input type="email" name="email" value={formData.email} onChange={handleChange} />
                ) : (
                  <span>{formData.email}</span>
                )}
              </div>
            </div>

            <div className="mil-profile__field">
              <div className="mil-profile__field-icon">
                {ProfileIcons.phone}
              </div>
              <div className="mil-profile__field-content">
                <label>Số điện thoại</label>
                {isEditing ? (
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} />
                ) : (
                  <span>{formData.phone}</span>
                )}
              </div>
            </div>

            <div className="mil-profile__field">
              <div className="mil-profile__field-icon">
                {ProfileIcons.building}
              </div>
              <div className="mil-profile__field-content">
                <label>Đơn vị công tác</label>
                {isEditing ? (
                  <input type="text" name="department" value={formData.department} onChange={handleChange} />
                ) : (
                  <span>{formData.department}</span>
                )}
              </div>
            </div>

            <div className="mil-profile__field">
              <div className="mil-profile__field-icon">
                {ProfileIcons.badge}
              </div>
              <div className="mil-profile__field-content">
                <label>Chức vụ</label>
                {isEditing ? (
                  <input type="text" name="position" value={formData.position} onChange={handleChange} />
                ) : (
                  <span>{formData.position}</span>
                )}
              </div>
            </div>

            <div className="mil-profile__field">
              <div className="mil-profile__field-icon">
                {ProfileIcons.location}
              </div>
              <div className="mil-profile__field-content">
                <label>Địa chỉ</label>
                {isEditing ? (
                  <input type="text" name="address" value={formData.address} onChange={handleChange} />
                ) : (
                  <span>{formData.address}</span>
                )}
              </div>
            </div>

            {(isMaintenanceTechnician || isWarehouseManager) && (
              <div className="mil-profile__field" style={{ gridColumn: '1 / -1' }}>
                <div className="mil-profile__field-content">
                  <label style={{ fontWeight: 700 }}>Vai trò nghiệp vụ</label>
                  <ServiceRoleSummary profile={serviceRoleProfile} />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mil-profile__actions">
            {isEditing ? (
              <>
                <button type="button" className="mil-profile__btn mil-profile__btn--cancel" onClick={() => setIsEditing(false)}>
                  {ProfileIcons.x}
                  <span>Hủy bỏ</span>
                </button>
                <button type="button" className="mil-profile__btn mil-profile__btn--save" onClick={handleSave} disabled={profileSaving}>
                  {ProfileIcons.save}
                  <span>{profileSaving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                </button>
              </>
            ) : (
              <button type="button" className="mil-profile__btn mil-profile__btn--edit" onClick={() => setIsEditing(true)}>
                {ProfileIcons.edit}
                <span>Chỉnh sửa thông tin</span>
              </button>
            )}
          </div>

        </div>

  {showAccountSecurity && renderAccountSecurity()}
  </div>

        {/* Right Section - Stats */}
        <div className="mil-profile__sidebar">
          <div className="mil-profile__stats-header">
            <h3>Thống kê hoạt động</h3>
          </div>

          <div className="mil-profile__stats">
            <div className="mil-profile__stat mil-profile__stat--days">
              <div className="mil-profile__stat-icon">
                {ProfileIcons.calendar}
              </div>
              <div className="mil-profile__stat-info">
                <span className="mil-profile__stat-value">156</span>
                <span className="mil-profile__stat-label">Ngày hoạt động</span>
              </div>
            </div>

            <div className="mil-profile__stat mil-profile__stat--tasks">
              <div className="mil-profile__stat-icon">
                {ProfileIcons.check}
              </div>
              <div className="mil-profile__stat-info">
                <span className="mil-profile__stat-value">1,234</span>
                <span className="mil-profile__stat-label">Thao tác hoàn thành</span>
              </div>
            </div>

            <div className="mil-profile__stat mil-profile__stat--rating">
              <div className="mil-profile__stat-icon">
                {ProfileIcons.star}
              </div>
              <div className="mil-profile__stat-info">
                <span className="mil-profile__stat-value">A+</span>
                <span className="mil-profile__stat-label">Đánh giá hiệu suất</span>
              </div>
            </div>
          </div>

          {/* Security Status */}
          <div className="mil-profile__security">
            <header className="mil-security__header">
              <div>
                <p className="mil-security__eyebrow">Bảo mật tài khoản</p>
                <h4>Trung tâm an toàn đăng nhập</h4>
                <small>{securityLoading ? 'Đang quét an toàn...' : securityMetrics.lastSyncedLabel}</small>
              </div>
              <button type="button" className="mil-security__scan" onClick={handleSecurityScan} disabled={securityLoading}>
                <span aria-hidden="true">{ProfileIcons.shield}</span>
                {securityLoading ? 'Đang quét...' : 'Quét an toàn'}
              </button>
            </header>

            <div className="mil-security__overview">
              <article>
                <span>Điểm an toàn</span>
                <strong>{securityMetrics.score}%</strong>
                <small>{securityMetrics.score >= 80 ? 'Mức an toàn tốt' : 'Cần tăng cường bảo mật'}</small>
              </article>
              <article>
                <span>Rủi ro phát hiện</span>
                <strong>{securityMetrics.riskCount}</strong>
                <small>30 ngày gần nhất</small>
              </article>
              <article>
                <span>Phiên bất thường</span>
                <strong>{securityMetrics.abnormalSessions}</strong>
                <small>Đang giám sát</small>
              </article>
            </div>

            <div className="mil-security__controls">
              {securityControls.map((control) => (
                <div key={control.key} className="mil-security__control">
                  <div>
                    <p>{control.title}</p>
                    <small>{control.desc}</small>
                    {!securitySettings[control.key] && (
                      <small className="mil-security__impact">{control.offImpact}</small>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`mil-security__toggle ${securitySettings[control.key] ? 'is-on' : ''}`}
                    onClick={() => handleToggleSetting(control.key)}
                    aria-pressed={securitySettings[control.key]}
                    aria-label={`${control.title}: ${securitySettings[control.key] ? 'Đang bật' : 'Đang tắt'}`}
                    disabled={securitySaving}
                  >
                    <span />
                  </button>
                </div>
              ))}
            </div>

            <div className="mil-security__devices">
              <header>
                <div>
                  <p>Thiết bị đáng tin cậy</p>
                  <small>Tự động thu hồi sau 30 ngày không hoạt động</small>
                </div>
                <button type="button" className="mil-security__manage" onClick={handleSecurityScan}>Làm mới danh sách</button>
              </header>
              <ul>
                {trustedDevices.length === 0 && (
                  <li className="mil-security__device-empty">Chưa có dữ liệu thiết bị đăng nhập gần đây.</li>
                )}
                {trustedDevices.map((device) => (
                  <li key={device.id}>
                    <div className="mil-security__device-info">
                      <span className={`mil-security__device-dot mil-security__device-dot--${device.statusKey}`} aria-hidden="true" />
                      <div>
                        <strong>{device.name}</strong>
                        <span>{device.meta}</span>
                      </div>
                    </div>
                    <div className="mil-security__device-actions">
                      <span className={`mil-security__device-status mil-security__device-status--${device.statusKey}`}>
                        {device.status}
                      </span>
                      <button
                        type="button"
                        className="mil-security__device-btn"
                        onClick={() => handleToggleTrustedDevice(device.id)}
                        disabled={securitySaving}
                      >
                        {device.trusted ? 'Thu hồi tin cậy' : 'Đánh dấu tin cậy'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
