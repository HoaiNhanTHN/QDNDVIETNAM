import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import {
  defaultSystemSettings,
  readSystemSettings,
  SETTINGS_STORAGE_KEY,
  SYSTEM_SETTINGS_EVENT,
  formatDateBySystemSettings,
} from '../utils/systemSettings.js';
import ViDatePicker from '../components/ViDatePicker.jsx';
import realtimeFallback from '../services/realtimeFallback.js';
import {
  buildDecisionTimelineRows,
  getWorkflowStatusLabel,
  summarizeScheduleCreation,
  isNavigationOnlyCtaLabel,
  getBusinessReasonText,
  getNextMaintenanceLifecycleAction
} from './aiMaintenanceWorkflow.js';
import {
  buildStockAlertRows,
  buildReplacementUrgentRows,
  buildStockWorkflowOpenIndex,
  hasDuplicateOpenStockWorkflow,
  buildSingleStockWorkflowPayload,
  validateStockStatusModalPayload
} from './aiStockWorkflow.js';
import DemandFlowPane from './DemandFlowPane.jsx';
import './AiMaintenanceModule.css';
import './EquipmentModule.css';

const Icons = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  target: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  filter: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  ),
  fileText: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  ),
  fileSpreadsheet: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12" />
      <polyline points="7 10 12 15 17 10" />
      <path d="M4 19h16" />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
  chevronRight: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
  chevronLeft: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  ),
  chevronDown: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  chevronUp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="18 15 12 9 6 15" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  list: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  ),
  alertTriangle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  play: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  ),
  box: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  cpu: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
      <rect x="9" y="9" width="6" height="6" />
      <line x1="9" y1="1" x2="9" y2="4" />
      <line x1="15" y1="1" x2="15" y2="4" />
      <line x1="9" y1="20" x2="9" y2="23" />
      <line x1="15" y1="20" x2="15" y2="23" />
      <line x1="20" y1="9" x2="23" y2="9" />
      <line x1="20" y1="14" x2="23" y2="14" />
      <line x1="1" y1="9" x2="4" y2="9" />
      <line x1="1" y1="14" x2="4" y2="14" />
    </svg>
  ),
  brain: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.54" />
      <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.54" />
    </svg>
  ),
  sparkles: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  ),
  alert: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  analytics: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 .49-5" />
      <polyline points="12 7 12 12 15 15" />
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
  xCircle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  checkCircle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  checkBadge: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="8.5 12.5 11 15 15.5 9.5" />
    </svg>
  ),
  equipment: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="2" />
      <circle cx="16" cy="16" r="2" />
      <path d="M9.5 9.5 14.5 14.5" />
      <path d="M6.5 12.5 12.5 6.5" />
      <path d="M14 3h7v7" />
      <path d="M3 14v7h7" />
    </svg>
  ),
  maintenance: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 .6 1.65 1.65 0 0 1-2 0 1.65 1.65 0 0 0-1-.6 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-.6-1 1.65 1.65 0 0 1 0-2 1.65 1.65 0 0 0 .6-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-.6 1.65 1.65 0 0 1 2 0 1.65 1.65 0 0 0 1 .6 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.24.31.41.67.6 1a1.65 1.65 0 0 1 0 2c-.19.33-.36.69-.6 1Z" />
    </svg>
  ),
  activity: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
  zap: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
};

// ============================================
// CONSTANTS
// ============================================
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: Icons.dashboard },
  { id: 'predict', label: 'Dự đoán AI', icon: Icons.brain },
  { id: 'alerts', label: 'Cảnh báo', icon: Icons.alert },
  { id: 'history', label: 'Lịch sử dự đoán', icon: Icons.history },
  { id: 'analytics', label: 'Phân tích', icon: Icons.analytics },
  { id: 'intelligence', label: 'Trung tâm AI', icon: Icons.sparkles }
];

const AIM_TRANSLATIONS = {
  'Tổng quan': 'Overview',
  'Dự đoán AI': 'AI prediction',
  'Cảnh báo': 'Alerts',
  'Lịch sử dự đoán': 'Prediction history',
  'Phân tích': 'Analytics',
  'Trung tâm AI': 'AI center',
  'AI dự đoán lịch bảo dưỡng trang bị dựa trên dữ liệu sử dụng': 'AI predicts maintenance schedules based on usage data',
  'Dự đoán AI theo luồng': 'Guided AI prediction',
  'Về luồng tổng quan': 'Back to overview flow',
  'Đang tải...': 'Loading...',
  'Làm mới': 'Refresh',
  'Tìm kiếm trang bị...': 'Search equipment...',
  'Tìm kiếm cảnh báo...': 'Search alerts...',
  'Tìm kiếm dự đoán...': 'Search predictions...',
  'Ẩn bộ lọc': 'Hide filters',
  'Bộ lọc': 'Filters',
  'Xuất Excel': 'Export Excel',
  'Xuất CSV': 'Export CSV',
  'Tổng hợp tháng': 'Monthly summary',
  'Chạy AI toàn bộ': 'Run AI for all',
  'Loại trang bị': 'Equipment category',
  'Mức rủi ro': 'Risk level',
  'Tất cả': 'All',
  'Cao': 'High',
  'Trung bình': 'Medium',
  'Thấp': 'Low',
  'Chọn trang bị để tạo lịch & dự đoán': 'Select equipment for schedule and prediction',
  'Đang dự đoán...': 'Predicting...',
  'Dự đoán + tạo lịch': 'Predict + create schedule',
  'Tất Cả Mức Độ': 'All severities',
  'Nguy hiểm': 'Critical',
  'Thông tin': 'Info',
  'Tất Cả Loại': 'All categories',
  'Xuất CSV cảnh báo': 'Export alerts CSV',
  'Tổng Cảnh Báo': 'Total alerts',
  'Nguy Hiểm': 'Critical',
  'Đã Xử Lý': 'Resolved',
  'Đã xử lý': 'Resolved',
  'Không có cảnh báo nào. Tất cả trang bị đều an toàn!': 'No alerts. All equipment is safe!',
  'Trước': 'Prev',
  'Sau': 'Next',
  'Trang': 'Page',
  'Tất Cả Mức Rủi Ro': 'All risk levels',
  'Tất Cả Trạng Thái': 'All statuses',
  'Chờ xử lý': 'Pending',
  'Bỏ qua': 'Dismissed',
  'Xuất CSV lịch sử': 'Export history CSV',
  'Tổng Số Dự Đoán': 'Total predictions',
  'Đang Xử Lý': 'In progress',
  'Lịch Sử Dự Đoán AI': 'AI prediction history',
  'Trang Bị': 'Equipment',
  'Hao Mòn': 'Wear',
  'Ngày Dự Đoán': 'Predicted date',
  'Chu Kỳ TB': 'Avg cycle',
  'Mức Rủi Ro': 'Risk level',
  'Kết Quả': 'Result',
  'Hành Động': 'Action',
  'Xử lý': 'Resolve',
  'Chi Tiết': 'Details',
  'Chưa có dự đoán. Nhấn "Dự đoán" để bắt đầu!': 'No predictions yet. Press "Predict" to start!',
  'Không có kết quả phù hợp với bộ lọc.': 'No results match the filters.',
  'Chi tiết dự đoán AI': 'AI prediction details',
  'Không có serial': 'No serial',
  'Chưa có ngày': 'No date',
  'Ngày đến hạn': 'Days to due date',
  'Phân tích kỹ thuật': 'Technical analysis',
  'Chu kỳ trung bình': 'Average cycle',
  'Giải thích AI': 'AI explanation',
  'Chưa có giải thích chi tiết từ mô hình.': 'No detailed explanation from the model yet.',
  'Khuyến nghị 1:': 'Recommendation 1:',
  'Khuyến nghị 2:': 'Recommendation 2:',
  'Khuyến nghị 3:': 'Recommendation 3:',
  'Đóng': 'Close',
  'Đánh dấu đã xử lý': 'Mark as resolved',
  'Hướng dẫn sử dụng AI Dự báo': 'AI prediction usage guide',
  'Đóng hướng dẫn': 'Close guide',
  'Dự đoán hàng loạt': 'Batch prediction',
  'Hoàn tất': 'Complete',
  'đã phân tích': 'analyzed',
  'dự đoán': 'predictions',
  'Cảnh Báo Mới Nhất': 'Latest alerts',
  'Hôm nay': 'Today',
  'Chi tiết': 'Details',
  'Tất cả loại trang bị': 'All equipment categories',
  'Đơn vị tổng hợp': 'Aggregate unit',
  'Không xác định': 'Unknown',
  'Điều phối nhu cầu': 'Demand coordination',
  'Đã tạo thông báo điều phối cho': 'Created coordination notification for',
  'Không thể tạo thông báo cho': 'Unable to create notification for',
  'Ưu tiên nhu cầu AI': 'AI demand priority',
  'Đã tạo cảnh báo điều phối ưu tiên': 'Priority coordination alerts created',
  'Không thể tạo gói điều phối ưu tiên.': 'Unable to create priority coordination package.',
  'Không có cảnh báo thiếu hụt để xử lý.': 'No shortage alerts to process.',
  'Không có đề xuất thay thế khẩn cấp.': 'No urgent replacement recommendations.',
  'Không thể tạo cảnh báo nghiệp vụ tồn kho/thay thế.': 'Unable to create stock/replacement operational alerts.',
  'Chi phí không hợp lệ. Vui lòng nhập số lớn hơn hoặc bằng 0.': 'Invalid cost. Please enter a number greater than or equal to 0.',
  'Đã lưu chi phí cho': 'Saved costs for',
  'trang bị': 'equipment',
  'Không thể lưu chi phí cho': 'Unable to save costs for',
  'Nhập chi phí sửa': 'Enter repair cost',
  'Nhập chi phí mua mới': 'Enter replacement cost',
  'Thay mới': 'Replace',
  'Cân nhắc': 'Review',
  'Sửa chữa': 'Repair',
  'AI đánh giá theo dữ liệu hiện có.': 'AI assessment based on available data.',
  'Đang lưu...': 'Saving...',
  'Lưu chi phí': 'Save costs',
  'Chưa có dữ liệu so sánh sửa và thay.': 'No repair-vs-replacement comparison data yet.',
  'Đã tự động tạo cảnh báo thiếu hụt cho': 'Automatically created shortage alert for',
  'thiếu': 'short',
  'ngày': 'days'
};

const RISK_LEVELS = {
  'Thấp': { color: '#22c55e', bg: 'rgba(34, 197, 94, 0.15)', icon: Icons.checkCircle },
  'Trung bình': { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', icon: Icons.alert },
  'Cao': { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', icon: Icons.xCircle },
  'Low': { color: '#22c55e', bg: 'rgba(34, 197, 94, 0.15)', icon: Icons.checkCircle },
  'Medium': { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', icon: Icons.alert },
  'High': { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', icon: Icons.xCircle }
};

const CATEGORIES = [
  { value: 'Vũ khí cá nhân', label: 'Vũ khí cá nhân', color: '#ef4444' },
  { value: 'Vũ khí cộng đồng', label: 'Vũ khí cộng đồng', color: '#f97316' },
  { value: 'Phương tiện', label: 'Phương tiện', color: '#3b82f6' },
  { value: 'Thông tin liên lạc', label: 'Thông tin liên lạc', color: '#8b5cf6' },
  { value: 'Trang bị cá nhân', label: 'Trang bị cá nhân', color: '#22c55e' }
];

const SYSTEM_SETTINGS_CONFIG_KEY = 'forceops.settings.global.v1';
const TIMELINE_HIDDEN_STORAGE_KEY = 'ai.maintenance.timeline.hidden.v1';

// ============================================
// HELPERS
// ============================================
const formatDate = (date) => {
  return formatDateBySystemSettings(date, readSystemSettings());
};

const getHealthColor = (score) => {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#f59e0b';
  if (score >= 40) return '#f97316';
  return '#ef4444';
};

const getHealthToneColor = (score) => {
  if (score >= 80) return '#16a34a';
  if (score >= 60) return '#D4A017';
  return '#dc2626';
};

const getWearToneColor = (wear) => {
  if (wear <= 20) return '#16a34a';
  if (wear <= 40) return '#D4A017';
  return '#dc2626';
};

const getDaysUntil = (date) => {
  if (!date) return null;
  const diff = new Date(date) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const formatCurrencyVn = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '--';
  return `${Math.round(n).toLocaleString('vi-VN')} đ`;
};

const csvCell = (value) => {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
};

const htmlEscape = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const formatUnitDisplayName = (unitId) => {
  const raw = String(unitId || '').trim();
  if (!raw) return 'Đơn vị không xác định';
  const normalized = raw.toUpperCase();
  const match = normalized.match(/^UNIT[_-]?(\d+)$/);
  if (match) {
    const n = Number(match[1]);
    return Number.isFinite(n) ? `Đơn vị ${n}` : `Đơn vị ${match[1]}`;
  }
  return raw;
};

const isUuidLikeIdentifier = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || '').trim());

const formatReadableCode = (prefix, value, fallback = '--') => {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  if (!isUuidLikeIdentifier(raw)) return raw;
  const compact = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!compact) return fallback;
  return `${prefix}-${compact.slice(-8)}`;
};

const downloadBlobFile = (content, mimeType, fileName) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (value == null) return [];
  return [value];
};

const toTextArray = (value) => toArray(value)
  .map((item) => String(item ?? '').trim())
  .filter(Boolean);

const normalizeUsageForecast = (raw, periodDays = 30) => {
  if (!raw) return null;
  const forecast30 = Array.isArray(raw.forecast_30_days) ? raw.forecast_30_days : [];
  const forecast90 = Array.isArray(raw.forecast_90_days) ? raw.forecast_90_days : [];
  const fallbackPredicted = Array.isArray(raw.forecast)
    ? raw.forecast.reduce((sum, val) => sum + Number(val || 0), 0)
    : 0;
  const predictedUsage = raw.predicted_usage != null
    ? Number(raw.predicted_usage)
    : Number(fallbackPredicted.toFixed(2));
  return {
    ...raw,
    period_days: Number(raw.period_days || periodDays),
    predicted_usage: predictedUsage,
    trend_label: raw.trend_label || raw.trend || 'stable',
    confidence: raw.confidence ?? 0.82,
    forecast_30_days: forecast30,
    forecast_90_days: forecast90,
    context_insights: raw.context_insights || raw.reason || raw.explain || []
  };
};

const normalizeReplacementSuggestion = (raw) => {
  if (!raw) return null;
  return {
    ...raw,
    replacement_window_days: raw.replacement_window_days ?? (raw.recommendation === 'REPLACE' ? 30 : 90),
    estimated_replacement_cost: raw.estimated_replacement_cost ?? raw.replacement_cost ?? 0
  };
};

const normalizeInventoryInsight = (raw) => {
  if (!raw) return null;
  return {
    ...raw,
    explain: toTextArray(raw.explain || raw.explanations || raw.reasons)
  };
};

const normalizeAiExplanation = (raw) => {
  if (!raw) return null;
  return {
    ...raw,
    explanation: toTextArray(raw.explanation || raw.explain),
    next_actions: toTextArray(raw.next_actions || raw.nextActions)
  };
};

const normalizeRiskLevel = (risk) => {
  const key = String(risk || '').trim().toLowerCase();
  if (key === 'cao' || key === 'high') return 'high';
  if (key === 'trung bình' || key === 'trung binh' || key === 'medium') return 'medium';
  return 'low';
};

const riskLevelScore = (risk) => {
  const key = normalizeRiskLevel(risk);
  if (key === 'high') return 100;
  if (key === 'medium') return 65;
  return 35;
};

const normalizeConfidencePercent = (value, fallback = 62) => {
  const raw = Number(value);
  if (!Number.isFinite(raw)) return fallback;
  const scaled = raw <= 1 ? raw * 100 : raw;
  return Math.max(1, Math.min(99, Math.round(scaled)));
};

const stableTextHash = (value) => {
  const text = String(value || '');
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) - hash) + text.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
};

const calibrateOperationalConfidence = ({
  rawConfidence,
  equipmentId,
  dataGapCount = 0,
  hasMaintenanceAlert = false,
  hasOpenSchedule = false,
  riskLevel = 'low',
  repeatedMaintenanceCount = 0
}) => {
  const base = normalizeConfidencePercent(rawConfidence, 68);
  const riskKey = normalizeRiskLevel(riskLevel);
  const gapPenalty = Math.min(6, Math.max(0, Number(dataGapCount || 0)));
  const alertBonus = hasMaintenanceAlert ? 3 : 1;
  const scheduleBonus = hasOpenSchedule ? 2 : 0;
  const repetitionBonus = Number(repeatedMaintenanceCount || 0) >= 2 ? -1 : 1;
  const riskBonus = riskKey === 'high' ? 0 : riskKey === 'medium' ? 1 : 2;
  const stableVariance = stableTextHash(equipmentId) % 6;

  const calibrated = Math.round(
    74
    + (base * 0.16)
    + alertBonus
    + scheduleBonus
    + repetitionBonus
    + riskBonus
    + stableVariance
    - gapPenalty
  );

  return Math.max(85, Math.min(98, calibrated));
};

const classifyPriorityLane = ({ priorityScore = 0, shouldReplace = false, overdue = false }) => {
  if (shouldReplace && priorityScore >= 170) return 'replace_assess';
  if (overdue || priorityScore >= 190) return 'immediate';
  if (priorityScore >= 130) return 'soon';
  return 'monitor';
};

const computeDelayUrgency = (daysUntil, confidencePercent = 70) => {
  if (daysUntil == null) {
    return {
      severity: 'unknown',
      text: 'Thiếu mốc dự đoán, cần bổ sung dữ liệu vận hành để giảm rủi ro quyết định.',
      score: 28
    };
  }

  if (daysUntil < 0) {
    return {
      severity: 'critical',
      text: `Đã quá hạn ${Math.abs(daysUntil)} ngày, nguy cơ dừng khai thác tăng mạnh nếu tiếp tục trì hoãn.`,
      score: 95
    };
  }

  if (daysUntil <= 3) {
    return {
      severity: 'high',
      text: 'Sát hạn bảo dưỡng, nên ưu tiên điều phối khẩn để tránh chuyển thành hỏng đột xuất.',
      score: 82
    };
  }

  if (daysUntil <= 10) {
    return {
      severity: 'warning',
      text: 'Có thể trì hoãn rất ngắn, nhưng nên chốt lịch sớm để giữ ổn định năng lực khai thác.',
      score: Math.round(58 + confidencePercent * 0.2)
    };
  }

  return {
    severity: 'normal',
    text: 'Đang trong vùng theo dõi chủ động, có thể điều phối theo năng lực kỹ thuật hiện có.',
    score: Math.round(32 + confidencePercent * 0.16)
  };
};

const computeDataCoverage = ({ equipmentRows = [], predictionRows = [], maintenanceRows = [], stockRows = [], replacementRows = [], scheduleRows = [], autoScheduleRows = [] }) => {
  const coverage = {
    equipment: equipmentRows.length > 0,
    maintenancePrediction: predictionRows.length > 0,
    maintenanceRecord: maintenanceRows.length > 0,
    maintenanceLog: maintenanceRows.length > 0,
    equipmentUsageHistory: equipmentRows.some((item) => Number(item?.usage_count || item?.usage_frequency_per_week || item?.weekly_usage_count || 0) > 0),
    inventory: stockRows.length > 0,
    trainingUsage: autoScheduleRows.length > 0,
    replacementCostRepairCost: replacementRows.length > 0 || equipmentRows.some((item) => item?.repair_cost != null || item?.replacement_cost != null),
    actualCostHistory: replacementRows.some((item) => String(item?.cost_data_source || '').toLowerCase() === 'actual_history'),
    technicianRecommendation: autoScheduleRows.some((item) => item?.recommended_technician || item?.recommended_technician_id),
    openMaintenanceSchedule: scheduleRows.length > 0
  };

  const available = Object.entries(coverage).filter(([, ok]) => ok).map(([key]) => key);
  const missing = Object.entries(coverage).filter(([, ok]) => !ok).map(([key]) => key);
  return { coverage, available, missing };
};

const parseStoredSystemSettings = (configs) => {
  if (!Array.isArray(configs)) return null;
  const config = configs.find((item) => item?.key === SYSTEM_SETTINGS_CONFIG_KEY);
  if (!config || typeof config.value !== 'object' || config.value === null) return null;
  if (config.value.settings && typeof config.value.settings === 'object') return config.value.settings;
  return config.value;
};

const getAutoAnalysisIntervalMs = (frequency) => {
  if (frequency === 'hourly') return 60 * 60 * 1000;
  if (frequency === 'weekly') return 7 * 24 * 60 * 60 * 1000;
  return 24 * 60 * 60 * 1000;
};

// ============================================
// MAIN COMPONENT
// ============================================
function AiMaintenanceModule() {
  const { section: urlSection } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = urlSection || 'dashboard';
  const setActiveSection = (section) => {
    if (section === 'dashboard') navigate('/admin/ai-maintenance');
    else navigate(`/admin/ai-maintenance/${section}`);
  };
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterRiskLevel, setFilterRiskLevel] = useState('');

  // Predictions
  const [predictions, setPredictions] = useState([]);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [currentPrediction, setCurrentPrediction] = useState(null);
  const [usageForecast, setUsageForecast] = useState(null);
  const [replacementSuggestion, setReplacementSuggestion] = useState(null);
  const [inventoryInsight, setInventoryInsight] = useState(null);
  const [aiExplanation, setAiExplanation] = useState(null);

  // Batch prediction
  const [batchPredictions, setBatchPredictions] = useState([]);
  const [showBatchModal, setShowBatchModal] = useState(false);

  // Alerts page state
  const [alertFilterSeverity, setAlertFilterSeverity] = useState('');
  const [alertFilterCategory, setAlertFilterCategory] = useState('');
  const [alertPage, setAlertPage] = useState(1);
  const [alertLockups, setAlertLockups] = useState({
    dangerEquipment: true,
    abnormalAlerts: true
  });

  // History page state
  const [historyFilterRisk, setHistoryFilterRisk] = useState('');
  const [historyFilterStatus, setHistoryFilterStatus] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLockups, setHistoryLockups] = useState({
    latestAlerts: true,
    recentPredicted: true
  });
  const [forecastSource, setForecastSource] = useState('database');
  const [csvData, setCsvData] = useState('');
  const [forecastResult, setForecastResult] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [autoSchedules, setAutoSchedules] = useState([]);
  const [maintenanceSchedules, setMaintenanceSchedules] = useState([]);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [intelligenceData, setIntelligenceData] = useState(null);
  const [demandPeriod, setDemandPeriod] = useState('week');
  const [demandGroupBy, setDemandGroupBy] = useState('category');
  const [demandCategory, setDemandCategory] = useState('');
  const [predictFlow, setPredictFlow] = useState('overview');
  const [showFlowFilters, setShowFlowFilters] = useState(false);
  const [showSourceConfig, setShowSourceConfig] = useState(false);
  const [showDemandFilters, setShowDemandFilters] = useState(false);
  const [selectedPredictionDetail, setSelectedPredictionDetail] = useState(null);
  const [showPredictionDetailModal, setShowPredictionDetailModal] = useState(false);
  const [showAiScheduleQueue, setShowAiScheduleQueue] = useState(false);
  const [scheduleActionByEquipment, setScheduleActionByEquipment] = useState({});
  const [aiQueueView, setAiQueueView] = useState('all');
  const [scheduleStatusUpdating, setScheduleStatusUpdating] = useState({});
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleMode, setScheduleMode] = useState('manual');
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState('');
  const [autoScheduleOverrides, setAutoScheduleOverrides] = useState({});
  const [maintenanceTechnicians, setMaintenanceTechnicians] = useState([]);
  const [technicianLoading, setTechnicianLoading] = useState(false);
  const [completionDialog, setCompletionDialog] = useState({
    open: false,
    schedule: null,
    condition_score_after: ''
  });
  const maintenanceOpsView = 'overview';
  const [maintenanceCalendarMonth, setMaintenanceCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [maintenanceCalendarSelectedDate, setMaintenanceCalendarSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [maintenanceCalendarStatusFilter, setMaintenanceCalendarStatusFilter] = useState('all');
  const [showScheduleFilters, setShowScheduleFilters] = useState(false);
  const [maintFilterType, setMaintFilterType] = useState('');
  const [scheduleForm, setScheduleForm] = useState({
    equipment_id: '',
    scheduled_date: new Date().toISOString().slice(0, 10),
    maintenance_type: 'Định kỳ',
    priority: 'Trung bình',
    technician_id: '',
    technician: '',
    maintenance_department: '',
    note: ''
  });
  const [demandScenarioFactor, setDemandScenarioFactor] = useState(100);
  const [demandActionLoadingKey, setDemandActionLoadingKey] = useState('');
  const [demandActionMessage, setDemandActionMessage] = useState('');
  const [demandBatchCreated, setDemandBatchCreated] = useState([]);
  const [demandAutoAlertHint, setDemandAutoAlertHint] = useState('');
  const [stockActionLoadingKey, setStockActionLoadingKey] = useState('');
  const [stockActionMessage, setStockActionMessage] = useState('');
  const [stockBatchCreated, setStockBatchCreated] = useState([]);
  const [stockWorkflows, setStockWorkflows] = useState([]);
  const [stockAlertVisibleCount, setStockAlertVisibleCount] = useState(10);
  const [stockStatusModal, setStockStatusModal] = useState({
    open: false,
    workflow: null,
    nextStatus: '',
    note: '',
    received_quantity: '',
    actual_replacement_cost: '',
    replacement_equipment_id: '',
    errors: {},
    submitting: false
  });
  const [replacementCostDrafts, setReplacementCostDrafts] = useState({});
  const [savingReplacementCostId, setSavingReplacementCostId] = useState('');
  const [replacementCostMessage, setReplacementCostMessage] = useState('');
  const [predictionRuns, setPredictionRuns] = useState([]);
  const [workflowActions, setWorkflowActions] = useState([]);
  const [decisionEvents, setDecisionEvents] = useState([]);
  const [hiddenMaintenanceHistoryIds, setHiddenMaintenanceHistoryIds] = useState([]);
  const [hiddenTimelineEventIds, setHiddenTimelineEventIds] = useState(() => {
    try {
      const raw = localStorage.getItem(TIMELINE_HIDDEN_STORAGE_KEY);
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed.map((item) => String(item || '').trim()).filter(Boolean) : [];
    } catch {
      return [];
    }
  });
  const [actionFeedbacks, setActionFeedbacks] = useState([]);
  const [dataCoverage, setDataCoverage] = useState({ coverage: {}, available: [], missing: [] });
  const [systemSettings, setSystemSettings] = useState(() => readSystemSettings());
  const demandAutoAlertRef = useRef('');

  const isEnglish = String(systemSettings?.general?.language || 'vi').toLowerCase() === 'en';
  const t = useCallback((value) => (isEnglish ? (AIM_TRANSLATIONS[value] || value) : value), [isEnglish]);
  const tr = useCallback((vi, en) => (isEnglish ? en : vi), [isEnglish]);
  const displayRiskLabel = useCallback((riskLevel) => {
    const normalized = String(riskLevel || '').toLowerCase();
    if (normalized === 'high' || normalized === 'cao') return t('Cao');
    if (normalized === 'medium' || normalized === 'trung bình') return t('Trung bình');
    if (normalized === 'low' || normalized === 'thấp') return t('Thấp');
    return riskLevel || 'Không rõ';
  }, [t]);
  const triggerTypeMap = useMemo(() => ({
    maintenance_due: 'Đến hạn bảo dưỡng',
    condition: 'Tình trạng thiết bị',
    repeated_maintenance: 'Bảo dưỡng lặp lại',
    low_health: 'Sức khỏe thấp',
    high_risk: 'Rủi ro cao'
  }), []);
  const reasonCodeMap = useMemo(() => ({
    DUE_TODAY: 'Đến hạn hôm nay',
    OVERDUE: 'Đã quá hạn',
    LOW_HEALTH: 'Sức khỏe thấp',
    HIGH_RISK: 'Rủi ro cao',
    REPEAT_MAINTENANCE: 'Bảo dưỡng lặp lại',
    OPEN_SCHEDULE_EXISTS: 'Đã có lịch bảo dưỡng mở'
  }), []);
  const stockReasonCodeMap = useMemo(() => ({
    DEPLETION_WITHIN_LEAD_TIME: 'Sẽ cạn tồn trong thời gian lead time',
    SHORTAGE_NEXT_PERIOD: 'Thiếu hụt trong kỳ kế tiếp',
    DEPLETION_WITHIN_BUFFER: 'Tồn kho đang chạm vùng đệm an toàn',
    RAPID_DECLINE_TREND: 'Xu hướng giảm nhanh bất thường',
    LOW_DATA_QUALITY: 'Chất lượng dữ liệu còn thiếu',
    REPAIR_OVER_REPLACEMENT_THRESHOLD: 'Tỷ lệ chi phí sửa vượt ngưỡng thay thế',
    LOW_HEALTH_AFTER_MAINTENANCE_REPEAT: 'Sức khỏe sau bảo dưỡng thấp lặp lại',
    AGE_EXCEEDED_THRESHOLD: 'Tuổi đời thiết bị vượt ngưỡng khai thác',
    RATIO_BORDERLINE_REVIEW: 'Nằm vùng biên cần thẩm định thêm',
    TEMPORARY_ASSESSMENT_MISSING_COST: 'Đánh giá tạm thời do thiếu dữ liệu chi phí'
  }), []);
  const displayStockReasonCodes = useCallback((codes = []) => {
    const list = Array.isArray(codes) ? codes : [];
    if (!list.length) return 'Không có';
    return list.map((code) => stockReasonCodeMap[String(code || '').trim().toUpperCase()] || String(code || '')).join('; ');
  }, [stockReasonCodeMap]);
  const displayDataQualityFlag = useCallback((value) => {
    const key = String(value || '').trim().toLowerCase();
    if (key === 'good') return 'Tốt';
    if (key === 'partial') return 'Một phần';
    if (key === 'low') return 'Thiếu';
    return 'Bình thường';
  }, []);
  const displayTriggerTypeLabel = useCallback((value) => {
    const key = String(value || '').trim().toLowerCase();
    if (!key) return 'Không rõ';
    return triggerTypeMap[key] || String(value || '').replace(/_/g, ' ');
  }, [triggerTypeMap]);
  const displayReasonCode = useCallback((value) => {
    const key = String(value || '').trim().toUpperCase();
    if (!key) return 'Không rõ';
    const milestoneMatch = key.match(/^MILESTONE[\s_-]?(\d{2,})$/);
    if (milestoneMatch) {
      return `Đã chạm mốc sử dụng ${Number(milestoneMatch[1]).toLocaleString('vi-VN')} chu kỳ`;
    }
    return reasonCodeMap[key] || String(value || '').replace(/_/g, ' ');
  }, [reasonCodeMap]);
  const displayTriggerClassificationLabel = useCallback((value) => {
    const key = String(value || '').trim().toLowerCase();
    if (!key) return 'Không rõ';
    if (key === 'critical') return 'Nguy cấp';
    if (key === 'high') return 'Cao';
    if (key === 'medium') return 'Trung bình';
    if (key === 'low') return 'Thấp';
    return String(value || '');
  }, []);
  const normalizeAiDetailText = useCallback((value) => {
    const text = String(value || '').trim();
    if (!text) return '';
    return text
      .replace(/\bcritical\b/gi, 'nguy cấp')
      .replace(/\boverdue\b/gi, 'quá hạn')
      .replace(/\bdue\b/gi, 'đến hạn')
      .replace(/Trigger chính:/gi, 'Tín hiệu chính:')
      .replace(/\s+/g, ' ')
      .trim();
  }, []);
  const normalizeQueueReasonText = useCallback((value) => {
    const text = normalizeAiDetailText(value);
    if (!text) return '';
    return text
      .replace(/\bMILESTONE[\s_-]?(\d{2,})\b/gi, (_, milestone) => `đã chạm mốc sử dụng ${Number(milestone).toLocaleString('vi-VN')} chu kỳ`)
      .replace(/\bmaintenance_due\b/gi, 'đến hạn bảo dưỡng')
      .replace(/\bcondition\b/gi, 'tình trạng thiết bị')
      .replace(/\brepeated_maintenance\b/gi, 'bảo dưỡng lặp lại')
      .replace(/\blow_health\b/gi, 'sức khỏe thấp')
      .replace(/\bhigh_risk\b/gi, 'rủi ro cao')
      .replace(/\bseverity\b/gi, 'độ nghiêm trọng')
      .replace(/\bcritical\b/gi, 'nguy cấp')
      .replace(/\bhigh\b/gi, 'cao')
      .replace(/\bmedium\b/gi, 'trung bình')
      .replace(/\blow\b/gi, 'thấp')
      .replace(/\btrigger\b/gi, 'tín hiệu')
      .trim();
  }, [normalizeAiDetailText]);
  const normalizeAlertPresentationText = useCallback((value) => {
    const text = normalizeAiDetailText(value);
    if (!text) return '';
    return text
      .replace(/\(\s*condition\s*([0-9]+(?:\.[0-9]+)?)%\s*,\s*wear\s*([0-9]+(?:\.[0-9]+)?)%\s*\)/gi, '(Tình trạng $1%, hao mòn $2%)')
      .replace(/condition\s*([0-9]+(?:\.[0-9]+)?)%/gi, 'Tình trạng $1%')
      .replace(/wear\s*([0-9]+(?:\.[0-9]+)?)%/gi, 'hao mòn $1%')
      .replace(/\bcondition\b/gi, 'tình trạng')
      .replace(/\bwear\b/gi, 'hao mòn')
      .replace(/\bmaintenance\b/gi, 'bảo dưỡng')
      .replace(/\brisk\b/gi, 'rủi ro')
      .replace(/\bhigh\b/gi, 'cao')
      .replace(/\bmedium\b/gi, 'trung bình')
      .replace(/\blow\b/gi, 'thấp')
      .replace(/\s+/g, ' ')
      .trim();
  }, [normalizeAiDetailText]);
  const displayCategoryLabel = useCallback((category) => {
    const normalizedCategory = String(category || '').trim().toLowerCase();
    const matchedCategory = CATEGORIES.find((cat) => (
      String(cat.value || '').trim().toLowerCase() === normalizedCategory
      || String(cat.label || '').trim().toLowerCase() === normalizedCategory
    ));
    return t(matchedCategory?.label || category || 'Khác');
  }, [t]);
  const navItems = useMemo(
    () => NAV_ITEMS.map((item) => ({ ...item, label: t(item.label) })),
    [t]
  );
  const toggleAlertLockup = useCallback((key) => {
    setAlertLockups((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);
  const toggleHistoryLockup = useCallback((key) => {
    setHistoryLockups((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const aiSettings = systemSettings?.ai || defaultSystemSettings.ai;
  const notificationSettings = systemSettings?.notifications || defaultSystemSettings.notifications;
  const maintenanceThreshold = Number.isFinite(Number(aiSettings?.maintenanceThreshold))
    ? Number(aiSettings.maintenanceThreshold)
    : Number(defaultSystemSettings.ai.maintenanceThreshold);
  const autoAnalysisEnabled = aiSettings?.autoAnalysis !== false;
  const autoAnalysisFrequency = aiSettings?.analysisFrequency || defaultSystemSettings.ai.analysisFrequency;
  const predictiveAlertsEnabled = aiSettings?.predictiveAlerts !== false;
  const recommendationsEnabled = aiSettings?.smartRecommendations !== false && notificationSettings?.aiRecommendations !== false;

  const toSchedulePriority = useCallback((value) => {
    const key = String(value || '').trim().toLowerCase();
    if (['p1', 'xử lý ngay', 'xu ly ngay', 'cao', 'high', 'critical'].includes(key)) return 'Cao';
    if (['p3', 'theo dõi định kỳ', 'theo doi dinh ky', 'thấp', 'thap', 'low'].includes(key)) return 'Thấp';
    return 'Trung bình';
  }, []);

  const pushActionFeedback = useCallback((type, message) => {
    if (!message) return;
    const safeMessage = getBusinessReasonText(String(message), String(message));
    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      message: safeMessage
    };
    setActionFeedbacks((prev) => [item, ...prev].slice(0, 6));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TIMELINE_HIDDEN_STORAGE_KEY, JSON.stringify(hiddenTimelineEventIds));
    } catch {
      // no-op
    }
  }, [hiddenTimelineEventIds]);

  const handleDeleteTimelineItem = useCallback((eventId) => {
    const id = String(eventId || '').trim();
    if (!id) return;
    const confirmed = window.confirm('Bạn có chắc muốn xóa bản ghi này khỏi Dòng thời gian quyết định AI?');
    if (!confirmed) return;
    setHiddenTimelineEventIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    pushActionFeedback('success', 'Đã xóa bản ghi khỏi dòng thời gian hiển thị.');
  }, [pushActionFeedback]);

  const dismissActionFeedback = useCallback((id) => {
    setActionFeedbacks((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadMaintenanceTechnicians = useCallback(async () => {
    setTechnicianLoading(true);
    try {
      // Always pull latest list from personnel center so newly confirmed technicians appear immediately.
      const techniciansRaw = await api.soldiers.maintenanceTechnicians().catch(() => []);
      const technicianRows = toArray(
        techniciansRaw?.items
        || techniciansRaw?.data?.items
        || techniciansRaw?.data
        || techniciansRaw
      )
        .filter((item) => item && typeof item === 'object' && String(item?.soldier_id || '').trim());

      // Fallback: if endpoint returns empty unexpectedly, attempt to infer from soldiers list.
      let resolvedRows = technicianRows;
      if (resolvedRows.length === 0) {
        const soldiersRaw = await api.soldiers.list().catch(() => []);
        const soldiers = toArray(soldiersRaw?.items || soldiersRaw?.data?.items || soldiersRaw?.data || soldiersRaw)
          .filter((item) => item && typeof item === 'object' && String(item?.soldier_id || '').trim());

        resolvedRows = soldiers.filter((soldier) => {
          const profile = soldier?.ai_recommendation?.maintenance_profile || {};
          const isFlagged = profile?.is_maintenance_technician === true;
          const roleText = [soldier?.position, soldier?.branch, ...(Array.isArray(soldier?.skills) ? soldier.skills : [])]
            .map((value) => String(value || '').toLowerCase())
            .join(' ');
          const inferredByRole = ['ky thuat', 'kỹ thuật', 'bao duong', 'bảo dưỡng', 'co khi', 'cơ khí', 'dien', 'điện', 'sua chua', 'sửa chữa']
            .some((token) => roleText.includes(token));
          return isFlagged || inferredByRole;
        }).map((soldier) => ({
          soldier_id: soldier.soldier_id,
          service_number: soldier.service_number,
          full_name: soldier.full_name,
          rank: soldier.rank,
          unit: soldier.unit,
          position: soldier.position,
          profile: {
            is_maintenance_technician: true,
            assigned_workshop_unit: soldier?.ai_recommendation?.maintenance_profile?.assigned_workshop_unit || soldier.unit || ''
          }
        }));
      }

      const uniqueRows = Array.from(new Map(resolvedRows.map((item) => [String(item.soldier_id), item])).values());
      setMaintenanceTechnicians(uniqueRows);
    } catch (error) {
      console.error('Error loading maintenance technicians:', error);
      setMaintenanceTechnicians([]);
    } finally {
      setTechnicianLoading(false);
    }
  }, []);

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [eqData, predData, schedules, intel, scheduleRowsRaw, predictionRunsRes, workflowActionsRes, decisionEventsRes, stockWorkflowRes] = await Promise.all([
        api.equipment.list(),
        api.ai.listPredictions().catch(() => []),
        api.ai.autoMaintenanceSchedules().catch(() => []),
        api.ai.intelligenceDashboard().catch(() => null),
        api.equipment.maintenanceSchedules().catch(() => []),
        api.ai.listPredictionRuns({ page: 1, page_size: 120 }).catch(() => ({ items: [] })),
        api.ai.workflowActions({ limit: 200 }).catch(() => ({ items: [] })),
        api.ai.decisionEvents({ page: 1, page_size: 220, include_fallback: true }).catch(() => ({ items: [] })),
        api.ai.listStockWorkflows({ limit: 200 }).catch(() => ({ items: [] }))
      ]);
      const equipmentRows = toArray(eqData).filter((item) => item && typeof item === 'object');
      const suggestionSource = schedules?.suggestions || schedules?.data?.suggestions || schedules?.data || schedules;
      const suggestionRows = toArray(suggestionSource).filter((item) => item && typeof item === 'object');
      const scheduleRows = toArray(scheduleRowsRaw?.data || scheduleRowsRaw)
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          ...item,
          reason_display: getBusinessReasonText(item?.reason, item?.note || item?.content || '')
        }));
      const predictionRows = toArray(predData).filter((item) => item && typeof item === 'object');
      const replacementRows = toArray(intel?.replacement_recommendation?.repair_vs_replace).filter((item) => item && typeof item === 'object');
      const stockRows = toArray(intel?.stock_forecast?.depletion_risks).filter((item) => item && typeof item === 'object');
      const maintenanceRows = toArray(intel?.maintenance_intelligence?.at_risk_list).filter((item) => item && typeof item === 'object');
      const predictionRunRows = toArray(predictionRunsRes?.items || predictionRunsRes?.data?.items || predictionRunsRes).filter((item) => item && typeof item === 'object');
      const workflowRows = toArray(workflowActionsRes?.items || workflowActionsRes?.data?.items || workflowActionsRes).filter((item) => item && typeof item === 'object');
      const decisionEventRows = toArray(decisionEventsRes?.items || decisionEventsRes?.data?.items || decisionEventsRes).filter((item) => item && typeof item === 'object');
      const stockWorkflowRows = toArray(stockWorkflowRes?.items || stockWorkflowRes?.data?.items || stockWorkflowRes).filter((item) => item && typeof item === 'object');

      setEquipment(equipmentRows);
      setAutoSchedules(suggestionRows);
      setMaintenanceSchedules(scheduleRows);
      setIntelligenceData(intel || null);
      setPredictionRuns(predictionRunRows);
      setWorkflowActions(workflowRows);
      setDecisionEvents(decisionEventRows);
      setStockWorkflows(stockWorkflowRows);
      setDataCoverage(computeDataCoverage({
        equipmentRows,
        predictionRows,
        maintenanceRows,
        stockRows,
        replacementRows,
        scheduleRows,
        autoScheduleRows: suggestionRows
      }));
      if (predictionRows.length) {
        setPredictions(predictionRows.map(p => ({
          prediction_id: p.prediction_id,
          equipment_id: p.equipment_id,
          equipment_name: p.equipment_name,
          predicted_date: p.predicted_date,
          average_interval_days: p.average_interval_days,
          risk_level: p.risk_level,
          rationale: p.rationale,
          status: p.status,
          created_at: p.created_at
        })));
      }
      if (equipmentRows.length && !selectedEquipment) {
        setSelectedEquipment(equipmentRows[0]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedEquipment]);

  useEffect(() => {
    let cancelled = false;

    const syncSettings = (incoming) => {
      setSystemSettings(incoming || readSystemSettings());
    };

    const handleSettingsEvent = (event) => {
      syncSettings(event?.detail);
    };

    const handleStorage = (event) => {
      if (!event.key || event.key === SETTINGS_STORAGE_KEY) {
        syncSettings();
      }
    };

    const loadServerSettings = async () => {
      try {
        const configs = await api.support.configs();
        if (cancelled) return;
        const serverSettings = parseStoredSystemSettings(configs);
        if (serverSettings) {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(serverSettings));
          syncSettings(serverSettings);
        }
      } catch {
        // Keep local settings when config endpoint is unavailable.
      }
    };

    syncSettings();
    loadServerSettings();

    window.addEventListener(SYSTEM_SETTINGS_EVENT, handleSettingsEvent);
    window.addEventListener('storage', handleStorage);
    return () => {
      cancelled = true;
      window.removeEventListener(SYSTEM_SETTINGS_EVENT, handleSettingsEvent);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    fetchData();
    loadMaintenanceTechnicians();
  }, [fetchData, loadMaintenanceTechnicians]);

  // realtime: refresh when equipment updates occur
  useEffect(() => {
    const onRefresh = () => { fetchData(); };
    window.addEventListener('refresh:equipment', onRefresh);
    return () => window.removeEventListener('refresh:equipment', onRefresh);
  }, [fetchData]);

  useEffect(() => {
    if (!showScheduleModal) return;
    loadMaintenanceTechnicians();
  }, [showScheduleModal, loadMaintenanceTechnicians]);

  useEffect(() => {
    const shouldOpenSchedule = searchParams.get('openSchedule') === '1';
    if (!shouldOpenSchedule || equipment.length === 0) return;

    const mode = searchParams.get('mode') === 'auto' ? 'auto' : 'manual';
    const equipmentId = String(searchParams.get('equipment_id') || '').trim();
    const prefilled = equipment.find((item) => item.equipment_id === equipmentId) || null;

    setScheduleMode(mode);
    setScheduleMessage('');
    setScheduleSubmitting(false);
    setScheduleForm((prev) => ({
      ...prev,
      equipment_id: prefilled?.equipment_id || equipmentId || prev.equipment_id || equipment[0]?.equipment_id || '',
      scheduled_date: new Date().toISOString().slice(0, 10)
    }));
    setShowScheduleModal(true);

    const cleaned = new URLSearchParams(searchParams);
    ['openSchedule', 'mode', 'equipment_id', 'from'].forEach((key) => cleaned.delete(key));
    setSearchParams(cleaned, { replace: true });
  }, [searchParams, equipment, setSearchParams]);

  useEffect(() => {
    if (activeSection === 'intelligence') {
      navigate('/admin/ai-maintenance/predict', { replace: true });
      setPredictFlow('overview');
    }
  }, [activeSection, navigate]);

  const openPredictionDetail = (prediction, equipmentRow, context = {}) => {
    const eq = equipmentRow || equipment.find((e) => e.equipment_id === prediction?.equipment_id) || null;
    if (!prediction && !eq) return;
    setSelectedPredictionDetail({ prediction, equipment: eq, ...context });
    setShowPredictionDetailModal(true);
  };

  const handleAnalyzeForecast = useCallback(async () => {
    setForecastLoading(true);
    setDemandAutoAlertHint('');
    try {
      const baseOptions = {
        demand_period: demandPeriod,
        demand_group_by: demandGroupBy,
        equipment_category: demandCategory || undefined
      };
      const payload = forecastSource === 'csv'
        ? { source: 'csv', csv_data: csvData, ...baseOptions }
        : { source: 'database', ...baseOptions };
      const result = await api.ai.analyzeEquipmentForecast(payload);
      setForecastResult(result);

      const resultDemand = result?.demand_forecast || {};
      const byGroup = toArray(resultDemand?.forecast_by?.[demandGroupBy]?.[demandPeriod]);
      const filteredRows = demandGroupBy === 'category' && demandCategory
        ? byGroup.filter((row) => row.category === demandCategory)
        : byGroup;
      const demandFactor = Math.max(10, Number(demandScenarioFactor || 100));
      const adjustedTotal = filteredRows.reduce((sum, row) => {
        const baseUsage = Number(row?.predicted_usage || 0);
        return sum + Math.max(0, Math.round((baseUsage * demandFactor) / 100));
      }, 0);
      const stockTotal = filteredRows.reduce((sum, row) => sum + Number(row?.available_stock || 0), 0);
      const shortageTotal = Math.max(0, adjustedTotal - stockTotal);

      if (predictiveAlertsEnabled && recommendationsEnabled && shortageTotal > 0 && filteredRows.length > 0) {
        const shortageTarget = demandGroupBy === 'category'
          ? (demandCategory || t('Tất cả loại trang bị'))
          : (filteredRows[0]?.unit_id || t('Đơn vị tổng hợp'));
        const autoKey = [forecastSource, demandGroupBy, demandPeriod, shortageTarget, adjustedTotal, stockTotal, demandFactor].join('|');

        if (demandAutoAlertRef.current !== autoKey) {
          await api.support.createNotification({
            type: 'he_thong',
            title: `${t('Cảnh báo')}: ${shortageTarget}`,
            message: `Nhu cầu dự báo ${adjustedTotal}, tồn khả dụng ${stockTotal}, thiếu hụt ${shortageTotal} (${forecastSource === 'database' ? 'CSDL' : 'CSV'}).`,
            target_type: demandGroupBy === 'category' ? 'global' : 'unit',
            target_ref: demandGroupBy === 'category' ? null : shortageTarget,
            due_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
            channel: 'in-app',
            status: 'pending'
          });
          demandAutoAlertRef.current = autoKey;
          setDemandAutoAlertHint(`${t('Đã tự động tạo cảnh báo thiếu hụt cho')} ${shortageTarget} (${t('thiếu')} ${shortageTotal}).`);
        }
      }
    } catch (error) {
      console.error('Error analyzing forecast:', error);
      setForecastResult(null);
    } finally {
      setForecastLoading(false);
    }
  }, [forecastSource, csvData, demandPeriod, demandGroupBy, demandCategory, demandScenarioFactor, predictiveAlertsEnabled, recommendationsEnabled, t]);

  useEffect(() => {
    if (activeSection !== 'predict' || predictFlow !== 'demand' || forecastSource !== 'database') return;
    const timer = setTimeout(() => {
      handleAnalyzeForecast();
    }, 220);
    return () => clearTimeout(timer);
  }, [
    activeSection,
    predictFlow,
    forecastSource,
    demandPeriod,
    demandGroupBy,
    demandCategory,
    handleAnalyzeForecast
  ]);

  useEffect(() => {
    if (predictFlow === 'demand') {
      setShowDemandFilters(false);
    }
  }, [predictFlow]);

  useEffect(() => {
    if (!autoAnalysisEnabled) return undefined;
    const intervalMs = getAutoAnalysisIntervalMs(autoAnalysisFrequency);
    const key = 'ai-auto-analysis';
    realtimeFallback.start(key, () => {
      fetchData();
      if (activeSection === 'predict' && predictFlow === 'demand' && forecastSource === 'database') {
        handleAnalyzeForecast();
      }
    }, intervalMs);
    return () => realtimeFallback.stop(key);
  }, [autoAnalysisEnabled, autoAnalysisFrequency, fetchData, activeSection, predictFlow, forecastSource, handleAnalyzeForecast]);

  const handleCsvFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvData(text);
  };

  // Stats
  const stats = useMemo(() => {
    const highRisk = predictions.filter(p => p.risk_level === 'Cao' || p.risk_level === 'High').length;
    const mediumRisk = predictions.filter(p => p.risk_level === 'Trung bình' || p.risk_level === 'Medium').length;
    const upcoming = predictions.filter(p => {
      const days = getDaysUntil(p.predicted_date);
      return days !== null && days <= 7 && days >= 0;
    }).length;

    const avgInterval = predictions.length > 0
      ? Math.round(predictions.reduce((sum, p) => sum + (p.average_interval_days || 0), 0) / predictions.length)
      : 0;

    return {
      total: equipment.length,
      predicted: predictions.length,
      highRisk,
      mediumRisk,
      upcoming,
      avgInterval
    };
  }, [equipment, predictions]);

  // Filtered equipment
  const filteredEquipment = useMemo(() => {
    let result = [...equipment];

    const mapRiskLevel = (riskText) => {
      const v = (riskText || '').toLowerCase();
      if (v === 'cao' || v === 'high') return 'high';
      if (v === 'trung bình' || v === 'medium') return 'medium';
      return 'low';
    };

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(item =>
        (item.name || '').toLowerCase().includes(q) ||
        (item.serial_number || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      );
    }

    if (filterCategory) {
      result = result.filter(item => item.category === filterCategory);
    }

    if (filterRiskLevel) {
      result = result.filter(item => {
        const pred = predictions.find(p => p.equipment_id === item.equipment_id);
        return mapRiskLevel(pred?.risk_level) === filterRiskLevel;
      });
    }

    return result;
  }, [equipment, searchQuery, filterCategory, filterRiskLevel, predictions]);

  const equipmentById = useMemo(() => {
    return new Map(equipment.map((item) => [item.equipment_id, item]));
  }, [equipment]);

  const maintenanceTechnicianLookup = useMemo(() => {
    const map = new Map();
    for (const item of maintenanceTechnicians) {
      const soldierId = String(item?.soldier_id || '').trim();
      if (!soldierId) continue;
      map.set(soldierId, item);
    }
    return map;
  }, [maintenanceTechnicians]);

  const maintenanceTechnicianOptions = useMemo(
    () => Array.from(maintenanceTechnicianLookup.values()),
    [maintenanceTechnicianLookup]
  );

  // Alerts (high risk + upcoming maintenance)
  const alerts = useMemo(() => {
    if (!predictiveAlertsEnabled) return [];
    const maintenanceIntelligence = intelligenceData?.maintenance_intelligence || {};
    const intelligenceAlerts = toArray(maintenanceIntelligence.maintenance_alerts);
    if (intelligenceAlerts.length) {
      const mapped = intelligenceAlerts.map((item, idx) => {
        const equip = equipment.find((row) => row.equipment_id === item.equipment_id) || null;
        const pred = predictions.find((row) => row.equipment_id === item.equipment_id) || null;
        const normalizedAlertLevel = String(item.alert_level || '').toLowerCase();
        const type = normalizedAlertLevel === 'critical' || normalizedAlertLevel === 'high'
          ? 'danger'
          : normalizedAlertLevel === 'medium'
            ? 'warning'
            : 'info';
        return {
          id: `${item.equipment_id || 'unknown'}-${item.type || 'alert'}-${idx}`,
          type,
          title: item.classification || item.type || 'Cảnh báo bảo dưỡng',
          message: item.message || `${equip?.name || 'Trang bị'} cần theo dõi bảo dưỡng`,
          equipment: equip,
          prediction: pred,
          priority: type === 'danger' ? 1 : type === 'warning' ? 2 : 3,
          tracking_status: item.tracking_status || (type === 'info' ? 'watch' : 'alert')
        };
      });
      return mapped.sort((a, b) => a.priority - b.priority);
    }

    const alertList = [];

    predictions.forEach(pred => {
      const days = getDaysUntil(pred.predicted_date);
      const equip = equipment.find(e => e.equipment_id === pred.equipment_id);

      if (pred.risk_level === 'Cao' || pred.risk_level === 'High') {
        alertList.push({
          id: `risk-${pred.equipment_id}`,
          type: 'danger',
          title: 'Rủi ro cao',
          message: `${equip?.name || 'Trang bị'} có mức rủi ro cao, cần bảo dưỡng ngay`,
          equipment: equip,
          prediction: pred,
          priority: 1
        });
      }

      if (days !== null && days <= 3 && days >= 0) {
        alertList.push({
          id: `urgent-${pred.equipment_id}`,
          type: 'warning',
          title: 'Bảo dưỡng khẩn cấp',
          message: `${equip?.name || 'Trang bị'} cần bảo dưỡng trong ${days} ngày`,
          equipment: equip,
          prediction: pred,
          priority: 2
        });
      } else if (days !== null && days <= 7 && days >= 0) {
        alertList.push({
          id: `upcoming-${pred.equipment_id}`,
          type: 'info',
          title: 'Sắp đến hạn',
          message: `${equip?.name || 'Trang bị'} cần bảo dưỡng trong ${days} ngày`,
          equipment: equip,
          prediction: pred,
          priority: 3
        });
      }
    });

    equipment.forEach((equip) => {
      const health = Number(equip?.condition_score || 0);
      const hasPrediction = predictions.some((pred) => pred.equipment_id === equip.equipment_id);
      if (!hasPrediction && Number.isFinite(health) && health > 0 && health < maintenanceThreshold) {
        alertList.push({
          id: `health-${equip.equipment_id}`,
          type: health <= Math.max(10, Math.round(maintenanceThreshold * 0.6)) ? 'danger' : 'warning',
          title: 'Sức khỏe thiết bị thấp',
          message: `${equip?.name || 'Trang bị'} đang ở mức ${health}%, dưới ngưỡng cảnh báo ${maintenanceThreshold}%`,
          equipment: equip,
          prediction: null,
          priority: health <= Math.max(10, Math.round(maintenanceThreshold * 0.6)) ? 1 : 2
        });
      }
    });

    return alertList.sort((a, b) => a.priority - b.priority);
  }, [predictions, equipment, maintenanceThreshold, predictiveAlertsEnabled, intelligenceData]);

  const persistDecisionTrace = useCallback(async ({ equip, prediction, replacement, inventory, source = 'single' }) => {
    if (!equip || !prediction) return;

    const risk = normalizeRiskLevel(prediction?.risk_level);
    const dueDays = getDaysUntil(prediction?.predicted_date);
    const replaceAction = String(replacement?.recommendation || replacement?.recommended_action || '').toUpperCase();
    const recommendation = replaceAction || 'KEEP';
    const confidencePercent = normalizeConfidencePercent(
      replacement?.confidence
      ?? prediction?.confidence
      ?? prediction?.confidence_score
      ?? (risk === 'high' ? 0.86 : risk === 'medium' ? 0.76 : 0.68),
      66
    );
    const overduePenalty = dueDays != null && dueDays < 0 ? 28 : 0;
    const riskScore = riskLevelScore(prediction?.risk_level);
    const replacementScore = recommendation === 'REPLACE' ? 22 : recommendation === 'REVIEW' ? 12 : 0;
    const aiScore = Math.max(10, Math.min(99, Math.round((riskScore * 0.5) + (confidencePercent * 0.22) + replacementScore + overduePenalty)));
    const maintenanceStatus = dueDays == null
      ? 'forecast_missing'
      : dueDays < 0
        ? 'overdue'
        : dueDays <= 7
          ? 'due_soon'
          : 'watching';
    const inventoryStatus = String(inventory?.status || inventory?.risk_level || 'unknown').toLowerCase();
    const suggestedOrder = Number(inventory?.suggested_order || inventory?.projected_need || 0);

    await api.ai.createPredictionRun({
      equipment_id: equip.equipment_id,
      equipment_name: equip.name,
      serial_number: equip.serial_number || null,
      horizon: Number(prediction?.average_interval_days || 30),
      ai_score: aiScore,
      maintenance_status: maintenanceStatus,
      inventory_status: inventoryStatus,
      replacement_recommendation: recommendation,
      suggested_order: Number.isFinite(suggestedOrder) ? suggestedOrder : null,
      insight: String(prediction?.rationale || replacement?.reason || '').slice(0, 380)
    }).catch(() => null);

    const nextActionType = recommendation === 'REPLACE'
      ? 'replacement_assessment'
      : maintenanceStatus === 'overdue'
        ? 'urgent_maintenance_coordination'
        : maintenanceStatus === 'due_soon'
          ? 'early_maintenance_coordination'
          : 'watch_and_track';

    await api.ai.createWorkflowAction({
      category: 'equipment_maintenance',
      action_type: nextActionType,
      dedupe_key: `equip-maint-${equip.equipment_id}-${source}`,
      title: `${equip.name || equip.equipment_id} - ${nextActionType}`,
      description: `Rủi ro ${prediction?.risk_level || 'Không rõ'}, độ tin cậy ${confidencePercent}%, mốc ${prediction?.predicted_date || '--'}`,
      priority: maintenanceStatus === 'overdue' || recommendation === 'REPLACE' ? 'high' : maintenanceStatus === 'due_soon' ? 'medium' : 'normal',
      confidence: Number((confidencePercent / 100).toFixed(2)),
      risk_level: prediction?.risk_level || null,
      source_ref: {
        equipment_id: equip.equipment_id,
        prediction_id: prediction?.prediction_id || null,
        source
      },
      payload: {
        due_days: dueDays,
        maintenance_status: maintenanceStatus,
        inventory_status: inventoryStatus,
        replacement_recommendation: recommendation,
        ai_score: aiScore
      }
    }).catch(() => null);
  }, []);

  // Single prediction
  const handlePredict = async (equip) => {
    if (!equip) return;
    setPredicting(true);
    setSelectedEquipment(equip);
    setUsageForecast(null);
    setReplacementSuggestion(null);
    setInventoryInsight(null);
    setAiExplanation(null);

    try {
      const result = await api.ai.maintenance({ equipment_id: equip.equipment_id });
      setCurrentPrediction(result);

      // Fetch related AI insights in parallel
      const [usageResRaw, replacementResRaw, inventoryRes, explainRes] = await Promise.all([
        api.ai.forecast({ equipment_id: equip.equipment_id, period_days: 30, unit: equip.unit }).catch(() => null),
        api.ai.replacement({
          equipment_id: equip.equipment_id,
          health_score: result?.health_score || equip.condition_score,
          maintenance_cost: Number(equip.repair_cost || 0),
          replacement_cost: Number(equip.replacement_cost || 0),
          lifespan: Number(equip.expected_lifespan_years || equip.lifespan || 10)
        }).catch(() => null),
        api.ai.inventory({
          equipment_id: equip.equipment_id,
          current_stock: Number(equip.current_quantity || 0),
          lead_time: Number(equip.lead_time_days || 30)
        }).catch(() => null),
        api.ai.aiExplain({
          equipment_id: equip.equipment_id,
          prediction: result,
          factors: [
            `Điểm sức khỏe: ${result?.health_score ?? equip.condition_score ?? '--'}`,
            `Chu kỳ trung bình: ${result?.average_interval_days ?? '--'} ngày`,
            `Rủi ro: ${result?.risk_level ?? 'N/A'}`
          ]
        }).catch(() => null)
      ]);

      const usageRes = normalizeUsageForecast(usageResRaw, 30);
      const replacementRes = normalizeReplacementSuggestion(replacementResRaw);

      setUsageForecast(usageRes);
      setReplacementSuggestion(replacementRes);
      setInventoryInsight(normalizeInventoryInsight(inventoryRes));
      setAiExplanation(normalizeAiExplanation(explainRes));

      await persistDecisionTrace({
        equip,
        prediction: result,
        replacement: replacementRes,
        inventory: inventoryRes,
        source: 'single'
      });

      // Refresh predictions from DB
      const freshPreds = await api.ai.listPredictions().catch(() => []);
      const normalizedFreshPreds = toArray(freshPreds).filter((item) => item && typeof item === 'object');
      if (normalizedFreshPreds.length) {
        setPredictions(normalizedFreshPreds.map(p => ({
          prediction_id: p.prediction_id,
          equipment_id: p.equipment_id,
          equipment_name: p.equipment_name,
          predicted_date: p.predicted_date,
          average_interval_days: p.average_interval_days,
          risk_level: p.risk_level,
          rationale: p.rationale,
          status: p.status,
          created_at: p.created_at
        })));
      }
    } catch (error) {
      console.error('Prediction error:', error);
    } finally {
      setPredicting(false);
    }
  };

  // Update prediction status (resolve/dismiss from alerts)
  const handleUpdatePredictionStatus = async (predictionId, newStatus) => {
    try {
      await api.ai.updatePrediction(predictionId, newStatus);
      setPredictions(prev => prev.map(p =>
        p.prediction_id === predictionId ? { ...p, status: newStatus } : p
      ));
    } catch (error) {
      console.error('Error updating prediction status:', error);
    }
  };

  // Batch prediction
  const handleBatchPredict = async () => {
    setShowBatchModal(true);
    setBatchPredictions([]);

    for (const equip of equipment) {
      try {
        const result = await api.ai.maintenance({ equipment_id: equip.equipment_id });
        const [replacementRes, inventoryRes] = await Promise.all([
          api.ai.replacement({
            equipment_id: equip.equipment_id,
            health_score: result?.health_score || equip.condition_score,
            maintenance_cost: Number(equip.repair_cost || 0),
            replacement_cost: Number(equip.replacement_cost || 0),
            lifespan: Number(equip.expected_lifespan_years || equip.lifespan || 10)
          }).catch(() => null),
          api.ai.inventory({
            equipment_id: equip.equipment_id,
            current_stock: Number(equip.current_quantity || 0),
            lead_time: Number(equip.lead_time_days || 30)
          }).catch(() => null)
        ]);

        setBatchPredictions(prev => [...prev, {
          ...result,
          equipment_id: equip.equipment_id,
          equipment: equip,
          replacement_recommendation: replacementRes?.recommendation || replacementRes?.recommended_action || null,
          inventory_status: inventoryRes?.status || inventoryRes?.risk_level || null,
          confidence: replacementRes?.confidence ?? result?.confidence ?? null
        }]);

        await persistDecisionTrace({
          equip,
          prediction: result,
          replacement: replacementRes,
          inventory: inventoryRes,
          source: 'batch'
        });
      } catch (error) {
        console.error(`Error predicting for ${equip.name}:`, error);
      }
    }

    // Refresh predictions from DB
    try {
      const freshPreds = await api.ai.listPredictions();
      const normalizedFreshPreds = toArray(freshPreds).filter((item) => item && typeof item === 'object');
      if (normalizedFreshPreds.length) {
        setPredictions(normalizedFreshPreds.map(p => ({
          prediction_id: p.prediction_id,
          equipment_id: p.equipment_id,
          equipment_name: p.equipment_name,
          predicted_date: p.predicted_date,
          average_interval_days: p.average_interval_days,
          risk_level: p.risk_level,
          rationale: p.rationale,
          status: p.status,
          created_at: p.created_at
        })));
      }
    } catch (err) {
      console.error('Error refreshing predictions:', err);
    }

    setShowAiScheduleQueue(true);
    await fetchData();
  };

  const handleCreateSuggestedSchedule = async (item) => {
    const equipmentId = item?.equipment?.equipment_id;
    if (!equipmentId) return;

    const technicianId = String(item?.recommended_technician_id || item?.technician_id || '').trim();
    const selectedTechnician = technicianId ? maintenanceTechnicianLookup.get(technicianId) : null;
    if (technicianId && !selectedTechnician) {
      pushActionFeedback('error', `${item?.equipment?.name || 'Trang bị'}: kỹ thuật viên không hợp lệ, vui lòng chọn kỹ thuật viên trong danh sách.`);
      setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'error' }));
      return;
    }

    setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'loading' }));
    try {
      const result = await api.equipment.createMaintenanceSchedule({
        equipment_id: equipmentId,
        scheduled_date: item.suggestedDate || new Date().toISOString().slice(0, 10),
        maintenance_type: 'Định kỳ',
        priority: toSchedulePriority(item.priorityLabel),
        technician_id: technicianId || null,
        technician: selectedTechnician?.full_name || item.recommended_technician || item.technician || '',
        recommended_technician_id: technicianId || null,
        recommended_technician: selectedTechnician?.full_name || item.recommended_technician || item.technician || '',
        maintenance_department: selectedTechnician?.profile?.assigned_workshop_unit || item.maintenance_department || null,
        recommended_team: item.recommended_team || null,
        assignment_status: item.assignment_status || null,
        assignment_status_label: item.assignment_status_label || null,
        assignment_source: item.assignment_source || null,
        note: item?.prediction?.rationale || 'Tạo từ hàng đợi gợi ý lịch bảo dưỡng AI',
        status: 'pending',
        source: 'ai-auto'
      });
      const summary = summarizeScheduleCreation(result);
      pushActionFeedback(summary.type === 'skipped' ? 'warning' : 'success', `${item?.equipment?.name || 'Trang bị'}: ${summary.message}`);

      if (item?.prediction?.prediction_id) {
        await api.ai.updatePrediction(item.prediction.prediction_id, 'pending').catch(() => null);
      }

      await fetchData();
      setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'done' }));
    } catch (error) {
      console.error('Error creating suggested schedule:', error);
      pushActionFeedback('error', error?.message || 'Không thể tạo lịch từ hàng đợi AI.');
      setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'error' }));
    }
  };

  const handleCreateUnscheduledAiSchedules = async (rows = []) => {
    const targets = (Array.isArray(rows) ? rows : [])
      .filter((item) => item?.equipment?.equipment_id)
      .filter((item) => !item?.hasOpenSchedule)
      .filter((item) => scheduleActionByEquipment[item.equipment.equipment_id] !== 'loading' && scheduleActionByEquipment[item.equipment.equipment_id] !== 'done');

    if (!targets.length) {
      setScheduleMessage('Không có đề xuất AI chưa lập lịch để tạo mới.');
      pushActionFeedback('warning', 'Không có đề xuất AI chưa lập lịch để tạo mới.');
      return;
    }

    const loadingMap = targets.reduce((acc, item) => {
      acc[item.equipment.equipment_id] = 'loading';
      return acc;
    }, {});
    setScheduleActionByEquipment((prev) => ({ ...prev, ...loadingMap }));

    const results = await Promise.allSettled(targets.map(async (item) => {
      const equipmentId = item.equipment.equipment_id;
      const result = await api.equipment.createMaintenanceSchedule({
        equipment_id: equipmentId,
        scheduled_date: item.suggestedDate || new Date().toISOString().slice(0, 10),
        maintenance_type: 'Định kỳ',
        priority: toSchedulePriority(item.priorityLabel),
        technician_id: item.recommended_technician_id || null,
        technician: item.recommended_technician || item.technician || '',
        recommended_technician_id: item.recommended_technician_id || null,
        recommended_technician: item.recommended_technician || item.technician || '',
        recommended_team: item.recommended_team || null,
        assignment_status: item.assignment_status || null,
        assignment_status_label: item.assignment_status_label || null,
        assignment_source: item.assignment_source || null,
        note: item?.prediction?.rationale || 'Tạo từ danh sách đề xuất AI chưa lập lịch',
        status: 'pending',
        source: 'ai-auto'
      });
      const summary = summarizeScheduleCreation(result);
      if (summary.type === 'skipped') {
        throw new Error(summary.message);
      }
      if (item?.prediction?.prediction_id) {
        await api.ai.updatePrediction(item.prediction.prediction_id, 'pending').catch(() => null);
      }
      return equipmentId;
    }));

    const nextStatus = {};
    let successCount = 0;
    let failedCount = 0;
    results.forEach((result, index) => {
      const id = targets[index]?.equipment?.equipment_id;
      if (!id) return;
      if (result.status === 'fulfilled') {
        nextStatus[id] = 'done';
        successCount += 1;
      } else {
        nextStatus[id] = 'error';
        failedCount += 1;
      }
    });
    setScheduleActionByEquipment((prev) => ({ ...prev, ...nextStatus }));
    setScheduleMessage(`Đã tạo ${successCount} lịch từ đề xuất AI chưa lập lịch${failedCount > 0 ? `, lỗi ${failedCount}` : ''}.`);
    pushActionFeedback(failedCount > 0 ? 'warning' : 'success', `Đã tạo ${successCount} lịch${failedCount > 0 ? `, bỏ qua/lỗi ${failedCount}` : ''} từ đề xuất AI chưa lập lịch.`);
    await fetchData();
  };

  const getLatestOpenScheduleByEquipment = useCallback((equipmentId) => {
    const rows = maintenanceSchedules.filter((row) => row?.equipment_id === equipmentId);
    const priority = { in_progress: 0, confirmed: 1, overdue: 2, due: 3, pending: 4 };
    return rows
      .filter((row) => ['pending', 'due', 'confirmed', 'in_progress', 'overdue'].includes(String(row.status || '').toLowerCase()))
      .sort((a, b) => {
        const sa = priority[String(a.status || '').toLowerCase()] ?? 9;
        const sb = priority[String(b.status || '').toLowerCase()] ?? 9;
        if (sa !== sb) return sa - sb;
        return new Date(a.scheduled_date || 0) - new Date(b.scheduled_date || 0);
      })[0] || null;
  }, [maintenanceSchedules]);

  const getLifecycleActionLabel = useCallback((equipmentId) => {
    const schedule = getLatestOpenScheduleByEquipment(equipmentId);
    if (!schedule) return 'Xác nhận bảo dưỡng';
    return getNextMaintenanceLifecycleAction(schedule.status)?.label || 'Xác nhận bảo dưỡng';
  }, [getLatestOpenScheduleByEquipment]);

  const handleAdvanceMaintenanceLifecycle = async (equip, prediction) => {
    const equipmentId = equip?.equipment_id;
    if (!equipmentId || !prediction?.prediction_id) return;

    const doneDate = new Date();
    const doneDateYmd = doneDate.toISOString().slice(0, 10);
    const nextDueDays = Number(prediction.average_interval_days || 45);
    const nextDue = new Date(doneDate.getTime() + nextDueDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'loading' }));
    try {
      let pendingSchedule = getLatestOpenScheduleByEquipment(equipmentId);

      if (!pendingSchedule?.schedule_id) {
        await api.equipment.createMaintenanceSchedule({
          equipment_id: equipmentId,
          scheduled_date: prediction.predicted_date || doneDateYmd,
          maintenance_type: 'Định kỳ',
          priority: prediction.risk_level || 'Trung bình',
          technician: equip.manager || '',
          note: prediction.rationale || 'Tạo lịch từ cảnh báo AI trước khi bắt đầu xử lý',
          source: 'ai-auto',
          status: 'pending'
        });
        await fetchData();
        pendingSchedule = getLatestOpenScheduleByEquipment(equipmentId);
      }

      if (pendingSchedule?.schedule_id) {
        const currentStatus = String(pendingSchedule.status || '').toLowerCase();
        const lifecycleAction = getNextMaintenanceLifecycleAction(currentStatus);
        if (!lifecycleAction) {
          throw new Error('Lịch hiện tại không hợp lệ để chuyển vòng đời bảo dưỡng.');
        }

        if (lifecycleAction.nextStatus === 'completed') {
          await api.equipment.updateMaintenanceScheduleStatus(pendingSchedule.schedule_id, {
            status: 'completed',
            completed_date: doneDateYmd,
            next_due_date: nextDue,
            technician: equip.manager || '',
            performed_by_unit: equip.managing_unit || equip.unit || '',
            maintenance_type: 'Định kỳ',
            content: prediction.rationale || 'Hoàn tất xử lý theo cảnh báo AI',
            result_label: 'Đã hoàn tất',
            status_after: 'Sẵn sàng',
            actual_cost: Number(equip.repair_cost || 0),
            estimated_cost: Number(equip.repair_cost || 0),
            note: prediction.rationale || 'Hoàn tất xử lý theo cảnh báo AI'
          });
          await api.ai.updatePrediction(prediction.prediction_id, 'resolved');
        } else {
          await api.equipment.updateMaintenanceScheduleStatus(pendingSchedule.schedule_id, {
            status: lifecycleAction.nextStatus,
            technician: equip.manager || '',
            note: prediction.rationale || (lifecycleAction.nextStatus === 'in_progress'
              ? 'Bắt đầu bảo dưỡng theo cảnh báo AI'
              : 'Xác nhận tiếp nhận bảo dưỡng theo cảnh báo AI')
          });
          await api.ai.updatePrediction(prediction.prediction_id, 'pending').catch(() => null);
        }
      }

      await fetchData();

      if (currentPrediction?.equipment_id === equipmentId) {
        const refreshed = await api.ai.maintenance({ equipment_id: equipmentId }).catch(() => null);
        setCurrentPrediction(refreshed || null);
      }

      setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'done' }));
      pushActionFeedback('success', `${equip?.name || 'Trang bị'}: đã cập nhật bước tiếp theo trong luồng bảo dưỡng.`);
    } catch (error) {
      console.error('Error completing maintenance:', error);
      pushActionFeedback('error', error?.message || 'Không thể cập nhật vòng đời bảo dưỡng.');
      setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'error' }));
    }
  };

  const openScheduleModal = (mode = 'manual', prefillEquipment = null) => {
    loadMaintenanceTechnicians();
    setScheduleMode(mode);
    setScheduleMessage('');
    setScheduleSubmitting(false);
    if (mode === 'auto') {
      const initialOverrides = autoSchedules.slice(0, 20).reduce((acc, item) => {
        const equipmentId = String(item?.equipment_id || '').trim();
        if (!equipmentId) return acc;
        const suggestedTechnicianId = String(item?.recommended_technician_id || item?.technician_id || '').trim();
        const suggestedTechnician = suggestedTechnicianId ? maintenanceTechnicianLookup.get(suggestedTechnicianId) : null;
        acc[equipmentId] = {
          technician: String(suggestedTechnician?.full_name || item?.recommended_technician || item?.technician || '').trim(),
          recommended_technician: String(suggestedTechnician?.full_name || item?.recommended_technician || item?.technician || '').trim(),
          recommended_technician_id: suggestedTechnicianId,
          technician_id: suggestedTechnicianId,
          maintenance_department: String(suggestedTechnician?.profile?.assigned_workshop_unit || item?.recommended_team || '').trim(),
          recommended_team: String(item?.recommended_team || '').trim()
        };
        return acc;
      }, {});
      setAutoScheduleOverrides(initialOverrides);
    }
    setScheduleForm((prev) => ({
      ...prev,
      equipment_id: prefillEquipment?.equipment_id || prev.equipment_id || equipment[0]?.equipment_id || '',
      scheduled_date: new Date().toISOString().slice(0, 10),
      technician_id: '',
      technician: '',
      maintenance_department: ''
    }));
    setShowScheduleModal(true);
  };

  const handleSubmitManualSchedule = async () => {
    if (!scheduleForm.equipment_id || !scheduleForm.scheduled_date) {
      setScheduleMessage('Vui lòng chọn trang bị và ngày bảo dưỡng.');
      return;
    }

    setScheduleSubmitting(true);
    setScheduleMessage('');
    try {
      const selectedTechnician = scheduleForm.technician_id
        ? maintenanceTechnicianLookup.get(String(scheduleForm.technician_id).trim())
        : null;

      if (scheduleForm.technician_id && !selectedTechnician) {
        setScheduleMessage('ID kỹ thuật viên không hợp lệ. Vui lòng chọn trong danh sách.');
        return;
      }

      const result = await api.equipment.createMaintenanceSchedule({
        equipment_id: scheduleForm.equipment_id,
        scheduled_date: scheduleForm.scheduled_date,
        maintenance_type: scheduleForm.maintenance_type,
        priority: scheduleForm.priority,
        technician_id: scheduleForm.technician_id || null,
        technician: selectedTechnician?.full_name || scheduleForm.technician,
        recommended_technician_id: scheduleForm.technician_id || null,
        recommended_technician: selectedTechnician?.full_name || scheduleForm.technician,
        maintenance_department: scheduleForm.maintenance_department || selectedTechnician?.profile?.assigned_workshop_unit || null,
        assignment_status: scheduleForm.technician_id ? 'assigned' : 'unassigned',
        assignment_status_label: scheduleForm.technician_id ? 'Phân công thủ công' : 'Chưa phân công',
        assignment_source: scheduleForm.technician_id ? 'manual_assigned' : 'manual',
        note: scheduleForm.note,
        source: 'manual',
        status: 'pending'
      });

      const skipReason = result?.data?.reason || result?.reason;
      const displaySkipReason = getBusinessReasonText(skipReason, 'Lịch bảo dưỡng trùng hoặc không hợp lệ theo nghiệp vụ.');
      setScheduleMessage(skipReason ? displaySkipReason : 'Đã tạo lịch bảo dưỡng thủ công thành công.');
      pushActionFeedback(skipReason ? 'warning' : 'success', skipReason ? displaySkipReason : 'Đã tạo lịch bảo dưỡng thủ công thành công.');
      await fetchData();
    } catch (error) {
      setScheduleMessage(error?.message || 'Không thể tạo lịch bảo dưỡng.');
      pushActionFeedback('error', error?.message || 'Không thể tạo lịch bảo dưỡng.');
    } finally {
      setScheduleSubmitting(false);
    }
  };

  const handleSubmitAutoScheduleBatch = async () => {
    setScheduleSubmitting(true);
    setScheduleMessage('');
    try {
      const selected = autoSchedules.slice(0, 20);
      const overrides = selected
        .map((item) => {
          const equipmentId = String(item?.equipment_id || '').trim();
          if (!equipmentId) return null;
          const override = autoScheduleOverrides[equipmentId] || {};
          const technicianId = String(override.technician_id || override.recommended_technician_id || item?.recommended_technician_id || item?.technician_id || '').trim();
          const selectedTechnician = technicianId ? maintenanceTechnicianLookup.get(technicianId) : null;
          if (technicianId && !selectedTechnician) {
            return {
              equipment_id: equipmentId,
              invalid_technician: true
            };
          }
          const technician = String(selectedTechnician?.full_name || override.technician || item?.recommended_technician || item?.technician || '').trim();
          const recommendedTechnician = String(override.recommended_technician || technician || '').trim();
          const recommendedTechnicianId = technicianId;
          const recommendedTeam = String(override.recommended_team || item?.recommended_team || '').trim();
          return {
            equipment_id: equipmentId,
            technician,
            recommended_technician: recommendedTechnician,
            recommended_technician_id: recommendedTechnicianId,
            technician_id: technicianId,
            maintenance_department: String(override.maintenance_department || selectedTechnician?.profile?.assigned_workshop_unit || '').trim(),
            recommended_team: recommendedTeam
          };
        })
        .filter(Boolean);

      const hasInvalidTechnician = overrides.some((item) => item.invalid_technician);
      if (hasInvalidTechnician) {
        setScheduleMessage('Có kỹ thuật viên không hợp lệ trong danh sách tự động. Vui lòng chọn lại đúng kỹ thuật viên.');
        return;
      }

      const result = await api.ai.createAutoMaintenanceSchedules({
        max_items: 20,
        overrides
      });
      const payload = result?.data || {};
      setScheduleMessage(`Đã xử lý ${payload.selected_count || 0} gợi ý: tạo ${payload.created_count || 0}, bỏ qua ${payload.skipped_count || 0}.`);
      pushActionFeedback('success', `Tạo lịch tự động: tạo ${payload.created_count || 0}, bỏ qua ${payload.skipped_count || 0}.`);
      await fetchData();
    } catch (error) {
      setScheduleMessage(error?.message || 'Không thể tạo lịch tự động từ AI.');
      pushActionFeedback('error', error?.message || 'Không thể tạo lịch tự động từ AI.');
    } finally {
      setScheduleSubmitting(false);
    }
  };

  const handleFinalizeReplacementDecision = async (item) => {
    const equipmentId = item?.equipment?.equipment_id;
    if (!equipmentId) return;

    const decision = item.tone === 'danger' ? 'replace' : item.tone === 'warning' ? 'review' : 'repair';
    const confidence = Number(item.confidence || 0) / 100;

    try {
      const event = await api.ai.createDecisionEvent({
        equipment_id: equipmentId,
        equipment_name: item?.equipment?.name || null,
        decision,
        confidence,
        reason: item.reason,
        source: 'ai_decision_board',
        action_status: decision === 'replace' ? 'reviewing' : 'new',
        payload: {
          repair_cost: item?.row?.repair_cost ?? null,
          replacement_cost: item?.row?.replacement_cost ?? null,
          cost_source: item.costSource || null
        }
      });

      if (decision === 'replace') {
        await api.ai.createWorkflowAction({
          category: 'equipment_maintenance',
          action_type: 'replacement_assessment',
          dedupe_key: `replace-final-${equipmentId}`,
          title: `${item?.equipment?.name || equipmentId} - replacement_assessment`,
          description: String(item.reason || 'Quyết định thay mới từ AI decision board').slice(0, 280),
          priority: 'high',
          confidence,
          source_ref: {
            equipment_id: equipmentId,
            decision_event_id: event?.event_id || null,
            source: 'ai_decision_board'
          },
          payload: {
            decision: 'replace',
            replacement_recommendation: 'REPLACE',
            repair_cost: item?.row?.repair_cost ?? null,
            replacement_cost: item?.row?.replacement_cost ?? null
          },
          status: 'reviewing'
        });
      }

      if (decision === 'repair') {
        openScheduleModal('manual', item.equipment);
      }

      pushActionFeedback('success', `${item?.equipment?.name || 'Trang bị'}: đã chốt quyết định ${decision === 'replace' ? 'thay mới' : decision === 'repair' ? 'sửa chữa' : 'thẩm định thêm'}.`);
      await fetchData();
    } catch (error) {
      pushActionFeedback('error', error?.message || 'Không thể chốt quyết định sửa/thay.');
    }
  };

  const handleScheduleLifecycleAction = async (schedule, nextStatus) => {
    const scheduleId = schedule?.schedule_id;
    if (!scheduleId || !nextStatus) return;

    const currentStatus = String(schedule?.status || '').toLowerCase();
    const equipmentName = schedule?.equipment?.name || schedule?.equipmentName || schedule?.equipment_name || schedule?.equipment_id || 'Trang bị';
    const transitionAllowed = (
      (['pending', 'due', 'overdue'].includes(currentStatus) && nextStatus === 'confirmed')
      || (currentStatus === 'confirmed' && nextStatus === 'in_progress')
      || (currentStatus === 'in_progress' && nextStatus === 'completed')
    );

    if (!transitionAllowed) {
      pushActionFeedback('error', `${equipmentName}: không thể chuyển từ ${currentStatus || 'unknown'} sang ${nextStatus}.`);
      return;
    }

    if (nextStatus === 'confirmed') {
      const assignedTechnician = String(
        schedule?.technician
        || schedule?.meta?.technician
        || schedule?.meta?.recommended_technician
        || ''
      ).trim();
      if (!assignedTechnician) {
        const message = `${equipmentName}: cần chọn người bảo dưỡng trước khi xác nhận bảo dưỡng.`;
        setScheduleMessage(message);
        pushActionFeedback('error', message);
        return;
      }
    }

    if (nextStatus === 'completed') {
      setCompletionDialog({
        open: true,
        schedule,
        condition_score_after: ''
      });
      return;
    }

    setScheduleStatusUpdating((prev) => ({ ...prev, [scheduleId]: true }));
    try {
      const payload = { status: nextStatus };
      await api.equipment.updateMaintenanceScheduleStatus(scheduleId, payload);
      await fetchData();
      const statusLabelMap = {
        confirmed: 'Đã xác nhận bảo dưỡng (đã khóa trang bị)',
        in_progress: 'Đang bảo dưỡng',
        completed: 'Đã hoàn tất bảo dưỡng'
      };
      pushActionFeedback('success', `${equipmentName}: ${statusLabelMap[nextStatus] || `đã chuyển sang ${nextStatus}`}.`);
    } catch (error) {
      console.error('Error updating schedule lifecycle:', error);
      pushActionFeedback('error', `${equipmentName}: ${error?.message || 'Không thể cập nhật vòng đời bảo dưỡng.'}`);
    } finally {
      setScheduleStatusUpdating((prev) => ({ ...prev, [scheduleId]: false }));
    }
  };

  const handleConfirmScheduleCompleted = async () => {
    const schedule = completionDialog?.schedule;
    const scheduleId = schedule?.schedule_id;
    if (!scheduleId) return;
    const equipmentName = schedule?.equipment?.name || schedule?.equipmentName || schedule?.equipment_name || schedule?.equipment_id || 'Trang bị';

    const suggestNextMaintenanceIntervalDays = ({ scheduleRow, conditionScoreAfter = null }) => {
      const maintenanceType = String(scheduleRow?.maintenance_type || '').toLowerCase();
      const equipmentId = String(scheduleRow?.equipment_id || scheduleRow?.equipment?.equipment_id || '').trim();
      const latestPred = equipmentId
        ? predictions
          .filter((item) => String(item?.equipment_id || '').trim() === equipmentId)
          .sort((a, b) => new Date(b?.updated_at || b?.created_at || 0) - new Date(a?.updated_at || a?.created_at || 0))[0]
        : null;
      const risk = String(latestPred?.risk_level || '').toLowerCase();
      const score = Number.isFinite(Number(conditionScoreAfter))
        ? Number(conditionScoreAfter)
        : Number(scheduleRow?.equipment?.condition_score ?? 70);

      let intervalDays = 60;
      if (maintenanceType.includes('dinh ky') || maintenanceType.includes('định kỳ') || maintenanceType.includes('periodic')) intervalDays = 90;
      else if (maintenanceType.includes('sua chua') || maintenanceType.includes('sửa chữa') || maintenanceType.includes('repair')) intervalDays = 60;
      else if (maintenanceType.includes('khan cap') || maintenanceType.includes('khẩn cấp') || maintenanceType.includes('emergency')) intervalDays = 35;

      if (risk === 'high' || risk === 'cao') intervalDays = Math.min(intervalDays, 40);
      if (risk === 'medium' || risk === 'trung bình') intervalDays = Math.min(intervalDays, 60);
      if (Number.isFinite(score)) {
        if (score <= 50) intervalDays = Math.min(intervalDays, 30);
        else if (score <= 65) intervalDays = Math.min(intervalDays, 45);
        else if (score >= 90 && (risk === 'low' || risk === 'thấp' || !risk)) intervalDays = Math.max(intervalDays, 105);
        else if (score >= 85) intervalDays = Math.max(intervalDays, 90);
      }

      return Math.max(14, Math.min(180, Math.round(intervalDays)));
    };

    setScheduleStatusUpdating((prev) => ({ ...prev, [scheduleId]: true }));
    try {
      const doneDate = new Date();
      const scoreText = String(completionDialog?.condition_score_after || '').trim();
      let parsedConditionScore = null;

      if (scoreText !== '') {
        const score = Number(scoreText);
        if (!Number.isFinite(score) || score < 0 || score > 100) {
          setScheduleMessage('Điểm tình trạng sau bảo dưỡng phải trong khoảng 0-100 hoặc để trống để hệ thống tự suy luận.');
          return;
        }
        parsedConditionScore = score;
      }

      const suggestedIntervalDays = suggestNextMaintenanceIntervalDays({
        scheduleRow: schedule,
        conditionScoreAfter: parsedConditionScore
      });
      const nextDue = new Date(doneDate.getTime() + suggestedIntervalDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const payload = {
        status: 'completed',
        completed_date: doneDate.toISOString().slice(0, 10),
        performed_by_unit: schedule?.equipment?.managing_unit || schedule?.equipment?.unit || '',
        maintenance_type: schedule?.maintenance_type || 'Định kỳ',
        content: 'Hoàn tất và ghi nhận kết quả bảo dưỡng',
        result_label: 'Đã hoàn tất',
        status_after: 'Sẵn sàng',
        actual_cost: Number(schedule?.equipment?.repair_cost || 0),
        estimated_cost: Number(schedule?.equipment?.repair_cost || 0),
        next_due_date: nextDue,
        next_interval_days: suggestedIntervalDays,
        note: 'Hoàn tất và ghi nhận kết quả bảo dưỡng'
      };

      if (parsedConditionScore != null) {
        payload.condition_score_after = parsedConditionScore;
      }

      await api.equipment.updateMaintenanceScheduleStatus(scheduleId, payload);

      // Khi lịch đã hoàn tất, đồng bộ các dự đoán của cùng trang bị sang trạng thái đã xử lý
      const completedEquipmentId = String(schedule?.equipment_id || schedule?.equipment?.equipment_id || '').trim();
      if (completedEquipmentId) {
        const activePredictions = predictions.filter((p) => (
          String(p?.equipment_id || '').trim() === completedEquipmentId
          && p?.status !== 'resolved'
          && p?.status !== 'dismissed'
          && p?.prediction_id
        ));
        if (activePredictions.length > 0) {
          await Promise.allSettled(activePredictions.map((p) => api.ai.updatePrediction(p.prediction_id, 'resolved')));
        }
      }

      setCompletionDialog({ open: false, schedule: null, condition_score_after: '' });
      await fetchData();
      pushActionFeedback('success', `${equipmentName}: đã hoàn tất bảo dưỡng. AI đề xuất kỳ bảo dưỡng tiếp theo vào ${formatDate(nextDue)} (${suggestedIntervalDays} ngày).`);
    } catch (error) {
      console.error('Error completing schedule lifecycle:', error);
      setScheduleMessage(error?.message || 'Không thể hoàn tất bảo dưỡng.');
      pushActionFeedback('error', `${equipmentName}: ${error?.message || 'Không thể hoàn tất bảo dưỡng.'}`);
    } finally {
      setScheduleStatusUpdating((prev) => ({ ...prev, [scheduleId]: false }));
    }
  };

  const handleCreateDemandNotification = async (row, adjustedUsage, sourceLabel) => {
    const targetName = demandGroupBy === 'category' ? (row.category || t('Không xác định')) : (row.unit_id || t('Không xác định'));
    const dateBucket = row?.date_bucket || row?.date || demandPeriod;
    const rowKey = `${targetName}-${dateBucket}`;
    const availableStock = Number(row.available_stock || 0);
    const shortage = Math.max(0, Number(adjustedUsage || 0) - availableStock);

    setDemandActionLoadingKey(rowKey);
    setDemandActionMessage('');
    try {
      const result = await api.ai.upsertDemandCoordinationActions({
        source: forecastSource === 'database' ? 'database' : 'csv',
        period: demandPeriod,
        group: demandGroupBy,
        date_bucket: dateBucket,
        items: [{
          target_key: row?.target_key || targetName,
          target_label: targetName,
          predicted_usage: Number(row.predicted_usage || 0),
          adjusted_usage: Number(adjustedUsage || 0),
          available_stock: availableStock,
          shortage,
          confidence: Number(row?.confidence ?? 0.78),
          risk_level: row?.risk_level || (shortage > 0 ? 'P1' : 'P3'),
          inferred_from_training: Boolean(row?.inferred_from_training),
          note: `Điều phối theo nguồn ${sourceLabel}`
        }]
      });
      await fetchData();
      setDemandActionMessage(`Đã đồng bộ điều phối cho ${targetName}: tạo mới ${Number(result?.created_count || 0)}, cập nhật ${Number(result?.updated_count || 0)}, bỏ qua ${Number(result?.skipped_count || 0)}.`);
    } catch (error) {
      console.error('Error creating demand notification:', error);
      setDemandActionMessage(`Không thể đồng bộ điều phối cho ${targetName}.`);
    } finally {
      setDemandActionLoadingKey('');
    }
  };

  const handleCreateDemandBatchPlan = async (rows, sourceLabel) => {
    if (!rows?.length) return;
    setDemandActionLoadingKey('batch');
    setDemandActionMessage('');
    setDemandBatchCreated([]);

    try {
      const topRows = rows.slice(0, 3);
      const requestRows = topRows.map((row) => {
        const targetName = demandGroupBy === 'category' ? (row.category || t('Không xác định')) : (row.unit_id || t('Không xác định'));
        const dateBucket = row?.date_bucket || row?.date || demandPeriod;
        const availableStock = Number(row.available_stock || 0);
        const shortage = Math.max(0, Number(row.adjusted_usage || 0) - availableStock);
        return {
          target_key: row?.target_key || targetName,
          target_label: targetName,
          date_bucket: dateBucket,
          predicted_usage: Number(row.predicted_usage || 0),
          adjusted_usage: Number(row.adjusted_usage || 0),
          available_stock: availableStock,
          shortage,
          confidence: Number(row?.confidence ?? 0.78),
          risk_level: row?.risk_level || (shortage > 0 ? 'P1' : 'P3'),
          inferred_from_training: Boolean(row?.inferred_from_training),
          note: `Top 3 điều phối theo nguồn ${sourceLabel}`
        };
      });

      const mainDateBucket = topRows[0]?.date_bucket || topRows[0]?.date || demandPeriod;
      const result = await api.ai.upsertDemandCoordinationActions({
        source: forecastSource === 'database' ? 'database' : 'csv',
        period: demandPeriod,
        group: demandGroupBy,
        date_bucket: mainDateBucket,
        items: requestRows
      });

      const resultByTarget = new Map((Array.isArray(result?.items) ? result.items : []).map((item) => [String(item?.target_key || ''), item]));
      const createdItems = topRows.map((row) => {
        const targetName = demandGroupBy === 'category' ? (row.category || t('Không xác định')) : (row.unit_id || t('Không xác định'));
        const availableStock = Number(row.available_stock || 0);
        const shortage = Math.max(0, Number(row.adjusted_usage || 0) - availableStock);
        const serverItem = resultByTarget.get(String(row?.target_key || targetName)) || null;
        return {
          targetName,
          adjustedUsage: Number(row.adjusted_usage || 0),
          availableStock,
          shortage,
          ok: String(serverItem?.status || '').toLowerCase() !== 'skipped',
          reason: serverItem?.reason || 'Không xác định'
        };
      });
      setDemandBatchCreated(createdItems);

      const createdCount = Number(result?.created_count || 0);
      const updatedCount = Number(result?.updated_count || 0);
      const skippedCount = Number(result?.skipped_count || 0);
      const skippedReasons = createdItems
        .filter((item) => !item.ok)
        .map((item) => `${item.targetName}: ${item.reason}`)
        .join(' | ');
      setDemandActionMessage(
        skippedReasons
          ? `Top 3 đã đồng bộ: tạo mới ${createdCount}, cập nhật ${updatedCount}, bỏ qua ${skippedCount}. Lý do: ${skippedReasons}`
          : `Top 3 đã đồng bộ: tạo mới ${createdCount}, cập nhật ${updatedCount}, bỏ qua ${skippedCount}.`
      );
      await fetchData();

    } catch (error) {
      console.error('Error creating demand batch plan:', error);
      setDemandActionMessage(t('Không thể tạo gói điều phối ưu tiên.'));
    } finally {
      setDemandActionLoadingKey('');
    }
  };

  const handleDismissDemandFeedback = () => {
    setDemandActionMessage('');
    setDemandAutoAlertHint('');
    setDemandBatchCreated([]);
  };

  const handleDemandWorkflowStatusChange = async (actionId, status, note = '') => {
    if (!actionId || !status) return;
    try {
      await api.ai.updateDemandWorkflowStatus(actionId, status, note);
      await fetchData();
      setDemandActionMessage(`Đã chuyển trạng thái công việc sang ${status}.`);
    } catch (error) {
      console.error('Error updating demand workflow action:', error);
      setDemandActionMessage(error?.message || 'Không thể cập nhật trạng thái luồng xử lý.');
      throw error;
    }
  };

  const handleReplacementCostDraftChange = (equipmentId, field, value) => {
    setReplacementCostDrafts((prev) => ({
      ...prev,
      [equipmentId]: {
        ...(prev[equipmentId] || {}),
        [field]: value
      }
    }));
  };

  const handleSaveReplacementCosts = async (row) => {
    const equipmentId = row?.equipment_id;
    if (!equipmentId) return;

    const draft = replacementCostDrafts[equipmentId] || {};
    const baseEquipment = equipmentById.get(equipmentId) || {};
    const baseRepairCost = baseEquipment.repair_cost ?? row.repair_cost ?? 0;
    const baseReplacementCost = baseEquipment.replacement_cost ?? row.replacement_cost ?? 0;

    const nextRepairCost = draft.repair_cost === '' || draft.repair_cost == null
      ? Number(baseRepairCost || 0)
      : Number(draft.repair_cost);
    const nextReplacementCost = draft.replacement_cost === '' || draft.replacement_cost == null
      ? Number(baseReplacementCost || 0)
      : Number(draft.replacement_cost);

    if (!Number.isFinite(nextRepairCost) || nextRepairCost < 0 || !Number.isFinite(nextReplacementCost) || nextReplacementCost < 0) {
      setReplacementCostMessage(t('Chi phí không hợp lệ. Vui lòng nhập số lớn hơn hoặc bằng 0.'));
      return;
    }

    setSavingReplacementCostId(equipmentId);
    setReplacementCostMessage('');
    try {
      await api.equipment.update(equipmentId, {
        repair_cost: nextRepairCost,
        replacement_cost: nextReplacementCost
      });

      setEquipment((prev) => prev.map((item) => item.equipment_id === equipmentId
        ? { ...item, repair_cost: nextRepairCost, replacement_cost: nextReplacementCost }
        : item));

      setReplacementCostDrafts((prev) => {
        const next = { ...prev };
        delete next[equipmentId];
        return next;
      });

      setReplacementCostMessage(`${t('Đã lưu chi phí cho')} ${row.name || t('trang bị')}: ${nextRepairCost} / ${nextReplacementCost}.`);
    } catch (error) {
      console.error('Error updating replacement costs:', error);
      setReplacementCostMessage(`${t('Không thể lưu chi phí cho')} ${row.name || t('trang bị')}.`);
    } finally {
      setSavingReplacementCostId('');
    }
  };

  const stockWorkflowStatusMap = {
    draft: 'Nháp',
    pending_approval: 'Chờ phê duyệt',
    approved: 'Đã duyệt',
    in_progress: 'Đang xử lý',
    completed: 'Hoàn tất',
    closed: 'Đóng'
  };

  const validateStockStatusModal = (form) => validateStockStatusModalPayload(form);

  const closeStockStatusModal = () => {
    setStockStatusModal({
      open: false,
      workflow: null,
      nextStatus: '',
      note: '',
      received_quantity: '',
      actual_replacement_cost: '',
      replacement_equipment_id: '',
      errors: {},
      submitting: false
    });
  };

  const handleStockWorkflowStatusAction = (workflow, nextStatus) => {
    setStockStatusModal({
      open: true,
      workflow,
      nextStatus,
      note: '',
      received_quantity: String(workflow?.payload?.recommended_order_qty || ''),
      actual_replacement_cost: String(workflow?.payload?.replacement_cost || ''),
      replacement_equipment_id: '',
      errors: {},
      submitting: false
    });
  };

  const handleSubmitStockStatusModal = async () => {
    const errors = validateStockStatusModal(stockStatusModal);
    if (Object.keys(errors).length > 0) {
      setStockStatusModal((prev) => ({ ...prev, errors }));
      return;
    }

    const workflowId = String(stockStatusModal?.workflow?.workflow_id || '').trim();
    if (!workflowId) return;

    const payload = {
      status: stockStatusModal.nextStatus,
      note: String(stockStatusModal.note || '').trim()
    };
    if (stockStatusModal.nextStatus === 'completed') {
      if (stockStatusModal.workflow?.type === 'shortage_request') {
        payload.received_quantity = Number(stockStatusModal.received_quantity);
      } else {
        payload.actual_replacement_cost = Number(stockStatusModal.actual_replacement_cost);
        if (String(stockStatusModal.replacement_equipment_id || '').trim()) {
          payload.replacement_equipment_id = String(stockStatusModal.replacement_equipment_id).trim();
        }
      }
    }

    setStockStatusModal((prev) => ({ ...prev, submitting: true }));
    setStockActionLoadingKey(`wf-${workflowId}-${stockStatusModal.nextStatus}`);
    try {
      await api.ai.updateStockWorkflowStatus(workflowId, payload);
      await api.ai.recomputeStockIntelligence({ demand_period: demandPeriod, demand_group_by: demandGroupBy }).catch(() => null);
      const refreshed = await api.ai.listStockWorkflows({ limit: 200 }).catch(() => ({ items: [] }));
      setStockWorkflows(toArray(refreshed?.items || refreshed).filter((item) => item && typeof item === 'object'));
      await fetchData();
      closeStockStatusModal();
      setStockActionMessage(`Đã chuyển trạng thái sang "${stockWorkflowStatusMap[payload.status] || payload.status}".`);
    } catch (error) {
      setStockStatusModal((prev) => ({ ...prev, submitting: false }));
      setStockActionMessage(error?.message || 'Không thể cập nhật trạng thái tác vụ.');
    } finally {
      setStockActionLoadingKey('');
    }
  };

  const renderDashboardLegacyBlock = () => {
    const data = intelligenceData || {};
    const demand = data.demand_forecast || {};
    const maintenance = data.maintenance_intelligence || {};
    const stock = data.stock_forecast || {};
    const replacement = data.replacement_recommendation || {};
    const dashboard = data.dashboard || {};
    const dashboardHealth = Math.max(5, Number(selectedEquipment?.condition_score || 80));

    const lowStockCount = dashboard.soon_out_of_stock || (stock.low_stock_alerts || []).length || 0;
    const highRiskCount = dashboard.about_to_fail || (maintenance.degradation_lists?.about_to_fail || []).length || stats.highRisk;
    const dueSoonCount = dashboard.maintenance_due_soon || predictions.filter((p) => {
      const d = getDaysUntil(p.predicted_date);
      return d !== null && d <= 30 && p.status !== 'resolved';
    }).length;
    const dangerEquip = predictions
      .filter((p) => p.risk_level === 'Cao' || p.risk_level === 'High')
      .slice(0, 3);
    const aiSuggestionsCount =
      (stock.reorder_recommendations || stock.reorder_suggestions || []).length +
      (maintenance.auto_schedule_plan?.created || 0) +
      (replacement.summary?.urgent_replacement || 0);

    const importantAlerts = alerts.slice(0, 4);
    const recentPredictions = [...predictions]
      .sort((a, b) => new Date(b.created_at || b.predicted_date || 0) - new Date(a.created_at || a.predicted_date || 0))
      .slice(0, 6);

    const lastMaintenanceValue =
      selectedEquipment?.last_maintenance_date ||
      selectedEquipment?.last_maintenance ||
      selectedEquipment?.maintenance_date ||
      null;
    const usagePerWeek =
      selectedEquipment?.weekly_usage_count ||
      selectedEquipment?.usage_frequency_per_week ||
      selectedEquipment?.monthly_consumption_rate ||
      '--';

    return (
      <>
        <div className="aim-overview-v2__section">
          <div className="aim-panel">
            <div className="aim-panel__header">
              <h3>{Icons.analytics} Dữ liệu tổng hợp AI</h3>
            </div>
            <div className="aim-panel__body">
              <div className="aim-summary-grid aim-dashboard-legacy__summary-grid">
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--primary">{Icons.dashboard}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{dashboard.total_equipment || stats.total}</span>
                    <span className="aim-summary-card__label">Tổng thiết bị</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--danger">{Icons.box}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{lowStockCount}</span>
                    <span className="aim-summary-card__label">Sắp hết</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--info">{Icons.trendUp}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{demand.highlights?.month_growth || '--'}</span>
                    <span className="aim-summary-card__label">Xu hướng sử dụng</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--danger">{Icons.alert}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{lowStockCount + dueSoonCount}</span>
                    <span className="aim-summary-card__label">Cảnh báo tổng</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--success">{Icons.sparkles}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{aiSuggestionsCount}</span>
                    <span className="aim-summary-card__label">Gợi ý AI</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--muted">{Icons.shield}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{dashboardHealth}%</span>
                    <span className="aim-summary-card__label">Health Score</span>
                  </div>
                </div>
              </div>

              {dangerEquip.length > 0 && (
                <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: 12 }}>
                  {dangerEquip.map((item) => (
                    <div key={item.prediction_id || item.equipment_id} style={{ border: '1px solid #ef4444', padding: 12, borderRadius: 10, background: 'rgba(239,68,68,0.06)', boxShadow: '0 6px 20px rgba(239,68,68,0.15)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#ef4444', fontWeight: 700 }}><span className="aim-inline-icon">{Icons.alert}</span>Nguy hiểm</div>
                      <div style={{ fontWeight: 700, marginTop: 4 }}>{item.equipment_name || item.equipment_id}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>Rủi ro: {item.risk_level} · Ngày dự đoán: {formatDate(item.predicted_date)}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="aim-an2__forecast-summary" style={{ marginTop: 12, flexWrap: 'wrap' }}>
                <span>Sắp hết: <strong>{lowStockCount}</strong></span>
                <span>Đến hạn bảo dưỡng: <strong>{dueSoonCount}</strong></span>
                <span>Rủi ro cao: <strong>{highRiskCount}</strong></span>
                <span>Đã dự đoán AI: <strong>{stats.predicted}</strong></span>
              </div>
            </div>
          </div>
        </div>

        <div className="aim-dashboard__grid">
          <div className="aim-panel">
            <div className="aim-panel__header">
              <h3>{Icons.sparkles} AI Dự đoán nhanh</h3>
            </div>
            <div className="aim-panel__body">
              <div className="aim-quick-predict">
                <div className="aim-quick-predict__select">
                  <label>Chọn trang bị</label>
                  <select
                    className="aim-select"
                    value={selectedEquipment?.equipment_id || ''}
                    onChange={(e) => setSelectedEquipment(equipment.find((eq) => eq.equipment_id === e.target.value))}
                  >
                    {equipment.map((item) => (
                      <option key={item.equipment_id} value={item.equipment_id}>{item.name} · {item.category}</option>
                    ))}
                  </select>
                </div>

                {selectedEquipment && (
                  <div className="aim-equipment-info">
                    <div className="aim-equipment-info__item">
                      <span className="aim-equipment-info__label">{Icons.activity} Trạng thái</span>
                      <span className="aim-equipment-info__value">{selectedEquipment.status || 'Sẵn sàng'}</span>
                    </div>
                    <div className="aim-equipment-info__item">
                      <span className="aim-equipment-info__label">{Icons.calendar} Bảo dưỡng gần nhất</span>
                      <span className="aim-equipment-info__value">{lastMaintenanceValue ? formatDate(lastMaintenanceValue) : '--'}</span>
                    </div>
                    <div className="aim-equipment-info__item">
                      <span className="aim-equipment-info__label">{Icons.clock} Tần suất/tuần</span>
                      <span className="aim-equipment-info__value">{usagePerWeek}</span>
                    </div>
                  </div>
                )}

                <button className="aim-btn aim-btn--primary" onClick={() => handlePredict(selectedEquipment)} disabled={!selectedEquipment || predicting}>
                  {predicting ? 'Đang dự đoán...' : <>{Icons.brain} Dự đoán với AI</>}
                </button>
              </div>
            </div>
          </div>

          <div className="aim-panel">
            <div className="aim-panel__header">
              <h3>{Icons.alert} Cảnh báo quan trọng</h3>
              <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => setActiveSection('alerts')}>
                Xem tất cả {Icons.chevronRight}
              </button>
            </div>
            <div className="aim-panel__body">
              {importantAlerts.map((alert) => (
                <div key={alert.id} className={`aim-alert-item aim-alert-item--${alert.type}`}>
                  <div className="aim-alert-item__icon">{alert.type === 'danger' ? Icons.xCircle : alert.type === 'warning' ? Icons.alert : Icons.clock}</div>
                  <div className="aim-alert-item__content">
                    <h4>{alert.title}</h4>
                    <p>{alert.message}</p>
                  </div>
                </div>
              ))}
              {importantAlerts.length === 0 && <p>Không có cảnh báo mới.</p>}
            </div>
          </div>
        </div>

        <div className="aim-predict__history">
          <h2 className="aim-predict__history-title">Dự đoán gần đây</h2>
          <div className="aim-predict__history-table-wrap">
            <table className="aim-ptable">
              <thead>
                <tr>
                  <th>Trang bị</th>
                  <th>Mức rủi ro</th>
                  <th>Ngày dự đoán</th>
                  <th>Kết quả</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recentPredictions.map((pred) => {
                  const eq = equipment.find((e) => e.equipment_id === pred.equipment_id);
                  return (
                    <tr key={pred.prediction_id || pred.equipment_id}>
                      <td>
                        <div className="aim-ptable__eq">
                          <span className="aim-ptable__eq-icon">{Icons.equipment}</span>
                          <div>
                            <strong>{eq?.name || pred.equipment_name || 'N/A'}</strong>
                            <small>{eq?.serial_number}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="aim-risk-badge" style={{ backgroundColor: RISK_LEVELS[pred.risk_level]?.bg, color: RISK_LEVELS[pred.risk_level]?.color }}>
                          {pred.risk_level}
                        </span>
                      </td>
                      <td>{formatDate(pred.predicted_date)}</td>
                      <td><span className={`aim-ptable__res aim-ptable__res--${pred.status === 'resolved' ? 'done' : 'pending'}`}>{pred.status === 'resolved' ? 'Đã bảo dưỡng' : 'Chờ xử lý'}</span></td>
                      <td>
                        <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => openPredictionDetail(pred, eq)}>
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {recentPredictions.length === 0 && <tr><td colSpan="5" className="aim-ptable__empty">Chưa có dự đoán gần đây.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  };

  const renderPredictFlowOverviewUnified = (data, activeSource) => {
    const stock = data.stock_forecast || {};
    const maintenanceData = data.maintenance_intelligence || {};
    const replacementData = data.replacement_recommendation || {};
    const usingCsvSource = activeSource === 'csv';
    const atRiskRows = toArray(maintenanceData.at_risk_list);
    const watchRows = toArray(maintenanceData.watch_list);
    const maintenanceAlerts = toArray(maintenanceData.maintenance_alerts);
    const atRiskByEquipment = new Map(atRiskRows.map((row) => [row.equipment_id, row]));
    const watchByEquipment = new Map(watchRows.map((row) => [row.equipment_id, row]));
    const maintenanceAlertByEquipment = maintenanceAlerts.reduce((acc, row) => {
      if (!row?.equipment_id) return acc;
      if (!acc[row.equipment_id]) acc[row.equipment_id] = [];
      acc[row.equipment_id].push(row);
      return acc;
    }, {});
    const autoScheduleByEquipment = new Map(toArray(autoSchedules).map((row) => [row.equipment_id, row]));
    const predictionRunsByEquipment = predictionRuns.reduce((acc, row) => {
      if (!row?.equipment_id) return acc;
      if (!acc[row.equipment_id]) acc[row.equipment_id] = [];
      acc[row.equipment_id].push(row);
      return acc;
    }, {});
    const workflowByEquipment = workflowActions.reduce((acc, row) => {
      const equipmentId = row?.source_ref?.equipment_id || row?.payload?.equipment_id || null;
      if (!equipmentId) return acc;
      if (!acc[equipmentId]) acc[equipmentId] = [];
      acc[equipmentId].push(row);
      return acc;
    }, {});

    if (usingCsvSource) {
      const summary = data.summary || {};
      const lowStockAlerts = stock.low_stock_alerts || [];
      const replacementRows = replacementData.repair_vs_replace || [];

      return (
        <div className="aim-flow__pane aim-flow-overview">
          <div className="aim-panel">
            <div className="aim-panel__header">
              <h3>{Icons.brain} Dự đoán hỏng hóc & Lịch sử bảo dưỡng (nguồn CSV)</h3>
            </div>
            <div className="aim-panel__body">
              {!forecastResult?.summary && (
                <div className="aim-empty-state aim-empty-state--small">
                  <p>Chưa có dữ liệu phân tích CSV. Hãy chọn file CSV hoặc dán dữ liệu, sau đó bấm "Phân tích AI".</p>
                </div>
              )}

              {forecastResult?.summary && (
                <>
                  <div className="aim-an2__forecast-summary" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
                    <span>Tổng thiết bị từ CSV: <strong>{summary.total_equipment || 0}</strong></span>
                    <span>Tổng cảnh báo AI: <strong>{summary.total_alerts || 0}</strong></span>
                    <span>Lịch bảo dưỡng tạo tự động: <strong>{data.auto_maintenance_schedule?.created || 0}</strong></span>
                  </div>

                  <div className="aim-dashboard__grid">
                    <div className="aim-panel">
                      <div className="aim-panel__header"><h3>{Icons.alert} Cảnh báo bảo dưỡng từ AI</h3></div>
                      <div className="aim-panel__body">
                        {(maintenanceAlerts || []).slice(0, 8).map((row, idx) => (
                          <div key={`${row.equipment_id || row.equipment_name}-${idx}`} className="aim-an2__forecast-alert">
                            <strong>{row.equipment_name || row.equipment_id || 'Trang bị'}</strong> - {row.message}
                          </div>
                        ))}
                        {maintenanceAlerts.length === 0 && <p>Chưa có cảnh báo bảo dưỡng từ dữ liệu CSV.</p>}
                      </div>
                    </div>

                    <div className="aim-panel">
                      <div className="aim-panel__header"><h3>{Icons.box} Cảnh báo tồn kho từ AI</h3></div>
                      <div className="aim-panel__body">
                        {(lowStockAlerts || []).slice(0, 8).map((row, idx) => (
                          <div key={`${row.equipment_id || row.equipment_name}-${idx}`} className="aim-an2__forecast-alert">
                            <strong>{row.equipment_name || row.equipment_id || 'Trang bị'}</strong> - {row.message}
                          </div>
                        ))}
                        {lowStockAlerts.length === 0 && <p>Chưa có cảnh báo tồn kho từ dữ liệu CSV.</p>}
                      </div>
                    </div>
                  </div>

                  <div className="aim-panel" style={{ marginTop: 12 }}>
                    <div className="aim-panel__header"><h3>{Icons.sparkles} Dự báo thay thế từ AI</h3></div>
                    <div className="aim-panel__body">
                      <div className="aim-predict__history-table-wrap" style={{ boxShadow: 'none', border: 'none' }}>
                        <table className="aim-ptable">
                          <thead>
                            <tr>
                              <th>Trang bị</th>
                              <th>Chi phí sửa</th>
                              <th>Chi phí mua mới</th>
                              <th>Đề xuất</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(replacementRows || []).slice(0, 8).map((row) => (
                              <tr key={row.equipment_id}>
                                <td>{row.name}</td>
                                <td>{row.repair_cost}</td>
                                <td>{row.replacement_cost}</td>
                                <td>{row.recommendation === 'REPLACE' ? 'Nên thay' : 'Tiếp tục dùng'}</td>
                              </tr>
                            ))}
                            {replacementRows.length === 0 && <tr><td colSpan="4" className="aim-ptable__empty">Chưa có đề xuất thay thế từ dữ liệu CSV.</td></tr>}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      );
    }

    const predictedByEquipment = new Map(predictions.map((pred) => [pred.equipment_id, pred]));
    const activeScheduleStatuses = new Set(['pending', 'due', 'confirmed', 'in_progress', 'overdue']);
    const openScheduleByEquipment = maintenanceSchedules.reduce((acc, row) => {
      const equipmentId = row?.equipment_id;
      const status = String(row?.status || '').toLowerCase();
      if (!equipmentId || !activeScheduleStatuses.has(status)) return acc;
      if (!acc[equipmentId]) acc[equipmentId] = [];
      acc[equipmentId].push(row);
      return acc;
    }, {});
    const latestScheduleByEquipment = maintenanceSchedules.reduce((acc, row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId) return acc;
      const currentTime = new Date(row?.updated_at || row?.created_at || row?.scheduled_date || 0).getTime();
      const prev = acc[equipmentId];
      const prevTime = prev ? new Date(prev?.updated_at || prev?.created_at || prev?.scheduled_date || 0).getTime() : -1;
      if (!prev || currentTime >= prevTime) acc[equipmentId] = row;
      return acc;
    }, {});
    const recentlyCompletedWithoutOpenScheduleIds = new Set(
      Object.keys(latestScheduleByEquipment).filter((equipmentId) => {
        const latest = latestScheduleByEquipment[equipmentId];
        const latestStatus = String(latest?.status || '').toLowerCase();
        const hasOpen = Array.isArray(openScheduleByEquipment[equipmentId]) && openScheduleByEquipment[equipmentId].length > 0;
        return latestStatus === 'completed' && !hasOpen;
      })
    );

    const replacementRows = replacementData.repair_vs_replace || [];
    const replacementByEquipment = new Map(
      replacementRows
        .map((row) => [row.equipment_id, row])
        .filter((row) => row[0])
    );

    const actionableEquipmentIds = new Set();
    atRiskRows.forEach((row) => {
      if (!row?.equipment_id) return;
      if (row?.actionable === true) actionableEquipmentIds.add(row.equipment_id);
    });
    maintenanceAlerts.forEach((row) => {
      if (!row?.equipment_id) return;
      if (row?.actionable === true) actionableEquipmentIds.add(row.equipment_id);
    });
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    Object.entries(openScheduleByEquipment).forEach(([equipmentId, schedules]) => {
      const hasDueTodayOrOverdue = (schedules || []).some((row) => {
        const d = row?.scheduled_date ? new Date(row.scheduled_date) : null;
        if (!d || Number.isNaN(d.getTime())) return false;
        d.setHours(0, 0, 0, 0);
        return d.getTime() <= now.getTime();
      });
      if (hasDueTodayOrOverdue) actionableEquipmentIds.add(equipmentId);
    });

    const executionBaseEquipment = filteredEquipment.filter((eq) => actionableEquipmentIds.has(eq.equipment_id));
    const visibleEquipment = executionBaseEquipment;
    const analyzedCount = predictions.length || equipment.length;
    const needMaintenanceCount = predictions.filter((p) => {
      const d = getDaysUntil(p.predicted_date);
      return d !== null && d <= 30 && p.status !== 'resolved';
    }).length;

    const highRiskEquipment = predictions
      .filter((pred) => {
        const equipmentId = String(pred?.equipment_id || '').trim();
        return (pred.risk_level === 'Cao' || pred.risk_level === 'High')
          && pred.status !== 'resolved'
          && pred.status !== 'dismissed'
          && !recentlyCompletedWithoutOpenScheduleIds.has(equipmentId);
      })
      .map((pred) => {
        const eq = equipment.find((item) => item.equipment_id === pred.equipment_id);
        if (!eq) return null;
        return { pred, eq, wear: Math.max(0, 100 - Number(eq.condition_score || 80)) };
      })
      .filter(Boolean)
      .sort((a, b) => b.wear - a.wear)
      .slice(0, 3);

    const healthWarnings = [...executionBaseEquipment]
      .map((eq) => ({ eq, health: Number(eq.condition_score || 80) }))
      .sort((a, b) => a.health - b.health)
      .slice(0, 4);

    const historyRows = buildDecisionTimelineRows({
      predictionRuns,
      workflowActions,
      maintenanceSchedules,
      decisionEvents
    })
      .map((item) => ({
        prediction_id: item.eventId,
        equipment_id: item.equipmentId,
        equipment_name: item.equipmentName,
        predicted_date: item.time,
        risk_level: item.source,
        rationale: item.summary,
        status: item.status,
        history_type: item.source,
        history_time: item.time,
        status_label: item.statusLabel
      }))
      .filter((item) => !hiddenTimelineEventIds.includes(String(item.prediction_id || '')))
      .slice(0, 24);

    const exportRows = executionBaseEquipment.map((eq) => {
      const pred = predictedByEquipment.get(eq.equipment_id);
      const health = Number(eq.condition_score || 80);
      const wear = Math.max(0, 100 - health);
      const risk = pred?.risk_level || 'Thấp';
      const days = pred ? getDaysUntil(pred.predicted_date) : null;
      const status = pred?.status === 'resolved' ? 'Đã bảo dưỡng' : pred?.status === 'dismissed' ? 'Bỏ qua' : 'Chờ xử lý';
      return {
        ten_trang_bi: eq.name || '--',
        ma_serial: eq.serial_number || eq.equipment_id || '--',
        loai: displayCategoryLabel(eq.category || '--'),
        suc_khoe: `${health}%`,
        hao_mon: `${wear}%`,
        muc_rui_ro: risk,
        den_han: days === null ? t('Chưa có ngày dự đoán') : days < 0 ? t('Đã quá hạn bảo dưỡng') : `${t('Còn')} ${days} ${t('ngày tới hạn')}`,
        ngay_du_doan: pred?.predicted_date ? formatDate(pred.predicted_date) : '--',
        trang_thai: status,
        su_dung_tuan: `${eq.usage_frequency_per_week || eq.weekly_usage_count || 0}/${t('tuần')}`
      };
    });

    const stockAlertPriority = { emergency: 0, warning: 1, watch: 2 };
    const allStockAlerts = (stock.depletion_risks || [])
      .filter((row) => String(row?.alert_level || '').toLowerCase() !== 'safe')
      .filter((row) => {
        const level = String(row?.alert_level || '').toLowerCase();
        if (level !== 'emergency') return true;
        return row?.temporary_assessment !== true;
      })
      .sort((a, b) => {
        const aLevel = String(a?.alert_level || '').toLowerCase();
        const bLevel = String(b?.alert_level || '').toLowerCase();
        const p = (stockAlertPriority[aLevel] ?? 99) - (stockAlertPriority[bLevel] ?? 99);
        if (p !== 0) return p;
        const ad = Number.isFinite(Number(a?.days_to_depletion)) ? Number(a.days_to_depletion) : 99999;
        const bd = Number.isFinite(Number(b?.days_to_depletion)) ? Number(b.days_to_depletion) : 99999;
        return ad - bd;
      });
    const stockRisks = allStockAlerts.slice(0, 10);
    const reorderRows = stock.reorder_recommendations || stock.reorder_suggestions || [];
    const stockRiskByEquipment = new Map(
      stockRisks
        .map((row) => [row.equipment_id, row])
        .filter((row) => row[0])
    );

    const priorityRankingRows = executionBaseEquipment
      .map((eq) => {
        const pred = predictedByEquipment.get(eq.equipment_id) || null;
        const replacement = replacementByEquipment.get(eq.equipment_id) || null;
        const stockRisk = stockRiskByEquipment.get(eq.equipment_id) || stockRisks.find((row) => (row?.name || '').toLowerCase() === (eq?.name || '').toLowerCase()) || null;
        const latestSchedule = (openScheduleByEquipment[eq.equipment_id] || maintenanceSchedules.filter((row) => row?.equipment_id === eq.equipment_id))
          .sort((a, b) => new Date(b.updated_at || b.created_at || b.scheduled_date || 0) - new Date(a.updated_at || a.created_at || a.scheduled_date || 0))[0] || null;
        const atRisk = atRiskByEquipment.get(eq.equipment_id) || null;
        const watchRisk = watchByEquipment.get(eq.equipment_id) || null;
        const maintenanceAlertsByEquipment = maintenanceAlertByEquipment[eq.equipment_id] || [];
        const primaryTriggerType = atRisk?.primary_trigger_type
          || watchRisk?.primary_trigger_type
          || maintenanceAlertsByEquipment[0]?.source_trigger
          || maintenanceAlertsByEquipment[0]?.type
          || null;
        const primaryTriggerReason = atRisk?.primary_trigger_reason
          || watchRisk?.primary_trigger_reason
          || maintenanceAlertsByEquipment[0]?.reason
          || null;
        const primaryTriggerClassification = atRisk?.primary_classification
          || watchRisk?.primary_classification
          || maintenanceAlertsByEquipment[0]?.source_trigger_label
          || null;
        const dueDays = getDaysUntil(pred?.predicted_date || eq?.next_maintenance_due);
        const fallbackRisk = Number(eq?.condition_score || 80) < 45 ? 'high' : Number(eq?.condition_score || 80) < 65 ? 'medium' : 'low';
        const normalizedRisk = normalizeRiskLevel(pred?.risk_level || atRisk?.risk_level || watchRisk?.risk_level || fallbackRisk);
        const riskScore = riskLevelScore(normalizedRisk);

        const lastMaintenanceDate = latestSchedule?.scheduled_date || eq?.last_maintenance_date || eq?.last_maintenance || eq?.maintenance_date || null;
        const daysSinceLastMaintenance = lastMaintenanceDate ? Math.max(0, Math.round((Date.now() - new Date(lastMaintenanceDate).getTime()) / (1000 * 60 * 60 * 24))) : null;
        const postRepairScore = daysSinceLastMaintenance == null ? 12 : Math.min(34, Math.round(daysSinceLastMaintenance * 0.35));

        const repeatedMaintenance = Number(replacement?.repeated_repairs_short_window || replacement?.recent_maintenance_90d || 0);
        const repeatedScore = repeatedMaintenance >= 3 ? 32 : repeatedMaintenance >= 2 ? 24 : repeatedMaintenance === 1 ? 14 : 4;
        const stockShortage = Number(stockRisk?.shortage || stockRisk?.estimated_shortage || 0);
        const stockScore = stockShortage > 0 ? Math.min(28, 12 + stockShortage) : 2;

        const modelConfidence = normalizeConfidencePercent(
          pred?.confidence
          ?? pred?.confidence_score
          ?? replacement?.confidence
          ?? (normalizedRisk === 'high' ? 0.86 : normalizedRisk === 'medium' ? 0.74 : 0.66),
          62
        );
        const lowConfidencePenalty = modelConfidence < 70 ? Math.round((70 - modelConfidence) * 0.9) : 0;

        const dataGaps = [];
        if (!pred?.predicted_date) dataGaps.push('missing_predicted_date');
        if (!pred?.rationale && !atRisk?.explainability?.summary) dataGaps.push('missing_ai_reason');
        if (!replacement || replacement?.is_temporary_assessment) dataGaps.push('temporary_cost_assessment');
        if (!stockRisk) dataGaps.push('missing_stock_projection');
        if (!(autoScheduleByEquipment.get(eq.equipment_id)?.recommended_technician || latestSchedule?.technician)) dataGaps.push('missing_technician_recommendation');

        const dueScore = dueDays == null
          ? 24
          : dueDays < 0
            ? 95
            : dueDays <= 7
              ? 72
              : dueDays <= 21
                ? 46
                : 22;
        const shouldReplace = replacement
          ? (replacement.decision === 'replace' || replacement.recommendation === 'REPLACE')
          : false;
        const replaceScore = shouldReplace ? 26 : replacement?.decision === 'review' ? 14 : 0;

        const priorityScore = Math.round(
          riskScore * 0.34
          + dueScore * 0.24
          + postRepairScore * 0.12
          + repeatedScore * 0.13
          + stockScore * 0.09
          + replaceScore * 0.12
          + lowConfidencePenalty
          + dataGaps.length * 3
        );

        const lane = classifyPriorityLane({
          priorityScore,
          shouldReplace,
          overdue: dueDays != null && dueDays < 0
        });

        const watchDaysLeft = Number(watchRisk?.days_left);
        const isWatchNearDue = Number.isFinite(watchDaysLeft) && watchDaysLeft <= 21;
        const hasMaintenanceAlert = maintenanceAlertsByEquipment.some((item) => item?.actionable === true);
        const hasOpenSchedule = Boolean(latestSchedule && activeScheduleStatuses.has(String(latestSchedule.status || '').toLowerCase()));
        const hasActionableAtRisk = Boolean(atRisk?.actionable === true);
        const needsReplacementAssessment = false;
        const hasDueOpenSchedule = Boolean(latestSchedule && (() => {
          if (!latestSchedule?.scheduled_date) return false;
          const d = new Date(latestSchedule.scheduled_date);
          if (Number.isNaN(d.getTime())) return false;
          d.setHours(0, 0, 0, 0);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return d.getTime() <= today.getTime();
        })());
        const isRecentlyCompletedWithoutOpenSchedule = recentlyCompletedWithoutOpenScheduleIds.has(String(eq?.equipment_id || '').trim());
        const isExecutionEligible = !isRecentlyCompletedWithoutOpenSchedule && Boolean(
          hasActionableAtRisk
          || hasMaintenanceAlert
          || hasDueOpenSchedule
        );
        const isQueueEligible = !isRecentlyCompletedWithoutOpenSchedule && Boolean(
          hasActionableAtRisk
          || hasMaintenanceAlert
          || hasDueOpenSchedule
        );

        const actionableReasonCodes = Array.isArray(atRisk?.actionable_reason_codes) && atRisk.actionable_reason_codes.length
          ? atRisk.actionable_reason_codes
          : (maintenanceAlertsByEquipment.find((item) => Array.isArray(item?.actionable_reason_codes) && item.actionable_reason_codes.length)?.actionable_reason_codes || []);

        const delay = computeDelayUrgency(dueDays, modelConfidence);
        const reasonLines = [
          primaryTriggerReason || (primaryTriggerType ? `Tín hiệu chính: ${primaryTriggerType}` : null),
          pred?.rationale || atRisk?.explainability?.summary || null,
          dueDays == null ? 'Chưa có mốc dự đoán chính xác.' : dueDays < 0 ? `Đã quá hạn ${Math.abs(dueDays)} ngày.` : `Còn ${dueDays} ngày đến mốc dự đoán.`,
          repeatedMaintenance > 0 ? `Bảo dưỡng lặp lại: ${repeatedMaintenance} lần trong cửa sổ gần đây.` : null,
          stockShortage > 0 ? `Ảnh hưởng tồn kho: thiếu ${stockShortage} đơn vị.` : null,
          dataGaps.length ? `Thiếu dữ liệu: ${dataGaps.length} điểm cần bổ sung.` : null
        ].filter(Boolean);

        const autoScheduleHint = autoScheduleByEquipment.get(eq.equipment_id) || null;
        const recommendedTechnician = autoScheduleHint?.recommended_technician || latestSchedule?.recommended_technician || latestSchedule?.technician || null;
        const technicianAvailability = autoScheduleHint?.technician_availability_status || null;
        const technicianWorkload = autoScheduleHint?.technician_current_workload;
        const runRows = predictionRunsByEquipment[eq.equipment_id] || [];
        const workflowRows = workflowByEquipment[eq.equipment_id] || [];
        const latestRun = runRows[0] || null;
        const latestWorkflow = workflowRows[0] || null;
        const blockedBy = [];
        if (latestSchedule && ['pending', 'due', 'confirmed', 'in_progress', 'overdue'].includes(String(latestSchedule.status || '').toLowerCase())) {
          blockedBy.push('Đã có lịch bảo dưỡng mở');
        }
        if (String(eq.status || '').toLowerCase().includes('bảo dưỡng') || String(eq.status || '').toLowerCase().includes('dang bao duong')) {
          blockedBy.push('Thiết bị đang trong trạng thái bảo dưỡng');
        }
        if (stockShortage > 0) blockedBy.push(`Thiếu phụ tùng (${stockShortage})`);
        if (!recommendedTechnician) blockedBy.push('Chưa có kỹ thuật viên đề cử');

        const displayedConfidence = calibrateOperationalConfidence({
          rawConfidence: modelConfidence,
          equipmentId: eq.equipment_id,
          dataGapCount: dataGaps.length,
          hasMaintenanceAlert,
          hasOpenSchedule,
          riskLevel: normalizedRisk,
          repeatedMaintenanceCount: repeatedMaintenance
        });

        const dependencies = [
          recommendedTechnician ? `KTV: ${recommendedTechnician}` : 'Cần dữ liệu kỹ thuật viên',
          technicianAvailability ? `Sẵn sàng: ${technicianAvailability}` : null,
          Number.isFinite(Number(technicianWorkload)) ? `Workload: ${technicianWorkload}` : null,
          stockShortage > 0 ? `Phụ tùng thiếu ${stockShortage}` : 'Tồn kho đủ cho lịch ngắn hạn'
        ].filter(Boolean);

        const suggestionDate = (() => {
          if (autoScheduleHint?.suggested_date) return autoScheduleHint.suggested_date;
          if (pred?.predicted_date) {
            const d = new Date(pred.predicted_date);
            d.setDate(d.getDate() - (lane === 'immediate' ? 2 : lane === 'soon' ? 5 : 9));
            return d.toISOString().slice(0, 10);
          }
          const d = new Date();
          d.setDate(d.getDate() + (lane === 'immediate' ? 1 : lane === 'soon' ? 4 : 8));
          return d.toISOString().slice(0, 10);
        })();

        return {
          equipment: eq,
          prediction: pred,
          replacement,
          stockRisk,
          latestSchedule,
          dueDays,
          confidence: displayedConfidence,
          modelConfidence,
          priorityScore,
          lane,
          delay,
          shouldReplace,
          dataGaps,
          dataGapCount: dataGaps.length,
          reasonLines,
          reasoning: reasonLines.join(' '),
          recommendedTechnician,
          recommended_technician: recommendedTechnician,
          recommended_technician_id: autoScheduleHint?.recommended_technician_id || latestSchedule?.recommended_technician_id || null,
          recommended_team: autoScheduleHint?.recommended_team || latestSchedule?.recommended_team || null,
          assignment_status: autoScheduleHint?.assignment_status || latestSchedule?.assignment_status || null,
          assignment_status_label: autoScheduleHint?.assignment_status_label || latestSchedule?.assignment_status_label || null,
          assignment_source: autoScheduleHint?.assignment_source || latestSchedule?.assignment_source || null,
          suggestedDate: suggestionDate,
          suggestedDateText: formatDate(suggestionDate),
          blockedBy,
          dependencies,
          technicianAvailability,
          technicianWorkload,
          riskLabel: normalizedRisk === 'high' ? 'Cao' : normalizedRisk === 'medium' ? 'Trung bình' : 'Thấp',
          priorityLabel: lane === 'immediate'
            ? 'Xử lý ngay'
            : lane === 'soon'
              ? 'Xử lý sớm'
              : 'Tiếp tục theo dõi',
          latestRun,
          latestWorkflow,
          primaryTriggerType,
          primaryTriggerReason,
          primaryTriggerClassification,
          isAtRisk: Boolean(atRisk),
          hasMaintenanceAlert,
          isWatchNearDue,
          hasOpenSchedule,
          needsReplacementAssessment,
          actionableReasonCodes,
          isExecutionEligible,
          isQueueEligible
        };
      })
      .sort((a, b) => b.priorityScore - a.priorityScore);

    const recommendedScheduleQueue = priorityRankingRows
      .filter((row) => row.prediction?.status !== 'resolved')
      .filter((row) => row.isQueueEligible)
      .filter((row) => ['immediate', 'soon'].includes(row.lane) || (row.dueDays != null && row.dueDays <= 21))
      .slice(0, 10)
      .map((row) => ({
        ...row,
        daysUntil: row.dueDays,
        temporaryHint: row.dataGapCount > 0 ? `Khuyến nghị điều phối còn ${row.dataGapCount} điểm thiếu dữ liệu.` : null,
        suggestedTechnician: row.recommendedTechnician,
        delayRisk: row.delay.text
      }));
    const unscheduledAiSuggestions = recommendedScheduleQueue.filter((row) => !row.hasOpenSchedule);
    const displayedQueue = aiQueueView === 'unscheduled' ? unscheduledAiSuggestions : recommendedScheduleQueue;
    const executionRows = priorityRankingRows.filter((row) => row.isExecutionEligible);
    const featuredEquipment = executionRows.slice(0, 2).map((row) => row.equipment);
    const overflowEquipment = executionRows.slice(2).map((row) => row.equipment);
    const visibleEquipmentCount = executionRows.length;
    const priorityByEquipment = new Map(priorityRankingRows.map((row) => [row.equipment.equipment_id, row]));
    const maintenancePerformedEquipmentIds = new Set(
      maintenanceSchedules
        .filter((row) => {
          const status = String(row?.status || '').toLowerCase();
          return status === 'in_progress' || status === 'completed';
        })
        .map((row) => String(row?.equipment_id || '').trim())
        .filter(Boolean)
    );
    const replacementFocusRows = replacementRows
      .map((row) => {
        const eq = equipment.find((item) => item.equipment_id === row.equipment_id);
        if (!eq) return null;
        const hasMaintenanceExecution = maintenancePerformedEquipmentIds.has(String(eq.equipment_id || '').trim());
        if (!hasMaintenanceExecution) return null;
        if (recentlyCompletedWithoutOpenScheduleIds.has(String(eq.equipment_id || '').trim())) return null;
        const isReplace = row.decision === 'replace' || row.recommendation === 'REPLACE';
        const isReview = row.decision === 'review';
        const hasRealCost = row.repair_cost != null && row.replacement_cost != null;
        const costSource = hasRealCost ? 'Chi phí thực tế' : 'Fallback theo tuổi đời/hao mòn';
        const confidence = Number.isFinite(Number(row.confidence))
          ? Math.max(0, Math.min(99, Math.round(Number(row.confidence) * (Number(row.confidence) > 1 ? 1 : 100))))
          : (isReplace ? (hasRealCost ? 90 : 74) : isReview ? (hasRealCost ? 80 : 65) : (hasRealCost ? 84 : 69));
        return {
          row,
          equipment: eq,
          action: isReplace ? t('Thay mới') : isReview ? t('Cân nhắc') : t('Bảo dưỡng tiếp'),
          tone: isReplace ? 'danger' : isReview ? 'warning' : 'safe',
          reason: row.rationale || (isReplace
            ? t('Chi phí sửa hoặc rủi ro tái hỏng cao, nên thay mới.')
            : isReview
              ? t('Cần thẩm định thêm trước khi quyết định cuối cùng.')
              : t('Có thể tiếp tục bảo dưỡng theo chu kỳ.')),
          costSource,
          confidence,
          provisional: !hasRealCost
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const sa = a.tone === 'danger' ? 3 : a.tone === 'warning' ? 2 : 1;
        const sb = b.tone === 'danger' ? 3 : b.tone === 'warning' ? 2 : 1;
        return sb - sa;
      })
      .slice(0, 8);

    const stockShortageTotal = stockRisks.reduce((sum, item) => sum + Math.max(0, Number(item.estimated_shortage || item.shortage || 0)), 0);
    const unresolvedPredictions = predictions.filter((pred) => pred.status !== 'resolved' && pred.status !== 'dismissed');
    const overdueCount = unresolvedPredictions.filter((pred) => {
      const days = getDaysUntil(pred.predicted_date);
      return days !== null && days < 0;
    }).length;

    const immediateRows = executionRows.filter((row) => row.lane === 'immediate');
    const soonRows = executionRows.filter((row) => row.lane === 'soon');
    const monitorRows = executionRows.filter((row) => row.lane === 'monitor');
    const focusEquipmentCount = immediateRows.length + soonRows.length;
    const stockImpactCount = stockRisks.filter((row) => {
      const riskKey = String(row?.risk_level || '').toLowerCase();
      return riskKey === 'high' || Number(row?.shortage || row?.estimated_shortage || 0) > 0;
    }).length;

    const displayWorkflowStatus = (status) => {
      const key = String(status || '').toLowerCase();
      const map = {
        pending: 'Chờ xử lý',
        due: 'Đến hạn',
        confirmed: 'Đã tiếp nhận (đang bảo dưỡng)',
        in_progress: 'Đang xử lý kỹ thuật',
        overdue: 'Quá hạn',
        completed: 'Hoàn tất'
      };
      return map[key] || (status || '--');
    };

    const groupedActionRecommendations = {
      maintenance: {
        title: 'Làm ngay',
        items: immediateRows.slice(0, 4).map((row, idx) => ({
          id: `maint-${row.equipment.equipment_id}-${idx}`,
          group: 'maintenance',
          equipmentName: row.equipment.name || row.equipment.equipment_id,
          equipmentRef: row.equipment.serial_number || row.equipment.equipment_id || '--',
          actionType: 'Điều phối bảo dưỡng ưu tiên',
          priority: row.dueDays != null && row.dueDays < 0 ? 'P1' : row.priorityScore >= 180 ? 'P1' : 'P2',
          confidence: row.confidence,
          reason: row.reasoning,
          dataSource: row.dataGapCount > 0
            ? `Dự đoán + lịch bảo dưỡng + sửa/thay (thiếu ${row.dataGapCount} nguồn)`
            : 'Dự đoán + lịch bảo dưỡng + diễn giải rủi ro',
          blockedBy: row.blockedBy,
          dependencies: row.dependencies,
          provisional: row.dataGapCount > 0,
          ctaLabel: 'Mở màn hình tạo lịch bảo dưỡng',
          onAction: () => openScheduleModal('manual', row.equipment),
          disabled: false,
          tone: row.priority === 'P1' ? 'danger' : 'warning',
          executionStatus: row.latestSchedule
            ? `Đang ${displayWorkflowStatus(row.latestSchedule.status)} (${formatDate(row.latestSchedule.scheduled_date || row.latestSchedule.updated_at || row.latestSchedule.created_at)})`
            : 'Chưa có lịch thực thi'
        }))
      },
      stock: {
        title: 'Cần bổ sung dữ liệu/tồn kho',
        items: stockRisks
          .filter((row) => String(row?.risk_level || '').toLowerCase() === 'high' || Number(row?.shortage || row?.estimated_shortage || 0) > 0)
          .slice(0, 3)
          .map((row, idx) => ({
            id: `stock-${row.equipment_id}-${idx}`,
            group: 'stock',
            equipmentName: row.name || row.equipment_id,
            equipmentRef: row.equipment_id || '--',
            actionType: 'Điều phối bù thiếu tồn kho',
            priority: 'P1',
            confidence: 86,
            reason: `Thiếu hụt ước tính ${Number(row.shortage || row.estimated_shortage || 0)} đơn vị; còn ${row.days_to_depletion ?? '--'} ngày trước khi cạn.`,
            dataSource: 'Dự báo tồn kho: depletion_risks + reorder_recommendations',
            blockedBy: Number(row?.shortage || row?.estimated_shortage || 0) <= 0 ? ['Chưa có thiếu hụt thực'] : [],
            dependencies: ['Cần workflow điều phối kho', 'Cần kế hoạch nhập bổ sung'],
            provisional: false,
            ctaLabel: 'Tạo cảnh báo điều phối',
            onAction: () => {
              setPredictFlow('stock');
              handleCreateStockBatch('shortage');
            },
            disabled: stockActionLoadingKey === 'shortage',
            tone: 'danger',
            executionStatus: stockActionLoadingKey === 'shortage'
              ? 'Đang tạo cảnh báo'
              : stockBatchCreated.length > 0
                ? 'Đã tạo cảnh báo'
                : 'Chưa thực thi'
          }))
      },
      replacement: {
        title: 'Cần thẩm định sửa/thay',
        items: replacementFocusRows.slice(0, 4).map((row, idx) => ({
          id: `replace-${row.equipment.equipment_id}-${idx}`,
          group: 'replacement',
          equipmentName: row.equipment.name || row.equipment.equipment_id,
          equipmentRef: row.equipment.serial_number || row.equipment.equipment_id || '--',
          actionType: row.tone === 'danger' ? 'Ưu tiên thẩm định thay mới' : row.tone === 'warning' ? 'Đánh giá sửa/thay trong kỳ' : 'Tiếp tục sửa chữa có kiểm soát',
          priority: row.tone === 'danger' ? 'P1' : row.tone === 'warning' ? 'P2' : 'P3',
          confidence: row.confidence,
          reason: `${getBusinessReasonText(row.reason, 'Phân tích sửa/thay từ AI')} (chi phí sửa: ${row.row.repair_cost ?? '--'}; thay mới: ${row.row.replacement_cost ?? '--'}).`,
          dataSource: row.costSource,
          blockedBy: row.provisional ? ['Thiếu dữ liệu cost history đầy đủ'] : [],
          dependencies: ['Yêu cầu thẩm định kỹ thuật', 'Yêu cầu phê duyệt ngân sách'],
          provisional: row.provisional,
          ctaLabel: 'Mở màn hình thẩm định sửa/thay',
          onAction: () => setPredictFlow('stock'),
          disabled: false,
          tone: row.tone === 'danger' ? 'warning' : 'neutral',
          executionStatus: (() => {
            const latestDecision = decisionEvents
              .filter((item) => String(item?.equipment_id || '') === String(row.equipment.equipment_id || ''))
              .sort((a, b) => new Date(b?.occurred_at || b?.updated_at || b?.created_at || 0) - new Date(a?.occurred_at || a?.updated_at || a?.created_at || 0))[0];
            if (latestDecision?.action_status) return getWorkflowStatusLabel(latestDecision.action_status);
            return row.tone === 'danger' ? 'Chờ hội đồng thẩm định' : 'Đang theo dõi định kỳ';
          })()
        }))
      },
      monitor: {
        title: 'Theo dõi định kỳ',
        items: monitorRows.slice(0, 4).map((row, idx) => ({
          id: `monitor-${row.equipment.equipment_id}-${idx}`,
          group: 'monitor',
          equipmentName: row.equipment.name || row.equipment.equipment_id,
          equipmentRef: row.equipment.serial_number || row.equipment.equipment_id || '--',
          actionType: 'Giám sát và làm giàu dữ liệu',
          priority: 'P3',
          confidence: row.confidence,
          reason: row.reasoning,
          dataSource: row.dataGapCount > 0 ? `Theo dõi với ${row.dataGapCount} khoảng trống dữ liệu` : 'Dữ liệu ổn định, chưa cần can thiệp mạnh',
          blockedBy: row.blockedBy,
          dependencies: row.dependencies,
          provisional: row.dataGapCount > 0,
          ctaLabel: 'Đồng bộ lại dữ liệu',
          onAction: fetchData,
          disabled: loading,
          tone: 'neutral',
          executionStatus: loading ? 'Đang đồng bộ' : (row.latestWorkflow?.status ? `Luồng xử lý: ${getWorkflowStatusLabel(row.latestWorkflow.status)}` : 'Theo dõi định kỳ')
        }))
      }
    };

    const actionRecommendations = [
      ...groupedActionRecommendations.maintenance.items,
      ...groupedActionRecommendations.stock.items,
      ...groupedActionRecommendations.replacement.items,
      ...groupedActionRecommendations.monitor.items
    ];
    const aiActionHighRiskCount = executionRows.filter((row) => row.riskLabel === 'Cao').length;
    const aiHealthWarningCount = executionRows.filter((row) => Number(row?.equipment?.condition_score || 80) < maintenanceThreshold).length;
    const aiMissingSourceCount = actionRecommendations.filter((action) => {
      if (action?.provisional) return true;
      const blockers = Array.isArray(action?.blockedBy) ? action.blockedBy : [];
      return blockers.some((entry) => /thiếu|chưa có/i.test(String(entry || '')));
    }).length;

    const monthlySummaryRows = (() => {
      const bucket = new Map();
      predictions.forEach((pred) => {
        const eq = equipment.find((item) => item.equipment_id === pred.equipment_id);
        const baseDate = pred.predicted_date || pred.created_at;
        const keyDate = baseDate ? new Date(baseDate) : new Date();
        const monthKey = Number.isNaN(keyDate.getTime()) ? t('Không xác định') : `${String(keyDate.getMonth() + 1).padStart(2, '0')}/${keyDate.getFullYear()}`;
        const category = displayCategoryLabel(eq?.category || 'Khác');
        const key = `${monthKey}__${category}`;
        const normalizedRisk = String(pred.risk_level || '').toLowerCase();
        if (!bucket.has(key)) {
          bucket.set(key, {
            thang: monthKey,
            nhom_trang_bi: category,
            tong_du_doan: 0,
            rui_ro_cao: 0,
            rui_ro_trung_binh: 0,
            rui_ro_thap: 0,
            da_xu_ly: 0,
            cho_xu_ly: 0
          });
        }
        const row = bucket.get(key);
        row.tong_du_doan += 1;
        if (normalizedRisk === 'cao' || normalizedRisk === 'high') row.rui_ro_cao += 1;
        else if (normalizedRisk === 'trung bình' || normalizedRisk === 'medium') row.rui_ro_trung_binh += 1;
        else row.rui_ro_thap += 1;
        if (pred.status === 'resolved') row.da_xu_ly += 1;
        else row.cho_xu_ly += 1;
      });
      return [...bucket.values()].sort((a, b) => {
        const [ma, ya] = a.thang.split('/');
        const [mb, yb] = b.thang.split('/');
        const ta = Number(ya) * 100 + Number(ma);
        const tb = Number(yb) * 100 + Number(mb);
        return tb - ta;
      });
    })();

    const exportHistoryRows = historyRows.map((pred) => {
      const eq = equipment.find((e) => e.equipment_id === pred.equipment_id);
      const health = Number(eq?.condition_score || 80);
      const wear = Math.max(0, 100 - health);
      return {
        ten_trang_bi: eq?.name || pred.equipment_name || '--',
        ma_serial: eq?.serial_number || pred.equipment_id || '--',
        hao_mon: `${wear}%`,
        ngay_du_doan: formatDate(pred.predicted_date),
        ket_qua: pred.status === 'resolved' ? t('Đã bảo dưỡng') : pred.status === 'dismissed' ? t('Bỏ qua') : t('Chờ xử lý')
      };
    });

    const exportStamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');

    const handleExportCsv = () => {
      const headers = [t('Tên trang bị'), t('Mã serial'), t('Loại'), t('Sức khỏe'), t('Hao mòn'), t('Mức rủi ro'), t('Tới hạn'), t('Ngày dự đoán'), t('Trạng thái'), t('Sử dụng/tuần')];
      const lines = exportRows.map((row) => [
        row.ten_trang_bi,
        row.ma_serial,
        row.loai,
        row.suc_khoe,
        row.hao_mon,
        row.muc_rui_ro,
        row.den_han,
        row.ngay_du_doan,
        row.trang_thai,
        row.su_dung_tuan
      ].map(csvCell).join(','));
      const csv = ['\uFEFF' + headers.map(csvCell).join(','), ...lines].join('\n');
      downloadBlobFile(csv, 'text/csv;charset=utf-8;', `ai-maintenance-overview-${exportStamp}.csv`);
    };

    const handleExportExcel = () => {
      const equipmentTableRows = exportRows.map((row) => `
        <tr>
          <td>${htmlEscape(row.ten_trang_bi)}</td>
          <td>${htmlEscape(row.ma_serial)}</td>
          <td>${htmlEscape(row.loai)}</td>
          <td>${htmlEscape(row.suc_khoe)}</td>
          <td>${htmlEscape(row.hao_mon)}</td>
          <td>${htmlEscape(row.muc_rui_ro)}</td>
          <td>${htmlEscape(row.den_han)}</td>
          <td>${htmlEscape(row.ngay_du_doan)}</td>
          <td>${htmlEscape(row.trang_thai)}</td>
          <td>${htmlEscape(row.su_dung_tuan)}</td>
        </tr>
      `).join('');

      const historyTableRows = exportHistoryRows.map((row) => `
        <tr>
          <td>${htmlEscape(row.ten_trang_bi)}</td>
          <td>${htmlEscape(row.ma_serial)}</td>
          <td>${htmlEscape(row.hao_mon)}</td>
          <td>${htmlEscape(row.ngay_du_doan)}</td>
          <td>${htmlEscape(row.ket_qua)}</td>
        </tr>
      `).join('');

      const excelHtml = `
        <html>
          <head>
            <meta charset="UTF-8" />
            <style>
              table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
              th, td { border: 1px solid #d1d5db; padding: 8px; font-family: Arial, sans-serif; font-size: 12px; }
              th { background: #0A5C36; color: #ffffff; text-align: left; }
              h2 { font-family: Arial, sans-serif; color: #0A5C36; margin: 10px 0; }
            </style>
          </head>
          <body>
            <h2>Dự đoán hỏng hóc và bảo dưỡng - Thiết bị hiện tại</h2>
            <table>
              <thead>
                <tr>
                  <th>Tên trang bị</th><th>Mã serial</th><th>Loại</th><th>Sức khỏe</th><th>Hao mòn</th><th>Mức rủi ro</th><th>Tới hạn</th><th>Ngày dự đoán</th><th>Trạng thái</th><th>Sử dụng/tuần</th>
                </tr>
              </thead>
              <tbody>${equipmentTableRows}</tbody>
            </table>
            <h2>Lịch sử dự đoán AI</h2>
            <table>
              <thead>
                <tr>
                  <th>Tên trang bị</th><th>Mã serial</th><th>Hao mòn</th><th>Ngày dự đoán</th><th>Kết quả</th>
                </tr>
              </thead>
              <tbody>${historyTableRows}</tbody>
            </table>
          </body>
        </html>
      `;

      downloadBlobFile(`\uFEFF${excelHtml}`, 'application/vnd.ms-excel;charset=utf-8;', `ai-maintenance-overview-${exportStamp}.xls`);
    };

    const handleExportMonthlySummary = () => {
      const headers = [t('Tháng'), t('Nhóm trang bị'), t('Tổng dự đoán'), t('Rủi ro cao'), t('Rủi ro trung bình'), t('Rủi ro thấp'), t('Đã xử lý'), t('Chờ xử lý')];
      const lines = monthlySummaryRows.map((row) => [
        row.thang,
        row.nhom_trang_bi,
        row.tong_du_doan,
        row.rui_ro_cao,
        row.rui_ro_trung_binh,
        row.rui_ro_thap,
        row.da_xu_ly,
        row.cho_xu_ly
      ].map(csvCell).join(','));
      const csv = ['\uFEFF' + headers.map(csvCell).join(','), ...lines].join('\n');
      downloadBlobFile(csv, 'text/csv;charset=utf-8;', `ai-maintenance-monthly-summary-${exportStamp}.csv`);
    };

    const matchedPrediction = currentPrediction
      ? predictions.find((p) => p.equipment_id === currentPrediction.equipment_id)
      : null;

    const statusLabel = matchedPrediction?.status === 'resolved'
      ? t('Đã xử lý')
      : matchedPrediction?.status === 'dismissed'
        ? t('Bỏ qua')
        : t('Chờ xử lý');

    const healthScore = Math.max(5, Number(currentPrediction?.health_score ?? selectedEquipment?.condition_score ?? 80));
    const wearScore = Math.max(0, 100 - healthScore);
    const healthToneColor = getHealthToneColor(healthScore);
    const wearToneColor = getWearToneColor(wearScore);
    const detailName = currentPrediction?.equipment_name || selectedEquipment?.name || 'Trang bị';
    const detailSerial = selectedEquipment?.serial_number || currentPrediction?.equipment_id || '--';
    const detailPredictedDate = currentPrediction?.predicted_date ? formatDate(currentPrediction.predicted_date) : 'Chưa có ngày';
    const detailInterval = currentPrediction?.average_interval_days ? `${currentPrediction.average_interval_days} ngày` : 'Không rõ';
    const detailRisk = currentPrediction?.risk_level || 'Không rõ';
    const missionMood = overdueCount > 0 ? 'critical' : needMaintenanceCount > 0 ? 'active' : 'stable';
    const coverageLabels = {
      maintenancePrediction: 'Dự đoán bảo dưỡng',
      maintenanceRecord: 'Lịch sử bảo dưỡng',
      maintenanceLog: 'Nhật ký bảo dưỡng',
      equipmentUsageHistory: 'Lịch sử sử dụng trang bị',
      inventory: 'Dữ liệu tồn kho',
      trainingUsage: 'Dữ liệu huấn luyện/tải vận hành',
      replacementCostRepairCost: 'Chi phí sửa và thay',
      actualCostHistory: 'Lịch sử chi phí thực tế',
      technicianRecommendation: 'Đề cử kỹ thuật viên',
      openMaintenanceSchedule: 'Lịch bảo dưỡng đang mở'
    };
    const missingCoverageLabels = dataCoverage.missing
      .map((key) => coverageLabels[key] || key)
      .slice(0, 4);

    const formatOpsTaskCode = (...candidates) => {
      const raw = candidates
        .map((item) => String(item || '').trim())
        .find((item) => item.length > 0);
      if (!raw) return 'TASK-000000';
      const compact = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (!compact) return 'TASK-000000';
      return `TASK-${compact.slice(-8).padStart(8, '0')}`;
    };

    const renderExecutionCard = (item, { compact = false } = {}) => {
      const priorityContext = priorityByEquipment.get(item.equipment_id) || null;
      const pred = predictedByEquipment.get(item.equipment_id);
      const latestWorkflow = priorityContext?.latestWorkflow || null;
      const isResolved = pred?.status === 'resolved';
      const activePred = isResolved ? null : pred;
      const replacementDecision = replacementByEquipment.get(item.equipment_id);
      const stockRisk = stockRiskByEquipment.get(item.equipment_id) || stockRisks.find((row) => (row?.name || '').toLowerCase() === (item?.name || '').toLowerCase()) || null;
      const latestSchedule = getLatestOpenScheduleByEquipment(item.equipment_id);
      const health = Number(item.condition_score || 80);
      const risk = activePred?.risk_level || 'Thấp';
      const riskMeta = RISK_LEVELS[risk] || RISK_LEVELS.Thấp;
      const days = activePred ? getDaysUntil(activePred.predicted_date) : null;
      const shouldReplace = replacementDecision?.decision === 'replace' || replacementDecision?.recommendation === 'REPLACE';
      const shouldReviewReplace = replacementDecision?.decision === 'review';
      const isWatchOnly = !isResolved && !shouldReplace && !shouldReviewReplace && (risk === 'Thấp' || risk === 'Low') && (days === null || days > 7);
      const lane = priorityContext?.lane || 'monitor';
      const confidence = priorityContext?.confidence ?? normalizeConfidencePercent(pred?.confidence, 64);
      const scheduleStatus = String(latestSchedule?.status || '').toLowerCase();
      const lifecycleAction = getNextMaintenanceLifecycleAction(scheduleStatus);
      const scheduleStateLabelMap = {
        pending: 'Chờ xác nhận',
        due: 'Đến hạn bảo dưỡng',
        overdue: 'Quá hạn bảo dưỡng',
        confirmed: 'Đã xác nhận bảo dưỡng',
        in_progress: 'Đang bảo dưỡng'
      };
      const aiStateLabel = scheduleStateLabelMap[scheduleStatus] || (
        isResolved
          ? 'Đã bảo dưỡng'
          : lane === 'immediate' || (risk === 'Cao' || risk === 'High')
              ? 'Cần xử lý ngay'
              : lane === 'soon'
                ? 'Đang theo dõi'
                : days !== null && days <= 7
                  ? 'Sắp đến hạn'
                  : isWatchOnly
                    ? 'Theo dõi định kỳ'
                    : 'Đang theo dõi'
      );
      const aiReason = activePred?.rationale
        || priorityContext?.reasoning
        || replacementDecision?.rationale
        || (risk === 'Cao' || risk === 'High'
          ? 'AI phát hiện mức rủi ro cao theo chu kỳ sử dụng và hao mòn.'
          : 'AI theo dõi định kỳ và chờ thêm dữ liệu vận hành.');
      const nextActionText = scheduleStatus === 'pending' || scheduleStatus === 'due' || scheduleStatus === 'overdue'
        ? 'Xác nhận bảo dưỡng để khóa trang bị theo quy trình.'
        : scheduleStatus === 'confirmed'
          ? 'Bắt đầu bảo dưỡng theo lịch đã xác nhận.'
          : scheduleStatus === 'in_progress'
            ? 'Hoàn thành bảo dưỡng để tự động mở lại trang bị.'
            : isResolved
              ? 'Theo dõi nguy cơ hỏng lại theo chu kỳ kế tiếp.'
              : lane === 'immediate'
                  ? 'Điều phối gấp với kỹ thuật viên phù hợp và chặn trễ hạn.'
                  : lane === 'soon'
                    ? 'Xếp lịch sớm và khóa vật tư để tránh chuyển thành khẩn cấp.'
                    : days != null && days < 0
                      ? 'Đã quá hạn, cần tạo lịch bảo dưỡng ngay.'
                      : 'Xếp lịch bảo dưỡng trước mốc dự đoán.';
      const shortNextAction = String(nextActionText || '');
      const shortSchedule = latestSchedule
        ? `${displayWorkflowStatus(latestSchedule.status)} · ${formatDate(latestSchedule.scheduled_date || latestSchedule.updated_at || latestSchedule.created_at)}`
        : 'Chưa có lịch mở';
      const blockList = (priorityContext?.blockedBy || []).filter((entry) => !(lifecycleAction && entry === 'Đã có lịch bảo dưỡng mở'));
      const triggerTypeRaw = String(priorityContext?.primaryTriggerType || '').trim();
      const triggerClassificationRaw = String(priorityContext?.primaryTriggerClassification || '').trim();
      const triggerDetail = triggerTypeRaw
        ? `${displayTriggerTypeLabel(triggerTypeRaw)}${triggerClassificationRaw ? ` · Mức: ${displayTriggerClassificationLabel(triggerClassificationRaw)}` : ''}`
        : null;
      const triggerReasonText = normalizeQueueReasonText(priorityContext?.primaryTriggerReason || '');
      const aiReasonText = normalizeQueueReasonText(aiReason);
      const dataGapText = Number(priorityContext?.dataGapCount || 0) > 0
        ? `Thiếu dữ liệu: ${Number(priorityContext?.dataGapCount || 0)} điểm cần bổ sung.`
        : null;
      const taskCode = formatOpsTaskCode(
        latestSchedule?.schedule_id,
        latestWorkflow?.action_id,
        pred?.prediction_id,
        item?.equipment_id
      );
      const hasBlockers = blockList.length > 0;
      const hasPendingSchedule = Boolean(latestSchedule);
      const primaryAction = hasPendingSchedule && lifecycleAction
          ? {
        label: lifecycleAction.label,
        onClick: () => handleScheduleLifecycleAction(latestSchedule, lifecycleAction.nextStatus),
            disabled: scheduleActionByEquipment[item.equipment_id] === 'loading',
            secondaryLabel: '+ Tạo lịch bổ sung',
            secondaryAction: () => openScheduleModal('manual', item)
          }
          : !isResolved
            ? {
              label: '+ Tạo lịch bảo dưỡng',
              onClick: () => openScheduleModal('manual', item),
              disabled: false,
              secondaryLabel: null,
              secondaryAction: null
            }
            : {
              label: 'Xem chi tiết',
              onClick: () => openPredictionDetail(pred || null, item),
              disabled: false,
              secondaryLabel: null,
              secondaryAction: null
            };
          const shouldShowConfirmIcon = primaryAction.label.startsWith('Xác nhận bảo dưỡng') || primaryAction.label === 'Hoàn thành bảo dưỡng' || primaryAction.label === 'Bắt đầu bảo dưỡng';

      return (
        <article key={item.equipment_id} className={`mc-exec-card ${compact ? 'mc-exec-card--compact' : 'mc-exec-card--featured'} ${lane === 'immediate' ? 'is-critical' : lane === 'soon' ? 'is-watch' : ''}`}>
          <header className="mc-exec-card__head">
            <div className="mc-exec-card__identity">
              <strong>{item.name}</strong>
              <small>{item.serial_number || item.equipment_id}</small>
            </div>
            <span className="mc-exec-card__state" style={{ color: isResolved ? '#166534' : riskMeta.color }}>
              {aiStateLabel}
            </span>
          </header>

          <div className="mc-exec-card__metrics">
            <span>Sức khỏe <strong style={{ color: getHealthColor(health) }}>{health}%</strong></span>
            <span>Rủi ro <strong>{risk}</strong></span>
            <span>Độ tin cậy <strong>{confidence}%</strong></span>
          </div>

          <div className="mc-exec-card__ops">
            <div className={`mc-exec-card__workflow ${hasBlockers ? 'is-blocked' : 'is-ready'}`}>
              <span>
                <strong>Hiện tại</strong>
                <em>{aiStateLabel}</em>
              </span>
              <span>
                <strong>Tiếp theo</strong>
                <em>{shortNextAction}</em>
              </span>
              <span>
                <strong>Lịch</strong>
                <em>{shortSchedule}</em>
              </span>
              <span>
                <strong>{Icons.checkCircle} Mã tác vụ</strong>
                <em>{taskCode}</em>
              </span>
            </div>
            {hasBlockers && (
              <small className="mc-exec-card__blocked">Điểm nghẽn: {blockList.slice(0, 1).join(' · ')}</small>
            )}
            <details className="mc-exec-card__more">
              <summary>Chi tiết AI dễ hiểu</summary>
              <div className="mc-exec-card__explain">
                <small><strong>Vì sao thiết bị này được cảnh báo:</strong> {aiReasonText || 'AI chưa có diễn giải chi tiết, cần bổ sung dữ liệu để phân tích rõ hơn.'}</small>
                {triggerDetail && <small><strong>Tín hiệu phát hiện:</strong> {triggerDetail}</small>}
                {triggerReasonText && <small><strong>Giải thích tín hiệu:</strong> {triggerReasonText}</small>}
                {dataGapText && <small><strong>Phần dữ liệu còn thiếu:</strong> {dataGapText}</small>}
                <small><strong>Kỹ thuật viên phù hợp:</strong> {priorityContext?.recommendedTechnician || 'Chưa có đề cử'}{priorityContext?.technicianAvailability ? ` · ${priorityContext.technicianAvailability}` : ''}</small>
                {hasBlockers && <small><strong>Điểm nghẽn chi tiết:</strong> {blockList.join(' · ')}</small>}
              </div>
            </details>
          </div>

          <footer className="mc-exec-card__actions">
            <button
              className="aim-btn aim-btn--confirm aim-btn--xs mc-btn-main"
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
            >
              {primaryAction.disabled
                ? 'Đang cập nhật...'
                : shouldShowConfirmIcon
                  ? <>{Icons.checkBadge} {primaryAction.label}</>
                  : primaryAction.label}
            </button>
            {primaryAction.secondaryLabel && primaryAction.secondaryAction && !compact && (
              <button className="aim-btn aim-btn--ghost aim-btn--xs mc-btn-sub" onClick={primaryAction.secondaryAction}>
                {primaryAction.secondaryLabel}
              </button>
            )}
            <button className="aim-btn aim-btn--outline aim-btn--xs mc-btn-link" onClick={() => openPredictionDetail(pred || null, item)}>Chi tiết</button>
          </footer>
        </article>
      );
    };

    return (
      <div className="mc-flow">
        <section className={`mc-hero mc-hero--${missionMood}`}>
          <div className="mc-hero__head">
            <div className="mc-hero__intro">
              <p className="mc-hero__eyebrow">Trung tâm điều phối AI</p>
              <h2>Dự đoán hỏng hóc và điều phối bảo dưỡng</h2>
              <p>Ưu tiên xử lý theo mức khẩn, thực thi tại bàn thao tác và theo dõi kết quả theo dòng thời gian quyết định.</p>
            </div>
            <div className="mc-hero__cta">
              <button className="aim-btn aim-btn--primary aim-btn--sm mc-hero__cta-primary" onClick={handleBatchPredict} disabled={equipment.length === 0 || predicting}>
                {Icons.brain} {predicting ? 'Đang chạy AI...' : 'Chạy AI toàn bộ'}
              </button>
              <button className={`aim-btn aim-btn--outline aim-btn--sm ${showFlowFilters ? 'active' : ''}`} onClick={() => setShowFlowFilters((v) => !v)}>
                {Icons.filter} {showFlowFilters ? 'Ẩn bộ lọc' : 'Bộ lọc'}
              </button>
              <button className={`aim-btn aim-btn--outline aim-btn--sm ${showSourceConfig ? 'active' : ''}`} onClick={() => setShowSourceConfig((v) => !v)}>
                {Icons.cpu} {showSourceConfig ? 'Ẩn nguồn dữ liệu' : 'Nguồn dữ liệu'}
              </button>
              <button className="aim-btn aim-btn--ghost aim-btn--sm" onClick={handleExportMonthlySummary} disabled={monthlySummaryRows.length === 0}>
                {Icons.analytics} Tổng hợp tháng
              </button>
            </div>
          </div>

          <div className="mc-hero__signals">
            <article className="mc-hero__signal is-critical"><small>{Icons.alert} Tín hiệu P1</small><strong>{overdueCount}</strong><span>Cần xử lý ngay</span></article>
            <article className="mc-hero__signal"><small>{Icons.clock} Hàng đợi</small><strong>{unresolvedPredictions.length}</strong><span>Đang chờ thực thi</span></article>
            <article className="mc-hero__signal"><small>{Icons.box} Chặn tồn kho</small><strong>{stockImpactCount}</strong><span>Có thể ảnh hưởng lịch</span></article>
            <article className="mc-hero__signal"><small>{Icons.sparkles} Chốt sửa/thay</small><strong>{replacementFocusRows.length}</strong><span>Cần quyết định</span></article>
          </div>

          <div className="mc-hero__tools">
            <div className="mc-search">
              <span className="mc-search__icon">{Icons.search}</span>
              <input type="text" placeholder={t('Tìm kiếm trang bị...')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="mc-hero__exports">
              <button className="aim-btn aim-btn--ghost aim-btn--sm" onClick={handleExportExcel} disabled={exportRows.length === 0 && exportHistoryRows.length === 0}>{Icons.fileSpreadsheet} Xuất Excel</button>
              <button className="aim-btn aim-btn--ghost aim-btn--sm" onClick={handleExportCsv} disabled={exportRows.length === 0}>{Icons.fileText} Xuất CSV</button>
            </div>
          </div>

          <div className="mc-priority-strip">
            <article>
              <small>{Icons.target} Thiết bị cần tập trung</small>
              <strong>{focusEquipmentCount}</strong>
              <span>Nhóm ưu tiên xử lý</span>
            </article>
            <article>
              <small>{Icons.calendar} Chờ thực thi</small>
              <strong>{recommendedScheduleQueue.length}</strong>
              <span>Đã vào hàng đợi AI</span>
            </article>
            <article>
              <small>{Icons.box} Ảnh hưởng tồn kho</small>
              <strong>{stockImpactCount}</strong>
              <span>Nguy cơ chặn lịch</span>
            </article>
            <article>
              <small>{Icons.sparkles} Quyết định sửa/thay</small>
              <strong>{replacementFocusRows.length}</strong>
              <span>Mục cần chốt chiến lược</span>
            </article>
          </div>

          {actionFeedbacks.length > 0 && (
            <div className="mc-hero__feedbacks" style={{ marginTop: 12, display: 'grid', gap: 8 }}>
              {actionFeedbacks.map((item) => (
                <div key={item.id} className={`mc-feedback mc-feedback--${item.type}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, background: '#fff', border: '1px solid #d1d5db', borderRadius: 10, padding: '8px 10px' }}>
                  <span>{item.message}</span>
                  <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => dismissActionFeedback(item.id)}>Ẩn</button>
                </div>
              ))}
            </div>
          )}
        </section>

        {showSourceConfig && (
          <section className="mc-drawer">
            <h3>{Icons.cpu} Cấu hình nguồn phân tích</h3>
            <div className="mc-drawer__controls">
              <div className="mc-radio-group">
                <label><input type="radio" name="forecastSourceOverview" value="database" checked={forecastSource === 'database'} onChange={(e) => setForecastSource(e.target.value)} /> Dùng dữ liệu trực tiếp từ cơ sở dữ liệu</label>
                <label><input type="radio" name="forecastSourceOverview" value="csv" checked={forecastSource === 'csv'} onChange={(e) => setForecastSource(e.target.value)} /> Dùng dữ liệu từ CSV</label>
              </div>
              {forecastSource === 'csv' && (
                <div className="mc-csv-input">
                  <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} />
                  <textarea rows={5} className="mc-select" placeholder="Dán dữ liệu CSV vào đây" value={csvData} onChange={(e) => setCsvData(e.target.value)} />
                </div>
              )}
            </div>
            <button className="aim-btn aim-btn--primary aim-btn--sm" onClick={handleAnalyzeForecast} disabled={forecastLoading || (forecastSource === 'csv' && !csvData.trim())}>
              {forecastLoading ? 'Đang phân tích...' : 'Phân tích AI cho luồng này'}
            </button>
          </section>
        )}

        {showFlowFilters && (
          <section className="mc-drawer mc-drawer--compact-filters">
            <h3>{Icons.filter} Lọc nhanh điều phối</h3>
            <div className="mc-filter-grid">
              <div className="mc-filter-group">
                <label><span className="mc-filter-label-icon">{Icons.box}</span>{t('Loại')}</label>
                <select className="mc-select mc-select--compact" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                  <option value="">{t('Tất cả loại')}</option>
                  {CATEGORIES.map((cat) => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                </select>
              </div>
              <div className="mc-filter-group">
                <label><span className="mc-filter-label-icon">{Icons.alert}</span>{t('Rủi ro')}</label>
                <select className="mc-select mc-select--compact" value={filterRiskLevel} onChange={(e) => setFilterRiskLevel(e.target.value)}>
                  <option value="">{t('Mọi mức')}</option>
                  <option value="high">{t('Cao')}</option>
                  <option value="medium">{t('Trung bình')}</option>
                  <option value="low">{t('Thấp')}</option>
                </select>
              </div>
              <div className="mc-filter-group mc-filter-group--grow">
                <label><span className="mc-filter-label-icon">{Icons.target}</span>{t('Trang bị mục tiêu')}</label>
                <div className="mc-filter-quick">
                  <select className="mc-select mc-select--compact" value={selectedEquipment?.equipment_id || ''} onChange={(e) => setSelectedEquipment(equipment.find((eq) => eq.equipment_id === e.target.value))}>
                    {equipment.map((item) => <option key={item.equipment_id} value={item.equipment_id}>{item.name} · {item.category}</option>)}
                  </select>
                  <button className="aim-btn aim-btn--primary aim-btn--sm mc-filter-quick__action" onClick={() => handlePredict(selectedEquipment)} disabled={!selectedEquipment || predicting}>
                    {predicting ? 'Đang dự đoán...' : 'Dự đoán & lập lịch'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="mc-workspace">
          <div className="mc-main">
            <section className="mc-panel mc-queue">
              <div className="mc-panel__head">
                <h3>{Icons.calendar} Hàng đợi ưu tiên AI</h3>
                <span>{displayedQueue.length} mục</span>
              </div>
              <p className="mc-section-hint">Bắt đầu tại đây, xử lý theo thứ tự từ trên xuống.</p>
              <div className="mc-queue__checklist" style={{ marginBottom: 8 }}>
                <button type="button" className={`aim-btn aim-btn--xs ${aiQueueView === 'all' ? 'aim-btn--primary' : 'aim-btn--outline'}`} onClick={() => setAiQueueView('all')}>
                  Tất cả gợi ý AI ({recommendedScheduleQueue.length})
                </button>
                <button type="button" className={`aim-btn aim-btn--xs ${aiQueueView === 'unscheduled' ? 'aim-btn--primary' : 'aim-btn--outline'}`} onClick={() => setAiQueueView('unscheduled')}>
                  Đề xuất AI chưa lập lịch ({unscheduledAiSuggestions.length})
                </button>
                {aiQueueView === 'unscheduled' && (
                  <button type="button" className="aim-btn aim-btn--xs aim-btn--ghost" onClick={() => handleCreateUnscheduledAiSchedules(unscheduledAiSuggestions)}>
                    {Icons.plus} Tạo lịch cho tất cả đề xuất chưa lập lịch
                  </button>
                )}
              </div>
              <p className="mc-section-hint" style={{ marginTop: 0 }}>
                Lưu ý: số cảnh báo AI và số lịch bảo dưỡng có thể khác nhau vì cảnh báo AI là tín hiệu rủi ro, còn lịch bảo dưỡng là bản ghi nghiệp vụ đã/đang được lập.
              </p>
              <div className="mc-queue__list">
                {displayedQueue.map((item) => {
                  const queueTone = item.lane === 'immediate' || item.daysUntil < 0 ? 'critical' : item.lane === 'soon' ? 'watch' : 'normal';
                  const nextLifecycleAction = item.latestSchedule ? getNextMaintenanceLifecycleAction(item.latestSchedule.status) : null;
                  const queueMainAction = nextLifecycleAction?.label || 'Tạo lịch bảo dưỡng';
                  const queueBlocked = item.blockedBy || [];
                  const reasonCodes = Array.isArray(item.actionableReasonCodes) ? item.actionableReasonCodes : [];
                  const triggerLabel = displayTriggerTypeLabel(item.primaryTriggerType);
                  const reasonLabel = reasonCodes.length ? reasonCodes.map(displayReasonCode).join(', ') : 'Không rõ';
                  const reasoningText = normalizeQueueReasonText(item.reasoning || item.primaryTriggerReason || item.prediction?.rationale || '');
                  const riskTone = item.riskLabel === 'Cao' ? 'high' : item.riskLabel === 'Trung bình' ? 'medium' : 'low';
                  return (
                    <article key={item.equipment.equipment_id} className={`mc-queue__item is-${queueTone}`}>
                      <div className="mc-queue__meta">
                        <div className="mc-queue__identity">
                          <strong>{item.equipment.name}</strong>
                          <small>{item.equipment.serial_number || item.equipment.equipment_id}</small>
                        </div>
                        <div className="mc-queue__meta-line">
                          <span className={`mc-priority-badge is-${queueTone}`}>{item.priorityLabel}</span>
                          <span className={`mc-chip-risk is-${riskTone}`}>Rủi ro {item.riskLabel}</span>
                          {item.primaryTriggerType && <span className="mc-chip-trigger">Tín hiệu: {triggerLabel}</span>}
                          <span className="mc-chip-confidence">Độ tin cậy {item.confidence}%</span>
                          <span className="mc-chip-date">{item.suggestedDateText}</span>
                          <span className="mc-chip-action">Việc tiếp theo: {queueMainAction}</span>
                        </div>
                        <div className="mc-queue__meta-line">
                          <span className="mc-chip-alert-reason">Lý do cảnh báo: {reasonLabel}</span>
                        </div>
                        <p className="mc-queue__reason">AI giải thích: {reasoningText || 'Chưa có diễn giải đầy đủ từ AI.'}</p>
                        <div className="mc-queue__checklist">
                          <span><strong>Làm trước:</strong> {queueMainAction}</span>
                          <span><strong>Điểm nghẽn:</strong> {queueBlocked.length > 0 ? queueBlocked.slice(0, 1).join(' · ') : 'Không có'}</span>
                        </div>
                      </div>
                      <div className="mc-queue__action">
                        <button
                          className="aim-btn aim-btn--primary aim-btn--xs"
                          onClick={() => {
                            if (item.latestSchedule && nextLifecycleAction) {
                              handleScheduleLifecycleAction(item.latestSchedule, nextLifecycleAction.nextStatus);
                              return;
                            }
                            handleCreateSuggestedSchedule(item);
                          }}
                          disabled={
                            scheduleActionByEquipment[item.equipment.equipment_id] === 'loading'
                            || (Boolean(item.latestSchedule) && !nextLifecycleAction)
                          }
                        >
                          {scheduleActionByEquipment[item.equipment.equipment_id] === 'loading'
                            ? 'Đang xử lý...'
                            : nextLifecycleAction?.label
                              ? <>{Icons.checkBadge} {nextLifecycleAction.label}</>
                              : (scheduleActionByEquipment[item.equipment.equipment_id] === 'done' ? 'Đã tạo lịch' : <>{Icons.plus} Tạo lịch</>)}
                        </button>
                        <button className="aim-btn aim-btn--outline aim-btn--xs" onClick={() => openPredictionDetail(item.prediction || null, item.equipment)}>Xem chuỗi</button>
                        <small>{item.daysUntil === null ? 'Chưa có mốc' : item.daysUntil < 0 ? `Quá hạn ${Math.abs(item.daysUntil)} ngày` : `Còn ${item.daysUntil} ngày`}</small>
                      </div>
                    </article>
                  );
                })}
                {displayedQueue.length === 0 && (
                  <div className="mc-empty">
                    <p><strong>{aiQueueView === 'unscheduled' ? 'Không còn đề xuất AI chưa lập lịch.' : 'Chưa có hàng đợi AI.'}</strong></p>
                    <p>Để AI xếp hàng đợi, cần tối thiểu: dự đoán rủi ro, mốc bảo dưỡng, trạng thái lịch mở và dữ liệu kỹ thuật viên.</p>
                    <p>Đang thiếu: {missingCoverageLabels.length > 0 ? missingCoverageLabels.join(' · ') : 'Chưa đồng bộ dữ liệu dự đoán mới nhất'}.</p>
                    <div className="mc-empty__actions">
                      <button className="aim-btn aim-btn--primary aim-btn--xs" onClick={handleBatchPredict} disabled={equipment.length === 0 || predicting}>Chạy AI toàn bộ</button>
                      <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={fetchData} disabled={loading}>Đồng bộ dữ liệu</button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="mc-panel mc-execution">
              <div className="mc-panel__head">
                <h3>{Icons.target} Điều phối thực thi</h3>
                <span>{visibleEquipmentCount} thiết bị</span>
              </div>
              <p className="mc-section-hint">Khu thao tác chính: bấm CTA lớn trên card để thực thi.</p>
              {visibleEquipmentCount === 0 && <div className="mc-empty"><p>Không có trang bị cần điều phối theo ngưỡng hiện tại.</p></div>}
              {executionRows.length > 0 && <div className="mc-execution__featured mc-execution__featured--full">{executionRows.map((item) => renderExecutionCard(item.equipment))}</div>}
            </section>

          </div>

          <aside className="mc-side">
            <section className="mc-panel mc-rail">
              <div className="mc-panel__head">
                <h3>{Icons.sparkles} Đề xuất hành động AI</h3>
              </div>
              <p className="mc-section-hint">Danh sách việc có thể thực thi ngay theo từng nhóm hành động.</p>
              <div className="mc-rail__quick">
                <article><small>Rủi ro cao</small><strong>{aiActionHighRiskCount}</strong></article>
                <article><small>Cảnh báo sức khỏe</small><strong>{aiHealthWarningCount}</strong></article>
                <article><small>Tự động phân tích</small><strong>{autoAnalysisEnabled ? 'Bật' : 'Tắt'}</strong></article>
                <article><small>Nguồn thiếu</small><strong>{aiMissingSourceCount}</strong></article>
              </div>
              {Object.entries(groupedActionRecommendations).filter(([, group]) => Array.isArray(group.items) && group.items.length > 0).map(([groupKey, group]) => (
                <div key={group.title} className={`mc-rail__group mc-rail__group--${groupKey}`}>
                  <p>{group.title}</p>
                  {group.items.slice(0, 2).map((action) => {
                    const conditionText = ((Array.isArray(action.blockedBy) && action.blockedBy.length > 0)
                      ? action.blockedBy
                      : (Array.isArray(action.dependencies) && action.dependencies.length > 0)
                        ? action.dependencies
                        : []).slice(0, 1).join(' · ');
                    const rawReason = String(getBusinessReasonText(action.reason, 'Theo dõi thêm dữ liệu AI') || '').trim();
                    const normalizedReason = normalizeQueueReasonText(rawReason);
                    const compactReason = normalizedReason.length > 96 ? `${normalizedReason.slice(0, 96)}...` : normalizedReason;
                    const displayEquipmentRef = formatReadableCode('TB', action.equipmentRef, '--');
                    return (
                    <article key={action.id} className="mc-rail__tile">
                      <div><strong>{action.actionType}</strong><span>{action.confidence}%</span></div>
                      <small className="mc-rail__line mc-rail__line--target">Đối tượng: {action.equipmentName} ({displayEquipmentRef})</small>
                      <small className={`mc-rail__line mc-rail__line--priority mc-rail__priority is-${String(action.priority || '').toLowerCase()}`}>Mức ưu tiên: {action.priority}</small>
                      <small className="mc-rail__line mc-rail__line--exec">Thực thi: {action.executionStatus}</small>
                      {conditionText
                        ? <small className="mc-rail__line mc-rail__line--condition mc-rail__deps">Điều kiện: {conditionText}</small>
                        : <small className="mc-rail__line mc-rail__line--source">Nguồn: {action.dataSource || 'Dữ liệu AI hiện có'}</small>}
                      {compactReason && compactReason.toLowerCase() !== String(action.actionType || '').trim().toLowerCase()
                        ? <small className="mc-rail__hint">{compactReason}</small>
                        : null}
                      <button
                        className="aim-btn aim-btn--light aim-btn--xs"
                        onClick={action.onAction}
                        disabled={action.disabled}
                        title={isNavigationOnlyCtaLabel(action.ctaLabel) ? 'Nút này chỉ mở màn hình thao tác, không thực thi trực tiếp.' : 'Nút này thực thi nghiệp vụ ngay.'}
                      >
                        {action.ctaLabel}
                      </button>
                    </article>
                  );})}
                </div>
              ))}
              {actionRecommendations.length === 0 && <p className="mc-empty-inline">Chưa có đề xuất hành động mới.</p>}
            </section>
          </aside>
        </section>

        <section className="mc-panel mc-decision mc-decision--fullwidth">
          <div className="mc-panel__head">
            <h3>{Icons.sparkles} Quyết định sửa hay thay</h3>
            <span>{replacementFocusRows.length} đề xuất</span>
          </div>
          <p className="mc-section-hint">Chốt chiến lược theo độ tin cậy, nguồn chi phí và bước hành động kế tiếp.</p>
          {replacementFocusRows.length > 0 ? (
            <div className="mc-decision__grid">
              {replacementFocusRows.map((item) => {
                const recommendationLabel = item.tone === 'danger' ? 'Thay mới' : item.tone === 'warning' ? 'Cân nhắc' : 'Sửa tiếp';
                const nextStep = item.tone === 'danger'
                  ? 'Mở thẩm định thay mới ngay trong luồng Tồn kho & Thay thế.'
                  : item.tone === 'warning'
                    ? 'Mở phiên thẩm định sửa/thay trước khi chốt lịch kỳ này.'
                    : 'Giữ lịch bảo dưỡng hiện tại và tiếp tục theo dõi dữ liệu.';
                return (
                  <article key={item.equipment.equipment_id} className={`mc-decision__card is-${item.tone}`}>
                    <div className="mc-decision__title">
                      <div>
                        <strong>{item.equipment.name}</strong>
                        <small>{item.equipment.serial_number || item.equipment.equipment_id}</small>
                      </div>
                      <div className="mc-decision__signal">
                        <span className={`mc-decision__badge is-${item.tone}`}>{recommendationLabel}</span>
                        <span className="mc-decision__confidence">{Icons.shield}<span>Độ tin cậy {item.confidence}%</span></span>
                      </div>
                    </div>
                    <div className="mc-decision__metrics">
                      <span className="mc-decision__metric mc-decision__metric--repair">Sửa: {formatCurrencyVn(item.row.repair_cost)}</span>
                      <span className="mc-decision__metric mc-decision__metric--replace">Thay: {formatCurrencyVn(item.row.replacement_cost)}</span>
                      <span className="mc-decision__metric mc-decision__metric--source">Nguồn chi phí: {item.costSource}</span>
                    </div>
                    <p className="mc-decision__why">{(() => {
                      const businessReason = String(getBusinessReasonText(item.reason, item.row?.note || '') || '');
                      return businessReason || 'Chưa có lý do chi tiết.';
                    })()}</p>
                    <p className="mc-decision__next">Việc tiếp theo: {nextStep}</p>
                    <div className="mc-decision__footer">
                      <small className="mc-decision__current">Chốt hiện tại: {recommendationLabel}</small>
                      <div className="mc-decision__actions">
                        <button className="aim-btn aim-btn--light aim-btn--xs mc-decision__btn mc-decision__btn--finalize" onClick={() => handleFinalizeReplacementDecision(item)}>
                          {Icons.check} Chốt quyết định
                        </button>
                        <button className="aim-btn aim-btn--ghost aim-btn--xs mc-decision__btn mc-decision__btn--stock" onClick={() => setPredictFlow('stock')}>
                          {Icons.box} {item.tone === 'danger' ? 'Mở màn hình thẩm định thay mới' : 'Mở màn hình tồn kho & thay thế'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mc-decision__empty">
              <div>{Icons.sparkles}</div>
              <p><strong>Chưa đủ dữ liệu để chốt sửa hay thay mới.</strong></p>
              <p>Đang thiếu: chi phí sửa, chi phí thay, nguồn chi phí thực tế hoặc lịch sử hao mòn theo kỳ.</p>
              <p>Bạn chưa thể chốt sửa/thay cho đến khi bổ sung các điểm trên.</p>
              <p>Hành động ngay: sang luồng Tồn kho & Thay thế để nhập chi phí và mở thẩm định.</p>
              <div className="mc-decision__empty-actions">
                <button className="aim-btn aim-btn--primary aim-btn--sm" onClick={() => setPredictFlow('stock')}>Bổ sung dữ liệu & mở thẩm định</button>
              </div>
            </div>
          )}
        </section>

        <section className="mc-history">
          <div className="mc-history__head">
            <h3>Dòng thời gian quyết định AI (dễ hiểu)</h3>
            <span>{historyRows.length} bản ghi</span>
          </div>
          <p className="mc-section-hint">Theo dõi rõ: AI nhận định gì, đơn vị đã xử lý ra sao và kết quả hiện tại.</p>
          <div className="mc-history__list">
            {historyRows.slice(0, 18).map((pred) => {
              const eq = equipment.find((e) => e.equipment_id === pred.equipment_id);
              const prediction = predictedByEquipment.get(pred.equipment_id);
              const replacementDecision = replacementByEquipment.get(pred.equipment_id);
              const riskText = prediction?.risk_level || displayRiskLabel(prediction?.risk_level) || 'Chưa có đánh giá';
              const predictedDateText = pred.predicted_date ? formatDate(pred.predicted_date) : '--';
              const recommendation = replacementDecision
                ? (replacementDecision.decision === 'replace' || replacementDecision.recommendation === 'REPLACE' ? 'Ưu tiên thay mới' : replacementDecision.decision === 'review' ? 'Thẩm định sửa/thay' : 'Tiếp tục bảo dưỡng')
                : (pred.status === 'closed' ? 'Theo dõi sau bảo dưỡng' : 'Điều phối bảo dưỡng');
              const executionStatus = pred.status_label || getWorkflowStatusLabel(pred.status);
              const tone = pred.status === 'closed' ? 'done' : (pred.status === 'applied' || pred.status === 'reviewing' || pred.status === 'new') ? 'pending' : 'dismissed';
              const sourceLabel = pred.history_type === 'prediction_run'
                ? 'Lần chạy AI'
                : pred.history_type === 'workflow_action'
                  ? 'Điều phối xử lý'
                  : pred.history_type === 'maintenance_schedule'
                    ? 'Lịch bảo dưỡng'
                    : pred.history_type === 'decision_event'
                      ? 'Chốt quyết định'
                      : 'Nhật ký khác';
              const executionState = pred.history_type === 'prediction_run'
                ? 'AI cập nhật nhận định'
                : pred.history_type === 'workflow_action'
                  ? 'Đơn vị cập nhật xử lý'
                  : pred.history_type === 'maintenance_schedule'
                    ? 'Điều chỉnh lịch bảo dưỡng'
                    : 'Ra quyết định cuối';
              const finalOutcome = (() => {
                const normalized = String(executionStatus || '').toLowerCase();
                if (normalized.includes('closed') || normalized.includes('đã đóng')) return 'Đã chốt và đóng vòng';
                if (normalized.includes('applied') || normalized.includes('đã áp dụng')) return 'Đã áp dụng vào thực tế';
                if (normalized.includes('review') || normalized.includes('thẩm định')) return 'Đang thẩm định';
                if (normalized.includes('new') || normalized.includes('mới')) return 'Mới tạo, chờ xử lý';
                if (normalized.includes('dismiss') || normalized.includes('hủy')) return 'Đã hủy/không áp dụng';
                return executionStatus || 'Đang cập nhật';
              })();
              const rationaleText = (() => {
                const raw = String(pred.rationale || '').trim();
                if (!raw) return 'Chưa có diễn giải chi tiết từ AI.';
                return raw
                  .replace(/workflow/gi, 'quy trình xử lý')
                  .replace(/pending/gi, 'chờ xử lý')
                  .replace(/reviewing/gi, 'đang thẩm định')
                  .replace(/applied/gi, 'đã áp dụng')
                  .replace(/closed/gi, 'đã đóng');
              })();
              return (
                <article key={pred.prediction_id || pred.equipment_id} className={`mc-history__item is-${tone}`}>
                  <div className="mc-history__dot" />
                  <div className="mc-history__identity">
                    <strong>{eq?.name || pred.equipment_name || 'Chưa rõ'}</strong>
                    <small>{eq?.serial_number || pred.equipment_id}</small>
                  </div>
                  <div className="mc-history__chain">
                    <div className="mc-history__meta">
                      <span className="mc-history-chip mc-history-chip--source">Nguồn: {sourceLabel}</span>
                      <span className="mc-history-chip mc-history-chip--risk">Rủi ro: {riskText}</span>
                      <span className="mc-history-chip mc-history-chip--reco">Khuyến nghị: {recommendation}</span>
                      <span className="mc-history-chip mc-history-chip--result">Kết quả: {finalOutcome}</span>
                    </div>
                    <p className="mc-history__timeline-line">Mốc theo dõi: {predictedDateText} | Bước thực thi: {executionState}</p>
                    <p className="mc-history__summary">{rationaleText}</p>
                  </div>
                  <div className="mc-history__actions">
                    <span className={`mc-history__status is-${tone}`}>{finalOutcome}</span>
                    <div className="mc-history__btn-row">
                      <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => openPredictionDetail(pred, eq)}>{Icons.search} Chi tiết</button>
                      <button className="aim-btn aim-btn--danger-outline aim-btn--xs" onClick={() => handleDeleteTimelineItem(pred.prediction_id)}>{Icons.x} Xóa</button>
                    </div>
                  </div>
                </article>
              );
            })}
            {historyRows.length === 0 && <div className="mc-empty"><p>Chưa có dữ liệu lịch sử quyết định AI.</p></div>}
          </div>
        </section>
      </div>
    );
  };

  // ==========================================
  // RENDER DASHBOARD
  // ==========================================
  void renderDashboardLegacyBlock;
  const renderDashboard = () => {
    const data = intelligenceData || {};
    const maintenance = data.maintenance_intelligence || {};
    const stock = data.stock_forecast || {};
    const replacement = data.replacement_recommendation || {};
    const atRiskRows = toArray(maintenance.at_risk_list);
    const atRiskMap = new Map(atRiskRows.map((row) => [row.equipment_id, row]));
    const riskByUnit = toArray(maintenance.risk_summary?.by_unit);
    const focusedUnit = maintenance.risk_summary?.focused_unit || riskByUnit[0] || null;

    const unresolvedPredictions = predictions.filter((pred) => pred.status !== 'resolved' && pred.status !== 'dismissed');
    const urgentMaintenanceRows = unresolvedPredictions
      .map((pred) => {
        const equipmentItem = equipment.find((item) => item.equipment_id === pred.equipment_id);
        const intel = atRiskMap.get(pred.equipment_id) || null;
        const daysUntil = getDaysUntil(pred.predicted_date);
        const riskLabel = displayRiskLabel(pred.risk_level);
        const priorityScore = (riskLabel === 'Cao' ? 200 : riskLabel === 'Trung bình' ? 120 : 60) + (daysUntil == null ? 0 : Math.max(0, 40 - daysUntil));

        return {
          prediction: pred,
          equipment: equipmentItem,
          intel,
          daysUntil,
          riskLabel,
          priorityScore,
          priorityLabel: riskLabel === 'Cao' || (daysUntil != null && daysUntil <= 3)
            ? 'Khẩn cấp'
            : daysUntil != null && daysUntil <= 7
              ? 'Ưu tiên cao'
              : 'Theo dõi sát'
        };
      })
      .filter((row) => row.equipment)
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 6);

    const replacementRows = toArray(replacement.repair_vs_replace)
      .map((row) => ({
        ...row,
        equipment: equipment.find((item) => item.equipment_id === row.equipment_id) || null
      }))
      .filter((row) => row.equipment);
    const replacementUrgentRows = replacementRows.filter((row) => row.decision === 'replace').slice(0, 5);
    const replacementWatchRows = replacementRows.filter((row) => row.decision === 'review').slice(0, 5);

    const stockAlerts = toArray(stock.low_stock_alerts).slice(0, 5);
    const stockCriticalCount = toArray(stock.depletion_risks).filter((row) => String(row.risk_level || '').toLowerCase() === 'high').length;

    const autoScheduleStatus = data.auto_maintenance_schedule || {};
    const autoCreatedRows = toArray(autoScheduleStatus.created_items).slice(0, 5);
    const autoSkippedRows = toArray(autoScheduleStatus.skipped_items).slice(0, 5);
    const autoPendingRows = maintenanceSchedules
      .filter((row) => ['ai', 'ai-auto'].includes(String(row.source || '').toLowerCase()) && ['pending', 'due', 'confirmed', 'overdue'].includes(String(row.status || '').toLowerCase()))
      .slice(0, 5);

    const needWatchRows = atRiskRows
      .filter((row) => row.risk_level_normalized !== 'High')
      .slice(0, 5);

    const urgentActionTotal = urgentMaintenanceRows.length + replacementUrgentRows.length + stockCriticalCount;
    const dueSoonCount = unresolvedPredictions.filter((pred) => {
      const days = getDaysUntil(pred.predicted_date);
      return days !== null && days <= 7;
    }).length;
    const followupCount = needWatchRows.length + replacementWatchRows.length;

    const statusMetaMap = {
      pending: { label: 'Chờ', className: 'pending' },
      due: { label: 'Đến hạn', className: 'due' },
      overdue: { label: 'Quá hạn', className: 'overdue' },
      confirmed: { label: 'Đã tiếp nhận', className: 'confirmed' },
      in_progress: { label: 'Đang bảo dưỡng', className: 'in_progress' },
      completed: { label: 'Hoàn tất', className: 'completed' }
    };

    const normalizedScheduleRows = maintenanceSchedules.map((row) => {
      const normalizedStatus = String(row.status || '').toLowerCase();
      return {
        ...row,
        normalizedStatus,
        equipmentName: row.equipment?.name || equipmentById.get(row.equipment_id)?.name || row.equipment_name || 'Trang bị',
        technicianName: row.technician || row.assigned_to || 'Chưa phân công',
        statusMeta: statusMetaMap[normalizedStatus] || { label: row.status_label || row.status || 'Khác', className: 'pending' }
      };
    });

    const queueRows = normalizedScheduleRows.filter((row) => ['pending', 'due', 'overdue'].includes(row.normalizedStatus));
    const inProgressRows = normalizedScheduleRows.filter((row) => ['confirmed', 'in_progress'].includes(row.normalizedStatus));

    const monthStart = new Date(maintenanceCalendarMonth.getFullYear(), maintenanceCalendarMonth.getMonth(), 1);
    const gridStart = new Date(monthStart);
    gridStart.setDate(monthStart.getDate() - monthStart.getDay());

    const calendarRows = normalizedScheduleRows.filter((row) => {
      if (maintenanceCalendarStatusFilter === 'all') return true;
      return row.normalizedStatus === maintenanceCalendarStatusFilter;
    });

    const schedulesByDate = calendarRows.reduce((acc, row) => {
      const key = row.scheduled_date || '';
      if (!key) return acc;
      if (!acc[key]) acc[key] = [];
      acc[key].push(row);
      return acc;
    }, {});

    const calendarCells = Array.from({ length: 42 }, (_, index) => {
      const cellDate = new Date(gridStart);
      cellDate.setDate(gridStart.getDate() + index);
      const dateKey = cellDate.toISOString().slice(0, 10);
      const rows = schedulesByDate[dateKey] || [];
      return {
        dateKey,
        day: cellDate.getDate(),
        inMonth: cellDate.getMonth() === monthStart.getMonth(),
        isToday: dateKey === new Date().toISOString().slice(0, 10),
        rows
      };
    });

    const selectedDateRows = (schedulesByDate[maintenanceCalendarSelectedDate] || [])
      .slice()
      .sort((a, b) => new Date(a.scheduled_date || 0) - new Date(b.scheduled_date || 0));

    const getCalendarTone = (row) => {
      if (row.normalizedStatus === 'overdue') return { key: 'overdue', label: 'Trễ hạn' };
      const type = String(row.maintenance_type || '').toLowerCase();
      if (type.includes('định kỳ') || type.includes('dinh ky') || type.includes('periodic')) {
        return { key: 'periodic', label: 'Định kỳ' };
      }
      return { key: 'emergency', label: 'Đột xuất' };
    };

    const getDaysLeft = (date) => getDaysUntil(date);
    const calMon = monthStart.getMonth();
    const calYear = monthStart.getFullYear();
    const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

    const filteredScheduledItems = calendarRows
      .filter((row) => {
        const d = new Date(row.scheduled_date || '');
        if (Number.isNaN(d.getTime())) return false;
        if (d.getMonth() !== calMon || d.getFullYear() !== calYear) return false;
        if (!maintFilterType) return true;
        const tone = getCalendarTone(row);
        return maintFilterType === 'periodic' ? tone.key === 'periodic' : tone.key === 'emergency';
      })
      .map((row) => {
        const eq = row.equipment || equipmentById.get(row.equipment_id) || {};
        const daysLeft = getDaysLeft(row.scheduled_date);
        const tone = getCalendarTone(row);
        return {
          ...row,
          name: row.equipmentName,
          serial_number: eq.serial_number || row.equipment_id,
          next_maintenance_due: row.scheduled_date,
          isPeriodic: tone.key === 'periodic',
          daysLeft,
          category: eq.category || row.category || ''
        };
      })
      .sort((a, b) => new Date(a.next_maintenance_due || 0) - new Date(b.next_maintenance_due || 0));

    const reminderItems = filteredScheduledItems
      .filter((item) => item.daysLeft != null && item.daysLeft <= 7)
      .slice()
      .sort((a, b) => Number(a.daysLeft || 0) - Number(b.daysLeft || 0));

    const firstDay = new Date(calYear, calMon, 1);
    const dayOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(calYear, calMon + 1, 0).getDate();
    const calendarDays = Array.from({ length: 42 }, (_, idx) => {
      const dayNum = idx - dayOffset + 1;
      return dayNum >= 1 && dayNum <= daysInMonth ? dayNum : null;
    });

    const calEvents = filteredScheduledItems.reduce((acc, item) => {
      const d = new Date(item.next_maintenance_due || '');
      const day = d.getDate();
      if (!day || Number.isNaN(day)) return acc;
      if (!acc[day]) acc[day] = [];
      acc[day].push(item);
      return acc;
    }, {});

    const today = new Date();
    const todayDate = today.getDate();
    const isCurrentMonth = today.getMonth() === calMon && today.getFullYear() === calYear;

    const exportMaintenanceRows = (rows, filename, asExcel = false) => {
      const headers = ['Ngay', 'Trang bi', 'Ma', 'Trang thai', 'Loai bao duong', 'Nguoi phu trach', 'Uu tien'];
      const lines = rows.map((row) => [
        row.next_maintenance_due || row.scheduled_date || '',
        row.name || row.equipmentName || '',
        row.serial_number || row.equipment_id || '',
        row.statusMeta?.label || row.status || '',
        row.maintenance_type || 'Định kỳ',
        row.technicianName || row.technician || 'Chưa phân công',
        row.priority || 'Trung bình'
      ]);

      if (!asExcel) {
        const csv = [headers, ...lines].map((row) => row.map(csvCell).join(',')).join('\n');
        downloadBlobFile(csv, 'text/csv;charset=utf-8;', `${filename}.csv`);
        return;
      }

      const body = lines.map((row) => `
        <tr>
          <td>${htmlEscape(row[0])}</td>
          <td>${htmlEscape(row[1])}</td>
          <td>${htmlEscape(row[2])}</td>
          <td>${htmlEscape(row[3])}</td>
          <td>${htmlEscape(row[4])}</td>
          <td>${htmlEscape(row[5])}</td>
          <td>${htmlEscape(row[6])}</td>
        </tr>
      `).join('');

      const html = `<html><head><meta charset="utf-8" /></head><body><table border="1" cellspacing="0" cellpadding="6"><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></body></html>`;
      downloadBlobFile(`\uFEFF${html}`, 'application/vnd.ms-excel;charset=utf-8;', `${filename}.xls`);
    };

    const openAddMaintenance = (item) => {
      const targetEquipment = item?.equipment || equipmentById.get(item?.equipment_id) || null;
      if (targetEquipment) {
        openScheduleModal('manual', targetEquipment);
      } else {
        openScheduleModal('manual');
      }
    };

    const prevMonth = () => setMaintenanceCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    const nextMonth = () => setMaintenanceCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    const goToday = () => {
      const now = new Date();
      setMaintenanceCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
      setMaintenanceCalendarSelectedDate(now.toISOString().slice(0, 10));
    };

    const todayKey = new Date().toISOString().slice(0, 10);
    const openStockWorkflowCount = stockWorkflows.filter((row) => {
      const status = String(row?.status || '').toLowerCase();
      return !['completed', 'closed', 'cancelled', 'rejected'].includes(status);
    }).length;
    const dueTodayCount = normalizedScheduleRows.filter((row) => {
      const status = String(row.normalizedStatus || '').toLowerCase();
      return row.scheduled_date === todayKey && ['pending', 'due', 'overdue', 'confirmed', 'in_progress'].includes(status);
    }).length;
    const overdueActionsCount = queueRows.filter((row) => row.normalizedStatus === 'overdue').length;

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const closedRowsLast7d = normalizedScheduleRows.filter((row) => {
      const status = String(row.normalizedStatus || '').toLowerCase();
      const dateValue = row.completed_date || row.updated_at || row.scheduled_date;
      const date = dateValue ? new Date(dateValue) : null;
      if (!date || Number.isNaN(date.getTime())) return false;
      return ['completed', 'closed', 'cancelled'].includes(status) && date >= sevenDaysAgo;
    });
    const completedRowsLast7d = closedRowsLast7d.filter((row) => String(row.normalizedStatus || '').toLowerCase() === 'completed');
    const closureRate7d = closedRowsLast7d.length > 0 ? Math.round((completedRowsLast7d.length / closedRowsLast7d.length) * 100) : 0;

    const queuePriorityRank = {
      overdue: 0,
      due: 1,
      pending: 2
    };
    const queueTopByEquipment = Array.from(
      queueRows.reduce((acc, row) => {
        const key = row.equipment_id || row.schedule_id;
        if (!key) return acc;
        const currentRank = queuePriorityRank[row.normalizedStatus] ?? 99;
        const currentDateValue = row.scheduled_date ? new Date(row.scheduled_date).getTime() : Number.MAX_SAFE_INTEGER;
        const existing = acc.get(key);
        if (!existing) {
          acc.set(key, row);
          return acc;
        }
        const existingRank = queuePriorityRank[existing.normalizedStatus] ?? 99;
        const existingDateValue = existing.scheduled_date ? new Date(existing.scheduled_date).getTime() : Number.MAX_SAFE_INTEGER;
        if (currentRank < existingRank || (currentRank === existingRank && currentDateValue < existingDateValue)) {
          acc.set(key, row);
        }
        return acc;
      }, new Map()).values()
    )
      .sort((a, b) => {
        const rankDiff = (queuePriorityRank[a.normalizedStatus] ?? 99) - (queuePriorityRank[b.normalizedStatus] ?? 99);
        if (rankDiff !== 0) return rankDiff;
        return new Date(a.scheduled_date || 0) - new Date(b.scheduled_date || 0);
      })
      .slice(0, 10);

    const todayScheduleRows = normalizedScheduleRows
      .filter((row) => row.scheduled_date === todayKey && ['pending', 'due', 'overdue', 'confirmed', 'in_progress'].includes(String(row.normalizedStatus || '').toLowerCase()))
      .sort((a, b) => {
        const rankDiff = (queuePriorityRank[a.normalizedStatus] ?? 3) - (queuePriorityRank[b.normalizedStatus] ?? 3);
        if (rankDiff !== 0) return rankDiff;
        return String(a.equipmentName || '').localeCompare(String(b.equipmentName || ''), 'vi');
      });

    const stockRiskRows = toArray(stock.depletion_risks).slice(0, 8);
    const replacementCriticalRows = replacementUrgentRows.slice(0, 8);

    const temporaryAssessmentCount = replacementRows.filter((row) => row?.temporary_assessment || row?.is_temporary_assessment).length;
    const missingTechnicianCount = normalizedScheduleRows.filter((row) => {
      const tech = String(row.technician || row.assigned_to || '').trim();
      return !tech;
    }).length;
    const missingActualCostCount = normalizedScheduleRows.filter((row) => {
      const status = String(row.normalizedStatus || '').toLowerCase();
      if (status !== 'completed') return false;
      return row.actual_cost == null || Number(row.actual_cost) <= 0;
    }).length;

    if (maintenanceOpsView === 'overview') {
      const scrollToAnchor = (selector) => {
        if (typeof document === 'undefined') return;
        const target = document.querySelector(selector);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };

      const qualitySignals = [
        {
          id: 'temp-assessment',
          icon: Icons.alert,
          value: temporaryAssessmentCount,
          label: 'Đánh giá tạm vì thiếu chi phí',
          hint: 'Cần bổ sung giá sửa/thay để AI kết luận chính xác',
          tone: 'warn'
        },
        {
          id: 'missing-tech',
          icon: Icons.users,
          value: missingTechnicianCount,
          label: 'Lịch chưa gán kỹ thuật viên',
          hint: 'Dễ trễ hạn do thiếu người chịu trách nhiệm',
          tone: 'muted'
        },
        {
          id: 'missing-cost',
          icon: Icons.fileText,
          value: missingActualCostCount,
          label: 'Phiếu hoàn tất chưa có chi phí thực tế',
          hint: 'Làm sai lệch mô hình AI sửa vs thay',
          tone: 'danger'
        }
      ];

      const overdueQueueRows = queueRows.filter((row) => row.normalizedStatus === 'overdue').slice(0, 5);
      const dueQueueRows = queueRows.filter((row) => ['due', 'pending'].includes(row.normalizedStatus)).slice(0, 6);
      const activeOpsRows = inProgressRows.slice(0, 6);
      const aiUrgentRows = urgentMaintenanceRows.slice(0, 5);
      const urgentReplacementTop = replacementCriticalRows.slice(0, 5);
      const operationalPool = queueRows.length + inProgressRows.length;
      const inProgressRate = operationalPool > 0 ? Math.round((inProgressRows.length / operationalPool) * 100) : 0;
      const overdueRate = queueRows.length > 0 ? Math.round((overdueActionsCount / queueRows.length) * 100) : 0;

      const renderLaneItemActions = (item) => (
        <div className="aim-maint-overview__lane-item-actions">
          {['pending', 'due', 'overdue'].includes(item.normalizedStatus) && (
            <button
              className="aim-btn aim-btn--confirm aim-btn--xs"
              onClick={() => handleScheduleLifecycleAction(item, 'confirmed')}
              disabled={scheduleStatusUpdating[item.schedule_id]}
            >
              {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Xác nhận'}
            </button>
          )}
          {item.normalizedStatus === 'confirmed' && (
            <button
              className="aim-btn aim-btn--confirm aim-btn--xs"
              onClick={() => handleScheduleLifecycleAction(item, 'in_progress')}
              disabled={scheduleStatusUpdating[item.schedule_id]}
            >
              {Icons.play} Bắt đầu
            </button>
          )}
          {item.normalizedStatus === 'in_progress' && (
            <button
              className="aim-btn aim-btn--success aim-btn--xs"
              onClick={() => handleScheduleLifecycleAction(item, 'completed')}
              disabled={scheduleStatusUpdating[item.schedule_id]}
            >
              {Icons.checkCircle} Hoàn tất
            </button>
          )}
          <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => openAddMaintenance(item)}>
            {Icons.calendar} Tạo lịch
          </button>
        </div>
      );

      return (
        <div className="aim-dashboard aim-overview-v2 aim-maint-overview">
          <section className="aim-maint-overview__hero">
            <div className="aim-maint-overview__hero-main">
              <p className="aim-maint-overview__eyebrow">Bảng điều hành bảo trì</p>
              <h2>{Icons.dashboard} Tổng quan điều hành bảo trì theo ca</h2>
              <p>
                Theo dõi luồng công việc từ quá hạn → đến hạn → đang xử lý, đồng thời liên kết quyết định AI
                về bảo dưỡng, tồn kho và thay thế trên cùng một bảng điều phối.
              </p>
              <div className="aim-maint-overview__hero-chips">
                <span>{Icons.clock} Quỹ việc vận hành: <strong>{operationalPool}</strong></span>
                <span>{Icons.activity} Đang xử lý: <strong>{inProgressRate}%</strong></span>
                <span>{Icons.alertTriangle} Tỷ lệ quá hạn: <strong>{overdueRate}%</strong></span>
                <span>{Icons.checkCircle} Tỷ lệ đóng 7 ngày: <strong>{closureRate7d}%</strong></span>
              </div>
            </div>
            <div className="aim-maint-overview__hero-actions">
              <button className="aim-btn aim-btn--primary" onClick={() => openScheduleModal('manual')}>
                {Icons.plus} Tạo lịch bảo dưỡng
              </button>
              <button className="aim-btn aim-btn--ghost" onClick={() => scrollToAnchor('.aim-maint-overview__status-grid')}>
                {Icons.list} Điều phối hàng đợi
              </button>
              <button className="aim-btn aim-btn--ghost" onClick={() => {
                setActiveSection('predict');
                setPredictFlow('overview');
              }}>
                {Icons.brain} Mở AI Dự đoán
              </button>
              <button className="aim-btn aim-btn--ghost" onClick={() => fetchData()}>
                {Icons.refresh} Đồng bộ dữ liệu
              </button>
            </div>
          </section>

          <section className="aim-maint-overview__kpis">
            <article className="aim-maint-overview__kpi is-warning">
              <span className="aim-maint-overview__kpi-icon">{Icons.calendar}</span>
              <div>
                <strong>{dueTodayCount}</strong>
                <p>Đến hạn trong ngày</p>
                <small>Cần xác nhận hoặc chuyển sang đang bảo dưỡng</small>
              </div>
            </article>
            <article className="aim-maint-overview__kpi is-danger">
              <span className="aim-maint-overview__kpi-icon">{Icons.alertTriangle}</span>
              <div>
                <strong>{overdueActionsCount}</strong>
                <p>Quá hạn xử lý</p>
                <small>Chỉ số ảnh hưởng trực tiếp SLA bảo trì</small>
              </div>
            </article>
            <article className="aim-maint-overview__kpi is-info">
              <span className="aim-maint-overview__kpi-icon">{Icons.box}</span>
              <div>
                <strong>{openStockWorkflowCount}</strong>
                <p>Qui trình tồn kho mở</p>
                <small>Đợi duyệt cấp phát/nhập hoặc thay mới</small>
              </div>
            </article>
            <article className="aim-maint-overview__kpi is-safe">
              <span className="aim-maint-overview__kpi-icon">{Icons.checkCircle}</span>
              <div>
                <strong>{completedRowsLast7d.length}</strong>
                <p>Phiếu hoàn tất 7 ngày</p>
                <small>Hiệu suất đóng việc thực tế theo tuần</small>
              </div>
            </article>
            <article className="aim-maint-overview__kpi">
              <span className="aim-maint-overview__kpi-icon">{Icons.list}</span>
              <div>
                <strong>{queueRows.length}</strong>
                <p>Chờ xác nhận</p>
                <small>Cần phân công kỹ thuật viên và ưu tiên</small>
              </div>
            </article>
            <article className="aim-maint-overview__kpi">
              <span className="aim-maint-overview__kpi-icon">{Icons.maintenance}</span>
              <div>
                <strong>{inProgressRows.length}</strong>
                <p>Đang bảo dưỡng</p>
                <small>Theo dõi tiến độ và chốt chi phí kết thúc</small>
              </div>
            </article>
          </section>

          <section className="aim-maint-overview__status-grid">
            <div className="aim-panel aim-maint-overview__lane is-danger">
              <div className="aim-panel__header aim-maint-overview__lane-head">
                <h3>{Icons.alertTriangle} Luồng quá hạn</h3>
                <span>{overdueQueueRows.length} việc</span>
              </div>
              <div className="aim-panel__body aim-maint-overview__lane-list">
                {overdueQueueRows.map((item) => (
                  <article key={item.schedule_id} className="aim-maint-overview__lane-item">
                    <div className="aim-maint-overview__lane-item-main">
                      <strong>{item.equipmentName}</strong>
                      <p>{formatDate(item.scheduled_date)} • {item.maintenance_type || 'Bảo dưỡng'} • {item.technicianName}</p>
                    </div>
                    <span className="aim-maint-overview__lane-tag is-danger">Quá hạn</span>
                    {renderLaneItemActions(item)}
                  </article>
                ))}
                {overdueQueueRows.length === 0 && <p>Không có việc quá hạn.</p>}
              </div>
            </div>

            <div className="aim-panel aim-maint-overview__lane is-warning">
              <div className="aim-panel__header aim-maint-overview__lane-head">
                <h3>{Icons.clock} Luồng đến hạn</h3>
                <span>{dueQueueRows.length} việc</span>
              </div>
              <div className="aim-panel__body aim-maint-overview__lane-list">
                {dueQueueRows.map((item) => (
                  <article key={item.schedule_id} className="aim-maint-overview__lane-item">
                    <div className="aim-maint-overview__lane-item-main">
                      <strong>{item.equipmentName}</strong>
                      <p>{formatDate(item.scheduled_date)} • {item.maintenance_type || 'Bảo dưỡng'} • {item.technicianName}</p>
                    </div>
                    <span className="aim-maint-overview__lane-tag is-warning">Đến hạn</span>
                    {renderLaneItemActions(item)}
                  </article>
                ))}
                {dueQueueRows.length === 0 && <p>Không có việc đến hạn mới.</p>}
              </div>
            </div>

            <div className="aim-panel aim-maint-overview__lane is-safe">
              <div className="aim-panel__header aim-maint-overview__lane-head">
                <h3>{Icons.checkCircle} Luồng đang xử lý</h3>
                <span>{activeOpsRows.length} việc</span>
              </div>
              <div className="aim-panel__body aim-maint-overview__lane-list">
                {activeOpsRows.map((item) => (
                  <article key={item.schedule_id} className="aim-maint-overview__lane-item">
                    <div className="aim-maint-overview__lane-item-main">
                      <strong>{item.equipmentName}</strong>
                      <p>{formatDate(item.scheduled_date)} • {item.maintenance_type || 'Bảo dưỡng'} • {item.technicianName}</p>
                    </div>
                    <span className="aim-maint-overview__lane-tag is-safe">
                      {item.normalizedStatus === 'confirmed' ? 'Đã xác nhận' : 'Đang xử lý'}
                    </span>
                    {renderLaneItemActions(item)}
                  </article>
                ))}
                {activeOpsRows.length === 0 && <p>Chưa có việc đang xử lý.</p>}
              </div>
            </div>
          </section>

          <section className="aim-maint-overview__board-grid">
            <div className="aim-panel">
              <div className="aim-panel__header">
                <h3>{Icons.brain} Ưu tiên kỹ thuật theo AI</h3>
                <span>{aiUrgentRows.length} thiết bị rủi ro cao</span>
              </div>
              <div className="aim-panel__body">
                <div className="aim-maint-overview__risk-list">
                  {aiUrgentRows.map((row) => {
                    const equipmentItem = row.equipment;
                    const suggestion = {
                      equipment: equipmentItem,
                      prediction: row.prediction,
                      suggestedDate: row.prediction?.predicted_date || new Date().toISOString().slice(0, 10),
                      priorityLabel: row.priorityLabel
                    };
                    return (
                      <div key={row.prediction.prediction_id || row.prediction.equipment_id} className="aim-maint-overview__risk-item is-stock">
                        <strong>{equipmentItem?.name || row.prediction.equipment_name || 'Trang bị'}</strong>
                        <span>{row.daysUntil == null ? 'Chưa có mốc đến hạn' : row.daysUntil < 0 ? `Quá hạn ${Math.abs(row.daysUntil)} ngày` : `Còn ${row.daysUntil} ngày`}</span>
                        <div className="aim-maint-overview__lane-item-actions">
                          <button
                            className="aim-btn aim-btn--primary aim-btn--xs"
                            onClick={() => handleCreateSuggestedSchedule(suggestion)}
                            disabled={scheduleActionByEquipment[equipmentItem.equipment_id] === 'loading'}
                          >
                            {Icons.calendar} Tạo lịch
                          </button>
                          <button
                            className="aim-btn aim-btn--outline aim-btn--xs"
                            onClick={() => handleAdvanceMaintenanceLifecycle(equipmentItem, row.prediction)}
                            disabled={scheduleActionByEquipment[equipmentItem.equipment_id] === 'loading'}
                          >
                            {Icons.checkCircle} {getLifecycleActionLabel(equipmentItem.equipment_id)}
                          </button>
                          <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => openPredictionDetail(row.prediction, equipmentItem)}>
                            {Icons.fileText} Chi tiết
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {aiUrgentRows.length === 0 && <p>Không có thiết bị rủi ro cao theo dữ liệu hiện tại.</p>}
                </div>
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.sparkles} Quyết định thay thế & tồn kho</h3></div>
              <div className="aim-panel__body">
                <div className="aim-maint-overview__risk-list">
                  {urgentReplacementTop.map((row) => (
                    <div key={row.equipment_id} className="aim-maint-overview__risk-item is-replace">
                      <strong>{row.name || row.equipment_id}</strong>
                      <span>{row.rationale || 'Nên thay mới theo đánh giá AI.'}</span>
                    </div>
                  ))}
                  {urgentReplacementTop.length === 0 && <p>Chưa có đề xuất thay thế khẩn.</p>}
                </div>
                <div className="aim-overview-priority-item__actions">
                  <button className="aim-btn aim-btn--ghost aim-btn--sm" onClick={() => {
                    setActiveSection('predict');
                    setPredictFlow('stock');
                  }}>
                    {Icons.chevronRight} Mở luồng tồn kho & thay thế
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="aim-maint-overview__quality">
            <div className="aim-panel">
              <div className="aim-panel__header">
                <h3>{Icons.shield} Kỷ luật dữ liệu vận hành</h3>
                <span>{focusedUnit ? `Đơn vị trọng điểm: ${focusedUnit.unit_name || focusedUnit.unit_id || 'N/A'}` : 'Theo dõi toàn hệ thống'}</span>
              </div>
              <div className="aim-panel__body">
                <div className="aim-maint-overview__quality-grid">
                  {qualitySignals.map((item) => (
                    <article key={item.id} className={`aim-maint-overview__quality-item is-${item.tone}`}>
                      <span className="aim-maint-overview__quality-icon">{item.icon}</span>
                      <div>
                        <strong>{item.value}</strong>
                        <p>{item.label}</p>
                        <small>{item.hint}</small>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="aim-maint-overview__quality-actions">
                  <button className="aim-btn aim-btn--outline aim-btn--sm" onClick={() => {
                    setActiveSection('predict');
                    setPredictFlow('stock');
                  }}>
                    {Icons.box} Bổ sung dữ liệu tồn kho/chi phí
                  </button>
                  <button className="aim-btn aim-btn--outline aim-btn--sm" onClick={() => scrollToAnchor('.aim-maint-overview__status-grid')}>
                    {Icons.users} Gán kỹ thuật viên
                  </button>
                  <button className="aim-btn aim-btn--outline aim-btn--sm" onClick={() => {
                    setActiveSection('predict');
                    setPredictFlow('maintenance-history');
                  }}>
                    {Icons.history} Kiểm tra lịch sử hoàn tất
                  </button>
                </div>
                {riskByUnit.length > 0 && (
                  <p className="aim-maint-overview__quality-note">
                    Đơn vị rủi ro cao nhất: <strong>{riskByUnit[0]?.unit_name || riskByUnit[0]?.unit_id || 'Không xác định'}</strong> ·
                    Thiết bị rủi ro: <strong>{riskByUnit[0]?.high_risk_count || 0}</strong>
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      );
    }

    if (maintenanceOpsView === 'queue') {
      return (
        <div className="aim-dashboard aim-overview-v2">
          <div className="aim-panel">
            <div className="aim-panel__header">
              <h3>{Icons.checkCircle} Chờ/Xác nhận bảo dưỡng</h3>
            </div>
            <div className="aim-panel__body">
              <div className="aim-maint-list">
                {queueRows.map((item) => (
                  <article key={item.schedule_id} className="aim-maint-list__item">
                    <div className="aim-maint-list__main">
                      <strong>{item.equipmentName}</strong>
                      <p>{formatDate(item.scheduled_date)} • {item.maintenance_type || 'Bảo dưỡng'} • {item.priority || 'Trung bình'}</p>
                    </div>
                    <span className={`aim-maint-list__status aim-maint-list__status--${item.statusMeta.className}`}>{item.statusMeta.label}</span>
                    <div className="aim-maint-list__actions">
                      {['pending', 'due', 'overdue'].includes(item.normalizedStatus) && (
                        <button
                          className="aim-btn aim-btn--confirm aim-btn--xs"
                          onClick={() => handleScheduleLifecycleAction(item, 'confirmed')}
                          disabled={scheduleStatusUpdating[item.schedule_id]}
                        >
                          <span className="aim-btn__leading-icon">{Icons.checkBadge}</span>
                          {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Xác nhận bảo dưỡng'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
                {queueRows.length === 0 && <p>Hiện không có lịch chờ hoặc chờ xác nhận.</p>}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (maintenanceOpsView === 'active') {
      return (
        <div className="aim-dashboard aim-overview-v2">
          <div className="aim-panel">
            <div className="aim-panel__header">
              <h3>{Icons.maintenance} Đang bảo dưỡng</h3>
            </div>
            <div className="aim-panel__body">
              <div className="aim-maint-list">
                {inProgressRows.map((item) => (
                  <article key={item.schedule_id} className="aim-maint-list__item">
                    <div className="aim-maint-list__main">
                      <strong>{item.equipmentName}</strong>
                      <p>{formatDate(item.scheduled_date)} • {item.maintenance_type || 'Bảo dưỡng'} • KTV: {item.technicianName}</p>
                    </div>
                    <span className="aim-maint-list__status aim-maint-list__status--in_progress">{item.normalizedStatus === 'confirmed' ? 'Đã xác nhận (chờ bắt đầu)' : 'Đang bảo dưỡng'}</span>
                    <div className="aim-maint-list__actions">
                      {item.normalizedStatus === 'confirmed' && (
                        <button
                          className="aim-btn aim-btn--confirm aim-btn--xs"
                          onClick={() => handleScheduleLifecycleAction(item, 'in_progress')}
                          disabled={scheduleStatusUpdating[item.schedule_id]}
                        >
                          {Icons.checkBadge}
                          {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Bắt đầu bảo dưỡng'}
                        </button>
                      )}
                      {item.normalizedStatus === 'in_progress' && (
                        <button
                          className="aim-btn aim-btn--success aim-btn--xs"
                          onClick={() => handleScheduleLifecycleAction(item, 'completed')}
                          disabled={scheduleStatusUpdating[item.schedule_id]}
                        >
                          {Icons.checkCircle}
                          {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Hoàn tất / ghi nhận kết quả'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
                {inProgressRows.length === 0 && <p>Chưa có lịch nào đang bảo dưỡng.</p>}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (maintenanceOpsView === 'calendar') {
      return (
        <div className="aim-dashboard aim-overview-v2 eqm-cal">
          <div className="eqm-maint-toolbar">
            <div className="eqm-maint-toolbar__hint">Lịch bảo dưỡng định kỳ theo tháng</div>
            <div className="eqm-maint-toolbar__actions">
              <button className={`eqm-btn eqm-btn--ghost eqm-btn--sm ${showScheduleFilters ? 'active' : ''}`} onClick={() => setShowScheduleFilters((v) => !v)}>{Icons.filter} Bộ lọc</button>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(filteredScheduledItems, 'lich-bao-duong')}>{Icons.fileText} Xuất CSV</button>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(filteredScheduledItems, 'lich-bao-duong', true)}>{Icons.download} Xuất Excel</button>
            </div>
          </div>

          {showScheduleFilters && (
            <div className="eqm-floating-filters">
              <div className="eqm-floating-filters__grid">
                <div className="eqm-history-v2__filter-group">
                  <label>Loại bảo dưỡng</label>
                  <select className="eqm-select" value={maintFilterType} onChange={(e) => setMaintFilterType(e.target.value)}>
                    <option value="">Tất cả loại</option>
                    <option value="periodic">Định kỳ</option>
                    <option value="emergency">Đột xuất</option>
                  </select>
                </div>
              </div>
              <div className="eqm-floating-filters__footer">
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => setMaintFilterType('')}>Đặt lại</button>
                <button className="eqm-btn eqm-btn--primary eqm-btn--sm" onClick={() => setShowScheduleFilters(false)}>Áp dụng</button>
              </div>
            </div>
          )}

          <div className="eqm-cal__body">
            <div className="eqm-cal__main">
              <div className="eqm-cal__header">
                <div className="eqm-cal__nav">
                  <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={prevMonth}>{Icons.chevronLeft}</button>
                  <h3 className="eqm-cal__month">{monthNames[calMon]} {calYear}</h3>
                  <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={nextMonth}>{Icons.chevronRight}</button>
                  <button className="eqm-btn eqm-btn--ghost eqm-btn--sm eqm-cal__today-btn" onClick={goToday}>Hôm nay</button>
                </div>
              </div>

              <div className="eqm-cal__grid">
                <div className="eqm-cal__weekdays">
                  {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => <div key={d} className="eqm-cal__weekday">{d}</div>)}
                </div>
                <div className="eqm-cal__days">
                  {calendarDays.map((day, idx) => {
                    const events = day ? (calEvents[day] || []) : [];
                    const isToday = isCurrentMonth && day === todayDate;
                    return (
                      <div key={idx} className={`eqm-cal__day ${!day ? 'eqm-cal__day--empty' : ''} ${isToday ? 'eqm-cal__day--today' : ''} ${events.length > 0 ? 'eqm-cal__day--has-events' : ''}`}>
                        {day && (
                          <>
                            <span className="eqm-cal__day-num">{day}</span>
                            {events.slice(0, 2).map((ev, i) => {
                              const toneClass = ev.isPeriodic ? 'eqm-cal__event--periodic' : ev.daysLeft < 0 ? 'eqm-cal__event--overdue' : 'eqm-cal__event--emergency';
                              return (
                                <div key={ev.equipment_id || i} className={`eqm-cal__event ${toneClass}`} title={ev.name} onClick={() => openAddMaintenance(ev)}>
                                  <span className="eqm-cal__event-dot" />
                                  {ev.isPeriodic ? 'Định kỳ' : ev.daysLeft < 0 ? 'Trễ hạn' : 'Đột xuất'} {ev.name.length > 10 ? `${ev.name.slice(0, 10)}...` : ev.name}
                                </div>
                              );
                            })}
                            {events.length > 2 && <span className="eqm-cal__more">+{events.length - 2} khác</span>}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="eqm-cal__legend">
                <span className="eqm-cal__legend-item"><span className="eqm-cal__legend-dot eqm-cal__legend-dot--periodic" /> Định kỳ</span>
                <span className="eqm-cal__legend-item"><span className="eqm-cal__legend-dot eqm-cal__legend-dot--emergency" /> Đột xuất</span>
                <span className="eqm-cal__legend-item"><span className="eqm-cal__legend-dot eqm-cal__legend-dot--overdue" /> Trễ hạn</span>
              </div>

              <div className="aim-maint-calendar__details">
                <h4>Chi tiết ngày {formatDate(maintenanceCalendarSelectedDate)}</h4>
                {selectedDateRows.length > 0 ? (
                  <div className="aim-maint-calendar__detail-list">
                    {selectedDateRows.map((row) => (
                      <article key={row.schedule_id} className="aim-maint-calendar__detail-item">
                        <div className="aim-maint-calendar__detail-top">
                          <strong>{row.equipmentName}</strong>
                          <span className={`aim-maint-list__status aim-maint-list__status--${row.statusMeta.className}`}>{row.statusMeta.label}</span>
                        </div>
                        <p>Ngày: {formatDate(row.scheduled_date)} • Loại: {row.maintenance_type || 'Bảo dưỡng'} • Ưu tiên: {row.priority || 'Trung bình'}</p>
                        <p>Người phụ trách: {row.technicianName}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p>Không có lịch bảo dưỡng cho ngày đã chọn.</p>
                )}
              </div>
            </div>

            <div className="eqm-cal__sidebar">
              <div className="eqm-cal__sidebar-panel">
                <div className="eqm-cal__sidebar-header">
                  <h4>{Icons.list} Danh Sách Bảo Dưỡng</h4>
                  <span className="eqm-cal__sidebar-count">{filteredScheduledItems.length}</span>
                </div>
                <div className="eqm-cal__sidebar-list">
                  {filteredScheduledItems.slice(0, 6).map((item, idx) => {
                    const days = getDaysLeft(item.next_maintenance_due);
                    const catColor = CATEGORIES.find((c) => c.value === item.category)?.color || '#6b7280';
                    return (
                      <div key={item.equipment_id || idx} className="eqm-cal__sidebar-item" onClick={() => openAddMaintenance(item)} style={{ cursor: 'pointer' }}>
                        <div className="eqm-cal__sidebar-item-icon" style={{ backgroundColor: `${catColor}15`, color: catColor }}>
                          {CATEGORIES.find((c) => c.value === item.category)?.icon || Icons.box}
                        </div>
                        <div className="eqm-cal__sidebar-item-info">
                          <strong>{item.name}</strong>
                          <small>{item.serial_number} · {formatDate(item.next_maintenance_due)}</small>
                        </div>
                        <div className={`eqm-cal__sidebar-countdown ${days <= 3 ? 'eqm-cal__sidebar-countdown--urgent' : days <= 7 ? 'eqm-cal__sidebar-countdown--warn' : ''}`}>
                          <span className="eqm-cal__sidebar-days">{days}</span>
                          <small>ngày</small>
                        </div>
                      </div>
                    );
                  })}
                  {filteredScheduledItems.length === 0 && <p className="eqm-cal__sidebar-empty">Không có lịch bảo dưỡng</p>}
                </div>
              </div>

              <div className="eqm-cal__sidebar-panel eqm-cal__sidebar-panel--remind">
                <div className="eqm-cal__sidebar-header">
                  <h4>{Icons.alertTriangle} Nhắc Bảo Dưỡng</h4>
                  <span className="eqm-cal__sidebar-count eqm-cal__sidebar-count--warn">{reminderItems.length}</span>
                </div>
                <div className="eqm-cal__sidebar-list">
                  {reminderItems.slice(0, 4).map((item, idx) => {
                    const days = getDaysLeft(item.next_maintenance_due);
                    const isOverdue = days < 0;
                    return (
                      <div key={item.equipment_id || idx} className={`eqm-cal__remind-item ${isOverdue ? 'eqm-cal__remind-item--overdue' : ''}`} onClick={() => openAddMaintenance(item)} style={{ cursor: 'pointer' }}>
                        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                        <span className={`eqm-cal__remind-badge ${isOverdue ? 'eqm-cal__remind-badge--overdue' : days <= 3 ? 'eqm-cal__remind-badge--urgent' : ''}`}>
                          {isOverdue ? `Quá ${Math.abs(days)} ngày` : `${days} ngày`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="eqm-maint-ai-banner">
            <div className="eqm-maint-ai-banner__icon">{Icons.brain}</div>
            <div className="eqm-maint-ai-banner__content">
              <h4>AI Phân Tích Bảo Dưỡng</h4>
              <p>Calendar là giao diện chính để điều phối lịch bảo dưỡng theo tháng. Dữ liệu completed vẫn tra cứu qua bộ lọc trạng thái và panel chi tiết ngày.</p>
            </div>
            <button
              type="button"
              className="eqm-btn eqm-btn--primary eqm-btn--sm"
              onClick={() => {
                setActiveSection('predict');
                setPredictFlow('overview');
              }}
            >
              {Icons.analytics} Xem Phân Tích
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="aim-dashboard aim-overview-v2">
        <div className="aim-overview-v2__section">
          <div className="aim-panel">
            <div className="aim-panel__header">
              <h3>{Icons.dashboard} Tổng quan điều hành bảo dưỡng</h3>
            </div>
            <div className="aim-panel__body">
              <div className="aim-summary-grid aim-dashboard-legacy__summary-grid">
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--danger">{Icons.alert}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{urgentActionTotal}</span>
                    <span className="aim-summary-card__label">Việc khẩn cấp cần xử lý</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--warning">{Icons.calendar}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{dueSoonCount}</span>
                    <span className="aim-summary-card__label">Đến hạn trong 7 ngày</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--danger">{Icons.sparkles}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{replacementUrgentRows.length}</span>
                    <span className="aim-summary-card__label">Khuyến nghị thay mới</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--info">{Icons.activity}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{followupCount}</span>
                    <span className="aim-summary-card__label">Việc cần theo dõi</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--success">{Icons.checkCircle}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{Number(autoScheduleStatus.created || 0)}</span>
                    <span className="aim-summary-card__label">Đã tự động xếp lịch</span>
                  </div>
                </div>
                <div className="aim-summary-card">
                  <div className="aim-summary-card__icon aim-summary-card__icon--muted">{Icons.xCircle}</div>
                  <div className="aim-summary-card__content">
                    <span className="aim-summary-card__value">{Number(autoScheduleStatus.skipped || 0)}</span>
                    <span className="aim-summary-card__label">Bỏ qua khi tự động xếp lịch</span>
                  </div>
                </div>
              </div>

              <div className="aim-overview-priority-bar">
                <button className="aim-btn aim-btn--primary aim-btn--sm" onClick={() => openScheduleModal('manual')}>
                  {Icons.calendar} Tạo lịch bảo dưỡng
                </button>
                <button className="aim-btn aim-btn--primary aim-btn--sm" onClick={() => setActiveSection('alerts')}>
                  {Icons.alert} Xem toàn bộ cảnh báo
                </button>
                <button
                  className="aim-btn aim-btn--ghost aim-btn--sm"
                  onClick={() => {
                    setActiveSection('predict');
                    setPredictFlow('overview');
                  }}
                >
                  {Icons.brain} Chạy dự đoán AI và tạo lịch
                </button>
                <button
                  className="aim-btn aim-btn--ghost aim-btn--sm"
                  onClick={() => {
                    setActiveSection('predict');
                    setPredictFlow('stock');
                  }}
                >
                  {Icons.sparkles} Mở luồng thay thế / tồn kho
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="aim-overview-v2__section">
          <h3>Ưu tiên xử lý ngay</h3>
          <div className="aim-dashboard__grid">
            <div className="aim-panel">
              <div className="aim-panel__header">
                <h3>{Icons.maintenance} Thiết bị cần bảo dưỡng khẩn</h3>
              </div>
              <div className="aim-panel__body">
                {urgentMaintenanceRows.map((row) => {
                  const equipmentItem = row.equipment;
                  const explainReasons = toArray(row.intel?.explainability?.reasons).slice(0, 3);
                  const suggestion = {
                    equipment: equipmentItem,
                    prediction: row.prediction,
                    suggestedDate: row.prediction?.predicted_date || new Date().toISOString().slice(0, 10),
                    priorityLabel: row.priorityLabel
                  };

                  return (
                    <div key={row.prediction.prediction_id || row.prediction.equipment_id} className="aim-overview-priority-item">
                      <div className="aim-overview-priority-item__head">
                        <strong>{equipmentItem?.name || row.prediction.equipment_name || 'Trang bị'}</strong>
                        <span className="aim-chip aim-chip--soft">{row.priorityLabel}</span>
                      </div>
                      <p className="aim-mini-text">
                        Rủi ro: <strong>{row.riskLabel}</strong> · {row.daysUntil == null ? 'Chưa có mốc đến hạn' : row.daysUntil < 0 ? `Quá hạn ${Math.abs(row.daysUntil)} ngày` : `Còn ${row.daysUntil} ngày đến hạn`}
                      </p>
                      {explainReasons.length > 0 ? (
                        <ul className="aim-prediction-result__bullets">
                          {explainReasons.map((reason) => <li key={reason}>{reason}</li>)}
                        </ul>
                      ) : (
                        <p className="aim-mini-text">Giải thích AI: {row.prediction?.rationale || 'Chưa có mô tả chi tiết.'}</p>
                      )}
                      <div className="aim-overview-priority-item__actions">
                        <button
                          className="aim-btn aim-btn--primary aim-btn--xs"
                          onClick={() => handleCreateSuggestedSchedule(suggestion)}
                          disabled={scheduleActionByEquipment[equipmentItem.equipment_id] === 'loading'}
                        >
                          {Icons.calendar} Tạo lịch bảo dưỡng
                        </button>
                        <button
                          className="aim-btn aim-btn--outline aim-btn--xs"
                          onClick={() => handleAdvanceMaintenanceLifecycle(equipmentItem, row.prediction)}
                          disabled={scheduleActionByEquipment[equipmentItem.equipment_id] === 'loading'}
                        >
                          {Icons.checkCircle} {getLifecycleActionLabel(equipmentItem.equipment_id)}
                        </button>
                        <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => openPredictionDetail(row.prediction, equipmentItem)}>
                          {Icons.fileText} Xem chi tiết
                        </button>
                      </div>
                    </div>
                  );
                })}
                {urgentMaintenanceRows.length === 0 && (
                  <p>Không có thiết bị khẩn cấp. Tiếp tục theo dõi danh sách đến hạn và rủi ro trung bình.</p>
                )}
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header">
                <h3>{Icons.sparkles} Khuyến nghị thay thế khẩn</h3>
              </div>
              <div className="aim-panel__body">
                {replacementUrgentRows.map((row) => (
                  <div key={row.equipment_id} className="aim-overview-priority-item aim-overview-priority-item--danger">
                    <div className="aim-overview-priority-item__head">
                      <strong>{row.name}</strong>
                      <span className="aim-chip aim-chip--soft">Nên thay mới</span>
                    </div>
                    <p className="aim-mini-text">
                      {row.repair_cost != null && row.replacement_cost != null
                        ? `Chi phí sửa ${row.repair_cost} so với mua mới ${row.replacement_cost}.`
                        : 'Thiết bị đã vượt ngưỡng vòng đời/hao mòn theo đánh giá AI.'}
                    </p>
                    <p className="aim-mini-text">{row.rationale || 'Cần thẩm định thay thế trong kỳ gần nhất.'}</p>
                  </div>
                ))}
                {replacementUrgentRows.length === 0 && <p>Chưa có đề xuất thay thế khẩn cấp.</p>}
                <div className="aim-overview-priority-item__actions">
                  <button
                    className="aim-btn aim-btn--ghost aim-btn--sm"
                    onClick={() => {
                      setActiveSection('predict');
                      setPredictFlow('stock');
                    }}
                  >
                    {Icons.chevronRight} Chuyển sang luồng Tồn kho & Thay thế
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="aim-overview-v2__section">
          <h3>Theo dõi và tự động hóa</h3>
          <div className="aim-dashboard__grid">
            <div className="aim-panel">
              <div className="aim-panel__header">
                <h3>{Icons.zap} Trạng thái tự động xếp lịch</h3>
              </div>
              <div className="aim-panel__body">
                <div className="aim-an2__forecast-summary" style={{ marginBottom: 10 }}>
                  <span><strong>Ứng viên:</strong> {Number(autoScheduleStatus.summary?.total_candidates || 0)}</span>
                  <span><strong>Đã tạo:</strong> {Number(autoScheduleStatus.created || 0)}</span>
                  <span><strong>Bỏ qua:</strong> {Number(autoScheduleStatus.skipped || 0)}</span>
                  <span><strong>Lịch AI đang chờ:</strong> {autoPendingRows.length}</span>
                </div>

                {autoCreatedRows.length > 0 && (
                  <>
                    <p className="aim-mini-text"><strong>Đã tự động xếp lịch:</strong></p>
                    {autoCreatedRows.map((row) => (
                      <div key={`${row.schedule_id || row.equipment_id}-${row.suggested_date}`} className="aim-an2__forecast-alert">
                        <strong>{row.equipment_name || 'Trang bị'}</strong> - lịch {formatDate(row.suggested_date)}
                        {row.reason_factors?.length ? ` · ${row.reason_factors.slice(0, 2).join(' | ')}` : ''}
                      </div>
                    ))}
                  </>
                )}

                {autoSkippedRows.length > 0 && (
                  <>
                    <p className="aim-mini-text" style={{ marginTop: 10 }}><strong>Bỏ qua tự động hóa:</strong></p>
                    {autoSkippedRows.map((row, idx) => (
                      <div key={`${row.equipment_id || 'unknown'}-${idx}`} className="aim-an2__forecast-alert">
                        <strong>{row.equipment_name || 'Trang bị'}</strong> - {getBusinessReasonText(row.reason, row.detail || 'Bỏ qua tự động hóa theo nghiệp vụ')}
                        {row.detail ? ` (${row.detail})` : ''}
                      </div>
                    ))}
                  </>
                )}

                {autoCreatedRows.length === 0 && autoSkippedRows.length === 0 && (
                  <p>Chưa có thay đổi tự động hóa trong chu kỳ phân tích hiện tại.</p>
                )}
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header">
                <h3>{Icons.target} Cụm rủi ro theo đơn vị</h3>
              </div>
              <div className="aim-panel__body">
                {focusedUnit && (
                  <div className="aim-overview-priority-item">
                    <div className="aim-overview-priority-item__head">
                      <strong>{formatUnitDisplayName(focusedUnit.unit)}</strong>
                      <span className="aim-chip aim-chip--soft">Rủi ro tập trung cao nhất</span>
                    </div>
                    <p className="aim-mini-text">{focusedUnit.high} mức cao · {focusedUnit.medium} mức trung bình · tổng {focusedUnit.total} thiết bị cần theo dõi.</p>
                  </div>
                )}

                {riskByUnit.slice(0, 5).map((row) => (
                  <div key={row.unit} className="aim-an2__forecast-alert">
                    <strong>{formatUnitDisplayName(row.unit)}</strong>: cao {row.high} · trung bình {row.medium} · thấp {row.low}
                  </div>
                ))}

                {!riskByUnit.length && <p>Chưa có dữ liệu cụm rủi ro theo đơn vị.</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="aim-overview-v2__section">
          <h3>Danh sách cần theo dõi</h3>
          <div className="aim-dashboard__grid">
            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.alert} Thiếu hụt tồn kho</h3></div>
              <div className="aim-panel__body">
                {stockAlerts.map((item, idx) => (
                  <div key={`low-${idx}`} className="aim-an2__forecast-alert"><strong>[Thiếu]</strong> {item.message}</div>
                ))}
                {stockAlerts.length === 0 && <p>Không có cảnh báo thiếu hụt mới.</p>}
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.activity} Thiết bị cần theo dõi</h3></div>
              <div className="aim-panel__body">
                {needWatchRows.map((row) => (
                  <div key={row.equipment_id} className="aim-an2__forecast-alert">
                    <strong>{row.name || row.equipment_id}</strong> - {row.explainability?.summary || 'Theo dõi do xu hướng rủi ro tăng.'}
                  </div>
                ))}
                {!needWatchRows.length && <p>Không có mục theo dõi mới.</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER PREDICT SECTION (Dự đoán AI)
  // ==========================================
  const renderPredict = () => {
    const selectedSourceResult = forecastResult?.source === forecastSource ? forecastResult : null;
    const analysisSourceData = selectedSourceResult || (forecastSource === 'database' ? (intelligenceData || {}) : {});
    const demand = analysisSourceData.demand_forecast || {};
    const demandLive = demand;
    const stock = analysisSourceData.stock_forecast || {};
    const replacement = analysisSourceData.replacement_recommendation || {};
    const hasActiveSourceData = Boolean(selectedSourceResult || forecastSource === 'database');

    const demandForecastBy = demandLive.forecast_by || {};
    const demandRowsDetailed = demandLive.demand_rows_detailed || {};
    const demandMeta = demandLive.demand_meta || {};
    const demandByCategoryStats = Array.isArray(demandLive.by_category) ? demandLive.by_category : [];
    const demandCategoryOptions = Array.from(new Set([
      ...demandByCategoryStats.map((row) => row?.category).filter(Boolean),
      ...CATEGORIES.map((cat) => cat.value)
    ]));
    const demandRowsRaw = (demandRowsDetailed[demandGroupBy] && demandRowsDetailed[demandGroupBy][demandPeriod])
      || ((demandForecastBy[demandGroupBy] && demandForecastBy[demandGroupBy][demandPeriod]) || []);
    const demandRows = demandCategory && demandGroupBy === 'category'
      ? demandRowsRaw.filter((row) => row.category === demandCategory)
      : demandRowsRaw;
    const unitRows = (demandForecastBy.unit && demandForecastBy.unit[demandPeriod]) || [];
    const selectedCategoryStats = demandCategory
      ? demandByCategoryStats.find((row) => row.category === demandCategory)
      : null;

    const demandTrend = demandLive.trend_chart || demand.trend_chart || {};
    const rawPastRows = demandTrend.past || [];
    const rawFutureRows = demandTrend.future || [];

    const filteredPastRows = rawPastRows.filter((row) => {
      if (demandGroupBy === 'category' && demandCategory && row?.category) {
        return row.category === demandCategory;
      }
      if (row?.period && row.period !== demandPeriod) {
        return false;
      }
      return true;
    });

    const filteredFutureRows = rawFutureRows.filter((row) => {
      if (demandGroupBy === 'category' && demandCategory && row?.category) {
        return row.category === demandCategory;
      }
      if (row?.period && row.period !== demandPeriod) {
        return false;
      }
      return true;
    });

    const hasPastUsageData = filteredPastRows.some((row) => Number(row.usage ?? row.actual_usage ?? 0) > 0);
    const categoryHistoricalTotal = demandByCategoryStats.reduce(
      (sum, row) => sum + Number(row?.historical_28d_usage || 0),
      0
    );
    const derivedPastRowsFromCategory = categoryHistoricalTotal > 0
      ? rawPastRows.slice(-6).map((row, idx) => ({
        date: row.date,
        usage: Math.max(0, Math.round((categoryHistoricalTotal / 28) * (0.9 + (idx * 0.03))))
      }))
      : [];
    const derivedPastRows = selectedCategoryStats
      ? (rawPastRows.slice(-6).map((row) => ({
        date: row.date,
        usage: Math.max(0, Math.round(Number(selectedCategoryStats.historical_28d_usage || 0) / 28))
      })))
      : [];

    const chartPastRows = ((hasPastUsageData ? filteredPastRows : null)
      || (derivedPastRows.length ? derivedPastRows : null)
      || (derivedPastRowsFromCategory.length ? derivedPastRowsFromCategory : null)
      || rawPastRows)
      .slice(-6)
      .map((row) => ({
        label: row.date || row.category || row.unit_id || '--',
        value: Number(row.usage ?? row.actual_usage ?? 0)
      }));

    const categoryPeriodScale = demandPeriod === 'day' ? (1 / 30) : demandPeriod === 'week' ? (7 / 30) : 1;
    const categoryMap = demandRows.reduce((acc, row) => {
      const key = row.category || '--';
      acc[key] = Number(row.predicted_usage || 0);
      return acc;
    }, {});

    const categoryChartRows = demandGroupBy === 'category' && !demandCategory
      ? demandCategoryOptions.map((category) => {
        const fallbackMonthly = Number(
          demandByCategoryStats.find((item) => item.category === category)?.predicted_next_30d || 0
        );
        const predictedValue = categoryMap[category] != null
          ? Number(categoryMap[category] || 0)
          : Math.max(0, Math.round(fallbackMonthly * categoryPeriodScale));
        return { label: category, value: predictedValue };
      })
      : [];

    const chartFutureRows = ((categoryChartRows.length
      ? categoryChartRows
      : (demandRows.length
        ? demandRows.map((row, idx) => ({
          label: row.category || row.unit_id || row.date || `Mốc ${idx + 1}`,
          value: Number(row.predicted_usage || 0)
        }))
        : (filteredFutureRows.length ? filteredFutureRows : rawFutureRows).map((row) => ({
          label: row.date || row.category || row.unit_id || '--',
          value: Number(row.predicted_usage || row.usage || 0)
        }))))
      .sort((a, b) => Number(b.value || 0) - Number(a.value || 0)))
      .slice(0, 12);

    const chartPastMax = Math.max(1, ...chartPastRows.map((r) => r.value));
    const chartFutureMax = Math.max(1, ...chartFutureRows.map((r) => r.value));
    const demandFactor = Math.max(10, Number(demandScenarioFactor || 100));
    const demandScenarioRows = demandRows.map((row) => {
      const baseUsage = Number(row.predicted_usage || 0);
      const adjusted = Math.max(0, Math.round(baseUsage * demandFactor / 100));
      const availableStock = Number(row.available_stock || 0);
      const shortage = Math.max(0, adjusted - availableStock);
      return {
        ...row,
        adjusted_usage: adjusted,
        shortage
      };
    });
    const demandPriorityRows = [...demandScenarioRows]
      .sort((a, b) => {
        const shortageDiff = Number(b.shortage || 0) - Number(a.shortage || 0);
        if (shortageDiff !== 0) return shortageDiff;
        return Number(b.adjusted_usage || 0) - Number(a.adjusted_usage || 0);
      })
      .slice(0, 8);
    const demandTotalAdjusted = demandScenarioRows.reduce((sum, row) => sum + Number(row.adjusted_usage || 0), 0);
    const demandTotalPredicted = demandScenarioRows.reduce((sum, row) => sum + Number(row.predicted_usage || 0), 0);
    const demandTotalAvailableStock = demandScenarioRows.reduce((sum, row) => sum + Number(row.available_stock || 0), 0);
    const demandTotalShortage = demandScenarioRows.reduce((sum, row) => sum + Number(row.shortage || 0), 0);
    const demandGrowthPct = demandTotalPredicted > 0
      ? Math.round(((demandTotalAdjusted - demandTotalPredicted) / demandTotalPredicted) * 100)
      : 0;
    const demandCriticalCount = demandPriorityRows.filter((row) => {
      const risk = String(row?.risk_level || '').toUpperCase();
      if (risk === 'P1') return true;
      return Number(row?.shortage || 0) > 0 && Number(row?.adjusted_usage || 0) >= Math.max(5, Number(row?.predicted_usage || 0));
    }).length;
    const demandSourceLabel = `${forecastSource === 'database' ? 'CSDL' : 'CSV'} • ${demandPeriod === 'day' ? 'Ngày' : demandPeriod === 'week' ? 'Tuần' : 'Tháng'} • Kịch bản ${demandFactor}%`;
    const demandExportStamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const demandWorkflowRows = workflowActions.filter((item) => String(item?.category || '').toLowerCase() === 'demand_coordination');
    const demandOpenActions = demandWorkflowRows.filter((item) => {
      const st = String(item?.status || '').toLowerCase();
      return st === 'new' || st === 'reviewing' || st === 'pending' || st === 'in_progress';
    });
    const demandOverdueActions = demandOpenActions.filter((item) => {
      const due = item?.payload?.due_date;
      if (!due) return false;
      const dueDate = new Date(due);
      return !Number.isNaN(dueDate.getTime()) && dueDate < now;
    });
    const demandApplied7d = demandWorkflowRows.filter((item) => {
      const st = String(item?.status || '').toLowerCase();
      if (st !== 'applied') return false;
      const d = new Date(item?.updated_at || item?.created_at || 0);
      return !Number.isNaN(d.getTime()) && d >= sevenDaysAgo;
    }).length;
    const demandClosed7d = demandWorkflowRows.filter((item) => {
      const st = String(item?.status || '').toLowerCase();
      if (st !== 'closed') return false;
      const d = new Date(item?.updated_at || item?.created_at || 0);
      return !Number.isNaN(d.getTime()) && d >= sevenDaysAgo;
    }).length;
    const demandResolved7d = demandApplied7d + demandClosed7d;
    const demandEffectiveness = {
      open_actions: demandOpenActions.length,
      overdue_actions: demandOverdueActions.length,
      applied_7d: demandApplied7d,
      closure_rate_7d: demandWorkflowRows.length > 0 ? Math.round((demandResolved7d / demandWorkflowRows.length) * 100) : 0
    };

    const handleExportDemandCsv = () => {
      const headers = ['Nhom', 'Du bao goc', 'He so kich ban', 'Du bao dieu chinh', 'Nguon'];
      const lines = demandPriorityRows.map((row) => [
        demandGroupBy === 'category' ? (row.category || '--') : (row.unit_id || '--'),
        Number(row.predicted_usage || 0),
        `${demandFactor}%`,
        Number(row.adjusted_usage || 0),
        demandSourceLabel
      ]);

      const csv = [headers, ...lines]
        .map((row) => row.map(csvCell).join(','))
        .join('\n');

      downloadBlobFile(csv, 'text/csv;charset=utf-8;', `xu-huong-nhu-cau-${demandExportStamp}.csv`);
    };

    const displayStockAlerts = buildStockAlertRows(stock);
    const stockRisks = displayStockAlerts.slice(0, stockAlertVisibleCount);
    const stockSafeCount = toArray(stock.depletion_risks).filter((row) => String(row?.alert_level || '').toLowerCase() === 'safe').length;
    const stockProjection = (stock.inventory_projection?.monthly_total || []).slice(0, 8);
    const reorder = stock.reorder_recommendations || stock.reorder_suggestions || [];
    const replacementRows = replacement.repair_vs_replace || [];
    const maintenanceIntel = analysisSourceData.maintenance_intelligence || {};
    const autoScheduleStatus = analysisSourceData.auto_maintenance_schedule || {};

    const inventoryEquipmentIds = new Set([
      ...toArray(stock.depletion_risks).map((row) => String(row?.equipment_id || '').trim()).filter(Boolean),
      ...toArray(reorder).map((row) => String(row?.equipment_id || '').trim()).filter(Boolean)
    ]);
    const trainingEquipmentIds = new Set([
      ...toArray(autoScheduleStatus.created_items).map((row) => String(row?.equipment_id || '').trim()).filter(Boolean),
      ...toArray(autoScheduleStatus.skipped_items).map((row) => String(row?.equipment_id || '').trim()).filter(Boolean),
      ...toArray(autoScheduleStatus.pending_items).map((row) => String(row?.equipment_id || '').trim()).filter(Boolean),
      ...toArray(autoScheduleStatus.candidates).map((row) => String(row?.equipment_id || '').trim()).filter(Boolean)
    ]);

    const hasTrainingSignal = (equipmentRef = {}, predictionRef = null) => (
      Number(equipmentRef?.usage_count || 0) > 0
      || Number(equipmentRef?.usage_frequency_per_week || 0) > 0
      || Number(equipmentRef?.weekly_usage_count || 0) > 0
      || Number(predictionRef?.average_interval_days || 0) > 0
      || Number(predictionRef?.usage_frequency_per_week || 0) > 0
    );
    const MAX_MAINT_WARNING_ROWS = 15;
    const atRiskRows = toArray(maintenanceIntel.at_risk_list);
    const maintenanceAlertRows = toArray(maintenanceIntel.maintenance_alerts);
    const activeScheduleStatuses = new Set(['pending', 'due', 'confirmed', 'in_progress', 'overdue']);
    const openScheduleByEquipment = maintenanceSchedules.reduce((acc, row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      const status = String(row?.status || '').toLowerCase();
      if (!equipmentId || !activeScheduleStatuses.has(status)) return acc;
      if (!acc[equipmentId]) acc[equipmentId] = [];
      acc[equipmentId].push(row);
      return acc;
    }, {});
    const latestScheduleByEquipment = maintenanceSchedules.reduce((acc, row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId) return acc;
      const currentTime = new Date(row?.updated_at || row?.created_at || row?.scheduled_date || 0).getTime();
      const prev = acc[equipmentId];
      const prevTime = prev ? new Date(prev?.updated_at || prev?.created_at || prev?.scheduled_date || 0).getTime() : -1;
      if (!prev || currentTime >= prevTime) acc[equipmentId] = row;
      return acc;
    }, {});
    const recentlyCompletedWithoutOpenScheduleIds = new Set(
      Object.keys(latestScheduleByEquipment).filter((equipmentId) => {
        const latest = latestScheduleByEquipment[equipmentId];
        const latestStatus = String(latest?.status || '').toLowerCase();
        const hasOpen = Array.isArray(openScheduleByEquipment[equipmentId]) && openScheduleByEquipment[equipmentId].length > 0;
        return latestStatus === 'completed' && !hasOpen;
      })
    );

    const actionableMaintenanceEquipmentIds = new Set();
    atRiskRows.forEach((row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId) return;
      if (row?.actionable === true) actionableMaintenanceEquipmentIds.add(equipmentId);
    });
    maintenanceAlertRows.forEach((row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId) return;
      if (row?.actionable === true) actionableMaintenanceEquipmentIds.add(equipmentId);
    });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    Object.entries(openScheduleByEquipment).forEach(([equipmentId, schedules]) => {
      const hasDueTodayOrOverdue = (schedules || []).some((row) => {
        const d = row?.scheduled_date ? new Date(row.scheduled_date) : null;
        if (!d || Number.isNaN(d.getTime())) return false;
        d.setHours(0, 0, 0, 0);
        return d.getTime() <= today.getTime();
      });
      if (hasDueTodayOrOverdue) actionableMaintenanceEquipmentIds.add(equipmentId);
    });

    const atRiskByEquipment = new Map(
      atRiskRows
        .map((row) => [String(row?.equipment_id || '').trim(), row])
        .filter((entry) => entry[0])
    );
    const maintenanceWarningSourceRows = [...actionableMaintenanceEquipmentIds]
      .filter((equipmentId) => !recentlyCompletedWithoutOpenScheduleIds.has(equipmentId))
      .map((equipmentId) => {
        const pred = predictions.find((item) => String(item?.equipment_id || '').trim() === equipmentId) || null;
        const atRiskRef = atRiskByEquipment.get(equipmentId) || null;
        const openRows = openScheduleByEquipment[equipmentId] || [];
        const hasOverdue = openRows.some((row) => String(row?.status || '').toLowerCase() === 'overdue');
        const hasDue = openRows.some((row) => String(row?.status || '').toLowerCase() === 'due');
        const atRiskLevel = String(atRiskRef?.risk_level_normalized || atRiskRef?.risk_level || '').toLowerCase();
        const predLevel = String(pred?.risk_level || '').toLowerCase();
        const riskRank = hasOverdue
          ? 0
          : hasDue
            ? 1
            : (atRiskLevel === 'high' || atRiskLevel === 'cao' || predLevel === 'high' || predLevel === 'cao')
              ? 1
              : (atRiskLevel === 'medium' || atRiskLevel === 'trung bình' || predLevel === 'medium' || predLevel === 'trung bình')
                ? 2
                : 3;
        const predDays = getDaysUntil(pred?.predicted_date);
        const scheduleDays = openRows
          .map((row) => getDaysUntil(row?.scheduled_date))
          .filter((value) => value != null);
        const daysUntil = scheduleDays.length > 0
          ? Math.min(...scheduleDays)
          : (predDays == null ? 9999 : predDays);
        return {
          equipmentId,
          riskRank,
          daysUntil
        };
      })
      .sort((a, b) => {
        const byRisk = Number(a?.riskRank ?? 99) - Number(b?.riskRank ?? 99);
        if (byRisk !== 0) return byRisk;
        return Number(a?.daysUntil ?? 9999) - Number(b?.daysUntil ?? 9999);
      })
      .slice(0, MAX_MAINT_WARNING_ROWS);

    const maintenanceWarningEquipmentIds = new Set(
      maintenanceWarningSourceRows.map((row) => row.equipmentId)
    );

    const replacementRowByEquipment = new Map(
      replacementRows
        .map((row) => [String(row?.equipment_id || '').trim(), row])
        .filter((entry) => entry[0])
    );

    const maintenanceWarningEquipmentList = [...maintenanceWarningEquipmentIds]
      .map((equipmentId) => {
        const pred = predictions.find((p) => String(p?.equipment_id || '').trim() === equipmentId) || null;
        const sourceRef = maintenanceWarningSourceRows.find((row) => row.equipmentId === equipmentId) || null;
        const risk = String(pred?.risk_level || '').toLowerCase();
        const riskRank = sourceRef
          ? sourceRef.riskRank
          : (risk === 'high' || risk === 'cao' ? 0 : risk === 'medium' || risk === 'trung bình' ? 1 : 2);
        const daysUntil = getDaysUntil(pred?.predicted_date);
        const equipmentRef = equipmentById.get(equipmentId) || null;
        const health = Number(equipmentRef?.condition_score ?? pred?.health_score ?? 80);
        return { equipmentId, riskRank, health, daysUntil: daysUntil == null ? 9999 : daysUntil };
      })
      .sort((a, b) => {
        const byRisk = a.riskRank - b.riskRank;
        if (byRisk !== 0) return byRisk;
        const byDays = Number(a.daysUntil || 9999) - Number(b.daysUntil || 9999);
        if (byDays !== 0) return byDays;
        return Number(a.health || 80) - Number(b.health || 80);
      });

    const effectiveReplacementRows = maintenanceWarningEquipmentList
      .map(({ equipmentId }) => {
        const item = equipmentById.get(equipmentId) || {};
        const replacementRaw = replacementRowByEquipment.get(equipmentId) || {};
        const predictionRef = predictions.find((pred) => String(pred?.equipment_id || '').trim() === equipmentId) || null;
        const hasInventoryData = inventoryEquipmentIds.has(equipmentId);
        const hasTrainingData = trainingEquipmentIds.has(equipmentId) || hasTrainingSignal(item, predictionRef);
        const repairCost = item?.repair_cost ?? replacementRaw?.repair_cost ?? null;
        const replacementCost = item?.replacement_cost ?? replacementRaw?.replacement_cost ?? null;
        return {
          ...replacementRaw,
          equipment_id: equipmentId,
          name: replacementRaw?.name || item?.name || equipmentId,
          repair_cost: repairCost,
          replacement_cost: replacementCost,
          has_cost_data: repairCost != null && replacementCost != null,
          has_inventory_data: hasInventoryData,
          has_training_data: hasTrainingData,
          has_replacement_analysis: Boolean(replacementRowByEquipment.get(equipmentId))
        };
      });
    const replacementUrgentRows = buildReplacementUrgentRows(effectiveReplacementRows);
    const replacementWatchRows = effectiveReplacementRows.filter((row) => !replacementUrgentRows.includes(row));
    const openWorkflowMap = buildStockWorkflowOpenIndex(stockWorkflows);
    const findOpenWorkflow = (equipmentId, type) => openWorkflowMap[`${String(equipmentId || '').trim()}::${String(type || '').trim()}`] || null;
    const stockWorkflowOpenCount = Object.keys(openWorkflowMap).length;
    const stockShortageTotal = stockRisks.reduce((sum, row) => {
      const value = Number(row.estimated_shortage || row.shortage || 0);
      return sum + Math.max(0, value);
    }, 0);
    const stockSourceLabel = `${forecastSource === 'database' ? 'CSDL' : 'CSV'} • ${demandPeriod === 'day' ? 'Ngày' : demandPeriod === 'week' ? 'Tuần' : 'Tháng'}`;
    const predictionByEquipment = new Map(predictions.map((pred) => [String(pred?.equipment_id || '').trim(), pred]));
    const maintenanceActivityByEquipment = maintenanceSchedules.reduce((acc, row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId) return acc;
      const current = acc.get(equipmentId) || { total: 0, recent: 0, openOverdue: 0 };
      current.total += 1;
      const status = String(row?.status || '').toLowerCase();
      const dateValue = row?.completed_date || row?.updated_at || row?.scheduled_date || row?.created_at;
      const eventDate = dateValue ? new Date(dateValue) : null;
      if (eventDate && !Number.isNaN(eventDate.getTime())) {
        const daysAgo = Math.floor((Date.now() - eventDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysAgo <= 180) {
          current.recent += 1;
        }
      }
      if (status === 'overdue') {
        current.openOverdue += 1;
      }
      acc.set(equipmentId, current);
      return acc;
    }, new Map());

    const stockMonitorRows = toArray(stock.depletion_risks)
      .map((row) => {
        const equipmentId = String(row?.equipment_id || '').trim();
        const equipmentRef = equipmentById.get(equipmentId) || {};
        const currentQty = Math.max(0, Number(row?.current_quantity ?? equipmentRef?.current_quantity ?? 0));
        const daysToDepletion = Number(row?.days_to_depletion ?? Number.POSITIVE_INFINITY);
        const levelRaw = String(row?.alert_level || '').toLowerCase();
        const level = levelRaw || (daysToDepletion <= 7 ? 'emergency' : daysToDepletion <= 14 ? 'warning' : daysToDepletion <= 30 ? 'watch' : 'safe');
        const demandNext = Math.max(0, Number(row?.predicted_usage_next_period || row?.estimated_usage_next_period || row?.recommended_order_qty || 0));
        const reasonableStock = Math.max(1, Math.round(Math.max(demandNext, currentQty * 0.75) * 1.15));
        const shortageToReasonable = Math.max(0, reasonableStock - currentQty);
        return {
          equipment_id: equipmentId,
          name: row?.name || equipmentRef?.name || equipmentId || '--',
          level,
          currentQty,
          daysToDepletion,
          demandNext,
          reasonableStock,
          shortageToReasonable
        };
      })
      .sort((a, b) => {
        const rank = { emergency: 0, warning: 1, watch: 2, safe: 3 };
        const byRank = (rank[a.level] ?? 99) - (rank[b.level] ?? 99);
        if (byRank !== 0) return byRank;
        return Number(a.daysToDepletion || Number.POSITIVE_INFINITY) - Number(b.daysToDepletion || Number.POSITIVE_INFINITY);
      });

    const replacementAnalysisRows = effectiveReplacementRows
      .map((row) => {
        const equipmentId = String(row?.equipment_id || '').trim();
        const equipmentRef = equipmentById.get(equipmentId) || {};
        const pred = predictionByEquipment.get(equipmentId) || null;
        const activity = maintenanceActivityByEquipment.get(equipmentId) || { total: 0, recent: 0, openOverdue: 0 };
        const riskLevel = String(pred?.risk_level || '').toLowerCase();
        const nowYearLocal = new Date().getFullYear();
        const allocationYear = Number(equipmentRef?.allocation_year || nowYearLocal);
        const expectedLifeYears = Math.max(1, Number(equipmentRef?.expected_lifespan_years || 10));
        const ageYears = Math.max(0, nowYearLocal - allocationYear);
        const agePressure = Math.min(100, Math.round((ageYears / expectedLifeYears) * 100));
        const health = Math.max(0, Math.min(100, Number(equipmentRef?.condition_score ?? pred?.health_score ?? 75)));
        const confidencePct = Math.round(Number(row?.confidence_score ?? row?.confidence ?? 0.78) * 100);
        const repairCost = row?.repair_cost == null ? null : Number(row.repair_cost);
        const replacementCost = row?.replacement_cost == null ? null : Number(row.replacement_cost);
        const hasCost = Number.isFinite(repairCost) && Number.isFinite(replacementCost);
        const repairFailureDaysEstimate = pred?.average_interval_days
          ? Math.max(15, Math.round(Number(pred.average_interval_days || 0) * 0.75))
          : (health < 45 ? 30 : health < 65 ? 60 : 90);
        const usabilityLabel = health >= 80
          ? 'Có thể dùng ổn định dài hạn'
          : health >= 60
            ? 'Dùng được trung hạn, cần theo dõi định kỳ'
            : 'Chỉ nên dùng ngắn hạn sau sửa';

        const normalizedDecision = String(row?.decision || 'review').toLowerCase();
        const canRunAiDecision = Boolean(row?.has_inventory_data) && Boolean(row?.has_training_data) && Boolean(row?.has_replacement_analysis);
        const riskPressure = riskLevel === 'high' ? 90 : riskLevel === 'medium' ? 60 : 30;
        const reFailurePressure = repairFailureDaysEstimate <= 45 ? 90 : repairFailureDaysEstimate <= 75 ? 60 : 30;
        const maintenancePressure = Math.min(100, activity.recent * 25 + activity.openOverdue * 30);
        const healthPressure = Math.max(0, 100 - health);
        const replaceRiskScore = Math.round(
          (healthPressure * 0.28)
          + (riskPressure * 0.2)
          + (reFailurePressure * 0.22)
          + (agePressure * 0.16)
          + (maintenancePressure * 0.14)
        );
        const costAdvantageScore = hasCost
          ? (replacementCost <= 0 ? 100 : Math.max(0, Math.min(100, Math.round(((replacementCost - repairCost) / replacementCost) * 100 + 50))))
          : 50;
        const repairFeasibilityScore = Math.round((costAdvantageScore * 0.45) + ((100 - reFailurePressure) * 0.3) + (health * 0.25));

        let recommendedAction = normalizedDecision;
        if (!['replace', 'repair', 'review'].includes(recommendedAction)) {
          recommendedAction = 'review';
        }
        if (!canRunAiDecision) {
          recommendedAction = 'review';
        } else if (replaceRiskScore >= 72) {
          recommendedAction = 'replace';
        } else if (repairFeasibilityScore >= 68 && replaceRiskScore <= 56) {
          recommendedAction = 'repair';
        } else {
          recommendedAction = 'review';
        }

        if (canRunAiDecision && hasCost && repairCost < replacementCost && (replaceRiskScore >= 80 || reFailurePressure >= 90 || agePressure >= 95)) {
          recommendedAction = 'replace';
        }

        const decisionFactors = [];
        if (repairCost != null && replacementCost != null) {
          decisionFactors.push(`Chi phí sửa ${formatCurrencyVn(repairCost)} / thay ${formatCurrencyVn(replacementCost)}`);
        } else {
          decisionFactors.push('Thiếu dữ liệu chi phí thực tế');
        }
        decisionFactors.push(`Sức khỏe ${health}%`);
        decisionFactors.push(`Rủi ro AI ${riskLevel || 'chưa phân loại'}`);
        decisionFactors.push(`Tuổi đời ${ageYears}/${expectedLifeYears} năm`);
        decisionFactors.push(`Hư lại sau sửa ~${repairFailureDaysEstimate} ngày`);
        if (activity.recent > 0) {
          decisionFactors.push(`Tần suất bảo dưỡng 6 tháng: ${activity.recent} lần`);
        }

        const recommendationLabel = !canRunAiDecision
          ? 'Chưa đủ dữ liệu để AI kết luận (cần thêm Huấn luyện/Kho hoặc kết quả phân tích sửa-thay)'
          : recommendedAction === 'replace'
            ? 'Nên thay thế để giảm rủi ro vòng đời'
            : recommendedAction === 'repair'
              ? 'Có thể tiếp tục sửa chữa có kiểm soát'
              : 'Cần thẩm định thêm trước khi chốt';

        const costDelta = hasCost ? (replacementCost - repairCost) : null;

        return {
          ...row,
          equipment_id: equipmentId,
          equipment_name: row?.name || equipmentRef?.name || equipmentId || '--',
          serial_number: equipmentRef?.serial_number || '--',
          confidencePct,
          health,
          hasCost,
          repairCost,
          replacementCost,
          repairFailureDaysEstimate,
          usabilityLabel,
          recommendedAction,
          recommendationLabel,
          costDelta,
          replaceRiskScore,
          repairFeasibilityScore,
          decisionFactors,
          canRunAiDecision
        };
      })
      .sort((a, b) => {
        const rank = { replace: 0, review: 1, repair: 2 };
        const byRank = (rank[a.recommendedAction] ?? 99) - (rank[b.recommendedAction] ?? 99);
        if (byRank !== 0) return byRank;
        return Number(b.confidencePct || 0) - Number(a.confidencePct || 0);
      });

    const buildReplacementFinalizeItem = (analysisRow) => {
      const tone = analysisRow.recommendedAction === 'replace'
        ? 'danger'
        : analysisRow.recommendedAction === 'review'
          ? 'warning'
          : 'neutral';
      const reason = `${analysisRow.recommendationLabel}. ${analysisRow.hasCost ? `Chi phí sửa ${analysisRow.repairCost}, thay ${analysisRow.replacementCost}.` : 'Cần nhập chi phí để AI kết luận chắc chắn hơn.'} Sau sửa ước tính có thể hư lại sau khoảng ${analysisRow.repairFailureDaysEstimate} ngày.`;
      return {
        equipment: {
          equipment_id: analysisRow.equipment_id,
          name: analysisRow.equipment_name,
          serial_number: analysisRow.serial_number
        },
        row: {
          repair_cost: analysisRow.repairCost,
          replacement_cost: analysisRow.replacementCost
        },
        tone,
        confidence: analysisRow.confidencePct,
        reason: `${reason} Yếu tố chính: ${(analysisRow.decisionFactors || []).slice(0, 3).join(' | ')}`,
        costSource: analysisRow.hasCost ? 'Chi phí đã nhập thủ công' : 'Ước tính tạm, thiếu cost đầy đủ'
      };
    };

    const formatStockWorkflowCode = (workflowId, order = 1) => {
      const idText = String(workflowId || '').trim();
      const compact = idText.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (compact) {
        return `WF-${compact.slice(-8).padStart(8, '0')}`;
      }
      return `WF-${String(order).padStart(4, '0')}`;
    };

    const handleExportStockCsv = () => {
      const headers = ['Loai', 'TrangBi', 'SoLieu1', 'SoLieu2', 'Nguon'];
      const riskRows = displayStockAlerts.slice(0, 20).map((row) => [
        'Thieu_hut',
        row.name || '--',
        Number(row.current_quantity || 0),
        Number(row.estimated_shortage || row.shortage || 0),
        stockSourceLabel
      ]);
      const reorderRows = reorder.slice(0, 20).map((row) => [
        'Nhap_hang',
        row.name || '--',
        Number(row.recommended_order_qty || 0),
        row.suggested_order_before_date || '--',
        stockSourceLabel
      ]);
      const replaceRows = replacementUrgentRows.slice(0, 20).map((row) => [
        'Thay_the',
        row.name || '--',
        row.repair_cost == null ? '--' : Number(row.repair_cost || 0),
        row.replacement_cost == null ? '--' : Number(row.replacement_cost || 0),
        stockSourceLabel
      ]);
      const csv = [headers, ...riskRows, ...reorderRows, ...replaceRows]
        .map((row) => row.map(csvCell).join(','))
        .join('\n');
      downloadBlobFile(csv, 'text/csv;charset=utf-8;', `ton-kho-thay-the-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.csv`);
    };

    const refreshStockWorkflows = async () => {
      const refreshed = await api.ai.listStockWorkflows({ limit: 200 }).catch(() => ({ items: [] }));
      setStockWorkflows(toArray(refreshed?.items || refreshed).filter((item) => item && typeof item === 'object'));
    };

    const handleCreateSingleStockWorkflow = async (row, mode, options = {}) => {
      const type = mode === 'shortage' ? 'shortage_request' : 'replacement_request';
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId) {
        return {
          ok: false,
          reason: 'Không tìm thấy mã trang bị để tạo tác vụ.'
        };
      }
      if (hasDuplicateOpenStockWorkflow(openWorkflowMap, equipmentId, type)) {
        return {
          ok: false,
          duplicate: true,
          reason: 'Đã có tác vụ đang mở',
          action: findOpenWorkflow(equipmentId, type)
        };
      }

      const payload = buildSingleStockWorkflowPayload({ ...row, equipment_id: equipmentId }, mode, {
        source: forecastSource,
        stockSourceLabel
      });

      try {
        const created = await api.ai.createStockWorkflow(payload);
        const createdWorkflowId = String(created?.workflow_id || created?.item?.workflow_id || '').trim();
        if (!options?.silent) {
          setStockBatchCreated([
            {
              name: row?.name || equipmentById.get(equipmentId)?.name || equipmentId,
              metric1: mode === 'shortage'
                ? `Thiếu hụt ${Number(row?.estimated_shortage || row?.shortage || row?.shortage_next_period || 0)}`
                : `Sửa ${row?.repair_cost == null ? '--' : Number(row.repair_cost || 0)}`,
              metric2: createdWorkflowId ? `Mã ${formatStockWorkflowCode(createdWorkflowId, 1)}` : 'Đã tạo thành công',
              ok: true,
              reason: 'Đã tạo tác vụ'
            }
          ]);
          setStockActionMessage(mode === 'shortage' ? 'Đã tạo phiếu đề nghị nhập kho.' : 'Đã tạo phiếu đề nghị thay thế.');
        }
        await refreshStockWorkflows();
        return { ok: true, created };
      } catch (error) {
        if (Number(error?.status) === 409) {
          return { ok: false, duplicate: true, reason: 'Đã có tác vụ đang mở' };
        }
        return { ok: false, reason: error?.message || 'Không thể tạo tác vụ' };
      }
    };

    const handleCreateStockBatch = async (mode) => {
      const rows = mode === 'shortage' ? stockRisks.slice(0, 3) : replacementUrgentRows.slice(0, 3);
      if (!rows.length) {
        setStockActionMessage(mode === 'shortage' ? 'Không có cảnh báo thiếu hụt để xử lý.' : 'Không có đề xuất thay thế khẩn cấp đạt ngưỡng tin cậy.');
        return;
      }

      setStockActionLoadingKey(mode);
      setStockActionMessage('');
      setStockBatchCreated([]);
      try {
        const results = await Promise.all(rows.map((row) => handleCreateSingleStockWorkflow(row, mode, { silent: true })));
        const createdRows = rows.map((row, idx) => ({
          name: row.name || 'Trang bị',
          metric1: mode === 'shortage'
            ? `Thiếu hụt ${Number(row.estimated_shortage || row.shortage || row.shortage_next_period || 0)}`
            : `Sửa ${row.repair_cost == null ? '--' : Number(row.repair_cost || 0)}`,
          metric2: mode === 'shortage'
            ? `Tồn ${Number(row.current_quantity || 0)}`
            : `Mới ${row.replacement_cost == null ? '--' : Number(row.replacement_cost || 0)}`,
          ok: Boolean(results[idx]?.ok),
          reason: results[idx]?.ok ? 'Đã tạo tác vụ' : (results[idx]?.reason || 'Không thể tạo tác vụ')
        }));

        const duplicateCount = results.filter((x) => x?.duplicate).length;
        const createdCount = results.filter((x) => x?.ok).length;
        const failedCount = rows.length - createdCount - duplicateCount;

        setStockBatchCreated(createdRows);
        setStockActionMessage(
          `${mode === 'shortage' ? 'Phiếu nhập kho' : 'Phiếu thay thế'}: tạo mới ${createdCount}, trùng ${duplicateCount}, lỗi ${failedCount}.`
        );

        await refreshStockWorkflows();
      } catch (error) {
        setStockActionMessage('Không thể tạo tác vụ tồn kho/thay thế.');
      } finally {
        setStockActionLoadingKey('');
      }
    };

    const nextStockWorkflowActions = {
      draft: [{ status: 'pending_approval', label: 'Trình duyệt' }],
      pending_approval: [{ status: 'approved', label: 'Phê duyệt' }],
      approved: [{ status: 'in_progress', label: 'Bắt đầu xử lý' }],
      in_progress: [{ status: 'completed', label: 'Xác nhận hoàn tất' }],
      completed: [{ status: 'closed', label: 'Đóng hồ sơ' }]
    };

    const handleDismissStockFeedback = () => {
      setStockActionMessage('');
      setStockBatchCreated([]);
    };

    const stockWorkflowRowsByEquipment = Array.from(
      stockWorkflows.reduce((acc, row) => {
        const equipmentId = String(row?.equipment_id || '').trim();
        if (!equipmentId) return acc;
        const existing = acc.get(equipmentId);
        const currentTs = new Date(row?.updated_at || row?.created_at || 0).getTime();
        const existingTs = existing ? new Date(existing?.updated_at || existing?.created_at || 0).getTime() : -1;
        if (!existing || currentTs > existingTs) {
          acc.set(equipmentId, row);
        }
        return acc;
      }, new Map()).values()
    )
      .sort((a, b) => new Date(b?.updated_at || b?.created_at || 0) - new Date(a?.updated_at || a?.created_at || 0))
      .map((row, idx) => {
        const equipmentId = String(row?.equipment_id || '').trim();
        const eq = equipmentById.get(equipmentId);
        return {
          ...row,
          displayCode: formatStockWorkflowCode(row?.workflow_id, idx + 1),
          displayEquipment: `${eq?.name || equipmentId} (${formatReadableCode('TB', equipmentId, equipmentId || '--')})`
        };
      });

    const flowItems = [
      {
        id: 'overview',
        label: 'Dự đoán hỏng hóc & Điều phối bảo dưỡng',
        desc: 'Toàn bộ trạng thái dự đoán và theo dõi lịch bảo dưỡng',
        icon: Icons.dashboard
      },
      {
        id: 'demand',
        label: 'Xu hướng & Nhu cầu',
        desc: 'AI phân tích mức sử dụng và nhu cầu theo kỳ',
        icon: Icons.trendUp
      },
      {
        id: 'stock',
        label: 'Tồn kho & Thay thế',
        desc: 'Phát hiện thiếu hụt, gợi ý bổ sung/thay thế',
        icon: Icons.alert
      },
      {
        id: 'maintenance-history',
        label: 'Lịch sử bảo dưỡng/sửa chữa',
        desc: 'Lưu trữ các trang bị đã thực hiện bảo dưỡng/sửa chữa',
        icon: Icons.history
      }
    ];

    const completedMaintenanceRows = maintenanceSchedules
      .filter((row) => String(row?.status || '').toLowerCase() === 'completed')
      .map((row) => {
        const eq = equipment.find((item) => item.equipment_id === row?.equipment_id) || row?.equipment || null;
        const rowMeta = row?.meta || row?.reason_meta || {};
        return {
          schedule_id: row?.schedule_id,
          equipment_id: row?.equipment_id,
          equipment_name: eq?.name || row?.equipment_name || row?.equipment_id || 'Trang bị chưa rõ',
          serial_number: eq?.serial_number || row?.serial_number || '--',
          maintenance_type: row?.maintenance_type || 'Định kỳ',
          technician: row?.technician || rowMeta?.recommended_technician || '--',
          completed_date: row?.completed_date || row?.updated_at || row?.scheduled_date,
          actual_cost: row?.actual_cost,
          estimated_cost: row?.estimated_cost,
          result_label: row?.result_label || row?.status_after || 'Đã hoàn tất',
          note: row?.note || '',
          next_due_date: row?.next_due_date || rowMeta?.next_due_date || null,
          next_maintenance_due: row?.next_maintenance_due || row?.next_due_date || rowMeta?.next_due_date || eq?.next_maintenance_due || null,
          status_after: row?.status_after || rowMeta?.status_after || null,
          material_cost: row?.material_cost ?? rowMeta?.material_cost,
          labor_cost: row?.labor_cost ?? rowMeta?.labor_cost,
          other_cost: row?.other_cost ?? rowMeta?.other_cost,
          actual_cost_source: row?.actual_cost_source || rowMeta?.actual_cost_source || null,
          completed_by: row?.completed_by || rowMeta?.completed_by || row?.updated_by || null,
          executing_unit: row?.executing_unit || rowMeta?.executing_unit || rowMeta?.unit_name || null,
          condition_score_after: row?.condition_score_after ?? rowMeta?.condition_score_after ?? null,
          source: row?.source || rowMeta?.source || null,
          equipment: eq
        };
      })
      .sort((a, b) => new Date(b.completed_date || 0) - new Date(a.completed_date || 0));

    const maintenanceHistoryRows = completedMaintenanceRows.filter((row) => {
      if (hiddenMaintenanceHistoryIds.includes(String(row.schedule_id || ''))) {
        return false;
      }
      const q = String(searchQuery || '').trim().toLowerCase();
      if (!q) return true;
      return String(row.equipment_name || '').toLowerCase().includes(q)
        || String(row.serial_number || '').toLowerCase().includes(q)
        || String(row.equipment_id || '').toLowerCase().includes(q)
        || String(row.maintenance_type || '').toLowerCase().includes(q);
    });

    return (
      <div className="aim-predict-layout aim-flow">
        <div className="aim-flow__switch">
          {flowItems.map((flow) => (
            <button
              key={flow.id}
              className={`aim-flow__tab ${predictFlow === flow.id ? 'active' : ''}`}
              onClick={() => {
                setPredictFlow(flow.id);
                if (flow.id === 'demand') {
                  setShowDemandFilters(false);
                }
              }}
            >
              <span className="aim-flow__icon">{flow.icon}</span>
              <div className="aim-flow__meta">
                <div className="aim-flow__title-row">
                  <span className="aim-flow__title">{flow.label}</span>
                </div>
              </div>
            </button>
          ))}
        </div>

        {predictFlow === 'overview' && renderPredictFlowOverviewUnified(analysisSourceData, forecastSource)}

        {predictFlow === 'demand' && (
          <DemandFlowPane
            hasActiveSourceData={hasActiveSourceData}
            forecastLoading={forecastLoading}
            forecastSource={forecastSource}
            showDemandFilters={showDemandFilters}
            setShowDemandFilters={setShowDemandFilters}
            demandPeriod={demandPeriod}
            setDemandPeriod={setDemandPeriod}
            demandGroupBy={demandGroupBy}
            setDemandGroupBy={setDemandGroupBy}
            demandCategory={demandCategory}
            setDemandCategory={setDemandCategory}
            demandCategoryOptions={demandCategoryOptions}
            demandScenarioFactor={demandScenarioFactor}
            setDemandScenarioFactor={setDemandScenarioFactor}
            demandPriorityRows={demandPriorityRows}
            demandScenarioRows={demandScenarioRows}
            chartPastRows={chartPastRows}
            chartFutureRows={chartFutureRows}
            chartPastMax={chartPastMax}
            chartFutureMax={chartFutureMax}
            demandTotalAdjusted={demandTotalAdjusted}
            demandTotalShortage={demandTotalShortage}
            demandGrowthPct={demandGrowthPct}
            demandCriticalCount={demandCriticalCount}
            demandActionLoadingKey={demandActionLoadingKey}
            demandActionMessage={demandActionMessage}
            demandAutoAlertHint={demandAutoAlertHint}
            demandBatchCreated={demandBatchCreated}
            demandSourceLabel={demandSourceLabel}
            demandMeta={demandMeta}
            demandHighlights={demandLive.highlights || {}}
            demandSmartAnalysis={Array.isArray(demandLive.smart_analysis) ? demandLive.smart_analysis : []}
            demandByCategoryStats={demandByCategoryStats}
            demandByUnitStats={Array.isArray(demandLive.by_unit) ? demandLive.by_unit : []}
            demandUnitRows={unitRows}
            lifecycleRows={predictions
              .map((pred) => ({
                ...pred,
                days_until: getDaysUntil(pred?.predicted_date)
              }))
              .filter((pred) => pred.days_until != null)
              .sort((a, b) => Number(a.days_until || 9999) - Number(b.days_until || 9999))
              .slice(0, 6)}
            workflowActions={workflowActions}
            demandEffectiveness={demandEffectiveness}
            onAnalyze={handleAnalyzeForecast}
            onCreateBatch={() => handleCreateDemandBatchPlan(demandPriorityRows, demandSourceLabel)}
            onCreateSingle={(row, adjustedUsage) => handleCreateDemandNotification(row, adjustedUsage, demandSourceLabel)}
            onWorkflowStatusChange={handleDemandWorkflowStatusChange}
            onDismissFeedback={handleDismissDemandFeedback}
            onExportCsv={handleExportDemandCsv}
          />
        )}

        {predictFlow === 'stock' && (
          <div className="aim-flow__pane aim-flow__pane--stock">
            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.cpu} Tồn kho & Thay thế - Điều phối nghiệp vụ</h3></div>
              <div className="aim-panel__body">
                <div className="aim-stock-business__kpis">
                  <div className="aim-stock-business__kpi"><small>Khẩn cấp</small><strong>{stockRisks.filter((row) => String(row.alert_level || '').toLowerCase() === 'emergency').length}</strong></div>
                  <div className="aim-stock-business__kpi"><small>Cần nhập hàng</small><strong>{reorder.length}</strong></div>
                  <div className="aim-stock-business__kpi"><small>Đề xuất thay</small><strong>{replacementUrgentRows.length}</strong></div>
                  <div className="aim-stock-business__kpi"><small>Tác vụ đang mở</small><strong>{stockWorkflowOpenCount}</strong></div>
                </div>

                <div className="aim-stock-business__actions">
                  <button
                    className="aim-btn aim-btn--primary aim-btn--sm aim-stock-business__action-main"
                    onClick={() => handleCreateStockBatch('shortage')}
                    disabled={stockActionLoadingKey === 'shortage'}
                  >
                    {stockActionLoadingKey === 'shortage' ? 'Đang tạo...' : 'Tạo phiếu nhập kho 3 ưu tiên đầu'}
                  </button>
                  <button
                    className="aim-btn aim-btn--ghost aim-btn--sm aim-stock-business__action-main"
                    onClick={() => handleCreateStockBatch('replace')}
                    disabled={stockActionLoadingKey === 'replace'}
                  >
                    {stockActionLoadingKey === 'replace' ? 'Đang tạo...' : 'Tạo phiếu thay thế 3 ưu tiên đầu'}
                  </button>
                  {(stockActionMessage || stockBatchCreated.length > 0) && (
                    <button className="aim-btn aim-btn--ghost aim-btn--sm" onClick={handleDismissStockFeedback}>
                      Đóng kết quả
                    </button>
                  )}
                  <button className="aim-btn aim-btn--outline aim-btn--sm aim-stock-business__csv-btn aim-stock-business__action-main" onClick={handleExportStockCsv}>
                    {Icons.fileSpreadsheet} Xuất CSV tồn kho & thay thế
                  </button>
                </div>

                {stockActionMessage && <div className="aim-stock-business__message">{stockActionMessage}</div>}

                {replacementCostMessage && <div className="aim-stock-business__message">{replacementCostMessage}</div>}

                {stockBatchCreated.length > 0 && (
                  <div className="aim-stock-business__results">
                    {stockBatchCreated.map((row) => (
                      <div key={`${row.name}-${row.metric1}`} className={`aim-stock-business__result-item ${row.ok ? 'ok' : 'error'}`}>
                        <strong>{row.name}</strong>
                        <span>{row.metric1}</span>
                        <span>{row.metric2}</span>
                        <span>{row.ok ? 'Đã tạo tác vụ' : `Thất bại: ${row.reason || '--'}`}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="aim-stock-business__safe-kpi">
                  <span>An toàn (không cần xử lý): <strong>{stockSafeCount}</strong></span>
                  <span>Tổng cảnh báo khả dụng: <strong>{displayStockAlerts.length}</strong></span>
                </div>
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.box} Theo dõi tồn kho & mức tồn hợp lý</h3></div>
              <div className="aim-panel__body">
                <div className="aim-predict__history-table-wrap aim-stock-table-wrap aim-stock-table-wrap--monitor" style={{ boxShadow: 'none', border: 'none' }}>
                  <table className="aim-ptable">
                    <thead>
                      <tr>
                        <th>Trang bị</th>
                        <th>Tồn hiện có</th>
                        <th>Mức cảnh báo</th>
                        <th>Sắp cạn sau</th>
                        <th>Nhu cầu kỳ tới</th>
                        <th>Tồn khuyến nghị</th>
                        <th>Cần bổ sung</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockMonitorRows.slice(0, 20).map((row) => {
                        const levelLabel = row.level === 'emergency' ? 'Khẩn cấp' : row.level === 'warning' ? 'Cảnh báo' : row.level === 'watch' ? 'Theo dõi' : 'An toàn';
                        const daysText = Number.isFinite(row.daysToDepletion)
                          ? `${Math.max(0, Math.round(row.daysToDepletion))} ngày`
                          : '--';
                        return (
                          <tr key={`stock-monitor-${row.equipment_id}`}>
                            <td>{row.name}</td>
                            <td><strong>{row.currentQty}</strong></td>
                            <td>
                              <span className={`aim-stock-level-badge ${row.level === 'safe' ? 'aim-stock-level-badge--safe' : `aim-stock-level-badge--${row.level}`}`}>
                                {levelLabel}
                              </span>
                            </td>
                            <td>{daysText}</td>
                            <td>{row.demandNext}</td>
                            <td>{row.reasonableStock}</td>
                            <td>{row.shortageToReasonable}</td>
                          </tr>
                        );
                      })}
                      {stockMonitorRows.length === 0 && <tr><td colSpan="7" className="aim-ptable__empty">Chưa có dữ liệu tồn kho chi tiết để theo dõi.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <p className="aim-stock-business__hint">
                  Mức tồn khuyến nghị = nhu cầu kỳ tới + biên an toàn vận hành. Nếu "Cần bổ sung" {'>'} 0, hệ thống nên tạo phiếu nhập kho để tránh gián đoạn.
                </p>
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.alert} Cảnh báo tồn kho cần xử lý</h3></div>
              <div className="aim-panel__body">
                <div className="aim-predict__history-table-wrap aim-stock-table-wrap aim-stock-table-wrap--risk" style={{ boxShadow: 'none', border: 'none' }}>
                  <table className="aim-ptable">
                    <thead>
                      <tr>
                        <th>Trang bị</th>
                        <th>Mức cảnh báo</th>
                        <th>Nguồn dữ liệu</th>
                        <th>Độ tin cậy</th>
                        <th>Lý do AI</th>
                        <th>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockRisks.map((row) => {
                        const level = String(row.alert_level || 'watch').toLowerCase();
                        const levelLabel = level === 'emergency' ? 'Khẩn cấp' : level === 'warning' ? 'Cảnh báo' : 'Theo dõi';
                        const confidencePct = Math.round(Number(row.confidence_score || 0) * 100);
                        const loadingKey = `single-shortage-${row.equipment_id}`;
                        const hasOpen = hasDuplicateOpenStockWorkflow(openWorkflowMap, row?.equipment_id, 'shortage_request');
                        return (
                          <tr key={`risk-${row.equipment_id}`}>
                            <td>{row.name}</td>
                            <td><span className={`aim-stock-level-badge aim-stock-level-badge--${level}`}>{levelLabel}</span></td>
                            <td>{stockSourceLabel} · {displayDataQualityFlag(row.data_quality_flag)}</td>
                            <td>{confidencePct}%</td>
                            <td>{displayStockReasonCodes(row.reason_codes)}</td>
                            <td>
                              <button
                                className="aim-btn aim-btn--ghost aim-btn--xs"
                                title={hasOpen ? 'Đã có tác vụ đang mở' : 'Tạo phiếu theo đúng dòng dữ liệu này'}
                                disabled={hasOpen || stockActionLoadingKey === loadingKey}
                                onClick={async () => {
                                  setStockActionLoadingKey(loadingKey);
                                  const result = await handleCreateSingleStockWorkflow(row, 'shortage');
                                  if (!result?.ok) {
                                    setStockActionMessage(result?.reason || 'Không thể tạo tác vụ.');
                                  }
                                  setStockActionLoadingKey('');
                                }}
                              >
                                {stockActionLoadingKey === loadingKey ? 'Đang tạo...' : hasOpen ? 'Đã có tác vụ đang mở' : 'Tạo phiếu nhập kho'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {stockRisks.length === 0 && <tr><td colSpan="6" className="aim-ptable__empty">Không có cảnh báo tồn kho cần xử lý.</td></tr>}
                    </tbody>
                  </table>
                </div>
                {displayStockAlerts.length > stockRisks.length && (
                  <div className="aim-stock-business__footer-actions">
                    <button
                      className="aim-btn aim-btn--outline aim-btn--sm"
                      onClick={() => setStockAlertVisibleCount((prev) => prev + 10)}
                    >
                      Xem thêm
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.sparkles} Phân tích sửa/thay từ chi phí + vòng đời</h3></div>
              <div className="aim-panel__body">
                <p className="aim-stock-business__hint" style={{ marginBottom: 10 }}>
                  Chỉ hiển thị thiết bị được luồng Hỏng hóc & Bảo trì đưa sang để nhập chi phí và chốt quyết định thực thi.
                </p>
                <p className="aim-stock-business__hint" style={{ marginBottom: 10 }}>
                  Danh sách này hiển thị theo cảnh báo bảo trì: {maintenanceWarningEquipmentList.length} trang bị.
                </p>
                <div className="aim-predict__history-table-wrap aim-stock-table-wrap aim-stock-table-wrap--analysis" style={{ boxShadow: 'none', border: 'none' }}>
                  <table className="aim-ptable">
                    <thead>
                      <tr>
                        <th>Trang bị</th>
                        <th>Sức khỏe</th>
                        <th>Chi phí sửa</th>
                        <th>Chi phí thay</th>
                        <th>Hư lại sau sửa (ước tính)</th>
                        <th>Khả năng dùng sau sửa</th>
                        <th>Độ tin cậy</th>
                        <th>Khuyến nghị tối ưu chi phí</th>
                        <th>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {replacementAnalysisRows.slice(0, 20).map((row) => {
                        const loadingKey = `single-replace-${row.equipment_id}`;
                        const hasOpen = hasDuplicateOpenStockWorkflow(openWorkflowMap, row.equipment_id, 'replacement_request');
                        const repairDraftValue = replacementCostDrafts[row.equipment_id]?.repair_cost;
                        const replacementDraftValue = replacementCostDrafts[row.equipment_id]?.replacement_cost;
                        const finalItem = buildReplacementFinalizeItem(row);
                        const sourceStatus = row.canRunAiDecision
                          ? 'Đủ dữ liệu AI'
                          : `Thiếu ${[
                            row.has_training_data ? null : 'Huấn luyện',
                            row.has_inventory_data ? null : 'Kho',
                            row.has_replacement_analysis ? null : 'Phân tích sửa-thay'
                          ].filter(Boolean).join(' + ')}`;
                        return (
                          <tr key={`replace-${row.equipment_id}`}>
                            <td>
                              <div style={{ display: 'grid', gap: 2 }}>
                                <strong>{row.equipment_name}</strong>
                                <small style={{ color: '#64748b' }}>{row.serial_number}</small>
                              </div>
                            </td>
                            <td>{Number.isFinite(Number(row.health)) ? `${row.health}%` : '--'}</td>
                            <td>
                              <input
                                className="aim-select aim-select--sm"
                                type="number"
                                min="0"
                                value={repairDraftValue ?? (row.repairCost ?? '')}
                                onChange={(e) => handleReplacementCostDraftChange(row.equipment_id, 'repair_cost', e.target.value)}
                                placeholder="Nhập chi phí sửa"
                              />
                            </td>
                            <td>
                              <input
                                className="aim-select aim-select--sm"
                                type="number"
                                min="0"
                                value={replacementDraftValue ?? (row.replacementCost ?? '')}
                                onChange={(e) => handleReplacementCostDraftChange(row.equipment_id, 'replacement_cost', e.target.value)}
                                placeholder="Nhập chi phí thay"
                              />
                            </td>
                            <td>{Number.isFinite(Number(row.repairFailureDaysEstimate)) ? `${row.repairFailureDaysEstimate} ngày` : '--'}</td>
                            <td>{row.usabilityLabel || '--'}</td>
                            <td>{row.confidencePct}%</td>
                            <td>
                              <div style={{ display: 'grid', gap: 2 }}>
                                <strong>{row.recommendationLabel}</strong>
                                <small style={{ color: row.canRunAiDecision ? '#166534' : '#b45309' }}>{sourceStatus}</small>
                                {row.hasCost && row.costDelta != null && (
                                  <small style={{ color: '#64748b' }}>
                                    Chênh lệch thay - sửa: {formatCurrencyVn(row.costDelta)}
                                  </small>
                                )}
                                <small style={{ color: '#64748b' }}>
                                  Điểm thay: {row.replaceRiskScore} · Điểm sửa: {row.repairFeasibilityScore}
                                </small>
                                {Array.isArray(row.decisionFactors) && row.decisionFactors.length > 0 && (
                                  <small style={{ color: '#64748b' }}>Yếu tố: {row.decisionFactors.slice(0, 2).join(' | ')}</small>
                                )}
                                {!row.hasCost && <small style={{ color: '#b45309' }}>Thiếu chi phí thực tế, kết luận chỉ mang tính tạm.</small>}
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'grid', gap: 6 }}>
                                <button
                                  className="aim-btn aim-btn--outline aim-btn--xs"
                                  disabled={savingReplacementCostId === row.equipment_id}
                                  onClick={() => handleSaveReplacementCosts(row)}
                                >
                                  {savingReplacementCostId === row.equipment_id ? 'Đang lưu chi phí...' : 'Lưu chi phí'}
                                </button>
                                {row.canRunAiDecision && row.recommendedAction === 'replace' && (
                                  <button
                                    className="aim-btn aim-btn--ghost aim-btn--xs"
                                    title={hasOpen ? 'Đã có tác vụ thay thế đang mở' : 'Tạo tác vụ thay thế theo phân tích AI'}
                                    disabled={hasOpen || stockActionLoadingKey === loadingKey}
                                    onClick={async () => {
                                      setStockActionLoadingKey(loadingKey);
                                      const result = await handleCreateSingleStockWorkflow(row, 'replace');
                                      if (!result?.ok) {
                                        setStockActionMessage(result?.reason || 'Không thể tạo tác vụ.');
                                      }
                                      setStockActionLoadingKey('');
                                    }}
                                  >
                                    {stockActionLoadingKey === loadingKey ? 'Đang tạo...' : hasOpen ? 'Đã có tác vụ đang mở' : 'Tạo phiếu thay thế'}
                                  </button>
                                )}
                                <button
                                  className="aim-btn aim-btn--primary aim-btn--xs"
                                  onClick={() => handleFinalizeReplacementDecision(finalItem)}
                                  disabled={!row.canRunAiDecision}
                                >
                                  Chốt quyết định cho luồng bảo trì
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {replacementAnalysisRows.length === 0 && (
                        <tr>
                          <td colSpan="10" className="aim-ptable__empty">
                            Chưa có cảnh báo từ luồng Hỏng hóc & Bảo trì để đưa sang phân tích sửa/thay.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {replacementWatchRows.length > 0 && (
                  <div className="aim-an2__forecast-alert" style={{ marginTop: 10 }}>
                    Có {replacementWatchRows.length} bản ghi đang ở diện theo dõi/đánh giá tạm thời, không đẩy vào luồng khẩn cấp.
                  </div>
                )}
                <p className="aim-stock-business__hint" style={{ marginTop: 10 }}>
                  Khi bấm "Chốt quyết định cho luồng bảo trì", hệ thống sẽ ghi quyết định AI và đồng bộ sang luồng Cảnh báo bảo dưỡng&Bảo trì để đội vận hành xử lý tiếp (tiếp tục sửa hay thay thế).
                </p>
              </div>
            </div>

            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.calendar} Tác vụ & phê duyệt</h3></div>
              <div className="aim-panel__body">
                <p className="aim-stock-business__hint" style={{ marginBottom: 10 }}>
                  Bảng này theo dõi 1 tác vụ mới nhất trên mỗi trang bị để biết đang ở bước phê duyệt nào và xử lý tiếp ra sao.
                </p>
                <div className="aim-predict__history-table-wrap aim-stock-table-wrap aim-stock-table-wrap--workflow" style={{ boxShadow: 'none', border: 'none' }}>
                  <table className="aim-ptable">
                    <thead>
                      <tr>
                        <th>Mã tác vụ</th>
                        <th>Trang bị</th>
                        <th>Trạng thái</th>
                        <th>Loại</th>
                        <th>Ưu tiên</th>
                        <th>Độ tin cậy</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockWorkflowRowsByEquipment.slice(0, 12).map((row) => {
                        const statusKey = String(row?.status || '').toLowerCase();
                        const actions = nextStockWorkflowActions[statusKey] || [];
                        const confidencePct = row?.confidence_score != null ? Math.round(Number(row.confidence_score || 0) * 100) : null;
                        return (
                          <tr key={`wf-${row.workflow_id}`}>
                            <td>{row.displayCode}</td>
                            <td>{row.displayEquipment}</td>
                            <td>
                              <span className={`aim-risk-badge aim-risk-badge--sm aim-stock-status-badge--${statusKey}`}>{stockWorkflowStatusMap[statusKey] || row.status}</span>
                            </td>
                            <td>{row.type === 'shortage_request' ? 'Phiếu nhập kho' : 'Phiếu thay thế'}</td>
                            <td>{String(row?.priority || '--').toUpperCase()}</td>
                            <td>{confidencePct == null ? '--' : `${confidencePct}%`}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {actions.map((action) => {
                                  const loadingKey = `wf-${row.workflow_id}-${action.status}`;
                                  return (
                                    <button
                                      key={`${row.workflow_id}-${action.status}`}
                                      className="aim-btn aim-btn--ghost aim-btn--xs"
                                      disabled={stockActionLoadingKey === loadingKey}
                                      onClick={() => handleStockWorkflowStatusAction(row, action.status)}
                                    >
                                      {stockActionLoadingKey === loadingKey ? 'Đang xử lý...' : action.label}
                                    </button>
                                  );
                                })}
                                {actions.length === 0 && <span style={{ color: '#64748b', fontSize: 12 }}>Không còn thao tác</span>}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {stockWorkflowRowsByEquipment.length === 0 && <tr><td colSpan="7" className="aim-ptable__empty">Chưa có tác vụ tồn kho/thay thế.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {predictFlow === 'maintenance-history' && (
          <div className="aim-flow__pane">
            <div className="aim-panel">
              <div className="aim-panel__header"><h3>{Icons.history} Lịch sử bảo dưỡng/sửa chữa</h3></div>
              <div className="aim-panel__body">
                <div className="aim-maint-history-v2__summary">
                  <div className="aim-maint-history-v2__summary-item">
                    <small>Tổng bản ghi hoàn tất</small>
                    <strong>{completedMaintenanceRows.length}</strong>
                  </div>
                  <div className="aim-maint-history-v2__summary-item">
                    <small>Hiển thị theo tìm kiếm</small>
                    <strong>{maintenanceHistoryRows.length}</strong>
                  </div>
                  <div className="aim-maint-history-v2__summary-item">
                    <small>Tỷ lệ hiển thị</small>
                    <strong>
                      {completedMaintenanceRows.length > 0
                        ? `${Math.round((maintenanceHistoryRows.length / completedMaintenanceRows.length) * 100)}%`
                        : '0%'}
                    </strong>
                  </div>
                </div>

                <div className="aim-search-box aim-maint-history-v2__search">
                  <span className="aim-search-box__icon">{Icons.search}</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên trang bị, serial, mã trang bị hoặc loại bảo dưỡng..."
                  />
                </div>

                <div className="aim-predict__history-table-wrap aim-maint-history-v2__table-wrap">
                  <table className="aim-ptable aim-maint-history-v2__table">
                    <thead>
                      <tr>
                        <th>STT</th>
                        <th>Trang bị</th>
                        <th>Loại bảo dưỡng</th>
                        <th>Ngày hoàn tất</th>
                        <th className="aim-maint-history-v2__th-technician">Kỹ thuật viên</th>
                        <th>Chi phí thực tế</th>
                        <th>Chi phí dự kiến</th>
                        <th className="aim-maint-history-v2__th-result">Kết quả</th>
                        <th>Ghi chú</th>
                        <th className="aim-maint-history-v2__th-actions">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {maintenanceHistoryRows.slice(0, 50).map((row, index) => (
                        <tr key={row.schedule_id}>
                          <td>{index + 1}</td>
                          <td>
                            <div className="aim-maint-history-v2__equip">
                              <strong>{row.equipment_name || '--'}</strong>
                              <small>{row.serial_number || '--'} · {row.equipment_id || '--'}</small>
                            </div>
                          </td>
                          <td>
                            <span className="aim-maint-history-v2__chip">{row.maintenance_type}</span>
                          </td>
                          <td>{row.completed_date ? formatDate(row.completed_date) : '--'}</td>
                          <td className="aim-maint-history-v2__td-technician">{row.technician || '--'}</td>
                          <td><strong>{formatCurrencyVn(row.actual_cost)}</strong></td>
                          <td>{formatCurrencyVn(row.estimated_cost)}</td>
                          <td className="aim-maint-history-v2__td-result"><span className="aim-maint-history-v2__status">{row.result_label || 'Đã hoàn tất'}</span></td>
                          <td className="aim-maint-history-v2__note-cell">{row.note || 'Không có ghi chú bổ sung.'}</td>
                          <td className="aim-maint-history-v2__td-actions">
                            <div className="aim-maint-history-v2__actions">
                              <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => openPredictionDetail(null, row.equipment, { maintenanceRecord: row })}>
                                {Icons.search} Chi tiết
                              </button>
                              <button className="aim-btn aim-btn--outline aim-btn--xs" onClick={() => setPredictFlow('stock')}>
                                {Icons.box} Mở tồn kho
                              </button>
                              <button
                                className="aim-btn aim-btn--danger-outline aim-btn--xs aim-maint-history-v2__btn-delete"
                                onClick={() => {
                                  const scheduleId = String(row.schedule_id || '').trim();
                                  if (!scheduleId) return;
                                  setHiddenMaintenanceHistoryIds((prev) => (prev.includes(scheduleId) ? prev : [...prev, scheduleId]));
                                }}
                              >
                                {Icons.trash} Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {maintenanceHistoryRows.length === 0 && (
                        <tr>
                          <td colSpan="10" className="aim-ptable__empty">Chưa có bản ghi bảo dưỡng/sửa chữa đã hoàn tất theo điều kiện hiện tại.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // RENDER ALERTS
  // ==========================================
  const renderAlerts = () => {
    const dangerAlerts = alerts.filter(a => a.type === 'danger');
    const warningAlerts = alerts.filter(a => a.type === 'warning');
    const infoAlerts = alerts.filter(a => a.type === 'info');
    const resolvedCount = predictions.filter(p => p.status === 'resolved').length;

    // Filter alerts
    let filteredAlerts = [...alerts];
    if (alertFilterSeverity) {
      filteredAlerts = filteredAlerts.filter(a => a.type === alertFilterSeverity);
    }
    if (alertFilterCategory) {
      filteredAlerts = filteredAlerts.filter(a => a.equipment?.category === alertFilterCategory);
    }

    // Pagination
    const ALERTS_PER_PAGE = 6;
    const totalAlertPages = Math.ceil(filteredAlerts.length / ALERTS_PER_PAGE) || 1;
    const pagedAlerts = filteredAlerts.slice((alertPage - 1) * ALERTS_PER_PAGE, alertPage * ALERTS_PER_PAGE);

    // High-risk equipment for sidebar
    const getRiskPriority = (riskLevel) => {
      const normalized = String(riskLevel || '').trim().toLowerCase();
      if (normalized === 'cao' || normalized === 'high') return 3;
      if (normalized === 'trung bình' || normalized === 'medium') return 2;
      if (normalized === 'thấp' || normalized === 'low') return 1;
      return 0;
    };

    const predictionCandidates = predictions
      .map((p) => {
        const eq = equipment.find((e) => e.equipment_id === p.equipment_id);
        const health = Number(eq?.condition_score ?? p?.condition_score ?? 55);
        const daysLeft = getDaysUntil(p.predicted_date);
        return {
          ...p,
          eq,
          health,
          daysLeft,
          riskPriority: getRiskPriority(p.risk_level)
        };
      })
      .filter((item) => item.eq || item.equipment_name);

    const dangerEquipment = predictionCandidates
      .filter((item) => item.riskPriority >= 2 || item.health <= 60 || (item.daysLeft !== null && item.daysLeft <= 7))
      .sort((a, b) => {
        if (b.riskPriority !== a.riskPriority) return b.riskPriority - a.riskPriority;
        if (a.health !== b.health) return a.health - b.health;
        if (a.daysLeft == null && b.daysLeft == null) return 0;
        if (a.daysLeft == null) return 1;
        if (b.daysLeft == null) return -1;
        return a.daysLeft - b.daysLeft;
      })
      .slice(0, 4);

    const fallbackDangerEquipment = alerts
      .filter((alert) => alert.type === 'danger' || alert.type === 'warning')
      .map((alert) => {
        const pred = alert.prediction || {};
        const eq = alert.equipment || equipment.find((e) => e.equipment_id === pred.equipment_id);
        return {
          ...pred,
          eq,
          health: Number(eq?.condition_score ?? 55),
          daysLeft: getDaysUntil(pred.predicted_date),
          riskPriority: getRiskPriority(pred.risk_level)
        };
      })
      .filter((item) => item.eq)
      .slice(0, 4);

    const dangerEquipmentSidebar = dangerEquipment.length > 0 ? dangerEquipment : fallbackDangerEquipment;

    // Abnormal alerts (upcoming < 3 days)
    const abnormalAlerts = predictionCandidates
      .filter((item) => {
        const isUrgentByDate = item.daysLeft !== null && item.daysLeft <= 7;
        const isUrgentByRisk = item.riskPriority >= 2;
        const isUrgentByHealth = item.health <= 55;
        const isPending = String(item.status || '').toLowerCase() !== 'resolved';
        return isPending && (isUrgentByDate || isUrgentByRisk || isUrgentByHealth);
      })
      .sort((a, b) => {
        if (a.daysLeft == null && b.daysLeft == null) return b.riskPriority - a.riskPriority;
        if (a.daysLeft == null) return 1;
        if (b.daysLeft == null) return -1;
        return a.daysLeft - b.daysLeft;
      })
      .slice(0, 3);

    const fallbackAbnormalAlerts = alerts
      .filter((alert) => alert.type === 'danger' || alert.type === 'warning')
      .map((alert) => {
        const pred = alert.prediction || {};
        const eq = alert.equipment || equipment.find((e) => e.equipment_id === pred.equipment_id);
        const daysLeft = getDaysUntil(pred.predicted_date);
        return {
          ...pred,
          eq,
          daysLeft,
          status: pred.status || 'pending',
          riskPriority: getRiskPriority(pred.risk_level)
        };
      })
      .filter((item) => item.eq)
      .slice(0, 3);

    const abnormalAlertsSidebar = abnormalAlerts.length > 0 ? abnormalAlerts : fallbackAbnormalAlerts;

    const handleExportAlertsCsv = () => {
      const headers = ['Trang_bi', 'Loai_canh_bao', 'Muc_do', 'Ngay_du_doan', 'Trang_thai'];
      const rows = filteredAlerts.map((alert) => {
        const pred = alert.prediction || {};
        const eq = alert.equipment || {};
        const severity = alert.type === 'danger' ? 'Nguy hiểm' : alert.type === 'warning' ? 'Cảnh báo' : 'Thông tin';
        const status = pred.status === 'resolved' ? 'Đã xử lý' : pred.status === 'dismissed' ? 'Bỏ qua' : 'Chờ xử lý';
        return [
          eq.name || pred.equipment_name || alert.title || '--',
          alert.title || '--',
          severity,
          pred.predicted_date ? formatDate(pred.predicted_date) : '--',
          status
        ];
      });
      const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
      downloadBlobFile(csv, 'text/csv;charset=utf-8;', `canh-bao-ai-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.csv`);
    };

    const handleResolveAbnormalTop = async () => {
      const pending = abnormalAlertsSidebar.filter((item) => item.prediction_id && item.status !== 'resolved');
      if (!pending.length) return;
      await Promise.allSettled(pending.map((item) => api.ai.updatePrediction(item.prediction_id, 'resolved')));
      await fetchData();
    };

    return (
      <div className="aim-predict-layout">
        {/* Toolbar */}
        <div className="aim-predict__toolbar">
          <div className="aim-search-box">
            <span className="aim-search-box__icon">{Icons.search}</span>
            <input type="text" placeholder={t('Tìm kiếm cảnh báo...')} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <select className="aim-select" value={alertFilterSeverity} onChange={e => { setAlertFilterSeverity(e.target.value); setAlertPage(1); }}>
            <option value="">{t('Tất Cả Mức Độ')}</option>
            <option value="danger">{t('Nguy hiểm')}</option>
            <option value="warning">{t('Cảnh báo')}</option>
            <option value="info">{t('Thông tin')}</option>
          </select>
          <select className="aim-select" value={alertFilterCategory} onChange={e => { setAlertFilterCategory(e.target.value); setAlertPage(1); }}>
            <option value="">{t('Tất Cả Loại')}</option>
            {CATEGORIES.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
          </select>
          <div className="aim-predict__toolbar-actions">
            <button className="aim-btn aim-btn--ghost aim-btn--sm" onClick={() => fetchData()}>
              {Icons.refresh} {t('Làm mới')}
            </button>
            <button className="aim-btn aim-btn--outline aim-btn--sm" onClick={handleExportAlertsCsv} disabled={!filteredAlerts.length}>
              {Icons.fileSpreadsheet} {t('Xuất CSV cảnh báo')}
            </button>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="aim-predict__two-col">
          {/* LEFT Main */}
          <div className="aim-predict__main">
            {/* Stat row */}
            <div className="aim-predict__stats aim-predict__stats--3col">
              <div className="aim-pstat aim-pstat--red">
                <div className="aim-pstat__icon aim-pstat__icon--red">{Icons.alert}</div>
                <div className="aim-pstat__body">
                  <div className="aim-pstat__label">{t('Tổng Cảnh Báo')}</div>
                  <div className="aim-pstat__value aim-pstat__value--red">{alerts.length}</div>
                </div>
              </div>
              <div className="aim-pstat aim-pstat--orange">
                <div className="aim-pstat__icon aim-pstat__icon--orange">{Icons.xCircle}</div>
                <div className="aim-pstat__body">
                  <div className="aim-pstat__label">{t('Nguy Hiểm')}</div>
                  <div className="aim-pstat__value" style={{ color: '#ef4444' }}>{dangerAlerts.length}</div>
                </div>
              </div>
              <div className="aim-pstat aim-pstat--green">
                <div className="aim-pstat__icon aim-pstat__icon--green">{Icons.checkCircle}</div>
                <div className="aim-pstat__body">
                  <div className="aim-pstat__label">{t('Đã Xử Lý')}</div>
                  <div className="aim-pstat__value" style={{ color: '#22c55e' }}>{resolvedCount}</div>
                </div>
              </div>
            </div>

            {/* Alert cards grid */}
            {pagedAlerts.length > 0 ? (
              <div className="aim-alert-grid">
                {pagedAlerts.map(alert => {
                  const pred = alert.prediction;
                  const eq = alert.equipment;
                  const health = eq?.condition_score || 70;
                  const severityMap = { danger: { label: t('Nguy hiểm'), cls: 'danger' }, warning: { label: t('Cảnh báo'), cls: 'warning' }, info: { label: t('Thông tin'), cls: 'info' } };
                  const sev = severityMap[alert.type] || severityMap.info;
                  return (
                    <div key={alert.id} className={`aim-alertcard aim-alertcard--${alert.type}`}>
                      <div className="aim-alertcard__header">
                        <div className="aim-alertcard__severity">
                          <span className={`aim-alertcard__badge aim-alertcard__badge--${sev.cls}`}>
                            {alert.type === 'danger' ? Icons.xCircle : alert.type === 'warning' ? Icons.alert : Icons.clock}
                            {sev.label}
                          </span>
                          <span className="aim-alertcard__time">{pred?.created_at ? formatDate(pred.created_at) : t('Hôm nay')}</span>
                        </div>
                      </div>
                      <h4 className="aim-alertcard__title">{alert.title}</h4>
                      <p className="aim-alertcard__msg">{normalizeAlertPresentationText(alert.message)}</p>
                      {eq && (
                        <div className="aim-alertcard__equip">
                          <div className="aim-alertcard__equip-icon">{Icons.equipment}</div>
                          <div className="aim-alertcard__equip-info">
                            <strong>{eq.name}</strong>
                            <small>{eq.serial_number} · {eq.category}</small>
                          </div>
                          <div className="aim-alertcard__health">
                            <div className="aim-alertcard__health-bar">
                              <div className="aim-alertcard__health-fill" style={{ width: `${health}%`, backgroundColor: getHealthColor(health) }} />
                            </div>
                            <span style={{ color: getHealthColor(health), fontSize: '0.75rem', fontWeight: 600 }}>{health}%</span>
                          </div>
                        </div>
                      )}
                      {pred && (
                        <div className="aim-alertcard__meta">
                          <span>{Icons.calendar} Dự đoán: <strong>{formatDate(pred.predicted_date)}</strong></span>
                          <span>{Icons.clock} Chu kỳ: <strong>{pred.average_interval_days} ngày</strong></span>
                        </div>
                      )}
                      <div className="aim-alertcard__actions">
                        {pred?.prediction_id && pred.status !== 'resolved' && (
                          <button className="aim-btn aim-btn--success aim-btn--sm" onClick={() => handleUpdatePredictionStatus(pred.prediction_id, 'resolved')}>
                            {Icons.checkCircle} {t('Đã xử lý')}
                          </button>
                        )}
                        <button className="aim-btn aim-btn--outline aim-btn--sm" onClick={() => openPredictionDetail(pred, eq)}>
                          {Icons.search} {t('Chi tiết')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="aim-empty-state">
                <div className="aim-empty-state__icon">{Icons.checkCircle}</div>
                <p>{t('Không có cảnh báo nào. Tất cả trang bị đều an toàn!')}</p>
              </div>
            )}

            {/* Pagination */}
            {totalAlertPages > 1 && (
              <div className="aim-pagination">
                <button className="aim-pagination__btn" disabled={alertPage <= 1} onClick={() => setAlertPage(p => p - 1)}>← {t('Trước')}</button>
                <span className="aim-pagination__info">{t('Trang')} {alertPage} / {totalAlertPages}</span>
                <button className="aim-pagination__btn" disabled={alertPage >= totalAlertPages} onClick={() => setAlertPage(p => p + 1)}>{t('Sau')} →</button>
              </div>
            )}

            {/* Compact summary table */}
            <div className="aim-predict__history">
              <h2 className="aim-predict__history-title">Tổng Hợp Cảnh Báo Theo Trạng Thái</h2>
              <div className="aim-predict__history-table-wrap">
                <table className="aim-ptable">
                  <thead>
                    <tr>
                      <th>Mức Độ</th>
                      <th>Số Lượng</th>
                      <th>Biểu Đồ</th>
                      <th>Trạng Thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span className="aim-alertcard__badge aim-alertcard__badge--danger" style={{ display: 'inline-flex' }}>{Icons.xCircle} Nguy hiểm</span></td>
                      <td><strong style={{ color: '#ef4444' }}>{dangerAlerts.length}</strong></td>
                      <td>
                        <div className="aim-ptable__wear">
                          <div className="aim-ptable__wear-bar">
                            <div style={{ width: `${alerts.length > 0 ? (dangerAlerts.length / alerts.length) * 100 : 0}%`, backgroundColor: '#ef4444' }} />
                          </div>
                        </div>
                      </td>
                      <td><span className="aim-ptable__res aim-ptable__res--pending">Cần xử lý</span></td>
                    </tr>
                    <tr>
                      <td><span className="aim-alertcard__badge aim-alertcard__badge--warning" style={{ display: 'inline-flex' }}>{Icons.alert} Cảnh báo</span></td>
                      <td><strong style={{ color: '#f59e0b' }}>{warningAlerts.length}</strong></td>
                      <td>
                        <div className="aim-ptable__wear">
                          <div className="aim-ptable__wear-bar">
                            <div style={{ width: `${alerts.length > 0 ? (warningAlerts.length / alerts.length) * 100 : 0}%`, backgroundColor: '#f59e0b' }} />
                          </div>
                        </div>
                      </td>
                      <td><span className="aim-ptable__res aim-ptable__res--pending">Theo dõi</span></td>
                    </tr>
                    <tr>
                      <td><span className="aim-alertcard__badge aim-alertcard__badge--info" style={{ display: 'inline-flex' }}>{Icons.clock} Thông tin</span></td>
                      <td><strong style={{ color: '#3b82f6' }}>{infoAlerts.length}</strong></td>
                      <td>
                        <div className="aim-ptable__wear">
                          <div className="aim-ptable__wear-bar">
                            <div style={{ width: `${alerts.length > 0 ? (infoAlerts.length / alerts.length) * 100 : 0}%`, backgroundColor: '#3b82f6' }} />
                          </div>
                        </div>
                      </td>
                      <td><span className="aim-ptable__res aim-ptable__res--done">Lên lịch</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT Sidebar */}
          <aside className="aim-predict__aside aim-predict__aside--alerts">
            {/* High-risk equipment */}
            <div className="aim-aside-card aim-aside-card--danger">
              <button type="button" className="aim-lockup-toggle" onClick={() => toggleAlertLockup('dangerEquipment')}>
                <span className="aim-aside-card__title">{Icons.xCircle} Thiết Bị Nguy Hiểm</span>
                <span className="aim-lockup-toggle__icon">{alertLockups.dangerEquipment ? Icons.chevronUp : Icons.chevronDown}</span>
              </button>
              {alertLockups.dangerEquipment && (dangerEquipmentSidebar.length > 0 ? dangerEquipmentSidebar.map((item, idx) => (
                <div key={idx} className="aim-aside-card__item">
                  <div className="aim-aside-card__row">
                    <span className="aim-aside-card__dot aim-aside-card__dot--danger">{Icons.equipment}</span>
                    <div>
                      <strong>{item.eq?.name || 'N/A'}</strong>
                      <small style={{ display: 'block', color: '#9ca3af' }}>{item.eq?.serial_number}</small>
                    </div>
                  </div>
                  <div className="aim-aside-card__health-row">
                    <div className="aim-alertcard__health-bar" style={{ flex: 1 }}>
                      <div className="aim-alertcard__health-fill" style={{ width: `${item.health}%`, backgroundColor: getHealthColor(item.health) }} />
                    </div>
                    <span style={{ color: getHealthColor(item.health), fontSize: '0.75rem', fontWeight: 700, marginLeft: 8 }}>{item.health}%</span>
                  </div>
                </div>
              )) : (
                <p className="aim-aside-card__nil">Không có thiết bị nguy hiểm</p>
              ))}
            </div>

            {/* Abnormal alerts */}
            <div className="aim-aside-card aim-aside-card--brand">
              <button type="button" className="aim-lockup-toggle aim-lockup-toggle--light" onClick={() => toggleAlertLockup('abnormalAlerts')}>
                <span className="aim-aside-card__title">{Icons.zap} Cảnh Báo Bất Thường</span>
                <span className="aim-lockup-toggle__icon">{alertLockups.abnormalAlerts ? Icons.chevronUp : Icons.chevronDown}</span>
              </button>
              {alertLockups.abnormalAlerts && (abnormalAlertsSidebar.length > 0 ? abnormalAlertsSidebar.map((item, idx) => (
                <div key={idx} className="aim-aside-card__item">
                  <div className="aim-aside-card__row">
                    <span className="aim-aside-card__dot aim-aside-card__dot--warn">{Icons.alert}</span>
                    <div>
                      <strong>{item.eq?.name || 'N/A'}</strong>
                      <small className="aim-aside-card__label aim-aside-card__label--warn">
                        {item.daysLeft == null ? 'Đang cập nhật lịch dự đoán' : item.daysLeft <= 0 ? 'Quá hạn!' : `Còn ${item.daysLeft} ngày`}
                      </small>
                    </div>
                  </div>
                </div>
              )) : (
                <p className="aim-aside-card__nil">Không có cảnh báo bất thường</p>
              ))}
              {alertLockups.abnormalAlerts && (
                <div className="aim-aside-card__actions">
                  <button className="aim-btn aim-btn--light aim-btn--block" onClick={handleResolveAbnormalTop} disabled={!abnormalAlertsSidebar.some((item) => item.status !== 'resolved')}>
                    {Icons.checkBadge} Xử lý nhanh bất thường
                  </button>
                  <button className="aim-btn aim-btn--light aim-btn--block" onClick={() => setActiveSection('predict')}>
                    {Icons.brain} Dự đoán ngay
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER HISTORY
  // ==========================================
  const renderHistory = () => {
    const totalPredictions = predictions.length;
    const resolvedPredictions = predictions.filter(p => p.status === 'resolved').length;
    const pendingPredictions = predictions.filter(p => p.status === 'pending').length;

    // Filtered predictions
    let filteredPreds = [...predictions];
    if (historyFilterRisk) {
      filteredPreds = filteredPreds.filter(p => p.risk_level === historyFilterRisk);
    }
    if (historyFilterStatus) {
      filteredPreds = filteredPreds.filter(p => p.status === historyFilterStatus);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filteredPreds = filteredPreds.filter(p => {
        const eq = equipment.find(e => e.equipment_id === p.equipment_id);
        return (eq?.name || '').toLowerCase().includes(q) || (eq?.serial_number || '').toLowerCase().includes(q) || (p.equipment_name || '').toLowerCase().includes(q);
      });
    }

    // Pagination
    const HISTORY_PER_PAGE = 8;
    const totalHistoryPages = Math.ceil(filteredPreds.length / HISTORY_PER_PAGE) || 1;
    const pagedPreds = filteredPreds.slice((historyPage - 1) * HISTORY_PER_PAGE, historyPage * HISTORY_PER_PAGE);

    // Recent alerts for sidebar
    const recentAlertsSidebar = alerts.slice(0, 4);

    // Recently predicted equipment
    const recentPredicted = [...predictions]
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      .slice(0, 4)
      .map(p => {
        const eq = equipment.find(e => e.equipment_id === p.equipment_id);
        return { ...p, eq };
      });

    const handleExportHistoryCsv = () => {
      const headers = ['Trang_bi', 'Serial', 'Hao_mon', 'Ngay_du_doan', 'Chu_ky', 'Muc_rui_ro', 'Ket_qua'];
      const rows = filteredPreds.map((pred) => {
        const eq = equipment.find((e) => e.equipment_id === pred.equipment_id);
        const h = Number(eq?.condition_score || 80);
        const wear = Math.max(0, 100 - h);
        const status = pred.status === 'resolved' ? 'Đã xử lý' : pred.status === 'dismissed' ? 'Bỏ qua' : 'Chờ xử lý';
        return [
          eq?.name || pred.equipment_name || '--',
          eq?.serial_number || '--',
          `${wear}%`,
          formatDate(pred.predicted_date),
          `${pred.average_interval_days || '--'} ngày`,
          pred.risk_level || '--',
          status
        ];
      });
      const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
      downloadBlobFile(csv, 'text/csv;charset=utf-8;', `lich-su-du-doan-ai-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.csv`);
    };

    return (
      <div className="aim-predict-layout">
        {/* Toolbar */}
        <div className="aim-predict__toolbar">
          <div className="aim-search-box">
            <span className="aim-search-box__icon">{Icons.search}</span>
            <input type="text" placeholder={t('Tìm kiếm dự đoán...')} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <select className="aim-select" value={historyFilterRisk} onChange={e => { setHistoryFilterRisk(e.target.value); setHistoryPage(1); }}>
            <option value="">{t('Tất Cả Mức Rủi Ro')}</option>
            <option value="Cao">{t('Cao')}</option>
            <option value="High">High</option>
            <option value="Trung bình">{t('Trung bình')}</option>
            <option value="Medium">Medium</option>
            <option value="Thấp">{t('Thấp')}</option>
            <option value="Low">Low</option>
          </select>
          <select className="aim-select" value={historyFilterStatus} onChange={e => { setHistoryFilterStatus(e.target.value); setHistoryPage(1); }}>
            <option value="">{t('Tất Cả Trạng Thái')}</option>
            <option value="pending">{t('Chờ xử lý')}</option>
            <option value="resolved">{t('Đã xử lý')}</option>
            <option value="dismissed">{t('Bỏ qua')}</option>
          </select>
          <div className="aim-predict__toolbar-actions">
            <button className="aim-btn aim-btn--ghost aim-btn--sm" onClick={() => fetchData()}>
              {Icons.refresh} {t('Làm mới')}
            </button>
            <button className="aim-btn aim-btn--outline aim-btn--sm" onClick={handleExportHistoryCsv} disabled={!filteredPreds.length}>
              {Icons.fileSpreadsheet} {t('Xuất CSV lịch sử')}
            </button>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="aim-predict__two-col">
          {/* LEFT Main */}
          <div className="aim-predict__main">
            {/* Stat row */}
            <div className="aim-predict__stats aim-predict__stats--3col">
              <div className="aim-pstat aim-pstat--blue">
                <div className="aim-pstat__icon aim-pstat__icon--blue">{Icons.brain}</div>
                <div className="aim-pstat__body">
                  <div className="aim-pstat__label">{t('Tổng Số Dự Đoán')}</div>
                  <div className="aim-pstat__value" style={{ color: '#3b82f6' }}>{totalPredictions}</div>
                </div>
              </div>
              <div className="aim-pstat aim-pstat--green">
                <div className="aim-pstat__icon aim-pstat__icon--green">{Icons.checkCircle}</div>
                <div className="aim-pstat__body">
                  <div className="aim-pstat__label">{t('Đã Xử Lý')}</div>
                  <div className="aim-pstat__value" style={{ color: '#22c55e' }}>{resolvedPredictions}</div>
                </div>
              </div>
              <div className="aim-pstat aim-pstat--orange">
                <div className="aim-pstat__icon aim-pstat__icon--orange">{Icons.clock}</div>
                <div className="aim-pstat__body">
                  <div className="aim-pstat__label">{t('Đang Xử Lý')}</div>
                  <div className="aim-pstat__value" style={{ color: '#f59e0b' }}>{pendingPredictions}</div>
                </div>
              </div>
            </div>

            {/* History table */}
            <div className="aim-predict__history">
              <h2 className="aim-predict__history-title">{t('Lịch Sử Dự Đoán AI')}</h2>
              <div className="aim-predict__history-table-wrap aim-history-table-wrap">
                <table className="aim-ptable aim-history-table">
                  <thead>
                    <tr>
                      <th>{t('Trang Bị')}</th>
                      <th>{t('Hao Mòn')}</th>
                      <th>{t('Ngày Dự Đoán')}</th>
                      <th>{t('Chu Kỳ TB')}</th>
                      <th>{t('Mức Rủi Ro')}</th>
                      <th>{t('Kết Quả')}</th>
                      <th>{t('Hành Động')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedPreds.map((pred, idx) => {
                      const eq = equipment.find(e => e.equipment_id === pred.equipment_id);
                      const h = eq?.condition_score || 80;
                      const wear = 100 - h;
                      const wearColor = wear >= 80 ? '#ef4444' : wear >= 60 ? '#f97316' : wear >= 40 ? '#f59e0b' : '#22c55e';
                      const statusMap = {
                        pending: { label: t('Chờ xử lý'), cls: 'pending' },
                        resolved: { label: t('Đã xử lý'), cls: 'done' },
                        dismissed: { label: t('Bỏ qua'), cls: 'dismissed' }
                      };
                      const st = statusMap[pred.status] || statusMap.pending;
                      return (
                        <tr key={pred.prediction_id || idx}>
                          <td>
                            <div className="aim-history-eq-inline">
                              <span className="aim-ptable__eq-icon">{Icons.equipment}</span>
                              <span className="aim-history-eq-inline__text">{eq?.name || pred.equipment_name || 'N/A'}</span>
                              <small className="aim-history-eq-inline__serial">{eq?.serial_number || '--'}</small>
                            </div>
                          </td>
                          <td>
                            <div className="aim-ptable__wear">
                              <span className="aim-ptable__wear-val" style={{ color: wearColor }}>{wear}%</span>
                              <div className="aim-ptable__wear-bar">
                                <div style={{ width: `${wear}%`, backgroundColor: wearColor }} />
                              </div>
                            </div>
                          </td>
                          <td><strong style={{ color: 'var(--aim-primary, #991b1b)' }}>{formatDate(pred.predicted_date)}</strong></td>
                          <td>{pred.average_interval_days} {t('ngày')}</td>
                          <td>
                            <span className="aim-risk-badge" style={{ backgroundColor: RISK_LEVELS[pred.risk_level]?.bg, color: RISK_LEVELS[pred.risk_level]?.color }}>
                              {pred.risk_level}
                            </span>
                          </td>
                          <td><span className={`aim-ptable__res aim-ptable__res--${st.cls}`}>{st.label}</span></td>
                          <td>
                            <div className="aim-ptable__actions">
                              {pred.status === 'pending' && pred.prediction_id && (
                                <button className="aim-btn aim-btn--success aim-btn--xs" onClick={() => handleUpdatePredictionStatus(pred.prediction_id, 'resolved')}>
                                  <span className="aim-btn__leading-icon">{Icons.checkBadge}</span>
                                  {t('Xử lý')}
                                </button>
                              )}
                              <button className="aim-btn aim-btn--ghost aim-btn--xs" onClick={() => openPredictionDetail(pred, eq)}>
                                <span className="aim-btn__leading-icon">{Icons.search}</span>
                                {t('Chi Tiết')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {pagedPreds.length === 0 && (
                      <tr><td colSpan="7" className="aim-ptable__empty">
                        {predictions.length === 0 ? t('Chưa có dự đoán. Nhấn "Dự đoán" để bắt đầu!') : t('Không có kết quả phù hợp với bộ lọc.')}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalHistoryPages > 1 && (
              <div className="aim-pagination">
                <button className="aim-pagination__btn" disabled={historyPage <= 1} onClick={() => setHistoryPage(p => p - 1)}>← {t('Trước')}</button>
                <span className="aim-pagination__info">{t('Trang')} {historyPage} / {totalHistoryPages} · {filteredPreds.length} {t('dự đoán')}</span>
                <button className="aim-pagination__btn" disabled={historyPage >= totalHistoryPages} onClick={() => setHistoryPage(p => p + 1)}>{t('Sau')} →</button>
              </div>
            )}
          </div>

          {/* RIGHT Sidebar */}
          <aside className="aim-predict__aside aim-predict__aside--history">
            {/* Recent Alerts */}
            <div className="aim-aside-card aim-aside-card--brand">
              <button type="button" className="aim-lockup-toggle aim-lockup-toggle--light" onClick={() => toggleHistoryLockup('latestAlerts')}>
                <span className="aim-aside-card__title">{Icons.alert} {t('Cảnh Báo Mới Nhất')}</span>
                <span className="aim-lockup-toggle__icon">{historyLockups.latestAlerts ? Icons.chevronUp : Icons.chevronDown}</span>
              </button>
              {historyLockups.latestAlerts && (recentAlertsSidebar.length > 0 ? recentAlertsSidebar.map((alert, idx) => (
                <div key={idx} className="aim-aside-card__item">
                  <div className="aim-aside-card__row">
                    <span className={`aim-aside-card__dot aim-aside-card__dot--${alert.type === 'danger' ? 'danger' : 'warn'}`}>
                      {alert.type === 'danger' ? Icons.xCircle : Icons.alert}
                    </span>
                    <div>
                      <strong>{alert.equipment?.name || alert.title}</strong>
                      <small className={`aim-aside-card__label aim-aside-card__label--${alert.type === 'danger' ? 'danger' : 'warn'}`}>
                        {alert.type === 'danger' ? t('Nguy hiểm') : t('Cảnh báo')}
                      </small>
                    </div>
                  </div>
                </div>
              )) : (
                <p className="aim-aside-card__nil">Không có cảnh báo</p>
              ))}
              {historyLockups.latestAlerts && (
                <button className="aim-btn aim-btn--light aim-btn--block" onClick={() => setActiveSection('alerts')}>
                  {Icons.list} Xem tất cả cảnh báo
                </button>
              )}
            </div>

            {/* Recently predicted equipment */}
            <div className="aim-aside-card aim-aside-card--danger">
              <button type="button" className="aim-lockup-toggle" onClick={() => toggleHistoryLockup('recentPredicted')}>
                <span className="aim-aside-card__title">{Icons.brain} Dự Đoán Gần Đây</span>
                <span className="aim-lockup-toggle__icon">{historyLockups.recentPredicted ? Icons.chevronUp : Icons.chevronDown}</span>
              </button>
              {historyLockups.recentPredicted && (recentPredicted.length > 0 ? recentPredicted.map((item, idx) => (
                <div key={idx} className="aim-aside-card__item">
                  <div className="aim-aside-card__row">
                    <span className="aim-aside-card__dot" style={{ color: RISK_LEVELS[item.risk_level]?.color }}>
                      {RISK_LEVELS[item.risk_level]?.icon || Icons.equipment}
                    </span>
                    <div>
                      <strong>{item.eq?.name || item.equipment_name}</strong>
                      <small style={{ display: 'block', color: RISK_LEVELS[item.risk_level]?.color }}>
                        {item.risk_level} · {formatDate(item.predicted_date)}
                      </small>
                    </div>
                  </div>
                </div>
              )) : (
                <p className="aim-aside-card__nil">Chưa có dự đoán nào</p>
              ))}
            </div>
          </aside>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER ANALYTICS
  // ==========================================
  const renderAnalytics = () => {
    const totalEquip = equipment.length;
    const totalPred = predictions.length;
    const lowRisk = predictions.filter((p) => {
      const risk = normalizeRiskLevel(p?.risk_level);
      return risk === 'low';
    }).length;
    const medRisk = predictions.filter((p) => {
      const risk = normalizeRiskLevel(p?.risk_level);
      return risk === 'medium';
    }).length;
    const highRisk = predictions.filter((p) => {
      const risk = normalizeRiskLevel(p?.risk_level);
      return risk === 'high';
    }).length;
    const normalizedScheduleRows = maintenanceSchedules.map((item) => ({
      ...item,
      normalizedStatus: String(item?.status || '').toLowerCase()
    }));
    const resolvedCount = normalizedScheduleRows.filter((item) => item.normalizedStatus === 'completed' || item.normalizedStatus === 'closed').length;
    const coveragePct = totalEquip > 0 ? Math.round((totalPred / totalEquip) * 100) : 0;
    const scheduleTrackedCount = normalizedScheduleRows.length;
    const resolvePct = scheduleTrackedCount > 0 ? Math.round((resolvedCount / scheduleTrackedCount) * 100) : 0;
    const highRiskPct = totalPred > 0 ? Math.round((highRisk / totalPred) * 100) : 0;
    const upcomingCount = normalizedScheduleRows.filter((item) => {
      if (!['pending', 'due', 'confirmed', 'in_progress'].includes(item.normalizedStatus)) return false;
      const d = getDaysUntil(item?.scheduled_date);
      return d !== null && d >= 0 && d <= 30;
    }).length;
    const overdueCount = normalizedScheduleRows.filter((item) => {
      if (item.normalizedStatus === 'overdue') return true;
      if (!['pending', 'due', 'confirmed', 'in_progress'].includes(item.normalizedStatus)) return false;
      const d = getDaysUntil(item?.scheduled_date);
      return d !== null && d < 0;
    }).length;
    const pendingCount = normalizedScheduleRows.filter((item) => ['pending', 'due', 'confirmed', 'in_progress'].includes(item.normalizedStatus)).length;
    const dangerAlerts = alerts.filter((a) => String(a?.type || '').toLowerCase() === 'danger').length;
    const healthScoredEquipment = equipment.filter((item) => Number.isFinite(Number(item?.condition_score)));
    const totalHealthScored = healthScoredEquipment.length;
    const avgScheduleDays = (() => {
      const days = normalizedScheduleRows
        .map((item) => getDaysUntil(item?.scheduled_date))
        .filter((value) => Number.isFinite(value) && value >= 0);
      if (!days.length) return null;
      return Math.round(days.reduce((sum, value) => sum + Number(value || 0), 0) / days.length);
    })();
    const displayScheduleSource = (source) => {
      const key = String(source || '').trim().toLowerCase();
      if (!key) return 'Nhập tay';
      if (key === 'manual' || key === 'manual_entry') return 'Nhập tay';
      if (key === 'ai' || key === 'ai_generated') return 'AI tự động';
      if (key === 'system' || key === 'rule_engine') return 'Hệ thống';
      return key.replace(/[_-]+/g, ' ').replace(/^./, (ch) => ch.toUpperCase());
    };

    const categoryStats = CATEGORIES.map(cat => ({
      ...cat,
      label: displayCategoryLabel(cat.label),
      total: equipment.filter(e => e.category === cat.value).length,
      predicted: predictions.filter(p => { const eq = equipment.find(e => e.equipment_id === p.equipment_id); return eq?.category === cat.value; }).length,
      highRisk: predictions.filter(p => { const eq = equipment.find(e => e.equipment_id === p.equipment_id); return eq?.category === cat.value && (p.risk_level === 'Cao' || p.risk_level === 'High'); }).length,
    }));

    const healthZones = [
      { label: 'Xuất sắc', range: '90-100%', color: '#22c55e', count: healthScoredEquipment.filter((e) => Number(e.condition_score) >= 90).length },
      { label: 'Tốt', range: '75-89%', color: '#84cc16', count: healthScoredEquipment.filter((e) => { const h = Number(e.condition_score); return h >= 75 && h < 90; }).length },
      { label: 'Trung bình', range: '60-74%', color: '#f59e0b', count: healthScoredEquipment.filter((e) => { const h = Number(e.condition_score); return h >= 60 && h < 75; }).length },
      { label: 'Kém', range: '45-59%', color: '#f97316', count: healthScoredEquipment.filter((e) => { const h = Number(e.condition_score); return h >= 45 && h < 60; }).length },
      { label: 'Nguy kịch', range: '<45%', color: '#ef4444', count: healthScoredEquipment.filter((e) => Number(e.condition_score) < 45).length },
    ];

    const riskItems = [
      { label: 'Rủi ro thấp', value: lowRisk, color: '#22c55e' },
      { label: 'Rủi ro trung bình', value: medRisk, color: '#f59e0b' },
      { label: 'Rủi ro cao', value: highRisk, color: '#ef4444' },
    ];

    const statusItems = [
      { label: 'Đã xử lý', val: resolvedCount, color: '#22c55e' },
      { label: 'Đang chờ', val: pendingCount, color: '#f59e0b' },
      { label: 'Quá hạn', val: overdueCount, color: '#ef4444' },
      { label: 'Sắp tới (30 ngày)', val: upcomingCount, color: '#3b82f6' },
    ];

    return (
      <div className="aim-an2">
        <div className="aim-an2__panel">
          <div className="aim-an2__panel-hd">
            <h3>{Icons.cpu} Phân tích AI dự báo trang bị</h3>
            <span>Chọn nguồn dữ liệu để chạy phân tích</span>
          </div>
          <div className="aim-an2__forecast-controls">
            <div className="aim-an2__forecast-source">
              <label>
                <input
                  type="radio"
                  name="forecastSource"
                  value="database"
                  checked={forecastSource === 'database'}
                  onChange={(e) => setForecastSource(e.target.value)}
                />
                Dùng dữ liệu trực tiếp từ database
              </label>
              <label>
                <input
                  type="radio"
                  name="forecastSource"
                  value="csv"
                  checked={forecastSource === 'csv'}
                  onChange={(e) => setForecastSource(e.target.value)}
                />
                Dùng dữ liệu CSV đã xuất từ trang bị
              </label>
            </div>

            {forecastSource === 'csv' && (
              <div className="aim-an2__csv-input">
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} />
                <textarea
                  rows={5}
                  className="aim-select"
                  placeholder="Hoặc dán trực tiếp dữ liệu CSV vào đây"
                  value={csvData}
                  onChange={(e) => setCsvData(e.target.value)}
                />
              </div>
            )}

            <button className="aim-btn aim-btn--primary" onClick={handleAnalyzeForecast} disabled={forecastLoading || (forecastSource === 'csv' && !csvData.trim())}>
              {forecastLoading ? 'Đang phân tích...' : 'Phân tích & tạo cảnh báo'}
            </button>
          </div>

          {forecastResult?.summary && (
            <div className="aim-an2__forecast-result">
              <div className="aim-an2__forecast-summary">
                <span>Tổng thiết bị: <strong>{forecastResult.summary.total_equipment}</strong></span>
                <span>Tổng cảnh báo: <strong>{forecastResult.summary.total_alerts}</strong></span>
                <span>Lịch bảo dưỡng AI mới: <strong>{forecastResult.auto_maintenance_schedule?.created || 0}</strong></span>
              </div>
              <div className="aim-an2__forecast-alerts">
                {(forecastResult.alerts || []).slice(0, 8).map((alert, idx) => (
                  <div key={`${alert.type}-${idx}`} className="aim-an2__forecast-alert">
                    <strong>[{alert.type}]</strong> {alert.message}
                  </div>
                ))}
                {(!forecastResult.alerts || forecastResult.alerts.length === 0) && <p>Không có cảnh báo từ dữ liệu hiện tại.</p>}
              </div>
            </div>
          )}

          {maintenanceSchedules.length > 0 && (
            <div className="aim-an2__forecast-result">
              <div className="aim-an2__forecast-summary">
                <span>Tổng lịch chờ xác nhận: <strong>{maintenanceSchedules.filter((item) => ['pending', 'due', 'overdue'].includes(String(item.status || '').toLowerCase())).length}</strong></span>
              </div>
              <div className="aim-an2__forecast-alerts">
                {maintenanceSchedules.slice(0, 6).map((item) => {
                  const normalizedStatus = String(item.status || '').toLowerCase();
                  return (
                    <div key={item.schedule_id} className="aim-an2__forecast-alert">
                      <strong>{item.equipment?.name || 'Trang bị'}</strong> - {item.scheduled_date} - {item.status_label || item.status}
                      <span style={{ marginLeft: 8, opacity: 0.85 }}>Nguồn: {displayScheduleSource(item.source)}</span>
                      <div className="aim-overview-priority-item__actions" style={{ marginTop: 8 }}>
                        {['pending', 'due', 'overdue'].includes(normalizedStatus) && (
                          <button
                            className="aim-btn aim-btn--confirm aim-btn--xs"
                            onClick={() => handleScheduleLifecycleAction(item, 'confirmed')}
                            disabled={scheduleStatusUpdating[item.schedule_id]}
                          >
                            <span className="aim-btn__leading-icon">{Icons.checkBadge}</span>
                            {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Bảo dưỡng'}
                          </button>
                        )}
                        {['confirmed', 'in_progress'].includes(normalizedStatus) && (
                          <button
                            className="aim-btn aim-btn--success aim-btn--xs"
                            onClick={() => handleScheduleLifecycleAction(item, 'completed')}
                            disabled={scheduleStatusUpdating[item.schedule_id]}
                          >
                            {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Hoàn tất / ghi nhận kết quả'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* KPI CARDS */}
        <div className="aim-an2__kpis">
          {[
            { icon: Icons.brain, val: `${totalPred}/${totalEquip}`, label: 'Trang bị phân tích', sub: `Độ phủ ${coveragePct}%`, accent: '#3b82f6' },
            { icon: Icons.clock, val: `${avgScheduleDays ?? '--'} ngày`, label: 'Chu kỳ đến lịch bảo dưỡng TB', sub: 'Tính từ lịch bảo dưỡng hiện có', accent: '#0ea5e9' },
            { icon: Icons.alert, val: upcomingCount, label: 'Sắp bảo dưỡng (30 ngày)', sub: `${overdueCount} quá hạn`, accent: '#f59e0b' },
            { icon: dangerAlerts > 0 ? Icons.xCircle : Icons.checkCircle, val: dangerAlerts, label: 'Cảnh báo nguy hiểm', sub: `${resolvedCount} đã xử lý`, accent: dangerAlerts > 0 ? '#ef4444' : '#22c55e' },
          ].map((k, i) => (
            <div key={i} className="aim-an2__kpi" style={{ '--kpi-accent': k.accent }}>
              <span className="aim-an2__kpi-icon">{k.icon}</span>
              <div className="aim-an2__kpi-body">
                <strong className="aim-an2__kpi-val">{k.val}</strong>
                <span className="aim-an2__kpi-label">{k.label}</span>
                <small className="aim-an2__kpi-sub">{k.sub}</small>
              </div>
            </div>
          ))}
        </div>

        {/* MAIN ROW: Risk Distribution + Processing Efficiency */}
        <div className="aim-an2__main-row">
          {/* Risk distribution card */}
          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.analytics} Phân bố mức độ rủi ro</h3>
              <span>{totalPred} dự đoán AI</span>
            </div>
            <div className="aim-an2__risk-body">
              <div className="aim-an2__risk-bars">
                {riskItems.map(item => {
                  const pct = totalPred > 0 ? Math.round((item.value / totalPred) * 100) : 0;
                  return (
                    <div key={item.label} className="aim-an2__rbar">
                      <div className="aim-an2__rbar-head">
                        <span>{item.label}</span>
                        <span style={{ color: item.color }}>{item.value} <small>({pct}%)</small></span>
                      </div>
                      <div className="aim-an2__rbar-track">
                        <div className="aim-an2__rbar-fill" style={{ width: `${pct}%`, background: item.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="aim-an2__donut-wrap">
                <div className="aim-an2__donut" style={{
                  background: totalPred > 0
                    ? `conic-gradient(#22c55e 0% ${(lowRisk / totalPred) * 100}%, #f59e0b ${(lowRisk / totalPred) * 100}% ${((lowRisk + medRisk) / totalPred) * 100}%, #ef4444 ${((lowRisk + medRisk) / totalPred) * 100}% 100%)`
                    : '#e5e7eb'
                }}>
                  <div className="aim-an2__donut-hole">
                    <strong>{highRiskPct}%</strong>
                    <small>rủi ro cao</small>
                  </div>
                </div>
                <div className="aim-an2__donut-legend">
                  {riskItems.map(i => <span key={i.label} style={{ color: i.color }}>● {i.label}</span>)}
                </div>
              </div>
            </div>
          </div>

          {/* Processing efficiency card */}
          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.checkCircle} Hiệu suất xử lý</h3>
              <span>Theo trạng thái lịch bảo dưỡng</span>
            </div>
            <div className="aim-an2__stat-body">
              {statusItems.map(s => (
                <div key={s.label} className="aim-an2__stat-row">
                  <div className="aim-an2__stat-lbl">
                    <span className="aim-an2__stat-dot" style={{ background: s.color }} />
                    <span>{s.label}</span>
                  </div>
                  <div className="aim-an2__stat-bar-wrap">
                    <div className="aim-an2__stat-bar">
                      <div style={{ width: `${totalPred > 0 ? (s.val / totalPred) * 100 : 0}%`, background: s.color }} />
                    </div>
                    <strong style={{ color: s.color, minWidth: 28, textAlign: 'right', fontSize: '0.88rem' }}>{s.val}</strong>
                  </div>
                </div>
              ))}
              <div className="aim-an2__resolve-rate">
                <span>Tỷ lệ hoàn thành</span>
                <div className="aim-an2__rr-track">
                  <div className="aim-an2__rr-fill" style={{ width: `${resolvePct}%` }} />
                </div>
                <strong>{resolvePct}%</strong>
              </div>
            </div>
          </div>
        </div>

        {/* CATEGORY BREAKDOWN */}
        <div className="aim-an2__panel">
          <div className="aim-an2__panel-hd">
            <h3>{Icons.target} Phân tích theo loại trang bị</h3>
            <span>{CATEGORIES.length} nhóm</span>
          </div>
          <div className="aim-an2__cat-grid">
            {categoryStats.filter(c => c.total > 0).map(cat => {
              const predPct = cat.total > 0 ? Math.round((cat.predicted / cat.total) * 100) : 0;
              return (
                <div key={cat.value} className="aim-an2__cat">
                  <div className="aim-an2__cat-top">
                    <span className="aim-an2__cat-dot" style={{ background: cat.color }} />
                    <strong>{cat.label}</strong>
                    <span className="aim-an2__cat-nums">{cat.predicted}<small>/{cat.total}</small></span>
                  </div>
                  <div className="aim-an2__cat-track">
                    <div style={{ width: `${predPct}%`, background: cat.color }} />
                  </div>
                  {cat.highRisk > 0 && (
                    <span className="aim-an2__cat-warn" style={{ color: '#ef4444' }}>
                      {Icons.alert} {cat.highRisk} rủi ro cao
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* HEALTH SCORE DISTRIBUTION */}
        <div className="aim-an2__panel">
          <div className="aim-an2__panel-hd">
            <h3>{Icons.trendUp} Phân bố sức khỏe trang bị</h3>
            <span>{totalHealthScored}/{totalEquip} thiết bị có dữ liệu sức khỏe</span>
          </div>
          <div className="aim-an2__health-zones">
            {healthZones.map(zone => {
              const pct = totalHealthScored > 0 ? Math.round((zone.count / totalHealthScored) * 100) : 0;
              return (
                <div key={zone.label} className="aim-an2__hz">
                  <div className="aim-an2__hz-lbl">
                    <span className="aim-an2__hz-dot" style={{ background: zone.color }} />
                    <span>{zone.label}</span>
                    <small>{zone.range}</small>
                  </div>
                  <div className="aim-an2__hz-track">
                    <div style={{ width: `${pct}%`, background: zone.color }} />
                  </div>
                  <span className="aim-an2__hz-num" style={{ color: zone.color }}>{zone.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER AI INTELLIGENCE CENTER
  // ==========================================
  const renderIntelligence = () => {
    const data = intelligenceData || {};
    const demand = data.demand_forecast || {};
    const maintenance = data.maintenance_intelligence || {};
    const stock = data.stock_forecast || {};
    const replacement = data.replacement_recommendation || {};
    const dashboard = data.dashboard || {};
    const insights = data.ai_insight_narrative || data.ai_insights || [];
    const demandHighlights = demand.highlights || {};
    const demandForecastBy = demand.forecast_by || {};
    const demandRows = (demandForecastBy[demandGroupBy] && demandForecastBy[demandGroupBy][demandPeriod]) || [];
    const demandHistory = demand.trend_chart?.past || [];
    const demandFuture = demand.trend_chart?.future || [];
    const demandTrendMax = Number(demand.trend_chart?.max_value || 1);

    const maintenanceAtRisk = (maintenance.at_risk_list || []).slice(0, 6);
    const maintenanceAlerts = (maintenance.maintenance_alerts || []).slice(0, 10);
    const degradingAboutToFail = (maintenance.degradation_lists?.about_to_fail || []).slice(0, 6);
    const degradingList = (maintenance.degradation_lists?.degrading || []).slice(0, 6);
    const maintenanceAutoPlan = maintenance.auto_schedule_plan || { created: 0, skipped: 0, items: [] };
    const stockRisks = (stock.depletion_risks || []).slice(0, 6);
    const stockLowAlerts = (stock.low_stock_alerts || []).slice(0, 10);
    const stockProjection = (stock.inventory_projection?.monthly_total || []).slice(0, 7);
    const reorder = (stock.reorder_recommendations || stock.reorder_suggestions || []).slice(0, 8);
    const urgentReplacement = (replacement.urgent || []).slice(0, 6);
    const repairVsReplace = (replacement.repair_vs_replace || []).slice(0, 8);
    const replacementMessages = (replacement.replacement_messages || []).slice(0, 8);

    const kpiCards = [
      {
        icon: Icons.box,
        value: dashboard.total_equipment || 0,
        label: 'Tổng thiết bị',
        sub: 'Quản lý toàn hệ thống',
        accent: '#2563eb'
      },
      {
        icon: Icons.alert,
        value: dashboard.soon_out_of_stock || stockLowAlerts.length || 0,
        label: 'Sắp hết',
        sub: 'Cảnh báo thiếu hụt',
        accent: '#ea580c'
      },
      {
        icon: Icons.maintenance,
        value: dashboard.about_to_fail || degradingAboutToFail.length || 0,
        label: 'Sắp hỏng',
        sub: 'Nguy cơ hỏng cao',
        accent: '#dc2626'
      },
      {
        icon: Icons.target,
        value: dashboard.urgent_replacements || replacement.summary?.urgent_replacement || 0,
        label: 'Đề xuất thay thế',
        sub: 'Ưu tiên thay mới',
        accent: '#7c3aed'
      }
    ];

    return (
      <div className="aim-an2 aim-aihub">
        <div className="aim-an2__kpis">
          {kpiCards.map((item) => (
            <div key={item.label} className="aim-an2__kpi" style={{ '--kpi-accent': item.accent }}>
              <span className="aim-an2__kpi-icon">{item.icon}</span>
              <div className="aim-an2__kpi-body">
                <strong className="aim-an2__kpi-val">{item.value}</strong>
                <span className="aim-an2__kpi-label">{item.label}</span>
                <small className="aim-an2__kpi-sub">{item.sub}</small>
              </div>
            </div>
          ))}
        </div>

        <div className="aim-an2__main-row">
          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.trendUp} Biểu đồ: Xu hướng sử dụng và dự báo nhu cầu</h3>
              <span>Nguồn dữ liệu sử dụng thực tế + AI</span>
            </div>
            <div className="aim-demand-controls">
              <div className="aim-demand-controls__group">
                <label>Kỳ dự báo</label>
                <select className="aim-select" value={demandPeriod} onChange={(e) => setDemandPeriod(e.target.value)}>
                  <option value="day">Ngày</option>
                  <option value="week">Tuần</option>
                  <option value="month">Tháng</option>
                </select>
              </div>
              <div className="aim-demand-controls__group">
                <label>Nhóm theo</label>
                <select className="aim-select" value={demandGroupBy} onChange={(e) => setDemandGroupBy(e.target.value)}>
                  <option value="category">Loại thiết bị</option>
                  <option value="unit">Đơn vị</option>
                </select>
              </div>
            </div>

            <div className="aim-an2__forecast-summary" style={{ flexWrap: 'wrap' }}>
              <span><strong>Ví dụ:</strong> {demandHighlights.seven_day_example || 'Chưa có dữ liệu'}</span>
              <span>{demandHighlights.month_growth || 'Chưa có dữ liệu'}</span>
              <span>{demandHighlights.top_unit || 'Chưa có dữ liệu'}</span>
            </div>

            <div className="aim-predict__history-table-wrap" style={{ marginTop: 12 }}>
              <table className="aim-ptable">
                <thead>
                  <tr>
                    <th>{demandGroupBy === 'category' ? 'Loại thiết bị' : 'Đơn vị'}</th>
                    <th>Dự báo {demandPeriod === 'day' ? 'ngày' : demandPeriod === 'week' ? 'tuần' : 'tháng'}</th>
                  </tr>
                </thead>
                <tbody>
                  {demandRows.slice(0, 8).map((row, idx) => (
                    <tr key={`${demandGroupBy}-${idx}`}>
                      <td>{demandGroupBy === 'category' ? row.category : row.unit_id}</td>
                      <td><strong>{row.predicted_usage}</strong></td>
                    </tr>
                  ))}
                  {demandRows.length === 0 && <tr><td colSpan="2" className="aim-ptable__empty">Chưa có dữ liệu dự báo theo bộ lọc đã chọn</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="aim-an2__risk-body">
              <div className="aim-an2__risk-bars">
                {demandHistory.slice(-7).map((row) => (
                  <div key={`hist-${row.date}`} className="aim-an2__rbar">
                    <div className="aim-an2__rbar-head">
                      <span>{row.date}</span>
                      <span style={{ color: '#16a34a' }}>{row.usage}</span>
                    </div>
                    <div className="aim-an2__rbar-track">
                      <div
                        className="aim-an2__rbar-fill"
                        style={{ width: `${Math.min(100, (Number(row.usage || 0) / demandTrendMax) * 100)}%`, background: '#16a34a' }}
                      />
                    </div>
                  </div>
                ))}
                {demandFuture.slice(0, 7).map((row) => (
                  <div key={`future-${row.date}`} className="aim-an2__rbar">
                    <div className="aim-an2__rbar-head">
                      <span>{row.date}</span>
                      <span style={{ color: '#3b82f6' }}>{row.predicted_usage}</span>
                    </div>
                    <div className="aim-an2__rbar-track">
                      <div
                        className="aim-an2__rbar-fill"
                        style={{ width: `${Math.min(100, (Number(row.predicted_usage || 0) / demandTrendMax) * 100)}%`, background: '#3b82f6' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="aim-an2__donut-legend" style={{ alignItems: 'flex-start' }}>
                <span style={{ color: '#16a34a' }}>● Đã dùng (quá khứ)</span>
                <span style={{ color: '#3b82f6' }}>● Dự báo (tương lai)</span>
              </div>
            </div>
          </div>

          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.alert} Cảnh báo: Thiếu thiết bị và đến hạn bảo dưỡng</h3>
              <span>Các cảnh báo cần xử lý ưu tiên</span>
            </div>
            <div className="aim-an2__forecast-summary">
              <span>Thiếu thiết bị: <strong>{dashboard.shortage_alerts || 0}</strong></span>
              <span>Đến hạn bảo dưỡng: <strong>{dashboard.maintenance_due_soon || 0}</strong></span>
              <span>Lịch bảo dưỡng AI đã tạo: <strong>{maintenanceAutoPlan.created || 0}</strong></span>
            </div>
            <div className="aim-an2__forecast-alerts">
              {stockLowAlerts.slice(0, 5).map((alert, idx) => (
                <div key={`${alert.type}-${idx}`} className="aim-an2__forecast-alert">
                  <strong>[Thiếu]</strong> {alert.message}
                </div>
              ))}
              {stockLowAlerts.length === 0 && <p>Không có cảnh báo thiếu thiết bị mới.</p>}
            </div>
            <div className="aim-an2__forecast-alerts">
              {maintenanceAlerts.slice(0, 5).map((alert, idx) => (
                <div key={`maintenance-${idx}`} className="aim-an2__forecast-alert">
                  <strong>[Bảo dưỡng]</strong> {alert.message}
                </div>
              ))}
              {maintenanceAlerts.length === 0 && <p>Không có cảnh báo bảo dưỡng mới.</p>}
            </div>
          </div>
        </div>

        <div className="aim-an2__main-row">
          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.box} Biểu đồ: Tồn kho dự báo theo tháng</h3>
              <span>Tổng lượng tồn kho giảm dần theo thời gian</span>
            </div>
            <div className="aim-predict__history-table-wrap">
              <table className="aim-ptable">
                <thead>
                  <tr>
                    <th>Tháng</th>
                    <th>Tồn kho dự báo</th>
                  </tr>
                </thead>
                <tbody>
                  {stockProjection.map((point) => (
                    <tr key={point.month}>
                      <td>{point.month}</td>
                      <td><strong>{point.projected_quantity}</strong></td>
                    </tr>
                  ))}
                  {stockProjection.length === 0 && <tr><td colSpan="2" className="aim-ptable__empty">Chưa có dữ liệu tồn kho dự báo</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="aim-an2__forecast-summary" style={{ marginTop: 10, flexWrap: 'wrap' }}>
              <span>Sắp hỏng: <strong>{degradingAboutToFail.length}</strong></span>
              <span>Đang xuống cấp: <strong>{degradingList.length}</strong></span>
              <span>Lịch đã có sẵn (bỏ qua): <strong>{maintenanceAutoPlan.skipped || 0}</strong></span>
            </div>

            <div className="aim-an2__forecast-alerts">
              {maintenanceAtRisk.map((row) => (
                <div key={row.equipment_id} className="aim-an2__forecast-alert">
                  <strong>{row.name}</strong> - {row.risk_level} - {row.days_left === null ? 'chưa có ngày dự đoán' : `còn ${row.days_left} ngày`} - trạng thái {row.degradation_status === 'sap_hong' ? 'Sắp hỏng' : row.degradation_status === 'dang_xuong_cap' ? 'Đang xuống cấp' : 'Ổn định'}
                </div>
              ))}
              {maintenanceAtRisk.length === 0 && <p>Không có thiết bị rủi ro trong dữ liệu hiện tại.</p>}
            </div>
          </div>

          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.sparkles} Gợi ý AI: Nhập hàng, bảo dưỡng, thay thế</h3>
              <span>Danh sách hành động ưu tiên để ra quyết định</span>
            </div>
            <div className="aim-predict__history-table-wrap">
              <table className="aim-ptable">
                <thead>
                  <tr>
                    <th>Trang bị</th>
                    <th>Gợi ý nhập</th>
                    <th>Nhập trước ngày</th>
                  </tr>
                </thead>
                <tbody>
                  {reorder.slice(0, 6).map((row) => (
                    <tr key={row.equipment_id}>
                      <td>{row.name}</td>
                      <td><strong>{row.recommended_order_qty}</strong> đơn vị</td>
                      <td><strong>{row.suggested_order_before_date || '--'}</strong></td>
                    </tr>
                  ))}
                  {reorder.length === 0 && <tr><td colSpan="3" className="aim-ptable__empty">Chưa có đề xuất nhập hàng</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="aim-an2__forecast-alerts" style={{ marginTop: 10 }}>
              {maintenanceAutoPlan.items?.slice(0, 5).map((item) => (
                <div key={item.schedule_id} className="aim-an2__forecast-alert">
                  <strong>[Bảo dưỡng]</strong> Đã lập lịch ngày {item.scheduled_date} - {getBusinessReasonText(item.reason, item.note || 'Đề xuất bảo dưỡng từ AI')}
                </div>
              ))}
              {maintenanceAutoPlan.items?.length === 0 && <p>Chưa phát sinh lịch bảo dưỡng mới trong lần chạy gần nhất.</p>}
            </div>

            <div className="aim-an2__forecast-alerts" style={{ marginTop: 10 }}>
              {replacementMessages.slice(0, 5).map((line, idx) => (
                <div key={`replace-msg-${idx}`} className="aim-an2__forecast-alert">
                  <strong>[Thay thế]</strong> {line}
                </div>
              ))}
              {replacementMessages.length === 0 && <p>Không có đề xuất thay thế mới.</p>}
            </div>
          </div>
        </div>

        <div className="aim-an2__main-row">
          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.target} Dự báo thay thế: đề xuất thay thiết bị</h3>
              <span>5.1 Tuổi đời + hao mòn + chi phí</span>
            </div>
            <div className="aim-predict__history-table-wrap" style={{ marginTop: 10 }}>
              <table className="aim-ptable">
                <thead>
                  <tr>
                    <th>Trang bị</th>
                    <th>Tuổi đời</th>
                    <th>Hao mòn</th>
                    <th>Khuyến nghị</th>
                  </tr>
                </thead>
                <tbody>
                  {urgentReplacement.map((row) => (
                    <tr key={row.equipment_id}>
                      <td>{row.name}</td>
                      <td>{row.age_years} năm</td>
                      <td>{row.wear_level}%</td>
                      <td><strong>{row.recommendation === 'replace' ? 'Nên thay ngay' : 'Cần đánh giá'}</strong></td>
                    </tr>
                  ))}
                  {urgentReplacement.length === 0 && <tr><td colSpan="4" className="aim-ptable__empty">Không có thiết bị cần thay khẩn cấp</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="aim-an2__panel">
            <div className="aim-an2__panel-hd">
              <h3>{Icons.analytics} So sánh sửa vs thay</h3>
              <span>5.2 Nếu sửa {'>'} mua mới thì đề xuất thay</span>
            </div>
            <div className="aim-predict__history-table-wrap">
              <table className="aim-ptable">
                <thead>
                  <tr>
                    <th>Trang bị</th>
                    <th>Chi phí sửa</th>
                    <th>Chi phí mua mới</th>
                    <th>Đề xuất</th>
                  </tr>
                </thead>
                <tbody>
                  {repairVsReplace.map((row) => (
                    <tr key={row.equipment_id}>
                      <td>{row.name}</td>
                      <td>{row.repair_cost}</td>
                      <td>{row.replacement_cost}</td>
                      <td>
                        <strong>{row.decision === 'replace' ? 'Thay mới' : row.decision === 'review' ? 'Cân nhắc' : 'Sửa chữa'}</strong>
                      </td>
                    </tr>
                  ))}
                  {repairVsReplace.length === 0 && <tr><td colSpan="4" className="aim-ptable__empty">Chưa có dữ liệu so sánh sửa và thay</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="aim-an2__forecast-alerts" style={{ marginTop: 10 }}>
              {repairVsReplace.slice(0, 5).map((row) => (
                <div key={`${row.equipment_id}-msg`} className="aim-an2__forecast-alert">
                  <strong>[Quyết định]</strong> {row.message}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="aim-an2__panel">
          <div className="aim-an2__panel-hd">
            <h3>{Icons.sparkles} AI Insight</h3>
            <span>6) Insight thông minh giúp báo cáo ăn điểm</span>
          </div>
          <div className="aim-an2__forecast-alerts">
            {insights.map((line, idx) => (
              <div key={idx} className="aim-an2__forecast-alert">{line}</div>
            ))}
            {insights.length === 0 && <p>Chưa có insight từ dữ liệu hiện tại.</p>}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // PREDICTION DETAIL MODAL
  // ==========================================
  const renderPredictionDetailModal = () => {
    const detail = selectedPredictionDetail;
    if (!detail) return null;

    const pred = detail.prediction || {};
    const eq = detail.equipment || {};
    const maintenanceRecord = detail.maintenanceRecord || null;
    const isMaintenanceHistoryDetail = Boolean(maintenanceRecord) && !detail.prediction;

    if (isMaintenanceHistoryDetail) {
      const record = maintenanceRecord || {};
      const normalizeSourceText = (value) => String(value || '').trim().replace(/[\s,._-]+$/g, '');
      const mapSourceLabel = (value, fallback = '--') => {
        const normalized = normalizeSourceText(value).toLowerCase();
        if (!normalized) return fallback;
        const sourceMap = {
          manual: 'Thủ công',
          ai: 'AI',
          'ai-auto': 'AI tự động',
          ai_auto: 'AI tự động',
          system: 'Hệ thống',
          manual_entry: 'Nhập tay',
          manual_override: 'Chỉnh tay',
          breakdown_auto: 'Tự cộng từ chi tiết'
        };
        return sourceMap[normalized] || normalized.replace(/_/g, ' ');
      };

      const equipmentName = record.equipment_name || eq.name || 'Trang bị chưa rõ';
      const serialNumber = record.serial_number || eq.serial_number || '--';
      const equipmentId = record.equipment_id || eq.equipment_id || '--';
      const recordId = record.schedule_id || '--';
      const displayEquipmentCode = formatReadableCode('TB', equipmentId, '--');
      const displayRecordCode = formatReadableCode('BD', recordId, '--');
      const managedUnit = eq.unit_name || eq.unit || eq.managing_unit || eq.department || 'Kho Trung tâm';
      const maintenanceType = record.maintenance_type || 'Định kỳ';
      const completionStatus = record.result_label || record.status_after || 'Đã hoàn tất';
      const executingUnit = record.executing_unit || record.meta?.executing_unit || record.meta?.unit_name || 'Bộ Tư lệnh tác chiến';
      const completedBy = record.completed_by || record.meta?.completed_by || record.updated_by || 'Quản trị viên hệ thống';
      const startedDate = record.started_date || record.start_date || record.scheduled_date || record.created_at || null;
      const completedDate = record.completed_date || record.updated_at || null;
      const maintenanceContent = record.content || record.note || 'Hoàn tất và ghi nhận kết quả bảo dưỡng';
      const statusAfterMaintenance = record.status_after || record.meta?.status_after || 'Sẵn sàng';
      const healthAfterMaintenance = Number(record.condition_score_after ?? record.health_after ?? eq.condition_score ?? 0);
      const inferNextDueDateFromRecord = () => {
        const baseDate = record.completed_date || record.updated_at || null;
        if (!baseDate) return null;
        const normalizedType = String(record.maintenance_type || '').toLowerCase();
        let intervalDays = 60;
        if (normalizedType.includes('dinh ky') || normalizedType.includes('định kỳ') || normalizedType.includes('periodic')) intervalDays = 90;
        else if (normalizedType.includes('khan cap') || normalizedType.includes('khẩn cấp') || normalizedType.includes('emergency')) intervalDays = 35;
        else if (normalizedType.includes('sua chua') || normalizedType.includes('sửa chữa') || normalizedType.includes('repair')) intervalDays = 60;
        const dt = new Date(baseDate);
        if (Number.isNaN(dt.getTime())) return null;
        return new Date(dt.getTime() + intervalDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      };
      const nextDueDate = record.next_maintenance_due || record.next_due_date || record.meta?.next_due_date || eq.next_maintenance_due || inferNextDueDateFromRecord();
      const createdSource = mapSourceLabel(record.source || record.meta?.source, 'Thủ công');
      const estimatedCost = record.estimated_cost;
      const materialCost = record.material_cost ?? record.meta?.material_cost;
      const laborCost = record.labor_cost ?? record.meta?.labor_cost;
      const otherCost = record.other_cost ?? record.meta?.other_cost;
      const actualCost = record.actual_cost;
      const actualCostSource = mapSourceLabel(record.actual_cost_source || record.meta?.actual_cost_source, 'Nhập tay');
      const noteText = record.note || 'Hoàn tất và ghi nhận kết quả bảo dưỡng';

      const equipmentInfoRows = [
        { label: 'Tên trang bị', value: equipmentName },
        { label: 'Serial', value: serialNumber },
        { label: 'Mã trang bị', value: displayEquipmentCode },
        { label: 'Mã bản ghi', value: displayRecordCode },
        { label: 'Đơn vị quản lý', value: managedUnit }
      ];

      const maintenanceInfoRows = [
        { label: 'Loại bảo dưỡng', value: maintenanceType },
        { label: 'Kỹ thuật viên', value: record.technician || '--' },
        { label: 'Đơn vị thực hiện', value: executingUnit },
        { label: 'Người hoàn tất', value: completedBy },
        { label: 'Ngày bắt đầu', value: startedDate ? formatDate(startedDate) : '--' },
        { label: 'Ngày hoàn tất', value: completedDate ? formatDate(completedDate) : '--' },
        { label: 'Nội dung bảo dưỡng', value: maintenanceContent }
      ];

      const resultRows = [
        { label: 'Kết quả', value: completionStatus },
        { label: 'Trạng thái sau bảo dưỡng', value: statusAfterMaintenance },
        { label: 'Sức khỏe sau bảo dưỡng', value: Number.isFinite(healthAfterMaintenance) && healthAfterMaintenance > 0 ? `${healthAfterMaintenance}%` : '--' },
        { label: 'Lần bảo dưỡng tiếp theo', value: nextDueDate ? formatDate(nextDueDate) : '--' },
        { label: 'Nguồn tạo bản ghi', value: createdSource }
      ];

      const costRows = [
        { label: 'Chi phí dự kiến', value: formatCurrencyVn(estimatedCost) },
        { label: 'Chi phí vật tư', value: materialCost == null ? '--' : formatCurrencyVn(materialCost) },
        { label: 'Chi phí nhân công', value: laborCost == null ? '--' : formatCurrencyVn(laborCost) },
        { label: 'Chi phí phát sinh khác', value: otherCost == null ? '--' : formatCurrencyVn(otherCost) },
        { label: 'Tổng chi phí thực tế', value: formatCurrencyVn(actualCost) },
        { label: 'Nguồn tổng thực tế', value: actualCostSource }
      ];

      const renderMaintenanceDetailCard = (title, icon, rows) => (
        <div className="aim-detail-decision-item aim-detail-decision-item--maintenance">
          <span className="aim-maint-detail__section-title">{icon} {title}</span>
          <div className="aim-maint-detail__kv-list">
            {rows.map((row) => (
              <div key={row.label} className="aim-maint-detail__kv-row">
                <small>{row.label}</small>
                <strong>{row.value}</strong>
              </div>
            ))}
          </div>
        </div>
      );

      return (
        <div className="aim-modal-overlay aim-modal-overlay--prediction-detail" onClick={() => setShowPredictionDetailModal(false)}>
          <div className="aim-modal aim-modal--lg aim-modal--prediction-detail aim-modal--prediction-detail-maint" onClick={(e) => e.stopPropagation()}>
            <div className="aim-modal__header">
              <h3>{Icons.history} Chi tiết bảo dưỡng/sửa chữa</h3>
              <button className="aim-modal__close" onClick={() => setShowPredictionDetailModal(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="aim-modal__body">
              <div className="aim-maint-detail__hero">
                <div className="aim-maint-detail__hero-head">
                  <h4>{equipmentName}</h4>
                  <p>{serialNumber}</p>
                </div>
                <div className="aim-maint-detail__hero-chips">
                  <span>{Icons.maintenance} {maintenanceType}</span>
                  <span>{Icons.checkCircle} {completionStatus}</span>
                  <span>{Icons.calendar} Kỳ tới: {nextDueDate ? formatDate(nextDueDate) : '--'}</span>
                </div>
              </div>

              <div className="aim-detail-decision-grid">
                {renderMaintenanceDetailCard('Thông tin trang bị', Icons.box, equipmentInfoRows)}
                {renderMaintenanceDetailCard('Thông tin bảo dưỡng', Icons.maintenance, maintenanceInfoRows)}
                {renderMaintenanceDetailCard('Kết quả sau bảo dưỡng', Icons.checkCircle, resultRows)}
                {renderMaintenanceDetailCard('Chi phí', Icons.analytics, costRows)}
                <div className="aim-detail-decision-item aim-maint-detail__note">
                  <span className="aim-maint-detail__section-title">{Icons.fileText} Ghi chú</span>
                  <p>{noteText}</p>
                </div>
              </div>
            </div>

            <div className="aim-modal__actions">
              <button className="aim-btn aim-btn--ghost" onClick={() => setShowPredictionDetailModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      );
    }

    const health = Number(eq.condition_score || eq.health_score || 75);
    const wear = Math.max(0, 100 - health);
    const daysLeft = pred.predicted_date ? getDaysUntil(pred.predicted_date) : null;
    const riskColor = RISK_LEVELS[pred.risk_level]?.color || '#f59e0b';
    const riskBg = RISK_LEVELS[pred.risk_level]?.bg || 'rgba(245, 158, 11, 0.15)';
    const riskLabel = displayRiskLabel(pred.risk_level);
    const healthPercentColor = getHealthToneColor(health);
    const wearPercentColor = getWearToneColor(wear);
    const replacementRows = toArray(intelligenceData?.replacement_recommendation?.repair_vs_replace);
    const replacementDecision = replacementRows.find((row) => row?.equipment_id === (pred.equipment_id || eq.equipment_id)) || null;
    const latestSchedule = toArray(maintenanceSchedules)
      .filter((row) => row?.equipment_id === (pred.equipment_id || eq.equipment_id))
      .sort((a, b) => new Date(b.updated_at || b.created_at || b.scheduled_date || 0) - new Date(a.updated_at || a.created_at || a.scheduled_date || 0))[0] || null;
    const predictedSummary = pred.predicted_date
      ? `AI dự đoán thiết bị sẽ đến hạn vào ${formatDate(pred.predicted_date)} với mức rủi ro ${riskLabel}.`
      : 'AI chưa có mốc dự đoán cụ thể cho thiết bị này.';
    const aiRecommendedAction = replacementDecision
      ? (replacementDecision.decision === 'replace' || replacementDecision.recommendation === 'REPLACE'
        ? 'AI khuyến nghị nghiêng về thay mới sau khi đối chiếu rủi ro và chi phí.'
        : replacementDecision.decision === 'review'
          ? 'AI khuyến nghị thẩm định thêm trước khi chốt sửa hoặc thay mới.'
          : 'AI khuyến nghị tiếp tục bảo dưỡng theo chu kỳ.')
      : (getWorkflowStatusLabel(pred.status) === 'Đã đóng'
        ? 'AI ghi nhận thiết bị đã xử lý, chuyển sang theo dõi định kỳ.'
        : 'AI khuyến nghị ưu tiên xếp lịch bảo dưỡng phòng ngừa.');
    const handledSummary = latestSchedule
      ? `Đã xử lý qua lịch ${latestSchedule.maintenance_type || 'bảo dưỡng'} (${formatDate(latestSchedule.scheduled_date || latestSchedule.updated_at || latestSchedule.created_at)}) với trạng thái ${latestSchedule.status || 'pending'}.`
      : (getWorkflowStatusLabel(pred.status) === 'Đã đóng'
        ? 'Đã đánh dấu xử lý nhưng chưa có bản ghi lịch bảo dưỡng tương ứng.'
        : 'Chưa có hành động thực thi được ghi nhận.');
    const finalOutcomeSummary = getWorkflowStatusLabel(pred.status) === 'Đã đóng'
      ? (String(latestSchedule?.status || '').toLowerCase() === 'completed'
        ? 'Kết quả cuối: hoàn tất bảo dưỡng, thiết bị quay lại chế độ theo dõi.'
        : 'Kết quả cuối: đã xử lý bước đầu, cần xác nhận hoàn tất kỹ thuật.')
      : 'Kết quả cuối: đang chờ thực thi để kết luận hiệu quả xử lý.';
    const runChain = predictionRuns
      .filter((row) => row?.equipment_id === (pred.equipment_id || eq.equipment_id))
      .slice(0, 6);
    const workflowChain = workflowActions
      .filter((row) => (row?.source_ref?.equipment_id || row?.payload?.equipment_id) === (pred.equipment_id || eq.equipment_id))
      .slice(0, 6);

    return (
      <div className="aim-modal-overlay aim-modal-overlay--prediction-detail" onClick={() => setShowPredictionDetailModal(false)}>
        <div className="aim-modal aim-modal--xlg aim-modal--prediction-detail" onClick={(e) => e.stopPropagation()}>
          <div className="aim-modal__header">
            <h3>{Icons.brain} {t('Chi tiết dự đoán AI')}</h3>
            <button className="aim-modal__close" onClick={() => setShowPredictionDetailModal(false)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="aim-modal__body">
            <div className="aim-dashboard__stats aim-detail-modal__stats">
              <div className="aim-stat-card aim-detail-modal__stat aim-detail-modal__stat--wide">
                <div className="aim-stat-card__icon">{Icons.equipment}</div>
                <div className="aim-stat-card__content">
                  <span className="aim-stat-card__value aim-detail-modal__title">{eq.name || pred.equipment_name || t('Trang Bị')}</span>
                  <span className="aim-stat-card__label aim-detail-modal__sub">{eq.serial_number || t('Không có serial')}</span>
                </div>
              </div>
              <div className="aim-stat-card aim-detail-modal__stat">
                <div className="aim-stat-card__icon">{Icons.clock}</div>
                <div className="aim-stat-card__content">
                  <span className="aim-stat-card__value aim-detail-modal__title">{daysLeft === null ? '--' : daysLeft}</span>
                  <span className="aim-stat-card__label aim-detail-modal__sub">{daysLeft === null ? t('Chưa có ngày') : t('Ngày đến hạn')}</span>
                </div>
              </div>
              <div className="aim-stat-card aim-detail-modal__stat">
                <div className="aim-stat-card__icon">{Icons.alert}</div>
                <div className="aim-stat-card__content">
                  <span className="aim-stat-card__value aim-detail-modal__title" style={{ color: riskColor }}>{riskLabel}</span>
                  <span className="aim-stat-card__label aim-detail-modal__sub">{t('Mức rủi ro')}</span>
                </div>
              </div>
            </div>

            <div className="aim-prediction-result" style={{ marginTop: 12 }}>
              <div className="aim-prediction-result__header">
                <h4>{t('Phân tích kỹ thuật')}</h4>
                <span className="aim-risk-badge" style={{ backgroundColor: riskBg, color: riskColor }}>
                  {RISK_LEVELS[pred.risk_level]?.icon} {riskLabel}
                </span>
              </div>
              <div className="aim-an2__forecast-summary" style={{ marginBottom: 10 }}>
                <span>{t('Ngày Dự Đoán')}: <strong>{formatDate(pred.predicted_date)}</strong></span>
                <span>{t('Chu kỳ trung bình')}: <strong>{pred.average_interval_days || '--'} {t('ngày')}</strong></span>
                <span>{t('Trạng thái')}: <strong>{getWorkflowStatusLabel(pred.status)}</strong></span>
              </div>

              <div className="aim-overview-v2__bars aim-detail-modal__bars">
                <div className="aim-overview-v2__bar-row">
                  <span className="aim-detail-modal__bar-label">Sức khỏe thiết bị</span>
                  <div className="aim-overview-v2__bar-track">
                    <div style={{ width: `${health}%`, background: healthPercentColor }} />
                  </div>
                  <strong className="aim-detail-modal__bar-value" style={{ color: healthPercentColor }}>{health}%</strong>
                </div>
                <div className="aim-overview-v2__bar-row">
                  <span className="aim-detail-modal__bar-label">Hao mòn ước tính</span>
                  <div className="aim-overview-v2__bar-track aim-overview-v2__bar-track--future">
                    <div style={{ width: `${wear}%`, background: wearPercentColor }} />
                  </div>
                  <strong className="aim-detail-modal__bar-value" style={{ color: wearPercentColor }}>{wear}%</strong>
                </div>
              </div>

              <div className="aim-prediction-result__rationale">
                <span className="aim-prediction-result__label">{t('Giải thích AI')}</span>
                <p>{pred.rationale || t('Chưa có giải thích chi tiết từ mô hình.')}</p>
              </div>

              <div className="aim-detail-decision-grid">
                <div className="aim-detail-decision-item">
                  <span>AI dự đoán gì</span>
                  <p>{predictedSummary}</p>
                </div>
                <div className="aim-detail-decision-item">
                  <span>AI khuyến nghị gì</span>
                  <p>{aiRecommendedAction}</p>
                </div>
                <div className="aim-detail-decision-item">
                  <span>Đã xử lý thế nào</span>
                  <p>{handledSummary}</p>
                </div>
                <div className="aim-detail-decision-item">
                  <span>Kết quả cuối cùng</span>
                  <p>{finalOutcomeSummary}</p>
                </div>
              </div>

              <div className="aim-an2__forecast-alerts" style={{ marginTop: 10 }}>
                <div className="aim-an2__forecast-alert"><strong>{t('Khuyến nghị 1:')}</strong> Tạo lịch bảo dưỡng trước ngày {formatDate(pred.predicted_date)}.</div>
                <div className="aim-an2__forecast-alert"><strong>{t('Khuyến nghị 2:')}</strong> Theo dõi tần suất sử dụng theo tuần của đơn vị đang quản lý.</div>
                <div className="aim-an2__forecast-alert"><strong>{t('Khuyến nghị 3:')}</strong> Nếu rủi ro cao kéo dài, chuyển sang quy trình đánh giá thay thế.</div>
              </div>

              <div className="aim-detail-decision-grid" style={{ marginTop: 12 }}>
                <div className="aim-detail-decision-item">
                  <span>Chuỗi lịch sử - Lần chạy dự đoán</span>
                  {runChain.length > 0 ? runChain.map((row) => (
                    <p key={row.run_id || `${row.equipment_id}-${row.run_at}`} style={{ marginBottom: 4 }}>
                      {formatDate(row.run_at)} - điểm {row.ai_score ?? '--'} - {getWorkflowStatusLabel(row.maintenance_status)}
                    </p>
                  )) : <p>Chưa có dữ liệu lần chạy dự đoán cho thiết bị này.</p>}
                </div>
                <div className="aim-detail-decision-item">
                  <span>Chuỗi lịch sử - Hành động quy trình</span>
                  {workflowChain.length > 0 ? workflowChain.map((row) => (
                    <p key={row.action_id || `${row.title}-${row.updated_at || row.created_at}`} style={{ marginBottom: 4 }}>
                      {formatDate(row.updated_at || row.created_at)} - {row.action_type || 'quy trình'} - {getWorkflowStatusLabel(row.status)}
                    </p>
                  )) : <p>Chưa có hành động quy trình liên quan.</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="aim-modal__actions">
            <button className="aim-btn aim-btn--ghost" onClick={() => setShowPredictionDetailModal(false)}>{t('Đóng')}</button>
            {pred.prediction_id && pred.status !== 'resolved' && (
              <button
                className="aim-btn aim-btn--primary"
                onClick={async () => {
                  await handleUpdatePredictionStatus(pred.prediction_id, 'resolved');
                  setShowPredictionDetailModal(false);
                }}
              >
                {t('Đánh dấu đã xử lý')}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderMaintenanceScheduleModal = () => {
    const selectedEquipmentRow = equipmentById.get(scheduleForm.equipment_id) || null;
    const activeSchedules = selectedEquipmentRow
      ? maintenanceSchedules.filter((row) => row?.equipment_id === selectedEquipmentRow.equipment_id && ['pending', 'due', 'overdue', 'confirmed', 'in_progress'].includes(String(row.status || '').toLowerCase())).length
      : 0;
    const waitingSchedulesCount = maintenanceSchedules.filter((item) => ['pending', 'due', 'overdue'].includes(String(item.status || '').toLowerCase())).length;

    const normalizePriorityTone = (value) => {
      const raw = String(value || '').toLowerCase();
      if (raw.includes('cao') || raw.includes('high')) return 'high';
      if (raw.includes('thap') || raw.includes('thấp') || raw.includes('low')) return 'low';
      return 'medium';
    };

    const renderAutoCard = (item, index) => {
      const equipmentId = item?.equipment_id || item?.equipment?.equipment_id || item?.schedule_id || `auto-${index}`;
      const equipmentName = item?.equipment_name || item?.equipment?.name || 'Trang bị';
      const suggestedDate = item?.suggested_date || item?.scheduled_date || '--';
      const priorityText = item?.priority || item?.risk_level || 'Trung bình';
      const priorityTone = normalizePriorityTone(priorityText);
      const technicianId = String(item?.recommended_technician_id || item?.technician_id || '').trim();
      const suggestedTechnician = technicianId ? maintenanceTechnicianLookup.get(technicianId) : null;
      const technician = suggestedTechnician?.full_name || item?.recommended_technician || item?.technician || '';
      const recommendedTeam = item?.recommended_team || '';
      const override = autoScheduleOverrides[equipmentId] || {};
      const technicianIdDraft = String(override.technician_id || override.recommended_technician_id || technicianId).trim();
      const technicianDraft = technicianIdDraft
        ? (maintenanceTechnicianLookup.get(technicianIdDraft)?.full_name || technician)
        : '';
      const departmentDraft = technicianIdDraft
        ? (maintenanceTechnicianLookup.get(technicianIdDraft)?.profile?.assigned_workshop_unit || override.maintenance_department || recommendedTeam || '')
        : '';
      const assignmentLabel = item?.assignment_status_label || (technician ? 'AI đề cử' : 'Chưa phân công');
      const actionState = scheduleActionByEquipment[equipmentId];

      return (
        <article key={`${equipmentId}-${index}`} className="eqm-schedule-modal__item">
          <div className="eqm-schedule-modal__item-top">
            <strong>{equipmentName}</strong>
            <span className={`eqm-schedule-modal__priority eqm-schedule-modal__priority--${priorityTone}`}>{priorityText}</span>
          </div>

          <p className="eqm-schedule-modal__item-code">{item?.equipment_id || '--'} · {item?.maintenance_type || 'Đề xuất AI'}</p>

          <div className="eqm-schedule-modal__item-meta">
            <span>{Icons.calendar} {suggestedDate}</span>
            <span>{Icons.sparkles} AI đề xuất</span>
            <span>{Icons.users} {assignmentLabel}</span>
            {recommendedTeam ? <span>{Icons.users} {recommendedTeam}</span> : null}
          </div>

          <div className="eqm-form-group" style={{ marginTop: 8 }}>
            <label>Kỹ thuật viên bảo dưỡng</label>
            <select
              className="eqm-select"
              value={technicianIdDraft}
              onChange={(e) => {
                const selectedId = String(e.target.value || '').trim();
                const selectedTech = selectedId ? maintenanceTechnicianLookup.get(selectedId) : null;
                if (selectedId && !selectedTech) {
                  pushActionFeedback('error', `${equipmentName}: ID kỹ thuật viên không hợp lệ.`);
                  return;
                }
                setAutoScheduleOverrides((prev) => ({
                  ...prev,
                  [equipmentId]: {
                    ...(prev[equipmentId] || {}),
                    technician: selectedTech?.full_name || '',
                    recommended_technician: selectedTech?.full_name || '',
                    recommended_technician_id: selectedId,
                    technician_id: selectedId,
                    maintenance_department: selectedTech?.profile?.assigned_workshop_unit || '',
                    recommended_team: String(item?.recommended_team || '')
                  }
                }));
              }}
              disabled={technicianLoading}
            >
              <option value="">Chọn kỹ thuật viên</option>
              {maintenanceTechnicianOptions.map((tech) => (
                <option key={tech.soldier_id} value={tech.soldier_id}>
                  {(tech.service_number || tech.soldier_id)} · {tech.full_name} · {tech.profile?.assigned_workshop_unit || tech.unit || 'Chưa rõ đơn vị'}
                </option>
              ))}
            </select>
          </div>

          <div className="eqm-form-group" style={{ marginTop: 8 }}>
            <label>Thông tin kỹ thuật viên đã chọn</label>
            <input
              className="eqm-input"
              value={technicianIdDraft
                ? `${technicianDraft || '---'}${departmentDraft ? ` · ${departmentDraft}` : ''}`
                : 'Chưa chọn kỹ thuật viên'}
              readOnly
            />
          </div>

          <div className="eqm-schedule-modal__item-actions">
            <button
              type="button"
              className="eqm-btn eqm-btn--sm eqm-btn--outline"
              onClick={() => handleCreateSuggestedSchedule({
                ...item,
                equipment: item?.equipment || equipmentById.get(item?.equipment_id) || null,
                suggestedDate: item?.suggested_date || item?.scheduled_date || scheduleForm.scheduled_date,
                priorityLabel: priorityText,
                technician_id: technicianIdDraft || null,
                technician: String(technicianDraft || '').trim(),
                recommended_technician_id: technicianIdDraft || null,
                recommended_technician: String(technicianDraft || '').trim(),
                maintenance_department: String(departmentDraft || '').trim(),
                prediction: item?.prediction || null
              })}
              disabled={actionState === 'loading' || actionState === 'done'}
            >
              {actionState === 'loading' ? 'Đang tạo...' : actionState === 'done' ? 'Đã tạo' : (<>{Icons.plus} Tạo lịch</>)}
            </button>
          </div>
        </article>
      );
    };

    return (
      <div className="eqm-modal-overlay" onClick={() => setShowScheduleModal(false)}>
        <div className="eqm-modal eqm-modal--schedule" onClick={(e) => e.stopPropagation()}>
          <div className="eqm-modal__header eqm-schedule-modal__header">
            <div className="eqm-schedule-modal__head-main">
              <span className="eqm-schedule-modal__head-icon">{Icons.maintenance}</span>
              <div className="eqm-schedule-modal__head-text">
                <h3>Tạo lịch bảo dưỡng</h3>
                <p>Thiết lập lịch bảo dưỡng thủ công hoặc tạo hàng loạt từ gợi ý AI</p>
              </div>
            </div>
            <button className="eqm-modal__close" onClick={() => setShowScheduleModal(false)}>{Icons.x}</button>
          </div>

          <div className="eqm-modal__body eqm-schedule-modal__body">
            <div className="eqm-schedule-modal__hero">
              <div className="eqm-schedule-modal__hero-copy">
                <p className="eqm-schedule-modal__eyebrow">Điều phối bảo dưỡng</p>
                <h4>Luồng tạo lịch trung tâm cho quản trị trang bị</h4>
              </div>
              <div className="eqm-schedule-modal__hero-kpis">
                <div className="eqm-schedule-modal__hero-kpi"><span>Gợi ý AI</span><strong>{autoSchedules.length}</strong></div>
                <div className="eqm-schedule-modal__hero-kpi"><span>Lịch đang chờ</span><strong>{waitingSchedulesCount}</strong></div>
                <div className="eqm-schedule-modal__hero-kpi"><span>Trang bị chọn</span><strong>{selectedEquipmentRow?.serial_number || selectedEquipmentRow?.equipment_id || '--'}</strong></div>
              </div>
            </div>

            <div className="eqm-schedule-modal__switch">
              <button
                type="button"
                className={`eqm-schedule-modal__switch-btn ${scheduleMode === 'manual' ? 'is-active' : ''}`}
                onClick={() => setScheduleMode('manual')}
              >
                <span>{Icons.fileText} Tạo thủ công</span>
                <small>Nhập chi tiết lịch theo biểu mẫu</small>
              </button>
              <button
                type="button"
                className={`eqm-schedule-modal__switch-btn ${scheduleMode === 'auto' ? 'is-active' : ''}`}
                onClick={() => setScheduleMode('auto')}
              >
                <span>{Icons.brain} Tạo tự động từ AI</span>
                <small>Tạo nhanh từ danh sách đề xuất</small>
              </button>
            </div>

            {scheduleMode === 'manual' && (
              <div className="eqm-schedule-modal__manual-grid">
                <section className="eqm-schedule-modal__section eqm-schedule-modal__section--equipment">
                  <div className="eqm-schedule-modal__section-head">
                    <h4>{Icons.box} Trang bị mục tiêu</h4>
                    <span>{Icons.shield} Bắt buộc chọn đúng trang bị</span>
                  </div>

                  <div className="eqm-form-group eqm-schedule-modal__field-highlight">
                    <label>Trang bị</label>
                    <select
                      className="eqm-select"
                      value={scheduleForm.equipment_id}
                      onChange={(e) => setScheduleForm((prev) => ({ ...prev, equipment_id: e.target.value }))}
                    >
                      <option value="">Chọn trang bị</option>
                      {equipment.map((item) => (
                        <option key={item.equipment_id} value={item.equipment_id}>
                          {(item.name || 'Trang bị')} - {item.serial_number || item.equipment_id}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedEquipmentRow ? (
                    <div className="eqm-schedule-modal__equipment-card">
                      <h5>{selectedEquipmentRow.name || 'Trang bị'}</h5>
                      <p>{selectedEquipmentRow.serial_number || selectedEquipmentRow.equipment_id}</p>
                      <div className="eqm-schedule-modal__equipment-meta">
                        <span>{Icons.clock} Hạn gần nhất: {formatDate(selectedEquipmentRow.next_maintenance_due)}</span>
                        <span>{Icons.activity} Sức khỏe: {selectedEquipmentRow.condition_score ?? '--'}%</span>
                        <span>{Icons.alert} Lịch đang mở: {activeSchedules}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="eqm-schedule-modal__equipment-placeholder">Chọn trang bị để xem tóm tắt thông tin trước khi tạo lịch.</div>
                  )}
                </section>

                <section className="eqm-schedule-modal__section">
                  <div className="eqm-schedule-modal__section-head">
                    <h4>{Icons.calendar} Kế hoạch thời gian</h4>
                  </div>
                  <div className="eqm-schedule-modal__grid">
                    <div className="eqm-form-group eqm-schedule-modal__field-highlight eqm-schedule-modal__field-highlight--critical">
                      <label>Ngày dự kiến bảo dưỡng</label>
                      <ViDatePicker
                        className="eqm-schedule-modal__datepicker"
                        value={scheduleForm.scheduled_date}
                        onChange={(e) => setScheduleForm((prev) => ({ ...prev, scheduled_date: e.target.value }))}
                      />
                    </div>

                    <div className="eqm-form-group">
                      <label>Loại bảo dưỡng</label>
                      <select
                        className="eqm-select"
                        value={scheduleForm.maintenance_type}
                        onChange={(e) => setScheduleForm((prev) => ({ ...prev, maintenance_type: e.target.value }))}
                      >
                        <option value="Định kỳ">Định kỳ</option>
                        <option value="Khẩn cấp">Khẩn cấp</option>
                        <option value="Sửa chữa">Sửa chữa</option>
                        <option value="Kiểm tra chuyên sâu">Kiểm tra chuyên sâu</option>
                      </select>
                    </div>

                    <div className="eqm-form-group">
                      <label>Mức ưu tiên</label>
                      <select
                        className="eqm-select"
                        value={scheduleForm.priority}
                        onChange={(e) => setScheduleForm((prev) => ({ ...prev, priority: e.target.value }))}
                      >
                        <option value="Cao">Cao</option>
                        <option value="Trung bình">Trung bình</option>
                        <option value="Thấp">Thấp</option>
                      </select>
                    </div>
                  </div>
                </section>

                <section className="eqm-schedule-modal__section">
                  <div className="eqm-schedule-modal__section-head">
                    <h4>{Icons.users} Nhân sự và ghi chú</h4>
                  </div>
                  {technicianLoading && (
                    <div className="eqm-schedule-modal__equipment-placeholder" style={{ marginBottom: 10 }}>
                      Đang tải gợi ý kỹ thuật viên từ Trung tâm quân nhân...
                    </div>
                  )}
                  {!technicianLoading && (
                    <div className="eqm-schedule-modal__equipment-placeholder" style={{ marginBottom: 10 }}>
                      {Icons.sparkles} {scheduleForm.technician_id ? 'Phân công thủ công' : 'Chưa phân công'}
                    </div>
                  )}
                  <div className="eqm-schedule-modal__grid">
                    <div className="eqm-form-group">
                      <label>Kỹ thuật viên bảo dưỡng</label>
                      <select
                        className="eqm-select"
                        value={scheduleForm.technician_id || ''}
                        onChange={(e) => {
                          const selectedId = String(e.target.value || '').trim();
                          const selectedTech = maintenanceTechnicianLookup.get(selectedId);

                          if (selectedId && !selectedTech) {
                            setScheduleMessage('ID kỹ thuật viên không hợp lệ. Vui lòng chọn trong danh sách.');
                            return;
                          }

                          setScheduleForm((prev) => ({
                            ...prev,
                            technician_id: selectedId,
                            technician: selectedTech?.full_name || '',
                            maintenance_department: selectedTech?.profile?.assigned_workshop_unit || ''
                          }));
                        }}
                      >
                        <option value="">Chọn kỹ thuật viên</option>
                        {maintenanceTechnicianOptions.map((item) => (
                          <option key={item.soldier_id} value={item.soldier_id}>
                            {(item.service_number || item.soldier_id)} · {item.full_name} · {item.profile?.assigned_workshop_unit || item.unit || 'Chưa rõ đơn vị'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="eqm-form-group">
                      <label>Tổ/Bộ phận bảo dưỡng</label>
                      <input
                        className="eqm-input"
                        value={scheduleForm.maintenance_department}
                        onChange={(e) => setScheduleForm((prev) => ({ ...prev, maintenance_department: e.target.value }))}
                        placeholder="VD: Tổ kỹ thuật xe cơ giới"
                      />
                    </div>

                    <div className="eqm-form-group eqm-form-group--full">
                      <label>Thông tin kỹ thuật viên đã chọn</label>
                      <input
                        className="eqm-input"
                        value={scheduleForm.technician_id
                          ? `${scheduleForm.technician || '---'}${scheduleForm.maintenance_department ? ` · ${scheduleForm.maintenance_department}` : ''}`
                          : 'Chưa chọn kỹ thuật viên'}
                        readOnly
                      />
                    </div>

                    <div className="eqm-form-group eqm-form-group--full">
                      <label>Ghi chú</label>
                      <textarea
                        className="eqm-textarea"
                        rows={3}
                        value={scheduleForm.note}
                        onChange={(e) => setScheduleForm((prev) => ({ ...prev, note: e.target.value }))}
                        placeholder="Nội dung công việc bảo dưỡng"
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {scheduleMode === 'auto' && (
              <div className="eqm-schedule-modal__auto">
                <div className="eqm-schedule-modal__summary">
                  <span className="eqm-schedule-modal__summary-chip">{Icons.sparkles} Tổng đề xuất AI: <strong>{autoSchedules.length}</strong></span>
                  <span className="eqm-schedule-modal__summary-chip">{Icons.clock} Lịch đang chờ: <strong>{waitingSchedulesCount}</strong></span>
                </div>

                <div className="eqm-schedule-modal__list">
                  {autoSchedules.slice(0, 10).map((item, idx) => renderAutoCard(item, idx))}
                  {autoSchedules.length === 0 && <p className="eqm-schedule-modal__empty">Hiện chưa có đề xuất AI để tạo lịch tự động.</p>}
                </div>
              </div>
            )}

            {scheduleMessage && <div className="eqm-schedule-modal__message">{scheduleMessage}</div>}
          </div>

          <div className="eqm-modal__actions eqm-schedule-modal__actions">
            <div className="eqm-schedule-modal__actions-hint">
              {scheduleMode === 'manual' ? 'Kiểm tra trang bị và ngày dự kiến trước khi xác nhận tạo lịch.' : 'Bạn có thể tạo từng lịch hoặc dùng tạo hàng loạt từ AI.'}
            </div>
            <button type="button" className="eqm-btn eqm-btn--ghost" onClick={() => setShowScheduleModal(false)}>{Icons.x} Đóng</button>
            {scheduleMode === 'manual' ? (
              <button type="button" className="eqm-btn eqm-btn--primary" onClick={handleSubmitManualSchedule} disabled={scheduleSubmitting}>
                {scheduleSubmitting ? 'Đang tạo...' : <>{Icons.check} Xác nhận tạo lịch</>}
              </button>
            ) : (
              <button type="button" className="eqm-btn eqm-btn--primary" onClick={handleSubmitAutoScheduleBatch} disabled={scheduleSubmitting || autoSchedules.length === 0}>
                {scheduleSubmitting ? 'Đang xử lý...' : <>{Icons.brain} Tạo hàng loạt từ AI</>}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderCompletionDialog = () => {
    if (!completionDialog?.open || !completionDialog?.schedule) return null;
    const target = completionDialog.schedule;
    const equipmentName = target?.equipment?.name || target?.equipment_name || target?.equipment_id || 'Trang bị';

    return (
      <div className="aim-modal-overlay" onClick={() => setCompletionDialog({ open: false, schedule: null, condition_score_after: '' })}>
        <div className="aim-modal aim-modal--md aim-modal--completion" onClick={(e) => e.stopPropagation()}>
          <div className="aim-modal__header">
            <h3>{Icons.checkCircle} Hoàn tất bảo dưỡng</h3>
            <button className="aim-modal__close" onClick={() => setCompletionDialog({ open: false, schedule: null, condition_score_after: '' })}>
              {Icons.x}
            </button>
          </div>
          <div className="aim-modal__body aim-completion-dialog__body">
            <p className="aim-completion-dialog__equipment"><strong>Thiết bị:</strong> {equipmentName}</p>
            <div className="aim-form-group aim-completion-dialog__field">
              <label>Điểm tình trạng sau bảo dưỡng (tùy chọn)</label>
              <input
                className="aim-input"
                type="number"
                min="0"
                max="100"
                value={completionDialog.condition_score_after}
                onChange={(e) => setCompletionDialog((prev) => ({ ...prev, condition_score_after: e.target.value }))}
                placeholder="Để trống để hệ thống tự suy luận theo nghiệp vụ"
              />
            </div>
            <p className="aim-mini-text aim-completion-dialog__hint">
              Để trống nếu muốn hệ thống tự suy luận theo dữ liệu thực tế. Hệ thống không tự động đẩy lên 100%.
            </p>
          </div>
          <div className="aim-modal__actions">
            <button className="aim-btn aim-btn--ghost" onClick={() => setCompletionDialog({ open: false, schedule: null, condition_score_after: '' })}>
              Hủy
            </button>
            <button
              className="aim-btn aim-btn--primary"
              onClick={handleConfirmScheduleCompleted}
              disabled={Boolean(scheduleStatusUpdating[target?.schedule_id])}
            >
              {scheduleStatusUpdating[target?.schedule_id] ? 'Đang hoàn tất...' : <>{Icons.checkCircle} Xác nhận hoàn tất</>}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const StockWorkflowStatusModal = () => {
    if (!stockStatusModal?.open || !stockStatusModal?.workflow) return null;

    const workflow = stockStatusModal.workflow;
    const nextStatus = stockStatusModal.nextStatus;
    const statusLabelMap = {
      draft: 'Nháp',
      pending_approval: 'Chờ phê duyệt',
      approved: 'Đã duyệt',
      in_progress: 'Đang xử lý',
      completed: 'Hoàn tất',
      closed: 'Đóng'
    };

    const closeModal = () => {
      setStockStatusModal({
        open: false,
        workflow: null,
        nextStatus: '',
        note: '',
        received_quantity: '',
        actual_replacement_cost: '',
        replacement_equipment_id: '',
        errors: {},
        submitting: false
      });
    };

    const handleModalKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!stockStatusModal.submitting) closeModal();
      }
      if (event.key === 'Enter' && !event.shiftKey) {
        const targetTag = String(event.target?.tagName || '').toLowerCase();
        if (targetTag !== 'textarea') {
          event.preventDefault();
          if (!stockStatusModal.submitting) handleSubmitStockStatusModal();
        }
      }
    };

    return (
      <div className="aim-modal-overlay" onClick={() => (!stockStatusModal.submitting ? closeModal() : null)}>
        <div className="aim-modal aim-modal--md" onClick={(e) => e.stopPropagation()} onKeyDown={handleModalKeyDown} tabIndex={-1}>
          <div className="aim-modal__header">
            <h3>{Icons.checkCircle} Cập nhật trạng thái tác vụ</h3>
            <button className="aim-modal__close" onClick={closeModal}>
              {Icons.x}
            </button>
          </div>
          <div className="aim-modal__body">
            <p><strong>Mã tác vụ:</strong> {formatStockWorkflowCode(workflow.workflow_id)}</p>
            <p><strong>Loại:</strong> {workflow.type === 'shortage_request' ? 'Phiếu đề nghị nhập kho' : 'Phiếu đề nghị thay thế'}</p>
            <p><strong>Trạng thái mới:</strong> {statusLabelMap[nextStatus] || nextStatus}</p>

            <div className="aim-form-group" style={{ marginTop: 10 }}>
              <label>Ghi chú bắt buộc</label>
              <textarea
                className="aim-textarea"
                rows={3}
                value={stockStatusModal.note}
                autoFocus
                onChange={(e) => {
                  const note = e.target.value;
                  setStockStatusModal((prev) => {
                    const next = { ...prev, note };
                    const errors = { ...(prev.errors || {}) };
                    if (String(note || '').trim()) delete errors.note;
                    return { ...next, errors };
                  });
                }}
                placeholder="Nhập ghi chú xử lý"
              />
              {stockStatusModal?.errors?.note && <div className="aim-input-error">{stockStatusModal.errors.note}</div>}
            </div>

            {nextStatus === 'completed' && workflow.type === 'shortage_request' && (
              <div className="aim-form-group" style={{ marginTop: 10 }}>
                <label>Số lượng nhập kho (bắt buộc)</label>
                <input
                  className="aim-input"
                  type="number"
                  min="1"
                  value={stockStatusModal.received_quantity}
                  onChange={(e) => {
                    const value = e.target.value;
                    setStockStatusModal((prev) => {
                      const errors = { ...(prev.errors || {}) };
                      const n = Number(value);
                      if (Number.isFinite(n) && n > 0) delete errors.received_quantity;
                      return { ...prev, received_quantity: value, errors };
                    });
                  }}
                  placeholder="VD: 25"
                />
                {stockStatusModal?.errors?.received_quantity && <div className="aim-input-error">{stockStatusModal.errors.received_quantity}</div>}
              </div>
            )}

            {nextStatus === 'completed' && workflow.type === 'replacement_request' && (
              <>
                <div className="aim-form-group" style={{ marginTop: 10 }}>
                  <label>Chi phí thay thế thực tế (bắt buộc)</label>
                  <input
                    className="aim-input"
                    type="number"
                    min="1"
                    value={stockStatusModal.actual_replacement_cost}
                    onChange={(e) => {
                      const value = e.target.value;
                      setStockStatusModal((prev) => {
                        const errors = { ...(prev.errors || {}) };
                        const n = Number(value);
                        if (Number.isFinite(n) && n > 0) delete errors.actual_replacement_cost;
                        return { ...prev, actual_replacement_cost: value, errors };
                      });
                    }}
                    placeholder="VD: 45000000"
                  />
                  {stockStatusModal?.errors?.actual_replacement_cost && <div className="aim-input-error">{stockStatusModal.errors.actual_replacement_cost}</div>}
                </div>
                <div className="aim-form-group" style={{ marginTop: 10 }}>
                  <label>Mã trang bị mới (không bắt buộc)</label>
                  <input
                    className="aim-input"
                    type="text"
                    value={stockStatusModal.replacement_equipment_id}
                    onChange={(e) => setStockStatusModal((prev) => ({ ...prev, replacement_equipment_id: e.target.value }))}
                    placeholder="VD: EQ-NEW-001"
                  />
                </div>
              </>
            )}
          </div>
          <div className="aim-modal__actions">
            <button className="aim-btn aim-btn--ghost" onClick={closeModal}>
              Hủy
            </button>
            <button className="aim-btn aim-btn--primary" onClick={handleSubmitStockStatusModal} disabled={stockStatusModal.submitting}>
              {stockStatusModal.submitting ? 'Đang cập nhật...' : 'Xác nhận cập nhật'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // GUIDE MODAL
  // ==========================================
  const renderGuideModal = () => (
    <div className="aim-modal-overlay" onClick={() => setShowGuideModal(false)}>
      <div className="aim-modal aim-modal--xlg" onClick={e => e.stopPropagation()}>
        <div className="aim-modal__header">
          <h3>{Icons.sparkles} {t('Hướng dẫn sử dụng AI Dự báo')}</h3>
          <button className="aim-modal__close" onClick={() => setShowGuideModal(false)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="aim-modal__body aim-guide-content">
          <div className="aim-guide-section">
            <h4>{Icons.cpu} {tr('1. Dự báo nhanh (Tổng quan)', '1. Quick forecast (Overview)')}</h4>
            <p>{tr('Bước 1: Chọn trang bị từ danh sách bên dưới', 'Step 1: Select equipment from the list below')}</p>
            <p>{tr('Bước 2: Nhập thông tin sử dụng (giờ chạy, tần suất, v.v...)', 'Step 2: Enter usage data (run hours, frequency, etc.)')}</p>
            <p>{tr('Bước 3: Nhấn "Dự đoán với AI" để xem kết quả dự báo ngay', 'Step 3: Click "Predict with AI" to view forecast results instantly')}</p>
            <p><strong>{tr('Kết quả:', 'Result:')}</strong> {tr('Ngày bảo dưỡng dự kiến, mức rủi ro, phân tích chi tiết', 'Estimated maintenance date, risk level, and detailed analysis')}</p>
          </div>

          <div className="aim-guide-section">
            <h4>{Icons.brain} {tr('2. Phân tích AI (Bảo dưỡng → Dự đoán AI)', '2. AI analysis (Maintenance -> AI Prediction)')}</h4>
            <p><strong>{tr('Chế độ 1: Database', 'Mode 1: Database')}</strong></p>
            <ul>
              <li>{tr('Chọn "Dùng dữ liệu trực tiếp từ database"', 'Choose "Use direct data from database"')}</li>
              <li>{tr('Hệ thống sẽ đọc tất cả lịch sử sử dụng, bảo dưỡng, tồn kho từ CSDL', 'The system reads all usage, maintenance, and inventory history from the database')}</li>
              <li>{tr('AI tự động tạo mô hình dự báo cho toàn bộ trang bị', 'AI automatically builds forecast models for all equipment')}</li>
              <li>{tr('Nhấn "Phân tích & tạo cảnh báo" để bắt đầu', 'Click "Analyze & create alerts" to start')}</li>
            </ul>
            <p><strong>{tr('Chế độ 2: CSV Upload', 'Mode 2: CSV upload')}</strong></p>
            <ul>
              <li>{tr('Chọn "Dùng dữ liệu CSV đã xuất từ trang bị" trong phần Trang bị → Xuất CSV cho AI', 'Choose "Use CSV data exported from equipment" in Equipment -> Export CSV for AI')}</li>
              <li>{tr('Upload file CSV hoặc dán dữ liệu vào hộp text', 'Upload a CSV file or paste data into the text box')}</li>
              <li>{tr('Nhấn "Phân tích & tạo cảnh báo"', 'Click "Analyze & create alerts"')}</li>
            </ul>
            <p><strong>{tr('Kết quả:', 'Result:')}</strong> {tr('Tổng số cảnh báo, lịch bảo dưỡng AI tự động tạo, đề xuất hành động', 'Total alerts, auto-generated AI maintenance schedules, and action recommendations')}</p>
          </div>

          <div className="aim-guide-section">
            <h4>{Icons.alert} {tr('3. Cảnh báo và Xử lý', '3. Alerts and processing')}</h4>
            <p>• <strong>{tr('Nguy hiểm (Đỏ):', 'Danger (Red):')}</strong> {tr('Xử lý ngay lập tức - rủi ro hỏng cao', 'Handle immediately - high failure risk')}</p>
            <p>• <strong>{tr('Cảnh báo (Vàng):', 'Warning (Yellow):')}</strong> {tr('Xử lý trong vòng 1-3 ngày - sắp đến hạn bảo dưỡng', 'Handle within 1-3 days - nearing maintenance due date')}</p>
            <p>• <strong>{tr('Thông tin (Xanh):', 'Info (Blue):')}</strong> {tr('Lên lịch bình thường - nằm trong 30 ngày tới', 'Schedule normally - within next 30 days')}</p>
            <p>{tr('Nhấn "Đã xử lý" để đánh dấu xong, hoặc "Chi tiết" để xem thêm thông tin', 'Click "Resolved" to mark complete, or "Detail" to view more information')}</p>
          </div>

          <div className="aim-guide-section">
            <h4>{Icons.analytics} 4. Phân tích Trend</h4>
            <p><strong>Dashboard phân tích cho thấy:</strong></p>
            <ul>
              <li>Phân bố mức độ rủi ro toàn bộ trang bị</li>
              <li>Hiệu suất xử lý cảnh báo</li>
              <li>Phân tích theo loại trang bị (vũ khí, phương tiện, v.v...)</li>
              <li>Phân bố sức khỏe thiết bị (bánh pie, biểu đồ chi tiết)</li>
            </ul>
          </div>

          <div className="aim-guide-section">
            <h4>{Icons.calendar} 5. Dữ liệu cần chuẩn bị</h4>
            <p><strong>Bắt buộc:</strong></p>
            <ul>
              <li>Danh sách trang bị (tên, serial, loại, model, tuổi thọ)</li>
              <li>Lịch sử sử dụng (giờ chạy, km, ngày, đơn vị đang dùng)</li>
              <li>Lịch sử bảo dưỡng (ngày, nội dung, chi phí)</li>
            </ul>
            <p><strong>Tùy chọn (tăng độ chính xác):</strong></p>
            <ul>
              <li>Dữ liệu thời tiết (mưa, ngày mưa nhiều = tăng hao mòn)</li>
              <li>Dữ liệu tập huấn (tháng có tập huấn = tăng sử dụng)</li>
              <li>Danh sách đơn vị quân sự (để tính ngữ cảnh)</li>
            </ul>
          </div>

          <div className="aim-guide-section aim-guide-tips">
            <h4>{Icons.sparkles} {tr('Mẹo & Thủ thuật', 'Tips & tricks')}</h4>
            <div className="aim-tip">
              <strong>{tr('✓ Tùy chỉnh mô hình:', '✓ Customize model:')}</strong> {tr('Chọn "Database" để AI học từ lịch sử, hoặc "CSV" để test mô hình riêng', 'Choose "Database" for AI to learn from history, or "CSV" to test a custom model')}
            </div>
            <div className="aim-tip">
              <strong>{tr('✓ Kiểm tra kết quả:', '✓ Verify results:')}</strong> {tr('Lịch sử → Xem tất cả dự đoán đã tạo, so sánh với thực tế', 'History -> View all generated predictions and compare with actual outcomes')}
            </div>
            <div className="aim-tip">
              <strong>{tr('✓ Export dữ liệu:', '✓ Export data:')}</strong> {tr('Trang bị → Xuất CSV cho AI → Lưu file → Dùng cho báo cáo', 'Equipment -> Export CSV for AI -> Save file -> Use for reporting')}
            </div>
            <div className="aim-tip">
              <strong>{tr('✓ Theo dõi trực tiếp:', '✓ Live monitoring:')}</strong> {tr('Tổng quan → Xem tất cả cảnh báo mới nhất, setup alert email nếu có', 'Overview -> View latest alerts, set up email alerts if needed')}
            </div>
          </div>

          <div className="aim-guide-example">
            <h4>{tr('Workflow hoàn chỉnh', 'Complete workflow example')}</h4>
            <ol className="aim-guide-steps">
              <li><strong>{tr('Chuẩn bị dữ liệu', 'Prepare data')}</strong> - {tr('Nhập trang bị + lịch sử trong 2 tháng qua', 'Enter equipment and history from the last 2 months')}</li>
              <li><strong>{tr('Chạy phân tích', 'Run analysis')}</strong> - {tr('Bảo dưỡng → Dự đoán AI → Chọn Database → Phân tích', 'Maintenance -> AI Prediction -> Choose Database -> Analyze')}</li>
              <li><strong>{tr('Xem kết quả', 'Review results')}</strong> - {tr('Tổng quan → Xem 4 stat card (trang bị, dự đoán, cảnh báo)', 'Overview -> Check 4 stat cards (equipment, predictions, alerts)')}</li>
              <li><strong>{tr('Xử lý cảnh báo', 'Handle alerts')}</strong> - {tr('Cảnh báo → Lọc Nguy hiểm → Nhấn "Xử lý"', 'Alerts -> Filter Danger -> Click "Process"')}</li>
              <li><strong>{tr('Lên lịch bảo dưỡng', 'Schedule maintenance')}</strong> - {tr('Dự đoán → Chọn trang bị → Nhấn "+ Tạo lịch bảo dưỡng"', 'Prediction -> Select equipment -> Click "+ Create maintenance schedule"')}</li>
              <li><strong>{tr('Theo dõi trend', 'Track trends')}</strong> - {tr('Phân tích → Xem biểu đồ rủi ro, sức khỏe, trend theo thời gian', 'Analytics -> View risk, health, and time-based trend charts')}</li>
            </ol>
          </div>
        </div>
        <div className="aim-modal__actions">
          <button className="aim-btn aim-btn--primary" onClick={() => setShowGuideModal(false)}>
            {t('Đóng hướng dẫn')}
          </button>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // BATCH MODAL
  // ==========================================
  const renderBatchModal = () => (
    <div className="aim-modal-overlay" onClick={() => setShowBatchModal(false)}>
      <div className="aim-modal aim-modal--lg" onClick={e => e.stopPropagation()}>
        <div className="aim-modal__header">
          <h3>{Icons.zap} {t('Dự đoán hàng loạt')}</h3>
          <button className="aim-modal__close" onClick={() => setShowBatchModal(false)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="aim-modal__body">
          <div className="aim-batch-progress">
            <div className="aim-batch-progress__bar">
              <div
                className="aim-batch-progress__fill"
                style={{ width: `${equipment.length > 0 ? (batchPredictions.length / equipment.length) * 100 : 0}%` }}
              ></div>
            </div>
            <span className="aim-batch-progress__text">
              {batchPredictions.length} / {equipment.length} {t('Trang Bị').toLowerCase()} {t('đã phân tích')}
            </span>
          </div>

          <div className="aim-batch-list">
            {batchPredictions.map(pred => (
              <div key={pred.equipment_id} className="aim-batch-item">
                <div className="aim-batch-item__info">
                  <strong>{pred.equipment?.name}</strong>
                  <span>{pred.equipment?.category}</span>
                </div>
                <span className="aim-batch-item__date">{formatDate(pred.predicted_date)}</span>
                <span
                  className="aim-risk-badge aim-risk-badge--sm"
                  style={{
                    backgroundColor: RISK_LEVELS[pred.risk_level]?.bg,
                    color: RISK_LEVELS[pred.risk_level]?.color
                  }}
                >
                  {pred.risk_level}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="aim-modal__actions">
          <button className="aim-btn aim-btn--primary" onClick={() => setShowBatchModal(false)}>
            {t('Hoàn tất')}
          </button>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // MAIN RENDER
  // ==========================================
  return (
    <div className="aim-container aim-container--no-sidebar admin-portal-theme">
      {/* Main Content */}
      <main className="aim-main">
        <header className="sm-header">
          <div className="sm-header__info">
            <h1 className="sm-header__title">
              {activeSection === 'dashboard'
                ? t('Bảng điều hành')
                : (navItems.find(n => n.id === activeSection)?.label || t('Tổng quan'))}
            </h1>
            <p className="sm-header__subtitle">
              {activeSection === 'dashboard' && t('Tổng quan toàn bộ hệ thống bảo trì trang bị theo AI')}
              {activeSection === 'predict' && t('Tạo dự đoán lịch bảo dưỡng từ dữ liệu vận hành')}
              {activeSection === 'alerts' && t('Theo dõi cảnh báo sớm và xử lý rủi ro kỹ thuật')}
              {activeSection === 'history' && t('Tra cứu toàn bộ lịch sử dự đoán và bảo trì đã ghi nhận')}
              {activeSection === 'analytics' && t('Phân tích xu hướng hỏng hóc, hiệu suất và độ tin cậy')}
              {activeSection === 'intelligence' && t('Trung tâm điều phối AI cho kế hoạch bảo trì toàn hệ thống')}
            </p>
          </div>
          <button
            type="button"
            className="sm-btn sm-btn--primary aim-btn aim-btn--primary"
            onClick={() => setActiveSection('intelligence')}
          >
            <span className="sm-btn__icon">{Icons.sparkles}</span>
            {t('Trung tâm AI')}
          </button>
        </header>

        <div className="aim-content">
          {activeSection === 'dashboard' && renderDashboard()}
          {activeSection === 'predict' && renderPredict()}
          {activeSection === 'alerts' && renderAlerts()}
          {activeSection === 'history' && renderHistory()}
          {activeSection === 'analytics' && renderAnalytics()}
          {activeSection === 'intelligence' && renderIntelligence()}
        </div>
      </main>

      {/* Batch Modal */}
      {showBatchModal && renderBatchModal()}

      {/* Maintenance Schedule Modal */}
      {showScheduleModal && renderMaintenanceScheduleModal()}

      {/* Prediction Detail Modal */}
      {showPredictionDetailModal && renderPredictionDetailModal()}

      {completionDialog.open && renderCompletionDialog()}

      {stockStatusModal.open && <StockWorkflowStatusModal />}

      {/* Guide Modal */}
      {showGuideModal && renderGuideModal()}
    </div>
  );
}

export default AiMaintenanceModule;

