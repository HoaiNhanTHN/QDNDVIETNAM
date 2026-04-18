import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { subscribeNotificationMutations } from '../../utils/notificationEvents.js';
import { readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT, getLocaleFromLanguage } from '../../utils/systemSettings.js';
import './Header.css';

// Premium Modern Icons - Bộ icon thiết kế mới hoàn toàn
const Icons = {
  // Search icon - Kính lúp hiện đại
  search: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M20 20L16.5 16.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
  ),
  // Bell icon - Chuông thông báo đẹp
  bell: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 3C8.13 3 5 6.13 5 10V14L3 17H21L19 14V10C19 6.13 15.87 3 12 3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9 21C9.79 21.63 10.85 22 12 22C13.15 22 14.21 21.63 15 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="12" cy="3" r="1.5" fill="currentColor"/>
    </svg>
  ),
  // Chevron down - Mũi tên xuống mượt
  chevronDown: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // User profile icon - Avatar người dùng đẹp
  user: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2"/>
      <path d="M5 20C5 16.134 8.134 13 12 13C15.866 13 19 16.134 19 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Shield with lock - Bảo mật
  shield: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L4 6V12C4 16.42 7.4 20.52 12 22C16.6 20.52 20 16.42 20 12V6L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="9" y="10" width="6" height="5" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M12 8V10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="12" cy="12.5" r="0.75" fill="currentColor"/>
    </svg>
  ),
  // Clock history - Lịch sử hoạt động
  clock: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/>
      <path d="M12 7V12L15.5 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // Help/Question - Hướng dẫn
  help: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/>
      <path d="M9 9C9 7.343 10.343 6 12 6C13.657 6 15 7.343 15 9C15 10.306 14.165 11.417 13 11.829V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="12" cy="16.5" r="1" fill="currentColor"/>
    </svg>
  ),
  // Headset support - Hỗ trợ kỹ thuật
  headphones: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 13V12C4 7.582 7.582 4 12 4C16.418 4 20 7.582 20 12V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <rect x="2" y="13" width="4" height="6" rx="2" stroke="currentColor" strokeWidth="2"/>
      <rect x="18" y="13" width="4" height="6" rx="2" stroke="currentColor" strokeWidth="2"/>
      <path d="M20 19V20C20 20.552 19.552 21 19 21H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Logout - Đăng xuất đẹp
  logout: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 21H5C3.895 21 3 20.105 3 19V5C3 3.895 3.895 3 5 3H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M16 17L21 12L16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Settings gear - Cài đặt
  settings: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
      <path d="M12 2V4M12 20V22M2 12H4M20 12H22M4.93 4.93L6.34 6.34M17.66 17.66L19.07 19.07M4.93 19.07L6.34 17.66M17.66 6.34L19.07 4.93" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Warning triangle - Cảnh báo
  warning: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 3L2 21H22L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M12 9V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="12" cy="17" r="1" fill="currentColor"/>
    </svg>
  ),
  // Info circle - Thông tin
  info: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/>
      <path d="M12 16V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="12" cy="8" r="1" fill="currentColor"/>
    </svg>
  ),
  // Success checkmark - Thành công
  success: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/>
      <path d="M8 12L11 15L16 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // Danger X - Nguy hiểm
  danger: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/>
      <path d="M15 9L9 15M9 9L15 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Check mark - Dấu tích
  check: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 12L9 17L20 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // Close X - Đóng
  close: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
  ),
  // Arrow right - Mũi tên phải
  arrowRight: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 12H20M20 12L14 6M20 12L14 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // Plus icon - thêm mới
  plus: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 5V19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M5 12H19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </svg>
  ),
  // Team/Soldiers - Quân nhân
  soldiers: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="9" cy="7" r="3" stroke="currentColor" strokeWidth="2"/>
      <path d="M2 20C2 16.134 5.134 13 9 13C12.866 13 16 16.134 16 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="17" cy="8" r="2.5" stroke="currentColor" strokeWidth="2"/>
      <path d="M22 20C22 17.239 19.761 15 17 15C15.5 15 14.5 15.5 14 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Tools/Equipment - Trang bị
  equipment: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14.7 6.3C14.3 6.7 14.3 7.3 14.7 7.7L16.3 9.3C16.7 9.7 17.3 9.7 17.7 9.3L21.5 5.5C22.5 7.8 22 10.6 20 12.5C18 14.5 15.2 15 12.9 14L6 21C5.2 21.8 3.8 21.8 3 21C2.2 20.2 2.2 18.8 3 18L10 11.1C9 8.8 9.5 6 11.5 4C13.5 2 16.2 1.5 18.5 2.5L14.7 6.3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // Graduation cap - Huấn luyện
  training: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 4L2 9L12 14L22 9L12 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6 11V17C6 17 8.5 20 12 20C15.5 20 18 17 18 17V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M22 9V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Document report - Báo cáo
  reports: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 2H6C4.895 2 4 2.895 4 4V20C4 21.105 4.895 22 6 22H18C19.105 22 20 21.105 20 20V8L14 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M14 2V8H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8 13H16M8 17H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Verified badge - Badge chức vụ
  verified: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L14.4 4.4H17.6L19.6 6.4V9.6L22 12L19.6 14.4V17.6L17.6 19.6H14.4L12 22L9.6 19.6H6.4L4.4 17.6V14.4L2 12L4.4 9.6V6.4L6.4 4.4H9.6L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8.5 12L10.5 14L15.5 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // Star/Crown for role
  crown: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 17L5 8L9 12L12 4L15 12L19 8L21 17H3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M3 17H21V20C21 20.552 20.552 21 20 21H4C3.448 21 3 20.552 3 20V17Z" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  // Fingerprint/Security
  fingerprint: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 11V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M8 14C8 11.79 9.79 10 12 10C14.21 10 16 11.79 16 14V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M5 16V14C5 10.134 8.134 7 12 7C15.866 7 19 10.134 19 14V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M2 17V14C2 8.477 6.477 4 12 4C17.523 4 22 8.477 22 14V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Email/Contact
  email: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
      <path d="M3 7L12 13L21 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // Edit/Pencil
  edit: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16.475 5.408L18.592 7.525M17.836 3.347L12.109 9.074C11.81 9.373 11.611 9.758 11.54 10.175L11 13L13.825 12.46C14.242 12.389 14.627 12.19 14.926 11.891L20.653 6.164C21.116 5.701 21.116 4.953 20.653 4.49L19.51 3.347C19.047 2.884 18.299 2.884 17.836 3.347Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5 20H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Activity chart
  activity: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 12H6L9 3L15 21L18 12H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  // External link
  external: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 13V19C18 20.105 17.105 21 16 21H5C3.895 21 3 20.105 3 19V8C3 6.895 3.895 6 5 6H11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M15 3H21V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10 14L21 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Key/Password
  key: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="8" cy="15" r="5" stroke="currentColor" strokeWidth="2"/>
      <path d="M12 11L21 2M21 2H16M21 2V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M18 5L15 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  // Trash/Delete - Xóa
  trash: (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 6H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M8 6V4C8 3.448 8.448 3 9 3H15C15.552 3 16 3.448 16 4V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M5 6L6 20C6 20.552 6.448 21 7 21H17C17.552 21 18 20.552 18 20L19 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10 10V17M14 10V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  )
};

const mapNotificationTone = (type) => {
  switch (type) {
    case 'bao_duong':
      return 'warning';
    case 'huan_luyen':
      return 'success';
    case 'he_thong':
      return 'info';
    default:
      return 'info';
  }
};

const formatRelativeTime = (value, locale = 'vi') => {
  if (!value) {
    return locale === 'en' ? 'Just now' : 'Vừa xong';
  }
  const target = new Date(value);
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const formatter = new Intl.RelativeTimeFormat(locale === 'en' ? 'en' : 'vi', { numeric: 'auto' });
  const minutes = Math.round(diffMs / 60000);
  if (Math.abs(minutes) < 60) {
    return formatter.format(minutes, 'minute');
  }
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) {
    return formatter.format(hours, 'hour');
  }
  const days = Math.round(hours / 24);
  return formatter.format(days, 'day');
};

// Quick access items for search
const quickAccessItems = [
  { label: 'Quản lý quân nhân', path: '/admin/soldiers', icon: 'soldiers' },
  { label: 'Quản lý trang bị', path: '/admin/equipment', icon: 'equipment' },
  { label: 'Huấn luyện', path: '/admin/training', icon: 'training' },
  { label: 'Báo cáo & Thống kê', path: '/admin/reports', icon: 'reports' },
];

const HEADER_TRANSLATIONS = {
  'Xin chào,': 'Hello,',
  'Tìm kiếm chức năng...': 'Search features...',
  'Truy cập nhanh': 'Quick access',
  'Không tìm thấy kết quả': 'No results found',
  'Thông báo': 'Notifications',
  'Đánh dấu đã đọc': 'Mark all as read',
  'Đang tải thông báo...': 'Loading notifications...',
  'Hiện chưa có thông báo mới.': 'No new notifications.',
  'Tạo thông báo đầu tiên': 'Create first notification',
  'Sửa thông báo': 'Edit notification',
  'Tạo thông báo mới': 'Create notification',
  'Tiêu đề': 'Title',
  'Nội dung': 'Content',
  'Loại thông báo': 'Notification type',
  'Hệ thống': 'System',
  'Bảo dưỡng': 'Maintenance',
  'Huấn luyện': 'Training',
  'Hủy': 'Cancel',
  'Đang lưu...': 'Saving...',
  'Cập nhật': 'Update',
  'Tạo mới': 'Create',
  'Thêm thông báo mới': 'Add notification',
  'Xem tất cả thông báo': 'View all notifications',
  'Thông tin cá nhân': 'Profile information',
  'Cài đặt hệ thống': 'System settings',
  'Quản lý người dùng': 'User management',
  'Nhật ký hệ thống': 'System logs',
  'Thông báo hệ thống': 'System notifications',
  'Đăng xuất': 'Sign out',
  'Trạng thái:': 'Status:',
  'Đang hoạt động': 'Active',
  'Đăng nhập lần cuối:': 'Last login:',
  'Hôm nay,': 'Today,',
  'Quản trị hệ thống': 'System administrator',
  'Quản trị viên': 'Administrator',
  'Chỉ huy': 'Commander',
  'Sĩ quan': 'Officer',
  'Người dùng': 'User',
  'Đơn vị: Tiểu đoàn 1': 'Unit: Battalion 1',
  'Quản lý quân nhân': 'Personnel management',
  'Quản lý trang bị': 'Equipment management',
  'Báo cáo & Thống kê': 'Reports & analytics'
};

const ADMIN_AVATAR_STORAGE_PREFIX = 'admin-avatar:';
const ADMIN_AVATAR_EVENT = 'admin-avatar-updated';

const getAdminAvatarStorageKey = (userId) => `${ADMIN_AVATAR_STORAGE_PREFIX}${userId || 'anonymous'}`;

const readStoredAdminAvatar = (userId) => {
  if (typeof window === 'undefined') return '';
  try {
    return (
      window.localStorage.getItem(getAdminAvatarStorageKey(userId))
      || window.localStorage.getItem(getAdminAvatarStorageKey('anonymous'))
      || ''
    );
  } catch {
    return '';
  }
};

function Header({ onToggleSidebar, onToggleMobile }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const [showCreateNotif, setShowCreateNotif] = useState(false);
  const [editingNotif, setEditingNotif] = useState(null);
  const [notifForm, setNotifForm] = useState({ title: '', message: '', type: 'he_thong' });
  const [notifSaving, setNotifSaving] = useState(false);
  const [storedAvatar, setStoredAvatar] = useState(() => readStoredAdminAvatar(user?.user_id));
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());
    const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
    const t = (value) => (isEnglish ? (HEADER_TRANSLATIONS[value] || value) : value);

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
    const key = getAdminAvatarStorageKey(user?.user_id);
    const userAvatar = user?.avatar_url || user?.avatar || '';

    if (userAvatar) {
      setStoredAvatar(userAvatar);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(key, userAvatar);
        } catch {
          // ignore storage failures
        }
      }
      return;
    }

    setStoredAvatar(readStoredAdminAvatar(user?.user_id));
  }, [user?.user_id, user?.avatar_url, user?.avatar]);

  useEffect(() => {
    const syncAvatar = (nextUserId) => {
      setStoredAvatar(readStoredAdminAvatar(nextUserId ?? user?.user_id));
    };

    const handleAvatarUpdated = (event) => {
      const detail = event?.detail || {};
      if (detail.userId && user?.user_id && String(detail.userId) !== String(user.user_id)) {
        return;
      }
      syncAvatar(detail.userId);
    };

    const handleStorage = (event) => {
      const expectedKey = getAdminAvatarStorageKey(user?.user_id);
      if (event.key === expectedKey || event.key === null) {
        syncAvatar();
      }
    };

    window.addEventListener(ADMIN_AVATAR_EVENT, handleAvatarUpdated);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(ADMIN_AVATAR_EVENT, handleAvatarUpdated);
      window.removeEventListener('storage', handleStorage);
    };
  }, [user?.user_id]);

  const userMenuRef = useRef(null);
  const notificationRef = useRef(null);
  const searchRef = useRef(null);
  const canManageNotifications = user?.role === 'admin' || user?.role === 'system_admin' || user?.role === 'commander';

  const refreshNotifications = useCallback(async () => {
    setNotificationLoading(true);
    setNotificationError('');
    try {
      const data = await api.support.notifications();
      const normalized = (Array.isArray(data) ? data : []).map((item) => ({
        id: item.notification_id || item.id,
        type: mapNotificationTone(item.type),
        rawType: item.type,
        title: item.title,
        message: item.message,
        time: formatRelativeTime(item.created_at || item.updated_at, isEnglish ? 'en' : 'vi'),
        unread: item.status !== 'acknowledged',
        status: item.status,
        link: item.target_ref || ''
      }));
      setNotifications(normalized);
    } catch (error) {
      setNotificationError(error.message || 'Không thể tải thông báo');
    } finally {
      setNotificationLoading(false);
    }
  }, [isEnglish]);

  const totalCount = notifications.length;
  const unreadCount = notifications.filter(n => n.unread).length;

  const handleSearchKeyDown = (event) => {
    if (event.key !== 'Enter') {
      return;
    }
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return;
    }
    const matchedItem = quickAccessItems.find((item) => t(item.label).toLowerCase().includes(query));
    if (matchedItem) {
      navigate(matchedItem.path);
      setSearchQuery('');
    }
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    refreshNotifications();
    const intervalId = setInterval(refreshNotifications, 120000);
    return () => clearInterval(intervalId);
  }, [refreshNotifications, isEnglish]);

  useEffect(() => {
    const unsubscribe = subscribeNotificationMutations(() => {
      refreshNotifications();
    });
    return unsubscribe;
  }, [refreshNotifications]);

  // Keyboard shortcut for search
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchRef.current?.querySelector('input')?.focus();
      }
      if (e.key === 'Escape') {
        setShowNotifications(false);
        setShowUserMenu(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getRoleLabel = (role) => {
    const roles = {
      system_admin: 'Quản trị hệ thống',
      admin: 'Quản trị viên',
      commander: 'Chỉ huy',
      officer: 'Sĩ quan',
      user: 'Người dùng'
    };
    return t(roles[role] || 'Người dùng');
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      admin: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      commander: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      officer: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      user: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
    };
    return colors[role] || colors.user;
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'warning': return Icons.warning;
      case 'info': return Icons.info;
      case 'success': return Icons.success;
      case 'danger': return Icons.danger;
      default: return Icons.info;
    }
  };

  const handleToggleNotifications = () => {
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) {
        setShowUserMenu(false);
      }
      return next;
    });
  };

  const handleMarkAllRead = async () => {
    try {
      await Promise.all(
        notifications.filter(n => n.unread).map(n => api.support.updateNotification(n.id, { status: 'acknowledged' }))
      );
      setNotifications((prev) => prev.map((notif) => ({ ...notif, unread: false, status: 'acknowledged' })));
    } catch { /* ignore */ }
  };

  const handleNotificationClick = async (notif) => {
    try {
      if (notif.unread) {
        await api.support.updateNotification(notif.id, { status: 'acknowledged' });
      }
    } catch { /* ignore */ }
    setNotifications((prev) => prev.map((item) => (
      item.id === notif.id ? { ...item, unread: false } : item
    )));
    setShowNotifications(false);
    if (notif.link) {
      navigate(notif.link);
    } else {
      navigate('/admin/notifications');
    }
  };

  const handleSaveNotification = async () => {
    if (!notifForm.title.trim() || !notifForm.message.trim()) return;
    setNotifSaving(true);
    try {
      if (editingNotif) {
        await api.support.updateNotification(editingNotif.id, {
          title: notifForm.title,
          message: notifForm.message,
          type: notifForm.type
        });
      } else {
        await api.support.createNotification({
          title: notifForm.title,
          message: notifForm.message,
          type: notifForm.type,
          status: 'pending'
        });
      }
      setNotifForm({ title: '', message: '', type: 'he_thong' });
      setShowCreateNotif(false);
      setEditingNotif(null);
      await refreshNotifications();
    } catch (err) {
      alert(err.message || 'Không thể lưu thông báo');
    } finally {
      setNotifSaving(false);
    }
  };

  const handleDeleteNotification = async (notifId) => {
    if (!window.confirm('Xoá thông báo này?')) return;
    try {
      await api.support.deleteNotification(notifId);
      setNotifications(prev => prev.filter(n => n.id !== notifId));
    } catch (err) {
      alert(err.message || 'Không thể xoá');
    }
  };

  const handleEditNotification = (notif) => {
    setEditingNotif(notif);
    setNotifForm({ title: notif.title, message: notif.message, type: notif.rawType || 'he_thong' });
    setShowCreateNotif(true);
  };

  const currentTime = new Date().toLocaleTimeString(getLocaleFromLanguage(systemSettings?.general?.language), { hour: '2-digit', minute: '2-digit' });
  const currentDate = new Date().toLocaleDateString(getLocaleFromLanguage(systemSettings?.general?.language), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const avatarUrl = user?.avatar_url || user?.avatar || storedAvatar || '';

  return (
    <header className="hdr">
      {/* Left Section */}
      <div className="hdr__left">
        <button
          type="button"
          className="hdr__menu-btn hdr__menu-mobile"
          onClick={onToggleMobile}
          aria-label="Mở menu"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <button
          type="button"
          className="hdr__menu-btn hdr__menu-desktop"
          onClick={onToggleSidebar}
          aria-label="Thu gọn sidebar"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="15" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div className="hdr__greeting">
          <div className="hdr__greeting-text">
            <h1>{t('Xin chào,')} <span>{user?.full_name || 'Admin'}</span></h1>
            <p>{currentDate}</p>
          </div>
        </div>
      </div>

      {/* Right Section */}
      <div className="hdr__right">
        {/* Search */}
        <div className="hdr__search-wrapper" ref={searchRef}>
          <div className="hdr__search">
            <span className="hdr__search-icon">{Icons.search}</span>
            <input 
              type="text" 
              placeholder={t('Tìm kiếm chức năng...')} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
          </div>
        </div>

        {/* Time Display */}
        <div className="hdr__time">
          <span className="hdr__time-value">{currentTime}</span>
        </div>

        {/* Notifications */}
        <div className="hdr__notif-wrapper" ref={notificationRef}>
          <button 
            type="button" 
            className={`hdr__notif-btn ${showNotifications ? 'active' : ''}`}
            onClick={handleToggleNotifications}
            aria-haspopup="true"
            aria-expanded={showNotifications}
            title={t('Thông báo')}
          >
            {Icons.bell}
            {totalCount > 0 && (
              <span className="hdr__notif-badge">{totalCount}</span>
            )}
          </button>
          
          {showNotifications && (
            <div className="hdr__notif-dropdown">
              <div className="hdr__notif-dropdown-header">
                <div className="hdr__notif-dropdown-title">
                  <h3>{t('Thông báo')}</h3>
                  <span className="hdr__notif-count">{totalCount}</span>
                </div>
                <button
                  type="button"
                  className="hdr__notif-mark-read"
                  onClick={handleMarkAllRead}
                  disabled={notifications.length === 0}
                >
                  {Icons.check}
                  <span>{t('Đánh dấu đã đọc')}</span>
                </button>
              </div>
              
              {notificationLoading && (
                <div className="hdr__notif-state">{t('Đang tải thông báo...')}</div>
              )}

              {notificationError && (
                <div className="hdr__notif-state hdr__notif-state--error">{notificationError}</div>
              )}

              {!notificationLoading && notifications.length === 0 && !notificationError && (
                <div className="hdr__notif-empty">
                  <p>{t('Hiện chưa có thông báo mới.')}</p>
                  {canManageNotifications && (
                    <button type="button" onClick={() => { setShowNotifications(false); navigate('/admin/notifications'); }}>
                      {t('Tạo thông báo đầu tiên')}
                    </button>
                  )}
                </div>
              )}

              {notifications.length > 0 && (
                <div className="hdr__notif-list">
                  {notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      className={`hdr__notif-item hdr__notif-item--${notif.type} ${notif.unread ? 'unread' : ''}`}
                    >
                      <div
                        className="hdr__notif-item-main"
                        onClick={() => handleNotificationClick(notif)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleNotificationClick(notif);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        <div className={`hdr__notif-item-icon hdr__notif-item-icon--${notif.type}`}>
                          {getNotificationIcon(notif.type)}
                        </div>
                        <div className="hdr__notif-item-content">
                          <h4>{notif.title}</h4>
                          <p>{notif.message}</p>
                          <span className="hdr__notif-item-time">{notif.time}</span>
                        </div>
                        {notif.unread && <span className="hdr__notif-item-dot" />}
                      </div>
                      {canManageNotifications && (
                        <div className="hdr__notif-item-actions">
                          <button
                            type="button"
                            className="hdr__notif-action-btn hdr__notif-action-btn--edit"
                            title="Sửa thông báo"
                            onClick={(e) => { e.stopPropagation(); handleEditNotification(notif); }}
                          >
                            {Icons.edit}
                          </button>
                          <button
                            type="button"
                            className="hdr__notif-action-btn hdr__notif-action-btn--delete"
                            title="Xóa thông báo"
                            onClick={(e) => { e.stopPropagation(); handleDeleteNotification(notif.id); }}
                          >
                            {Icons.trash}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Create / Edit notification form */}
              {showCreateNotif && canManageNotifications && (
                <div className="hdr__notif-form">
                  <div className="hdr__notif-form-header">
                    <h4>{editingNotif ? t('Sửa thông báo') : t('Tạo thông báo mới')}</h4>
                    <button type="button" className="hdr__notif-form-close" onClick={() => { setShowCreateNotif(false); setEditingNotif(null); setNotifForm({ title: '', message: '', type: 'he_thong' }); }}>
                      {Icons.close}
                    </button>
                  </div>
                  <div className="hdr__notif-form-body">
                    <label>
                      <span>{t('Tiêu đề')}</span>
                      <input
                        type="text"
                        placeholder="Nhập tiêu đề..."
                        value={notifForm.title}
                        onChange={(e) => setNotifForm(f => ({ ...f, title: e.target.value }))}
                        maxLength={120}
                      />
                    </label>
                    <label>
                      <span>{t('Nội dung')}</span>
                      <textarea
                        placeholder="Nhập nội dung thông báo..."
                        value={notifForm.message}
                        onChange={(e) => setNotifForm(f => ({ ...f, message: e.target.value }))}
                        rows={3}
                        maxLength={500}
                      />
                    </label>
                    <label>
                      <span>{t('Loại thông báo')}</span>
                      <select
                        value={notifForm.type}
                        onChange={(e) => setNotifForm(f => ({ ...f, type: e.target.value }))}
                      >
                        <option value="he_thong">{t('Hệ thống')}</option>
                        <option value="bao_duong">{t('Bảo dưỡng')}</option>
                        <option value="huan_luyen">{t('Huấn luyện')}</option>
                      </select>
                    </label>
                  </div>
                  <div className="hdr__notif-form-footer">
                    <button
                      type="button"
                      className="hdr__notif-form-cancel"
                      onClick={() => { setShowCreateNotif(false); setEditingNotif(null); setNotifForm({ title: '', message: '', type: 'he_thong' }); }}
                    >
                      {t('Hủy')}
                    </button>
                    <button
                      type="button"
                      className="hdr__notif-form-save"
                      disabled={notifSaving || !notifForm.title.trim() || !notifForm.message.trim()}
                      onClick={handleSaveNotification}
                    >
                      {notifSaving ? t('Đang lưu...') : (editingNotif ? t('Cập nhật') : t('Tạo mới'))}
                    </button>
                  </div>
                </div>
              )}

              {canManageNotifications && !showCreateNotif && (
                <button
                  type="button"
                  className="hdr__notif-create"
                  onClick={() => { setShowCreateNotif(true); setEditingNotif(null); setNotifForm({ title: '', message: '', type: 'he_thong' }); }}
                >
                  <span className="hdr__notif-create-icon">{Icons.plus}</span>
                  {t('Thêm thông báo mới')}
                </button>
              )}
              
              <button 
                type="button" 
                className="hdr__notif-dropdown-footer"
                onClick={() => { setShowNotifications(false); navigate('/admin/notifications'); }}
              >
                {t('Xem tất cả thông báo')}
                {Icons.arrowRight}
              </button>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="hdr__user-wrapper" ref={userMenuRef}>
          <button 
            type="button"
            className={`hdr__user-btn ${showUserMenu ? 'active' : ''}`}
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="hdr__user-avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt={user?.full_name || 'Avatar'} />
              ) : (
                <span>{user?.full_name?.charAt(0) || 'A'}</span>
              )}
              <span className="hdr__user-status" />
            </div>
            <div className="hdr__user-info">
              <span className="hdr__user-name">{user?.full_name || 'Admin'}</span>
              <span className="hdr__user-role">{getRoleLabel(user?.role)}</span>
            </div>
            <span className={`hdr__user-chevron ${showUserMenu ? 'open' : ''}`}>
              {Icons.chevronDown}
            </span>
          </button>
          
          {showUserMenu && (
            <div className="hdr__user-dropdown">
              {/* Profile Header */}
              <div className="hdr__user-dropdown-header">
                <div className="hdr__user-dropdown-avatar">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={user?.full_name || 'Avatar'} />
                  ) : (
                    <span>{user?.full_name?.charAt(0) || 'A'}</span>
                  )}
                </div>
                <div className="hdr__user-dropdown-info">
                  <div className="hdr__user-dropdown-name-row">
                    <span 
                      className="hdr__user-dropdown-badge"
                      style={{ background: getRoleBadgeColor(user?.role) }}
                    >
                      {getRoleLabel(user?.role)}
                    </span>
                    <span className="hdr__user-dropdown-name">{user?.full_name || t('Quản trị viên')}</span>
                  </div>
                  <span className="hdr__user-dropdown-email">{user?.email || 'admin@quanly.vn'}</span>
                  <span className="hdr__user-dropdown-unit">{user?.unit || t('Đơn vị: Tiểu đoàn 1')}</span>
                </div>
              </div>

              {/* Status Info */}
              <div className="hdr__user-dropdown-status-box">
                <div className="hdr__user-dropdown-status-row">
                  <span className="hdr__user-dropdown-status-label">{t('Trạng thái:')}</span>
                  <span className="hdr__user-dropdown-status-value online">{t('Đang hoạt động')}</span>
                </div>
                <div className="hdr__user-dropdown-status-row">
                  <span className="hdr__user-dropdown-status-label">{t('Đăng nhập lần cuối:')}</span>
                  <span className="hdr__user-dropdown-status-value">{t('Hôm nay,')} {currentTime}</span>
                </div>
              </div>

              {/* Menu Items */}
              <div className="hdr__user-dropdown-menu">
                <button type="button" onClick={() => { setShowUserMenu(false); navigate('/admin/profile'); }}>
                  {Icons.user}
                  <span>{t('Thông tin cá nhân')}</span>
                </button>
                
                <div className="hdr__user-dropdown-divider" />
                
                <button type="button" onClick={() => { setShowUserMenu(false); navigate('/admin/settings'); }}>
                  {Icons.settings}
                  <span>{t('Cài đặt hệ thống')}</span>
                </button>
                <button type="button" onClick={() => { setShowUserMenu(false); navigate('/admin/users'); }}>
                  {Icons.user}
                  <span>{t('Quản lý người dùng')}</span>
                </button>
                <button type="button" onClick={() => { setShowUserMenu(false); navigate('/admin/logs'); }}>
                  {Icons.clock}
                  <span>{t('Nhật ký hệ thống')}</span>
                </button>
                
                <div className="hdr__user-dropdown-divider" />
                
                <button type="button" onClick={() => { setShowUserMenu(false); navigate('/admin/notifications'); }}>
                  {Icons.help}
                  <span>{t('Thông báo hệ thống')}</span>
                </button>
                
                <div className="hdr__user-dropdown-divider" />
                
                <button 
                  type="button" 
                  className="hdr__user-dropdown-logout-btn"
                  onClick={() => { setShowUserMenu(false); handleLogout(); }}
                >
                  {Icons.logout}
                  <span>{t('Đăng xuất')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
