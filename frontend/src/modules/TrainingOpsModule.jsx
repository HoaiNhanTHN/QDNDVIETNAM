import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import ViDatePicker from '../components/ViDatePicker.jsx';
import ViMonthPicker from '../components/ViMonthPicker.jsx';
import BmiTimelineChart from '../components/BmiTimelineChart.jsx';
import realtimeFallback from '../services/realtimeFallback.js';
import './TrainingOpsModule.css';
import LogoPng from '../Images/Logo.png';

/* ============================================
   SVG ICONS
   ============================================ */
const Icons = {
  dashboard: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>),
  calendar: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>),
  program: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>),
  assignment: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>),
  results: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>),
  ai: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3m9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3"/></svg>),
  training: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>),
  equipment: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>),
  users: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>),
  clock: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>),
  target: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>),
  plus: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>),
  edit: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>),
  trash: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>),
  check: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>),
  x: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>),
  search: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>),
  refresh: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>),
  eye: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>),
  flag: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>),
  award: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>),
  zap: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>),
  trendUp: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>),
  filter: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>),
  download: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>),
  alertTriangle: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>),
  report: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>),
  save: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>),
};

/* ============================================
   CONSTANTS
   ============================================ */
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: Icons.dashboard },
  { id: 'programs', label: 'Chương trình', icon: Icons.program },
  { id: 'assignments', label: 'Phân công', icon: Icons.assignment },
  { id: 'results', label: 'Kết quả huấn luyện', icon: Icons.results },
  { id: 'ai', label: 'Phân tích AI', icon: Icons.ai },
  { id: 'reports', label: 'Báo cáo', icon: Icons.report }
];

const TRAINING_TYPES = [
  { value: 'tactical', label: 'Chiến thuật', color: '#6366f1' },
  { value: 'physical', label: 'Thể lực', color: '#22c55e' },
  { value: 'weapons', label: 'Vũ khí', color: '#C62828' },
  { value: 'medical', label: 'Y tế', color: '#D4A017' },
  { value: 'communication', label: 'Thông tin', color: '#6FAF8F' },
  { value: 'special', label: 'Đặc biệt', color: '#a855f7' }
];

const WEATHER_OPTIONS = [
  { value: 'sunny', label: 'Nắng' },
  { value: 'cloudy', label: 'Nhiều mây' },
  { value: 'rainy', label: 'Mưa' }
];

const LEVELS = [
  { value: 'basic', label: 'Cơ bản' },
  { value: 'intermediate', label: 'Trung cấp' },
  { value: 'advanced', label: 'Nâng cao' },
  { value: 'expert', label: 'Chuyên gia' }
];

const TRAINING_UNIT_FALLBACK = [
  'Lữ đoàn 308',
  'Lữ đoàn 312',
  'Lữ đoàn 316',
  'Sư đoàn 390',
  'Tiểu đoàn 1',
  'Tiểu đoàn 2',
  'Tiểu đoàn 3',
  'Trung đoàn 141',
  'Trung đoàn 165'
];

const SESSION_STATUS = {
  scheduled: { label: 'Đã lên lịch', color: '#6FAF8F' },
  'in-progress': { label: 'Đang diễn ra', color: '#D4A017' },
  completed: { label: 'Hoàn thành', color: '#0A5C36' },
  cancelled: { label: 'Đã hủy', color: '#C62828' }
};

const AI_WORKFLOW_STATUS_META = {
  new: { label: 'Mới tạo', color: '#2563eb', bg: 'rgba(37,99,235,0.12)' },
  reviewing: { label: 'Đang xem xét', color: '#d97706', bg: 'rgba(217,119,6,0.12)' },
  implemented: { label: 'Đã triển khai', color: '#16a34a', bg: 'rgba(22,163,74,0.12)' },
  resolved: { label: 'Đã xử lý', color: '#15803d', bg: 'rgba(21,128,61,0.12)' },
  dismissed: { label: 'Bỏ qua', color: '#6b7280', bg: 'rgba(107,114,128,0.16)' }
};

const AI_DECISION_STATUS_META = {
  new: { label: 'Mới tạo', color: '#2563eb', bg: 'rgba(37,99,235,0.14)' },
  reviewing: { label: 'Đang xem xét', color: '#d97706', bg: 'rgba(217,119,6,0.14)' },
  applied: { label: 'Đã áp dụng', color: '#15803d', bg: 'rgba(21,128,61,0.14)' },
  closed: { label: 'Đã đóng', color: '#6b7280', bg: 'rgba(107,114,128,0.18)' }
};

const ASSIGNMENT_STATUS_OPTIONS = [
  { value: 'Đang chuẩn bị', cls: 'preparing' },
  { value: 'Đang thực hiện', cls: 'in-progress' },
  { value: 'Hoàn thành', cls: 'completed' },
  { value: 'Tạm dừng', cls: 'paused' }
];

const ASSIGNMENT_STATUS_CLASS_MAP = Object.fromEntries(
  ASSIGNMENT_STATUS_OPTIONS.map((item) => [item.value, item.cls])
);

const BMI_PERIOD_OPTIONS = [
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: '1 tháng' },
  { value: '3m', label: '3 tháng' },
  { value: '6m', label: '6 tháng' },
  { value: '9m', label: '9 tháng' },
  { value: '12m', label: '12 tháng' }
];

const MISSION_LOOKUP_OPTIONS = [
  'Nhiệm vụ chiến đấu',
  'Tác chiến hiệp đồng',
  'Tuần tra biên giới',
  'Diễn tập chiến thuật',
  'Huấn luyện bắn đạn thật',
  'Huấn luyện thể lực',
  'Cứu hộ cứu nạn',
  'Bảo đảm hậu cần',
  'Canh gác doanh trại',
  'Tác chiến đô thị',
  'Yểm trợ thông tin liên lạc'
];

const AI_PRIORITY_LABEL = {
  high: 'Cao',
  medium: 'Trung bình',
  low: 'Thấp'
};

const AI_ACTION_TYPE_LABEL = {
  maintenance_review: 'Rà soát bảo trì',
  redistribution: 'Điều phối cấp phát'
};

const getAiPriorityLabel = (value) => AI_PRIORITY_LABEL[String(value || '').toLowerCase()] || 'Trung bình';
const getAiActionTypeLabel = (value) => AI_ACTION_TYPE_LABEL[String(value || '').toLowerCase()] || 'Xử lý trang bị';
const normalizeUnitFilterValue = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const key = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
  if (key === 'tat ca don vi' || key === 'all' || key === '__all__' || key === '*') return '';
  return raw;
};

const UUID_LIKE_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isUuidLike = (value) => UUID_LIKE_REGEX.test(String(value || '').trim());

const CLASSIFICATION_MAP = {
  xuat_sac: { label: 'Xuất sắc', color: '#0A5C36', bg: 'rgba(10,92,54,0.14)' },
  tot: { label: 'Tốt', color: '#6FAF8F', bg: 'rgba(59,130,246,0.12)' },
  dat: { label: 'Đạt', color: '#D4A017', bg: 'rgba(212,160,23,0.12)' },
  can_cai_thien: { label: 'Cần cải thiện', color: '#C62828', bg: 'rgba(198,40,40,0.12)' },
  incomplete: { label: 'Chưa đủ dữ liệu', color: '#7C3AED', bg: 'rgba(124,58,237,0.12)' },
  absent: { label: 'Vắng', color: '#6B7280', bg: 'rgba(107,114,128,0.16)' }
};

const REMEDIAL_SCORE_THRESHOLD = 70;
const REMEDIAL_CLASSIFICATIONS = new Set(['can_cai_thien', 'dat']);
const ASSIGNMENT_SCORE_META_PREFIX = '[[ASSIGNMENT_SCORE_META]]';
const TRAINING_TYPE_SETUP_PREFIX = '[[TRAINING_TYPE_SETUP]]';

const isRemedialTrainingResult = (result) => {
  if (!result || result.present === false) return false;
  const classification = String(result.classification || '').toLowerCase();
  if (classification === 'incomplete' || classification === 'absent') return false;
  const hasTotalScore = result.total_score !== null && result.total_score !== undefined && result.total_score !== '';
  const totalScore = hasTotalScore ? Number(result.total_score) : NaN;
  if (Number.isFinite(totalScore) && totalScore < REMEDIAL_SCORE_THRESHOLD) return true;
  return REMEDIAL_CLASSIFICATIONS.has(classification);
};

const normalizeScoreInputValue = (rawValue) => {
  if (rawValue === '' || rawValue == null) return '';
  const numeric = Number(rawValue);
  if (!Number.isFinite(numeric)) return '';
  return Math.max(0, Math.min(100, Math.round(numeric * 100) / 100));
};

const toOptionalScoreNumber = (rawValue) => {
  if (rawValue === '' || rawValue == null) return null;
  const numeric = Number(rawValue);
  if (!Number.isFinite(numeric)) return null;
  return Math.max(0, Math.min(100, Math.round(numeric * 100) / 100));
};

const buildAssignmentScorePrefill = (baseScore = 0) => {
  const value = Math.max(0, Math.min(100, Math.round(Number(baseScore || 0) * 100) / 100));
  return {
    ky_thuat: value,
    the_luc: value,
    ky_luat: value,
    chuyen_can: value
  };
};

const parseAssignmentFeedbackMeta = (rawFeedback) => {
  const text = String(rawFeedback || '');
  if (!text.startsWith(ASSIGNMENT_SCORE_META_PREFIX)) {
    return { note: text, detailedScores: null };
  }
  const rest = text.slice(ASSIGNMENT_SCORE_META_PREFIX.length);
  const newlineIndex = rest.indexOf('\n');
  const jsonPart = (newlineIndex >= 0 ? rest.slice(0, newlineIndex) : rest).trim();
  const notePart = newlineIndex >= 0 ? rest.slice(newlineIndex + 1) : '';

  try {
    const parsed = JSON.parse(jsonPart || '{}');
    const detailedScores = {
      ky_thuat: toOptionalScoreNumber(parsed?.ky_thuat),
      the_luc: toOptionalScoreNumber(parsed?.the_luc),
      ky_luat: toOptionalScoreNumber(parsed?.ky_luat),
      chuyen_can: toOptionalScoreNumber(parsed?.chuyen_can)
    };
    const hasAllScores = Object.values(detailedScores).every((value) => value != null);
    return { note: notePart, detailedScores: hasAllScores ? detailedScores : null };
  } catch {
    return { note: notePart, detailedScores: null };
  }
};

const buildAssignmentFeedbackWithMeta = (note, detailedScores) => {
  const cleanNote = String(note || '').trim();
  const scores = {
    ky_thuat: toOptionalScoreNumber(detailedScores?.ky_thuat),
    the_luc: toOptionalScoreNumber(detailedScores?.the_luc),
    ky_luat: toOptionalScoreNumber(detailedScores?.ky_luat),
    chuyen_can: toOptionalScoreNumber(detailedScores?.chuyen_can)
  };
  const hasAllScores = Object.values(scores).every((value) => value != null);
  if (!hasAllScores) return cleanNote;
  return `${ASSIGNMENT_SCORE_META_PREFIX}${JSON.stringify(scores)}${cleanNote ? `\n${cleanNote}` : ''}`;
};

const parseSessionNoteWithSetup = (rawNote) => {
  const text = String(rawNote || '');
  if (!text.startsWith(TRAINING_TYPE_SETUP_PREFIX)) {
    return { noteText: text, setup: {} };
  }
  const rest = text.slice(TRAINING_TYPE_SETUP_PREFIX.length);
  const newlineIndex = rest.indexOf('\n');
  const jsonPart = (newlineIndex >= 0 ? rest.slice(0, newlineIndex) : rest).trim();
  const notePart = newlineIndex >= 0 ? rest.slice(newlineIndex + 1) : '';

  try {
    const setup = JSON.parse(jsonPart || '{}');
    return { noteText: notePart, setup: setup && typeof setup === 'object' ? setup : {} };
  } catch {
    return { noteText: notePart, setup: {} };
  }
};

const buildSessionNoteWithSetup = (noteText, setup) => {
  const normalizedSetup = setup && typeof setup === 'object' ? setup : {};
  const hasSetup = Object.values(normalizedSetup).some((value) => String(value || '').trim() !== '');
  const cleanNote = String(noteText || '').trim();
  if (!hasSetup) return cleanNote;
  return `${TRAINING_TYPE_SETUP_PREFIX}${JSON.stringify(normalizedSetup)}${cleanNote ? `\n${cleanNote}` : ''}`;
};

const TRAINING_TYPE_SETUP_FIELDS = {
  tactical: [
    { key: 'drill_scope', label: 'Phạm vi bài tập', type: 'select', options: ['Tiểu đội', 'Trung đội', 'Đại đội'] },
    { key: 'formation', label: 'Đội hình', type: 'text', placeholder: 'VD: Đội hình mũi nhọn' }
  ],
  physical: [
    { key: 'target_endurance', label: 'Mục tiêu thể lực', type: 'text', placeholder: 'VD: Chạy 5km dưới 24 phút' },
    { key: 'intensity', label: 'Cường độ', type: 'select', options: ['Thấp', 'Trung bình', 'Cao'] }
  ],
  weapons: [
    { key: 'weapon_focus', label: 'Loại vũ khí trọng tâm', type: 'text', placeholder: 'VD: Súng tiểu liên AK' },
    { key: 'ammo_plan', label: 'Định mức đạn', type: 'text', placeholder: 'VD: 30 viên/người' }
  ],
  medical: [
    { key: 'medical_scenario', label: 'Kịch bản y tế', type: 'text', placeholder: 'VD: Sơ cứu chấn thương chiến trường' },
    { key: 'response_time_target', label: 'Mục tiêu thời gian', type: 'text', placeholder: 'VD: < 5 phút' }
  ],
  communication: [
    { key: 'signal_mode', label: 'Phương thức thông tin', type: 'select', options: ['Vô tuyến', 'Hữu tuyến', 'Kết hợp'] },
    { key: 'channel_plan', label: 'Kế hoạch tần số/kênh', type: 'text', placeholder: 'VD: Kênh A1, B3, dự phòng C2' }
  ],
  special: [
    { key: 'special_theme', label: 'Chủ đề đặc biệt', type: 'text', placeholder: 'VD: Tác chiến đô thị ban đêm' },
    { key: 'risk_control', label: 'Biện pháp an toàn', type: 'text', placeholder: 'VD: Chia lớp, giám sát 1:8' }
  ]
};

/* ============================================
   HELPERS
   ============================================ */
const formatDate = (d) => { if (!d) return '--'; return new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
const currentPeriod = () => new Date().toISOString().slice(0, 7);
const shiftPeriodMonth = (period, step) => {
  const [yearStr, monthStr] = String(period || currentPeriod()).split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return currentPeriod();
  const dt = new Date(year, month - 1 + step, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
};
const formatPeriodLabel = (period) => {
  const [yearStr, monthStr] = String(period || '').split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return 'Tháng hiện tại';
  const dt = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(dt);
};
const resolveRecordPeriod = (rawDateValue) => {
  const raw = String(rawDateValue || '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}$/.test(raw)) return raw;
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 7);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
};
const pickFirstFiniteNumber = (...values) => {
  for (const value of values) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return null;
};
const formatKpiNumber = (value, digits = 1) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0';
  return Number.isInteger(numeric) ? String(numeric) : numeric.toFixed(digits);
};
const calcScoreFn = (k, t, l, c) => Math.round((0.4 * (k || 0) + 0.3 * (t || 0) + 0.2 * (l || 0) + 0.1 * (c || 0)) * 100) / 100;
const classifyFn = (s) => s >= 85 ? 'xuat_sac' : s >= 70 ? 'tot' : s >= 60 ? 'dat' : 'can_cai_thien';
const SCORE_FIELDS = ['ky_thuat', 'the_luc', 'ky_luat', 'chuyen_can'];
const getScoreEntryStatus = (entry) => {
  if (!entry || entry.present === false) {
    return {
      kind: 'absent',
      filledCount: 0,
      total: null,
      classification: 'absent',
      metrics: {
        ky_thuat: null,
        the_luc: null,
        ky_luat: null,
        chuyen_can: null
      }
    };
  }

  const metrics = {
    ky_thuat: toOptionalScoreNumber(entry.ky_thuat),
    the_luc: toOptionalScoreNumber(entry.the_luc),
    ky_luat: toOptionalScoreNumber(entry.ky_luat),
    chuyen_can: toOptionalScoreNumber(entry.chuyen_can)
  };
  const filledCount = SCORE_FIELDS.filter((field) => metrics[field] != null).length;
  const isComplete = filledCount === SCORE_FIELDS.length;

  if (!isComplete) {
    return {
      kind: 'incomplete',
      filledCount,
      total: null,
      classification: 'incomplete',
      metrics
    };
  }

  const total = calcScoreFn(metrics.ky_thuat, metrics.the_luc, metrics.ky_luat, metrics.chuyen_can);
  return {
    kind: 'complete',
    filledCount,
    total,
    classification: classifyFn(total),
    metrics
  };
};
const getAlertClass = (level) => {
  if (level === 'Đỏ') return 'trm-badge trm-badge--danger';
  if (level === 'Vàng') return 'trm-badge trm-badge--warning';
  return 'trm-badge trm-badge--success';
};

function BarChart({ data, maxVal, height = 200 }) {
  const max = maxVal || Math.max(...data.map(d => d.value), 1);
  return (
    <div className="trm-bar-chart" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="trm-bar-chart__col">
          <div className="trm-bar-chart__bar-wrap" style={{ height: height - 30 }}>
            <div className="trm-bar-chart__bar" style={{ height: `${(d.value / max) * 100}%`, backgroundColor: d.color || '#6FAF8F' }} title={`${d.label}: ${d.value}`}>
              <span className="trm-bar-chart__val">{d.value}</span>
            </div>
          </div>
          <span className="trm-bar-chart__label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function PieChart({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  let cumPct = 0;
  const segments = data.map(d => {
    const pct = (d.value / total) * 100;
    const start = cumPct;
    cumPct += pct;
    return `${d.color} ${start}% ${cumPct}%`;
  });
  return (
    <div className="trm-pie-chart">
      <div className="trm-pie-chart__circle" style={{ background: `conic-gradient(${segments.join(', ')})` }}>
        <div className="trm-pie-chart__center"><strong>{total}</strong><span>Tổng</span></div>
      </div>
      <div className="trm-pie-chart__legend">
        {data.map((d, i) => (
          <div key={i} className="trm-pie-chart__legend-item">
            <span className="trm-pie-chart__legend-dot" style={{ backgroundColor: d.color }}></span>
            <span>{d.label}: <strong>{d.value}</strong> ({Math.round(d.value / total * 100)}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================
   MAIN COMPONENT
   ============================================ */
function TrainingOpsModule() {
  const { section: urlSection } = useParams();
  const navigate = useNavigate();
  const activeSection = urlSection || 'dashboard';
  const setActiveSection = (section) => {
    if (section === 'dashboard') navigate('/admin/training');
    else navigate(`/admin/training/${section}`);
  };
  const [sessions, setSessions] = useState([]);
  const [equipmentCatalog, setEquipmentCatalog] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [soldiers, setSoldiers] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiCommandDashboard, setAiCommandDashboard] = useState(null);
  const [aiEquipmentAllocation, setAiEquipmentAllocation] = useState([]);
  const [aiUsageAnalysis, setAiUsageAnalysis] = useState(null);
  const [aiResourceOptimization, setAiResourceOptimization] = useState(null);
  const [aiBmiTimeline, setAiBmiTimeline] = useState(null);
  const [aiBmiResult, setAiBmiResult] = useState(null);
  const [aiMission, setAiMission] = useState('Nhiệm vụ chiến đấu');
  const [aiRecommendUnit, setAiRecommendUnit] = useState('');
  const [aiRecommendLimit, setAiRecommendLimit] = useState(12);
  const [aiWidgetLoading, setAiWidgetLoading] = useState(false);
  const [aiWidgetNotice, setAiWidgetNotice] = useState('');
  const [aiDecisionActions, setAiDecisionActions] = useState([]);
  const [aiDecisionActionSummary, setAiDecisionActionSummary] = useState(null);
  const [aiDecisionPendingIds, setAiDecisionPendingIds] = useState([]);
  const [aiSimulationHistory, setAiSimulationHistory] = useState([]);
  const [aiHistoryLoading, setAiHistoryLoading] = useState(false);
  const [aiHistoryError, setAiHistoryError] = useState('');
  const [aiHistorySource, setAiHistorySource] = useState('backend-system-config');
  const [aiHistoryMeta, setAiHistoryMeta] = useState(null);
  const [aiHistoryUnitFilter, setAiHistoryUnitFilter] = useState('');
  const [aiHistorySoldierFilter, setAiHistorySoldierFilter] = useState('');
  const [aiHistoryNameFilter, setAiHistoryNameFilter] = useState('');
  const [aiSimulationPersistState, setAiSimulationPersistState] = useState({ status: 'idle', message: '' });
  const [aiSelectedHistoryId, setAiSelectedHistoryId] = useState('');
  const [bmiForm, setBmiForm] = useState({
    soldier_id: '',
    height_cm: '',
    weight_kg: '',
    systolic: '',
    diastolic: '',
    resting_heart_rate: '',
    spo2: '',
    period_type: 'month'
  });
  const [aiSimulationForm, setAiSimulationForm] = useState({
    soldier_id: '',
    shooting_score: 7.5,
    running_time: 14.2,
    push_up_count: 30,
    attendance: 90,
    completion_time: 120,
    height: 1.7,
    weight: 75,
    period_type: 'month',
    equipment_id: '',
    usage_hours: 120,
    damage_count: 3,
    repair_history: 2,
    note: ''
  });
  const [aiSimulationResult, setAiSimulationResult] = useState(null);
  const [aiSimulationError, setAiSimulationError] = useState('');
  const [aiPredictionSearch, setAiPredictionSearch] = useState('');
  const [aiPredictionRisk, setAiPredictionRisk] = useState('');
  const [aiPredictionPage, setAiPredictionPage] = useState(1);
  const [aiInsightTab, setAiInsightTab] = useState('prediction');
  const [aiMainTab, setAiMainTab] = useState('analysis');
  const [aiAnalysisSource, setAiAnalysisSource] = useState('database');
  const [aiCsvData, setAiCsvData] = useState('');
  const [aiCsvFileName, setAiCsvFileName] = useState('');
  const [aiModelMaintLoading, setAiModelMaintLoading] = useState(false);
  const [aiModelTrainResult, setAiModelTrainResult] = useState(null);
  const [aiModelEvalResult, setAiModelEvalResult] = useState(null);
  const [aiModelDashboard, setAiModelDashboard] = useState(null);
  const [aiAbCompare, setAiAbCompare] = useState(null);
  const [aiExplainLoading, setAiExplainLoading] = useState(false);
  const [aiExplainResult, setAiExplainResult] = useState('');
  const [showAiPredictionDetail, setShowAiPredictionDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterUnit, setFilterUnit] = useState('');
  const [filterBranch, setFilterBranch] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [filterField, setFilterField] = useState('');
  const [filterClassification, setFilterClassification] = useState('');
  const [programViewingMonth, setProgramViewingMonth] = useState(currentPeriod());
  const [assignmentViewingMonth, setAssignmentViewingMonth] = useState(currentPeriod());
  const [filterPeriod, setFilterPeriod] = useState(currentPeriod());

  // Modals
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [showProgramDetail, setShowProgramDetail] = useState(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [scoringSession, setScoringSession] = useState(null);
  const [showSessionDetail, setShowSessionDetail] = useState(null);
  const [showSoldierDetail, setShowSoldierDetail] = useState(null);
  const [soldierProgress, setSoldierProgress] = useState(null);
  const [pendingAssignmentPrefill, setPendingAssignmentPrefill] = useState(null);
  const [aiWorkflowPendingIds, setAiWorkflowPendingIds] = useState([]);
  const [sessionDisplayMode, setSessionDisplayMode] = useState('cards');
  const [assignmentWeekOffset, setAssignmentWeekOffset] = useState(0);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [dashboardSessionPage, setDashboardSessionPage] = useState(1);
  const AI_PREDICTION_PAGE_SIZE = 8;
  const AI_HISTORY_PAGE_SIZE = 6;
  const [aiHistoryPage, setAiHistoryPage] = useState(1);
  const [aiLastAppliedSoldier, setAiLastAppliedSoldier] = useState('');

  const canonicalSoldiers = useMemo(() => {
    return soldiers
      .filter((item) => String(item?.soldier_id || '').trim())
      .map((item) => ({
        ...item,
        soldier_id: String(item.soldier_id).trim(),
        service_number: String(item?.service_number || item?.ma_quan_nhan || '').trim(),
        display_code: (() => {
          const internalId = String(item?.soldier_id || '').trim();
          const serviceNumber = String(item?.service_number || item?.ma_quan_nhan || '').trim();
          if (serviceNumber) return serviceNumber;
          return isUuidLike(internalId) ? 'Chưa gán mã QN' : internalId;
        })()
      }));
  }, [soldiers]);

  const soldierCodeById = useMemo(
    () => new Map(canonicalSoldiers.map((item) => [item.soldier_id, item.display_code || item.soldier_id])),
    [canonicalSoldiers]
  );

  const resolveSoldierCode = useCallback((soldierId, fallback = '--') => {
    const key = String(soldierId || '').trim();
    if (!key) return fallback;
    const code = soldierCodeById.get(key);
    if (code) return code;
    return isUuidLike(key) ? 'Chưa gán mã QN' : key;
  }, [soldierCodeById]);

  const formatInstructorOption = useCallback((soldier) => {
    if (!soldier) return '';
    const code = soldier.display_code || resolveSoldierCode(soldier.soldier_id, soldier.soldier_id);
    const name = String(soldier.full_name || '').trim() || 'Chưa rõ tên';
    const rank = String(soldier.rank || '').trim() || '--';
    const unit = String(soldier.unit || '').trim() || '--';
    return `${code} - ${name} - ${rank} - ${unit}`;
  }, [resolveSoldierCode]);

  const resolveSessionInstructorDisplay = useCallback((session) => {
    const instructorId = String(session?.instructor_id || session?.instructor || '').trim();
    const matched = canonicalSoldiers.find((item) => item.soldier_id === instructorId);
    if (matched) {
      return formatInstructorOption(matched);
    }

    const explicitName = String(session?.instructor_name || '').trim();
    if (explicitName) return explicitName;

    const rawInstructor = String(session?.instructor || '').trim();
    if (!rawInstructor) return 'Chưa cập nhật';
    return rawInstructor;
  }, [canonicalSoldiers, formatInstructorOption]);

  const equipmentCodeById = useMemo(() => {
    return new Map(
      equipmentCatalog.map((item) => {
        const internalId = String(item?.equipment_id || '').trim();
        const serialNumber = String(item?.serial_number || '').trim();
        const displayCode = serialNumber || (isUuidLike(internalId) ? 'Chưa gán mã TB' : internalId);
        return [internalId, displayCode];
      })
    );
  }, [equipmentCatalog]);

  const resolveEquipmentCode = useCallback((equipmentId, fallback = '--') => {
    const key = String(equipmentId || '').trim();
    if (!key) return fallback;
    const code = equipmentCodeById.get(key);
    if (code) return code;
    return isUuidLike(key) ? 'Chưa gán mã TB' : key;
  }, [equipmentCodeById]);

  const loadSimulationHistory = useCallback(async (overrides = {}) => {
    const unitFilter = normalizeUnitFilterValue(overrides.unit !== undefined ? overrides.unit : aiHistoryUnitFilter);
    const soldierFilter = String(overrides.soldier_id !== undefined ? overrides.soldier_id : aiHistorySoldierFilter).trim();
    setAiHistoryLoading(true);
    setAiHistoryError('');
    try {
      const response = await api.training.aiSimulationHistory({
        limit: 50,
        ...(unitFilter ? { unit: unitFilter } : {}),
        ...(soldierFilter ? { soldier_id: soldierFilter } : {})
      });
      const rows = Array.isArray(response)
        ? response
        : (Array.isArray(response?.items) ? response.items : []);
      setAiSimulationHistory(rows);
      if (!Array.isArray(response) && response && typeof response === 'object') {
        setAiHistorySource(response.source || 'backend-system-config');
        setAiHistoryMeta(response);
      } else {
        setAiHistorySource('backend-system-config');
        setAiHistoryMeta(null);
      }
    } catch (error) {
      setAiHistoryError(error?.message || 'Không thể tải lịch sử mô phỏng từ backend.');
      setAiSimulationHistory([]);
      setAiHistoryMeta(null);
    } finally {
      setAiHistoryLoading(false);
    }
  }, [aiHistoryUnitFilter, aiHistorySoldierFilter]);

  // Forms
  const emptySession = {
    title: '',
    date: '',
    start_time: '08:00',
    end_time: '11:00',
    duration: 180,
    training_type: 'tactical',
    weather: 'sunny',
    temperature: 30,
    location: '',
    instructor_id: '',
    unit: '',
    program_id: '',
    status: 'scheduled',
    note: '',
    description: '',
    type_setup: {},
    equipment_usages: []
  };
  const emptyProgram = { title: '', level: 'basic', duration_days: 7, focus_area: '', objectives: '', assessment_method: 'Kiểm tra cuối khóa' };
  const emptyAssignment = { soldier_id: '', program_id: '', schedule_id: '', assigned_at: '', status: 'Đang chuẩn bị', feedback: '' };
  const [sessionForm, setSessionForm] = useState({ ...emptySession });
  const [programForm, setProgramForm] = useState({ ...emptyProgram });
  const [assignmentForm, setAssignmentForm] = useState({ ...emptyAssignment });
  const [assignmentMetricDrafts, setAssignmentMetricDrafts] = useState({});
  const [scoreEntries, setScoreEntries] = useState([]);
  const [saving, setSaving] = useState(false);
  const [assignmentPage, setAssignmentPage] = useState(1);
  const ASSIGNMENTS_PER_PAGE = 15;
  const DASHBOARD_SESSIONS_PER_PAGE = 15;
  const AI_MAIN_TAB_STORAGE_KEY = 'training.ai.mainTab';
  const AI_INSIGHT_TAB_STORAGE_KEY = 'training.ai.insightTab';
  const AI_SOURCE_STORAGE_KEY = 'training.ai.source';
  const AI_PREDICTION_SEARCH_STORAGE_KEY = 'training.ai.prediction.search';
  const AI_PREDICTION_RISK_STORAGE_KEY = 'training.ai.prediction.risk';

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const savedMainTab = window.localStorage.getItem(AI_MAIN_TAB_STORAGE_KEY);
    if (savedMainTab === 'analysis' || savedMainTab === 'overall') {
      setAiMainTab(savedMainTab);
    }

    const savedInsightTab = window.localStorage.getItem(AI_INSIGHT_TAB_STORAGE_KEY);
    if (savedInsightTab === 'prediction' || savedInsightTab === 'overview') {
      setAiInsightTab(savedInsightTab);
    }

    const savedSource = window.localStorage.getItem(AI_SOURCE_STORAGE_KEY);
    if (savedSource === 'database' || savedSource === 'csv') {
      setAiAnalysisSource(savedSource);
    }

    const savedPredictionSearch = window.localStorage.getItem(AI_PREDICTION_SEARCH_STORAGE_KEY);
    if (savedPredictionSearch != null) {
      setAiPredictionSearch(savedPredictionSearch);
    }

    const savedPredictionRisk = window.localStorage.getItem(AI_PREDICTION_RISK_STORAGE_KEY);
    if (savedPredictionRisk != null) {
      setAiPredictionRisk(savedPredictionRisk);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(AI_MAIN_TAB_STORAGE_KEY, aiMainTab);
  }, [aiMainTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(AI_INSIGHT_TAB_STORAGE_KEY, aiInsightTab);
  }, [aiInsightTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(AI_SOURCE_STORAGE_KEY, aiAnalysisSource);
  }, [aiAnalysisSource]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(AI_PREDICTION_SEARCH_STORAGE_KEY, aiPredictionSearch);
  }, [aiPredictionSearch]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(AI_PREDICTION_RISK_STORAGE_KEY, aiPredictionRisk);
  }, [aiPredictionRisk]);

  /* ── Fetch Data ── */
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [sessRes, eqRes, progRes, assignRes, soldRes, dashRes] = await Promise.all([
        api.training.sessions.list().catch(() => []),
        api.equipment.list({ available_for_use: true }).catch(() => []),
        api.training.programs.list().catch(() => []),
        api.training.assignments.list().catch(() => []),
        api.soldiers.list().catch(() => []),
        api.training.dashboard().catch(() => null)
      ]);
      setSessions(Array.isArray(sessRes) ? sessRes : []);
      setEquipmentCatalog(Array.isArray(eqRes) ? eqRes : []);
      setPrograms(Array.isArray(progRes) ? progRes : []);
      setAssignments(Array.isArray(assignRes) ? assignRes : []);
      setSoldiers(Array.isArray(soldRes) ? soldRes : []);
      if (Array.isArray(soldRes) && soldRes.length > 0) {
        setBmiForm((prev) => ({ ...prev, soldier_id: prev.soldier_id || soldRes[0].soldier_id }));
        setAiSimulationForm((prev) => ({ ...prev, soldier_id: prev.soldier_id || soldRes[0].soldier_id }));
      }
      if (Array.isArray(eqRes) && eqRes.length > 0) {
        setAiSimulationForm((prev) => ({ ...prev, equipment_id: prev.equipment_id || eqRes[0].equipment_id }));
      }
      setDashboardStats(dashRes);
    } catch (e) { console.error('Error fetching:', e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // realtime: refresh when training events arrive
  useEffect(() => {
    const onRefresh = (e) => { fetchData(); };
    window.addEventListener('refresh:training', onRefresh);
    return () => window.removeEventListener('refresh:training', onRefresh);
  }, [fetchData]);

  useEffect(() => {
    if (['results', 'ai', 'reports'].includes(activeSection)) {
      api.training.evaluations.list({ period: filterPeriod })
        .then(async (r) => {
          const evs = Array.isArray(r) ? r : [];
          if (evs.length === 0 && activeSection === 'results') {
            // Auto-aggregate if no evaluations exist for this period
            try {
              await api.training.evaluations.aggregate(filterPeriod);
              const retry = await api.training.evaluations.list({ period: filterPeriod });
              setEvaluations(Array.isArray(retry) ? retry : []);
            } catch { setEvaluations([]); }
          } else {
            setEvaluations(evs);
          }
        })
        .catch(() => setEvaluations([]));
    }
  }, [filterPeriod, activeSection]);

  const loadAiAnalysis = useCallback(async () => {
    if (activeSection !== 'ai' && activeSection !== 'dashboard') return;
    const source = activeSection === 'ai' ? aiAnalysisSource : 'database';
    if (source === 'csv') {
      if (!String(aiCsvData || '').trim()) {
        setAiAnalysis(null);
        return;
      }
      const csvResult = await api.training.aiAnalysisFromCsv({
        csv_data: aiCsvData,
        period: filterPeriod
      });
      setAiAnalysis(csvResult);
      return;
    }

    const dbResult = await api.training.aiAnalysis({
      period: filterPeriod,
      ...(filterUnit ? { unit: filterUnit } : {}),
      ...(filterBranch ? { branch: filterBranch } : {})
    });
    setAiAnalysis(dbResult);
  }, [activeSection, aiAnalysisSource, aiCsvData, filterPeriod, filterUnit, filterBranch]);

  useEffect(() => {
    loadAiAnalysis().catch(() => setAiAnalysis(null));
  }, [loadAiAnalysis]);

  useEffect(() => {
    setAiPredictionPage(1);
  }, [aiPredictionSearch, aiPredictionRisk, filterPeriod, filterUnit, filterBranch, aiAnalysisSource]);

  const loadEmbeddedAiData = useCallback(async () => {
    if (activeSection !== 'ai') return;
    setAiWidgetLoading(true);
    try {
      const [dashboard, usage, optimize, workflowActions] = await Promise.all([
        api.ai.commandDashboard().catch(() => null),
        api.ai.usageAnalysis().catch(() => null),
        api.ai.resourceOptimization().catch(() => null),
        api.ai.workflowActions({ limit: 120 }).catch(() => null)
      ]);
      setAiCommandDashboard(dashboard);
      setAiUsageAnalysis(usage);
      setAiResourceOptimization(optimize);
      setAiDecisionActions(workflowActions?.items || []);
      setAiDecisionActionSummary(workflowActions?.summary || null);

      const targetSoldiers = canonicalSoldiers.slice(0, 12).map((s) => ({ soldier_id: s.soldier_id }));
      if (targetSoldiers.length > 0) {
        const recommendRes = await api.ai.recommendAllocation({
          mission: aiMission,
          soldiers: targetSoldiers
        }).catch(() => null);
        setAiEquipmentAllocation(recommendRes?.recommendations || []);
      }

      if (bmiForm.soldier_id) {
        const timelineRes = await api.ai.bmiTimeline({
          soldier_id: bmiForm.soldier_id,
          period_type: bmiForm.period_type
        }).catch(() => null);
        setAiBmiTimeline(timelineRes);
      }
    } finally {
      setAiWidgetLoading(false);
    }
  }, [activeSection, canonicalSoldiers, aiMission, bmiForm.soldier_id, bmiForm.period_type]);

  useEffect(() => {
    loadEmbeddedAiData();
  }, [loadEmbeddedAiData]);

  // Removed automatic model-maintenance endpoint calls to keep AI tab focused on core analysis.

  useEffect(() => {
    if (activeSection !== 'ai') return undefined;
    let cancelled = false;

    loadSimulationHistory();

    const key = 'training-ai-embedded-refresh';
    realtimeFallback.start(key, async () => {
      try {
        await loadEmbeddedAiData();
        if (aiAnalysisSource === 'database') {
          const latestAi = await api.training.aiAnalysis({
            period: filterPeriod,
            ...(filterUnit ? { unit: filterUnit } : {}),
            ...(filterBranch ? { branch: filterBranch } : {})
          });
          if (!cancelled) {
            setAiAnalysis(latestAi);
          }
        }
      } catch {
        // Ignore auto-refresh errors to avoid interrupting the operator flow.
      }
    }, 60000);

    return () => {
      cancelled = true;
      realtimeFallback.stop(key);
    };
  }, [activeSection, aiAnalysisSource, filterPeriod, filterUnit, filterBranch, loadEmbeddedAiData, loadSimulationHistory]);

  const handleAiCsvFileChange = async (event) => {
    const file = event?.target?.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setAiCsvData(text);
      setAiCsvFileName(file.name);
      setAiSimulationError('');
      setAiWidgetNotice(`Đã nạp file CSV: ${file.name}`);
    } catch {
      setAiSimulationError('Không thể đọc file CSV. Vui lòng kiểm tra định dạng UTF-8.');
    }
  };

  const handleAnalyzeBySource = async () => {
    setAiWidgetLoading(true);
    setAiSimulationError('');
    setAiWidgetNotice('');
    try {
      if (aiAnalysisSource === 'csv') {
        if (!String(aiCsvData || '').trim()) {
          throw new Error('Vui lòng tải lên hoặc dán dữ liệu CSV trước khi phân tích.');
        }
        const result = await api.training.aiAnalysisFromCsv({
          csv_data: aiCsvData,
          period: filterPeriod
        });
        setAiAnalysis(result);
        setAiWidgetNotice('Đã phân tích AI theo nguồn CSV.');
      } else {
        const result = await api.training.aiAnalysis({
          period: filterPeriod,
          ...(filterUnit ? { unit: filterUnit } : {}),
          ...(filterBranch ? { branch: filterBranch } : {})
        });
        setAiAnalysis(result);
        setAiWidgetNotice('Đã phân tích AI theo dữ liệu trực tiếp từ CSDL.');
      }
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể phân tích AI theo nguồn đã chọn.');
    } finally {
      setAiWidgetLoading(false);
    }
  };

  const handleTrainTrainingModels = async () => {
    setAiModelMaintLoading(true);
    setAiSimulationError('');
    setAiWidgetNotice('');
    try {
      const payload = {
        period: filterPeriod,
        ...(filterUnit ? { unit: filterUnit } : {}),
        ...(filterBranch ? { branch: filterBranch } : {})
      };
      const result = await api.training.aiTrainModel(payload);
      setAiModelTrainResult(result);
      const dashboard = await api.training.aiModelDashboard().catch(() => null);
      if (dashboard) setAiModelDashboard(dashboard);
      setAiWidgetNotice('Đã huấn luyện model và cập nhật dashboard đánh giá.');
    } catch (error) {
      setAiSimulationError(error?.message || 'Huấn luyện model thất bại.');
    } finally {
      setAiModelMaintLoading(false);
    }
  };

  const handleEvaluateTrainingModels = async () => {
    setAiModelMaintLoading(true);
    setAiSimulationError('');
    setAiWidgetNotice('');
    try {
      const payload = {
        period: filterPeriod,
        ...(filterUnit ? { unit: filterUnit } : {}),
        ...(filterBranch ? { branch: filterBranch } : {})
      };
      const result = await api.training.aiEvaluateModel(payload);
      setAiModelEvalResult(result);
      const dashboard = await api.training.aiModelDashboard().catch(() => null);
      if (dashboard) setAiModelDashboard(dashboard);
      setAiWidgetNotice('Đã đánh giá model theo bộ dữ liệu hiện tại.');
    } catch (error) {
      setAiSimulationError(error?.message || 'Đánh giá model thất bại.');
    } finally {
      setAiModelMaintLoading(false);
    }
  };

  const handleRefreshModelDashboard = async () => {
    setAiModelMaintLoading(true);
    setAiSimulationError('');
    try {
      const dashboard = await api.training.aiModelDashboard();
      setAiModelDashboard(dashboard);
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể tải dashboard model AI.');
    } finally {
      setAiModelMaintLoading(false);
    }
  };

  const handleLoadAbComparison = async () => {
    setAiModelMaintLoading(true);
    setAiSimulationError('');
    try {
      const data = await api.training.aiAbCompare({
        period: filterPeriod,
        ...(filterUnit ? { unit: filterUnit } : {}),
        ...(filterBranch ? { branch: filterBranch } : {})
      });
      setAiAbCompare(data);
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể tải so sánh A/B.');
    } finally {
      setAiModelMaintLoading(false);
    }
  };

  const handleExplainPrediction = async (row) => {
    if (!row) return;
    setAiExplainLoading(true);
    setAiSimulationError('');
    setAiExplainResult('');
    try {
      const response = await api.training.aiExplainPrediction({
        soldier_id: row.soldier_id,
        soldier_name: row.soldier_name,
        predicted_result: row.predicted_result,
        risk_level: row.risk_level,
        pass_probability: row.pass_probability,
        high_risk_probability: row.high_risk_probability,
        weakness: row.weakness,
        recommendation: row.recommendation,
        feature_impacts: row.feature_impacts
      });
      setAiExplainResult(response?.explanation || 'Chưa có diễn giải.');
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể diễn giải kết quả bằng GPT.');
    } finally {
      setAiExplainLoading(false);
    }
  };

  useEffect(() => {
    if (activeSection !== 'ai') return undefined;
    const timer = setTimeout(() => {
      loadSimulationHistory();
    }, 300);
    setAiHistoryPage(1);
    return () => clearTimeout(timer);
  }, [activeSection, aiHistoryUnitFilter, aiHistorySoldierFilter, loadSimulationHistory]);

  useEffect(() => {
    setAiHistoryPage(1);
  }, [aiHistoryNameFilter]);

  const handleBmiAnalyze = async (event) => {
    event.preventDefault();
    if (!bmiForm.soldier_id) return;
    setAiWidgetLoading(true);
    setAiSimulationError('');
    setAiWidgetNotice('');
    try {
      const payload = {
        soldier_id: bmiForm.soldier_id,
        height_cm: Number(bmiForm.height_cm),
        weight_kg: Number(bmiForm.weight_kg),
        systolic: Number(bmiForm.systolic || 0),
        diastolic: Number(bmiForm.diastolic || 0),
        resting_heart_rate: Number(bmiForm.resting_heart_rate || 0),
        spo2: Number(bmiForm.spo2 || 0),
        period_type: bmiForm.period_type
      };
      const [result, timeline] = await Promise.all([
        api.ai.createBmiRecord(payload),
        api.ai.bmiTimeline({ soldier_id: bmiForm.soldier_id, period_type: bmiForm.period_type })
      ]);
      setAiBmiResult(result);
      setAiBmiTimeline(timeline);
      if (result?.suggested_action?.action_id) {
        setAiWidgetNotice('Đã lưu bản ghi BMI, cập nhật biểu đồ và tạo hành động theo dõi sức khỏe.');
      } else {
        setAiWidgetNotice('Đã lưu bản ghi BMI và cập nhật biểu đồ theo thời gian.');
      }
      await loadEmbeddedAiData();
      fetchData();
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể phân tích BMI lúc này.');
    } finally {
      setAiWidgetLoading(false);
    }
  };

  const handleEquipmentRecommend = async () => {
    setAiWidgetLoading(true);
    setAiSimulationError('');
    setAiWidgetNotice('');
    try {
      const selectedSoldiers = soldiers
        .filter((s) => canonicalSoldiers.some((item) => item.soldier_id === s.soldier_id))
        .filter((s) => !aiRecommendUnit || s.unit === aiRecommendUnit)
        .slice(0, Number(aiRecommendLimit || 12))
        .map((s) => ({ soldier_id: s.soldier_id }));

      if (!selectedSoldiers.length) {
        throw new Error('Không có quân nhân phù hợp để tạo đề xuất.');
      }

      const rows = await api.ai.recommendAllocation({
        mission: aiMission,
        soldiers: selectedSoldiers
      });
      setAiEquipmentAllocation(rows?.recommendations || []);
      setAiWidgetNotice(`Đã tạo ${rows?.recommendations?.length || 0} đề xuất cấp phát từ dữ liệu thật cho nhiệm vụ "${aiMission}".`);
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể tạo gợi ý cấp phát lúc này.');
    } finally {
      setAiWidgetLoading(false);
    }
  };

  const handleApplyLatestForSimulation = () => {
    const soldierId = aiSimulationForm.soldier_id;
    const soldier = soldiers.find((row) => row.soldier_id === soldierId);
    const latestEvaluation = evaluations
      .filter((row) => row.soldier_id === soldierId)
      .sort((a, b) => new Date(b.created_at || b.updated_at || 0) - new Date(a.created_at || a.updated_at || 0))[0];

    if (!soldier) {
      setAiSimulationError('Không tìm thấy quân nhân để tự động nạp dữ liệu.');
      return;
    }

    const fitnessScore = Number(latestEvaluation?.avg_the_luc || 0);
    const skillScore = Number(latestEvaluation?.avg_ky_thuat || 0);
    const attendanceScore = Number(latestEvaluation?.avg_chuyen_can || 0);
    const totalScore = Number(latestEvaluation?.avg_total || 0);

    const inferredRunningTime = fitnessScore > 0
      ? Number((17.5 - (fitnessScore / 100) * 6).toFixed(1))
      : Number(aiSimulationForm.running_time || 14);

    setAiSimulationForm((prev) => ({
      ...prev,
      shooting_score: skillScore > 0 ? Number(skillScore.toFixed(1)) : prev.shooting_score,
      running_time: Math.max(8.5, inferredRunningTime),
      push_up_count: fitnessScore > 0 ? Math.max(20, Math.round(fitnessScore / 2)) : prev.push_up_count,
      attendance: attendanceScore > 0 ? Math.round(attendanceScore) : prev.attendance,
      completion_time: totalScore > 0 ? Math.max(70, Math.round(180 - totalScore)) : prev.completion_time,
      height: soldier.height_cm ? Number((Number(soldier.height_cm) / 100).toFixed(2)) : prev.height,
      weight: soldier.weight_kg ? Number(soldier.weight_kg) : prev.weight,
      period_type: bmiForm.period_type || prev.period_type
    }));

    setAiSimulationError('');
    setAiWidgetNotice('Đã tự động nạp dữ liệu gần nhất của quân nhân vào form mô phỏng.');
  };

  const handleUseAllocationForSimulation = (row) => {
    if (!row) return;
    const firstEquipmentId = row.recommended_items?.[0]?.equipment_id || null;
    const targetSoldierId = row.soldier_id || row.user_id || aiSimulationForm.soldier_id;
    setAiSimulationForm((prev) => ({
      ...prev,
      soldier_id: targetSoldierId,
      equipment_id: firstEquipmentId || prev.equipment_id
    }));
    setAiLastAppliedSoldier(resolveSoldierCode(targetSoldierId));
    setAiWidgetNotice('Đã áp dụng đề xuất vào form mô phỏng. Kéo xuống khu "Mô phỏng AI theo dữ liệu đầu vào" để chạy mô phỏng.');
  };

  const handleApplyHistoryToSimulation = (item) => {
    if (!item) return;
    const snapshot = item.input_snapshot && typeof item.input_snapshot === 'object' ? item.input_snapshot : null;
    const trainingSnapshot = snapshot?.training || {};
    const bmiSnapshot = snapshot?.bmi || {};
    const equipmentSnapshot = snapshot?.equipment || {};

    setAiSimulationForm((prev) => ({
      ...prev,
      soldier_id: item.soldier_id || trainingSnapshot.soldier_id || prev.soldier_id,
      shooting_score: trainingSnapshot.shooting_score ?? prev.shooting_score,
      running_time: trainingSnapshot.running_time ?? prev.running_time,
      push_up_count: trainingSnapshot.push_up_count ?? prev.push_up_count,
      attendance: trainingSnapshot.attendance ?? prev.attendance,
      completion_time: trainingSnapshot.completion_time ?? prev.completion_time,
      height: bmiSnapshot.height ?? prev.height,
      weight: bmiSnapshot.weight ?? prev.weight,
      period_type: bmiSnapshot.period_type || prev.period_type,
      equipment_id: equipmentSnapshot.equipment_id || prev.equipment_id,
      usage_hours: equipmentSnapshot.usage_hours ?? prev.usage_hours,
      damage_count: equipmentSnapshot.damage_count ?? prev.damage_count,
      repair_history: equipmentSnapshot.repair_history ?? prev.repair_history,
      note: item.note || prev.note
    }));

    setAiLastAppliedSoldier(resolveSoldierCode(item.soldier_id));
    setAiWidgetNotice('Đã nạp lại dữ liệu đầu vào từ lịch sử mô phỏng để chạy lại.');
  };

  const handleRunAiSimulation = async (event) => {
    event.preventDefault();
    setAiWidgetLoading(true);
    setAiSimulationError('');
    setAiWidgetNotice('');
    setAiSimulationPersistState({ status: 'saving', message: 'Đang lưu lịch sử mô phỏng vào backend...' });
    try {
      const payload = {
        training: {
          soldier_id: aiSimulationForm.soldier_id,
          shooting_score: Number(aiSimulationForm.shooting_score || 0),
          running_time: Number(aiSimulationForm.running_time || 0),
          push_up_count: Number(aiSimulationForm.push_up_count || 0),
          attendance: Number(aiSimulationForm.attendance || 0),
          completion_time: Number(aiSimulationForm.completion_time || 0)
        },
        bmi: {
          soldier_id: aiSimulationForm.soldier_id,
          height: Number(aiSimulationForm.height || 0),
          weight: Number(aiSimulationForm.weight || 0),
          period_type: aiSimulationForm.period_type
        },
        equipment: {
          equipment_id: aiSimulationForm.equipment_id,
          soldier_id: aiSimulationForm.soldier_id,
          usage_hours: Number(aiSimulationForm.usage_hours || 0),
          damage_count: Number(aiSimulationForm.damage_count || 0),
          repair_history: Number(aiSimulationForm.repair_history || 0)
        }
      };
      const result = await api.training.aiAnalyzePayload(payload);
      setAiSimulationResult(result);
      const vi = result?.du_lieu_tieng_viet || {};
      const trainingData = vi.huan_luyen || result?.training || {};
      const bmiData = vi.suc_khoe_bmi || result?.bmi || {};
      const equipmentData = vi.trang_bi || result?.equipment || {};
      const historyItem = {
        soldier_id: aiSimulationForm.soldier_id,
        soldier_name: soldiers.find((item) => item.soldier_id === aiSimulationForm.soldier_id)?.full_name || null,
        unit: soldiers.find((item) => item.soldier_id === aiSimulationForm.soldier_id)?.unit || null,
        training_result: trainingData.ket_qua_du_doan || trainingData.predicted_result || '--',
        risk_level: trainingData.muc_rui_ro || trainingData.risk_level || '--',
        bmi: bmiData.bmi ?? '--',
        equipment_status: equipmentData.trang_thai || equipmentData.status || '--',
        note: String(aiSimulationForm.note || '').trim() || null,
        source_data: aiAnalysisSource === 'csv' ? 'du-lieu-csv' : 'du-lieu-he-thong',
        is_temporary: false,
        input_snapshot: payload,
        prediction_summary: {
          training: {
            predicted_result: trainingData.ket_qua_du_doan || trainingData.predicted_result || '--',
            risk_level: trainingData.muc_rui_ro || trainingData.risk_level || '--',
            weakness: trainingData.diem_yeu || trainingData.weakness || [],
            recommendation: trainingData.khuyen_nghi || trainingData.recommendation || []
          },
          bmi: {
            bmi: bmiData.bmi ?? '--',
            status: bmiData.phan_loai || bmiData.status || '--',
            risk_level: bmiData.muc_rui_ro || bmiData.risk_level || '--',
            trend: bmiData.xu_huong || bmiData.trend || '--'
          },
          equipment: {
            status: equipmentData.trang_thai || equipmentData.status || '--',
            action: equipmentData.hanh_dong || equipmentData.action || '--',
            predicted_failure_days: equipmentData.so_ngay_du_bao_hong || equipmentData.predicted_failure_days || '--'
          }
        }
      };

      const saveResponse = await api.training.saveAiSimulationHistory(historyItem);
      const persistedItem = saveResponse?.item || saveResponse;
      if (!persistedItem || !persistedItem.id) {
        throw new Error('Backend không trả về bản ghi lịch sử hợp lệ sau khi lưu mô phỏng.');
      }

      setAiSimulationPersistState({ status: 'saved', message: 'Đã lưu lịch sử mô phỏng vào backend.' });
      setAiSelectedHistoryId(String(persistedItem.id));
      setAiHistorySoldierFilter('');
      setAiHistoryNameFilter('');
      await loadSimulationHistory({ soldier_id: '' });
      setAiWidgetNotice('Mô phỏng AI đã chạy và lưu lịch sử thành công trên backend.');
    } catch (error) {
      const message = error?.message || 'Không thể chạy mô phỏng AI lúc này.';
      const saveError = /lưu|backend|bản ghi|history/i.test(String(message));
      setAiSimulationPersistState({
        status: 'error',
        message: saveError
          ? 'Lưu lịch sử thất bại. Bản mô phỏng hiện tại chưa được ghi bền vững.'
          : 'Mô phỏng thất bại nên chưa thể lưu lịch sử.'
      });
      setAiSimulationError(message);
    } finally {
      setAiWidgetLoading(false);
    }
  };

  const handleSaveSimulationBmi = async () => {
    if (!aiSimulationForm.soldier_id) return;
    setAiWidgetLoading(true);
    setAiSimulationError('');
    setAiWidgetNotice('');
    try {
      const payload = {
        soldier_id: aiSimulationForm.soldier_id,
        height_cm: Number(aiSimulationForm.height || 0) * 100,
        weight_kg: Number(aiSimulationForm.weight || 0),
        period_type: aiSimulationForm.period_type
      };
      const [result, timeline] = await Promise.all([
        api.ai.createBmiRecord(payload),
        api.ai.bmiTimeline({ soldier_id: aiSimulationForm.soldier_id, period_type: aiSimulationForm.period_type })
      ]);
      setAiBmiResult(result);
      setAiBmiTimeline(timeline);
      setAiWidgetNotice('Đã lưu chỉ số BMI từ mô phỏng vào hồ sơ quân nhân.');
      fetchData();
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể lưu BMI từ mô phỏng.');
    } finally {
      setAiWidgetLoading(false);
    }
  };

  const handleDeleteHistoryItem = async (id) => {
    if (!id) return;
    try {
      await api.training.deleteAiSimulationHistory({ id });
      if (String(aiSelectedHistoryId) === String(id)) {
        setAiSelectedHistoryId('');
      }
      await loadSimulationHistory();
      setAiWidgetNotice('Đã xóa một mục lịch sử mô phỏng.');
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể xóa lịch sử mô phỏng.');
    }
  };

  const handleClearAllHistory = async () => {
    openConfirm(
      'Xóa toàn bộ lịch sử',
      'Bạn chắc chắn muốn xóa toàn bộ lịch sử mô phỏng theo phạm vi lọc hiện tại?',
      async () => {
        try {
          await api.training.deleteAiSimulationHistory({ clear_all: '1' });
          setAiSelectedHistoryId('');
          await loadSimulationHistory();
          setAiWidgetNotice('Đã xóa toàn bộ lịch sử mô phỏng theo phạm vi được phép.');
        } catch (error) {
          setAiSimulationError(error?.message || 'Không thể xóa toàn bộ lịch sử mô phỏng.');
        }
      }
    );
  };

  const filteredHistoryRows = useMemo(() => {
    const nameKeyword = aiHistoryNameFilter.trim().toLowerCase();
    if (!nameKeyword) return aiSimulationHistory;
    return aiSimulationHistory.filter((item) => {
      const text = `${item.soldier_name || ''} ${resolveSoldierCode(item.soldier_id, '')}`.toLowerCase();
      return text.includes(nameKeyword);
    });
  }, [aiSimulationHistory, aiHistoryNameFilter, resolveSoldierCode]);

  const handleExportSimulationHistoryCsv = () => {
    const headers = ['Thoi diem', 'Ma quan nhan', 'Ho ten', 'Don vi', 'Nguoi chay', 'Ket qua huan luyen', 'Muc rui ro', 'BMI', 'Trang thai trang bi', 'Nguon du lieu', 'Trang thai luu', 'Ghi chu'];
    const escapeCell = (value) => {
      const text = String(value ?? '');
      const normalized = text.replace(/"/g, '""');
      return `"${normalized}"`;
    };
    const lines = [headers.map(escapeCell).join(',')];
    filteredHistoryRows.forEach((item) => {
      lines.push([
        new Date(item.created_at).toLocaleString('vi-VN'),
        resolveSoldierCode(item.soldier_id),
        item.soldier_name || '--',
        item.unit || '--',
        item.actor_name || item.actor_id || '--',
        item.training_result || '--',
        item.risk_level || '--',
        item.bmi ?? '--',
        item.equipment_status || '--',
        item.source_data || '--',
        item.save_status || '--',
        item.note || '--'
      ].map(escapeCell).join(','));
    });

    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lich-su-mo-phong-ai-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSimulationJson = () => {
    if (!aiSimulationResult) return;
    const content = JSON.stringify(aiSimulationResult, null, 2);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mo-phong-ai-huan-luyen-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAiPredictionCsv = async () => {
    try {
      setAiSimulationError('');
      if (aiAnalysisSource === 'csv') {
        const headers = ['ky', 'ma_quan_nhan', 'ho_ten', 'don_vi', 'ket_qua_du_doan', 'muc_rui_ro', 'cum_hieu_suat', 'muc_cuong_do', 'diem_tong_hop', 'giai_thich_diem', 'diem_yeu', 'khuyen_nghi'];
        const rows = aiAnalysis?.predictions || [];
        const escapeCell = (value) => {
          const text = String(value ?? '').replace(/"/g, '""');
          return `"${text}"`;
        };
        const lines = [headers.map(escapeCell).join(',')];
        rows.forEach((row) => {
          lines.push([
            filterPeriod,
            row.soldier_id,
            row.soldier_name,
            row.unit,
            row.predicted_result,
            row.risk_level,
            row.cluster,
            row.intensity_level,
            row.score,
            row.score_explain,
            (row.weakness || []).join('; '),
            (row.recommendation || []).join('; ')
          ].map(escapeCell).join(','));
        });

        const blobCsv = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
        const csvUrl = URL.createObjectURL(blobCsv);
        const csvLink = document.createElement('a');
        csvLink.href = csvUrl;
        csvLink.download = `du-doan-ai-csv-${filterPeriod}.csv`;
        csvLink.click();
        URL.revokeObjectURL(csvUrl);
        return;
      }

      const csvText = await api.training.aiAnalysisExportCsv({
        period: filterPeriod,
        ...(filterUnit ? { unit: filterUnit } : {}),
        ...(filterBranch ? { branch: filterBranch } : {})
      });
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `du-doan-ai-huan-luyen-${filterPeriod}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể xuất CSV lúc này.');
    }
  };

  const unitsList = useMemo(() => {
    const dynamicUnits = [
      ...soldiers.map((s) => s.unit),
      ...sessions.map((s) => s.unit),
      ...(aiAnalysis?.unit_analysis || []).map((u) => u.unit)
    ].filter(Boolean);
    return [...new Set([...TRAINING_UNIT_FALLBACK, ...dynamicUnits])].sort((a, b) => String(a).localeCompare(String(b), 'vi'));
  }, [soldiers, sessions, aiAnalysis]);

  const branchesList = useMemo(() => {
    return [...new Set(soldiers.map((s) => s.branch).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'vi'));
  }, [soldiers]);

  const findBestSessionForAssignment = useCallback((programId, soldierUnit) => {
    if (!programId) return null;
    const now = new Date();
    const candidates = sessions
      .filter((s) => s.program_id === programId)
      .filter((s) => !soldierUnit || !s.unit || s.unit === soldierUnit)
      .sort((a, b) => {
        const da = new Date(a.date || 0);
        const db = new Date(b.date || 0);
        const aa = Math.abs(da - now);
        const bb = Math.abs(db - now);
        return aa - bb;
      });
    return candidates[0] || null;
  }, [sessions]);

  const remedialCandidateMap = useMemo(() => {
    const poorBySoldier = new Map();

    sessions.forEach((session) => {
      const sessionDateTs = new Date(session?.date || 0).getTime();
      const rows = Array.isArray(session?.results) ? session.results : [];

      rows.forEach((result) => {
        if (!isRemedialTrainingResult(result)) return;
        const soldierId = String(result?.soldier_id || '').trim();
        if (!soldierId) return;

        const existing = poorBySoldier.get(soldierId);
        if (!existing || sessionDateTs >= existing.sessionDateTs) {
          poorBySoldier.set(soldierId, {
            soldier_id: soldierId,
            weak_score: Number(result?.total_score || 0),
            weak_classification: String(result?.classification || ''),
            session_id: session?.session_id || null,
            session_title: session?.title || null,
            session_date: session?.date || null,
            session_program_id: session?.program_id || null,
            sessionDateTs
          });
        }
      });
    });

    return poorBySoldier;
  }, [sessions]);

  const getEligibleSoldiersForAssignment = useCallback((programId = '') => {
    const normalizedProgramId = String(programId || '').trim();
    const candidates = canonicalSoldiers
      .map((soldier) => {
        const candidate = remedialCandidateMap.get(soldier.soldier_id);
        if (!candidate) return null;
        return { ...soldier, ...candidate };
      })
      .filter(Boolean);

    if (!normalizedProgramId) {
      return candidates.sort((a, b) => Number(a.weak_score || 0) - Number(b.weak_score || 0));
    }

    const matchingProgram = candidates.filter((item) => item.session_program_id === normalizedProgramId);
    const source = matchingProgram.length > 0 ? matchingProgram : candidates;
    return source.sort((a, b) => Number(a.weak_score || 0) - Number(b.weak_score || 0));
  }, [canonicalSoldiers, remedialCandidateMap]);

  const eligibleAssignmentSoldiers = useMemo(() => {
    return getEligibleSoldiersForAssignment(assignmentForm.program_id);
  }, [assignmentForm.program_id, getEligibleSoldiersForAssignment]);

  const buildSessionTitleFromProgram = useCallback((programId, options = {}) => {
    const normalizedProgramId = String(programId || '').trim();
    if (!normalizedProgramId) return '';
    const program = programs.find((item) => item.program_id === normalizedProgramId);
    if (!program) return '';

    const excludeSessionId = String(options.excludeSessionId || '').trim();
    const existingCount = sessions.filter((item) => (
      item.program_id === normalizedProgramId
      && String(item.session_id || '').trim() !== excludeSessionId
    )).length;

    const sessionNumber = Math.max(1, Number(options.sequenceNumber) || (existingCount + 1));
    return `${program.title} - Buổi huấn luyện số ${sessionNumber}`;
  }, [programs, sessions]);

  const ensureProgramPrerequisite = useCallback(() => {
    if (programs.length > 0) return true;
    window.alert('Bạn cần tạo ít nhất 1 chương trình trước khi tạo buổi huấn luyện. Hệ thống sẽ chuyển sang tab Chương trình.');
    setActiveSection('programs');
    return false;
  }, [programs]);

  /* ── Handlers: Sessions ── */
  const handleCreateSession = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (!sessionForm.program_id) {
        window.alert('Vui lòng chọn Chương trình trước khi lưu buổi huấn luyện.');
        return;
      }

      const payload = {
        ...sessionForm,
        duration: Number(sessionForm.duration || 0),
        temperature: Number(sessionForm.temperature || 0),
        note: buildSessionNoteWithSetup(sessionForm.note, sessionForm.type_setup),
        equipment_usages: (sessionForm.equipment_usages || [])
          .filter((row) => row.equipment_id)
          .map((row) => ({
            equipment_id: row.equipment_id,
            quantity: Number(row.quantity || 1),
            usage_duration: Number(row.usage_duration || 0)
          }))
      };

      payload.instructor_id = String(sessionForm.instructor_id || '').trim() || null;
      delete payload.instructor;

      if (editingSession) await api.training.sessions.update(editingSession.session_id, payload);
      else await api.training.sessions.create(payload);
      fetchData(); setShowSessionModal(false); setEditingSession(null); setSessionForm({ ...emptySession });
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };
  const handleDeleteSession = (id) => { openConfirm('Xác nhận xóa', 'Bạn có chắc muốn xóa buổi huấn luyện này?', async () => { try { await api.training.sessions.delete(id); fetchData(); } catch (e) { console.error(e); } }); };
  const handleCompleteSession = (session) => {
    if (!session?.session_id) return;
    openConfirm(
      'Xác nhận hoàn thành buổi huấn luyện',
      'Khi xác nhận hoàn thành, giờ sử dụng trang bị của buổi này sẽ được cộng vào Kho trang bị. Tiếp tục?',
      async () => {
        try {
          await api.training.sessions.update(session.session_id, { status: 'completed' });
          fetchData();
        } catch (e) {
          console.error(e);
        }
      }
    );
  };

  const withSessionDetailContext = useCallback((session, context = {}) => {
    if (!session) return null;
    return {
      ...session,
      __focusSoldierId: String(context.focusSoldierId || '').trim(),
      __focusResult: context.focusResult || null,
      __source: context.source || ''
    };
  }, []);

  const handleViewSessionDetail = async (session) => {
    if (!session?.session_id) return;
    try {
      const detail = await api.training.sessions.detail(session.session_id);
      setShowSessionDetail(withSessionDetailContext(detail || session));
    } catch {
      setShowSessionDetail(withSessionDetailContext(session));
    }
  };
  const openSessionModal = (prefill = {}) => {
    if (!prefill?.program_id && !editingSession && !ensureProgramPrerequisite()) {
      return;
    }

    const prefillProgramId = String(prefill?.program_id || programs?.[0]?.program_id || '').trim();
    const autoTitle = prefill.title || buildSessionTitleFromProgram(prefillProgramId);
    const parsedPrefillNote = parseSessionNoteWithSetup(prefill?.note || '');

    setEditingSession(null);
    setSessionForm({
      ...emptySession,
      date: new Date().toISOString().slice(0, 10),
      ...prefill,
      program_id: prefillProgramId,
      title: autoTitle || prefill.title || '',
      note: parsedPrefillNote.noteText,
      type_setup: parsedPrefillNote.setup
    });
    setShowSessionModal(true);
  };

  /* ── Confirm dialog helpers ── */
  const openConfirm = (title, message, onConfirm) => setConfirmDialog({ title, message, onConfirm });
  const closeConfirm = () => setConfirmDialog(null);
  const doConfirm = async () => { if (confirmDialog?.onConfirm) await confirmDialog.onConfirm(); closeConfirm(); };

  /* ── Handlers: Programs ── */
  const handleCreateProgram = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { ...programForm, duration_days: Number(programForm.duration_days), objectives: programForm.objectives ? programForm.objectives.split('\n').filter(Boolean) : [] };
      if (editingProgram) await api.training.programs.update(editingProgram.program_id, payload);
      else await api.training.programs.create(payload);
      fetchData(); setShowProgramModal(false); setEditingProgram(null); setProgramForm({ ...emptyProgram });
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };
  const handleDeleteProgram = (id) => { openConfirm('Xác nhận xóa', 'Xóa chương trình này? Các phân công liên quan cũng sẽ bị xóa.', async () => { try { await api.training.programs.delete(id); fetchData(); } catch (e) { console.error(e); } }); };
  const handleEditProgram = (p) => {
    setEditingProgram(p);
    setProgramForm({ title: p.title, level: p.level || 'basic', duration_days: p.duration_days || 7, focus_area: p.focus_area || '', objectives: Array.isArray(p.objectives) ? p.objectives.join('\n') : '', assessment_method: p.assessment_method || 'Kiểm tra cuối khóa' });
    setShowProgramModal(true);
  };
  const handleCreateSessionFromProgram = (program) => {
    if (!program) return;
    const mappedType = TRAINING_TYPES.find((t) => (program.focus_area || '').toLowerCase().includes((t.label || '').toLowerCase()))?.value || 'tactical';
    const nextTitle = buildSessionTitleFromProgram(program.program_id);
    openSessionModal({
      title: nextTitle,
      training_type: mappedType,
      program_id: program.program_id,
      note: `Tạo từ chương trình: ${program.title}`
    });
  };

  /* ── Handlers: Assignments ── */
  const handleCreateAssignment = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const eligibleIds = new Set(eligibleAssignmentSoldiers.map((item) => item.soldier_id));
      if (!eligibleIds.has(assignmentForm.soldier_id)) {
        window.alert('Chỉ có thể phân công quân nhân có điểm chưa tốt/chưa đạt trong các buổi huấn luyện.');
        return;
      }

      const selectedSoldier = soldiers.find((s) => s.soldier_id === assignmentForm.soldier_id);
      const autoSession = findBestSessionForAssignment(assignmentForm.program_id, selectedSoldier?.unit);
      const payload = {
        ...assignmentForm,
        schedule_id: assignmentForm.schedule_id || autoSession?.session_id || null,
        assigned_at: assignmentForm.assigned_at || new Date().toISOString().slice(0, 10)
      };
      await api.training.assignments.create(payload);
      fetchData();
      setShowAssignmentModal(false);
      setAssignmentForm({ ...emptyAssignment });
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };
  const handleDeleteAssignment = (id) => { openConfirm('Xác nhận xóa', 'Bạn có chắc muốn xóa phân công này?', async () => { try { await api.training.assignments.delete(id); fetchData(); } catch (e) { console.error(e); } }); };
  const handleUpdateAssignmentStatus = async (a, newStatus) => { try { await api.training.assignments.update(a.assignment_id, { status: newStatus }); fetchData(); } catch (e) { console.error(e); } };
  const getAssignmentMetricsForEdit = useCallback((assignment) => {
    const parsed = parseAssignmentFeedbackMeta(assignment?.feedback);
    if (parsed.detailedScores) {
      return {
        ...parsed.detailedScores,
        note: parsed.note || ''
      };
    }
    const fallback = Number(assignment?.score || 0);
    return {
      ...buildAssignmentScorePrefill(fallback),
      note: parsed.note || ''
    };
  }, []);

  useEffect(() => {
    setAssignmentMetricDrafts((prev) => {
      const next = {};
      assignments.forEach((item) => {
        const key = String(item.assignment_id || '');
        if (!key) return;
        next[key] = {
          ...(prev[key] || getAssignmentMetricsForEdit(item))
        };
      });
      return next;
    });
  }, [assignments, getAssignmentMetricsForEdit]);

  const updateAssignmentMetricDraft = useCallback((assignmentId, field, rawValue) => {
    const key = String(assignmentId || '').trim();
    if (!key) return;
    setAssignmentMetricDrafts((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        [field]: field === 'note' ? rawValue : normalizeScoreInputValue(rawValue)
      }
    }));
  }, []);

  const handleSaveAssignmentDetailedScores = useCallback(async (assignment) => {
    if (!assignment?.assignment_id) return;
    const key = String(assignment.assignment_id);
    const draft = assignmentMetricDrafts[key] || getAssignmentMetricsForEdit(assignment);
    const metricScores = {
      ky_thuat: toOptionalScoreNumber(draft.ky_thuat),
      the_luc: toOptionalScoreNumber(draft.the_luc),
      ky_luat: toOptionalScoreNumber(draft.ky_luat),
      chuyen_can: toOptionalScoreNumber(draft.chuyen_can)
    };

    const hasAnyMissingMetric = Object.values(metricScores).some((value) => value == null);
    if (hasAnyMissingMetric) {
      window.alert('Vui lòng nhập đủ 4 trường điểm: Kỹ thuật, Thể lực, Kỷ luật, Chuyên cần.');
      return;
    }

    const aggregateScore = calcScoreFn(metricScores.ky_thuat, metricScores.the_luc, metricScores.ky_luat, metricScores.chuyen_can);
    const payload = {
      ...metricScores,
      score: Math.round(aggregateScore),
      feedback: buildAssignmentFeedbackWithMeta(draft.note || '', metricScores)
    };

    try {
      await api.training.assignments.update(assignment.assignment_id, payload);
      fetchData();
    } catch (e) {
      console.error(e);
    }
  }, [assignmentMetricDrafts, getAssignmentMetricsForEdit, fetchData]);
  const openAssignmentModal = (prefill = {}) => {
    const normalizedProgramId = String(prefill?.program_id || '').trim();
    const candidates = getEligibleSoldiersForAssignment(normalizedProgramId);

    if (candidates.length === 0) {
      window.alert('Hiện chưa có quân nhân nào có điểm chưa tốt/chưa đạt để tạo phân công bổ sung.');
      return;
    }

    const chosenCandidate = candidates.find((item) => item.soldier_id === prefill?.soldier_id) || candidates[0] || null;

    setAssignmentForm({
      ...emptyAssignment,
      assigned_at: new Date().toISOString().slice(0, 10),
      ...prefill,
      soldier_id: prefill?.soldier_id || chosenCandidate?.soldier_id || ''
    });
    setShowAssignmentModal(true);
  };
  const handleQuickAssignProgram = (programId) => {
    setPendingAssignmentPrefill({ program_id: programId, assigned_at: new Date().toISOString().slice(0, 10) });
    setActiveSection('assignments');
  };
  const handleLinkAssignmentToSession = async (assignment, sessionId) => {
    if (!assignment?.assignment_id || !sessionId) return;
    try {
      await api.training.assignments.update(assignment.assignment_id, {
        schedule_id: sessionId,
        status: assignment.status === 'Đang chuẩn bị' ? 'Đang thực hiện' : assignment.status
      });
      fetchData();
    } catch (e) { console.error(e); }
  };

  /* ── Handlers: Scoring ── */
  const handleOpenScoring = async (session) => {
    setScoringSession(session);
    try {
      const res = await api.training.results.list({ session_id: session.session_id });
      const existingMap = Object.fromEntries((res || []).map(r => [r.soldier_id, r]));
      const targetSoldiers = session.unit ? soldiers.filter(s => s.unit === session.unit) : soldiers;
      setScoreEntries(targetSoldiers.map(s => {
        const ex = existingMap[s.soldier_id];
        return {
          soldier_id: s.soldier_id,
          full_name: s.full_name,
          rank: s.rank,
          unit: s.unit,
          ky_thuat: ex?.ky_thuat ?? '',
          the_luc: ex?.the_luc ?? '',
          ky_luat: ex?.ky_luat ?? '',
          chuyen_can: ex?.chuyen_can ?? '',
          present: ex?.present !== false,
          note: ex?.note || ''
        };
      }));
      setShowScoreModal(true);
    } catch (e) { console.error(e); }
  };

  const handleSaveScores = async () => {
    if (!scoringSession) return; setSaving(true);
    try {
      await api.training.results.bulkUpsert(scoreEntries.map(e => {
        const status = getScoreEntryStatus(e);
        return {
          session_id: scoringSession.session_id,
          soldier_id: e.soldier_id,
          ky_thuat: status.metrics.ky_thuat,
          the_luc: status.metrics.the_luc,
          ky_luat: status.metrics.ky_luat,
          chuyen_can: status.metrics.chuyen_can,
          present: e.present,
          note: e.note
        };
      }));
      await api.training.evaluations.aggregate(filterPeriod).catch(() => {});
      fetchData(); setShowScoreModal(false); setScoringSession(null); setScoreEntries([]);
    } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  const handleViewSoldierDetail = async (soldierOrId) => {
    const soldierId = typeof soldierOrId === 'string' ? soldierOrId : soldierOrId?.soldier_id;
    if (!soldierId) return;

    let soldier = typeof soldierOrId === 'object' ? soldierOrId : soldiers.find((x) => x.soldier_id === soldierId);
    const isSyntheticId = /^S-\d+$/i.test(String(soldierId));
    if (!soldier && !isSyntheticId) {
      try {
        soldier = await api.soldiers.detail(soldierId);
      } catch {
        soldier = { soldier_id: soldierId, full_name: `Quân nhân ${soldierId.slice(0, 8)}`, rank: '', unit: '' };
      }
    }
    if (!soldier) {
      soldier = { soldier_id: soldierId, full_name: `Quân nhân ${String(soldierId).slice(0, 8)}`, rank: '', unit: '' };
    }

    setShowSoldierDetail(soldier);
    try { setSoldierProgress(await api.training.soldierProgress(soldierId)); } catch { setSoldierProgress(null); }
  };

  const handleExportExcel = () => {
    let csv = 'Quân nhân,Cấp bậc,Đơn vị,Kỹ thuật TB,Thể lực TB,Kỷ luật TB,Chuyên cần TB,Tổng điểm,Xếp loại,TRI\n';
    for (const ev of evaluations) { const s = soldiers.find(x => x.soldier_id === ev.soldier_id); csv += `"${s?.full_name || ''}","${s?.rank || ''}","${s?.unit || ''}",${ev.avg_ky_thuat},${ev.avg_the_luc},${ev.avg_ky_luat},${ev.avg_chuyen_can},${ev.avg_total},"${CLASSIFICATION_MAP[ev.classification]?.label || ''}",${ev.tri_score}\n`; }
    const blob = new Blob(['\uFEFF' + csv], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `bao-cao-huan-luyen-${filterPeriod}.xls`; link.click();
  };

  const handleAggregateEvaluations = async () => {
    setSaving(true);
    try { await api.training.evaluations.aggregate(filterPeriod); const evs = await api.training.evaluations.list({ period: filterPeriod }); setEvaluations(Array.isArray(evs) ? evs : []); } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  const handleDeleteEvaluation = (evaluation) => {
    if (!evaluation?.soldier_id) return;
    const period = evaluation.period || filterPeriod;
    openConfirm(
      'Loại trừ khỏi kết quả huấn luyện',
      `Loại trừ quân nhân này khỏi kết quả tổng hợp của kỳ ${period}. Dữ liệu chấm điểm chi tiết vẫn được giữ nguyên và quân nhân chỉ bị ẩn trong đúng kỳ này.`,
      async () => {
        try {
          await api.training.evaluations.exclude(evaluation.soldier_id, period);
          const evs = await api.training.evaluations.list({ period: filterPeriod });
          setEvaluations(Array.isArray(evs) ? evs : []);
          fetchData();
        } catch (e) {
          console.error(e);
        }
      }
    );
  };

  /* ── Filtered data ── */
  const filteredSessions = useMemo(() => {
    let list = sessions;
    if (searchQuery) { const q = searchQuery.toLowerCase(); list = list.filter(s => (s.title || '').toLowerCase().includes(q) || (s.unit || '').toLowerCase().includes(q)); }
    if (filterUnit) list = list.filter(s => s.unit === filterUnit);
    return list;
  }, [sessions, searchQuery, filterUnit]);

  const filteredPrograms = useMemo(() => {
    let list = programs;
    if (programViewingMonth) {
      list = list.filter((program) => {
        const createdInMonth = resolveRecordPeriod(program?.created_at) === programViewingMonth;
        const hasSessionInMonth = sessions.some((session) => (
          session?.program_id === program?.program_id
          && resolveRecordPeriod(session?.date) === programViewingMonth
        ));
        const hasAssignmentInMonth = assignments.some((assignment) => (
          assignment?.program_id === program?.program_id
          && resolveRecordPeriod(assignment?.assigned_at) === programViewingMonth
        ));
        return createdInMonth || hasSessionInMonth || hasAssignmentInMonth;
      });
    }
    if (searchQuery) { const q = searchQuery.toLowerCase(); list = list.filter(p => (p.title || '').toLowerCase().includes(q)); }
    if (filterLevel) list = list.filter(p => p.level === filterLevel);
    if (filterField) list = list.filter(p => (p.focus_area || '').includes(filterField));
    return list;
  }, [programs, programViewingMonth, sessions, assignments, searchQuery, filterLevel, filterField]);

  const filteredAssignments = useMemo(() => {
    let list = assignments;
    if (assignmentViewingMonth) {
      list = list.filter((assignment) => {
        const linkedSession = sessions.find((sess) => sess.session_id === assignment.schedule_id);
        const hasLinkedSessionId = String(assignment?.schedule_id || '').trim() !== '';

        if (hasLinkedSessionId) {
          // For linked assignments, month must follow the actual training session date only.
          // If session data is missing, do not fall back to assigned_at to avoid cross-month leakage.
          if (!linkedSession) return false;
          return resolveRecordPeriod(linkedSession?.date) === assignmentViewingMonth;
        }

        // Fallback for assignments not yet linked to a session.
        return resolveRecordPeriod(assignment?.assigned_at || assignment?.created_at) === assignmentViewingMonth;
      });
    }
    if (filterUnit) {
      list = list.filter((a) => {
        const s = soldiers.find((x) => x.soldier_id === a.soldier_id);
        return s?.unit === filterUnit;
      });
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter((a) => {
        const soldier = soldiers.find((s) => s.soldier_id === a.soldier_id);
        const program = programs.find((p) => p.program_id === a.program_id);
        const linkedSession = sessions.find((sess) => sess.session_id === a.schedule_id);
        return (
          (soldier?.full_name || '').toLowerCase().includes(q)
          || (soldier?.unit || '').toLowerCase().includes(q)
          || (program?.title || '').toLowerCase().includes(q)
          || (linkedSession?.title || '').toLowerCase().includes(q)
          || (a.status || '').toLowerCase().includes(q)
        );
      });
    }
    return list;
  }, [assignments, assignmentViewingMonth, filterUnit, searchQuery, soldiers, programs, sessions]);

  useEffect(() => {
    setAssignmentPage(1);
  }, [searchQuery, filterUnit, assignmentViewingMonth]);

  useEffect(() => {
    if (activeSection === 'assignments' && pendingAssignmentPrefill) {
      openAssignmentModal(pendingAssignmentPrefill);
      setPendingAssignmentPrefill(null);
    }
  }, [activeSection, pendingAssignmentPrefill]);

  const getAiWorkflowStatusMeta = useCallback((status) => {
    const key = String(status || 'new').trim().toLowerCase();
    return AI_WORKFLOW_STATUS_META[key] || AI_WORKFLOW_STATUS_META.new;
  }, []);

  const handleAiWorkflowAction = useCallback(async (item, status, extraPayload = {}) => {
    const itemId = String(item?.item_id || '').trim();
    if (!itemId) {
      setAiSimulationError('Không thể cập nhật workflow vì thiếu item_id của cảnh báo/đề xuất.');
      return;
    }

    setAiWorkflowPendingIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
    setAiSimulationError('');
    try {
      await api.training.updateAiWorkflow({
        item_id: itemId,
        item_kind: item?.item_kind || (String(itemId).startsWith('recommendation:') ? 'recommendation' : 'alert'),
        status,
        source_snapshot: {
          item_id: itemId,
          item_kind: item?.item_kind,
          type: item?.type,
          period: filterPeriod,
          soldier_id: item?.soldier_id || null,
          soldier_name: item?.soldier_name || null,
          unit: item?.unit || null,
          severity: item?.severity || null,
          message: item?.message || null,
          source_origin: item?.source_origin || null,
          source_session_id: item?.source_session_id || null,
          source_session_title: item?.source_session_title || null,
          source_session_date: item?.source_session_date || null,
          source_program_id: item?.source_program_id || null,
          source_program_title: item?.source_program_title || null,
          source_scores: item?.source_scores || null,
          source_low_metrics: item?.source_low_metrics || [],
          source_contributors: item?.source_contributors || [],
          source_text: item?.source_text || null
        },
        ...extraPayload
      });

      await loadAiAnalysis();
      const meta = getAiWorkflowStatusMeta(status);
      setAiWidgetNotice(`Đã cập nhật trạng thái: ${meta.label}.`);
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể cập nhật workflow AI.');
    } finally {
      setAiWorkflowPendingIds((prev) => prev.filter((id) => id !== itemId));
    }
  }, [filterPeriod, getAiWorkflowStatusMeta, loadAiAnalysis]);

  const handleAiMarkImplemented = useCallback(async (item) => {
    const action = window.prompt('Mô tả hành động đã triển khai (bắt buộc):', item?.implementation_action || item?.message || '');
    if (action == null) return;
    const normalizedAction = String(action).trim();
    if (!normalizedAction) {
      setAiSimulationError('Cần nhập hành động triển khai trước khi cập nhật trạng thái.');
      return;
    }
    const linkedSessionId = window.prompt('Nhập mã buổi huấn luyện liên kết (tuỳ chọn):', item?.source_session_id || '');
    if (linkedSessionId == null) return;
    const linkedAssignmentId = window.prompt('Nhập mã phân công liên kết (tuỳ chọn):', '');
    if (linkedAssignmentId == null) return;
    const linkedPlanRef = window.prompt('Nhập mã kế hoạch cải thiện liên kết (tuỳ chọn):', '');
    if (linkedPlanRef == null) return;

    await handleAiWorkflowAction(item, 'implemented', {
      implementation_action: normalizedAction,
      linked_session_id: String(linkedSessionId || '').trim() || null,
      linked_assignment_id: String(linkedAssignmentId || '').trim() || null,
      linked_plan_ref: String(linkedPlanRef || '').trim() || null
    });
  }, [handleAiWorkflowAction]);

  const handleAiMarkResolved = useCallback(async (item) => {
    const note = window.prompt('Ghi chú kết quả xử lý (tuỳ chọn):', item?.resolution_note || '');
    if (note == null) return;
    await handleAiWorkflowAction(item, 'resolved', {
      resolution_note: String(note || '').trim() || null
    });
  }, [handleAiWorkflowAction]);

  const handleAiMarkReviewing = useCallback(async (item) => {
    await handleAiWorkflowAction(item, 'reviewing');
  }, [handleAiWorkflowAction]);

  const getAiDecisionStatusMeta = useCallback((status) => {
    const key = String(status || 'new').trim().toLowerCase();
    return AI_DECISION_STATUS_META[key] || AI_DECISION_STATUS_META.new;
  }, []);

  const handleCreateAiDecisionAction = useCallback(async (payload) => {
    setAiSimulationError('');
    try {
      const created = await api.ai.createWorkflowAction(payload);
      if (created?.action_id) {
        setAiWidgetNotice('Đã lưu đề xuất vào workflow hành động AI.');
      }
      await loadEmbeddedAiData();
      return created;
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể tạo workflow hành động AI.');
      return null;
    }
  }, [loadEmbeddedAiData]);

  const handleUpdateAiDecisionActionStatus = useCallback(async (actionId, status, note = '') => {
    const normalizedId = String(actionId || '').trim();
    if (!normalizedId) return;
    setAiDecisionPendingIds((prev) => (prev.includes(normalizedId) ? prev : [...prev, normalizedId]));
    setAiSimulationError('');
    try {
      await api.ai.updateWorkflowAction(normalizedId, {
        status,
        note: String(note || '').trim() || null
      });
      const meta = getAiDecisionStatusMeta(status);
      setAiWidgetNotice(`Đã cập nhật workflow: ${meta.label}.`);
      await loadEmbeddedAiData();
    } catch (error) {
      setAiSimulationError(error?.message || 'Không thể cập nhật workflow hành động AI.');
    } finally {
      setAiDecisionPendingIds((prev) => prev.filter((item) => item !== normalizedId));
    }
  }, [getAiDecisionStatusMeta, loadEmbeddedAiData]);

  const filteredEvaluations = useMemo(() => {
    let list = evaluations;
    if (filterUnit) list = list.filter(e => { const s = soldiers.find(x => x.soldier_id === e.soldier_id); return s?.unit === filterUnit; });
    if (filterClassification) list = list.filter(e => e.classification === filterClassification);
    if (searchQuery) { const q = searchQuery.toLowerCase(); list = list.filter(e => { const s = soldiers.find(x => x.soldier_id === e.soldier_id); return (s?.full_name || '').toLowerCase().includes(q); }); }
    const dedupedBySoldier = new Map();
    for (const item of list) {
      const soldier = soldiers.find((x) => x.soldier_id === item?.soldier_id);
      const key = item?.soldier_id || `${soldier?.full_name || ''}-${soldier?.unit || ''}` || item?.eval_id;
      if (!key) continue;
      const prev = dedupedBySoldier.get(key);
      if (!prev) {
        dedupedBySoldier.set(key, item);
        continue;
      }
      const prevTs = new Date(prev.updated_at || prev.created_at || prev.period || 0).getTime();
      const curTs = new Date(item.updated_at || item.created_at || item.period || 0).getTime();
      if (curTs >= prevTs) dedupedBySoldier.set(key, item);
    }
    return Array.from(dedupedBySoldier.values()).sort((a, b) => {
      const bTs = new Date(b.updated_at || b.created_at || b.period || 0).getTime();
      const aTs = new Date(a.updated_at || a.created_at || a.period || 0).getTime();
      return bTs - aTs;
    });
  }, [evaluations, filterUnit, filterClassification, searchQuery, soldiers]);

  const dashboardSessionPages = Math.max(1, Math.ceil(sessions.length / DASHBOARD_SESSIONS_PER_PAGE));
  const pagedDashboardSessions = useMemo(() => {
    const start = (dashboardSessionPage - 1) * DASHBOARD_SESSIONS_PER_PAGE;
    return sessions.slice(start, start + DASHBOARD_SESSIONS_PER_PAGE);
  }, [sessions, dashboardSessionPage]);

  useEffect(() => {
    if (dashboardSessionPage > dashboardSessionPages) {
      setDashboardSessionPage(dashboardSessionPages);
    }
  }, [dashboardSessionPage, dashboardSessionPages]);

  /* ==========================================
     RENDER: DASHBOARD
     ========================================== */
  const renderDashboard = () => {
    const ds = dashboardStats || {};
    const classBreakdown = aiAnalysis?.classification_breakdown || {};
    const normalizeStatus = (status) => String(status || '').trim().toLowerCase();
    const totalSessionsFallback = sessions.length;
    const completedSessionsFallback = sessions.filter((session) => {
      const status = normalizeStatus(session?.status);
      return status === 'completed' || status === 'hoan_thanh' || status === 'hoàn thành';
    }).length;
    const evaluationScoreValues = (evaluations || [])
      .map((item) => pickFirstFiniteNumber(item?.avg_total, item?.total_score, item?.score))
      .filter((value) => value != null);
    const evaluationTriValues = (evaluations || [])
      .map((item) => pickFirstFiniteNumber(item?.tri_score, item?.tri))
      .filter((value) => value != null);
    const avgScoreFallback = evaluationScoreValues.length > 0
      ? evaluationScoreValues.reduce((sum, value) => sum + value, 0) / evaluationScoreValues.length
      : null;
    const triFallback = evaluationTriValues.length > 0
      ? evaluationTriValues.reduce((sum, value) => sum + value, 0) / evaluationTriValues.length
      : null;
    const passRateFromEvaluations = (evaluations || []).length > 0
      ? (((evaluations || []).filter((item) => {
        const classification = String(item?.classification || '').trim().toLowerCase();
        return classification && classification !== 'can_cai_thien' && classification !== 'incomplete' && classification !== 'absent';
      }).length / (evaluations || []).length) * 100)
      : null;
    const classTotal = Object.values(classBreakdown || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
    const passRateFromClassBreakdown = classTotal > 0
      ? (((Number(classBreakdown?.xuat_sac) || 0) + (Number(classBreakdown?.tot) || 0) + (Number(classBreakdown?.dat) || 0)) / classTotal) * 100
      : null;
    const totalSessionsValue = pickFirstFiniteNumber(ds.total_sessions, aiAnalysis?.total_sessions, totalSessionsFallback) ?? 0;
    const completedValue = pickFirstFiniteNumber(ds.completed, aiAnalysis?.completed_sessions, completedSessionsFallback) ?? 0;
    const avgScoreValue = pickFirstFiniteNumber(ds.avg_score, aiAnalysis?.avg_score, aiAnalysis?.average_score, avgScoreFallback) ?? 0;
    const triValue = pickFirstFiniteNumber(ds.tri, aiAnalysis?.tri, aiAnalysis?.tri_score, triFallback) ?? 0;
    const passRateValue = pickFirstFiniteNumber(ds.pass_rate, aiAnalysis?.pass_rate, passRateFromEvaluations, passRateFromClassBreakdown) ?? 0;
    const pieData = [
      { label: 'Xuất sắc', value: classBreakdown.xuat_sac || 0, color: '#22c55e' },
      { label: 'Tốt', value: classBreakdown.tot || 0, color: '#6FAF8F' },
      { label: 'Đạt', value: classBreakdown.dat || 0, color: '#D4A017' },
      { label: 'Cần cải thiện', value: classBreakdown.can_cai_thien || 0, color: '#C62828' }
    ];
    const unitAnalysis = aiAnalysis?.unit_analysis || [];
    const barData = unitAnalysis.map(u => ({ label: u.unit.length > 10 ? u.unit.slice(0, 10) + '...' : u.unit, value: u.avg_score, color: u.avg_score >= 85 ? '#22c55e' : u.avg_score >= 70 ? '#6FAF8F' : u.avg_score >= 60 ? '#D4A017' : '#C62828' }));

    return (
      <div className="trm-dashboard">
        {/* Stats */}
        <div className="trm-dashboard__stats">
          <div className="trm-stat-card trm-stat-card--primary"><div className="trm-stat-card__icon">{Icons.calendar}</div><div className="trm-stat-card__content"><span className="trm-stat-card__value">{formatKpiNumber(totalSessionsValue, 0)}</span><span className="trm-stat-card__label">Tổng buổi HL</span></div></div>
          <div className="trm-stat-card trm-stat-card--success"><div className="trm-stat-card__icon">{Icons.check}</div><div className="trm-stat-card__content"><span className="trm-stat-card__value">{formatKpiNumber(completedValue, 0)}</span><span className="trm-stat-card__label">Hoàn thành</span></div></div>
          <div className="trm-stat-card trm-stat-card--warning"><div className="trm-stat-card__icon">{Icons.target}</div><div className="trm-stat-card__content"><span className="trm-stat-card__value">{formatKpiNumber(avgScoreValue, 1)}</span><span className="trm-stat-card__label">Điểm TB</span></div></div>
          <div className="trm-stat-card trm-stat-card--info"><div className="trm-stat-card__icon">{Icons.trendUp}</div><div className="trm-stat-card__content"><span className="trm-stat-card__value">{formatKpiNumber(triValue, 1)}</span><span className="trm-stat-card__label">TRI</span></div></div>
          <div className="trm-stat-card trm-stat-card--accent"><div className="trm-stat-card__icon">{Icons.award}</div><div className="trm-stat-card__content"><span className="trm-stat-card__value">{formatKpiNumber(passRateValue, 1)}%</span><span className="trm-stat-card__label">Tỷ lệ đạt</span></div></div>
        </div>

        {/* Programs table */}
        <div className="trm-panel" style={{ marginBottom: 24 }}>
          <div className="trm-panel__header"><h3>{Icons.program} Chương trình huấn luyện</h3></div>
          <div className="trm-panel__body" style={{ padding: 0 }}>
            <table className="trm-table"><thead><tr><th>Tên</th><th>Cấp độ</th><th>Lĩnh vực</th><th>Thời lượng</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {programs.map((p, i) => {
                  const ra = assignments.filter(a => a.program_id === p.program_id);
                  return (<tr key={p.program_id || i}><td style={{whiteSpace:'nowrap'}}><strong>{p.title}</strong></td><td style={{whiteSpace:'nowrap'}}>{LEVELS.find(l => l.value === p.level)?.label || 'Cơ bản'}</td><td style={{whiteSpace:'nowrap'}}>{p.focus_area || '--'}</td><td style={{whiteSpace:'nowrap'}}>{p.duration_days} ngày</td><td style={{whiteSpace:'nowrap'}}><span className="trm-badge" style={{ background: ra.length > 0 ? 'rgba(22,163,74,0.1)' : 'rgba(212,160,23,0.1)', color: ra.length > 0 ? '#16a34a' : '#D4A017' }}>{ra.length > 0 ? 'Đang thực hiện' : 'Chờ phân công'}</span></td></tr>);
                })}
                {programs.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--trm-text-muted)' }}>Chưa có chương trình</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Schedule + Charts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20 }}>
          <div className="trm-panel">
            <div className="trm-panel__header"><h3>{Icons.calendar} Lịch phân công huấn luyện</h3>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={fetchData}>{Icons.refresh}</button>
                <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => openSessionModal()}>{Icons.plus} Tạo buổi HL</button>
              </div>
            </div>
            <div className="trm-panel__body" style={{ padding: 0 }}>
              <div className="trm-hscroll-wrap">
                <table className="trm-table trm-table--nowrap"><thead><tr><th>Tiêu đề</th><th>Đơn vị</th><th>Loại HL</th><th>Giờ</th><th>Ngày</th><th>Trạng thái</th></tr></thead>
                  <tbody>
                    {pagedDashboardSessions.map((s, i) => { const st = SESSION_STATUS[s.status] || {}; return (
                      <tr key={s.session_id || i}><td style={{whiteSpace:'nowrap'}}><strong>{s.title || s.instructor || '--'}</strong></td><td style={{whiteSpace:'nowrap'}}>{s.unit || '--'}</td><td style={{whiteSpace:'nowrap'}}>{TRAINING_TYPES.find(t => t.value === s.training_type)?.label || '--'}</td><td style={{whiteSpace:'nowrap'}}>{s.start_time} - {s.end_time}</td><td style={{whiteSpace:'nowrap'}}>{formatDate(s.date)}</td><td style={{whiteSpace:'nowrap'}}><span className="trm-badge" style={{ background: st.color ? `${st.color}22` : '', color: st.color }}>{st.label || s.status}</span></td></tr>
                    ); })}
                    {sessions.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--trm-text-muted)' }}>Chưa có buổi huấn luyện</td></tr>}
                  </tbody>
                </table>
              </div>
              {sessions.length > DASHBOARD_SESSIONS_PER_PAGE && (
                <div className="trm-pagination" style={{ marginTop: 10, marginBottom: 12 }}>
                  <button className="trm-pagination__btn" disabled={dashboardSessionPage <= 1} onClick={() => setDashboardSessionPage((p) => p - 1)}>← Trước</button>
                  {Array.from({ length: dashboardSessionPages }, (_, idx) => idx + 1).map((page) => (
                    <button key={page} className={`trm-pagination__btn ${dashboardSessionPage === page ? 'active' : ''}`} onClick={() => setDashboardSessionPage(page)}>{page}</button>
                  ))}
                  <button className="trm-pagination__btn" disabled={dashboardSessionPage >= dashboardSessionPages} onClick={() => setDashboardSessionPage((p) => p + 1)}>Sau →</button>
                  <span className="trm-pagination__info">Trang {dashboardSessionPage}/{dashboardSessionPages}</span>
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="trm-panel"><div className="trm-panel__header"><h3>Điểm TB theo đơn vị</h3></div><div className="trm-panel__body">{barData.length > 0 ? <BarChart data={barData} maxVal={100} height={160} /> : <div className="trm-empty-state trm-empty-state--small"><p>Chưa có dữ liệu</p></div>}</div></div>
            <div className="trm-panel"><div className="trm-panel__header"><h3>Phân loại quân nhân</h3></div><div className="trm-panel__body">{pieData.some(d => d.value > 0) ? <PieChart data={pieData} /> : <div className="trm-empty-state trm-empty-state--small"><p>Chưa có dữ liệu</p></div>}</div></div>
          </div>
        </div>
      </div>
    );
  };

  /* ==========================================
     RENDER: PROGRAMS - Table with full CRUD
     ========================================== */
  const renderPrograms = () => (
    <div className="trm-programs">
      {/* Toolbar: search + filters aligned */}
      <div className="trm-toolbar trm-toolbar--uniform">
        <div className="trm-toolbar__left">
          <div className="trm-search-box trm-search-box--uniform">
            <span className="trm-search-box__icon">{Icons.search}</span>
            <input type="text" placeholder="Tìm kiếm chương trình..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <select className="trm-select trm-select--uniform" value={filterLevel} onChange={e => setFilterLevel(e.target.value)}>
            <option value="">Tất cả cấp độ</option>
            {LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
          <select className="trm-select trm-select--uniform" value={filterField} onChange={e => setFilterField(e.target.value)}>
            <option value="">Tất cả lĩnh vực</option>
            {TRAINING_TYPES.map(t => <option key={t.value} value={t.label}>{t.label}</option>)}
          </select>
        </div>
        <button className="trm-btn trm-btn--primary trm-btn--program-create" onClick={() => { setEditingProgram(null); setProgramForm({ ...emptyProgram }); setShowProgramModal(true); }}>{Icons.plus} Tạo chương trình</button>
      </div>

      <div className="trm-programs__month-bar">
        <div className="trm-programs__month-left">
          <span className="trm-programs__month-icon">{Icons.calendar}</span>
          <div className="trm-programs__month-title-wrap">
            <strong>Tháng đang xem: {formatPeriodLabel(programViewingMonth)}</strong>
            <small>Lọc theo chương trình tạo trong tháng hoặc có buổi huấn luyện/phân công trong tháng.</small>
          </div>
        </div>
        <div className="trm-programs__month-actions">
          <button
            type="button"
            className="trm-btn trm-btn--ghost trm-btn--sm trm-programs__month-nav"
            onClick={() => setProgramViewingMonth((prev) => shiftPeriodMonth(prev, -1))}
          >
            &lsaquo; Tháng trước
          </button>
          <ViMonthPicker
            value={programViewingMonth}
            onChange={(e) => setProgramViewingMonth(e?.target?.value || currentPeriod())}
            className="trm-programs__month-picker"
            placeholder="mm/yyyy"
          />
          <button
            type="button"
            className="trm-btn trm-btn--ghost trm-btn--sm trm-programs__month-nav"
            onClick={() => setProgramViewingMonth((prev) => shiftPeriodMonth(prev, 1))}
          >
            Tháng sau &rsaquo;
          </button>
          <button
            type="button"
            className="trm-btn trm-btn--primary trm-btn--sm trm-programs__month-current"
            onClick={() => setProgramViewingMonth(currentPeriod())}
          >
            Tháng hiện tại
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--trm-text-muted)' }}>
        Luồng vận hành: Chương trình huấn luyện → Tạo buổi huấn luyện gắn chương trình → Phân công quân nhân → Nhập điểm → Tổng hợp đánh giá.
      </div>

      <div className="trm-table-container">
        <table className="trm-table">
          <thead><tr><th style={{ width: 40 }}>#</th><th>Tên chương trình</th><th>Cấp độ</th><th>Lĩnh vực</th><th>Thời lượng</th><th>Đánh giá</th><th>Tiến độ triển khai</th><th style={{ width: 190 }}>Thao tác</th></tr></thead>
          <tbody>
            {filteredPrograms.map((p, i) => {
              const ra = assignments.filter(a => a.program_id === p.program_id);
              const programSessions = sessions.filter((s) => s.program_id === p.program_id);
              const completedAssignments = ra.filter((a) => a.status === 'Hoàn thành').length;
              const inProgressAssignments = ra.filter((a) => a.status === 'Đang thực hiện').length;
              const completionRate = ra.length > 0 ? Math.round((completedAssignments / ra.length) * 100) : 0;
              const completedSessions = programSessions.filter((s) => s.status === 'completed').length;
              return (
                <tr key={p.program_id || i}>
                  <td style={{ textAlign: 'center', color: 'var(--trm-text-muted)' }}>{i + 1}</td>
                  <td style={{ whiteSpace: 'nowrap' }}><strong>{p.title}</strong></td>
                  <td style={{ whiteSpace: 'nowrap' }}><span className={`trm-level-badge trm-level-badge--${p.level || 'basic'}`}>{LEVELS.find(l => l.value === p.level)?.label || 'Cơ bản'}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{p.focus_area || 'Đa lĩnh vực'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{p.duration_days || 7} ngày</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{p.assessment_method || '--'}<br /><small style={{ color: 'var(--trm-text-muted)' }}>{programSessions.length} buổi đã lên lịch</small></td>
                  <td style={{ minWidth: 220 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                      <span className="trm-badge" style={{ background: ra.length > 0 ? 'rgba(10,92,54,0.12)' : 'rgba(212,160,23,0.1)', color: ra.length > 0 ? '#0A5C36' : '#D4A017' }}>{ra.length > 0 ? 'Đang triển khai' : 'Chờ phân công'}</span>
                      <small style={{ color: 'var(--trm-text-muted)' }}>{completedAssignments}/{ra.length} quân nhân hoàn thành</small>
                    </div>
                    <div style={{ height: 6, borderRadius: 999, background: 'var(--trm-bg-elevated)', overflow: 'hidden' }}>
                      <div style={{ width: `${completionRate}%`, height: '100%', background: 'linear-gradient(90deg, #0A5C36, #127d4d)' }}></div>
                    </div>
                    <small style={{ color: 'var(--trm-text-muted)' }}>{inProgressAssignments} đang thực hiện • {completedSessions}/{programSessions.length} buổi đã hoàn thành</small>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="trm-btn trm-btn--sm trm-btn--ghost" title="Tạo buổi huấn từ chương trình" onClick={() => handleCreateSessionFromProgram(p)}>{Icons.calendar}</button>
                      <button className="trm-btn trm-btn--sm trm-btn--primary" title="Phân công nhanh" onClick={() => handleQuickAssignProgram(p.program_id)}>{Icons.assignment}</button>
                      <button className="trm-btn trm-btn--sm trm-btn--ghost" title="Xem chi tiết" onClick={() => setShowProgramDetail(p)}>{Icons.eye}</button>
                      <button className="trm-btn trm-btn--sm trm-btn--ghost" title="Sửa" onClick={() => handleEditProgram(p)}>{Icons.edit}</button>
                      <button className="trm-btn trm-btn--sm trm-btn--danger" title="Xóa" onClick={() => handleDeleteProgram(p.program_id)}>{Icons.trash}</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredPrograms.length === 0 && (
          <div className="trm-empty-state"><div className="trm-empty-state__icon">{Icons.program}</div><p>Không có chương trình trong {formatPeriodLabel(programViewingMonth)}</p><button className="trm-btn trm-btn--primary" onClick={() => { setEditingProgram(null); setProgramForm({ ...emptyProgram }); setShowProgramModal(true); }}>Tạo chương trình đầu tiên</button></div>
        )}
      </div>
    </div>
  );

  /* ==========================================
     RENDER: ASSIGNMENTS + SESSIONS
     ========================================== */
  const renderAssignments = () => {
    const assignmentMonthSessions = filteredSessions.filter((session) => {
      if (!assignmentViewingMonth) return true;
      return resolveRecordPeriod(session?.date) === assignmentViewingMonth;
    });

    const sortedAssignmentMonthSessions = [...assignmentMonthSessions].sort((a, b) => {
      const dateA = `${a?.date || ''} ${a?.start_time || '00:00'}`;
      const dateB = `${b?.date || ''} ${b?.start_time || '00:00'}`;
      return dateA.localeCompare(dateB, 'vi');
    });

    const parseHour = (rawTime) => {
      const raw = String(rawTime || '').trim();
      if (!raw) return null;
      const hour = Number(raw.split(':')[0]);
      return Number.isFinite(hour) ? hour : null;
    };

    const getSessionShiftLabel = (session) => {
      const hour = parseHour(session?.start_time);
      if (hour == null) return 'Cả ngày';
      if (hour < 12) return 'Buổi sáng';
      if (hour < 18) return 'Buổi chiều';
      return 'Buổi tối';
    };

    const getSessionInfoLines = (session) => {
      const programTitle = programs.find((program) => program.program_id === session?.program_id)?.title || 'Chưa cập nhật';
      const startTime = String(session?.start_time || '').trim() || '--:--';
      const endTime = String(session?.end_time || '').trim() || '--:--';
      return {
        shiftAndTime: `${getSessionShiftLabel(session)} • ${startTime} - ${endTime}`,
        title: String(session?.title || '').trim() || 'Buổi huấn luyện chưa đặt tên',
        programTitle,
        location: String(session?.location || '').trim() || 'Chưa cập nhật',
        instructor: resolveSessionInstructorDisplay(session)
      };
    };

    const totalPages = Math.max(1, Math.ceil(filteredAssignments.length / ASSIGNMENTS_PER_PAGE));
    const paginated = filteredAssignments.slice((assignmentPage - 1) * ASSIGNMENTS_PER_PAGE, assignmentPage * ASSIGNMENTS_PER_PAGE);

    const toDateKey = (dateValue) => {
      const date = new Date(dateValue);
      if (Number.isNaN(date.getTime())) return '';
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const getSessionDateKey = (session) => {
      const raw = String(session?.date || '').trim();
      if (!raw) return '';
      if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
      return toDateKey(raw);
    };

    const allSessionsByDate = filteredSessions.reduce((acc, session) => {
      const key = getSessionDateKey(session);
      if (!key) return acc;
      if (!acc[key]) acc[key] = [];
      acc[key].push(session);
      return acc;
    }, {});

    const sortSessionsByTime = (rows = []) => [...rows].sort((a, b) => {
      const dateA = `${a?.date || ''} ${a?.start_time || '00:00'}`;
      const dateB = `${b?.date || ''} ${b?.start_time || '00:00'}`;
      return dateA.localeCompare(dateB, 'vi');
    });

    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - ((today.getDay() + 6) % 7) + assignmentWeekOffset * 7);
    const weekDays = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + idx);
      return d;
    });

    const formatWeekRangeLabel = (startDate, endDate) => {
      const sameMonth = startDate.getMonth() === endDate.getMonth() && startDate.getFullYear() === endDate.getFullYear();
      if (sameMonth) {
        return `${String(startDate.getDate()).padStart(2, '0')} - ${String(endDate.getDate()).padStart(2, '0')}/${String(startDate.getMonth() + 1).padStart(2, '0')}/${startDate.getFullYear()}`;
      }
      return `${formatDate(startDate)} - ${formatDate(endDate)}`;
    };

    const [monthYear, monthIndex] = String(assignmentViewingMonth || currentPeriod()).split('-').map(Number);
    const monthAnchor = (Number.isFinite(monthYear) && Number.isFinite(monthIndex))
      ? new Date(monthYear, monthIndex - 1, 1)
      : new Date(today.getFullYear(), today.getMonth(), 1);
    const monthFirst = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1);
    const monthStartPad = (monthFirst.getDay() + 6) % 7;
    const monthGridStart = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1 - monthStartPad);
    const monthCells = Array.from({ length: 42 }, (_, idx) => {
      const date = new Date(monthGridStart);
      date.setDate(monthGridStart.getDate() + idx);
      return {
        date,
        inCurrentMonth: date.getMonth() === monthAnchor.getMonth(),
      };
    });

    const shortSessionTitle = (session) => {
      const title = String(session?.title || '').trim() || 'Buổi huấn luyện';
      return title.length > 26 ? `${title.slice(0, 25)}…` : title;
    };

    const dayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

    return (
      <div className="trm-assignments">
        {/* Toolbar */}
        <div className="trm-toolbar trm-toolbar--uniform">
          <div className="trm-toolbar__left">
            <div className="trm-search-box trm-search-box--uniform">
              <span className="trm-search-box__icon">{Icons.search}</span>
              <input type="text" placeholder="Tìm quân nhân, buổi huấn luyện..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            </div>
            <select className="trm-select trm-select--uniform" value={filterUnit} onChange={e => setFilterUnit(e.target.value)}>
              <option value="">Tất cả đơn vị</option>
              {unitsList.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div className="trm-toolbar__right">
            <button className="trm-btn trm-btn--primary" onClick={() => openAssignmentModal()}>{Icons.plus} Phân công mới</button>
          </div>
        </div>

        <div className="trm-assignments__month-bar">
          <div className="trm-assignments__month-left">
            <span className="trm-assignments__month-icon">{Icons.calendar}</span>
            <div className="trm-assignments__month-title-wrap">
              <strong>Phân công tháng: {formatPeriodLabel(assignmentViewingMonth)}</strong>
              <small>Lọc theo phân công có buổi huấn luyện trong tháng hoặc ngày phân công thuộc tháng đang chọn.</small>
            </div>
          </div>
          <div className="trm-assignments__month-actions">
            <button
              type="button"
              className="trm-btn trm-btn--ghost trm-btn--sm trm-assignments__month-nav"
              onClick={() => setAssignmentViewingMonth((prev) => shiftPeriodMonth(prev, -1))}
            >
              &lsaquo; Tháng trước
            </button>
            <ViMonthPicker
              value={assignmentViewingMonth}
              onChange={(e) => setAssignmentViewingMonth(e?.target?.value || currentPeriod())}
              className="trm-assignments__month-picker"
              placeholder="mm/yyyy"
            />
            <button
              type="button"
              className="trm-btn trm-btn--ghost trm-btn--sm trm-assignments__month-nav"
              onClick={() => setAssignmentViewingMonth((prev) => shiftPeriodMonth(prev, 1))}
            >
              Tháng sau &rsaquo;
            </button>
            <button
              type="button"
              className="trm-btn trm-btn--primary trm-btn--sm trm-assignments__month-current"
              onClick={() => setAssignmentViewingMonth(currentPeriod())}
            >
              Tháng hiện tại
            </button>
          </div>
        </div>

        {/* Sessions */}
        <div className="trm-section-title"><h3>Buổi huấn luyện</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="trm-btn-group">
              <button className={`trm-btn trm-btn--sm ${sessionDisplayMode === 'cards' ? 'trm-btn--primary' : 'trm-btn--ghost'}`} onClick={() => setSessionDisplayMode('cards')}>Ngày</button>
              <button className={`trm-btn trm-btn--sm ${sessionDisplayMode === 'week' ? 'trm-btn--primary' : 'trm-btn--ghost'}`} onClick={() => setSessionDisplayMode('week')}>Tuần</button>
              <button className={`trm-btn trm-btn--sm ${sessionDisplayMode === 'month' ? 'trm-btn--primary' : 'trm-btn--ghost'}`} onClick={() => setSessionDisplayMode('month')}>Tháng</button>
            </div>
            <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => openSessionModal()}>{Icons.plus} Tạo buổi HL</button>
          </div>
        </div>
        {sessionDisplayMode === 'cards' && (
          <div className="trm-sessions-grid">
            {assignmentMonthSessions.map((s, i) => (
            <div key={s.session_id || i} className="trm-session-card">
              <div className="trm-session-card__header">
                <div className="trm-session-card__type" style={{ backgroundColor: TRAINING_TYPES.find(t => t.value === s.training_type)?.color || '#6366f1' }}>{Icons.training}</div>
                <div className="trm-session-card__info"><h4>{s.title}</h4><span>{formatDate(s.date)} &bull; {s.unit || 'Tất cả'} {resolveSessionInstructorDisplay(s) !== 'Chưa cập nhật' ? `• GV: ${resolveSessionInstructorDisplay(s)}` : ''} {s.weather ? `• ${WEATHER_OPTIONS.find((w) => w.value === s.weather)?.label || s.weather}` : ''}</span></div>
                <span className={`trm-badge trm-badge--${s.status}`}>{SESSION_STATUS[s.status]?.label || s.status}</span>
              </div>
              <div className="trm-session-card__results-summary">
                <span>{Icons.clock} {s.duration || 0} phút</span>
                <span>{Icons.training} SL: {s.total_equipment_quantity || 0}</span>
                <span>{Icons.target} SD: {s.total_usage_duration || 0} phút</span>
              </div>
              <div className="trm-session-card__results-summary" style={{ display: 'block' }}>
                <span style={{ display: 'block', marginBottom: 6 }}>
                  {Icons.training} Thiết bị sử dụng:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(Array.isArray(s.equipment_usages) ? s.equipment_usages : []).slice(0, 5).map((row, rowIdx) => (
                    <span key={`${s.session_id}-eq-${rowIdx}`} className="trm-badge" style={{ background: 'rgba(111,175,143,0.14)', color: '#0A5C36' }}>
                      {row?.equipment?.name || 'Thiết bị'} ({resolveEquipmentCode(row.equipment_id, row.equipment_id)}) x{row.quantity || 0}
                    </span>
                  ))}
                  {(!Array.isArray(s.equipment_usages) || s.equipment_usages.length === 0) && (
                    <span style={{ color: 'var(--trm-text-muted)', fontSize: '0.8rem' }}>Chưa khai báo trang bị sử dụng</span>
                  )}
                </div>
              </div>
              <div className="trm-session-card__actions">
                <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => handleOpenScoring(s)}>{Icons.edit} Nhập điểm</button>
                <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={() => handleViewSessionDetail(s)}>{Icons.eye} Chi tiết</button>
                {s.status !== 'completed' && (
                  <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => handleCompleteSession(s)}>{Icons.check} Hoàn thành</button>
                )}
                <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={() => {
                  const parsedSessionNote = parseSessionNoteWithSetup(s.note || '');
                  setEditingSession(s);
                  setSessionForm({
                    title: s.title,
                    date: s.date,
                    start_time: s.start_time || '08:00',
                    end_time: s.end_time || '11:00',
                    duration: s.duration || 180,
                    training_type: s.training_type || 'tactical',
                    weather: s.weather || 'sunny',
                    temperature: s.temperature ?? 30,
                    location: s.location || '',
                    instructor_id: canonicalSoldiers.some((item) => item.soldier_id === String(s.instructor_id || s.instructor || '').trim())
                      ? String(s.instructor_id || s.instructor || '').trim()
                      : '',
                    unit: s.unit || '',
                    program_id: s.program_id || '',
                    status: s.status || 'scheduled',
                    note: parsedSessionNote.noteText,
                    description: s.description || '',
                    type_setup: parsedSessionNote.setup,
                    equipment_usages: Array.isArray(s.equipment_usages)
                      ? s.equipment_usages.map((row) => ({
                          equipment_id: row.equipment_id,
                          quantity: row.quantity || 1,
                          usage_duration: row.usage_duration || 0
                        }))
                      : []
                  });
                  setShowSessionModal(true);
                }}>{Icons.edit}</button>
                <button className="trm-btn trm-btn--sm trm-btn--danger" onClick={() => handleDeleteSession(s.session_id)}>{Icons.trash}</button>
              </div>
              {s.results && s.results.length > 0 && (
                <div className="trm-session-card__results-summary">
                  <span>{Icons.users} {s.results.filter(r => r.present).length}/{s.results.length} tham gia</span>
                  <span>{Icons.target} TB: {(s.results.filter(r => r.present).reduce((sum, r) => sum + (r.total_score || 0), 0) / Math.max(s.results.filter(r => r.present).length, 1)).toFixed(1)}</span>
                </div>
              )}
            </div>
            ))}
            {assignmentMonthSessions.length === 0 && <div className="trm-empty-state trm-empty-state--wide"><div className="trm-empty-state__icon">{Icons.calendar}</div><p>Không có buổi huấn luyện trong {formatPeriodLabel(assignmentViewingMonth)}</p></div>}
          </div>
        )}
        {sessionDisplayMode === 'week' && (
          <div className="trm-table-container trm-admin-week" style={{ marginBottom: 14, padding: 12 }}>
            <div className="trm-admin-week__nav">
              <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={() => setAssignmentWeekOffset((prev) => prev - 1)}>&larr; Tuần trước</button>
              <div className="trm-admin-week__label">Tuần {formatWeekRangeLabel(weekDays[0], weekDays[6])}</div>
              <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => setAssignmentWeekOffset(0)}>Tuần hiện tại</button>
              <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={() => setAssignmentWeekOffset((prev) => prev + 1)}>Tuần sau &rarr;</button>
            </div>
            <div className="trm-admin-week__grid">
              {weekDays.map((d, idx) => {
                const key = toDateKey(d);
                const daySessions = sortSessionsByTime(allSessionsByDate[key] || []);
                return (
                  <div key={key} className="trm-assignment-week-cell trm-admin-week__cell">
                    <div className="trm-admin-week__cell-head">
                      <span>{dayLabels[idx]}</span>
                      <strong>{formatDate(d)}</strong>
                    </div>
                    <div className="trm-assignment-week-cell__body">
                      {daySessions.length === 0 && <small style={{ color: 'var(--trm-text-muted)' }}>Không có buổi</small>}
                      {daySessions.map((s) => {
                        const info = getSessionInfoLines(s);
                        return (
                        <div key={s.session_id} className="trm-assignment-session-mini trm-assignment-session-mini--week">
                          <div className="trm-assignment-session-mini__time">{info.shiftAndTime}</div>
                          <strong className="trm-assignment-session-mini__title">{info.title}</strong>
                          <small className="trm-assignment-session-mini__meta">Chương trình: {info.programTitle}</small>
                          <small className="trm-assignment-session-mini__meta">Địa điểm: {info.location}</small>
                          <small className="trm-assignment-session-mini__meta">Phụ trách: {info.instructor}</small>
                        </div>
                      );})}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {sessionDisplayMode === 'month' && (
          <div className="trm-table-container trm-admin-month" style={{ marginBottom: 14, padding: 12 }}>
            <div className="trm-admin-month__title">Lịch tháng {formatPeriodLabel(assignmentViewingMonth)}</div>
            {sortedAssignmentMonthSessions.length === 0 ? (
              <div className="trm-empty-state trm-empty-state--small"><p>Không có buổi huấn luyện trong tháng này</p></div>
            ) : (
              <div className="trm-admin-month__grid">
                {dayLabels.map((label) => (
                  <div key={label} className="trm-admin-month__head">{label}</div>
                ))}
                {monthCells.map((cell) => {
                  const dayKey = toDateKey(cell.date);
                  const daySessions = sortSessionsByTime(allSessionsByDate[dayKey] || []);
                  return (
                    <div
                      key={`${dayKey}-${cell.inCurrentMonth ? 'in' : 'out'}`}
                      className={`trm-admin-month__cell${cell.inCurrentMonth ? '' : ' trm-admin-month__cell--outside'}${daySessions.length > 0 ? ' trm-admin-month__cell--has' : ''}`}
                    >
                      <div className="trm-admin-month__day-row">
                        <span className="trm-admin-month__day">{cell.date.getDate()}</span>
                        {daySessions.length > 0 && <span className="trm-admin-month__count">{daySessions.length} buổi</span>}
                      </div>

                      {daySessions.length > 0 && (
                        <>
                          <div className="trm-admin-month__compact">
                            {daySessions.slice(0, 2).map((session, idx) => (
                              <button
                                key={session.session_id || idx}
                                type="button"
                                className="trm-admin-month__chip"
                                onClick={() => handleViewSessionDetail(session)}
                              >
                                {shortSessionTitle(session)}
                              </button>
                            ))}
                            {daySessions.length > 2 && <span className="trm-admin-month__more">+{daySessions.length - 2}</span>}
                          </div>

                          <div className="trm-admin-month__hover">
                            <div className="trm-admin-month__hover-head">
                              <strong>{formatDate(cell.date)}</strong>
                              <span>{daySessions.length} buổi</span>
                            </div>
                            <div className="trm-admin-month__hover-list">
                              {daySessions.map((session, idx) => {
                                const info = getSessionInfoLines(session);
                                const statusLabel = SESSION_STATUS[session.status]?.label || session.status || 'Đã lên lịch';
                                return (
                                  <button
                                    key={session.session_id || idx}
                                    type="button"
                                    className="trm-admin-month__hover-item"
                                    onClick={() => handleViewSessionDetail(session)}
                                  >
                                    <div className="trm-admin-month__hover-top">
                                      <span className="trm-admin-month__hover-time">{info.shiftAndTime}</span>
                                      <span className={`trm-badge trm-badge--${session.status || 'scheduled'}`}>{statusLabel}</span>
                                    </div>
                                    <strong className="trm-admin-month__hover-title">{info.title}</strong>
                                    <small className="trm-admin-month__hover-meta">Chương trình: {info.programTitle}</small>
                                    <small className="trm-admin-month__hover-meta">Địa điểm: {info.location}</small>
                                    <small className="trm-admin-month__hover-meta">Phụ trách: {info.instructor}</small>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Assignments Table */}
        <div className="trm-section-title" style={{ marginTop: 32 }}><h3>Phân công chương trình</h3><span style={{ fontSize: '0.8rem', color: 'var(--trm-text-muted)' }}>({filteredAssignments.length}/{assignments.length} phân công)</span></div>
        <div style={{ marginBottom: 10, fontSize: '0.8rem', color: 'var(--trm-text-muted)' }}>
          Bảng này dùng để gắn quân nhân với chương trình, liên kết buổi huấn luyện theo ngày cụ thể và theo dõi trạng thái thực hiện.
        </div>
        <div className="trm-table-container">
          <table className="trm-table">
            <thead><tr><th style={{ width: 40 }}>#</th><th>Quân nhân</th><th>Chương trình</th><th>Buổi HL liên kết</th><th>Ngày phân công</th><th>Trạng thái</th><th style={{ minWidth: 390 }}>Điểm chi tiết (Kỹ thuật/Thể lực/Kỷ luật/Chuyên cần)</th><th style={{ width: 180 }}>Thao tác</th></tr></thead>
            <tbody>
              {paginated.map((a, i) => {
                const soldier = soldiers.find(s => s.soldier_id === a.soldier_id);
                const soldierName = soldier?.full_name || a.soldier_name || `Quân nhân ${String(a.soldier_id || '').slice(0, 8)}`;
                const soldierUnit = soldier?.unit || a.unit || '--';
                const program = programs.find(p => p.program_id === a.program_id);
                const linkedSession = sessions.find((sess) => sess.session_id === a.schedule_id);
                const suggestedSession = !linkedSession ? findBestSessionForAssignment(a.program_id, soldier?.unit) : null;
                const statusClass = ASSIGNMENT_STATUS_CLASS_MAP[a.status] || 'default';
                const gi = (assignmentPage - 1) * ASSIGNMENTS_PER_PAGE + i + 1;
                const metricDraft = assignmentMetricDrafts[a.assignment_id] || getAssignmentMetricsForEdit(a);
                const metricPreview = calcScoreFn(metricDraft.ky_thuat, metricDraft.the_luc, metricDraft.ky_luat, metricDraft.chuyen_can);
                return (
                  <tr key={a.assignment_id || i}>
                    <td style={{ textAlign: 'center', color: 'var(--trm-text-muted)' }}>{gi}</td>
                    <td style={{whiteSpace:'nowrap'}}><div className="trm-table__soldier"><div className="trm-table__avatar">{(soldierName || 'Q')[0]}</div><div><strong>{soldierName}</strong><br/><small>{soldierUnit}</small></div></div></td>
                    <td style={{whiteSpace:'nowrap'}}>{program?.title || '--'}</td>
                    <td style={{ minWidth: 200 }}>
                      {linkedSession ? (
                        <div>
                          <strong style={{ display: 'block' }}>{linkedSession.title}</strong>
                          <small style={{ color: 'var(--trm-text-muted)' }}>{formatDate(linkedSession.date)} • {linkedSession.start_time || '--'}-{linkedSession.end_time || '--'}</small>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <small style={{ color: 'var(--trm-text-muted)' }}>Chưa gắn buổi huấn luyện</small>
                          {suggestedSession && (
                            <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={() => handleLinkAssignmentToSession(a, suggestedSession.session_id)}>
                              Gắn nhanh: {suggestedSession.title}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td style={{whiteSpace:'nowrap'}}>{formatDate(a.assigned_at)}</td>
                    <td><select className={`trm-select trm-select--xs trm-status-select trm-status-select--${statusClass}`} value={a.status || 'Đang chuẩn bị'} onChange={e => handleUpdateAssignmentStatus(a, e.target.value)}>{ASSIGNMENT_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.value}</option>)}</select></td>
                    <td>
                      <div className="trm-assignment-score-editor" role="group" aria-label="Điểm kỹ thuật thể lực kỷ luật chuyên cần">
                        <div className="trm-assignment-score-editor__metrics">
                          <label className="trm-assignment-score-editor__metric-item">
                            <span className="trm-assignment-score-editor__metric-label">Kỹ thuật</span>
                            <input type="number" className="trm-score-input" min="0" max="100" step="0.1" value={metricDraft.ky_thuat} onChange={(e) => updateAssignmentMetricDraft(a.assignment_id, 'ky_thuat', e.target.value)} />
                          </label>
                          <label className="trm-assignment-score-editor__metric-item">
                            <span className="trm-assignment-score-editor__metric-label">Thể lực</span>
                            <input type="number" className="trm-score-input" min="0" max="100" step="0.1" value={metricDraft.the_luc} onChange={(e) => updateAssignmentMetricDraft(a.assignment_id, 'the_luc', e.target.value)} />
                          </label>
                          <label className="trm-assignment-score-editor__metric-item">
                            <span className="trm-assignment-score-editor__metric-label">Kỷ luật</span>
                            <input type="number" className="trm-score-input" min="0" max="100" step="0.1" value={metricDraft.ky_luat} onChange={(e) => updateAssignmentMetricDraft(a.assignment_id, 'ky_luat', e.target.value)} />
                          </label>
                          <label className="trm-assignment-score-editor__metric-item">
                            <span className="trm-assignment-score-editor__metric-label">Chuyên cần</span>
                            <input type="number" className="trm-score-input" min="0" max="100" step="0.1" value={metricDraft.chuyen_can} onChange={(e) => updateAssignmentMetricDraft(a.assignment_id, 'chuyen_can', e.target.value)} />
                          </label>
                        </div>
                        <div className="trm-assignment-score-editor__footer">
                          <span className="trm-assignment-score-editor__total">Tổng: <strong>{Number.isFinite(metricPreview) ? metricPreview.toFixed(1) : '--'}</strong></span>
                          <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => handleSaveAssignmentDetailedScores(a)} type="button">Lưu điểm</button>
                        </div>
                      </div>
                    </td>
                    <td><div style={{ display: 'flex', gap: 4 }}>
                      <button className="trm-btn trm-btn--sm trm-btn--ghost" title="Xem" onClick={() => handleViewSoldierDetail(soldier || a.soldier_id)}>{Icons.eye}</button>
                      <button className="trm-btn trm-btn--sm trm-btn--danger" onClick={() => handleDeleteAssignment(a.assignment_id)} title="Xóa">{Icons.trash}</button>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredAssignments.length === 0 && <div className="trm-empty-state"><p>Không có phân công phù hợp bộ lọc hiện tại</p></div>}
        </div>
        {totalPages > 1 && (
          <div className="trm-pagination">
            <button className="trm-pagination__btn" disabled={assignmentPage <= 1} onClick={() => setAssignmentPage(p => p - 1)}>← Trước</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (<button key={page} className={`trm-pagination__btn ${assignmentPage === page ? 'active' : ''}`} onClick={() => setAssignmentPage(page)}>{page}</button>))}
            <button className="trm-pagination__btn" disabled={assignmentPage >= totalPages} onClick={() => setAssignmentPage(p => p + 1)}>Sau →</button>
            <span className="trm-pagination__info">Trang {assignmentPage}/{totalPages}</span>
          </div>
        )}
      </div>
    );
  };

  /* ==========================================
     RENDER: RESULTS
     ========================================== */
  const renderResults = () => {
    const classBreakdown = {};
    filteredEvaluations.forEach(e => { classBreakdown[e.classification] = (classBreakdown[e.classification] || 0) + 1; });
    const avg = filteredEvaluations.length > 0 ? (filteredEvaluations.reduce((s, e) => s + e.avg_total, 0) / filteredEvaluations.length).toFixed(1) : 0;
    const pieData = [
      { label: 'Xuất sắc', value: classBreakdown.xuat_sac || 0, color: '#22c55e' },
      { label: 'Tốt', value: classBreakdown.tot || 0, color: '#6FAF8F' },
      { label: 'Đạt', value: classBreakdown.dat || 0, color: '#D4A017' },
      { label: 'Cần cải thiện', value: classBreakdown.can_cai_thien || 0, color: '#C62828' }
    ];
    const unitAnalysis = Array.isArray(aiAnalysis?.unit_analysis) ? aiAnalysis.unit_analysis : [];
    const barDataFromAi = unitAnalysis
      .map((u) => {
        const unit = String(u?.unit || '').trim();
        const avgScore = Number(u?.avg_score);
        if (!unit || !Number.isFinite(avgScore)) return null;
        return {
          label: unit.length > 8 ? `${unit.slice(0, 8)}...` : unit,
          value: avgScore,
          color: avgScore >= 85 ? '#22c55e' : avgScore >= 70 ? '#6FAF8F' : avgScore >= 60 ? '#D4A017' : '#C62828'
        };
      })
      .filter(Boolean)
      .slice(0, 6);

    const unitScoreMap = filteredEvaluations.reduce((acc, ev) => {
      const soldier = soldiers.find((x) => x.soldier_id === ev.soldier_id);
      const unit = String(soldier?.unit || ev?.unit || 'Chưa rõ đơn vị').trim() || 'Chưa rõ đơn vị';
      const score = Number(ev?.avg_total);
      if (!Number.isFinite(score)) return acc;
      if (!acc[unit]) acc[unit] = { sum: 0, count: 0 };
      acc[unit].sum += score;
      acc[unit].count += 1;
      return acc;
    }, {});

    const barDataFromEvaluations = Object.entries(unitScoreMap)
      .map(([unit, stats]) => {
        const avgScore = stats.count > 0 ? stats.sum / stats.count : 0;
        return {
          label: unit.length > 8 ? `${unit.slice(0, 8)}...` : unit,
          value: Number(avgScore.toFixed(1)),
          color: avgScore >= 85 ? '#22c55e' : avgScore >= 70 ? '#6FAF8F' : avgScore >= 60 ? '#D4A017' : '#C62828'
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const barData = barDataFromAi.length > 0 ? barDataFromAi : barDataFromEvaluations;

    return (
      <div className="trm-results">
        {/* AI Aggregate Banner */}
        <div className="trm-panel" style={{ marginBottom: 20 }}>
          <div className="trm-panel__header" style={{ background: 'linear-gradient(135deg, #0A5C36, #0d6b3f)', color: '#fff', borderRadius: '14px 14px 0 0' }}>
            <h3 style={{ color: '#fff' }}>{Icons.ai} Phân tích AI & Tổng hợp</h3>
            <button className="trm-btn trm-btn--sm" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }} onClick={handleAggregateEvaluations} disabled={saving}>{saving ? 'Đang xử lý...' : 'Tổng hợp đánh giá'}</button>
          </div>
          <div className="trm-panel__body" style={{ fontSize: '0.85rem', color: 'var(--trm-text-secondary)', padding: '12px 18px' }}>
            Tổng hợp và phân tích kết quả huấn luyện toàn đơn vị theo kỳ — xếp loại, đánh giá chỉ số TRI và xu hướng tiến bộ của từng quân nhân.
          </div>
        </div>

        <div className="trm-panel" style={{ marginBottom: 20 }}>
          <div className="trm-panel__header"><h3>{Icons.report} Nguồn dữ liệu & Công thức tổng hợp</h3></div>
          <div className="trm-panel__body" style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
            <p><strong>Nguồn điểm từng buổi:</strong> lấy từ bảng điểm ở tab Phân công, được lưu vào Kết quả huấn luyện theo từng quân nhân và từng buổi (session).</p>
            <p><strong>Tổng hợp tháng ({filterPeriod}):</strong> hệ thống gom tất cả kết quả theo kỳ để tạo điểm trung bình kỹ thuật, thể lực, kỷ luật, chuyên cần và TRI.</p>
            <p><strong>Công thức buổi:</strong> Tổng = 0.4 × Kỹ thuật + 0.3 × Thể lực + 0.2 × Kỷ luật + 0.1 × Chuyên cần.</p>
          </div>
        </div>

        {/* Toolbar - uniform height, single row */}
        <div className="trm-toolbar trm-toolbar--uniform">
          <div className="trm-toolbar__left">
            <select className="trm-select trm-select--uniform" value={filterUnit} onChange={e => setFilterUnit(e.target.value)}><option value="">Tất cả đơn vị</option>{unitsList.map(u => <option key={u} value={u}>{u}</option>)}</select>
            <select className="trm-select trm-select--uniform" value={filterClassification} onChange={e => setFilterClassification(e.target.value)}><option value="">Tất cả xếp loại</option><option value="xuat_sac">Xuất sắc</option><option value="tot">Tốt</option><option value="dat">Đạt</option><option value="can_cai_thien">Cần cải thiện</option></select>
            <ViMonthPicker className="trm-input trm-input--uniform" value={filterPeriod} onChange={e => setFilterPeriod(e.target.value)} />
            <div className="trm-search-box trm-search-box--uniform"><span className="trm-search-box__icon">{Icons.search}</span><input type="text" placeholder="Tìm theo tên..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} /></div>
          </div>
          <div className="trm-toolbar__right">
            <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={handleAggregateEvaluations} disabled={saving}>{Icons.refresh} Tổng hợp</button>
            <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={handleExportExcel}>{Icons.download} Xuất Excel</button>
          </div>
        </div>

        {/* Table + Charts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>
          <div className="trm-table-container">
            <table className="trm-table">
              <thead><tr><th style={{width:40}}>#</th><th>Quân nhân</th><th>Kỹ thuật</th><th>Thể lực</th><th>Kỷ luật</th><th>Chuyên cần</th><th>TRI</th><th>Tổng</th><th>Kỳ</th><th>Số buổi</th><th>Xếp loại</th><th style={{ width: 170 }}>Thao tác</th></tr></thead>
              <tbody>
                {filteredEvaluations.map((ev, i) => {
                  const s = soldiers.find(x => x.soldier_id === ev.soldier_id);
                  const soldierName = s?.full_name || ev.soldier_name || 'Quân nhân không còn trong hồ sơ';
                  const soldierUnit = s?.unit || ev.unit || '--';
                  const cls = CLASSIFICATION_MAP[ev.classification] || {};
                  return (
                    <tr key={ev.eval_id || i}>
                      <td style={{ textAlign: 'center', color: 'var(--trm-text-muted)' }}>{i + 1}</td>
                      <td style={{whiteSpace:'nowrap'}}><div className="trm-table__soldier"><div className="trm-table__avatar">{(soldierName || 'Q')[0]}</div><div><strong>{soldierName}</strong><br/><small style={{ color: 'var(--trm-text-muted)' }}>{soldierUnit}</small></div></div></td>
                      <td>{ev.avg_ky_thuat}</td>
                      <td>{ev.avg_the_luc}</td>
                      <td>{ev.avg_ky_luat}</td>
                      <td>{ev.avg_chuyen_can}</td>
                      <td><span style={{ color: '#4CAF50', fontWeight: 700 }}>{ev.tri_score}</span></td>
                      <td><span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{ev.avg_total}</span></td>
                      <td style={{ whiteSpace: 'nowrap' }}>{ev.period || filterPeriod}</td>
                      <td>{ev.sessions_count ?? '--'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}><span className="trm-class-badge" style={{ backgroundColor: cls.bg, color: cls.color }}>{cls.label}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => handleViewSoldierDetail(s || ev.soldier_id)} disabled={!s} title={!s ? 'Quân nhân không còn trong hồ sơ' : 'Xem chi tiết'}>Chi tiết</button>
                          <button className="trm-btn trm-btn--sm trm-btn--danger" onClick={() => handleDeleteEvaluation(ev)}>{Icons.trash} Xóa</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredEvaluations.length === 0 && <div className="trm-empty-state"><div className="trm-empty-state__icon">{Icons.results}</div><p>Chưa có dữ liệu đánh giá cho kỳ {filterPeriod}.</p><p style={{fontSize:'0.85rem',color:'var(--trm-text-muted)'}}>Nhập điểm tại tab Phân công, sau đó quay lại bấm "Tổng hợp đánh giá".</p></div>}
          </div>
          {/* Charts sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="trm-panel"><div className="trm-panel__header"><h3>Phân loại</h3></div><div className="trm-panel__body" style={{display:'flex',flexDirection:'column',gap:16}}>
              <div style={{display:'flex',flexDirection:'column',gap:6,fontSize:'0.78rem'}}>{pieData.map((d,i)=>(<div key={i} style={{display:'flex',alignItems:'center',gap:8}}><span style={{width:10,height:10,borderRadius:3,backgroundColor:d.color,flexShrink:0}}></span><span style={{color:'var(--trm-text-secondary)'}}>{d.label}: <strong>{d.value}</strong></span></div>))}</div>
              <div style={{textAlign:'center',padding:'12px 0'}}><div style={{fontSize:'0.7rem',color:'var(--trm-text-muted)',textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Điểm TB</div><div style={{fontSize:'2.8rem',fontWeight:800,color:'var(--trm-text-primary)',lineHeight:1}}>{avg}</div></div>
            </div></div>
            <div className="trm-panel"><div className="trm-panel__header"><h3>Theo đơn vị</h3></div><div className="trm-panel__body">{barData.length > 0 ? <BarChart data={barData} maxVal={100} height={180} /> : <div className="trm-empty-state trm-empty-state--small"><p>Chưa có dữ liệu</p></div>}</div></div>
          </div>
        </div>

      </div>
    );
  };

  /* ==========================================
     RENDER: AI ANALYSIS
     ========================================== */
  const renderAI = () => {
    const toViResult = (value) => {
      const v = String(value || '').toLowerCase();
      if (v === 'pass' || v === 'đạt') return 'Đạt';
      if (v === 'fail' || v === 'không đạt' || v === 'chưa đạt') return 'Chưa đạt';
      return value || '--';
    };
    const toViRisk = (value) => {
      const v = String(value || '').toLowerCase();
      if (v === 'high' || v === 'cao') return 'Cao';
      if (v === 'medium' || v === 'trung bình' || v === 'trung binh') return 'Trung bình';
      if (v === 'low' || v === 'thấp' || v === 'thap') return 'Thấp';
      return value || '--';
    };
    const toViIntensity = (value) => {
      const v = String(value || '').toLowerCase();
      if (v === 'high') return 'Cao';
      if (v === 'medium') return 'Trung bình';
      if (v === 'low') return 'Thấp';
      return value || '--';
    };
    const toViCluster = (value) => {
      const v = String(value || '').toLowerCase();
      if (v === 'at-risk' || v === 'at risk' || v === 'risk' || v === 'risky') return 'Nguy cơ cao';
      if (v === 'elite') return 'Xuất sắc';
      if (v === 'average') return 'Trung bình';
      if (v === 'developing') return 'Đang cải thiện';
      return value || 'Khác';
    };
    const toViWeaknessText = (list = []) => {
      const map = {
        running: 'Chạy bền',
        'push-up strength': 'Sức mạnh chống đẩy',
        'shooting accuracy': 'Độ chính xác bắn',
        attendance: 'Chuyên cần',
        completion: 'Tốc độ hoàn thành',
        discipline: 'Kỷ luật',
        fitness: 'Thể lực'
      };
      if (!Array.isArray(list) || !list.length) return '--';
      return list.map((item) => {
        const key = String(item || '').toLowerCase();
        return map[key] || item;
      }).join(', ');
    };
    const toTrendLabel = (value) => {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return 'Ổn định';
      if (numeric > 1) return 'Tăng';
      if (numeric < -1) return 'Giảm';
      return 'Ổn định';
    };
    const buildReadableExplain = (row) => {
      const weaknessText = toViWeaknessText(row.weakness);
      const trendText = toTrendLabel(row.trend_score);
      const riskText = row.risk_level || 'Chưa xác định';
      const base = row.predicted_result === 'Chưa đạt'
        ? `AI dự đoán chưa đạt, mức rủi ro ${riskText.toLowerCase()}`
        : `AI dự đoán đạt, mức rủi ro ${riskText.toLowerCase()}`;
      const reasons = weaknessText && weaknessText !== '--' ? ` do ${weaknessText.toLowerCase()}` : '';
      return `${base}${reasons}. Xu hướng hiện tại: ${trendText.toLowerCase()}.`;
    };
    const analysis = aiAnalysis || {};
    const analysisVi = analysis.du_lieu_tieng_viet || {};
    const unitAnalysis = analysis.unit_analysis || [];
    const alerts = Array.isArray(analysis.alerts) ? analysis.alerts : [];
    const recs = Array.isArray(analysis.recommendations) ? analysis.recommendations : [];
    const aiWorkflowHistory = Array.isArray(analysis.workflow_history) ? analysis.workflow_history : [];
    const aiWorkflowSummary = analysis.workflow_summary || {};
    const rawPredictions = analysisVi.du_doan_huan_luyen || analysis.predictions || [];
    const soldierById = new Map(canonicalSoldiers.map((item) => [item.soldier_id, item]));
    const soldierByName = new Map(
      canonicalSoldiers
        .filter((item) => String(item.full_name || '').trim())
        .map((item) => [String(item.full_name).trim().toLowerCase(), item])
    );
    const predictions = rawPredictions.map((row) => ({
      soldier_id: (() => {
        const direct = String(row.soldier_id || row.ma_quan_nhan || '').trim();
        if (direct && soldierById.has(direct)) return direct;
        const byName = soldierByName.get(String(row.soldier_name || row.ho_ten || '').trim().toLowerCase());
        return byName?.soldier_id || (direct || null);
      })(),
      soldier_code: (() => {
        const direct = String(row.soldier_id || row.ma_quan_nhan || '').trim();
        const byId = soldierById.get(direct);
        const byName = soldierByName.get(String(row.soldier_name || row.ho_ten || '').trim().toLowerCase());
        return byId?.display_code || byName?.display_code || resolveSoldierCode(direct, '--');
      })(),
      soldier_name: (() => {
        const id = String(row.soldier_id || row.ma_quan_nhan || '').trim();
        const byId = soldierById.get(id);
        const byName = soldierByName.get(String(row.soldier_name || row.ho_ten || '').trim().toLowerCase());
        return row.soldier_name || row.ho_ten || byId?.full_name || byName?.full_name || null;
      })(),
      unit: (() => {
        const id = String(row.soldier_id || row.ma_quan_nhan || '').trim();
        const byId = soldierById.get(id);
        const byName = soldierByName.get(String(row.soldier_name || row.ho_ten || '').trim().toLowerCase());
        return row.unit || row.don_vi || byId?.unit || byName?.unit || null;
      })(),
      predicted_result: toViResult(row.predicted_result || row.ket_qua_du_doan || null),
      risk_level: toViRisk(row.risk_level || row.muc_rui_ro || null),
      weakness: row.weakness || row.diem_yeu || [],
      recommendation: row.recommendation || row.khuyen_nghi || [],
      intensity_level: toViIntensity(row.intensity_level || row.muc_cuong_do || null),
      cluster: toViCluster(row.cluster || row.cum_hieu_suat || null),
      score: row.score ?? row.diem_tong_hop ?? null,
      score_explain: row.score_explain || row.giai_thich_diem || 'Chưa có giải thích chi tiết',
      pass_probability: row.pass_probability ?? row.xac_suat_dat ?? null,
      high_risk_probability: row.high_risk_probability ?? row.xac_suat_rui_ro_cao ?? null,
      feature_impacts: row.feature_impacts || row.dac_trung_anh_huong || [],
      prediction_source: row.prediction_source || row.nguon_du_doan || ((row.pass_probability ?? row.xac_suat_dat) != null ? 'XGBoost' : 'Fallback Rules'),
      confidence_score: row.confidence_score ?? row.do_tin_cay ?? row.pass_probability ?? row.xac_suat_dat ?? null,
      trend_score: row.trend_score ?? row.xu_huong_diem ?? row.score_trend_1m ?? 0,
      absent_sessions: row.absent_sessions ?? row.so_buoi_vang ?? 0,
      bmi: row.bmi ?? row.chi_so_bmi ?? null
    }));
    const predictionsWithExplain = predictions.map((row) => ({
      ...row,
      quick_explain: buildReadableExplain(row)
    }));
    const clusterSummary = analysis.cluster_summary || predictions.reduce((acc, row) => {
      const key = toViCluster(row.cluster || 'Khác');
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    const healthMonitoring = {
      ...(analysis.health_monitoring || {}),
      ...(analysisVi.suc_khoe_bmi ? {
        total_soldiers: analysisVi.suc_khoe_bmi.tong_quan_nhan,
        alerts: analysisVi.suc_khoe_bmi.canh_bao,
        records: analysisVi.suc_khoe_bmi.chi_tiet
      } : {})
    };
    const equipmentAI = {
      ...(analysis.equipment_ai || {}),
      ...(analysisVi.trang_bi_ai ? {
        summary: analysisVi.trang_bi_ai.tong_hop,
        predictions: analysisVi.trang_bi_ai.chi_tiet
      } : {})
    };
    const cb = analysis.classification_breakdown || {};
    const barData = unitAnalysis.map(u => ({ label: u.unit.length > 10 ? u.unit.slice(0, 10) + '...' : u.unit, value: u.avg_score, color: u.avg_score >= 85 ? '#22c55e' : u.avg_score >= 70 ? '#6FAF8F' : u.avg_score >= 60 ? '#D4A017' : '#C62828' }));

    // Computed from local state (always available)
    const avgScore = evaluations.length > 0
      ? (evaluations.reduce((s, e) => s + (e.avg_total || 0), 0) / evaluations.length).toFixed(1)
      : null;
    const completedSessions = sessions.filter(s => (s.status || '').toLowerCase() === 'completed');
    const sessionRate = sessions.length > 0 ? Math.round((completedSessions.length / sessions.length) * 100) : 0;
    const topCount = evaluations.filter(e => e.classification === 'xuat_sac' || e.classification === 'tot').length;
    const needCount = evaluations.filter(e => e.classification === 'can_cai_thien').length;
    const topPerformers = [...evaluations].sort((a, b) => (b.avg_total || 0) - (a.avg_total || 0));
    const bottomPerformers = evaluations.filter(e => e.classification === 'can_cai_thien').sort((a, b) => (a.avg_total || 0) - (b.avg_total || 0));
    const avgByUnit = unitAnalysis.length > 0 ? unitAnalysis : [];
    const predictionKeyword = aiPredictionSearch.trim().toLowerCase();
    const predictionRiskOptions = [...new Set(predictions.map((row) => row.risk_level).filter(Boolean))];
    const filteredPredictions = predictionsWithExplain.filter((row) => {
      const matchRisk = !aiPredictionRisk || row.risk_level === aiPredictionRisk;
      const text = `${row.soldier_code || ''} ${row.soldier_name || ''} ${(row.weakness || []).join(' ')} ${(row.recommendation || []).join(' ')}`.toLowerCase();
      const matchKeyword = !predictionKeyword || text.includes(predictionKeyword);
      return matchRisk && matchKeyword;
    });
    const totalPredictionPages = Math.max(1, Math.ceil(filteredPredictions.length / AI_PREDICTION_PAGE_SIZE));
    const safePredictionPage = Math.min(aiPredictionPage, totalPredictionPages);
    const currentPredictions = filteredPredictions.slice(
      (safePredictionPage - 1) * AI_PREDICTION_PAGE_SIZE,
      safePredictionPage * AI_PREDICTION_PAGE_SIZE
    );
    const totalAnomalies = (aiCommandDashboard?.anomalies || []).length;
    const anomalyRedCount = (aiCommandDashboard?.anomalies || []).filter((item) => item.level === 'Đỏ').length;
    const highRiskRate = (aiCommandDashboard?.overview?.equipment_high_risk || 0) / Math.max(1, aiCommandDashboard?.overview?.equipment_total || 1);
    const confidenceRows = aiEquipmentAllocation.filter((row) => row.confidence);
    const equipmentRecommendRows = aiEquipmentAllocation.slice(0, 8).map((row) => {
      const itemTextFromDetails = (row.recommended_items || []).map((item) => `${item.name} (tồn ${item.current_quantity})`);
      const itemTextFromNames = row.recommended_equipment || [];
      const merged = [...itemTextFromDetails, ...itemTextFromNames].filter(Boolean);
      const uniqueItems = [...new Set(merged.map((item) => String(item).trim()).filter(Boolean))];
      const byId = soldierById.get(String(row.soldier_id || row.user_id || '').trim());
      const byName = soldierByName.get(String(row.soldier_name || '').trim().toLowerCase());
      const canonicalId = byId?.soldier_id || byName?.soldier_id || row.soldier_id || row.user_id || '--';
      return {
        ...row,
        soldier_id: canonicalId,
        soldier_code: byId?.display_code || byName?.display_code || resolveSoldierCode(canonicalId),
        display_equipment: uniqueItems.join(', ') || '--'
      };
    });
    const decisionActionsByDedupe = new Map(
      (aiDecisionActions || [])
        .filter((item) => item?.dedupe_key)
        .map((item) => [String(item.dedupe_key), item])
    );
    const bmiAnalysis = aiBmiTimeline?.analysis || {};
    const bmiLatest = aiBmiTimeline?.latest || null;
    const bmiAssessmentLabel = bmiAnalysis?.current_assessment || 'Chưa đủ dữ liệu phân tích';
    const bmiAssessmentTone = bmiAnalysis?.risk_level === 'risk'
      ? 'risk'
      : bmiAnalysis?.risk_level === 'watch'
        ? 'warn'
        : 'ok';
    const confidencePoint = confidenceRows.length
      ? Math.round((confidenceRows.reduce((sum, row) => sum + (row.confidence === 'Cao' ? 100 : row.confidence === 'Trung bình' ? 65 : 35), 0) / confidenceRows.length))
      : 0;
    const confidenceStroke = Math.max(0, Math.min(100, confidencePoint));
    const toPercentText = (value) => {
      if (value == null || value === '') return '--';
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return '--';
      return `${(numeric * 100).toFixed(2)}%`;
    };
    const modelCurrent = aiModelDashboard?.current || {};
    const modelSplitMetrics = modelCurrent.metrics || {};
    const topFeatureRows = aiModelDashboard?.top_features?.score || [];
    const evaluationMetrics = aiModelEvalResult?.metrics || {};
    const qualityTest = modelSplitMetrics?.test || {};
    const modelEngine = modelCurrent.version
      ? 'XGBoost'
      : (predictionsWithExplain.some((item) => String(item.prediction_source || '').toLowerCase().includes('xgboost')) ? 'XGBoost' : 'Fallback Rules');
    const modelVersion = modelCurrent.version || aiModelTrainResult?.model_version || '--';
    const modelTrainTime = modelCurrent.trained_at || aiModelTrainResult?.trained_at || null;
    const modelTrainRows = modelCurrent.rows ?? modelCurrent.summary?.records_after_clean ?? aiModelTrainResult?.dataset_summary?.records_after_clean ?? '--';
    const modelWarningLowData = Number(modelTrainRows || 0) > 0 && Number(modelTrainRows || 0) < 50;
    const modelFallbackCount = predictionsWithExplain.filter((item) => String(item.prediction_source || '').toLowerCase().includes('fallback')).length;
    const highRiskCount = predictionsWithExplain.filter((item) => item.risk_level === 'Cao').length;
    const failRiskCount = predictionsWithExplain.filter((item) => item.predicted_result === 'Chưa đạt').length;
    const tutoringCount = predictionsWithExplain.filter((item) => item.risk_level === 'Cao' || item.predicted_result === 'Chưa đạt' || Number(item.absent_sessions || 0) >= 3).length;
    const topRiskUnit = Object.entries(
      predictionsWithExplain.reduce((acc, item) => {
        if (item.risk_level !== 'Cao' || !item.unit) return acc;
        acc[item.unit] = (acc[item.unit] || 0) + 1;
        return acc;
      }, {})
    ).sort((a, b) => b[1] - a[1])[0] || null;
    const passAccuracy = evaluationMetrics?.pass_accuracy ?? qualityTest?.pass?.accuracy ?? qualityTest?.pass?.f1 ?? null;
    const riskAccuracy = evaluationMetrics?.risk_accuracy ?? qualityTest?.risk?.accuracy ?? qualityTest?.risk?.f1 ?? null;
    const scoreMae = evaluationMetrics?.score_mae ?? qualityTest?.score?.mae ?? null;
    const scoreRmse = evaluationMetrics?.score_rmse ?? qualityTest?.score?.rmse ?? null;
    const passF1Display = qualityTest?.pass?.f1 ?? evaluationMetrics?.pass_f1 ?? null;
    const passPrecisionDisplay = qualityTest?.pass?.precision ?? evaluationMetrics?.pass_precision ?? null;
    const passRecallDisplay = qualityTest?.pass?.recall ?? evaluationMetrics?.pass_recall ?? null;
    const riskF1Display = qualityTest?.risk?.f1 ?? evaluationMetrics?.risk_f1 ?? null;
    const evalNote = evaluationMetrics?.note || '';
    const totalHistoryPages = Math.max(1, Math.ceil(filteredHistoryRows.length / AI_HISTORY_PAGE_SIZE));
    const safeHistoryPage = Math.min(aiHistoryPage, totalHistoryPages);
    const currentHistoryRows = filteredHistoryRows.slice(
      (safeHistoryPage - 1) * AI_HISTORY_PAGE_SIZE,
      safeHistoryPage * AI_HISTORY_PAGE_SIZE
    );

    return (
      <div className="trm-ai-section">
        {/* Header */}
        <div className="trm-panel" style={{ marginBottom: 20 }}>
          <div className="trm-panel__header" style={{ background: 'linear-gradient(135deg, #0A5C36, #0d6b3f)', borderRadius: '14px 14px 0 0' }}>
            <h3 style={{ color: '#fff' }}>{Icons.ai} Phân tích AI – Huấn luyện & Sức khỏe</h3>
            <button className="trm-btn trm-btn--sm" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }} onClick={fetchData}>{Icons.refresh} Cập nhật</button>
          </div>
          <div className="trm-panel__body" style={{ fontSize: '0.85rem', color: 'var(--trm-text-secondary)', padding: '12px 18px' }}>
            Phân tích toàn diện dữ liệu huấn luyện, phát hiện cảnh báo sức khỏe, đề xuất cải thiện và theo dõi chỉ số TRI của đơn vị.
          </div>
        </div>

        <div className="trm-ai-main-tabs">
          <button
            className={`trm-btn trm-btn--sm ${aiMainTab === 'analysis' ? 'trm-btn--primary' : 'trm-btn--ghost'}`}
            type="button"
            onClick={() => setAiMainTab('analysis')}
          >
            {Icons.results} Phân tích huấn luyện
          </button>
          <button
            className={`trm-btn trm-btn--sm ${aiMainTab === 'overall' ? 'trm-btn--primary' : 'trm-btn--ghost'}`}
            type="button"
            onClick={() => setAiMainTab('overall')}
          >
            {Icons.ai} AI tổng thể theo yêu cầu
          </button>
        </div>

        {aiMainTab === 'analysis' && (
        <>

        {/* Period filter + TRI */}
        <div className="trm-toolbar">
          <div className="trm-toolbar__left trm-ai-toolbar" style={{ gap: 8, flexWrap: 'wrap' }}>
            <ViMonthPicker className="trm-ai-month-picker trm-ai-toolbar-control" value={filterPeriod} onChange={e => setFilterPeriod(e.target.value)} />
            <select className="trm-select trm-select--sm trm-ai-toolbar-control" value={filterUnit} onChange={(e) => setFilterUnit(e.target.value)}>
              <option value="">Tất cả đơn vị</option>
              {unitsList.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <select className="trm-select trm-select--sm trm-ai-toolbar-control" value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)}>
              <option value="">Tất cả binh chủng</option>
              {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <div className="trm-tri-display trm-ai-toolbar-control"><strong>TRI:</strong><span style={{ color: analysis.tri >= 80 ? '#22c55e' : analysis.tri >= 60 ? '#D4A017' : '#C62828', fontWeight:700,fontSize:'1.1rem' }}>{analysis.tri || 0}</span><small>/ 100</small></div>
          </div>
          <div className="trm-toolbar__right">
            <button className="trm-btn trm-btn--ghost trm-btn--sm trm-ai-toolbar-control" onClick={handleExportAiPredictionCsv}>{Icons.download} Xuất CSV dự đoán</button>
          </div>
        </div>

        <div className="trm-ai-source-box">
          <div className="trm-ai-source-box__row">
            <strong className="trm-ai-source-box__title">
              <span className="trm-ai-source-box__title-icon">{Icons.filter}</span>
              <span>Nguồn phân tích AI</span>
            </strong>
            <select className="trm-select trm-select--sm" value={aiAnalysisSource} onChange={(e) => setAiAnalysisSource(e.target.value)}>
              <option value="database">Dữ liệu trực tiếp từ CSDL</option>
              <option value="csv">Dữ liệu từ CSV</option>
            </select>
            <button className="trm-btn trm-btn--sm trm-btn--primary" type="button" onClick={handleAnalyzeBySource} disabled={aiWidgetLoading}>
              {Icons.ai} Phân tích
            </button>
          </div>
          {aiAnalysisSource === 'csv' && (
            <div className="trm-ai-source-box__csv">
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input className="trm-input trm-input--sm" type="file" accept=".csv,text/csv" onChange={handleAiCsvFileChange} />
                <span style={{ fontSize: '0.78rem', color: 'var(--trm-text-muted)' }}>{aiCsvFileName || 'Chưa chọn file CSV'}</span>
              </div>
              <textarea
                className="trm-textarea"
                rows={4}
                placeholder="Có thể dán trực tiếp CSV tại đây. Cột gợi ý: soldier_id, soldier_name, unit, shooting_score, running_time, push_up_count, attendance, completion_time"
                value={aiCsvData}
                onChange={(e) => setAiCsvData(e.target.value)}
              />
            </div>
          )}
        </div>

        {(aiSimulationError || aiWidgetNotice) && (
          <div className={`trm-ai-widget-message ${aiSimulationError ? 'trm-ai-widget-message--error' : 'trm-ai-widget-message--success'}`}>
            {aiSimulationError || aiWidgetNotice}
          </div>
        )}

        {/* KPI Cards */}
        <div className="trm-ai-kpi-row">
          <div className="trm-ai-kpi-card trm-ai-kpi-card--primary">
            <div className="trm-ai-kpi-card__icon">{Icons.results}</div>
            <div className="trm-ai-kpi-card__value">{avgScore ?? '—'}</div>
            <div className="trm-ai-kpi-card__label">Điểm TB toàn đơn vị</div>
          </div>
          <div className="trm-ai-kpi-card trm-ai-kpi-card--success">
            <div className="trm-ai-kpi-card__icon">{Icons.check}</div>
            <div className="trm-ai-kpi-card__value">{sessionRate}%</div>
            <div className="trm-ai-kpi-card__label">Tỉ lệ hoàn thành buổi HL</div>
          </div>
          <div className="trm-ai-kpi-card trm-ai-kpi-card--gold">
            <div className="trm-ai-kpi-card__icon">{Icons.award}</div>
            <div className="trm-ai-kpi-card__value">{topCount}</div>
            <div className="trm-ai-kpi-card__label">Đạt chuẩn (Tốt + Xuất sắc)</div>
          </div>
          <div className="trm-ai-kpi-card trm-ai-kpi-card--danger">
            <div className="trm-ai-kpi-card__icon">{Icons.alertTriangle}</div>
            <div className="trm-ai-kpi-card__value">{needCount}</div>
            <div className="trm-ai-kpi-card__label">Cần cải thiện</div>
          </div>
          <div className="trm-ai-kpi-card trm-ai-kpi-card--info">
            <div className="trm-ai-kpi-card__icon">{Icons.users}</div>
            <div className="trm-ai-kpi-card__value">{evaluations.length}</div>
            <div className="trm-ai-kpi-card__label">Quân nhân đã đánh giá</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 20, marginBottom: 20 }}>
          <div className="trm-panel">
            <div className="trm-panel__header" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <h3>{Icons.target} Dự đoán kết quả huấn luyện</h3>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className={`trm-btn trm-btn--sm ${aiInsightTab === 'prediction' ? 'trm-btn--primary' : 'trm-btn--ghost'}`} type="button" onClick={() => setAiInsightTab('prediction')}>Dự đoán</button>
                <button className={`trm-btn trm-btn--sm ${aiInsightTab === 'overview' ? 'trm-btn--primary' : 'trm-btn--ghost'}`} type="button" onClick={() => setAiInsightTab('overview')}>Tổng quan nhanh</button>
              </div>
            </div>
            <div className="trm-panel__body">
              {aiInsightTab === 'prediction' && (
              <>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <input
                  className="trm-input trm-input--sm"
                  placeholder="Tìm theo mã/tên/điểm yếu..."
                  value={aiPredictionSearch}
                  onChange={(e) => setAiPredictionSearch(e.target.value)}
                />
                <select className="trm-select trm-select--sm" value={aiPredictionRisk} onChange={(e) => setAiPredictionRisk(e.target.value)}>
                  <option value="">Tất cả mức rủi ro</option>
                  {predictionRiskOptions.map((risk) => <option key={risk} value={risk}>{risk}</option>)}
                </select>
              </div>
              {aiWidgetLoading ? (
                <div className="trm-ai-widget-skeleton" aria-hidden>
                  <span></span><span></span><span></span><span></span>
                </div>
              ) : (
              <>
              <div className="trm-hscroll-wrap">
              <table className="trm-table trm-table--compact-one-line trm-table--ai-prediction">
                <thead>
                  <tr>
                    <th>Mã QN</th>
                    <th>Quân nhân</th>
                    <th>Nguồn</th>
                    <th>Kết quả</th>
                    <th>Mức rủi ro</th>
                    <th>Độ tin cậy</th>
                    <th>Xu hướng</th>
                    <th>Vắng</th>
                    <th>BMI</th>
                    <th>Điểm yếu</th>
                    <th>Điểm</th>
                    <th>Giải thích dễ hiểu</th>
                    <th>GPT</th>
                  </tr>
                </thead>
                <tbody>
                  {currentPredictions.map((row, idx) => (
                    <tr key={`${row.soldier_id || 'pred'}-${idx}`} className="trm-ai-prediction-row" onClick={() => setShowAiPredictionDetail(row)}>
                      <td className="trm-cell--nowrap" title={row.soldier_code || '--'}>{row.soldier_code || '--'}</td>
                      <td className="trm-cell--nowrap" title={row.soldier_name || row.soldier_code || '--'}>{row.soldier_name || row.soldier_code || '--'}</td>
                      <td>
                        <span className={`trm-badge ${String(row.prediction_source || '').toLowerCase().includes('xgboost') ? 'trm-badge--success' : 'trm-badge--warn'}`}>
                          {row.prediction_source || '--'}
                        </span>
                      </td>
                      <td><span className="trm-badge" style={{ background: row.predicted_result === 'Đạt' ? 'rgba(34,197,94,0.12)' : 'rgba(198,40,40,0.12)', color: row.predicted_result === 'Đạt' ? '#22c55e' : '#C62828' }}>{row.predicted_result}</span></td>
                      <td className="trm-cell--nowrap" title={row.risk_level || '--'}>{row.risk_level || '--'}</td>
                      <td>
                        <div className="trm-ai-confidence" title={toPercentText(row.confidence_score)}>
                          <div className="trm-ai-confidence__bar">
                            <div className="trm-ai-confidence__fill" style={{ width: `${Math.max(0, Math.min(100, Number(row.confidence_score || 0) * 100))}%` }}></div>
                          </div>
                          <span>{toPercentText(row.confidence_score)}</span>
                        </div>
                      </td>
                      <td className="trm-cell--nowrap" title={toTrendLabel(row.trend_score)}>{toTrendLabel(row.trend_score)}</td>
                      <td className="trm-cell--nowrap" title={String(row.absent_sessions ?? '--')}>{row.absent_sessions ?? '--'}</td>
                      <td className="trm-cell--nowrap" title={row.bmi != null ? Number(row.bmi).toFixed(1) : '--'}>{row.bmi != null ? Number(row.bmi).toFixed(1) : '--'}</td>
                      <td className="trm-cell--nowrap" title={toViWeaknessText(row.weakness)}>{toViWeaknessText(row.weakness)}</td>
                      <td className="trm-cell--nowrap" title={String(row.score ?? '--')}><strong>{row.score ?? '--'}</strong></td>
                      <td className="trm-cell--nowrap" style={{ maxWidth: 280 }} title={row.quick_explain || '--'}>{row.quick_explain || '--'}</td>
                      <td>
                        <button className="trm-btn trm-btn--ghost trm-btn--sm" type="button" onClick={(e) => { e.stopPropagation(); handleExplainPrediction(row); }} disabled={aiExplainLoading}>
                          {Icons.ai} GPT
                        </button>
                        <button className="trm-btn trm-btn--sm trm-btn--primary" type="button" style={{ marginLeft: 6 }} onClick={(e) => { e.stopPropagation(); setShowAiPredictionDetail(row); }}>
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              </>
              )}
              {aiExplainResult && (
                <div className="trm-ai-model-maint" style={{ marginTop: 10 }}>
                  <div className="trm-ai-model-maint__title">Diễn giải GPT cho chỉ huy</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--trm-text-secondary)', whiteSpace: 'pre-line' }}>
                    {aiExplainResult}
                  </div>
                </div>
              )}
              {!aiWidgetLoading && !filteredPredictions.length && <div className="trm-empty-state trm-empty-state--small"><p>Không có dữ liệu dự đoán AI cho bộ lọc hiện tại.</p></div>}
              {filteredPredictions.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, fontSize: '0.8rem' }}>
                  <span>Hiển thị {currentPredictions.length}/{filteredPredictions.length} bản ghi</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button className="trm-btn trm-btn--ghost trm-btn--sm" disabled={safePredictionPage <= 1} onClick={() => setAiPredictionPage((prev) => Math.max(1, prev - 1))}>Trước</button>
                    <span>Trang {safePredictionPage}/{totalPredictionPages}</span>
                    <button className="trm-btn trm-btn--ghost trm-btn--sm" disabled={safePredictionPage >= totalPredictionPages} onClick={() => setAiPredictionPage((prev) => Math.min(totalPredictionPages, prev + 1))}>Sau</button>
                  </div>
                </div>
              )}
              </>
              )}

              {aiInsightTab === 'overview' && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div className="trm-table-container" style={{ padding: 12 }}>
                    <h4 style={{ margin: '0 0 8px' }}>{Icons.ai} Cụm hiệu suất</h4>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {Object.entries(clusterSummary).map(([name, count]) => (
                        <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--trm-bg-elevated)' }}>
                          <span>{name}</span>
                          <strong>{count}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="trm-table-container" style={{ padding: 12 }}>
                    <h4 style={{ margin: '0 0 8px' }}>{Icons.alertTriangle} Cảnh báo BMI</h4>
                    <div style={{ display: 'grid', gap: 8, fontSize: '0.82rem' }}>
                      {(healthMonitoring.alerts || []).slice(0, 6).map((a, idx) => (
                        <div key={`${a.soldier_id || 'bmi'}-${idx}`} className="trm-badge" style={{ background: 'rgba(212,160,23,0.12)', color: '#8a6d1d', justifyContent: 'flex-start' }}>
                          {a.message}
                        </div>
                      ))}
                      {!(healthMonitoring.alerts || []).length && <div className="trm-empty-state trm-empty-state--small"><p>Không có cảnh báo BMI</p></div>}
                    </div>
                  </div>
                  <div className="trm-table-container" style={{ padding: 12 }}>
                    <h4 style={{ margin: '0 0 8px' }}>{Icons.equipment} Rủi ro trang bị</h4>
                    <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem' }}>
                      <div>Tổng: <strong>{equipmentAI.summary?.total || 0}</strong></div>
                      <div>Cao: <strong style={{ color: '#C62828' }}>{equipmentAI.summary?.high_risk || 0}</strong></div>
                      <div>Trung bình: <strong style={{ color: '#D4A017' }}>{equipmentAI.summary?.medium_risk || 0}</strong></div>
                      <div>Thấp: <strong style={{ color: '#22c55e' }}>{equipmentAI.summary?.low_risk || 0}</strong></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gap: 20 }}>
            <div className="trm-panel">
              <div className="trm-panel__header"><h3>{Icons.report} Điều hướng nhanh</h3></div>
              <div className="trm-panel__body" style={{ fontSize: '0.82rem', display: 'grid', gap: 8 }}>
                <div>Tab <strong>Dự đoán</strong>: theo dõi chi tiết từng quân nhân.</div>
                <div>Tab <strong>Tổng quan nhanh</strong>: xem cụm hiệu suất, BMI, rủi ro trang bị.</div>
                <div>Đã Việt hóa dữ liệu rủi ro/kết quả để quan sát thống nhất.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Main analysis: left = alerts + recs + performers | right = charts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Alerts */}
            {alerts.length > 0 && (
              <div>
                <h3 className="trm-section-title-with-icon" style={{ marginBottom: 12 }}>{Icons.alertTriangle} Cảnh báo AI ({alerts.length})</h3>
                <div className="trm-ai-alerts__list">
                  {alerts.map((a, i) => {
                    const statusMeta = getAiWorkflowStatusMeta(a?.status);
                    const itemId = String(a?.item_id || `alert-${a.type || 'general'}-${a.soldier_id || i}`);
                    const isPending = aiWorkflowPendingIds.includes(itemId);
                    const sourceSessionText = a.source_session_title
                      ? `${a.source_session_title}${a.source_session_date ? ` - ${a.source_session_date}` : ''}`
                      : 'Chưa liên kết buổi huấn luyện cụ thể';
                    const sourceProgramText = a.source_program_title || 'Chưa có dữ liệu chương trình';
                    const sourceLowMetricText = (a.source_low_metrics || []).length
                      ? a.source_low_metrics.map((metric) => `${metric.label} ${metric.value}`).join(', ')
                      : 'Chưa ghi nhận tiêu chí điểm thấp chi tiết';
                    const createdText = a?.workflow?.created_at
                      ? new Date(a.workflow.created_at).toLocaleString('vi-VN')
                      : 'Chưa có mốc tạo';
                    const updatedText = a?.workflow?.updated_at
                      ? new Date(a.workflow.updated_at).toLocaleString('vi-VN')
                      : 'Chưa có mốc cập nhật';
                    const ownerText = a?.workflow?.handled_by?.full_name || a?.workflow?.reviewed_by?.full_name || 'Chưa có người phụ trách';
                    return (
                    <article key={itemId} className={`trm-ai-alert-card trm-ai-alert-card--${a.severity}`}>
                      <div className="trm-ai-alert-card__head">
                        <div className="trm-ai-alert-card__severity-wrap">
                          <span className="trm-ai-alert-card__severity-pill">{a.severity === 'critical' ? 'NGHIÊM TRỌNG' : a.severity === 'high' ? 'CAO' : 'TRUNG BÌNH'}</span>
                        </div>
                        <span className="trm-badge trm-ai-alert-card__status-pill" style={{ background: statusMeta.bg, color: statusMeta.color }}>{statusMeta.label}</span>
                      </div>

                      <div className="trm-ai-alert-card__main">
                        <h4 className="trm-ai-alert-card__title">{a.message}</h4>
                        <div className="trm-ai-alert-card__identity">
                          <span className="trm-ai-alert-card__identity-chip">{Icons.users} {a.soldier_name || 'Chưa xác định quân nhân'}</span>
                          <span className="trm-ai-alert-card__identity-chip">{Icons.training} {a.unit || 'Chưa xác định đơn vị'}</span>
                        </div>
                      </div>

                      <div className="trm-ai-alert-card__source-grid">
                        <div className="trm-ai-alert-card__source-item">
                          <span className="trm-ai-alert-card__source-label">{Icons.calendar} Nguồn phát sinh</span>
                          <strong>{sourceSessionText}</strong>
                        </div>
                        <div className="trm-ai-alert-card__source-item">
                          <span className="trm-ai-alert-card__source-label">{Icons.program} Chương trình</span>
                          <strong>{sourceProgramText}</strong>
                        </div>
                        <div className="trm-ai-alert-card__source-item">
                          <span className="trm-ai-alert-card__source-label">{Icons.target} Điểm thấp</span>
                          <strong>{sourceLowMetricText}</strong>
                        </div>
                      </div>

                      {Array.isArray(a.source_contributors) && a.source_contributors.length > 0 && (
                        <div className="trm-ai-alert-card__source-contributors">
                          <strong>Buổi kéo điểm xuống:</strong> {a.source_contributors.slice(0, 2).map((row) => `${row.session_title || 'Buổi HL'} (${row.session_date || 'Chưa rõ ngày'})`).join(' | ')}
                        </div>
                      )}

                      <div className="trm-ai-alert-card__meta-row">
                        <span>{Icons.clock} Tạo: {createdText}</span>
                        <span>{Icons.refresh} Cập nhật: {updatedText}</span>
                        <span>{Icons.users} Phụ trách: {ownerText}</span>
                      </div>

                      <div className="trm-ai-alert-card__actions">
                        <div className="trm-ai-alert-card__actions-primary">
                          {a.soldier_id && <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => openAssignmentModal({ soldier_id: a.soldier_id, assigned_at: new Date().toISOString().slice(0, 10) })}>{Icons.assignment} Tạo phân công</button>}
                        </div>
                        <div className="trm-ai-alert-card__actions-secondary">
                          {a.soldier_id && <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={() => handleViewSoldierDetail(a.soldier_id)}>{Icons.eye} Xem hồ sơ</button>}
                          <button className="trm-btn trm-btn--sm trm-ai-alert-card__status-action" onClick={() => handleAiMarkReviewing(a)} disabled={isPending || a.status === 'resolved' || a.status === 'dismissed'}>{Icons.refresh} Đang xem xét</button>
                          <button className="trm-btn trm-btn--sm trm-ai-alert-card__close-action" onClick={() => handleAiMarkResolved(a)} disabled={isPending || a.status === 'resolved' || a.status === 'dismissed'}>{Icons.check} Đánh dấu đã xử lý</button>
                        </div>
                      </div>
                    </article>
                  );})}
                </div>
              </div>
            )}

            {/* AI Recommendations */}
            {recs.length > 0 && (
              <div>
                <h3 className="trm-section-title-with-icon" style={{ marginBottom: 12 }}>{Icons.ai} Đề xuất AI ({recs.length})</h3>
                <div className="trm-ai-recs__list">
                  {recs.map((r, i) => {
                    const statusMeta = getAiWorkflowStatusMeta(r?.status);
                    const itemId = String(r?.item_id || `recommendation-${r.type || 'general'}-${r.soldier_id || i}`);
                    const isPending = aiWorkflowPendingIds.includes(itemId);
                    const sourceSessionText = r.source_session_title
                      ? `${r.source_session_title}${r.source_session_date ? ` - ${r.source_session_date}` : ''}`
                      : 'Chưa liên kết buổi huấn luyện cụ thể';
                    const sourceProgramText = r.source_program_title || 'Chưa có dữ liệu chương trình';
                    const sourceLowMetricText = (r.source_low_metrics || []).length
                      ? r.source_low_metrics.map((metric) => `${metric.label} ${metric.value}`).join(', ')
                      : 'Chưa ghi nhận tiêu chí điểm thấp chi tiết';
                    const actionCreatedText = r?.workflow?.created_at
                      ? new Date(r.workflow.created_at).toLocaleString('vi-VN')
                      : 'Chưa có mốc tạo';
                    const actionUpdatedText = r?.workflow?.updated_at
                      ? new Date(r.workflow.updated_at).toLocaleString('vi-VN')
                      : 'Chưa có mốc cập nhật';
                    const actionOwnerText = r?.workflow?.implemented_by?.full_name || r?.workflow?.handled_by?.full_name || 'Chưa có người phụ trách';
                    return (
                    <article key={itemId} className={`trm-ai-rec-card trm-ai-rec-card--${r.severity}`}>
                      <div className="trm-ai-rec-card__head">
                        <div className="trm-ai-rec-card__severity-wrap">
                          <span className="trm-ai-rec-card__severity-icon">{Icons.flag}</span>
                          <span className="trm-ai-rec-card__severity-pill">{r.severity === 'high' ? 'CAO' : 'TRUNG BÌNH'}</span>
                        </div>
                        <span className="trm-badge trm-ai-rec-card__status-pill" style={{ background: statusMeta.bg, color: statusMeta.color }}>{statusMeta.label}</span>
                      </div>

                      <div className="trm-ai-rec-card__main">
                        <h4 className="trm-ai-rec-card__title">{r.message}</h4>
                        <div className="trm-ai-rec-card__identity">
                          <span className="trm-ai-rec-card__identity-chip">{Icons.users} {r.soldier_name || 'Chưa xác định quân nhân'}</span>
                          <span className="trm-ai-rec-card__identity-chip">{Icons.training} {r.unit || 'Chưa xác định đơn vị'}</span>
                        </div>
                      </div>

                      <div className="trm-ai-rec-card__source-grid">
                        <div className="trm-ai-rec-card__source-item">
                          <span className="trm-ai-rec-card__source-label">{Icons.calendar} Nguồn phát sinh</span>
                          <strong>{sourceSessionText}</strong>
                        </div>
                        <div className="trm-ai-rec-card__source-item">
                          <span className="trm-ai-rec-card__source-label">{Icons.program} Chương trình</span>
                          <strong>{sourceProgramText}</strong>
                        </div>
                        <div className="trm-ai-rec-card__source-item">
                          <span className="trm-ai-rec-card__source-label">{Icons.target} Điểm thấp</span>
                          <strong>{sourceLowMetricText}</strong>
                        </div>
                      </div>

                      {(r?.workflow?.implementation_action || r?.workflow?.implementation_links) && (
                        <div className="trm-ai-rec-card__implementation-note">
                          {r?.workflow?.implementation_action && <div><strong>Triển khai:</strong> {r.workflow.implementation_action}</div>}
                          {r?.workflow?.implementation_links && (
                            <div>
                              <strong>Liên kết:</strong>
                              {r.workflow.implementation_links.session_id ? ` Buổi HL ${r.workflow.implementation_links.session_id};` : ''}
                              {r.workflow.implementation_links.assignment_id ? ` Phân công ${r.workflow.implementation_links.assignment_id};` : ''}
                              {r.workflow.implementation_links.plan_ref ? ` Kế hoạch ${r.workflow.implementation_links.plan_ref}` : ''}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="trm-ai-rec-card__meta-row">
                        <span>{Icons.clock} Tạo: {actionCreatedText}</span>
                        <span>{Icons.refresh} Cập nhật: {actionUpdatedText}</span>
                        <span>{Icons.users} Phụ trách: {actionOwnerText}</span>
                      </div>

                      <div className="trm-ai-rec-card__actions">
                        <div className="trm-ai-rec-card__actions-primary">
                          <button className="trm-btn trm-btn--sm trm-btn--primary" onClick={() => openSessionModal({ unit: r.unit || '', training_type: r.type === 'fitness' ? 'physical' : 'tactical', title: `Buổi cải thiện theo AI - ${r.unit || 'Đơn vị'}` })}>{Icons.calendar} Tạo buổi huấn</button>
                        </div>
                        <div className="trm-ai-rec-card__actions-secondary">
                          {r.soldier_id && <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={() => handleViewSoldierDetail(r.soldier_id)}>{Icons.eye} Xem quân nhân</button>}
                          <button className="trm-btn trm-btn--sm trm-ai-rec-card__status-action" onClick={() => handleAiMarkReviewing(r)} disabled={isPending || r.status === 'resolved' || r.status === 'dismissed'}>{Icons.refresh} Đang xem xét</button>
                          <button className="trm-btn trm-btn--sm trm-ai-rec-card__status-action" onClick={() => handleAiMarkImplemented(r)} disabled={isPending || r.status === 'resolved' || r.status === 'dismissed'}>{Icons.check} Đã triển khai</button>
                          <button className="trm-btn trm-btn--sm trm-ai-rec-card__close-action" onClick={() => handleAiMarkResolved(r)} disabled={isPending || r.status === 'resolved' || r.status === 'dismissed'}>{Icons.check} Đóng đề xuất</button>
                        </div>
                      </div>
                    </article>
                  );})}
                </div>
              </div>
            )}

            {(aiWorkflowSummary && Object.keys(aiWorkflowSummary).length > 0) && (
              <div className="trm-table-container" style={{ padding: 14 }}>
                <h4 style={{ margin: '0 0 10px' }}>{Icons.report} Vòng đời xử lý AI</h4>
                <div className="trm-ai-workflow-summary">
                  {Object.entries(AI_WORKFLOW_STATUS_META).map(([statusKey, meta]) => (
                    <div key={statusKey} className="trm-ai-workflow-summary__item">
                      <span className="trm-badge" style={{ background: meta.bg, color: meta.color }}>{meta.label}</span>
                      <strong>{Number(aiWorkflowSummary?.[statusKey] || 0)}</strong>
                    </div>
                  ))}
                </div>

                <h5 style={{ margin: '14px 0 8px' }}>Lịch sử xử lý gần nhất</h5>
                <div className="trm-ai-workflow-history">
                  {aiWorkflowHistory.slice(0, 10).map((entry) => {
                    const nextMeta = getAiWorkflowStatusMeta(entry?.next_status);
                    return (
                      <div key={entry.id} className="trm-ai-workflow-history__item">
                        <div>
                          <strong>{entry?.soldier_name || entry?.item_id || 'AI item'}</strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--trm-text-muted)' }}>
                            {entry?.actor?.full_name || 'Hệ thống'} • {entry?.acted_at ? new Date(entry.acted_at).toLocaleString('vi-VN') : '--'}
                          </div>
                        </div>
                        <span className="trm-badge" style={{ background: nextMeta.bg, color: nextMeta.color }}>{nextMeta.label}</span>
                        {entry?.implementation_action && <div style={{ gridColumn: '1 / -1' }}>Triển khai: {entry.implementation_action}</div>}
                        {entry?.resolution_note && <div style={{ gridColumn: '1 / -1' }}>Kết quả xử lý: {entry.resolution_note}</div>}
                      </div>
                    );
                  })}
                  {!aiWorkflowHistory.length && <div className="trm-empty-state trm-empty-state--small"><p>Chưa có lịch sử xử lý AI.</p></div>}
                </div>
              </div>
            )}

            {alerts.length === 0 && recs.length === 0 && evaluations.length === 0 && (
              <div className="trm-empty-state">
                <div className="trm-empty-state__icon">{Icons.ai}</div>
                <p>Chưa có phân tích. Hãy tổng hợp đánh giá tại tab Kết quả trước.</p>
              </div>
            )}

            {/* Top Performers */}
            {topPerformers.length > 0 && (
              <div className="trm-panel">
                <div className="trm-panel__header">
                  <h3>{Icons.award} Quân nhân xuất sắc</h3>
                </div>
                <div className="trm-panel__body">
                  <div className="trm-performer-list">
                    {topPerformers.map((ev, i) => {
                      const s = soldiers.find(x => x.soldier_id === ev.soldier_id);
                      const cls = CLASSIFICATION_MAP[ev.classification] || {};
                      return (
                        <div key={i} className="trm-performer-item trm-performer-item--top">
                          <span className="trm-performer-rank">#{i + 1}</span>
                          <div className="trm-performer-avatar">{(s?.full_name || 'Q')[0]}</div>
                          <div className="trm-performer-info">
                            <span className="trm-performer-name">{s?.full_name || ev.soldier_name || '—'}</span>
                            <span className="trm-performer-unit">{s?.unit || ev.unit || ''}</span>
                          </div>
                          <span className="trm-performer-score">{ev.avg_total}</span>
                          <span className="trm-class-badge" style={{ backgroundColor: cls.bg, color: cls.color, fontSize: '0.7rem', padding: '2px 7px' }}>{cls.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Needs Improvement */}
            {bottomPerformers.length > 0 && (
              <div className="trm-panel">
                <div className="trm-panel__header">
                  <h3 className="trm-section-title-with-icon" style={{ color: '#C62828' }}>
                    <span className="trm-inline-icon">{Icons.alertTriangle}</span>
                    Quân nhân cần cải thiện ({bottomPerformers.length})
                  </h3>
                </div>
                <div className="trm-panel__body">
                  <div className="trm-performer-list">
                    {bottomPerformers.map((ev, i) => {
                      const s = soldiers.find(x => x.soldier_id === ev.soldier_id);
                      return (
                        <div key={i} className="trm-performer-item trm-performer-item--risk">
                          <span className="trm-performer-rank trm-performer-rank--risk">
                            <span className="trm-inline-icon">{Icons.alertTriangle}</span>
                          </span>
                          <div className="trm-performer-avatar trm-performer-avatar--risk">{(s?.full_name || 'Q')[0]}</div>
                          <div className="trm-performer-info">
                            <span className="trm-performer-name">{s?.full_name || ev.soldier_name || '—'}</span>
                            <span className="trm-performer-unit">{s?.unit || ev.unit || ''}</span>
                          </div>
                          <span className="trm-performer-score trm-performer-score--risk">{ev.avg_total}</span>
                          <div className="trm-performer-breakdown" title={`Kỹ thuật: ${ev.avg_ky_thuat} | Thể lực: ${ev.avg_the_luc} | Kỷ luật: ${ev.avg_ky_luat}`}>
                            <span style={{ fontSize: '10px', color: 'var(--trm-text-muted)' }}>KT:{ev.avg_ky_thuat} TL:{ev.avg_the_luc} KL:{ev.avg_ky_luat}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ marginTop: 12, padding: '10px 12px', background: 'rgba(198,40,40,0.06)', borderRadius: 8, borderLeft: '3px solid #C62828', fontSize: '0.82rem', color: 'var(--trm-text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="trm-inline-icon" style={{ color: '#C62828' }}>{Icons.ai}</span>
                    <span>AI gợi ý: Tổ chức buổi ôn luyện bổ sung, tư vấn dinh dưỡng và theo dõi sức khỏe định kỳ cho các quân nhân này.</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: charts */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="trm-panel">
              <div className="trm-panel__header"><h3>So sánh đơn vị</h3></div>
              <div className="trm-panel__body">
                {barData.length > 0
                  ? <BarChart data={barData} maxVal={100} height={200} />
                  : <div className="trm-empty-state trm-empty-state--small"><p>Chưa có dữ liệu</p></div>
                }
              </div>
            </div>
            <div className="trm-panel">
              <div className="trm-panel__header"><h3>Phân loại xếp hạng</h3></div>
              <div className="trm-panel__body">
                <PieChart data={[
                  { label: 'Xuất sắc', value: cb.xuat_sac || evaluations.filter(e => e.classification === 'xuat_sac').length, color: '#22c55e' },
                  { label: 'Tốt', value: cb.tot || evaluations.filter(e => e.classification === 'tot').length, color: '#6FAF8F' },
                  { label: 'Đạt', value: cb.dat || evaluations.filter(e => e.classification === 'dat').length, color: '#D4A017' },
                  { label: 'Cần cải thiện', value: cb.can_cai_thien || evaluations.filter(e => e.classification === 'can_cai_thien').length, color: '#C62828' }
                ]} />
              </div>
            </div>
            {/* Health summary card */}
            <div className="trm-panel">
              <div className="trm-panel__header"><h3>Chỉ số Sức khỏe AI</h3></div>
              <div className="trm-panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'Hoàn thành buổi HL', value: `${sessionRate}%`, color: sessionRate >= 80 ? '#22c55e' : sessionRate >= 60 ? '#D4A017' : '#C62828', icon: Icons.check },
                  { label: 'TRI Chỉ số sẵn sàng', value: `${analysis.tri || 0}/100`, color: (analysis.tri || 0) >= 80 ? '#22c55e' : (analysis.tri || 0) >= 60 ? '#D4A017' : '#C62828', icon: Icons.target },
                  { label: 'Đạt chuẩn trở lên', value: evaluations.length > 0 ? `${Math.round((topCount / evaluations.length) * 100)}%` : '—', color: '#6FAF8F', icon: Icons.award },
                  { label: 'Tổng buổi huấn luyện', value: sessions.length, color: '#3B82F6', icon: Icons.calendar },
                ].map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < 3 ? '1px solid var(--trm-border)' : 'none' }}>
                    <span className="trm-inline-icon" style={{ color: item.color, display: 'flex', alignItems: 'center' }}>{item.icon}</span>
                    <span style={{ flex: 1, fontSize: '0.82rem', color: 'var(--trm-text-secondary)' }}>{item.label}</span>
                    <strong style={{ color: item.color, fontSize: '0.92rem' }}>{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        </>
        )}

        {aiMainTab === 'overall' && (
        <div className="trm-panel" style={{ marginTop: 20 }}>
          <div className="trm-panel__header">
            <h3>{Icons.ai} AI Tổng thể theo yêu cầu</h3>
            <button className="trm-btn trm-btn--sm trm-btn--ghost" onClick={loadEmbeddedAiData} disabled={aiWidgetLoading}>{Icons.refresh} Làm mới</button>
          </div>
          <div className="trm-panel__body" style={{ display: 'grid', gap: 20 }}>
            {aiSimulationError && (
              <div className="trm-ai-widget-message trm-ai-widget-message--error">
                {aiSimulationError}
              </div>
            )}
            {aiWidgetNotice && (
              <div className="trm-ai-widget-message trm-ai-widget-message--success">
                {aiWidgetNotice}
              </div>
            )}

            {aiWidgetLoading && (
              <div className="trm-ai-widget-skeleton" aria-hidden>
                <span></span><span></span><span></span><span></span>
              </div>
            )}

            <div className="trm-ai-kpi-row">
              <div className="trm-ai-kpi-card trm-ai-kpi-card--primary"><div className="trm-ai-kpi-card__icon">{Icons.users}</div><div className="trm-ai-kpi-card__value">{aiCommandDashboard?.overview?.soldiers || 0}</div><div className="trm-ai-kpi-card__label">Quân nhân</div></div>
              <div className="trm-ai-kpi-card trm-ai-kpi-card--success"><div className="trm-ai-kpi-card__icon">{Icons.results}</div><div className="trm-ai-kpi-card__value">{aiCommandDashboard?.overview?.bmi_records || 0}</div><div className="trm-ai-kpi-card__label">Bản ghi BMI</div></div>
              <div className="trm-ai-kpi-card trm-ai-kpi-card--gold"><div className="trm-ai-kpi-card__icon">{Icons.equipment}</div><div className="trm-ai-kpi-card__value">{aiCommandDashboard?.overview?.equipment_high_risk || 0}</div><div className="trm-ai-kpi-card__label">Trang bị rủi ro</div></div>
              <div className="trm-ai-kpi-card trm-ai-kpi-card--danger"><div className="trm-ai-kpi-card__icon">{Icons.alertTriangle}</div><div className="trm-ai-kpi-card__value">{aiCommandDashboard?.overview?.anomalies || 0}</div><div className="trm-ai-kpi-card__label">Bất thường</div></div>
            </div>

            <div className="trm-ai-overview-grid">
              <div className="trm-ai-overview-card">
                <div className="trm-ai-overview-card__title">Rủi ro trang bị toàn cục</div>
                <div className="trm-ai-overview-card__value">{Math.round(highRiskRate * 100)}%</div>
                <p>{highRiskRate >= 0.25 ? 'Mức rủi ro cao, nên ưu tiên bảo trì theo cụm.' : 'Mức rủi ro ổn định, duy trì kiểm tra định kỳ.'}</p>
                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={loadEmbeddedAiData}>{Icons.refresh} Đồng bộ lại dữ liệu</button>
              </div>
              <div className="trm-ai-overview-card">
                <div className="trm-ai-overview-card__title">Cảnh báo bất thường</div>
                <div className="trm-ai-overview-card__value">{totalAnomalies}</div>
                <p>{anomalyRedCount > 0 ? `${anomalyRedCount} cảnh báo mức đỏ cần xử lý ngay.` : 'Chưa có cảnh báo mức đỏ trong kỳ hiện tại.'}</p>
                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={handleEquipmentRecommend}>{Icons.ai} Gợi ý cấp phát mới</button>
              </div>
              <div className="trm-ai-overview-card trm-ai-overview-card--ring">
                <div className="trm-ai-overview-card__title">Độ tin cậy đề xuất</div>
                <div className="trm-ai-ring" style={{ '--pct': confidenceStroke }}>
                  <strong>{confidenceStroke}%</strong>
                </div>
                <p>{confidenceRows.length ? `Dựa trên ${confidenceRows.length} đề xuất đã tạo.` : 'Chưa có dữ liệu, hãy tạo đề xuất cấp phát.'}</p>
              </div>
            </div>

            <div className="trm-ai-decision-dashboard">
              <div className="trm-ai-decision-dashboard__intro">
                <div className="trm-ai-decision-dashboard__intro-chip">
                  <span>Workflow mới</span>
                  <strong>{Number(aiDecisionActionSummary?.new || 0)}</strong>
                </div>
                <div className="trm-ai-decision-dashboard__intro-chip">
                  <span>Cảnh báo BMI</span>
                  <strong>{(aiBmiTimeline?.alerts || []).length}</strong>
                </div>
                <div className="trm-ai-decision-dashboard__intro-chip">
                  <span>Đề xuất cấp phát</span>
                  <strong>{equipmentRecommendRows.length}</strong>
                </div>
                <div className="trm-ai-decision-dashboard__intro-chip">
                  <span>Hành động trang bị</span>
                  <strong>{((aiResourceOptimization?.action_candidates?.maintenance_review || []).length + (aiResourceOptimization?.action_candidates?.redistribution || []).length)}</strong>
                </div>
              </div>

              <div className="trm-ai-decision-grid trm-ai-decision-grid--health">
                <article className="trm-ai-decision-card">
                  <div className="trm-ai-decision-card__head">
                    <div className="trm-ai-decision-card__head-main">
                      <span className="trm-ai-decision-card__icon">{Icons.results}</span>
                      <div>
                        <h4>Nhập BMI theo kỳ</h4>
                        <p className="trm-ai-decision-card__subtitle">Lưu theo kỳ, chống trùng bản ghi cùng bucket và tạo workflow khi có rủi ro.</p>
                      </div>
                    </div>
                    <div className="trm-ai-decision-card__head-meta">
                      <span className="trm-badge">Đầu vào sức khỏe</span>
                    </div>
                  </div>
                  <form onSubmit={handleBmiAnalyze} className="trm-ai-bmi-form">
                    <div className="trm-ai-bmi-form__group">
                      <div className="trm-ai-bmi-form__group-head">
                        <label>Thông tin cơ bản</label>
                        <span>Quân nhân và chu kỳ theo dõi</span>
                      </div>
                      <div className="trm-ai-bmi-form__grid trm-ai-bmi-form__grid--2">
                        <select className="trm-select" value={bmiForm.soldier_id} onChange={(e) => setBmiForm((prev) => ({ ...prev, soldier_id: e.target.value }))}>
                          {canonicalSoldiers.map((s) => <option key={s.soldier_id} value={s.soldier_id}>{s.display_code} - {s.full_name}</option>)}
                        </select>
                        <select className="trm-select" value={bmiForm.period_type} onChange={(e) => setBmiForm((prev) => ({ ...prev, period_type: e.target.value }))}>
                          {BMI_PERIOD_OPTIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                        </select>
                        <input className="trm-input" type="number" min="1" placeholder="Chiều cao (cm)" value={bmiForm.height_cm} onChange={(e) => setBmiForm((prev) => ({ ...prev, height_cm: e.target.value }))} required />
                        <input className="trm-input" type="number" min="1" placeholder="Cân nặng (kg)" value={bmiForm.weight_kg} onChange={(e) => setBmiForm((prev) => ({ ...prev, weight_kg: e.target.value }))} required />
                      </div>
                    </div>
                    <div className="trm-ai-bmi-form__group">
                      <div className="trm-ai-bmi-form__group-head">
                        <label>Chỉ số sinh tồn</label>
                        <span>Bổ sung để AI đánh giá chính xác hơn</span>
                      </div>
                      <div className="trm-ai-bmi-form__grid trm-ai-bmi-form__grid--4">
                        <input className="trm-input" type="number" min="60" max="220" placeholder="HA tâm thu" value={bmiForm.systolic} onChange={(e) => setBmiForm((prev) => ({ ...prev, systolic: e.target.value }))} />
                        <input className="trm-input" type="number" min="40" max="140" placeholder="HA tâm trương" value={bmiForm.diastolic} onChange={(e) => setBmiForm((prev) => ({ ...prev, diastolic: e.target.value }))} />
                        <input className="trm-input" type="number" min="35" max="220" placeholder="Nhịp tim nghỉ" value={bmiForm.resting_heart_rate} onChange={(e) => setBmiForm((prev) => ({ ...prev, resting_heart_rate: e.target.value }))} />
                        <input className="trm-input" type="number" min="70" max="100" placeholder="SpO2 (%)" value={bmiForm.spo2} onChange={(e) => setBmiForm((prev) => ({ ...prev, spo2: e.target.value }))} />
                      </div>
                    </div>
                    <div className="trm-ai-bmi-form__action">
                      <p>Phân tích sẽ đồng thời cập nhật lịch sử BMI và khởi tạo hành động theo dõi nếu phát hiện bất thường.</p>
                      <button className="trm-btn trm-btn--primary" type="submit" disabled={aiWidgetLoading}>{Icons.ai} Phân tích & lưu bản ghi</button>
                    </div>
                  </form>

                  {aiBmiResult && (
                    <div className="trm-ai-bmi-result-card">
                      <div className="trm-ai-bmi-result-card__title">Kết quả phân tích kỳ hiện tại</div>
                      <div className="trm-ai-bmi-result-card__kpi">
                        <div><span>BMI</span><strong>{aiBmiResult.bmi} ({aiBmiResult.status})</strong></div>
                        <div><span>Sức khỏe luyện tập</span><strong>{aiBmiResult.health_index ?? '--'}/100</strong></div>
                        <div><span>Huyết áp</span><strong>{aiBmiResult.systolic || '--'}/{aiBmiResult.diastolic || '--'}</strong></div>
                      </div>
                      <div className="trm-ai-bmi-result-card__meta">
                        <span>TB binh chủng: {aiBmiResult.compare_branch_avg}</span>
                        <span>TB đơn vị: {aiBmiResult.compare_unit_avg}</span>
                        <span>{aiBmiResult.saved_mode === 'updated_existing_period' ? 'Đã cập nhật bản ghi kỳ hiện tại' : 'Đã tạo bản ghi mới'}</span>
                      </div>
                      {aiBmiResult?.suggested_action?.action_id && (
                        <div className="trm-ai-decision-inline-actions">
                          <span className="trm-badge" style={{ background: getAiDecisionStatusMeta(aiBmiResult.suggested_action.status).bg, color: getAiDecisionStatusMeta(aiBmiResult.suggested_action.status).color }}>
                            Workflow: {getAiDecisionStatusMeta(aiBmiResult.suggested_action.status).label}
                          </span>
                          <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={() => handleUpdateAiDecisionActionStatus(aiBmiResult.suggested_action.action_id, 'reviewing')}>
                            Đang xem xét
                          </button>
                          <button className="trm-btn trm-btn--sm trm-btn--primary" type="button" onClick={() => handleUpdateAiDecisionActionStatus(aiBmiResult.suggested_action.action_id, 'applied')}>
                            Đánh dấu đã áp dụng
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </article>

                <article className="trm-ai-decision-card">
                  <div className="trm-ai-decision-card__head">
                    <div className="trm-ai-decision-card__head-main">
                      <span className="trm-ai-decision-card__icon">{Icons.trendUp}</span>
                      <div>
                        <h4>BMI theo thời gian</h4>
                        <p className="trm-ai-decision-card__subtitle">Xu hướng, cảnh báo và insight hành động theo dữ liệu lịch sử.</p>
                      </div>
                    </div>
                    <div className="trm-ai-decision-card__head-meta">
                      <span className="trm-badge">{(aiBmiTimeline?.timeline || []).length} kỳ dữ liệu</span>
                    </div>
                  </div>
                  <div className="trm-ai-bmi-timeline-shell">
                    <div className="trm-ai-bmi-timeline-shell__chart">
                      <BmiTimelineChart lines={aiBmiTimeline?.lines || []} timeline={aiBmiTimeline?.timeline || []} alerts={aiBmiTimeline?.alerts || []} getAlertClass={getAlertClass} />
                    </div>
                    <aside className="trm-ai-bmi-timeline-shell__stats">
                      <div>
                        <span>Xu hướng hiện tại</span>
                        <strong>{bmiAnalysis?.trend_label || 'Chưa đủ dữ liệu'}</strong>
                      </div>
                      <div>
                        <span>Mức rủi ro</span>
                        <strong>{bmiAnalysis?.risk_level || 'N/A'}</strong>
                      </div>
                      <div>
                        <span>Cảnh báo phát hiện</span>
                        <strong>{(aiBmiTimeline?.alerts || []).length}</strong>
                      </div>
                    </aside>
                  </div>
                  <div className={`trm-ai-bmi-conclusion trm-ai-bmi-conclusion--${bmiAssessmentTone}`}>
                    <div className="trm-ai-bmi-conclusion__head">
                      <strong>{bmiAssessmentLabel}</strong>
                      <span className="trm-badge">Insight tổng hợp</span>
                    </div>
                    <p>{bmiAnalysis?.trend_label || 'Chưa đủ dữ liệu phân tích'}</p>
                    {bmiLatest ? (
                      <div className="trm-ai-bmi-conclusion__chips">
                        <span>BMI hiện tại: {bmiLatest.bmi ?? '--'}</span>
                        <span>HA: {bmiLatest.systolic || '--'}/{bmiLatest.diastolic || '--'}</span>
                        <span>Health index: {bmiLatest.health_index ?? '--'}</span>
                      </div>
                    ) : (
                      <div className="trm-ai-empty-note">Chưa đủ dữ liệu phân tích</div>
                    )}
                    {(bmiAnalysis?.recommendation_actions || []).length > 0 && (
                      <ul>
                        {bmiAnalysis.recommendation_actions.slice(0, 3).map((text, idx) => <li key={`bmi-reco-${idx}`}>{text}</li>)}
                      </ul>
                    )}
                  </div>
                </article>
              </div>

              <div className="trm-ai-decision-grid trm-ai-decision-grid--logistics">
                <article className="trm-ai-decision-card">
                  <div className="trm-ai-decision-card__head">
                    <div className="trm-ai-decision-card__head-main">
                      <span className="trm-ai-decision-card__icon">{Icons.equipment}</span>
                      <div>
                        <h4>Gợi ý cấp phát thông minh</h4>
                        <p className="trm-ai-decision-card__subtitle">Lý do rõ ràng, độ ưu tiên và rủi ro thiếu hàng cho từng quân nhân.</p>
                      </div>
                    </div>
                    <div className="trm-ai-decision-card__head-meta">
                      <span className="trm-badge">{equipmentRecommendRows.length} đề xuất</span>
                    </div>
                  </div>
                  <div className="trm-ai-recommend-toolbar">
                    <label className="trm-ai-field trm-ai-field--wide">
                      <span>Nhiệm vụ</span>
                      <select className="trm-select" value={aiMission} onChange={(e) => setAiMission(e.target.value)}>
                        {MISSION_LOOKUP_OPTIONS.map((mission) => <option key={mission} value={mission}>{mission}</option>)}
                      </select>
                    </label>
                    <label className="trm-ai-field">
                      <span>Đơn vị</span>
                      <select className="trm-select" value={aiRecommendUnit} onChange={(e) => setAiRecommendUnit(e.target.value)}>
                        <option value="">Tất cả đơn vị</option>
                        {unitsList.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                      </select>
                    </label>
                    <label className="trm-ai-field">
                      <span>Quy mô</span>
                      <select className="trm-select" value={aiRecommendLimit} onChange={(e) => setAiRecommendLimit(Number(e.target.value || 12))}>
                        {[5, 8, 12, 20].map((limit) => <option key={limit} value={limit}>{limit} quân nhân</option>)}
                      </select>
                    </label>
                    <div className="trm-ai-recommend-toolbar__action">
                      <button className="trm-btn trm-btn--primary" onClick={handleEquipmentRecommend} disabled={aiWidgetLoading}>{Icons.ai} Tạo đề xuất</button>
                    </div>
                  </div>

                  <div className="trm-ai-recommend-scroll-panel">
                    <div className="trm-ai-recommend-list">
                      {equipmentRecommendRows.map((row) => {
                      const dedupeKey = `allocation:${row.soldier_id}:${aiMission}`;
                      const actionItem = decisionActionsByDedupe.get(dedupeKey);
                      const actionMeta = getAiDecisionStatusMeta(actionItem?.status);
                      const isPending = actionItem?.action_id && aiDecisionPendingIds.includes(actionItem.action_id);
                      return (
                        <article key={row.soldier_id || row.user_id} className="trm-ai-recommend-item">
                          <div className="trm-ai-recommend-item__top">
                            <div className="trm-ai-recommend-item__identity">
                              <span>Mã quân nhân</span>
                              <strong>{row.soldier_code || '--'}</strong>
                              <small>{row.soldier_name || 'Không có họ tên'}</small>
                            </div>
                            <div className="trm-ai-recommend-item__badges">
                              <span className="trm-badge" style={{ background: row.confidence === 'Cao' ? 'rgba(34,197,94,0.12)' : row.confidence === 'Trung bình' ? 'rgba(212,160,23,0.12)' : 'rgba(198,40,40,0.12)', color: row.confidence === 'Cao' ? '#22c55e' : row.confidence === 'Trung bình' ? '#8a6d1d' : '#C62828' }}>
                                Tin cậy: {row.confidence || '--'}
                              </span>
                              <span className="trm-badge">Ưu tiên: {row.priority || '--'}</span>
                            </div>
                          </div>
                          <div className="trm-ai-recommend-item__equip">
                            <span>Trang bị đề xuất</span>
                            <strong>{row.display_equipment}</strong>
                          </div>
                          <div className="trm-ai-recommend-item__meta">
                            <span>Mức ưu tiên: {getAiPriorityLabel(row.priority)}</span>
                            <span>Rủi ro thiếu hàng: {row.shortage_risk ? 'Có' : 'Thấp'}</span>
                            <span>Điểm tin cậy: {row.confidence_score != null ? `${Math.round(Number(row.confidence_score) * 100)}%` : '--'}</span>
                          </div>
                          {(row.rationale_items || []).length > 0 && (
                            <ul className="trm-ai-recommend-item__reasons">
                              {row.rationale_items.slice(0, 3).map((txt, idx) => <li key={`${row.soldier_id}-r-${idx}`}>{txt}</li>)}
                            </ul>
                          )}
                          <div className="trm-ai-recommend-item__actions">
                            <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={() => handleUseAllocationForSimulation(row)}>
                              {Icons.zap} Áp dụng mô phỏng
                            </button>
                            {!actionItem && (
                              <button
                                className="trm-btn trm-btn--sm trm-btn--primary"
                                type="button"
                                onClick={() => handleCreateAiDecisionAction({
                                  category: 'allocation',
                                  action_type: 'allocation_apply',
                                  dedupe_key: dedupeKey,
                                  title: `Đề xuất cấp phát cho ${row.soldier_code || row.soldier_name || row.soldier_id}`,
                                  description: row.reason || 'Đề xuất cấp phát theo AI',
                                  priority: row.priority || 'medium',
                                  confidence: row.confidence_score,
                                  risk_level: row.shortage_risk ? 'medium' : 'low',
                                  source_ref: row.source_ref || null,
                                  payload: {
                                    soldier_id: row.soldier_id,
                                    mission: aiMission,
                                    recommended_items: row.recommended_items || []
                                  }
                                })}
                              >
                                {Icons.save} Lưu đề xuất
                              </button>
                            )}
                            {actionItem && (
                              <>
                                <span className="trm-badge" style={{ background: actionMeta.bg, color: actionMeta.color }}>Luồng xử lý: {actionMeta.label}</span>
                                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" disabled={isPending} onClick={() => handleUpdateAiDecisionActionStatus(actionItem.action_id, 'reviewing')}>
                                  Xem xét
                                </button>
                                <button className="trm-btn trm-btn--sm trm-btn--primary" type="button" disabled={isPending} onClick={() => handleUpdateAiDecisionActionStatus(actionItem.action_id, 'applied')}>
                                  Xác nhận áp dụng
                                </button>
                                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" disabled={isPending} onClick={() => handleUpdateAiDecisionActionStatus(actionItem.action_id, 'closed')}>
                                  Đóng
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                      })}
                      {!equipmentRecommendRows.length && (
                        <div className="trm-ai-empty-note trm-ai-empty-note--rich">Chưa có đề xuất cấp phát. Hãy chọn nhiệm vụ, đơn vị và quy mô, sau đó bấm Tạo đề xuất để AI phân tích.</div>
                      )}
                    </div>
                    {equipmentRecommendRows.length > 2 && (
                      <div className="trm-ai-recommend-scroll-hint">Cuộn để xem thêm đề xuất</div>
                    )}
                  </div>
                </article>

                <article className="trm-ai-decision-card">
                  <div className="trm-ai-decision-card__head">
                    <div className="trm-ai-decision-card__head-main">
                      <span className="trm-ai-decision-card__icon">{Icons.equipment}</span>
                      <div>
                        <h4>Trang bị: bảo trì, sử dụng, tối ưu</h4>
                        <p className="trm-ai-decision-card__subtitle">Bảng phân tích điều hành: hiệu quả sử dụng, rủi ro hỏng, tồn kho và đề xuất xử lý.</p>
                      </div>
                    </div>
                    <div className="trm-ai-decision-card__head-meta">
                      <span className="trm-badge">Tối ưu tài nguyên</span>
                    </div>
                  </div>

                  <div className="trm-ai-equipment-overview-cards">
                    {(aiResourceOptimization?.overview_cards || []).map((card) => (
                      <div key={card.key} className={`trm-ai-equipment-overview-card trm-ai-equipment-overview-card--${card.tone || 'ok'}`}>
                        <span>{card.label}</span>
                        <strong>{card.value}</strong>
                      </div>
                    ))}
                    {!(aiResourceOptimization?.overview_cards || []).length && (
                      <div className="trm-ai-empty-note">Chưa có dữ liệu tổng quan trang bị trong kỳ này.</div>
                    )}
                  </div>

                  <div className="trm-ai-equipment-section-title">Phân tích nhóm sử dụng</div>
                  <div className="trm-ai-equipment-insight-columns">
                    <div className="trm-ai-equipment-insight-panel">
                      <h5>Nhóm sử dụng hiệu quả</h5>
                      <ul>
                        {(aiUsageAnalysis?.ranking_efficient_users || []).slice(0, 4).map((item, idx) => (
                          <li key={`eff-${idx}`}>{resolveSoldierCode(item.soldier_id)} • điểm {item.efficiency_score}</li>
                        ))}
                      </ul>
                      {!((aiUsageAnalysis?.ranking_efficient_users || []).length) && <div className="trm-ai-empty-note">Chưa có dữ liệu hiệu quả sử dụng.</div>}
                    </div>
                    <div className="trm-ai-equipment-insight-panel">
                      <h5>Nhóm nguy cơ hỏng nhanh</h5>
                      <ul>
                        {(aiUsageAnalysis?.ranking_break_fast_users || []).slice(0, 4).map((item, idx) => (
                          <li key={`risk-${idx}`}>{resolveSoldierCode(item.soldier_id)} • rủi ro {item.break_risk_score}</li>
                        ))}
                      </ul>
                      {!((aiUsageAnalysis?.ranking_break_fast_users || []).length) && <div className="trm-ai-empty-note">Chưa có dữ liệu nguy cơ hỏng nhanh.</div>}
                    </div>
                  </div>

                  <div className="trm-ai-equipment-section-title">Phân tích tồn kho và phân bổ</div>
                  <div className="trm-ai-equipment-insight-columns">
                    <div className="trm-ai-equipment-insight-panel">
                      <h5>Trang bị tồn kho lâu</h5>
                      <ul>
                        {(aiResourceOptimization?.long_stock_items || []).slice(0, 4).map((item, idx) => (
                          <li key={`long-stock-${idx}`}>{item.equipment_name} • tồn {item.current_stock} • dùng/tháng {item.monthly_usage}</li>
                        ))}
                      </ul>
                      {!((aiResourceOptimization?.long_stock_items || []).length) && <div className="trm-ai-empty-note">Chưa có trang bị tồn kho lâu cần điều phối.</div>}
                    </div>
                    <div className="trm-ai-equipment-insight-panel">
                      <h5>Trang bị cấp phát dư</h5>
                      <ul>
                        {(aiResourceOptimization?.over_allocation_items || []).slice(0, 4).map((item, idx) => (
                          <li key={`over-allocation-${idx}`}>{item.equipment_name} • tồn {item.current_stock} • nhu cầu {item.required_stock}</li>
                        ))}
                      </ul>
                      {!((aiResourceOptimization?.over_allocation_items || []).length) && <div className="trm-ai-empty-note">Chưa ghi nhận cấp phát dư trong kỳ.</div>}
                    </div>
                  </div>

                  <div className="trm-ai-equipment-section-title">Hành động tối ưu cần xử lý</div>
                  <div className="trm-ai-equipment-action-list">
                    {[...(aiResourceOptimization?.action_candidates?.maintenance_review || []).slice(0, 3), ...(aiResourceOptimization?.action_candidates?.redistribution || []).slice(0, 3)].map((item, idx) => {
                      const dedupeKey = `equipment:${item.action_type}:${item.equipment_id}`;
                      const actionItem = decisionActionsByDedupe.get(dedupeKey);
                      const actionMeta = getAiDecisionStatusMeta(actionItem?.status);
                      const isPending = actionItem?.action_id && aiDecisionPendingIds.includes(actionItem.action_id);
                      return (
                        <div key={`${item.equipment_id}-${idx}`} className="trm-ai-equipment-action-item">
                          <div>
                            <strong>{item.equipment_name}</strong>
                            <div className="trm-ai-equipment-action-item__tags">
                              <span className="trm-badge">{getAiActionTypeLabel(item.action_type)}</span>
                              <span className="trm-badge">Ưu tiên: {getAiPriorityLabel(item.priority)}</span>
                            </div>
                            <p>{item.message}</p>
                          </div>
                          <div className="trm-ai-equipment-action-item__controls">
                            {!actionItem && (
                              <button
                                className="trm-btn trm-btn--sm trm-btn--primary"
                                type="button"
                                onClick={() => handleCreateAiDecisionAction({
                                  category: 'equipment',
                                  action_type: item.action_type,
                                  dedupe_key: dedupeKey,
                                  title: `Xử lý trang bị ${item.equipment_name}`,
                                  description: item.message,
                                  priority: item.priority || 'medium',
                                  risk_level: item.priority === 'high' ? 'high' : 'medium',
                                  payload: {
                                    equipment_id: item.equipment_id,
                                    equipment_name: item.equipment_name,
                                    source: 'ai_resource_optimization'
                                  }
                                })}
                              >
                                {Icons.save} Tạo xử lý
                              </button>
                            )}
                            {actionItem && (
                              <>
                                <span className="trm-badge" style={{ background: actionMeta.bg, color: actionMeta.color }}>{actionMeta.label}</span>
                                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" disabled={isPending} onClick={() => handleUpdateAiDecisionActionStatus(actionItem.action_id, 'applied')}>
                                  Đánh dấu đã áp dụng
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {!((aiResourceOptimization?.action_candidates?.maintenance_review || []).length || (aiResourceOptimization?.action_candidates?.redistribution || []).length) && (
                      <div className="trm-ai-empty-note trm-ai-empty-note--rich">Hiện chưa có hành động tối ưu trang bị cần xử lý trong kỳ này.</div>
                    )}
                  </div>
                </article>
              </div>

              <div className="trm-ai-decision-workflow">
                <h4><span className="trm-ai-decision-workflow__title-icon">{Icons.report}</span> Luồng xử lý AI hỗ trợ ra quyết định</h4>
                <div className="trm-ai-decision-workflow__summary">
                  {Object.entries(AI_DECISION_STATUS_META).map(([key, meta]) => (
                    <div key={`decision-${key}`}>
                      <span className="trm-badge" style={{ background: meta.bg, color: meta.color }}>{meta.label}</span>
                      <strong>{Number(aiDecisionActionSummary?.[key] || 0)}</strong>
                    </div>
                  ))}
                </div>
                <div className="trm-ai-decision-workflow__list">
                  {(aiDecisionActions || []).slice(0, 8).map((item) => {
                    const statusMeta = getAiDecisionStatusMeta(item?.status);
                    const isPending = aiDecisionPendingIds.includes(String(item.action_id || ''));
                    return (
                      <article key={item.action_id}>
                        <div>
                          <strong>{item.title}</strong>
                          <p>{item.description || 'Không có mô tả chi tiết.'}</p>
                        </div>
                        <div className="trm-ai-decision-workflow__item-meta">
                          <span className="trm-badge" style={{ background: statusMeta.bg, color: statusMeta.color }}>{statusMeta.label}</span>
                          <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" disabled={isPending} onClick={() => handleUpdateAiDecisionActionStatus(item.action_id, 'reviewing')}>Xem xét</button>
                          <button className="trm-btn trm-btn--sm trm-btn--primary" type="button" disabled={isPending} onClick={() => handleUpdateAiDecisionActionStatus(item.action_id, 'applied')}>Áp dụng</button>
                          <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" disabled={isPending} onClick={() => handleUpdateAiDecisionActionStatus(item.action_id, 'closed')}>Đóng</button>
                        </div>
                      </article>
                    );
                  })}
                  {!aiDecisionActions.length && <div className="trm-ai-empty-note trm-ai-empty-note--workflow">Chưa có hành động AI nào được tạo. Hãy lưu đề xuất từ các thẻ bên trên để bắt đầu luồng xử lý.</div>}
                </div>
              </div>
            </div>

            <div className="trm-table-container" style={{ padding: 14 }}>
              <h4 style={{ margin: '0 0 10px' }}>{Icons.alertTriangle} Cảnh báo AI tổng thể</h4>
              <div style={{ display: 'grid', gap: 8 }}>
                {(aiCommandDashboard?.anomalies || []).map((item, idx) => (
                  <div key={`${item.area}-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--trm-bg-elevated)', borderRadius: 8, padding: 10 }}>
                    <span className={getAlertClass(item.level)}>{item.level}</span>
                    <div style={{ fontSize: '0.82rem' }}><strong>{item.area}</strong> - {item.unit}: {item.warning}</div>
                  </div>
                ))}
                {!(aiCommandDashboard?.anomalies || []).length && (
                  <div className="trm-empty-state trm-empty-state--small"><p>Không có bất thường mới trong kỳ hiện tại.</p></div>
                )}
              </div>
              <div style={{ marginTop: 10 }}>
                <h5 style={{ margin: '0 0 6px' }}>Gợi ý AI hành động</h5>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', display: 'grid', gap: 6 }}>
                  {(aiCommandDashboard?.ai_suggestions || []).map((text, idx) => <li key={idx}>{text}</li>)}
                </ul>
                {!(aiCommandDashboard?.ai_suggestions || []).length && <div style={{ fontSize: '0.82rem', color: 'var(--trm-text-muted)' }}>Chưa có đề xuất hành động mới.</div>}
              </div>
            </div>

            <div className="trm-table-container" style={{ padding: 14 }}>
              <h4 style={{ margin: '0 0 10px' }}>{Icons.ai} Mô phỏng AI theo dữ liệu đầu vào</h4>
              {aiLastAppliedSoldier && (
                <div className="trm-ai-widget-message trm-ai-widget-message--success" style={{ marginBottom: 10 }}>
                  Đang sẵn sàng mô phỏng cho mã quân nhân: <strong>{aiLastAppliedSoldier}</strong>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <button className="trm-btn trm-btn--ghost trm-btn--sm" type="button" onClick={handleApplyLatestForSimulation}>
                  {Icons.refresh} Nạp dữ liệu gần nhất
                </button>
              </div>
              <form onSubmit={handleRunAiSimulation} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                <div className="trm-ai-grid-field">
                  <label>Quân nhân</label>
                  <select className="trm-select" value={aiSimulationForm.soldier_id} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, soldier_id: e.target.value }))}>
                    {canonicalSoldiers.map((s) => <option key={s.soldier_id} value={s.soldier_id}>{s.display_code} - {s.full_name}</option>)}
                  </select>
                </div>
                <div className="trm-ai-grid-field">
                  <label>Điểm bắn</label>
                  <input className="trm-input" type="number" min="0" step="0.1" value={aiSimulationForm.shooting_score} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, shooting_score: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Thời gian chạy</label>
                  <input className="trm-input" type="number" min="0" step="0.1" value={aiSimulationForm.running_time} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, running_time: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Số lần chống đẩy</label>
                  <input className="trm-input" type="number" min="0" value={aiSimulationForm.push_up_count} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, push_up_count: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Chuyên cần (%)</label>
                  <input className="trm-input" type="number" min="0" max="100" value={aiSimulationForm.attendance} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, attendance: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Thời gian hoàn thành</label>
                  <input className="trm-input" type="number" min="0" value={aiSimulationForm.completion_time} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, completion_time: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Chiều cao (m)</label>
                  <input className="trm-input" type="number" min="1" step="0.01" value={aiSimulationForm.height} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, height: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Cân nặng (kg)</label>
                  <input className="trm-input" type="number" min="1" step="0.1" value={aiSimulationForm.weight} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, weight: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Kỳ phân tích BMI</label>
                  <select className="trm-select" value={aiSimulationForm.period_type} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, period_type: e.target.value }))}>
                    {BMI_PERIOD_OPTIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                </div>
                <div className="trm-ai-grid-field">
                  <label>Trang bị</label>
                  <select className="trm-select" value={aiSimulationForm.equipment_id} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, equipment_id: e.target.value }))}>
                    {equipmentCatalog.map((eq) => <option key={eq.equipment_id} value={eq.equipment_id}>{resolveEquipmentCode(eq.equipment_id)} - {eq.name}</option>)}
                  </select>
                </div>
                <div className="trm-ai-grid-field">
                  <label>Giờ sử dụng</label>
                  <input className="trm-input" type="number" min="0" value={aiSimulationForm.usage_hours} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, usage_hours: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Số lần hỏng</label>
                  <input className="trm-input" type="number" min="0" value={aiSimulationForm.damage_count} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, damage_count: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field">
                  <label>Lịch sử sửa chữa</label>
                  <input className="trm-input" type="number" min="0" value={aiSimulationForm.repair_history} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, repair_history: e.target.value }))} />
                </div>
                <div className="trm-ai-grid-field" style={{ gridColumn: '1 / -1' }}>
                  <label>Ghi chú mô phỏng</label>
                  <textarea className="trm-textarea" rows={2} placeholder="Ví dụ: dữ liệu dùng cho diễn tập tuần 2 hoặc điều kiện giả lập đặc biệt..." value={aiSimulationForm.note} onChange={(e) => setAiSimulationForm((prev) => ({ ...prev, note: e.target.value }))} />
                </div>
                <button className="trm-btn trm-btn--primary" type="submit" style={{ gridColumn: '1 / -1' }} disabled={aiWidgetLoading}>{Icons.zap} Chạy mô phỏng AI</button>
              </form>

              {aiSimulationPersistState.status !== 'idle' && (
                <div className={`trm-ai-widget-message ${aiSimulationPersistState.status === 'saved' ? 'trm-ai-widget-message--success' : aiSimulationPersistState.status === 'error' ? 'trm-ai-widget-message--error' : ''}`} style={{ marginTop: 10 }}>
                  <strong>Trạng thái lưu lịch sử:</strong> {aiSimulationPersistState.message}
                </div>
              )}

              {aiSimulationResult && (
                <div className="trm-ai-sim-result-grid" style={{ marginTop: 12 }}>
                  {(() => {
                    const vi = aiSimulationResult.du_lieu_tieng_viet || {};
                    const trainingData = vi.huan_luyen || aiSimulationResult.training || {};
                    const bmiData = vi.suc_khoe_bmi || aiSimulationResult.bmi || {};
                    const equipmentData = vi.trang_bi || aiSimulationResult.equipment || {};
                    return (
                      <>
                  <article className="trm-ai-sim-result-card trm-ai-sim-result-card--training">
                    <strong>Huấn luyện</strong>
                    <div className="trm-ai-sim-result-card__main">{trainingData.ket_qua_du_doan || trainingData.predicted_result || 'Chưa có'}</div>
                    <div>Rủi ro: {trainingData.muc_rui_ro || trainingData.risk_level || 'Chưa có'}</div>
                    <div>Điểm yếu: {(trainingData.diem_yeu || trainingData.weakness || []).join(', ') || 'Chưa ghi nhận'}</div>
                    <div>Khuyến nghị: {(trainingData.khuyen_nghi || trainingData.recommendation || []).join(' | ') || 'Chưa có khuyến nghị'}</div>
                  </article>
                  <article className="trm-ai-sim-result-card trm-ai-sim-result-card--bmi">
                    <strong>BMI</strong>
                    <div className="trm-ai-sim-result-card__main">{bmiData.bmi ?? 'Chưa có'}</div>
                    <div>Phân loại: {bmiData.phan_loai || bmiData.status || 'Chưa có'}</div>
                    <div>Rủi ro: {bmiData.muc_rui_ro || bmiData.risk_level || 'Chưa có'}</div>
                    <div>Xu hướng: {bmiData.xu_huong || bmiData.trend || 'Chưa có'}</div>
                  </article>
                  <article className="trm-ai-sim-result-card trm-ai-sim-result-card--equipment">
                    <strong>Trang bị</strong>
                    <div className="trm-ai-sim-result-card__main">{equipmentData.trang_thai || equipmentData.status || 'Chưa có'}</div>
                    <div>Dự báo hỏng sau: {equipmentData.so_ngay_du_bao_hong || equipmentData.predicted_failure_days || 'Chưa có'} ngày</div>
                    <div>Hành động: {equipmentData.hanh_dong || equipmentData.action || 'Chưa có'}</div>
                  </article>
                      </>
                    );
                  })()}
                </div>
              )}

              {aiSimulationResult && (
                <div style={{ marginTop: 10 }}>
                  <button className="trm-btn trm-btn--ghost trm-btn--sm" type="button" onClick={handleExportSimulationJson}>{Icons.download} Xuất JSON kết quả</button>
                  <button className="trm-btn trm-btn--sm" type="button" style={{ marginLeft: 8 }} onClick={handleSaveSimulationBmi} disabled={aiWidgetLoading}>{Icons.save} Lưu BMI từ mô phỏng</button>
                </div>
              )}

              {
                <div className="trm-ai-history-panel" style={{ marginTop: 14 }}>
                  <div className="trm-ai-history-panel__head">
                    <h5 style={{ margin: 0 }}>Lịch sử mô phỏng gần đây</h5>
                    <div className="trm-ai-history-meta">
                      <span className="trm-badge">Nguồn: {aiHistorySource || 'backend-system-config'}</span>
                      <span className="trm-badge">Tổng bản ghi: {Number(aiHistoryMeta?.total || filteredHistoryRows.length)}</span>
                      {aiHistoryMeta?.filters?.selected_unit_label
                        ? <span className="trm-badge">Bộ lọc đơn vị backend: {aiHistoryMeta.filters.selected_unit_label}</span>
                        : <span className="trm-badge">Phạm vi backend: Toàn bộ đơn vị</span>}
                      {aiHistoryMeta?.filters?.scope_unit_label && (
                        <span className="trm-badge">Phạm vi quyền: {aiHistoryMeta.filters.scope_unit_label}</span>
                      )}
                      <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={loadSimulationHistory} disabled={aiHistoryLoading}>{Icons.refresh} Tải lại backend</button>
                    </div>
                    <div className="trm-ai-history-filters">
                      <select className="trm-select trm-select--sm" value={aiHistoryUnitFilter} onChange={(e) => setAiHistoryUnitFilter(normalizeUnitFilterValue(e.target.value))}>
                        <option value="">Tất cả đơn vị</option>
                        {unitsList.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                      </select>
                      <input className="trm-input trm-input--sm" placeholder="Mã quân nhân" value={aiHistorySoldierFilter} onChange={(e) => setAiHistorySoldierFilter(e.target.value)} />
                      <input className="trm-input trm-input--sm" placeholder="Tên quân nhân" value={aiHistoryNameFilter} onChange={(e) => setAiHistoryNameFilter(e.target.value)} />
                      <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={handleExportSimulationHistoryCsv}>{Icons.download} Xuất CSV lịch sử</button>
                      <button className="trm-btn trm-btn--sm trm-btn--danger" type="button" onClick={handleClearAllHistory}>{Icons.trash} Xóa toàn bộ</button>
                    </div>
                  </div>
                  {aiHistoryError && (
                    <div className="trm-ai-widget-message trm-ai-widget-message--error" style={{ marginBottom: 8 }}>
                      {aiHistoryError}
                    </div>
                  )}
                  {aiHistoryLoading && (
                    <div className="trm-ai-empty-note" style={{ marginBottom: 8 }}>Đang tải lịch sử mô phỏng từ backend...</div>
                  )}
                  {!aiHistoryLoading && !currentHistoryRows.length && aiSimulationHistory.length > 0 && aiHistoryNameFilter.trim() && (
                    <div className="trm-ai-empty-note" style={{ marginBottom: 8 }}>
                      Dữ liệu từ backend có sẵn nhưng đang bị lọc theo tên quân nhân. Hãy xóa bộ lọc tên để xem đầy đủ.
                    </div>
                  )}
                  <div className="trm-hscroll-wrap">
                    <table className="trm-table trm-table--simulation-history">
                      <thead>
                        <tr><th className="trm-col-time">Thời điểm</th><th className="trm-col-soldier">Quân nhân</th><th className="trm-col-unit">Đơn vị</th><th className="trm-col-result">KQ huấn luyện</th><th className="trm-col-risk">Rủi ro</th><th className="trm-col-bmi">BMI</th><th className="trm-col-equipment">Trạng thái TB</th><th className="trm-col-source">Nguồn</th><th className="trm-col-save">Lưu</th><th className="trm-col-actions">Tác vụ</th></tr>
                      </thead>
                      <tbody>
                      {currentHistoryRows.map((item) => (
                        <Fragment key={item.id}>
                          <tr>
                            <td className="trm-col-time">{new Date(item.created_at).toLocaleString('vi-VN')}</td>
                            <td className="trm-col-soldier"><div className="trm-ai-history-cell trm-ai-history-cell--soldier" title={item.soldier_name ? `${resolveSoldierCode(item.soldier_id)} - ${item.soldier_name}` : resolveSoldierCode(item.soldier_id)}>{item.soldier_name ? `${resolveSoldierCode(item.soldier_id)} - ${item.soldier_name}` : resolveSoldierCode(item.soldier_id)}</div></td>
                            <td className="trm-col-unit"><div className="trm-ai-history-cell" title={item.unit || 'Chưa có đơn vị'}>{item.unit || '--'}</div></td>
                            <td className="trm-col-result">
                              <span className="trm-badge trm-ai-history-cell" title={item.training_result || 'Chưa có'} style={{ background: item.training_result === 'Đạt' ? 'rgba(34,197,94,0.12)' : 'rgba(198,40,40,0.12)', color: item.training_result === 'Đạt' ? '#22c55e' : '#C62828' }}>
                                {item.training_result}
                              </span>
                            </td>
                            <td className="trm-col-risk">
                              <span className="trm-badge" style={{ background: item.risk_level === 'Cao' ? 'rgba(198,40,40,0.12)' : item.risk_level === 'Trung bình' ? 'rgba(212,160,23,0.12)' : 'rgba(34,197,94,0.12)', color: item.risk_level === 'Cao' ? '#C62828' : item.risk_level === 'Trung bình' ? '#8a6d1d' : '#22c55e' }}>
                                {item.risk_level}
                              </span>
                            </td>
                            <td className="trm-col-bmi">{item.bmi}</td>
                            <td className="trm-col-equipment"><div className="trm-ai-history-cell" title={item.equipment_status || 'Chưa có trạng thái trang bị'}>{item.equipment_status || '--'}</div></td>
                            <td className="trm-col-source"><div className="trm-ai-history-cell" title={item.source_data || 'Chưa có nguồn'}>{item.source_data || '--'}</div></td>
                            <td className="trm-col-save">
                              <span className="trm-badge" style={{ background: item.save_status === 'saved' ? 'rgba(34,197,94,0.12)' : 'rgba(212,160,23,0.12)', color: item.save_status === 'saved' ? '#1E8E49' : '#8a6d1d' }}>
                                {item.save_status === 'saved' ? 'Đã lưu backend' : 'Chưa rõ'}
                              </span>
                            </td>
                            <td className="trm-col-actions">
                              <div className="trm-ai-history-actions">
                                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={() => handleApplyHistoryToSimulation(item)}>{Icons.refresh} Nạp lại</button>
                                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={() => setAiSelectedHistoryId((prev) => (String(prev) === String(item.id) ? '' : String(item.id)))}>{Icons.eye} Chi tiết</button>
                                <button className="trm-btn trm-btn--sm trm-btn--ghost" type="button" onClick={() => handleDeleteHistoryItem(item.id)}>{Icons.trash} Xóa</button>
                              </div>
                            </td>
                          </tr>
                          {String(aiSelectedHistoryId) === String(item.id) && (
                            <tr>
                              <td colSpan={10}>
                                <div className="trm-ai-history-detail">
                                  <div><strong>Người chạy:</strong> {item.actor_name || item.actor_id || 'Không xác định'}</div>
                                  <div><strong>Thời điểm lưu:</strong> {item.saved_at ? new Date(item.saved_at).toLocaleString('vi-VN') : '--'}</div>
                                  <div><strong>Nguồn dữ liệu:</strong> {item.source_data || '--'}</div>
                                  <div><strong>Ghi chú:</strong> {item.note || 'Không có'}</div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))}
                      {!currentHistoryRows.length && (
                        <tr>
                          <td colSpan={10} style={{ textAlign: 'center', color: 'var(--trm-text-muted)' }}>
                            Chưa có dữ liệu lịch sử phù hợp bộ lọc hiện tại.
                          </td>
                        </tr>
                      )}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, fontSize: '0.8rem' }}>
                    <span>Hiển thị {currentHistoryRows.length}/{filteredHistoryRows.length} lịch sử</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button className="trm-btn trm-btn--ghost trm-btn--sm" disabled={safeHistoryPage <= 1} onClick={() => setAiHistoryPage((prev) => Math.max(1, prev - 1))}>Trước</button>
                      <span>Trang {safeHistoryPage}/{totalHistoryPages}</span>
                      <button className="trm-btn trm-btn--ghost trm-btn--sm" disabled={safeHistoryPage >= totalHistoryPages} onClick={() => setAiHistoryPage((prev) => Math.min(totalHistoryPages, prev + 1))}>Sau</button>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
        )}
      </div>
    );
  };

  /* ==========================================
     RENDER: REPORTS
     ========================================== */
  const renderReports = () => {
    const unitAnalysis = aiAnalysis?.unit_analysis || [];
    const cb = aiAnalysis?.classification_breakdown || {};
    const completedSessions = sessions.filter(s => s.status === 'completed');
    const cancelledSessions = sessions.filter(s => s.status === 'cancelled');
    const avgScore = evaluations.length > 0 ? (evaluations.reduce((s, e) => s + e.avg_total, 0) / evaluations.length).toFixed(1) : 0;
    const topPerformers = evaluations.filter(e => e.classification === 'xuat_sac' || e.classification === 'tot').length;
    const needsImprovement = evaluations.filter(e => e.classification === 'can_cai_thien').length;
    // Training type breakdown
    const typeBreakdown = {};
    sessions.forEach(s => { typeBreakdown[s.training_type] = (typeBreakdown[s.training_type] || 0) + 1; });

    return (
      <div className="trm-reports">
        <div className="trm-toolbar trm-toolbar--uniform"><div className="trm-toolbar__left"><ViMonthPicker className="trm-input trm-input--uniform" value={filterPeriod} onChange={e => setFilterPeriod(e.target.value)} /><select className="trm-select trm-select--uniform" value={filterUnit} onChange={e => setFilterUnit(e.target.value)}><option value="">Tất cả đơn vị</option>{unitsList.map(u => <option key={u} value={u}>{u}</option>)}</select></div><div className="trm-toolbar__right"><button className="trm-btn trm-btn--primary" onClick={handleExportExcel}>{Icons.download} Xuất báo cáo Excel</button></div></div>

        {/* Enhanced Summary */}
        <div className="trm-reports__summary"><h3>Tổng kết tháng {filterPeriod}</h3>
          <div className="trm-reports__stats-row">
            <div className="trm-rstat"><strong>{sessions.length}</strong><span>Buổi HL</span></div>
            <div className="trm-rstat trm-rstat--success"><strong>{completedSessions.length}</strong><span>Hoàn thành</span></div>
            <div className="trm-rstat trm-rstat--warning"><strong>{cancelledSessions.length}</strong><span>Huỷ bỏ</span></div>
            <div className="trm-rstat"><strong>{evaluations.length}</strong><span>Đã đánh giá</span></div>
            <div className="trm-rstat trm-rstat--primary"><strong>{avgScore}</strong><span>Điểm TB</span></div>
            <div className="trm-rstat trm-rstat--accent"><strong>{aiAnalysis?.tri || 0}</strong><span>TRI</span></div>
          </div>
        </div>

        {/* Classification Overview + Type Breakdown side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 }}>
          <div className="trm-panel"><div className="trm-panel__header"><h3>{Icons.results} Phân loại xếp hạng</h3></div><div className="trm-panel__body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Xuất sắc', value: cb.xuat_sac || 0, color: '#22c55e' },
                { label: 'Tốt', value: cb.tot || 0, color: '#6FAF8F' },
                { label: 'Đạt', value: cb.dat || 0, color: '#D4A017' },
                { label: 'Cần cải thiện', value: cb.can_cai_thien || 0, color: '#C62828' }
              ].map((item, idx) => {
                const total = evaluations.length || 1;
                const pct = ((item.value / total) * 100).toFixed(0);
                return (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: item.color, flexShrink: 0 }}></span>
                    <span style={{ flex: 1, fontSize: '0.82rem', color: 'var(--trm-text-secondary)' }}>{item.label}</span>
                    <strong style={{ fontSize: '0.82rem', minWidth: 30, textAlign: 'right' }}>{item.value}</strong>
                    <div style={{ width: 100, height: 8, background: 'var(--trm-bg-hover)', borderRadius: 4, overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: item.color, borderRadius: 4, transition: 'width 0.5s' }}></div></div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--trm-text-muted)', minWidth: 35, textAlign: 'right' }}>{pct}%</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--trm-border)' }}>
              <div style={{ textAlign: 'center' }}><div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#22c55e' }}>{topPerformers}</div><div style={{ fontSize: '0.7rem', color: 'var(--trm-text-muted)' }}>Đạt chuẩn (XS+T)</div></div>
              <div style={{ textAlign: 'center' }}><div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#C62828' }}>{needsImprovement}</div><div style={{ fontSize: '0.7rem', color: 'var(--trm-text-muted)' }}>Cần cải thiện</div></div>
              <div style={{ textAlign: 'center' }}><div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--trm-text-primary)' }}>{avgScore}</div><div style={{ fontSize: '0.7rem', color: 'var(--trm-text-muted)' }}>Điểm TB chung</div></div>
            </div>
          </div></div>

          <div className="trm-panel"><div className="trm-panel__header"><h3>{Icons.calendar} Loại huấn luyện</h3></div><div className="trm-panel__body">
            {Object.keys(typeBreakdown).length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {Object.entries(typeBreakdown).map(([type, count], idx) => {
                  const typeInfo = TRAINING_TYPES.find(t => t.value === type);
                  const total = sessions.length || 1;
                  return (
                    <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: typeInfo?.color || '#6b7280', flexShrink: 0 }}></span>
                      <span style={{ flex: 1, fontSize: '0.82rem', color: 'var(--trm-text-secondary)' }}>{typeInfo?.label || type}</span>
                      <strong style={{ fontSize: '0.82rem' }}>{count}</strong>
                      <div style={{ width: 80, height: 8, background: 'var(--trm-bg-hover)', borderRadius: 4, overflow: 'hidden' }}><div style={{ width: `${(count / total) * 100}%`, height: '100%', background: typeInfo?.color || '#6b7280', borderRadius: 4 }}></div></div>
                    </div>
                  );
                })}
                <div style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--trm-text-muted)' }}>Tổng: {sessions.length} buổi • Hoàn thành: {completedSessions.length} ({sessions.length > 0 ? ((completedSessions.length / sessions.length) * 100).toFixed(0) : 0}%)</div>
              </div>
            ) : <div className="trm-empty-state trm-empty-state--small"><p>Chưa có phiên huấn luyện</p></div>}
          </div></div>
        </div>

        {unitAnalysis.length > 0 && (
          <div className="trm-table-container" style={{ marginTop: 24 }}><h3 style={{ padding: '0 0 12px' }}>Kết quả theo đơn vị</h3>
            <table className="trm-table"><thead><tr><th>Đơn vị</th><th>Số QN</th><th>Điểm TB</th><th>Vắng</th><th>Xếp loại</th><th>Tiến độ</th></tr></thead>
              <tbody>{unitAnalysis.map((u, i) => { const cls = classifyFn(u.avg_score); const ci = CLASSIFICATION_MAP[cls]; const pct = Math.min(u.avg_score, 100); return (
                <tr key={i}><td><strong>{u.unit}</strong></td><td>{u.soldier_count}</td><td><strong style={{ color: u.avg_score >= 70 ? '#16a34a' : u.avg_score >= 60 ? '#D4A017' : '#C62828' }}>{u.avg_score}</strong></td><td>{u.total_absences}</td><td><span className="trm-class-badge" style={{ backgroundColor: ci?.bg, color: ci?.color }}>{ci?.label}</span></td>
                <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ flex: 1, height: 8, background: 'var(--trm-bg-hover)', borderRadius: 4, overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: ci?.color || '#6b7280', borderRadius: 4 }}></div></div><span style={{ fontSize: '0.72rem', fontWeight: 600 }}>{pct}%</span></div></td></tr>); })}</tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  /* ==========================================
     MODALS
     ========================================== */
  const renderSessionModal = () => (
    <div className="trm-modal-overlay" onClick={() => { setShowSessionModal(false); setEditingSession(null); }}>
      <div className="trm-modal trm-modal--themed trm-modal--session-xl" onClick={e => e.stopPropagation()}>
        <div className="trm-modal__header"><h3>{editingSession ? 'Sửa buổi HL' : 'Tạo buổi HL mới'}</h3><button className="trm-modal__close" onClick={() => { setShowSessionModal(false); setEditingSession(null); }}>{Icons.x}</button></div>
        <form className="trm-modal__body trm-session-modal__body" onSubmit={handleCreateSession}>
          <div className="trm-form-group">
            <label>Chương trình <span style={{ color: '#C62828' }}>*</span></label>
            <select
              className="trm-select"
              value={sessionForm.program_id || ''}
              onChange={(e) => {
                const nextProgramId = e.target.value;
                setSessionForm((prev) => {
                  const previousAutoTitle = buildSessionTitleFromProgram(prev.program_id, {
                    excludeSessionId: editingSession?.session_id
                  });
                  const nextAutoTitle = buildSessionTitleFromProgram(nextProgramId, {
                    excludeSessionId: editingSession?.session_id
                  });
                  const shouldReplaceTitle = !prev.title || prev.title === previousAutoTitle || / - Buổi huấn luyện số \d+$/i.test(String(prev.title));
                  return {
                    ...prev,
                    program_id: nextProgramId,
                    title: shouldReplaceTitle ? nextAutoTitle : prev.title
                  };
                });
              }}
              required
            >
              <option value="">-- Chọn chương trình --</option>
              {programs.map((program) => (
                <option key={program.program_id} value={program.program_id}>{program.title}</option>
              ))}
            </select>
            <small style={{ color: 'var(--trm-text-muted)' }}>
              Buổi huấn luyện là phần con của chương trình. Không có chương trình sẽ không thể tạo buổi HL.
            </small>
          </div>
          <div className="trm-form-group"><label>Tiêu đề</label><input type="text" className="trm-input" placeholder="VD: Huấn luyện chiến thuật" value={sessionForm.title} onChange={e => setSessionForm(p => ({ ...p, title: e.target.value }))} required /></div>
          <div className="trm-form-group"><label>Loại huấn luyện</label>
            <div className="trm-type-buttons">{TRAINING_TYPES.map(t => (<button key={t.value} type="button" className={`trm-type-btn ${sessionForm.training_type === t.value ? 'active' : ''}`} style={{ '--type-color': t.color }} onClick={() => setSessionForm(p => ({ ...p, training_type: t.value }))}><span style={{ backgroundColor: t.color }}></span>{t.label}</button>))}</div>
          </div>
          <div className="trm-form-group">
            <label>Thiết lập theo loại huấn luyện</label>
            <div className="trm-assignment-score-card" style={{ marginBottom: 0 }}>
              <div className="trm-assignment-score-card__title">Thiết lập tối ưu cho {TRAINING_TYPES.find((item) => item.value === sessionForm.training_type)?.label || 'loại huấn luyện'}</div>
              <div className="trm-assignment-score-grid">
                {(TRAINING_TYPE_SETUP_FIELDS[sessionForm.training_type] || []).map((field) => (
                  <div key={field.key} className="trm-form-group" style={{ marginBottom: 0 }}>
                    <label>{field.label}</label>
                    {field.type === 'select' ? (
                      <select
                        className="trm-select"
                        value={sessionForm.type_setup?.[field.key] || ''}
                        onChange={(e) => setSessionForm((prev) => ({
                          ...prev,
                          type_setup: {
                            ...(prev.type_setup || {}),
                            [field.key]: e.target.value
                          }
                        }))}
                      >
                        <option value="">-- Chọn --</option>
                        {(field.options || []).map((optionValue) => (
                          <option key={optionValue} value={optionValue}>{optionValue}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        className="trm-input"
                        value={sessionForm.type_setup?.[field.key] || ''}
                        placeholder={field.placeholder || ''}
                        onChange={(e) => setSessionForm((prev) => ({
                          ...prev,
                          type_setup: {
                            ...(prev.type_setup || {}),
                            [field.key]: e.target.value
                          }
                        }))}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="trm-form-row trm-form-row--session-6col">
            <div className="trm-form-group"><label>Ngày</label><ViDatePicker value={sessionForm.date} onChange={e => setSessionForm(p => ({ ...p, date: e.target.value }))} required /></div>
            <div className="trm-form-group"><label>Bắt đầu</label><input type="time" className="trm-input" value={sessionForm.start_time} onChange={e => setSessionForm(p => ({ ...p, start_time: e.target.value }))} /></div>
            <div className="trm-form-group"><label>Kết thúc</label><input type="time" className="trm-input" value={sessionForm.end_time} onChange={e => setSessionForm(p => ({ ...p, end_time: e.target.value }))} /></div>
            <div className="trm-form-group"><label>Thời lượng (phút)</label><input type="number" min="0" className="trm-input" value={sessionForm.duration} onChange={e => setSessionForm(p => ({ ...p, duration: Number(e.target.value || 0) }))} /></div>
            <div className="trm-form-group"><label>Thời tiết</label><select className="trm-select" value={sessionForm.weather} onChange={e => setSessionForm(p => ({ ...p, weather: e.target.value }))}>{WEATHER_OPTIONS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}</select></div>
            <div className="trm-form-group"><label>Nhiệt độ (°C)</label><input type="number" className="trm-input" value={sessionForm.temperature} onChange={e => setSessionForm(p => ({ ...p, temperature: Number(e.target.value || 0) }))} /></div>
          </div>
          <div className="trm-form-row trm-form-row--session-4col">
            <div className="trm-form-group"><label>Địa điểm</label><input type="text" className="trm-input" value={sessionForm.location} onChange={e => setSessionForm(p => ({ ...p, location: e.target.value }))} /></div>
            <div className="trm-form-group"><label>Đơn vị</label><select className="trm-select" value={sessionForm.unit} onChange={e => setSessionForm(p => ({ ...p, unit: e.target.value }))}><option value="">Tất cả</option>{unitsList.map(u => <option key={u} value={u}>{u}</option>)}</select></div>
            <div className="trm-form-group">
              <label>Người phụ trách huấn luyện</label>
              <select
                className="trm-select"
                value={sessionForm.instructor_id || ''}
                onChange={e => setSessionForm(p => ({ ...p, instructor_id: e.target.value }))}
              >
                <option value="">-- Chưa gán --</option>
                {canonicalSoldiers
                  .slice()
                  .sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || ''), 'vi'))
                  .map((soldier) => (
                    <option key={soldier.soldier_id} value={soldier.soldier_id}>
                      {formatInstructorOption(soldier)}
                    </option>
                  ))}
              </select>
            </div>
            <div className="trm-form-group"><label>Trạng thái</label><select className="trm-select" value={sessionForm.status} onChange={e => setSessionForm(p => ({ ...p, status: e.target.value }))}>{Object.entries(SESSION_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
          </div>
          <div className="trm-form-group"><label>Mô tả</label><textarea className="trm-textarea" rows={2} value={sessionForm.description} onChange={e => setSessionForm(p => ({ ...p, description: e.target.value }))} /></div>
          <div className="trm-form-group"><label>Ghi chú</label><textarea className="trm-textarea" rows={2} value={sessionForm.note} onChange={e => setSessionForm(p => ({ ...p, note: e.target.value }))} /></div>

          <div className="trm-form-group trm-session-modal__equipment">
            <label>Trang bị sử dụng</label>
            <div className="trm-session-modal__equipment-list">
              {(sessionForm.equipment_usages || []).map((row, idx) => (
                <div key={`${row.equipment_id || 'row'}-${idx}`} className="trm-session-modal__equipment-row">
                  <div className="trm-form-group"><label>Thiết bị</label><select className="trm-select" value={row.equipment_id || ''} onChange={(e) => setSessionForm((prev) => ({ ...prev, equipment_usages: (prev.equipment_usages || []).map((item, itemIdx) => itemIdx === idx ? { ...item, equipment_id: e.target.value } : item) }))}><option value="">-- Chọn --</option>{equipmentCatalog.map((eq) => <option key={eq.equipment_id} value={eq.equipment_id}>{eq.name} ({resolveEquipmentCode(eq.equipment_id, eq.equipment_id)})</option>)}</select></div>
                  <div className="trm-form-group"><label>Số lượng</label><input type="number" min="1" className="trm-input" value={row.quantity || 1} onChange={(e) => setSessionForm((prev) => ({ ...prev, equipment_usages: (prev.equipment_usages || []).map((item, itemIdx) => itemIdx === idx ? { ...item, quantity: Number(e.target.value || 1) } : item) }))} /></div>
                  <div className="trm-form-group"><label>Thời gian dùng (phút)</label><input type="number" min="0" className="trm-input" value={row.usage_duration || 0} onChange={(e) => setSessionForm((prev) => ({ ...prev, equipment_usages: (prev.equipment_usages || []).map((item, itemIdx) => itemIdx === idx ? { ...item, usage_duration: Number(e.target.value || 0) } : item) }))} /></div>
                  <div className="trm-form-group trm-session-modal__equipment-delete"><button type="button" className="trm-btn trm-btn--danger trm-btn--sm" onClick={() => setSessionForm((prev) => ({ ...prev, equipment_usages: (prev.equipment_usages || []).filter((_, itemIdx) => itemIdx !== idx) }))}>{Icons.trash}</button></div>
                </div>
              ))}
              {(sessionForm.equipment_usages || []).length === 0 && (
                <div className="trm-session-modal__equipment-empty">Chưa có trang bị. Bấm Thêm trang bị để khai báo.</div>
              )}
            </div>
            <div className="trm-session-modal__equipment-add">
                <button type="button" className="trm-btn trm-btn--ghost trm-btn--sm" onClick={() => setSessionForm((prev) => ({ ...prev, equipment_usages: [...(prev.equipment_usages || []), { equipment_id: '', quantity: 1, usage_duration: 0 }] }))}>{Icons.plus} Thêm trang bị</button>
            </div>
          </div>
          <div className="trm-modal__actions"><button type="button" className="trm-btn trm-btn--ghost" onClick={() => { setShowSessionModal(false); setEditingSession(null); }}>Hủy</button><button type="submit" className="trm-btn trm-btn--primary" disabled={saving}>{saving ? 'Đang lưu...' : (editingSession ? 'Cập nhật' : 'Tạo mới')}</button></div>
        </form>
      </div>
    </div>
  );

  const renderProgramModal = () => (
    <div className="trm-modal-overlay" onClick={() => { setShowProgramModal(false); setEditingProgram(null); }}>
      <div className="trm-modal trm-modal--program trm-modal--themed" onClick={e => e.stopPropagation()}>
        <div className="trm-modal__header">
          <h3>{Icons.program} {editingProgram ? 'Sửa chương trình' : 'Tạo chương trình huấn luyện'}</h3>
          <button className="trm-modal__close" onClick={() => { setShowProgramModal(false); setEditingProgram(null); }}>{Icons.x}</button>
        </div>
        <form className="trm-modal__body trm-program-modal__body" onSubmit={handleCreateProgram}>
          <div className="trm-program-modal__intro">
            <div className="trm-program-modal__intro-icon">{Icons.training}</div>
            <div>
              <strong>{editingProgram ? 'Cập nhật nội dung chương trình' : 'Thiết lập chương trình theo chuẩn đơn vị'}</strong>
              <p>Điền đầy đủ thông tin cốt lõi để hệ thống hỗ trợ lập buổi huấn luyện, phân công quân nhân và theo dõi tiến độ theo tháng.</p>
            </div>
          </div>

          <section className="trm-program-form-section">
            <div className="trm-program-form-section__title">{Icons.flag} Thông tin cơ bản</div>
            <div className="trm-form-group">
              <label>Tên chương trình</label>
              <input type="text" className="trm-input" placeholder="VD: Huấn luyện chiến thuật nâng cao" value={programForm.title} onChange={e => setProgramForm(p => ({ ...p, title: e.target.value }))} required />
            </div>
            <div className="trm-form-row trm-form-row--3col">
              <div className="trm-form-group"><label>Cấp độ</label><select className="trm-select" value={programForm.level} onChange={e => setProgramForm(p => ({ ...p, level: e.target.value }))}>{LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}</select></div>
              <div className="trm-form-group"><label>Lĩnh vực</label><select className="trm-select" value={programForm.focus_area} onChange={e => setProgramForm(p => ({ ...p, focus_area: e.target.value }))}><option value="">-- Chọn --</option>{TRAINING_TYPES.map(t => <option key={t.value} value={t.label}>{t.label}</option>)}</select></div>
              <div className="trm-form-group"><label>Thời lượng (ngày)</label><input type="number" className="trm-input" min="1" max="365" value={programForm.duration_days} onChange={e => setProgramForm(p => ({ ...p, duration_days: Number(e.target.value) }))} /></div>
            </div>
          </section>

          <section className="trm-program-form-section trm-program-form-section--split">
            <div>
              <div className="trm-program-form-section__title">{Icons.check} Phương pháp đánh giá</div>
              <div className="trm-form-group">
                <label>Hình thức đánh giá</label>
                <select className="trm-select" value={programForm.assessment_method} onChange={e => setProgramForm(p => ({ ...p, assessment_method: e.target.value }))}><option value="Kiểm tra cuối khóa">Kiểm tra cuối khóa</option><option value="Đánh giá liên tục">Đánh giá liên tục</option><option value="Kiểm tra thực hành">Kiểm tra thực hành</option><option value="Đánh giá tổng hợp">Đánh giá tổng hợp</option></select>
              </div>
            </div>

            <div>
              <div className="trm-program-form-section__title">{Icons.target} Mục tiêu huấn luyện</div>
              <div className="trm-form-group">
                <label>Mỗi dòng tương ứng 1 mục tiêu</label>
                <textarea className="trm-textarea trm-textarea--program-objectives" rows={5} placeholder="VD: Nâng cao kỹ năng chiến đấu&#10;Cải thiện thể lực&#10;Chuẩn hóa kỷ luật thao trường" value={programForm.objectives} onChange={e => setProgramForm(p => ({ ...p, objectives: e.target.value }))} />
                <div className="trm-program-objective-preview">
                  {(programForm.objectives || '').split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 4).map((line, index) => (
                    <span key={`${line}-${index}`}>{line}</span>
                  ))}
                  {!(programForm.objectives || '').trim() && <span>Chưa có mục tiêu cụ thể</span>}
                </div>
              </div>
            </div>
          </section>

          <div className="trm-modal__actions"><button type="button" className="trm-btn trm-btn--ghost" onClick={() => { setShowProgramModal(false); setEditingProgram(null); }}>Hủy</button><button type="submit" className="trm-btn trm-btn--primary" disabled={saving}>{saving ? 'Đang lưu...' : (editingProgram ? 'Cập nhật' : 'Tạo chương trình')}</button></div>
        </form>
      </div>
    </div>
  );

  const renderSessionDetailModal = () => {
    if (!showSessionDetail) return null;
    const session = showSessionDetail;
    const focusSoldierId = String(session?.__focusSoldierId || '').trim();
    const focusResultFallback = session?.__focusResult || null;
    const statusMeta = SESSION_STATUS[session.status] || { label: session.status || 'Không xác định', color: '#64748b' };
    const typeMeta = TRAINING_TYPES.find((item) => item.value === session.training_type);
    const weatherLabel = session.weather ? (WEATHER_OPTIONS.find((w) => w.value === session.weather)?.label || session.weather) : 'Không có thời tiết';
    const sessionResults = Array.isArray(session.results) ? session.results : [];
    const usages = Array.isArray(session.equipment_usages) ? session.equipment_usages : [];
    const totalQuantity = usages.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
    const totalDuration = usages.reduce((sum, row) => sum + Number(row.usage_duration || 0), 0);
    const estimatedHourSync = Math.round((totalDuration / 60) * 100) / 100;
    const presentResults = sessionResults.filter((row) => row.present !== false);
    const avgSessionScore = presentResults.length > 0
      ? (presentResults.reduce((sum, row) => sum + Number(row.total_score || 0), 0) / presentResults.length)
      : 0;
    const linkedAssignments = assignments.filter((item) => item.schedule_id === session.session_id);
    const linkedProgram = programs.find((item) => item.program_id === session.program_id);
    const parsedSessionNote = parseSessionNoteWithSetup(session.note || '');
    const setupRows = Object.entries(parsedSessionNote.setup || {}).filter(([, value]) => String(value || '').trim() !== '');
    const usageLeaderboard = [...usages]
      .sort((a, b) => Number(b.usage_duration || 0) - Number(a.usage_duration || 0))
      .slice(0, 3);
    const focusResult = focusSoldierId
      ? sessionResults.find((row) => String(row?.soldier_id || '').trim() === focusSoldierId) || focusResultFallback
      : null;
    const focusSoldier = focusSoldierId
      ? soldiers.find((item) => String(item?.soldier_id || '').trim() === focusSoldierId) || focusResult?.soldier || null
      : null;
    const focusClassification = CLASSIFICATION_MAP[String(focusResult?.classification || '').toLowerCase()] || null;
    const focusPresentLabel = focusResult
      ? (focusResult.present === false ? 'Không có mặt' : 'Có mặt')
      : null;

    return (
      <div className="trm-modal-overlay" onClick={() => setShowSessionDetail(null)}>
        <div className="trm-modal trm-modal--wide trm-modal--session-detail" onClick={e => e.stopPropagation()}>
          <div className="trm-modal__header">
            <h3>{Icons.eye} Chi tiết buổi huấn luyện</h3>
            <button className="trm-modal__close" onClick={() => setShowSessionDetail(null)}>{Icons.x}</button>
          </div>
          <div className="trm-modal__body">
            <div className="trm-session-detail__hero">
              <div className="trm-session-detail__hero-main">
                <h2>{session.title || 'Buổi huấn luyện'}</h2>
                <p>{formatDate(session.date)} • {session.unit || 'Tất cả đơn vị'} • {weatherLabel}</p>
              </div>
              <div className="trm-session-detail__hero-badges">
                <span className="trm-badge" style={{ background: `${statusMeta.color}1f`, color: statusMeta.color }}>{statusMeta.label}</span>
                <span className="trm-badge" style={{ background: `${(typeMeta?.color || '#0A5C36')}1f`, color: typeMeta?.color || '#0A5C36' }}>{typeMeta?.label || session.training_type || 'Loại khác'}</span>
              </div>
            </div>

            <div className="trm-session-detail__stats-grid">
              <div className="trm-detail-field"><label>Chương trình</label><span>{linkedProgram?.title || 'Chưa gắn chương trình'}</span></div>
              <div className="trm-detail-field"><label>Người phụ trách</label><span>{resolveSessionInstructorDisplay(session) || '--'}</span></div>
              <div className="trm-detail-field"><label>Khung giờ</label><span>{session.start_time || '--'} - {session.end_time || '--'}</span></div>
              <div className="trm-detail-field"><label>Địa điểm</label><span>{session.location || '--'}</span></div>
              <div className="trm-detail-field"><label>Thời lượng buổi</label><span>{session.duration || 0} phút</span></div>
              <div className="trm-detail-field"><label>Nhiệt độ</label><span>{session.temperature ?? '--'}°C</span></div>
              <div className="trm-detail-field"><label>Tổng số lượng trang bị</label><span>{totalQuantity}</span></div>
              <div className="trm-detail-field"><label>Tổng thời gian dùng</label><span>{totalDuration} phút</span></div>
              <div className="trm-detail-field"><label>Giờ cộng kho (ước tính)</label><span>{estimatedHourSync} giờ</span></div>
              <div className="trm-detail-field"><label>Quân nhân tham gia</label><span>{presentResults.length}/{sessionResults.length}</span></div>
              <div className="trm-detail-field"><label>Điểm trung bình buổi</label><span>{presentResults.length ? avgSessionScore.toFixed(1) : '--'}</span></div>
              <div className="trm-detail-field"><label>Phân công liên kết</label><span>{linkedAssignments.length}</span></div>
            </div>

            {(parsedSessionNote.noteText || setupRows.length > 0) && (
              <div className="trm-session-detail__note-box">
                <label>Thông tin bổ sung</label>
                {parsedSessionNote.noteText && <p>{parsedSessionNote.noteText}</p>}
                {setupRows.length > 0 && (
                  <div className="trm-session-detail__setup-grid">
                    {setupRows.map(([key, value]) => (
                      <div key={key} className="trm-session-detail__setup-item">
                        <strong>{key.replaceAll('_', ' ')}</strong>
                        <span>{String(value)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {focusSoldierId && (
              <div className="trm-session-detail__focus-soldier">
                <div className="trm-session-detail__focus-head">
                  <div>
                    <label>Chi tiết quân nhân từ dòng đã chọn</label>
                    <h4>{focusSoldier?.full_name || focusResult?.soldier?.full_name || resolveSoldierCode(focusSoldierId, focusSoldierId)}</h4>
                    <p>
                      {resolveSoldierCode(focusSoldierId, '--')} • {focusSoldier?.rank || '--'} • {focusPresentLabel || 'Chưa có dữ liệu có mặt'}
                    </p>
                  </div>
                  <span className="trm-badge" style={{ background: focusClassification?.bg || 'rgba(148,163,184,0.14)', color: focusClassification?.color || '#475569' }}>
                    {focusClassification?.label || focusResult?.classification || 'Chưa xếp loại'}
                  </span>
                </div>

                <div className="trm-session-detail__focus-grid">
                  <div><strong>Kỹ thuật</strong><span>{focusResult?.ky_thuat ?? '--'}</span></div>
                  <div><strong>Thể lực</strong><span>{focusResult?.the_luc ?? '--'}</span></div>
                  <div><strong>Kỷ luật</strong><span>{focusResult?.ky_luat ?? '--'}</span></div>
                  <div><strong>Chuyên cần</strong><span>{focusResult?.chuyen_can ?? '--'}</span></div>
                  <div><strong>Tổng điểm</strong><span>{focusResult?.total_score ?? '--'}</span></div>
                  <div><strong>Ghi chú</strong><span>{focusResult?.note || 'Không có ghi chú'}</span></div>
                </div>
              </div>
            )}

            <div className="trm-session-detail__section">
              <label className="trm-session-detail__section-title">Danh sách trang bị sử dụng</label>
              {usages.length > 0 ? (
                <table className="trm-table" style={{ marginTop: 8 }}>
                  <thead>
                    <tr>
                      <th>Thiết bị</th>
                      <th>Mã</th>
                      <th>Số lượng</th>
                      <th>Thời gian dùng (phút)</th>
                      <th>Giờ cộng kho (ước tính)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usages.map((row, idx) => (
                      <tr key={`${row.equipment_id || 'eq'}-${idx}`}>
                        <td>{row?.equipment?.name || row.equipment_id}</td>
                        <td>{resolveEquipmentCode(row.equipment_id, row.equipment_id)}</td>
                        <td>{row.quantity || 0}</td>
                        <td>{row.usage_duration || 0}</td>
                        <td>{(Math.round((Number(row.usage_duration || 0) / 60) * 100) / 100).toFixed(2)} giờ</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p style={{ color: 'var(--trm-text-muted)', marginTop: 8 }}>Buổi huấn luyện này chưa có dữ liệu trang bị sử dụng.</p>
              )}
            </div>

            {usageLeaderboard.length > 0 && (
              <div className="trm-session-detail__section">
                <label className="trm-session-detail__section-title">Trang bị sử dụng nhiều nhất</label>
                <div className="trm-session-detail__top-usage">
                  {usageLeaderboard.map((row, idx) => (
                    <div key={`usage-top-${idx}`} className="trm-session-detail__top-usage-item">
                      <strong>{idx + 1}. {row?.equipment?.name || 'Thiết bị'}</strong>
                      <span>{resolveEquipmentCode(row.equipment_id, row.equipment_id)} • {row.usage_duration || 0} phút • SL {row.quantity || 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="trm-session-detail__section">
              <label className="trm-session-detail__section-title">Kết quả quân nhân trong buổi</label>
              {sessionResults.length > 0 ? (
                <table className="trm-table" style={{ marginTop: 8 }}>
                  <thead>
                    <tr>
                      <th>Mã QN</th>
                      <th>Họ tên</th>
                      <th>Có mặt</th>
                      <th>Kỹ thuật</th>
                      <th>Thể lực</th>
                      <th>Kỷ luật</th>
                      <th>Chuyên cần</th>
                      <th>Tổng</th>
                      <th>Xếp loại</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessionResults.map((row, idx) => {
                      const soldier = soldiers.find((item) => item.soldier_id === row.soldier_id);
                      const clsMeta = CLASSIFICATION_MAP[String(row.classification || '').toLowerCase()] || null;
                      return (
                        <tr
                          key={`result-${row.result_id || idx}`}
                          className={focusSoldierId && String(row?.soldier_id || '').trim() === focusSoldierId ? 'trm-session-detail__result-row--focus' : ''}
                        >
                          <td>{resolveSoldierCode(row.soldier_id, '--')}</td>
                          <td>{soldier?.full_name || row?.soldier?.full_name || 'Chưa rõ'}</td>
                          <td>{row.present === false ? 'Không' : 'Có'}</td>
                          <td>{row.ky_thuat ?? '--'}</td>
                          <td>{row.the_luc ?? '--'}</td>
                          <td>{row.ky_luat ?? '--'}</td>
                          <td>{row.chuyen_can ?? '--'}</td>
                          <td><strong>{row.total_score ?? '--'}</strong></td>
                          <td>
                            <span className="trm-badge" style={{ background: clsMeta?.bg || 'rgba(100,116,139,0.12)', color: clsMeta?.color || '#475569' }}>
                              {clsMeta?.label || row.classification || '--'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p style={{ color: 'var(--trm-text-muted)', marginTop: 8 }}>Buổi này chưa có dữ liệu điểm quân nhân.</p>
              )}
            </div>

            <div className="trm-session-detail__sync-hint">
              <strong>Ghi chú đồng bộ kho trang bị:</strong> Khi buổi chuyển sang trạng thái Hoàn thành, hệ thống cộng thời gian dùng của từng trang bị vào tổng giờ sử dụng trong kho để phục vụ cảnh báo bảo dưỡng AI.
            </div>
          </div>
          <div className="trm-modal__actions">
            <button className="trm-btn trm-btn--ghost" onClick={() => setShowSessionDetail(null)}>Đóng</button>
          </div>
        </div>
      </div>
    );
  };

  const renderProgramDetailModal = () => {
    if (!showProgramDetail) return null;
    const p = showProgramDetail;
    const ra = assignments.filter(a => a.program_id === p.program_id);
    const linkedSessions = sessions
      .filter((s) => s.program_id === p.program_id)
      .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
    return (
      <div className="trm-modal-overlay" onClick={() => setShowProgramDetail(null)}>
        <div className="trm-modal trm-modal--themed" onClick={e => e.stopPropagation()}>
          <div className="trm-modal__header"><h3>{Icons.eye} Chi tiết chương trình</h3><button className="trm-modal__close" onClick={() => setShowProgramDetail(null)}>{Icons.x}</button></div>
          <div className="trm-modal__body">
            <div style={{marginBottom:16}}><h2 style={{margin:0,color:'var(--trm-text-primary)'}}>{p.title}</h2><p style={{color:'var(--trm-text-muted)',margin:'4px 0'}}>Tạo: {formatDate(p.created_at)}</p></div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:16}}>
              <div className="trm-detail-field"><label>Cấp độ</label><span className={`trm-level-badge trm-level-badge--${p.level||'basic'}`}>{LEVELS.find(l=>l.value===p.level)?.label||'Cơ bản'}</span></div>
              <div className="trm-detail-field"><label>Lĩnh vực</label><span>{p.focus_area||'Đa lĩnh vực'}</span></div>
              <div className="trm-detail-field"><label>Thời lượng</label><span>{p.duration_days} ngày</span></div>
              <div className="trm-detail-field"><label>Đánh giá</label><span>{p.assessment_method||'--'}</span></div>
            </div>
            <div style={{ marginBottom: 12, padding: '10px 12px', border: '1px dashed var(--trm-border)', borderRadius: 10, fontSize: '0.82rem', color: 'var(--trm-text-secondary)' }}>
              Chương trình chỉ phát huy hiệu quả khi đã có buổi huấn luyện gắn chương trình và có phân công quân nhân. Các dữ liệu điểm ở tab Kết quả được tổng hợp từ những buổi huấn này.
            </div>
            {Array.isArray(p.objectives) && p.objectives.length > 0 && (<div style={{marginBottom:16}}><label style={{fontWeight:600,fontSize:'0.85rem',color:'var(--trm-text-secondary)'}}>Mục tiêu:</label><ul style={{margin:'8px 0',paddingLeft:20}}>{p.objectives.map((o,i)=><li key={i} style={{marginBottom:4}}>{o}</li>)}</ul></div>)}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--trm-text-secondary)' }}>Lịch huấn luyện ({linkedSessions.length} buổi):</label>
              {linkedSessions.length > 0 ? (
                <table className="trm-table" style={{ marginTop: 8 }}>
                  <thead><tr><th>Ngày</th><th>Khung giờ</th><th>Đơn vị</th><th>Trạng thái</th></tr></thead>
                  <tbody>
                    {linkedSessions.map((s, i) => {
                      const st = SESSION_STATUS[s.status] || { label: s.status || '--', color: '#64748b' };
                      return (
                        <tr key={s.session_id || i}>
                          <td>{formatDate(s.date)}</td>
                          <td>{s.start_time || '--'} - {s.end_time || '--'}</td>
                          <td>{s.unit || '--'}</td>
                          <td><span className="trm-badge" style={{ background: `${st.color || '#64748b'}22`, color: st.color || '#64748b' }}>{st.label}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p style={{ color: 'var(--trm-text-muted)', fontSize: '0.85rem', marginTop: 8 }}>Chưa có lịch huấn luyện nào gắn với chương trình này. Hãy tạo tại tab Phân công.</p>
              )}
            </div>
            <div><label style={{fontWeight:600,fontSize:'0.85rem',color:'var(--trm-text-secondary)'}}>Phân công ({ra.length}):</label>
              {ra.length > 0 ? <table className="trm-table" style={{marginTop:8}}><thead><tr><th>Quân nhân</th><th>Trạng thái</th><th>Ngày</th></tr></thead><tbody>{ra.map((a,i)=>{const s=soldiers.find(x=>x.soldier_id===a.soldier_id);return <tr key={i}><td>{s?.full_name||'--'}</td><td>{a.status}</td><td>{formatDate(a.assigned_at)}</td></tr>;})}</tbody></table> : <p style={{color:'var(--trm-text-muted)',fontSize:'0.85rem',marginTop:8}}>Chưa có phân công nào.</p>}
            </div>
          </div>
          <div className="trm-modal__actions"><button className="trm-btn trm-btn--ghost" onClick={() => setShowProgramDetail(null)}>Đóng</button><button className="trm-btn trm-btn--primary" onClick={() => { setShowProgramDetail(null); handleCreateSessionFromProgram(p); }}>{Icons.calendar} Tạo buổi HL</button><button className="trm-btn trm-btn--primary" onClick={() => { setShowProgramDetail(null); handleQuickAssignProgram(p.program_id); }}>{Icons.assignment} Phân công ngay</button><button className="trm-btn trm-btn--ghost" onClick={() => { setShowProgramDetail(null); handleEditProgram(p); }}>Sửa</button></div>
        </div>
      </div>
    );
  };

  const renderAssignmentModal = () => (
    <div className="trm-modal-overlay" onClick={() => setShowAssignmentModal(false)}>
      <div className="trm-modal trm-modal--themed trm-modal--assignment-large" onClick={e => e.stopPropagation()}>
        <div className="trm-modal__header"><h3>{Icons.assignment} Phân công mới</h3><button className="trm-modal__close" onClick={() => setShowAssignmentModal(false)}>{Icons.x}</button></div>
        <form className="trm-modal__body" onSubmit={handleCreateAssignment}>
          <div className="trm-form-group">
            <label>Quân nhân</label>
            <select
              className="trm-select"
              value={assignmentForm.soldier_id}
              onChange={(e) => setAssignmentForm((p) => ({ ...p, soldier_id: e.target.value }))}
              required
            >
              <option value="">-- Chọn quân nhân cần cải thiện --</option>
              {eligibleAssignmentSoldiers.map((s) => (
                <option key={s.soldier_id} value={s.soldier_id}>
                  {s.display_code} - {s.full_name} – {s.unit || ''} (điểm gần nhất: {Number(s.weak_score || 0).toFixed(1)})
                </option>
              ))}
            </select>
            <small style={{ color: 'var(--trm-text-muted)' }}>Chỉ hiển thị quân nhân có kết quả chưa tốt/chưa đạt ở các buổi huấn luyện trước.</small>
          </div>
          <div className="trm-form-group">
            <label>Chương trình</label>
            <select
              className="trm-select"
              value={assignmentForm.program_id}
              onChange={(e) => {
                const nextProgramId = e.target.value;
                const nextCandidates = getEligibleSoldiersForAssignment(nextProgramId);
                setAssignmentForm((p) => ({
                  ...p,
                  program_id: nextProgramId,
                  schedule_id: '',
                  soldier_id: nextCandidates.some((item) => item.soldier_id === p.soldier_id)
                    ? p.soldier_id
                    : (nextCandidates[0]?.soldier_id || '')
                }));
              }}
              required
            >
              <option value="">-- Chọn chương trình --</option>
              {programs.map(p => <option key={p.program_id} value={p.program_id}>{p.title}</option>)}
            </select>
          </div>
          <div className="trm-form-group">
            <label>Buổi huấn luyện liên kết</label>
            <select className="trm-select" value={assignmentForm.schedule_id || ''} onChange={e => setAssignmentForm(p => ({ ...p, schedule_id: e.target.value }))}>
              <option value="">-- Tự động gắn buổi gần nhất --</option>
              {sessions
                .filter((s) => !assignmentForm.program_id || s.program_id === assignmentForm.program_id)
                .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0))
                .map((s) => (
                  <option key={s.session_id} value={s.session_id}>{formatDate(s.date)} - {s.title} ({s.unit || 'Tất cả'})</option>
                ))}
            </select>
            {assignmentForm.soldier_id && (() => {
              const soldier = eligibleAssignmentSoldiers.find((item) => item.soldier_id === assignmentForm.soldier_id);
              if (!soldier) return null;
              return (
                <small style={{ color: 'var(--trm-text-muted)' }}>
                  Buổi điểm yếu gần nhất: {soldier.session_title || '--'} {soldier.session_date ? `(${formatDate(soldier.session_date)})` : ''}
                </small>
              );
            })()}
          </div>
          <div className="trm-form-group"><label>Ngày phân công</label><ViDatePicker value={assignmentForm.assigned_at} onChange={e => setAssignmentForm(p => ({ ...p, assigned_at: e.target.value }))} required /></div>
          <div className="trm-form-group"><label>Ghi chú</label><textarea className="trm-textarea" rows={2} value={assignmentForm.feedback} onChange={e => setAssignmentForm(p => ({ ...p, feedback: e.target.value }))} /></div>
          <div className="trm-modal__actions"><button type="button" className="trm-btn trm-btn--ghost" onClick={() => setShowAssignmentModal(false)}>Hủy</button><button type="submit" className="trm-btn trm-btn--primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Phân công'}</button></div>
        </form>
      </div>
    </div>
  );

  const renderScoreModal = () => {
    if (!scoringSession) return null;
    return (
      <div className="trm-modal-overlay" onClick={() => setShowScoreModal(false)}>
        <div className="trm-modal trm-modal--score trm-modal--themed" onClick={e => e.stopPropagation()}>
          <div className="trm-modal__header"><h3>{Icons.edit} Nhập điểm: {scoringSession.title} ({formatDate(scoringSession.date)})</h3><button className="trm-modal__close" onClick={() => setShowScoreModal(false)}>{Icons.x}</button></div>
          <div className="trm-modal__body trm-score-body">
            <div className="trm-score-formula"><strong>Công thức:</strong> Tổng = 0.4×Kỹ thuật + 0.3×Thể lực + 0.2×Kỷ luật + 0.1×Chuyên cần <span style={{marginLeft:16}}>| Chỉ xếp loại khi nhập đủ 4 cột điểm hợp lệ.</span></div>
            <div className="trm-score-table-wrap">
              <table className="trm-table trm-score-table">
                <thead><tr><th>Quân nhân</th><th>Cấp bậc</th><th>Có mặt</th><th>Kỹ thuật</th><th>Thể lực</th><th>Kỷ luật</th><th>Chuyên cần</th><th>Tổng</th><th>Xếp loại</th><th>Ghi chú</th></tr></thead>
                <tbody>
                  {scoreEntries.map((entry, idx) => {
                    const status = getScoreEntryStatus(entry);
                    const ci = CLASSIFICATION_MAP[status.classification] || CLASSIFICATION_MAP.incomplete;
                    const updateScore = (field, rawVal) => {
                      const u = [...scoreEntries];
                      const normalized = normalizeScoreInputValue(rawVal);
                      u[idx] = { ...u[idx], [field]: normalized };
                      setScoreEntries(u);
                    };
                    const hasMissingField = (field) => entry.present !== false && toOptionalScoreNumber(entry[field]) == null;
                    return (
                      <tr key={entry.soldier_id} className={!entry.present ? 'trm-score-row--absent' : (status.kind === 'incomplete' ? 'trm-score-row--incomplete' : '')}>
                        <td><strong>{entry.full_name}</strong></td>
                        <td>{entry.rank || '--'}</td>
                        <td><input type="checkbox" checked={entry.present} onChange={e => { const u = [...scoreEntries]; u[idx] = { ...u[idx], present: e.target.checked }; setScoreEntries(u); }} /></td>
                        <td><input type="number" step="any" className={`trm-score-input ${hasMissingField('ky_thuat') ? 'trm-score-input--missing' : ''}`} min="0" max="100" value={entry.ky_thuat} disabled={!entry.present} onChange={e => updateScore('ky_thuat', e.target.value)} /></td>
                        <td><input type="number" step="any" className={`trm-score-input ${hasMissingField('the_luc') ? 'trm-score-input--missing' : ''}`} min="0" max="100" value={entry.the_luc} disabled={!entry.present} onChange={e => updateScore('the_luc', e.target.value)} /></td>
                        <td><input type="number" step="any" className={`trm-score-input ${hasMissingField('ky_luat') ? 'trm-score-input--missing' : ''}`} min="0" max="100" value={entry.ky_luat} disabled={!entry.present} onChange={e => updateScore('ky_luat', e.target.value)} /></td>
                        <td><input type="number" step="any" className={`trm-score-input ${hasMissingField('chuyen_can') ? 'trm-score-input--missing' : ''}`} min="0" max="100" value={entry.chuyen_can} disabled={!entry.present} onChange={e => updateScore('chuyen_can', e.target.value)} /></td>
                        <td><span style={{fontWeight:700, color: status.kind === 'complete' ? (status.total >= 85 ? '#22c55e' : status.total >= 70 ? '#6FAF8F' : status.total >= 60 ? '#D4A017' : '#C62828') : '#9ca3af'}}>{status.kind === 'complete' ? status.total : '--'}</span></td>
                        <td>{entry.present ? <span className="trm-class-badge" style={{backgroundColor:ci.bg,color:ci.color}}>{status.kind === 'incomplete' ? `Chưa đủ dữ liệu (${status.filledCount}/4)` : ci.label}</span> : <span style={{color:'#9ca3af'}}>Vắng</span>}</td>
                        <td><input type="text" className="trm-input trm-input--sm" placeholder="..." value={entry.note} onChange={e => { const u=[...scoreEntries]; u[idx]={...u[idx],note:e.target.value}; setScoreEntries(u); }} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="trm-modal__actions"><button type="button" className="trm-btn trm-btn--ghost" onClick={() => setShowScoreModal(false)}>Hủy</button><button type="button" className="trm-btn trm-btn--primary" onClick={handleSaveScores} disabled={saving}>{Icons.save} {saving ? 'Đang lưu...' : 'Lưu điểm'}</button></div>
        </div>
      </div>
    );
  };

  const renderSoldierDetailModal = () => {
    if (!showSoldierDetail) return null;
    const s = showSoldierDetail;
    const progress = soldierProgress || { evaluations: [], results: [] };
    const soldierFromList = soldiers.find((item) => item.soldier_id === s.soldier_id);
    const evs = progress.evaluations || [];
    const recentResults = progress.results || [];
    const latestEv = evs.length > 0 ? evs[evs.length - 1] : null;
    const prevEv = evs.length > 1 ? evs[evs.length - 2] : null;
    const triColor = latestEv ? (latestEv.tri_score >= 80 ? '#22c55e' : latestEv.tri_score >= 60 ? '#D4A017' : '#C62828') : '#94A3B8';
    const clsInfo = latestEv ? (CLASSIFICATION_MAP[latestEv.classification] || {}) : {};
    const displayName = s.full_name || s.soldier_name || soldierFromList?.full_name || `Quân nhân ${String(s.soldier_id || '').slice(0, 8)}`;
    const displayRank = s.rank || soldierFromList?.rank || 'Binh nhì';
    const displayUnit = s.unit || soldierFromList?.unit || 'Chưa phân đơn vị';

    const SCORE_STANDARDS = {
      avg_ky_thuat: 70,
      avg_the_luc: 70,
      avg_ky_luat: 70,
      avg_chuyen_can: 75
    };

    const metricCards = latestEv
      ? [
        { key: 'avg_ky_thuat', shortKey: 'KT', label: 'Kỹ thuật', value: Number(latestEv.avg_ky_thuat || 0), color: '#6366f1' },
        { key: 'avg_the_luc', shortKey: 'TL', label: 'Thể lực', value: Number(latestEv.avg_the_luc || 0), color: '#22c55e' },
        { key: 'avg_ky_luat', shortKey: 'KL', label: 'Kỷ luật', value: Number(latestEv.avg_ky_luat || 0), color: '#D4A017' },
        { key: 'avg_chuyen_can', shortKey: 'CC', label: 'Chuyên cần', value: Number(latestEv.avg_chuyen_can || 0), color: '#6FAF8F' }
      ]
      : [];

    const sortedByScore = [...metricCards].sort((a, b) => b.value - a.value);
    const strongestMetric = sortedByScore[0] || null;
    const weakestMetric = sortedByScore[sortedByScore.length - 1] || null;
    const belowStandardMetrics = metricCards.filter((m) => m.value < Number(SCORE_STANDARDS[m.key] || 70));
    const latestLowResult = recentResults.find((row) => Number(row?.total_score || 0) < 60) || recentResults[0] || null;
    const triDelta = latestEv && prevEv ? Number((latestEv.tri_score - prevEv.tri_score).toFixed(2)) : null;
    const scoreDelta = latestEv && prevEv ? Number((latestEv.avg_total - prevEv.avg_total).toFixed(2)) : null;
    const trendTone = triDelta == null ? 'neutral' : triDelta > 0 ? 'up' : triDelta < 0 ? 'down' : 'neutral';
    const triTrendText = triDelta == null
      ? 'Chưa đủ dữ liệu'
      : triDelta > 0
        ? `Tăng ${triDelta}`
        : triDelta < 0
          ? `Giảm ${Math.abs(triDelta)}`
          : 'Ổn định';
    const latestTotalScore = latestEv ? Number(latestEv.avg_total || 0) : null;

    const triReasonLines = [];
    if (belowStandardMetrics.length > 0) {
      triReasonLines.push(`TRI thấp chủ yếu do ${belowStandardMetrics.map((item) => item.label.toLowerCase()).join(' và ')} dưới chuẩn trong kỳ ${latestEv?.period || '--'}.`);
    }
    if (prevEv && Number(latestEv?.avg_total || 0) < Number(prevEv?.avg_total || 0)) {
      triReasonLines.push(`Tổng điểm giảm ${Math.abs(scoreDelta || 0)} điểm so với kỳ ${prevEv.period}.`);
    }
    if (latestLowResult?.session?.title || latestLowResult?.session?.date) {
      triReasonLines.push(`Buổi ảnh hưởng gần nhất: ${latestLowResult?.session?.title || 'Buổi huấn luyện'} (${formatDate(latestLowResult?.session?.date)}).`);
    }

    const capabilityAdvice = [
      belowStandardMetrics.some((m) => m.key === 'avg_ky_thuat') ? 'Tăng phụ đạo kỹ thuật 2 buổi/tuần, ưu tiên nội dung thao tác trọng điểm.' : null,
      belowStandardMetrics.some((m) => m.key === 'avg_the_luc') ? 'Bổ sung giáo án thể lực theo ngưỡng tăng dần và theo dõi VO2/BMI hàng tuần.' : null,
      belowStandardMetrics.some((m) => m.key === 'avg_ky_luat') ? 'Tăng kiểm tra kỷ luật thao trường theo checklist ngắn sau mỗi buổi.' : null,
      belowStandardMetrics.some((m) => m.key === 'avg_chuyen_can') ? 'Theo dõi chuyên cần theo buổi và can thiệp sớm khi vắng 2 buổi liên tiếp.' : null
    ].filter(Boolean);

    const recentRows = recentResults.slice(0, 3).map((row) => {
      const linkedSession = sessions.find((item) => item.session_id === row?.session_id);
      const totalScore = Number(row?.total_score || 0);
      const fieldValues = {
        ky_thuat: row?.ky_thuat,
        the_luc: row?.the_luc,
        ky_luat: row?.ky_luat,
        chuyen_can: row?.chuyen_can
      };
      const filledCount = Object.values(fieldValues).filter((value) => value != null && value !== '').length;
      const dataStatus = row?.present === false
        ? 'Vắng mặt'
        : filledCount < 4
          ? `Chưa đủ dữ liệu (${filledCount}/4)`
          : 'Đủ dữ liệu';
      return {
        ...row,
        linkedSession,
        programTitle: linkedSession
          ? (programs.find((p) => p.program_id === linkedSession.program_id)?.title || 'Chưa gắn chương trình')
          : 'Chưa có dữ liệu chương trình',
        instructorName: linkedSession?.instructor_name || linkedSession?.instructor || 'Chưa có người phụ trách',
        dataStatus,
        totalScore,
        scoreClass: classifyFn(totalScore)
      };
    });

    const openSessionDetailFromResult = async (row) => {
      const sessionId = row?.session_id || row?.session?.session_id || row?.linkedSession?.session_id;
      const focusSoldierId = String(row?.soldier_id || s?.soldier_id || '').trim();
      const focusResult = {
        soldier_id: focusSoldierId || row?.soldier_id,
        ky_thuat: row?.ky_thuat,
        the_luc: row?.the_luc,
        ky_luat: row?.ky_luat,
        chuyen_can: row?.chuyen_can,
        total_score: row?.total_score,
        classification: row?.classification,
        note: row?.note,
        present: row?.present
      };
      if (!sessionId) return;
      try {
        const detail = await api.training.sessions.detail(sessionId);
        if (detail) {
          setShowSessionDetail(withSessionDetailContext(detail, {
            focusSoldierId,
            focusResult,
            source: 'soldier-recent-result'
          }));
          return;
        }
      } catch {
        // Ignore to keep this detail modal non-blocking.
      }

      if (row?.linkedSession) {
        setShowSessionDetail(withSessionDetailContext(row.linkedSession, {
          focusSoldierId,
          focusResult,
          source: 'soldier-recent-result'
        }));
        return;
      }

      const sessionFromList = sessions.find((item) => item.session_id === sessionId);
      if (sessionFromList) {
        setShowSessionDetail(withSessionDetailContext(sessionFromList, {
          focusSoldierId,
          focusResult,
          source: 'soldier-recent-result'
        }));
      }
    };

    const analysisIncomplete = !latestEv || metricCards.length === 0;

    return (
      <div className="trm-modal-overlay" onClick={() => { setShowSoldierDetail(null); setSoldierProgress(null); }}>
        <div className="trm-modal trm-modal--wide trm-modal--themed trm-modal--soldier-analytics" onClick={e => e.stopPropagation()}>
          <div className="trm-detail-hero trm-detail-hero--analytics">
            <div className="trm-detail-hero__bg"></div>
            <div className="trm-detail-hero__content">
              <div className="trm-detail-hero__avatar">{(displayName || 'Q')[0]}</div>
              <div className="trm-detail-hero__info">
                <h2>{displayName}</h2>
                <p>{displayRank} • {displayUnit}</p>
                <div className="trm-detail-hero__subline">Bảng phân tích năng lực huấn luyện cá nhân</div>
              </div>
              <div className="trm-detail-hero__kpi-group">
                <div className="trm-detail-hero__kpi trm-detail-hero__kpi--tri">
                  <span className="trm-detail-hero__kpi-label">TRI</span>
                  <strong style={{ color: triColor }}>{latestEv ? latestEv.tri_score : '--'}</strong>
                  <span className="trm-class-badge" style={{ backgroundColor: clsInfo.bg || 'rgba(148,163,184,0.14)', color: clsInfo.color || '#475569' }}>{clsInfo.label || 'Chưa xếp loại'}</span>
                </div>
                <div className="trm-detail-hero__kpi">
                  <span className="trm-detail-hero__kpi-label">Tổng điểm</span>
                  <strong>{latestEv ? latestTotalScore : '--'}</strong>
                  <small>Kỳ {latestEv?.period || '--'}</small>
                </div>
                <div className={`trm-detail-hero__kpi trm-detail-hero__kpi--trend trm-detail-hero__kpi--trend-${trendTone}`}>
                  <span className="trm-detail-hero__kpi-label">Xu hướng</span>
                  <strong>{triTrendText}</strong>
                  <small>So với kỳ trước</small>
                </div>
              </div>
              <button className="trm-modal__close trm-detail-hero__close" onClick={() => { setShowSoldierDetail(null); setSoldierProgress(null); }}>{Icons.x}</button>
            </div>
          </div>

          <div className="trm-modal__body trm-soldier-analytics__body trm-soldier-analytics__body--dashboard">
            {analysisIncomplete && (
              <div className="trm-ai-inline-warning" style={{ marginBottom: 14 }}>
                Chưa đủ dữ liệu đánh giá để kết luận đầy đủ. Các chỉ số bên dưới đang ở mức tạm tính.
              </div>
            )}

            {latestEv && (
              <div className="trm-soldier-analytics__grid-top">
                <section className="trm-soldier-analytics__panel trm-soldier-analytics__panel--overview">
                  <h4 className="trm-soldier-analytics__panel-title">Tổng quan năng lực hiện tại</h4>
                  <div className="trm-skill-bars trm-skill-bars--analytics">
                    {metricCards.map((sk) => {
                      const standard = Number(SCORE_STANDARDS[sk.key] || 70);
                      const reached = sk.value >= standard;
                      return (
                        <div key={sk.key} className={`trm-skill-bar trm-skill-bar--analytics ${reached ? 'is-good' : 'is-risk'}`}>
                          <div className="trm-skill-bar__header">
                            <span>{sk.label}</span>
                            <span style={{ color: sk.color, fontWeight: 700 }}>{sk.value}</span>
                          </div>
                          <div className="trm-skill-bar__track"><div className="trm-skill-bar__fill" style={{ width: `${Math.min(sk.value, 100)}%`, backgroundColor: sk.color }}></div></div>
                          <div className="trm-skill-bar__meta">
                            <span>Chuẩn tối thiểu: {standard}</span>
                            <span className={`trm-badge ${reached ? 'trm-badge--success' : 'trm-badge--warn'}`}>{reached ? 'Đạt chuẩn' : 'Chưa đạt'}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="trm-detail-total-score">
                    <span>Tổng điểm trung bình hiện tại</span>
                    <strong style={{ fontSize: '1.3rem', color: triColor }}>{latestEv.avg_total}</strong>
                    {scoreDelta != null && (
                      <small className={`trm-soldier-analytics__delta trm-soldier-analytics__delta--${trendTone}`}>
                        {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} so với kỳ trước
                      </small>
                    )}
                  </div>
                </section>

                <section className="trm-soldier-analytics__panel trm-soldier-analytics__panel--insight">
                  <h4 className="trm-soldier-analytics__panel-title">Giải thích TRI và nguyên nhân chính</h4>
                  <div className="trm-soldier-analytics__reason-box">
                    {triReasonLines.length > 0
                      ? triReasonLines.map((line, idx) => <p key={idx}>{line}</p>)
                      : <p>TRI đang ổn định. Chưa ghi nhận dấu hiệu giảm mạnh trong kỳ gần nhất.</p>}
                  </div>
                  <div className="trm-soldier-analytics__insight-grid">
                    <div className="trm-soldier-analytics__insight-item is-good">
                      <span>Điểm mạnh</span>
                      <strong>{strongestMetric ? `${strongestMetric.label} (${strongestMetric.value})` : 'Chưa đủ dữ liệu'}</strong>
                    </div>
                    <div className="trm-soldier-analytics__insight-item is-risk">
                      <span>Điểm yếu</span>
                      <strong>{weakestMetric ? `${weakestMetric.label} (${weakestMetric.value})` : 'Chưa đủ dữ liệu'}</strong>
                    </div>
                    <div className="trm-soldier-analytics__insight-item is-neutral">
                      <span>Xu hướng TRI</span>
                      <strong>
                        {triDelta == null
                          ? 'Chưa đủ dữ liệu so sánh'
                          : triDelta > 0
                            ? `Tăng ${triDelta}`
                            : triDelta < 0
                              ? `Giảm ${Math.abs(triDelta)}`
                              : 'Ổn định'}
                      </strong>
                    </div>
                  </div>
                  <div className="trm-soldier-analytics__advice">
                    <h5>{Icons.ai} Khuyến nghị hành động</h5>
                    <ul>
                      {(capabilityAdvice.length ? capabilityAdvice : ['Duy trì giáo án hiện tại và đánh giá lại sau 2 tuần.']).map((text, idx) => (
                        <li key={idx}>{text}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              </div>
            )}

            {evs.length > 0 && (
              <section className="trm-soldier-analytics__panel trm-soldier-analytics__panel--timeline">
                <h4 className="trm-soldier-analytics__panel-title">Tiến trình theo kỳ</h4>
                <div className="trm-progress-timeline trm-progress-timeline--analytics">
                  {evs.slice(-6).map((ev, i) => {
                    const prev = i > 0 ? evs.slice(-6)[i - 1] : null;
                    const delta = prev ? Number((Number(ev.avg_total || 0) - Number(prev.avg_total || 0)).toFixed(2)) : null;
                    const cl = CLASSIFICATION_MAP[ev.classification] || {};
                    const trendClass = delta == null ? 'neutral' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral';
                    return (
                      <div key={ev.eval_id || i} className="trm-progress-timeline__item trm-progress-timeline__item--analytics">
                        <span className="trm-progress-timeline__period">{ev.period}</span>
                        <div className="trm-progress-timeline__bar"><div style={{ width: `${Math.min(ev.avg_total, 100)}%`, backgroundColor: cl.color }}></div></div>
                        <span className="trm-progress-timeline__score">{ev.avg_total}</span>
                        <span className={`trm-progress-timeline__delta trm-progress-timeline__delta--${trendClass}`}>
                          {delta == null ? '—' : delta > 0 ? `↑ +${delta}` : delta < 0 ? `↓ ${delta}` : '→ 0'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {recentResults.length > 0 && (
              <section className="trm-soldier-analytics__panel trm-soldier-analytics__panel--recent">
                <h4 className="trm-soldier-analytics__panel-title">Kết quả gần nhất (3 buổi)</h4>
                <div className="trm-soldier-analytics__recent-grid">
                  {recentRows.map((r, i) => {
                    const cl = CLASSIFICATION_MAP[r.classification] || CLASSIFICATION_MAP[r.scoreClass] || {};
                    return (
                      <article key={r.result_id || i} className="trm-soldier-analytics__recent-card">
                        <div className="trm-soldier-analytics__recent-head">
                          <div>
                            <h5>{r.session?.title || 'Buổi huấn luyện'}</h5>
                            <p>{formatDate(r.session?.date)} • {r.instructorName}</p>
                          </div>
                          <span className="trm-class-badge" style={{ backgroundColor: cl.bg || 'rgba(148,163,184,0.16)', color: cl.color || '#475569' }}>{cl.label || 'Chưa xếp loại'}</span>
                        </div>

                        <div className="trm-soldier-analytics__recent-program">{Icons.program} {r.programTitle}</div>

                        <div className="trm-soldier-analytics__recent-metrics">
                          <span>KT <strong>{r.ky_thuat ?? '--'}</strong></span>
                          <span>TL <strong>{r.the_luc ?? '--'}</strong></span>
                          <span>KL <strong>{r.ky_luat ?? '--'}</strong></span>
                          <span>CC <strong>{r.chuyen_can ?? '--'}</strong></span>
                          <span className="is-total">Tổng <strong>{r.total_score ?? '--'}</strong></span>
                        </div>

                        <div className="trm-soldier-analytics__recent-meta">
                          <span>{r.dataStatus}</span>
                          {r.note ? <span>Ghi chú: {r.note}</span> : <span>Không có ghi chú bổ sung</span>}
                        </div>

                        {r.session_id && (
                          <div className="trm-soldier-analytics__recent-actions">
                            <button className="trm-btn trm-btn--sm trm-btn--ghost trm-btn--session-detail-link" type="button" onClick={() => openSessionDetailFromResult(r)}>
                              {Icons.eye} Xem chi tiết buổi
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {!latestEv && recentResults.length === 0 && (
              <div className="trm-empty-state" style={{ padding: '40px 0' }}>
                <p style={{ color: 'var(--trm-text-muted)' }}>Chưa có dữ liệu huấn luyện cho quân nhân này.</p>
              </div>
            )}
          </div>

          <div className="trm-modal__actions trm-soldier-analytics__actions">
            <button className="trm-btn trm-btn--ghost" onClick={() => { setShowSoldierDetail(null); setSoldierProgress(null); }}>Đóng</button>
          </div>
        </div>
      </div>
    );
  };

  const renderAiPredictionDetailModal = () => {
    if (!showAiPredictionDetail) return null;
    const row = showAiPredictionDetail;
    const featureImpacts = Array.isArray(row.feature_impacts) ? row.feature_impacts.slice(0, 6) : [];
    const scoreValue = Number(row.score);
    const trendValue = Number(row.trend_score || 0);
    const prevScore = Number.isFinite(scoreValue) ? Number((scoreValue - trendValue).toFixed(2)) : null;
    const weaknessText = Array.isArray(row.weakness) && row.weakness.length ? row.weakness.join(', ') : '--';
    const recommendations = Array.isArray(row.recommendation) ? row.recommendation : [];
    const recommendation2w = recommendations.slice(0, 2).join('; ') || 'Tăng 2-3 buổi thể lực/tuần, giảm vắng mặt, theo dõi lại sau 2 tuần.';
    const recommendation4w = recommendations.slice(2, 5).join('; ') || 'Duy trì cường độ trung bình-cao trong 4 tuần và đánh giá lại bằng AI.';

    return (
      <div className="trm-modal-overlay" onClick={() => setShowAiPredictionDetail(null)}>
        <div className="trm-modal trm-modal--wide trm-modal--ai-prediction-detail" onClick={(e) => e.stopPropagation()}>
          <div className="trm-modal__header">
            <h3>{Icons.ai} Chi tiết dự đoán AI</h3>
            <button className="trm-modal__close" onClick={() => setShowAiPredictionDetail(null)}>{Icons.x}</button>
          </div>
          <div className="trm-modal__body">
            <div className="trm-ai-prediction-detail__hero">
              <div>
                <h4>{row.soldier_name || row.soldier_code || 'Quân nhân'}</h4>
                <p>{row.unit || '--'} • Nguồn: {row.prediction_source || '--'}</p>
              </div>
              <div className={`trm-badge ${String(row.prediction_source || '').toLowerCase().includes('xgboost') ? 'trm-badge--success' : 'trm-badge--warn'}`}>
                {row.prediction_source || '--'}
              </div>
            </div>

            <div className="trm-ai-prediction-detail__stats">
              <div><span>Điểm dự đoán tổng hợp</span><strong>{row.score ?? '--'}</strong></div>
              <div><span>Mức rủi ro</span><strong>{row.risk_level || '--'}</strong></div>
              <div><span>Độ tin cậy</span><strong>{row.confidence_score != null ? `${(Number(row.confidence_score) * 100).toFixed(2)}%` : '--'}</strong></div>
              <div><span>So với kỳ trước</span><strong>{prevScore != null ? `${prevScore} → ${row.score}` : '--'}</strong></div>
            </div>

            <div className="trm-ai-prediction-detail__block">
              <h5>Giải thích AI dễ hiểu</h5>
              <p>{row.quick_explain || row.score_explain || '--'}</p>
            </div>

            <div className="trm-ai-prediction-detail__grid">
              <div className="trm-ai-prediction-detail__block">
                <h5>Yếu tố ảnh hưởng chính</h5>
                {featureImpacts.length ? (
                  <div className="trm-ai-impact-list">
                    {featureImpacts.map((item, idx) => (
                      <div key={`${item.feature || 'f'}-${idx}`} className="trm-ai-impact-list__row">
                        <span>{item.feature || '--'}</span>
                        <strong>{item.impact ?? '--'}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>Chưa có feature impact từ model.</p>
                )}
              </div>
              <div className="trm-ai-prediction-detail__block">
                <h5>Điểm yếu chính</h5>
                <p>{weaknessText}</p>
                <h5>Khuyến nghị 2 tuần</h5>
                <p>{recommendation2w}</p>
                <h5>Khuyến nghị 4 tuần</h5>
                <p>{recommendation4w}</p>
              </div>
            </div>
          </div>
          <div className="trm-modal__actions">
            <button className="trm-btn trm-btn--ghost" onClick={() => setShowAiPredictionDetail(null)}>Đóng</button>
            <button className="trm-btn trm-btn--primary" onClick={() => handleExplainPrediction(row)} disabled={aiExplainLoading}>{Icons.ai} Tạo diễn giải GPT</button>
          </div>
        </div>
      </div>
    );
  };

  /* ==========================================
     CONFIRM DIALOG
     ========================================== */
  const renderConfirmDialog = () => {
    if (!confirmDialog) return null;
    return (
      <div className="trm-modal-overlay" onClick={closeConfirm}>
        <div className="trm-confirm-dialog" onClick={e => e.stopPropagation()}>
          <div className="trm-confirm-dialog__icon">{Icons.alertTriangle}</div>
          <h3>{confirmDialog.title}</h3>
          <p>{confirmDialog.message}</p>
          <div className="trm-confirm-dialog__actions">
            <button className="trm-btn trm-btn--ghost" onClick={closeConfirm}>Hủy</button>
            <button className="trm-btn trm-btn--danger-solid" onClick={doConfirm}>Xác nhận</button>
          </div>
        </div>
      </div>
    );
  };

  /* ==========================================
     MAIN RENDER
     ========================================== */
  return (
    <div className="trm-container trm-container--no-sidebar">
      <main className="trm-main">
        <header className="sm-header">
          <div className="sm-header__info">
            <h1 className="sm-header__title">
              {activeSection === 'dashboard' ? 'Bảng điều hành' : (NAV_ITEMS.find(n => n.id === activeSection)?.label || 'Tổng quan')}
            </h1>
            <p className="sm-header__subtitle">
              {activeSection === 'dashboard' && 'Tổng quan toàn bộ hệ thống huấn luyện và đánh giá kết quả'}
              {activeSection === 'programs' && 'Thiết kế và điều phối chương trình huấn luyện theo mục tiêu'}
              {activeSection === 'assignments' && 'Phân công chiến sĩ theo lịch học, nhiệm vụ và năng lực'}
              {activeSection === 'results' && 'Theo dõi kết quả huấn luyện, điểm số và tiến độ hoàn thành'}
              {activeSection === 'ai' && 'Phân tích AI để tối ưu giáo án, tải huấn luyện và dự báo hiệu suất'}
              {activeSection === 'reports' && 'Tổng hợp báo cáo huấn luyện phục vụ chỉ huy và đánh giá định kỳ'}
            </p>
          </div>
          <div className="sm-header__actions">
            <button className={`trm-btn ${activeSection === 'dashboard' ? 'trm-btn--primary' : 'trm-btn--ghost'}`} onClick={fetchData} disabled={loading}>{Icons.refresh} {loading ? 'Đang tải...' : 'Làm mới'}</button>
          </div>
        </header>
        <div className="trm-content">
          {loading && <div className="trm-loading"><div className="trm-spinner"></div><p>Đang tải dữ liệu...</p></div>}
          {!loading && activeSection === 'dashboard' && renderDashboard()}
          {!loading && activeSection === 'programs' && renderPrograms()}
          {!loading && activeSection === 'assignments' && renderAssignments()}
          {!loading && activeSection === 'results' && renderResults()}
          {!loading && activeSection === 'ai' && renderAI()}
          {!loading && activeSection === 'reports' && renderReports()}
        </div>
      </main>

      {showSessionModal && renderSessionModal()}
      {showSessionDetail && renderSessionDetailModal()}
      {showProgramModal && renderProgramModal()}
      {showProgramDetail && renderProgramDetailModal()}
      {showAssignmentModal && renderAssignmentModal()}
      {showScoreModal && renderScoreModal()}
      {showSoldierDetail && renderSoldierDetailModal()}
      {showAiPredictionDetail && renderAiPredictionDetailModal()}
      {renderConfirmDialog()}
    </div>
  );
}

export default TrainingOpsModule;

