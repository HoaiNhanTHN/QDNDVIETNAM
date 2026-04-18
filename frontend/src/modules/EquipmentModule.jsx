import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import LogoPng from '../Images/Logo.png';
import ViDatePicker from '../components/ViDatePicker.jsx';
import './EquipmentModule.css';
import './SoldierModule.css';

// ============================================
// SVG ICONS
// ============================================
const Icons = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  ),
  equipment: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  ),
  list: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
  maintenance: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  ai: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3m9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3" />
    </svg>
  ),
  box: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  activity: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
    </svg>
  ),
  checkCircle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  alertTriangle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  xCircle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  mapPin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  edit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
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
  eye: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  barChart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  trendUp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />
    </svg>
  ),
  filter: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  ),
  zap: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  target: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  truck: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
      <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
    </svg>
  ),
  radio: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="2"/>
      <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>
    </svg>
  ),
  crosshair: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/>
    </svg>
  ),
  qrCode: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="8" height="8" rx="1"/><rect x="14" y="2" width="8" height="8" rx="1"/>
      <rect x="2" y="14" width="8" height="8" rx="1"/><rect x="14" y="14" width="4" height="4" rx="0.5"/>
      <line x1="22" y1="14" x2="22" y2="14.01"/><line x1="22" y1="18" x2="22" y2="22"/>
      <line x1="18" y1="22" x2="18" y2="22.01"/>
    </svg>
  ),
  image: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>
  ),
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  building: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/>
      <line x1="8" y1="6" x2="8" y2="6.01"/><line x1="16" y1="6" x2="16" y2="6.01"/><line x1="12" y1="6" x2="12" y2="6.01"/>
      <line x1="8" y1="10" x2="8" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/>
      <line x1="8" y1="14" x2="8" y2="14.01"/><line x1="16" y1="14" x2="16" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/>
    </svg>
  ),
  fileText: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  sortAsc: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
    </svg>
  ),
  sortDesc: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>
    </svg>
  ),
  tag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>
    </svg>
  ),
  clipboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  )
};

// ============================================
// CONSTANTS
// ============================================
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: Icons.dashboard },
  { id: 'inventory', label: 'Kho trang bị', icon: Icons.box },
  { id: 'maintenance', label: 'Bảo dưỡng', icon: Icons.maintenance },
  { id: 'history', label: 'Lịch sử', icon: Icons.history },
  { id: 'ai', label: 'Dự đoán AI', icon: Icons.ai }
];

// ============================================
// CATEGORY GROUPS (11 main groups with subcategories)
// ============================================
const CATEGORY_GROUPS = [
  {
    id: 'VKBB', label: 'I. Vũ khí bộ binh', color: '#dc2626', icon: Icons.crosshair,
    subcategories: [
      { value: 'Súng ngắn quân dụng', code: 'SNQD' },
      { value: 'Súng tiểu liên', code: 'STL' },
      { value: 'Súng trường tấn công', code: 'STTC' },
      { value: 'Súng bắn tỉa', code: 'SBT' },
      { value: 'Súng shotgun quân sự', code: 'SSGS' },
      { value: 'Súng máy hạng nhẹ/trung', code: 'SMHN' },
      { value: 'Súng phóng lựu', code: 'SPL' },
      { value: 'Súng chống tăng vác vai', code: 'SCTV' },
      { value: 'Tên lửa chống tăng cá nhân', code: 'TLCT' },
      { value: 'Cối bộ binh', code: 'CBB' }
    ]
  },
  {
    id: 'PB', label: 'II. Pháo binh', color: '#ea580c', icon: Icons.target,
    subcategories: [
      { value: 'Pháo kéo', code: 'PK' },
      { value: 'Pháo tự hành', code: 'PTH' },
      { value: 'Pháo phản lực', code: 'PPL' },
      { value: 'Pháo phòng thủ bờ biển', code: 'PPTB' },
      { value: 'Đạn pháo các loại', code: 'DPCL' },
      { value: 'Hệ thống điều khiển hỏa lực', code: 'DKHL' }
    ]
  },
  {
    id: 'TTG', label: 'III. Tăng – Thiết giáp', color: '#65a30d', icon: Icons.truck,
    subcategories: [
      { value: 'Xe tăng chiến đấu chủ lực', code: 'XTCL' },
      { value: 'Xe chiến đấu bộ binh (IFV)', code: 'XCDB' },
      { value: 'Xe bọc thép chở quân (APC)', code: 'XBTC' },
      { value: 'Xe trinh sát bọc thép', code: 'XTSB' },
      { value: 'Xe công binh bọc thép', code: 'XCBT' }
    ]
  },
  {
    id: 'PK', label: 'IV. Phòng không', color: '#0284c7', icon: Icons.shield,
    subcategories: [
      { value: 'Pháo phòng không', code: 'PPK' },
      { value: 'Tên lửa phòng không vác vai', code: 'TLVV' },
      { value: 'Hệ thống TLPK tầm ngắn', code: 'TLTN' },
      { value: 'Hệ thống TLPK tầm trung', code: 'TLTT' },
      { value: 'Hệ thống TLPK tầm xa', code: 'TLTX' },
      { value: 'Radar cảnh giới', code: 'RCG' },
      { value: 'Hệ thống chỉ huy phòng không', code: 'CHPK' }
    ]
  },
  {
    id: 'KQ', label: 'V. Không quân', color: '#7c3aed', icon: Icons.zap,
    subcategories: [
      { value: 'Máy bay tiêm kích', code: 'MBTK' },
      { value: 'Máy bay ném bom chiến thuật', code: 'MBNB' },
      { value: 'Máy bay vận tải quân sự', code: 'MBVT' },
      { value: 'Máy bay huấn luyện quân sự', code: 'MBHL' },
      { value: 'Trực thăng vũ trang', code: 'TTVT' },
      { value: 'Trực thăng vận tải', code: 'TTvt' },
      { value: 'UAV (thiết bị bay không người lái)', code: 'UAV' }
    ]
  },
  {
    id: 'HQ', label: 'VI. Hải quân', color: '#0891b2', icon: Icons.mapPin,
    subcategories: [
      { value: 'Tàu hộ vệ tên lửa', code: 'THVT' },
      { value: 'Tàu tuần tra', code: 'TTP' },
      { value: 'Tàu đổ bộ', code: 'TDB' },
      { value: 'Tàu tên lửa cao tốc', code: 'TTLC' },
      { value: 'Tàu ngầm', code: 'TN' },
      { value: 'Ngư lôi', code: 'NL' },
      { value: 'Thủy lôi', code: 'TL' },
      { value: 'Tên lửa chống hạm', code: 'TLCH' },
      { value: 'Pháo hạm', code: 'PH' }
    ]
  },
  {
    id: 'TLCD', label: 'VII. Tên lửa chiến dịch', color: '#be123c', icon: Icons.alertTriangle,
    subcategories: [
      { value: 'Tên lửa đất đối đất', code: 'TLDD' },
      { value: 'Tên lửa phòng thủ bờ', code: 'TLPT' },
      { value: 'Hệ thống bệ phóng cơ động', code: 'BPCD' }
    ]
  },
  {
    id: 'TCDT', label: 'VIII. Tác chiến điện tử', color: '#a21caf', icon: Icons.radio,
    subcategories: [
      { value: 'Hệ thống gây nhiễu', code: 'GN' },
      { value: 'Hệ thống trinh sát điện tử', code: 'TSDT' },
      { value: 'Hệ thống radar chuyên dụng', code: 'RCD' },
      { value: 'Thiết bị gây nhiễu thông tin', code: 'GNTT' }
    ]
  },
  {
    id: 'CBHH', label: 'IX. Công binh – Hóa học', color: '#ca8a04', icon: Icons.settings,
    subcategories: [
      { value: 'Thiết bị rà phá bom mìn', code: 'RPBM' },
      { value: 'Thiết bị vượt sông', code: 'VS' },
      { value: 'Xe cầu phao', code: 'XCP' },
      { value: 'Trang bị phòng hóa', code: 'TBPH' },
      { value: 'Hệ thống xử lý chất độc', code: 'XLCD' }
    ]
  },
  {
    id: 'TTCH', label: 'X. Thông tin – Chỉ huy', color: '#4f46e5', icon: Icons.radio,
    subcategories: [
      { value: 'Hệ thống thông tin vô tuyến', code: 'TTVT2' },
      { value: 'Hệ thống truyền dẫn cáp quang QS', code: 'CQQS' },
      { value: 'Trung tâm chỉ huy di động', code: 'CHDD' },
      { value: 'Hệ thống mã hóa quân sự', code: 'MHQS' }
    ]
  },
  {
    id: 'HCKT', label: 'XI. Hậu cần – Kỹ thuật', color: '#059669', icon: Icons.box,
    subcategories: [
      { value: 'Xe vận tải quân sự', code: 'XVTQ' },
      { value: 'Xe cứu thương quân sự', code: 'XCTQ' },
      { value: 'Hệ thống sửa chữa lưu động', code: 'SCLD' },
      { value: 'Kho tàng, bảo quản vũ khí', code: 'KTBQ' },
      { value: 'Trang bị bảo hộ', code: 'TBBH' }
    ]
  }
];

// Flatten for select options & lookups
const CATEGORIES = CATEGORY_GROUPS.flatMap(g =>
  g.subcategories.map(sub => ({
    value: sub.value,
    label: sub.value,
    icon: g.icon,
    color: g.color,
    code: sub.code,
    groupId: g.id,
    groupLabel: g.label
  }))
);

const GROUPS = CATEGORY_GROUPS.map(g => ({ value: g.label, id: g.id, color: g.color }));

const STATUS_MAP = {
  'Sẵn sàng': { label: 'Sẵn sàng', color: '#2E7D32', bg: '#DFF3E3', icon: Icons.checkCircle },
  'Đang sử dụng': { label: 'Đang sử dụng', color: '#3C6E47', bg: 'rgba(60, 110, 71, 0.12)', icon: Icons.activity },
  'Bảo dưỡng': { label: 'Bảo dưỡng', color: '#E09A3D', bg: '#FBE6C7', icon: Icons.maintenance },
  'Đang bảo dưỡng': { label: 'Đang bảo dưỡng', color: '#E09A3D', bg: '#FBE6C7', icon: Icons.maintenance },
  'Không hoạt động': { label: 'Không hoạt động', color: '#B23A3A', bg: '#F8D7DA', icon: Icons.xCircle }
};

const LOCATIONS = ['Kho Trung tâm', 'Kho A1', 'Kho B2', 'Kho C3', 'Đang triển khai', 'Xưởng sửa chữa'];

const MANAGING_UNITS = [
  'Bộ Tư lệnh', 'Sư đoàn 1', 'Sư đoàn 2', 'Sư đoàn 3',
  'Trung đoàn 1', 'Trung đoàn 2', 'Trung đoàn 3',
  'Tiểu đoàn 1', 'Tiểu đoàn 2', 'Tiểu đoàn 3',
  'Đại đội 1', 'Đại đội 2', 'Đại đội 3',
  'Trung đội 1', 'Trung đội 2',
  'Phòng Hậu cần', 'Phòng Kỹ thuật', 'Phòng Tham mưu', 'Kho Trung tâm'
];

const MANUFACTURERS = [
  'Nhà máy Z111', 'Nhà máy Z113', 'Nhà máy Z119', 'Nhà máy Z121',
  'Nhà máy Z125', 'Nhà máy Z127', 'Nhà máy Z131', 'Nhà máy Z175',
  'Tổng cục CNQP', 'VIETTEL', 'Izhmash (Nga)', 'Norinco (Trung Quốc)',
  'Heckler & Koch', 'FN Herstal', 'Kamaz', 'UAZ', 'Khác'
];

const MODEL_LOOKUP_OPTIONS = [
  'AK-47', 'AKM', 'M16A1', 'Galil ACE', 'PKM', 'RPG-7',
  'KAMAZ-5350', 'KAMAZ-43118', 'UAZ-469', 'BTR-60',
  'Motorola XTS5000', 'PRC-77', 'TADIRAN CNR-9000',
  'Hệ cơ khí tiêu chuẩn', 'Phiên bản nội địa hóa', 'Khác'
];

const UNIT_LOOKUP_OPTIONS = ['Cái', 'Bộ', 'Chiếc', 'Khẩu', 'Hệ thống', 'Thùng', 'Bình', 'Lô', 'Đơn vị', 'Khác'];

const EQUIPMENT_FIELD_GROUPS = [
  { title: 'Thông tin cơ bản', icon: 'equipment', fields: ['image', 'name', 'serial_number', 'category', 'model', 'equipment_type', 'unit', 'group', 'status', 'condition_score', 'criticality_level'] },
  { title: 'Đơn vị & Quản lý', icon: 'building', fields: ['managing_unit', 'manager_id', 'location', 'allocation_year', 'import_date', 'lifespan', 'expected_lifespan_years'] },
  { title: 'Sản xuất & Vòng đời', icon: 'maintenance', fields: ['manufacturer', 'purchase_date', 'purchase_cost', 'commissioning_date', 'warranty_until'] },
  { title: 'Vận hành & AI', icon: 'activity', fields: ['usage_hours', 'usage_per_week', 'usage_count', 'total_run_km', 'wear_level', 'maintenance_interval_days', 'maintenance_interval_hours', 'maintenance_interval_usage_count'] },
  { title: 'Tồn kho & Cấp phát', icon: 'box', fields: ['current_quantity', 'minimum_quantity', 'monthly_consumption_rate', 'lead_time_days'] },
  { title: 'Bảo dưỡng', icon: 'calendar', fields: ['last_maintenance', 'next_maintenance_due', 'repair_cost', 'replacement_cost', 'ai_alert_level'] },
  { title: 'Ghi chú', icon: 'fileText', fields: ['notes'] }
];

const FIELD_LABELS = {
  image: 'Ảnh trang bị', name: 'Tên trang bị', serial_number: 'Số serial',
  category: 'Loại trang bị', model: 'Model / Phiên bản', unit: 'Đơn vị tính', group: 'Nhóm', status: 'Trạng thái',
  condition_score: 'Điểm sức khỏe', managing_unit: 'Đơn vị quản lý',
  manager_id: 'Người quản lý', location: 'Vị trí', allocation_year: 'Năm cấp phát', equipment_type: 'Loại kỹ thuật',
  manufacturer: 'Hãng sản xuất', import_date: 'Ngày nhập', expected_lifespan_years: 'Tuổi thọ (năm)', lifespan: 'Tuổi thọ (năm)', usage_hours: 'Giờ sử dụng',
  usage_per_week: 'Sử dụng/tuần (giờ)', last_maintenance: 'Bảo dưỡng gần nhất',
  next_maintenance_due: 'Hạn bảo dưỡng', usage_count: 'Số lần sử dụng', total_run_km: 'Quãng đường (km)',
  current_quantity: 'Số lượng hiện tại', minimum_quantity: 'Số lượng tối thiểu', monthly_consumption_rate: 'Tiêu hao/tháng',
  lead_time_days: 'Thời gian nhập hàng (ngày)', wear_level: 'Mức hao mòn (%)', repair_cost: 'Chi phí sửa chữa',
  replacement_cost: 'Chi phí thay mới', ai_alert_level: 'Mức cảnh báo AI', notes: 'Ghi chú',
  purchase_date: 'Ngày mua', purchase_cost: 'Chi phí mua', warranty_until: 'Bảo hành đến', commissioning_date: 'Ngày đưa vào sử dụng',
  maintenance_interval_days: 'Chu kỳ bảo dưỡng (ngày)', maintenance_interval_hours: 'Chu kỳ theo giờ vận hành', maintenance_interval_usage_count: 'Chu kỳ theo lượt sử dụng',
  criticality_level: 'Mức độ trọng yếu'
};

const SELECT_OPTIONS = {
  category: CATEGORIES.map(c => c.value), group: GROUPS.map(g => g.value),
  status: Object.keys(STATUS_MAP), location: LOCATIONS,
  managing_unit: MANAGING_UNITS, manufacturer: MANUFACTURERS,
  ai_alert_level: ['Thấp', 'Trung bình', 'Cao'], criticality_level: ['Thấp', 'Trung bình', 'Cao'],
  model: MODEL_LOOKUP_OPTIONS, unit: UNIT_LOOKUP_OPTIONS
};

// Helper to render category select with optgroup
const renderCategoryOptions = () => CATEGORY_GROUPS.map(g => (
  <optgroup key={g.id} label={g.label}>
    {g.subcategories.map(sub => <option key={sub.value} value={sub.value}>{sub.value}</option>)}
  </optgroup>
));

const FULL_WIDTH_FIELDS = ['notes', 'image'];

const TABLE_COLUMNS = [
  { key: 'image', label: 'Ảnh', width: '52px' },
  { key: 'name', label: 'Tên trang bị', sortable: true },
  { key: 'serial_number', label: 'Số serial', sortable: true },
  { key: 'category', label: 'Loại', sortable: true },
  { key: 'model', label: 'Model', sortable: true },
  { key: 'unit', label: 'ĐVT', sortable: true },
  { key: 'group', label: 'Nhóm', sortable: true },
  { key: 'status', label: 'Trạng thái', sortable: true },
  { key: 'condition_score', label: 'Sức khỏe', sortable: true },
  { key: 'managing_unit', label: 'Đơn vị QL', sortable: true },
  { key: 'manager_name', label: 'Người QL', sortable: true },
  { key: 'location', label: 'Vị trí', sortable: true },
  { key: 'manufacturer', label: 'Hãng SX', sortable: true },
  { key: 'allocation_year', label: 'Năm cấp phát', sortable: true },
  { key: 'import_date', label: 'Ngày nhập', sortable: true },
  { key: 'usage_hours', label: 'Giờ SD', sortable: true },
  { key: 'usage_per_week', label: 'SD/Tuần', sortable: true },
  { key: 'usage_count', label: 'Số lần SD', sortable: true },
  { key: 'current_quantity', label: 'Tồn kho', sortable: true },
  { key: 'minimum_quantity', label: 'Tồn tối thiểu', sortable: true },
  { key: 'monthly_consumption_rate', label: 'Tiêu hao/tháng', sortable: true },
  { key: 'last_maintenance', label: 'BD gần nhất', sortable: true },
  { key: 'next_maintenance_due', label: 'Hạn BD', sortable: true },
  { key: 'ai_alert_level', label: 'Cảnh báo AI', sortable: true },
  { key: 'notes', label: 'Ghi chú' }
];

// ============================================
// HELPERS
// ============================================
const formatDate = (d) => { if (!d) return '--'; return new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
const formatDateTime = (d) => {
  if (!d) return '--';
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return '--';
  return parsed.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
const formatMovementDisplayCode = (movementId, requestedAt = null) => {
  const raw = String(movementId || '').trim();
  if (!raw) return '--';

  // Keep existing business code if already in short form.
  if (/^[A-Z]{2,4}-\d{6,10}-\d{3,6}$/i.test(raw)) {
    return raw.toUpperCase();
  }

  const normalized = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const tail = (normalized.slice(-6) || normalized.slice(0, 6) || '000000').padStart(6, '0');
  const d = requestedAt ? new Date(requestedAt) : null;
  const datePart = d && !Number.isNaN(d.getTime())
    ? `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
    : new Date().toLocaleDateString('en-CA').replace(/-/g, '');
  return `DC-${datePart}-${tail}`;
};
const formatMaintenanceCompletedLabel = (item) => {
  const raw = item?.completed_at || item?.completed_date || item?.maintenance_date || '';
  if (raw) return formatDate(raw);
  return item?.completed_at_note || 'Không rõ ngày hoàn tất (bản ghi cũ)';
};
const formatUsageDuration = (hours) => {
  const h = Number(hours || 0);
  if (!Number.isFinite(h) || h <= 0) return '--';
  if (h >= 24) {
    const days = h / 24;
    if (days >= 2) return `${Math.round(days)} ngày`;
    return `${days.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} ngày`;
  }
  if (h >= 1) return `${h.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ`;
  const minutes = Math.max(1, Math.round(h * 60));
  return `${minutes} phút`;
};
const getUsageConditionMeta = (statusLabel = '', conditionAfter = null, wearDelta = null) => {
  const raw = String(statusLabel || '').toLowerCase();
  const wear = Number(wearDelta || 0);
  const condition = Number(conditionAfter);
  if (raw.includes('hao mòn') || wear > 0) {
    return { label: 'Có hao mòn', tone: 'warn' };
  }
  if (raw.includes('kiểm tra') || (Number.isFinite(condition) && condition < 60)) {
    return { label: 'Cần kiểm tra', tone: 'fail' };
  }
  return { label: 'Tốt', tone: 'ok' };
};
const getHealthColor = (s) => { if (s >= 80) return '#2E7D32'; if (s >= 60) return '#E09A3D'; if (s >= 40) return '#c67a1a'; return '#B23A3A'; };
const getHealthLabel = (s) => { if (s >= 80) return 'Tốt'; if (s >= 60) return 'Khá'; if (s >= 40) return 'Trung bình'; return 'Kém'; };
const estimateAiPostMaintenanceCondition = ({ equipment, maintenanceType }) => {
  const currentCondition = Number(equipment?.condition_score ?? 70);
  if (!Number.isFinite(currentCondition)) return null;

  const normalizedType = String(maintenanceType || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let baseGain = 8;
  if (normalizedType.includes('dai tu') || normalizedType.includes('overhaul')) baseGain = 22;
  else if (normalizedType.includes('sua chua') || normalizedType.includes('khac phuc')) baseGain = 14;

  const wearPenalty = Math.min(6, Math.max(0, Number(equipment?.wear_level || 0) / 18));
  const currentYear = new Date().getFullYear();
  const lifespan = Math.max(1, Number(equipment?.expected_lifespan_years || equipment?.lifespan || 10));
  const yearsUsed = equipment?.allocation_year
    ? Math.max(0, currentYear - Number(equipment?.allocation_year || currentYear))
    : 0;
  const ageRatio = yearsUsed / lifespan;
  const agePenalty = ageRatio >= 0.9 ? 6 : ageRatio >= 0.75 ? 4 : ageRatio >= 0.6 ? 2 : 0;
  const raw = currentCondition + baseGain - wearPenalty - agePenalty;

  return Math.round(Math.max(35, Math.min(98, raw)));
};
const normalizeEquipmentImage = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};
const hasEquipmentImage = (value) => Boolean(normalizeEquipmentImage(value));
const normalizeEquipmentRecord = (record) => ({
  ...record,
  image: normalizeEquipmentImage(record?.image),
  manager_id: record?.manager_id || '',
  manager_name: record?.manager_info?.full_name || record?.manager_name || record?.manager || '',
  manager: record?.manager_info?.full_name || record?.manager_name || record?.manager || ''
});

const SCHEDULE_STATUS_META = {
  pending: { label: 'Chờ thực hiện', className: 'eqm-maint-status-badge--pending' },
  due: { label: 'Đến hạn / Chờ thực hiện', className: 'eqm-maint-status-badge--due' },
  confirmed: { label: 'Đã tiếp nhận bảo dưỡng', className: 'eqm-maint-status-badge--confirmed' },
  in_progress: { label: 'Đang bảo dưỡng', className: 'eqm-maint-status-badge--progress' },
  overdue: { label: 'Quá hạn', className: 'eqm-maint-status-badge--overdue' },
  completed: { label: 'Hoàn tất', className: 'eqm-maint-status-badge--completed' },
  cancelled: { label: 'Đã hủy', className: 'eqm-maint-status-badge--cancelled' }
};

const normalizeScheduleStatus = (value) => {
  const raw = String(value || '').trim().toLowerCase();
  if (['pending', 'chờ thực hiện', 'cho thuc hien'].includes(raw)) return 'pending';
  if (['due', 'đến hạn', 'den han', 'chờ xử lý', 'cho xu ly'].includes(raw)) return 'due';
  if (['confirmed', 'đã xác nhận', 'da xac nhan', 'xác nhận bảo dưỡng', 'xac nhan bao duong'].includes(raw)) return 'confirmed';
  if (['in_progress', 'in-progress', 'đang thực hiện', 'dang thuc hien'].includes(raw)) return 'in_progress';
  if (['completed', 'hoàn tất', 'da hoan tat', 'đã hoàn tất'].includes(raw)) return 'completed';
  if (['cancelled', 'canceled', 'hủy', 'huy', 'bỏ qua', 'bo qua'].includes(raw)) return 'cancelled';
  if (['overdue', 'quá hạn', 'qua han'].includes(raw)) return 'overdue';
  return 'pending';
};

const parseScheduleReason = (reason = '', metaPayload = null) => {
  const fallback = {
    maintenanceType: 'Định kỳ',
    priority: 'Trung bình',
    technician_id: '',
    technician: '',
    recommended_technician_id: '',
    recommended_technician: '',
    recommended_team: '',
    assignment_status: '',
    assignment_status_label: '',
    assignment_source: '',
    note: '',
    maintenance_department: '',
    performed_by_unit: '',
    result_label: '',
    status_after: '',
    content: '',
    estimated_cost: null,
    actual_cost: null,
    cost_material: null,
    cost_labor: null,
    cost_other: null,
    cost_breakdown_total: null,
    actual_cost_source: '',
    actual_cost_override: false,
    cost_override_note: '',
    condition_score_after: null,
    started_at: null,
    completed_date: null,
    next_due_date: null
  };

  const normalizeFromObject = (obj = {}) => ({
    maintenanceType: obj.maintenance_type || obj.maintenanceType || fallback.maintenanceType,
    priority: obj.priority || fallback.priority,
    technician_id: obj.technician_id || '',
    technician: obj.technician || '',
    recommended_technician_id: obj.recommended_technician_id || '',
    recommended_technician: obj.recommended_technician || '',
    recommended_team: obj.recommended_team || '',
    assignment_status: obj.assignment_status || '',
    assignment_status_label: obj.assignment_status_label || '',
    assignment_source: obj.assignment_source || '',
    note: obj.note || '',
    maintenance_department: obj.maintenance_department || '',
    performed_by_unit: obj.performed_by_unit || '',
    result_label: obj.result_label || '',
    status_after: obj.status_after || '',
    content: obj.content || '',
    estimated_cost: obj.estimated_cost ?? null,
    actual_cost: obj.actual_cost ?? null,
    cost_material: obj.cost_material ?? null,
    cost_labor: obj.cost_labor ?? null,
    cost_other: obj.cost_other ?? null,
    cost_breakdown_total: obj.cost_breakdown_total ?? null,
    actual_cost_source: obj.actual_cost_source || '',
    actual_cost_override: obj.actual_cost_override === true,
    cost_override_note: obj.cost_override_note || '',
    condition_score_after: obj.condition_score_after ?? null,
    started_at: obj.started_at || null,
    completed_date: obj.completed_date || null,
    next_due_date: obj.next_due_date || null
  });

  if (metaPayload && typeof metaPayload === 'object') {
    return normalizeFromObject(metaPayload);
  }

  const text = String(reason || '');
  if (text.startsWith('META:')) {
    try {
      const parsed = JSON.parse(text.slice(5));
      return normalizeFromObject(parsed);
    } catch {
      // fallback to legacy parsing
    }
  }

  const pick = (regex, defaultValue = '') => {
    const match = text.match(regex);
    return match ? match[1].trim() : defaultValue;
  };

  return {
    maintenanceType: pick(/Loại:\s*([^|]+)/i, fallback.maintenanceType),
    priority: pick(/Ưu tiên:\s*([^|]+)/i, fallback.priority),
    technician_id: '',
    technician: pick(/Phụ trách:\s*([^|]+)/i, ''),
    recommended_technician_id: '',
    recommended_technician: '',
    recommended_team: '',
    assignment_status: '',
    assignment_status_label: '',
    assignment_source: '',
    note: pick(/Ghi chú:\s*([^|]+)/i, text || '')
  };
};

const parseOptionalNonNegativeNumber = (value) => {
  if (value === null || value === undefined || value === '') {
    return { value: null, valid: true, empty: true };
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { value: null, valid: false, empty: false };
  }
  return { value: parsed, valid: true, empty: false };
};

const calcCostBreakdownTotal = (material, labor, other) => {
  const values = [material, labor, other];
  const hasAny = values.some((v) => v != null && Number.isFinite(Number(v)));
  if (!hasAny) return null;
  return Number(material || 0) + Number(labor || 0) + Number(other || 0);
};

const normalizeAiReplacementAction = (value) => {
  const rawText = String(value || '').trim();
  const raw = rawText.toUpperCase();
  const normalized = rawText.toLowerCase();
  if (normalized.includes('thay mới') || normalized.includes('thay moi')) return 'REPLACE';
  if (normalized.includes('đánh giá') || normalized.includes('danh gia')) return 'REVIEW';
  if (normalized.includes('bảo dưỡng') || normalized.includes('bao duong') || normalized.includes('giữ')) return 'KEEP';
  if (raw === 'REPLACE') return 'REPLACE';
  if (raw === 'REVIEW') return 'REVIEW';
  return 'KEEP';
};

const getAiReplacementLabel = (value) => {
  const action = normalizeAiReplacementAction(value);
  if (action === 'REPLACE') return 'Đề xuất thay mới';
  if (action === 'REVIEW') return 'Cần đánh giá thêm';
  return 'Tiếp tục bảo dưỡng';
};

const AI_HISTORY_RESULT_META = {
  urgent: {
    key: 'urgent',
    label: 'Nguy cơ cao / chờ xử lý',
    badgeClass: 'eqm-ai-lite__history-status eqm-ai-lite__history-status--urgent'
  },
  stable: {
    key: 'stable',
    label: 'Đã xử lý / ổn',
    badgeClass: 'eqm-ai-lite__history-status eqm-ai-lite__history-status--stable'
  },
  monitor: {
    key: 'monitor',
    label: 'Theo dõi',
    badgeClass: 'eqm-ai-lite__history-status eqm-ai-lite__history-status--monitor'
  }
};

const resolveAiHistoryResultMeta = (row = {}) => {
  const maintenance = String(row?.maintenance_status || '').trim().toLowerCase();
  const replacement = normalizeAiReplacementAction(row?.replacement_recommendation || 'KEEP');
  const urgentMaintenanceStates = new Set(['critical', 'warning', 'pending']);
  const stableMaintenanceStates = new Set(['ok', 'resolved']);

  if (urgentMaintenanceStates.has(maintenance) || replacement === 'REPLACE') {
    return AI_HISTORY_RESULT_META.urgent;
  }
  if (stableMaintenanceStates.has(maintenance) && replacement !== 'REPLACE') {
    return AI_HISTORY_RESULT_META.stable;
  }
  return AI_HISTORY_RESULT_META.monitor;
};

const getAiHistoryDateRangeError = (fromDate, toDate) => {
  if (!fromDate || !toDate) return '';
  if (String(fromDate) > String(toDate)) {
    return 'Khoảng ngày không hợp lệ: Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.';
  }
  return '';
};

const normalizeCompletionNote = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';

  const autoPlanMatch = text.match(/^AI\s*auto-plan:\s*Low risk,\s*condition\s*(\d+)%?,\s*usage\s*(\d+)\/(\d+)$/i);
  if (autoPlanMatch) {
    const [, condition, usage, threshold] = autoPlanMatch;
    return `AI tự động lập lịch: Rủi ro thấp, tình trạng ${condition}%, mức sử dụng ${usage}/${threshold}.`;
  }

  return text
    .replace(/AI\s*auto-plan/gi, 'AI tự động lập lịch')
    .replace(/Low risk/gi, 'Rủi ro thấp')
    .replace(/Medium risk/gi, 'Rủi ro trung bình')
    .replace(/High risk/gi, 'Rủi ro cao')
    .replace(/condition/gi, 'tình trạng')
    .replace(/usage/gi, 'mức sử dụng');
};

// ============================================
// QR CODE HELPER — uses 'qrcode' library for real scannable QR
// ============================================
function buildEquipmentQRData(item) {
  const line = '══════════════════════════════════';
  const divider = '──────────────────────────────────';
  const healthBar = (() => {
    const score = item.condition_score || 0;
    const filled = Math.round(score / 10);
    return '█'.repeat(filled) + '░'.repeat(10 - filled) + ` ${score}%`;
  })();
  const statusIcon = {
    'Sẵn sàng': '✅', 'Đang sử dụng': '🔵', 'Bảo trì': '🔧',
    'Hỏng': '❌', 'Thanh lý': '📦'
  }[item.status] || '•';
  const managerDisplay = item?.manager_info?.full_name || item?.manager_name || item?.manager || '--';

  return [
    line,
    '  ⚙️  HỆ THỐNG QUẢN LÝ TRANG BỊ QUÂN SỰ',
    '       MILITARY EQUIPMENT QR CODE',
    line,
    '',
    `📋 TÊN TRANG BỊ: ${item.name || '--'}`,
    `🔢 SỐ SERIAL   : ${item.serial_number || '--'}`,
    `📂 PHÂN LOẠI   : ${item.category || '--'}`,
    divider,
    `${statusIcon} TRẠNG THÁI  : ${item.status || '--'}`,
    `🏗️  TÌNH TRẠNG  : ${healthBar}`,
    divider,
    `🏢 ĐƠN VỊ QUẢN LÝ: ${item.managing_unit || '--'}`,
    `👤 NGƯỜI PHỤ TRÁCH: ${managerDisplay}`,
    `📍 VỊ TRÍ        : ${item.location || '--'}`,
    divider,
    `🏭 NHÀ SẢN XUẤT  : ${item.manufacturer || '--'}`,
    `📅 NĂM CẤP PHÁT  : ${item.allocation_year || '--'}`,
    `⏱️  GIỜ SỬ DỤNG   : ${item.usage_hours != null ? item.usage_hours.toLocaleString('vi-VN') + 'h' : '--'}`,
    '',
    line,
    `  🆔 MÃ THIẾT BỊ: ${item.equipment_id}`,
    `  📆 NGÀY QUÉT  : ${new Date().toLocaleDateString('vi-VN')}`,
    line,
  ].join('\n');
}

// ============================================
// DEFAULT FORM
// ============================================
const DEFAULT_FORM = {
  image: '', name: '', serial_number: '', category: 'Súng trường tấn công', model: '', unit: 'cái', group: CATEGORY_GROUPS[0].label,
  equipment_type: '', status: 'Sẵn sàng', condition_score: 80, criticality_level: 'Trung bình', managing_unit: 'Kho Trung tâm', manufacturer: '',
  location: 'Kho Trung tâm', manager_id: '', manager_name: '', allocation_year: new Date().getFullYear(), import_date: '',
  purchase_date: '', purchase_cost: 0, warranty_until: '', commissioning_date: '',
  expected_lifespan_years: 10, lifespan: 10, usage_hours: 0, usage_per_week: 10, usage_count: 0, total_run_km: 0,
  current_quantity: 1, minimum_quantity: 1, monthly_consumption_rate: 0, lead_time_days: 30,
  maintenance_interval_days: 45, maintenance_interval_hours: 0, maintenance_interval_usage_count: 0,
  wear_level: 0, repair_cost: 0, replacement_cost: 0, last_maintenance: '', next_maintenance_due: '',
  ai_alert_level: 'Thấp', notes: ''
};

const MOVEMENT_STATUS_LABELS = {
  pending_approval: 'Chờ phê duyệt',
  approved: 'Đã phê duyệt',
  handed_over: 'Đã bàn giao',
  in_transit: 'Đang vận chuyển',
  received: 'Đã nhận tại nơi đến',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy'
};

const MOVEMENT_ACTION_MAP = {
  pending_approval: [
    { status: 'approved', label: 'Phê duyệt', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy', tone: 'danger' }
  ],
  approved: [
    { status: 'handed_over', label: 'Xác nhận bàn giao', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy', tone: 'danger' }
  ],
  handed_over: [
    { status: 'in_transit', label: 'Bắt đầu vận chuyển', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy', tone: 'danger' }
  ],
  in_transit: [
    { status: 'received', label: 'Xác nhận đã nhận', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy', tone: 'danger' }
  ],
  received: [
    { status: 'completed', label: 'Hoàn tất điều chuyển', tone: 'primary' },
    { status: 'cancelled', label: 'Hủy', tone: 'danger' }
  ],
  completed: [],
  cancelled: []
};

const normalizeMovementStatusKey = (status) => {
  const key = String(status || '').trim().toLowerCase();
  return MOVEMENT_STATUS_LABELS[key] ? key : 'pending_approval';
};

const getMovementStatusMeta = (status) => {
  const key = normalizeMovementStatusKey(status);
  if (key === 'completed') {
    return { label: MOVEMENT_STATUS_LABELS[key], tone: 'ok', icon: Icons.checkCircle };
  }
  if (key === 'cancelled') {
    return { label: MOVEMENT_STATUS_LABELS[key], tone: 'fail', icon: Icons.xCircle };
  }
  if (key === 'pending_approval') {
    return { label: MOVEMENT_STATUS_LABELS[key], tone: 'warn', icon: Icons.clock };
  }
  return { label: MOVEMENT_STATUS_LABELS[key], tone: 'warn', icon: Icons.activity };
};

const getMovementActionList = (status) => MOVEMENT_ACTION_MAP[normalizeMovementStatusKey(status)] || [];

// ============================================
// MAIN COMPONENT
// ============================================
function EquipmentModule() {
  const { section: urlSection } = useParams();
  const navigate = useNavigate();
  const activeSection = urlSection || 'dashboard';
  const setActiveSection = (section) => {
    if (section === 'dashboard') navigate('/admin/equipment');
    else navigate(`/admin/equipment/${section}`);
  };
  const [equipment, setEquipment] = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterUnit, setFilterUnit] = useState('');
  const [filterGroup, setFilterGroup] = useState('');
  const [showInventoryFilters, setShowInventoryFilters] = useState(false);
  const [inventoryTab, setInventoryTab] = useState('all');
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [maintenanceHistory, setMaintenanceHistory] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [detailForm, setDetailForm] = useState({});
  const [addForm, setAddForm] = useState({ ...DEFAULT_FORM });
  const [addManagerCandidates, setAddManagerCandidates] = useState([]);
  const [detailManagerCandidates, setDetailManagerCandidates] = useState([]);
  const [autoSerial, setAutoSerial] = useState(true);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showCompleteMaintenanceModal, setShowCompleteMaintenanceModal] = useState(false);
  const [completionSubmitting, setCompletionSubmitting] = useState(false);
  const [completionScheduleItem, setCompletionScheduleItem] = useState(null);
  const [completionForm, setCompletionForm] = useState({
    technician_id: '',
    technician: '',
    maintenance_department: '',
    performed_by_unit: '',
    maintenance_type: 'Định kỳ',
    content: '',
    estimated_cost: '',
    cost_material: '',
    cost_labor: '',
    cost_other: '',
    actual_cost: '',
    started_at: new Date().toISOString().slice(0, 10),
    completed_date: new Date().toISOString().slice(0, 10),
    result_label: 'Đã hoàn tất',
    status_after: 'Sẵn sàng',
    condition_score_after: '',
    next_due_date: '',
    note: ''
  });
  const [scheduleMode, setScheduleMode] = useState('manual');
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState('');
  const [scheduleSuggestions, setScheduleSuggestions] = useState([]);
  const [scheduleActionByEquipment, setScheduleActionByEquipment] = useState({});
  const [maintenanceSchedules, setMaintenanceSchedules] = useState([]);
  const [maintenanceHistoryList, setMaintenanceHistoryList] = useState([]);
  const [scheduleStatusUpdating, setScheduleStatusUpdating] = useState({});
  const [scheduleForm, setScheduleForm] = useState({
    equipment_id: '',
    scheduled_date: new Date().toISOString().slice(0, 10),
    maintenance_type: 'Định kỳ',
    priority: 'Trung bình',
    technician_id: '',
    technician: '',
    maintenance_department: '',
    assignment_status: '',
    assignment_status_label: '',
    assignment_source: '',
    note: ''
  });
  const [maintenanceTechnicians, setMaintenanceTechnicians] = useState([]);
  const [maintenanceTechnicianRecommendation, setMaintenanceTechnicianRecommendation] = useState(null);
  const [technicianLoading, setTechnicianLoading] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrTarget, setQRTarget] = useState(null);
  const [sortField, setSortField] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrSerialUrl, setQrSerialUrl] = useState('');
  // Quick search state — lifted to top-level to respect Rules of Hooks
  const [quickSearch, setQuickSearch] = useState('');
  const [qsCat, setQsCat] = useState('');
  const [qsStatus, setQsStatus] = useState('');
  const fileInputRef = useRef(null);
  const addFileInputRef = useRef(null);
  const importJsonInputRef = useRef(null);

  // Maintenance tab state
  const [maintTab, setMaintTab] = useState('overview');
  const [maintFilterStatus, setMaintFilterStatus] = useState('');
  const [maintFilterType, setMaintFilterType] = useState('');
  const [maintSearch, setMaintSearch] = useState('');
  const [showMaintFilters, setShowMaintFilters] = useState(false);
  const [showScheduleFilters, setShowScheduleFilters] = useState(false);
  const [showReminderFilters, setShowReminderFilters] = useState(false);
  const [showHistoryFilters, setShowHistoryFilters] = useState(false);
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [reminderPage, setReminderPage] = useState(1);
  const [reminderSearch, setReminderSearch] = useState('');

  // History tab state
  const [historyTab, setHistoryTab] = useState('maintenance');
  const [historyPage, setHistoryPage] = useState(1);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilterUnit, setHistoryFilterUnit] = useState('');
  const [historyFilterType, setHistoryFilterType] = useState('');
  const [historyFilterSession, setHistoryFilterSession] = useState('');
  const [historyFilterResult, setHistoryFilterResult] = useState('');
  const [historyFromDate, setHistoryFromDate] = useState('');
  const [historyToDate, setHistoryToDate] = useState('');
  const [historyMaintenanceRows, setHistoryMaintenanceRows] = useState([]);
  const [historyUsageRows, setHistoryUsageRows] = useState([]);
  const [historyMovementRows, setHistoryMovementRows] = useState([]);
  const [movementWorkflowRows, setMovementWorkflowRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedHistoryEntry, setSelectedHistoryEntry] = useState(null);
  const [historyDetailLoading, setHistoryDetailLoading] = useState(false);
  const [historyDetailError, setHistoryDetailError] = useState('');
  const historyDetailCacheRef = useRef({
    maintenance: new Map(),
    usage: new Map()
  });
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [movementSubmitting, setMovementSubmitting] = useState(false);
  const [movementStatusUpdating, setMovementStatusUpdating] = useState({});
  const [movementFlowSearch, setMovementFlowSearch] = useState('');
  const [movementFlowStatusFilter, setMovementFlowStatusFilter] = useState('all');
  const [movementForm, setMovementForm] = useState({
    equipment_id: '',
    quantity: 1,
    from_unit: '',
    from_location: '',
    to_unit: '',
    to_location: '',
    movement_reason: '',
    requested_by: '',
    note: ''
  });
  const [aiEquipmentId, setAiEquipmentId] = useState('');
  const [aiHorizon, setAiHorizon] = useState('30');
  const [aiPredictionLoading, setAiPredictionLoading] = useState(false);
  const [aiPredictionError, setAiPredictionError] = useState('');
  const [aiPrediction, setAiPrediction] = useState(null);
  const [aiRiskSearch, setAiRiskSearch] = useState('');
  const [aiCardFilter, setAiCardFilter] = useState('all');
  const [aiShowQuickFilters, setAiShowQuickFilters] = useState(false);
  const [aiHistoryEquipmentFilter, setAiHistoryEquipmentFilter] = useState('all');
  const [aiHistoryFromDate, setAiHistoryFromDate] = useState('');
  const [aiHistoryToDate, setAiHistoryToDate] = useState('');
  const [aiHistoryResultFilter, setAiHistoryResultFilter] = useState('all');
  const [aiRunHistory, setAiRunHistory] = useState([]);
  const [aiHistoryPage, setAiHistoryPage] = useState(1);
  const [aiHistoryPageSize] = useState(10);
  const [aiHistoryTotal, setAiHistoryTotal] = useState(0);
  const [aiHistoryTotalPages, setAiHistoryTotalPages] = useState(1);
  const [aiHistoryLoading, setAiHistoryLoading] = useState(false);
  const [aiHistoryError, setAiHistoryError] = useState('');
  const [aiHistoryFilterError, setAiHistoryFilterError] = useState('');
  const [aiRefreshLoading, setAiRefreshLoading] = useState(false);
  const [aiHistoryClearing, setAiHistoryClearing] = useState(false);
  const [aiModelDashboard, setAiModelDashboard] = useState(null);
  const [aiModelDashboardLoading, setAiModelDashboardLoading] = useState(false);
  const [aiTechExpanded, setAiTechExpanded] = useState(false);

  const completionCostState = useMemo(() => {
    const estimated = parseOptionalNonNegativeNumber(completionForm.estimated_cost);
    const material = parseOptionalNonNegativeNumber(completionForm.cost_material);
    const labor = parseOptionalNonNegativeNumber(completionForm.cost_labor);
    const other = parseOptionalNonNegativeNumber(completionForm.cost_other);
    const actualInput = parseOptionalNonNegativeNumber(completionForm.actual_cost);

    const hasBreakdown = !material.empty || !labor.empty || !other.empty;
    const breakdownTotal = calcCostBreakdownTotal(material.value, labor.value, other.value);
    const actualResolved = actualInput.value != null ? actualInput.value : breakdownTotal;
    const isOverride = hasBreakdown
      && actualInput.value != null
      && breakdownTotal != null
      && Math.abs(actualInput.value - breakdownTotal) > 0.5;

    return {
      estimated,
      material,
      labor,
      other,
      actualInput,
      hasBreakdown,
      breakdownTotal,
      actualResolved,
      isOverride,
      allValid: estimated.valid && material.valid && labor.valid && other.valid && actualInput.valid
    };
  }, [
    completionForm.estimated_cost,
    completionForm.cost_material,
    completionForm.cost_labor,
    completionForm.cost_other,
    completionForm.actual_cost
  ]);

  const isConfirmedMaintenanceTechnicianCandidate = useCallback((item) => {
    if (!item || typeof item !== 'object') return false;
    const profile = item.profile && typeof item.profile === 'object' ? item.profile : {};
    if (profile.is_maintenance_technician !== true) return false;
    // Chỉ hiển thị kỹ thuật viên đã cấu hình hồ sơ bảo dưỡng rõ ràng.
    return String(profile.assigned_workshop_unit || '').trim().length > 0;
  }, []);

  const maintenanceTechnicianLookup = useMemo(() => {
    const map = new Map();
    for (const item of maintenanceTechnicians) {
      const soldierId = String(item?.soldier_id || '').trim();
      if (!soldierId) continue;
      if (!isConfirmedMaintenanceTechnicianCandidate(item)) continue;
      map.set(soldierId, item);
    }
    return map;
  }, [maintenanceTechnicians, isConfirmedMaintenanceTechnicianCandidate]);

  const maintenanceTechnicianOptions = useMemo(
    () => Array.from(maintenanceTechnicianLookup.values()),
    [maintenanceTechnicianLookup]
  );

  const formatMaintenanceTechnicianOptionLabel = useCallback((item) => {
    if (!item) return '';
    const code = item.service_number || item.soldier_id || '--';
    const name = item.full_name || '--';
    const workshop = item.profile?.assigned_workshop_unit || item.unit || 'Chưa rõ đơn vị';
    return `${code} · ${name} · ${workshop}`;
  }, []);

  const selectedCompletionTechnician = useMemo(() => {
    const id = String(completionForm.technician_id || '').trim();
    if (!id) return null;
    return maintenanceTechnicianLookup.get(id) || null;
  }, [completionForm.technician_id, maintenanceTechnicianLookup]);

  const aiEstimatedConditionAfterMaintenance = useMemo(() => {
    const equipmentInfo = completionScheduleItem?.equipment || null;
    if (!equipmentInfo) return null;
    return estimateAiPostMaintenanceCondition({
      equipment: equipmentInfo,
      maintenanceType: completionForm.maintenance_type
    });
  }, [completionScheduleItem, completionForm.maintenance_type]);

  const addManagerCandidateMap = useMemo(() => {
    const map = new Map();
    for (const item of addManagerCandidates) {
      const id = String(item?.manager_id || item?.soldier_id || '').trim();
      if (!id) continue;
      map.set(id, item);
    }
    return map;
  }, [addManagerCandidates]);

  const detailManagerCandidateMap = useMemo(() => {
    const map = new Map();
    for (const item of detailManagerCandidates) {
      const id = String(item?.manager_id || item?.soldier_id || '').trim();
      if (!id) continue;
      map.set(id, item);
    }
    return map;
  }, [detailManagerCandidates]);

  const resolveManagerOptionLabel = useCallback((option) => {
    if (!option) return '';
    const name = option.display_name || option.full_name || '--';
    const serviceNo = option.service_number ? ` · ${option.service_number}` : '';
    const unit = option.unit ? ` · ${option.unit}` : '';
    const role = option.position ? ` · ${option.position}` : '';
    return `${name}${serviceNo}${unit}${role}`;
  }, []);

  const isConfirmedEquipmentManagerCandidate = useCallback((item) => {
    if (!item || typeof item !== 'object') return false;
    const matchedBy = String(item.matched_by || '').toLowerCase();
    // Candidates matched by active assignment scope are considered valid managers.
    if (matchedBy && matchedBy !== 'profile') return true;
    if (item.equipment_manager_confirmed === true || item.is_confirmed === true) return true;
    const reasons = Array.isArray(item.eligibility_reasons) ? item.eligibility_reasons : [];
    return reasons.some((reason) => /da xac nhan|đã xác nhận/i.test(String(reason || '')));
  }, []);

  const normalizeConfirmedManagerCandidates = useCallback((rows) => {
    const source = Array.isArray(rows) ? rows : [];
    const map = new Map();

    source.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const id = String(item.manager_id || item.soldier_id || '').trim();
      if (!id) return;
      if (!isConfirmedEquipmentManagerCandidate(item)) return;
      if (!map.has(id)) {
        map.set(id, {
          ...item,
          manager_id: id,
          soldier_id: String(item.soldier_id || id).trim() || id
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || ''), 'vi'));
  }, [isConfirmedEquipmentManagerCandidate]);

  // Toast notification & confirm dialog state
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const [confirmDialog, setConfirmDialog] = useState({ show: false, message: '', onConfirm: null });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ show: true, message, type });
  }, []);

  // Auto-dismiss toast after 3 seconds
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => setToast(t => ({ ...t, show: false })), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast.show, toast.message]);

  // Generate real QR codes as data URL whenever qrTarget changes
  useEffect(() => {
    if (!qrTarget) {
      setQrDataUrl('');
      setQrSerialUrl('');
      return;
    }

    let cancelled = false;

    const renderQr = async () => {
      try {
        const { default: QRCode } = await import('qrcode');
        const data = buildEquipmentQRData(qrTarget);
        const [detailUrl, serialUrl] = await Promise.all([
          QRCode.toDataURL(data, {
            width: 280,
            margin: 2,
            color: { dark: '#334155', light: '#ffffff' },
            errorCorrectionLevel: 'M'
          }),
          QRCode.toDataURL(qrTarget.serial_number || '', {
            width: 280,
            margin: 2,
            color: { dark: '#2563eb', light: '#ffffff' },
            errorCorrectionLevel: 'H'
          })
        ]);

        if (!cancelled) {
          setQrDataUrl(detailUrl);
          setQrSerialUrl(serialUrl);
        }
      } catch {
        if (!cancelled) {
          setQrDataUrl('');
          setQrSerialUrl('');
        }
      }
    };

    renderQr();

    return () => {
      cancelled = true;
    };
  }, [qrTarget]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setHistoryLoading(true);
    try {
      const [listRes, summaryRes, scheduleRes, historyRes, maintenanceHistoryRes, usageHistoryRes, movementHistoryRes, movementWorkflowRes, techniciansRes] = await Promise.all([
        api.equipment.list().catch(() => []),
        api.equipment.summary().catch(() => []),
        api.equipment.maintenanceSchedules().catch(() => []),
        api.equipment.maintenanceHistoryList().catch(() => []),
        api.equipment.historyMaintenance().catch(() => []),
        api.equipment.historyUsage().catch(() => []),
        api.equipment.historyMovement().catch(() => []),
        api.equipment.historyMovement({ include_all_status: 'true' }).catch(() => []),
        api.soldiers.maintenanceTechnicians({ available_only: 'true' }).catch(() => ({ items: [] }))
      ]);
      setEquipment((listRes || []).map(normalizeEquipmentRecord));
      setSummary(summaryRes || []);
      const scheduleRows = Array.isArray(scheduleRes?.data)
        ? scheduleRes.data
        : Array.isArray(scheduleRes)
          ? scheduleRes
          : [];
      setMaintenanceSchedules(scheduleRows.filter((item) => item && typeof item === 'object'));
      const historyRows = Array.isArray(historyRes?.data)
        ? historyRes.data
        : Array.isArray(historyRes)
          ? historyRes
          : [];
      setMaintenanceHistoryList(historyRows.filter((item) => item && typeof item === 'object'));

      const maintenanceRows = Array.isArray(maintenanceHistoryRes?.data)
        ? maintenanceHistoryRes.data
        : Array.isArray(maintenanceHistoryRes)
          ? maintenanceHistoryRes
          : [];
      const usageRows = Array.isArray(usageHistoryRes?.data)
        ? usageHistoryRes.data
        : Array.isArray(usageHistoryRes)
          ? usageHistoryRes
          : [];
      const movementRows = Array.isArray(movementHistoryRes?.data)
        ? movementHistoryRes.data
        : Array.isArray(movementHistoryRes)
          ? movementHistoryRes
          : [];
      const movementWorkflow = Array.isArray(movementWorkflowRes?.data)
        ? movementWorkflowRes.data
        : Array.isArray(movementWorkflowRes)
          ? movementWorkflowRes
          : [];

      const normalizedMaintenanceRows = maintenanceRows.filter((item) => item && typeof item === 'object');
      const normalizedUsageRows = usageRows.filter((item) => item && typeof item === 'object');
      const normalizedMovementRows = movementRows.filter((item) => item && typeof item === 'object');
      const normalizedMovementWorkflowRows = movementWorkflow.filter((item) => item && typeof item === 'object');

      setHistoryMaintenanceRows(normalizedMaintenanceRows);
      setHistoryUsageRows(normalizedUsageRows);
      setHistoryMovementRows(normalizedMovementRows);
      setMovementWorkflowRows(normalizedMovementWorkflowRows);
      setSelectedHistoryEntry(null);

      const technicianRows = Array.isArray(techniciansRes?.items)
        ? techniciansRes.items
        : Array.isArray(techniciansRes)
          ? techniciansRes
          : [];
      setMaintenanceTechnicians(technicianRows);
    } catch (e) { console.error('Error:', e); }
    finally {
      setLoading(false);
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // realtime: refresh when equipment events arrive
  useEffect(() => {
    const onRefresh = (e) => { fetchData(); };
    window.addEventListener('refresh:equipment', onRefresh);
    return () => window.removeEventListener('refresh:equipment', onRefresh);
  }, [fetchData]);

  const loadManagerCandidates = useCallback(async (scopeKey, scopeQuery = {}) => {
    try {
      const response = await api.equipment.managerCandidates(scopeQuery || {});
      const rows = Array.isArray(response?.items)
        ? response.items
        : Array.isArray(response)
          ? response
          : [];
      let normalized = normalizeConfirmedManagerCandidates(rows);

      if (!normalized.length) {
        const fallbackResponse = await api.soldiers.equipmentManagersForScope({ include_profile_fallback: 'true' }).catch(() => null);
        const fallbackRows = Array.isArray(fallbackResponse?.items)
          ? fallbackResponse.items
          : Array.isArray(fallbackResponse)
            ? fallbackResponse
            : [];
        normalized = normalizeConfirmedManagerCandidates(fallbackRows);
      }

      if (scopeKey === 'add') {
        setAddManagerCandidates(normalized);
      } else {
        setDetailManagerCandidates(normalized);
      }
    } catch {
      if (scopeKey === 'add') setAddManagerCandidates([]);
      else setDetailManagerCandidates([]);
    }
  }, [normalizeConfirmedManagerCandidates]);

  useEffect(() => {
    loadManagerCandidates('add', {
      category: addForm.category,
      managing_unit: addForm.managing_unit,
      equipment_id: addForm.equipment_id || undefined,
      include_profile_fallback: 'true'
    });
  }, [loadManagerCandidates, addForm.category, addForm.managing_unit]);

  useEffect(() => {
    if (!selectedEquipment?.equipment_id) {
      setDetailManagerCandidates([]);
      return;
    }
    loadManagerCandidates('detail', {
      equipment_id: selectedEquipment.equipment_id,
      category: detailForm.category || selectedEquipment.category,
      managing_unit: detailForm.managing_unit || selectedEquipment.managing_unit,
      include_profile_fallback: 'true'
    });
  }, [
    loadManagerCandidates,
    selectedEquipment?.equipment_id,
    selectedEquipment?.category,
    selectedEquipment?.managing_unit,
    detailForm.category,
    detailForm.managing_unit
  ]);

  useEffect(() => {
    if (!equipment.length) return;
    if (!aiEquipmentId) {
      const firstEquipmentId = String(equipment[0].equipment_id || '');
      if (!firstEquipmentId) return;
      setAiEquipmentId(firstEquipmentId);
      if (aiHistoryEquipmentFilter === 'all') {
        setAiHistoryEquipmentFilter(firstEquipmentId);
      }
    }
  }, [equipment, aiEquipmentId, aiHistoryEquipmentFilter]);

  useEffect(() => {
    const sourceRows = historyTab === 'maintenance'
      ? historyMaintenanceRows
      : historyTab === 'usage'
        ? historyUsageRows
        : historyMovementRows;
    if (!sourceRows.length) {
      setSelectedHistoryEntry(null);
      return;
    }
    setSelectedHistoryEntry((prev) => {
      if (prev && sourceRows.some((item) => item.history_id === prev.history_id)) return prev;
      return null;
    });
  }, [historyTab, historyMaintenanceRows, historyUsageRows, historyMovementRows]);

  useEffect(() => {
    if (selectedEquipment?.equipment_id) {
      const equipmentId = String(selectedEquipment.equipment_id || '');
      setAiEquipmentId(equipmentId);
      setAiHistoryEquipmentFilter(equipmentId);
    }
  }, [selectedEquipment]);

  const openHistoryDetail = useCallback(async (entry, tab = historyTab) => {
    if (!entry) return;
    const targetTab = tab || historyTab;
    setSelectedHistoryEntry(entry);
    setHistoryDetailError('');

    if (targetTab !== 'maintenance' && targetTab !== 'usage') return;

    const cacheBucket = historyDetailCacheRef.current[targetTab];
    const cacheKey = String(entry.history_id || '').trim();
    if (cacheBucket && cacheKey && cacheBucket.has(cacheKey)) {
      setSelectedHistoryEntry(cacheBucket.get(cacheKey));
      return;
    }

    setHistoryDetailLoading(true);
    try {
      const raw = targetTab === 'maintenance'
        ? await api.equipment.historyMaintenanceDetail(cacheKey)
        : await api.equipment.historyUsageDetail(cacheKey);
      const detail = raw?.data || raw;

      if (targetTab === 'maintenance') {
        const merged = {
          ...entry,
          ...(detail || {}),
          ...(detail?.equipment || {}),
          ...(detail?.maintenance || {}),
          ...(detail?.result || {}),
          ...(detail?.cost || {}),
          equipment: {
            ...(entry.equipment || {}),
            ...(detail?.equipment || {})
          },
          note: detail?.note ?? detail?.maintenance?.note ?? entry.note
        };
        cacheBucket?.set(cacheKey, merged);
        setSelectedHistoryEntry(merged);
      } else {
        const merged = {
          ...entry,
          ...(detail || {}),
          ...(detail?.equipment || {}),
          ...(detail?.training || {}),
          ...(detail?.usage || {}),
          ...(detail?.condition || {}),
          equipment: {
            ...(entry.equipment || {}),
            ...(detail?.equipment || {})
          },
          note: detail?.note ?? entry.note,
          training_session_name: detail?.training?.session_name ?? entry.training_session_name,
          training_topic: detail?.training?.topic ?? entry.training_topic,
          unit_name: detail?.training?.unit_name ?? entry.unit_name,
          responsible_person: detail?.training?.responsible_person ?? entry.responsible_person
        };
        cacheBucket?.set(cacheKey, merged);
        setSelectedHistoryEntry(merged);
      }
    } catch (error) {
      setHistoryDetailError(error?.message || 'Không thể tải chi tiết bản ghi');
    } finally {
      setHistoryDetailLoading(false);
    }
  }, [historyTab]);

  useEffect(() => {
    if (!selectedHistoryEntry || (historyTab !== 'maintenance' && historyTab !== 'usage')) return;
    const cacheBucket = historyDetailCacheRef.current[historyTab];
    const cacheKey = String(selectedHistoryEntry.history_id || '').trim();
    if (!cacheKey) return;
    if (cacheBucket?.has(cacheKey)) return;
    if (historyDetailLoading) return;
    openHistoryDetail(selectedHistoryEntry, historyTab);
  }, [selectedHistoryEntry, historyTab, historyDetailLoading, openHistoryDetail]);

  const movementEquipmentOptions = useMemo(
    () => equipment.filter((item) => item && item.equipment_id),
    [equipment]
  );

  const movementUnitOptions = useMemo(() => {
    const options = new Set(MANAGING_UNITS.filter(Boolean));
    movementEquipmentOptions.forEach((item) => {
      if (item?.managing_unit) options.add(item.managing_unit);
    });
    movementWorkflowRows.forEach((item) => {
      if (item?.from_unit) options.add(item.from_unit);
      if (item?.to_unit) options.add(item.to_unit);
    });
    return Array.from(options);
  }, [movementEquipmentOptions, movementWorkflowRows]);

  const movementLocationOptionsByUnit = useMemo(() => {
    const map = new Map();
    const pushOption = (unit, location) => {
      const u = String(unit || '').trim();
      const l = String(location || '').trim();
      if (!u || !l) return;
      const current = map.get(u) || new Set();
      current.add(l);
      map.set(u, current);
    };

    movementEquipmentOptions.forEach((item) => {
      pushOption(item?.managing_unit, item?.location);
    });
    movementWorkflowRows.forEach((item) => {
      pushOption(item?.from_unit, item?.from_location);
      pushOption(item?.to_unit, item?.to_location);
    });

    return map;
  }, [movementEquipmentOptions, movementWorkflowRows]);

  const movementFromLocationOptions = useMemo(() => {
    const unit = String(movementForm.from_unit || '').trim();
    const set = movementLocationOptionsByUnit.get(unit);
    if (set && set.size) return Array.from(set);
    return LOCATIONS.filter(Boolean);
  }, [movementForm.from_unit, movementLocationOptionsByUnit]);

  const movementToLocationOptions = useMemo(() => {
    const unit = String(movementForm.to_unit || '').trim();
    const set = movementLocationOptionsByUnit.get(unit);
    if (set && set.size) return Array.from(set);
    return LOCATIONS.filter(Boolean);
  }, [movementForm.to_unit, movementLocationOptionsByUnit]);

  const selectedMovementEquipment = useMemo(() => {
    if (!movementForm.equipment_id) return null;
    return movementEquipmentOptions.find((item) => item.equipment_id === movementForm.equipment_id) || null;
  }, [movementForm.equipment_id, movementEquipmentOptions]);

  useEffect(() => {
    if (!selectedMovementEquipment) return;
    setMovementForm((prev) => ({
      ...prev,
      from_unit: prev.from_unit || selectedMovementEquipment.managing_unit || '',
      from_location: prev.from_location || selectedMovementEquipment.location || '',
      requested_by: prev.requested_by || selectedMovementEquipment.manager || ''
    }));
  }, [selectedMovementEquipment]);

  useEffect(() => {
    if (!movementForm.from_unit) return;
    if (!movementFromLocationOptions.length) return;
    if (movementForm.from_location && movementFromLocationOptions.includes(movementForm.from_location)) return;
    setMovementForm((prev) => ({ ...prev, from_location: movementFromLocationOptions[0] || prev.from_location || '' }));
  }, [movementForm.from_unit, movementForm.from_location, movementFromLocationOptions]);

  useEffect(() => {
    if (!movementForm.to_unit) return;
    if (!movementToLocationOptions.length) return;
    if (movementForm.to_location && movementToLocationOptions.includes(movementForm.to_location)) return;
    setMovementForm((prev) => ({ ...prev, to_location: movementToLocationOptions[0] || prev.to_location || '' }));
  }, [movementForm.to_unit, movementForm.to_location, movementToLocationOptions]);

  const openMovementModal = (seedEquipment = null) => {
    const seed = seedEquipment || selectedEquipment || equipment[0] || null;
    setMovementForm({
      equipment_id: seed?.equipment_id || '',
      quantity: 1,
      from_unit: seed?.managing_unit || '',
      from_location: seed?.location || '',
      to_unit: '',
      to_location: '',
      movement_reason: '',
      requested_by: seed?.manager || '',
      note: ''
    });
    setShowMovementModal(true);
  };

  const handleSubmitMovementOrder = async () => {
    if (!movementForm.equipment_id || !movementForm.from_unit || !movementForm.to_unit || !movementForm.movement_reason) {
      showToast('Cần chọn trang bị, đơn vị đi/đến và lý do điều chuyển', 'error');
      return;
    }

    const quantity = Number(movementForm.quantity || 0);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      showToast('Số lượng điều chuyển phải lớn hơn 0', 'error');
      return;
    }

    setMovementSubmitting(true);
    try {
      await api.equipment.createMovement({
        equipment_id: movementForm.equipment_id,
        quantity,
        from_unit: movementForm.from_unit,
        from_location: movementForm.from_location || null,
        to_unit: movementForm.to_unit,
        to_location: movementForm.to_location || null,
        movement_reason: movementForm.movement_reason,
        requested_by: movementForm.requested_by || null,
        note: movementForm.note || null
      });
      setShowMovementModal(false);
      setHistoryTab('movement');
      setHistoryPage(1);
      await fetchData();
      showToast('Đã tạo lệnh điều chuyển, chờ phê duyệt', 'success');
    } catch (error) {
      showToast(error?.message || 'Không thể tạo lệnh điều chuyển', 'error');
    } finally {
      setMovementSubmitting(false);
    }
  };

  const handleMovementLifecycleAction = (movementItem, nextStatus) => {
    const movementId = movementItem?.movement_id;
    if (!movementId || !nextStatus) return;

    const actionDef = getMovementActionList(movementItem.status).find((item) => item.status === nextStatus);
    const actionLabel = actionDef?.label || MOVEMENT_STATUS_LABELS[nextStatus] || 'cập nhật trạng thái';

    setConfirmDialog({
      show: true,
      message: `Xác nhận ${actionLabel.toLowerCase()} cho lệnh ${movementId}?`,
      onConfirm: async () => {
        setMovementStatusUpdating((prev) => ({ ...prev, [movementId]: true }));
        try {
          const operator = movementItem.requested_by || movementItem.handover_by || movementItem.received_by || 'Điều phối viên';
          const payload = nextStatus === 'approved'
            ? { status: nextStatus, approved_by: operator }
            : nextStatus === 'handed_over'
              ? { status: nextStatus, handover_by: operator }
              : nextStatus === 'received'
                ? { status: nextStatus, received_by: operator }
                : nextStatus === 'completed'
                  ? {
                    status: nextStatus,
                    handover_by: movementItem.handover_by || operator,
                    received_by: movementItem.received_by || operator
                  }
                  : { status: nextStatus };
          await api.equipment.updateMovementStatus(movementId, payload);
          await fetchData();
          showToast(`Đã ${actionLabel.toLowerCase()} thành công`, 'success');
        } catch (error) {
          showToast(error?.message || 'Không thể cập nhật trạng thái điều chuyển', 'error');
        } finally {
          setMovementStatusUpdating((prev) => ({ ...prev, [movementId]: false }));
          setConfirmDialog({ show: false, message: '', onConfirm: null });
        }
      }
    });
  };

  const stats = useMemo(() => {
    const sc = equipment.reduce((a, i) => { a[i.status] = (a[i.status] || 0) + 1; return a; }, {});
    const avgH = equipment.length > 0 ? Math.round(equipment.reduce((s, i) => s + (i.condition_score || 0), 0) / equipment.length) : 0;
    const needsM = equipment.filter(i => i.next_maintenance_due && (new Date(i.next_maintenance_due) - new Date()) / 864e5 <= 7).length;
    return { total: equipment.length, ready: sc['Sẵn sàng'] || 0, inUse: sc['Đang sử dụng'] || 0, maintenance: (sc['Bảo dưỡng'] || 0) + (sc['Đang bảo dưỡng'] || 0), inactive: sc['Không hoạt động'] || 0, avgHealth: avgH, needsMaintenance: needsM };
  }, [equipment]);

  const fetchAiHistory = useCallback(async (page = aiHistoryPage, filters = {}) => {
    if (activeSection !== 'ai') return;
    const selectedEquipmentId = filters.equipment_id ?? aiHistoryEquipmentFilter;
    const selectedFromDate = filters.from_date ?? aiHistoryFromDate;
    const selectedToDate = filters.to_date ?? aiHistoryToDate;
    const dateRangeError = getAiHistoryDateRangeError(selectedFromDate, selectedToDate);
    if (dateRangeError) {
      setAiHistoryFilterError(dateRangeError);
      setAiHistoryError('');
      return;
    }

    setAiHistoryFilterError('');
    setAiHistoryLoading(true);
    setAiHistoryError('');
    try {
      const response = await api.ai.listPredictionRuns({
        page,
        page_size: aiHistoryPageSize,
        prediction_source: 'ai_service',
        ...(selectedEquipmentId !== 'all' ? { equipment_id: selectedEquipmentId } : {}),
        ...(selectedFromDate ? { from_date: selectedFromDate } : {}),
        ...(selectedToDate ? { to_date: selectedToDate } : {})
      });
      setAiRunHistory(response?.items || []);
      setAiHistoryTotal(Number(response?.pagination?.total || 0));
      setAiHistoryTotalPages(Number(response?.pagination?.total_pages || 1));
      setAiHistoryPage(Number(response?.pagination?.page || page));
    } catch (error) {
      console.error(error);
      setAiRunHistory([]);
      setAiHistoryTotal(0);
      setAiHistoryTotalPages(1);
      setAiHistoryError(error?.message || 'Không thể tải lịch sử AI');
    } finally {
      setAiHistoryLoading(false);
    }
  }, [activeSection, aiHistoryEquipmentFilter, aiHistoryFromDate, aiHistoryToDate, aiHistoryPage, aiHistoryPageSize]);

  const fetchAiPrediction = useCallback(async () => {
    const target = equipment.find((item) => item.equipment_id === aiEquipmentId);
    if (!target) {
      setAiPrediction(null);
      return;
    }

    setAiPredictionLoading(true);
    setAiPredictionError('');

    const yearsUsed = target.allocation_year
      ? Math.max(0, new Date().getFullYear() - Number(target.allocation_year))
      : 0;
    const targetMaintenanceRows = historyMaintenanceRows.filter((row) => {
      const rowEquipmentId = row?.equipment_id || row?.equipment?.equipment_id;
      return String(rowEquipmentId || '') === String(target.equipment_id || '');
    });
    const targetActualCosts = targetMaintenanceRows
      .map((row) => Number(row.actual_cost ?? row.cost))
      .filter((value) => Number.isFinite(value) && value >= 0);
    const maintenanceCostFromHistory = targetActualCosts.reduce((sum, value) => sum + value, 0);
    const hasReliableHistoryCost = targetActualCosts.length >= 2;
    const maintenanceCostInput = hasReliableHistoryCost
      ? maintenanceCostFromHistory
      : Number(target.repair_cost || 0);
    const maintenanceCostSource = hasReliableHistoryCost ? 'actual_history' : 'repair_cost_fallback';

    const estimatedDowntimeDays = Math.max(0, Math.min(30, Math.round((100 - Number(target.condition_score || 80)) / 5)));
    const payload = {
      equipment_id: target.equipment_id,
      equipment_name: target.name,
      category: target.category,
      unit: target.managing_unit,
      unit_size: Number(target.current_quantity || 0),
      usage_count: Number(target.usage_count || 0),
      max_usage_limit: Math.max(1, Number(target.usage_per_week || 0) * 52),
      current_stock: Number(target.current_quantity || 0),
      lead_time: Number(target.lead_time_days || 30),
      horizon_days: Number(aiHorizon || 30),
      period_days: Number(aiHorizon || 30),
      maintenance_cost: Number(maintenanceCostInput || 0),
      maintenance_cost_total: Number(maintenanceCostInput || 0),
      maintenance_cost_source: maintenanceCostSource,
      maintenance_cost_history_count: targetActualCosts.length,
      replacement_cost: Number(target.replacement_cost || 0),
      lifespan: Number(target.expected_lifespan_years || target.lifespan || 10),
      years_used: yearsUsed,
      failure_frequency: Number(target.usage_count || 0) > 500 ? 4 : 2,
      downtime_days: estimatedDowntimeDays,
      repeated_maintenance: Math.max(1, targetMaintenanceRows.length)
    };

    try {
      const [forecast, maintenance, inventory, replacement] = await Promise.all([
        api.ai.forecast(payload),
        api.ai.maintenance(payload),
        api.ai.inventory(payload),
        api.ai.replacement(payload)
      ]);

      const explainPayload = {
        equipment_id: target.equipment_id,
        equipment_name: target.name,
        usage_count: Number(target.usage_count || 0),
        years_used: yearsUsed,
        lifespan: Number(target.expected_lifespan_years || target.lifespan || 10),
        prediction: replacement,
        factors: [
          ...(forecast?.explain || []).slice(0, 2),
          ...(maintenance?.explain || []).slice(0, 2),
          ...(inventory?.explain || []).slice(0, 2)
        ]
      };
      const explain = await api.ai.aiExplain(explainPayload).catch(() => ({ explain: [] }));

      const result = {
        target,
        forecast,
        maintenance,
        inventory,
        replacement,
        explain,
        costContext: {
          maintenance_cost_source: maintenanceCostSource,
          maintenance_cost_history_count: targetActualCosts.length,
          maintenance_cost_total: Number(maintenanceCostInput || 0),
          replacement_cost: Number(target.replacement_cost || 0)
        }
      };
      setAiPrediction(result);
      try {
        const predictionSourceSet = new Set([
          String(forecast?.prediction_source || ''),
          String(maintenance?.prediction_source || ''),
          String(inventory?.prediction_source || ''),
          String(replacement?.prediction_source || '')
        ].map((value) => value.trim()).filter(Boolean));
        const isAiServicePrediction = predictionSourceSet.size > 0
          && Array.from(predictionSourceSet).every((value) => value === 'ai_service');

        const nextHistoryPayload = {
          run_at: new Date().toISOString(),
          equipment_id: target.equipment_id,
          equipment_name: target.name,
          serial_number: target.serial_number,
          horizon: Number(aiHorizon),
          ai_score: Math.round(Number(maintenance?.healthScore || maintenance?.health_score || 0)),
          maintenance_status: maintenance?.status || 'OK',
          inventory_status: inventory?.status || 'ENOUGH',
          replacement_recommendation: replacement?.recommendation || 'KEEP',
          suggested_order: Number(inventory?.suggested_order || inventory?.projected_need || 0),
          insight: (replacement?.top_causes || maintenance?.top_causes || explain?.explain || explain?.explanation || forecast?.reason || []).slice(0, 1)[0] || '',
          prediction_source: 'ai_service'
        };

        const latestSameScope = aiRunHistory.find((row) => (
          String(row?.equipment_id || '') === String(nextHistoryPayload.equipment_id || '')
          && Number(row?.horizon || 0) === Number(nextHistoryPayload.horizon || 0)
        ));
        const isDuplicateRun = latestSameScope
          && Number(latestSameScope.ai_score || 0) === Number(nextHistoryPayload.ai_score || 0)
          && String(latestSameScope.maintenance_status || '') === String(nextHistoryPayload.maintenance_status || '')
          && String(latestSameScope.inventory_status || '') === String(nextHistoryPayload.inventory_status || '')
          && String(latestSameScope.replacement_recommendation || '') === String(nextHistoryPayload.replacement_recommendation || '')
          && Number(latestSameScope.suggested_order || 0) === Number(nextHistoryPayload.suggested_order || 0)
          && String(latestSameScope.insight || '').trim() === String(nextHistoryPayload.insight || '').trim();

        setAiHistoryEquipmentFilter(String(target.equipment_id || ''));
        if (!isAiServicePrediction) {
          showToast('Kết quả hiện tại đang ở chế độ fallback, không lưu vào lịch sử AI chính thức.', 'error');
          await fetchAiHistory(1, { equipment_id: String(target.equipment_id || '') });
          return;
        }
        if (isDuplicateRun) {
          showToast('Kết quả không đổi so với lần chạy gần nhất, không ghi trùng lịch sử.', 'success');
          await fetchAiHistory(1, { equipment_id: String(target.equipment_id || '') });
        } else {
          await api.ai.createPredictionRun(nextHistoryPayload);
          await fetchAiHistory(1, { equipment_id: String(target.equipment_id || '') });
        }
      } catch (historyError) {
        console.error('Không thể lưu lịch sử dự đoán AI', historyError);
      }
    } catch (error) {
      console.error(error);
      setAiPredictionError('Hệ thống dự đoán đang gặp lỗi xử lý. Vui lòng thử lại hoặc kiểm tra dữ liệu đầu vào.');
      setAiPrediction(null);
    } finally {
      setAiPredictionLoading(false);
    }
  }, [equipment, aiEquipmentId, aiHorizon, fetchAiHistory, historyMaintenanceRows, aiRunHistory, showToast]);

  const fetchAiModelDashboard = useCallback(async () => {
    if (activeSection !== 'ai') return;
    setAiModelDashboardLoading(true);
    try {
      const data = await api.ai.equipmentModelDashboard();
      setAiModelDashboard(data || null);
    } catch (error) {
      console.error(error);
      setAiModelDashboard(null);
    } finally {
      setAiModelDashboardLoading(false);
    }
  }, [activeSection]);

  useEffect(() => {
    if (activeSection !== 'ai') return;
    // Keep snapshot consistent with the selected equipment; user must click run to compute.
    setAiPrediction(null);
    setAiPredictionError('');
  }, [activeSection, aiEquipmentId]);

  useEffect(() => {
    if (activeSection !== 'ai') return;
    if (!aiEquipmentId) return;
    if (aiHistoryEquipmentFilter !== 'all') return;
    setAiHistoryEquipmentFilter(String(aiEquipmentId));
  }, [activeSection, aiEquipmentId, aiHistoryEquipmentFilter]);

  useEffect(() => {
    if (activeSection !== 'ai') return;
    fetchAiModelDashboard();
  }, [activeSection, fetchAiModelDashboard]);

  useEffect(() => {
    if (activeSection !== 'ai') return;
    fetchAiHistory(aiHistoryPage);
  }, [activeSection, aiHistoryPage, fetchAiHistory]);

  useEffect(() => {
    if (activeSection !== 'ai') return;
    const dateRangeError = getAiHistoryDateRangeError(aiHistoryFromDate, aiHistoryToDate);
    if (dateRangeError) {
      setAiHistoryFilterError(dateRangeError);
      return;
    }
    setAiHistoryFilterError('');
    if (aiHistoryPage === 1) {
      fetchAiHistory(1);
      return;
    }
    setAiHistoryPage(1);
  }, [activeSection, aiHistoryEquipmentFilter, aiHistoryFromDate, aiHistoryToDate, aiHistoryResultFilter, aiHistoryPage, fetchAiHistory]);

  const filteredEquipment = useMemo(() => {
    let r = [...equipment];
    if (searchQuery) { const q = searchQuery.toLowerCase(); r = r.filter(i => [i.name, i.serial_number, i.category, i.managing_unit, i.manufacturer, i.manager_name || i.manager, i.notes].some(v => (v || '').toLowerCase().includes(q))); }
    if (filterCategory) r = r.filter(i => i.category === filterCategory);
    if (filterGroup) r = r.filter(i => (i.group || '') === filterGroup);
    if (filterStatus) r = r.filter(i => i.status === filterStatus);
    if (filterUnit) r = r.filter(i => i.managing_unit === filterUnit);
    r.sort((a, b) => { let va = a[sortField] ?? '', vb = b[sortField] ?? ''; if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va; return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va)); });
    return r;
  }, [equipment, searchQuery, filterCategory, filterStatus, filterUnit, sortField, sortDir]);

  const paginatedEquipment = useMemo(() => filteredEquipment.slice((currentPage - 1) * pageSize, currentPage * pageSize), [filteredEquipment, currentPage]);
  const totalPages = Math.ceil(filteredEquipment.length / pageSize);

  const statusOverview = useMemo(() => {
    const total = Math.max(filteredEquipment.length, 1);
    return Object.entries(STATUS_MAP).map(([status, cfg]) => {
      const count = filteredEquipment.filter((item) => item.status === status).length;
      return {
        status,
        count,
        percent: Math.round((count / total) * 100),
        color: cfg.color,
        bg: cfg.bg
      };
    }).filter((row) => row.count > 0);
  }, [filteredEquipment]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    filteredEquipment.forEach((item) => {
      const key = item.group || item.category || 'Khác';
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredEquipment]);

  const topUnitBreakdown = useMemo(() => {
    const map = {};
    filteredEquipment.forEach((item) => {
      const key = item.managing_unit || 'Chưa phân đơn vị';
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredEquipment]);

  const getHistoryResultMeta = useCallback((row) => resolveAiHistoryResultMeta(row), []);

  const aiFilteredHistory = useMemo(() => {
    if (aiHistoryResultFilter === 'all') return aiRunHistory;
    return aiRunHistory.filter((row) => getHistoryResultMeta(row).key === aiHistoryResultFilter);
  }, [aiRunHistory, aiHistoryResultFilter, getHistoryResultMeta]);

  const selectEquipment = async (item) => {
    const normalizedItem = normalizeEquipmentRecord(item);
    setSelectedEquipment(normalizedItem);
    setDetailForm({ ...normalizedItem });
    setEditMode(false);
    try { const h = await api.equipment.maintenanceHistory(item.equipment_id); setMaintenanceHistory(h || []); } catch { setMaintenanceHistory([]); }
  };

  const handleSaveDetail = async () => {
    if (!selectedEquipment) return;
    const detailManagerId = String(detailForm.manager_id || '').trim();
    const detailManagerValid = !detailManagerId || detailManagerCandidateMap.has(detailManagerId);
    if (!detailManagerValid) {
      showToast('Người quản lý hiện tại không còn hợp lệ theo phạm vi nhiệm vụ, vui lòng chọn lại', 'error');
      return;
    }
    if (detailManagerCandidates.length > 0 && !String(detailForm.manager_id || '').trim()) {
      showToast('Vui lòng chọn người quản lý từ danh sách đủ điều kiện', 'error');
      return;
    }
    try {
      const p = {
        ...detailForm,
        image: normalizeEquipmentImage(detailForm.image),
        manager_id: detailForm.manager_id || null,
        manager_name: detailForm.manager_name || null,
        condition_score: Number(detailForm.condition_score),
        usage_per_week: Number(detailForm.usage_per_week),
        usage_hours: Number(detailForm.usage_hours),
        usage_count: Number(detailForm.usage_count),
        total_run_km: Number(detailForm.total_run_km),
        current_quantity: Number(detailForm.current_quantity),
        minimum_quantity: Number(detailForm.minimum_quantity),
        monthly_consumption_rate: Number(detailForm.monthly_consumption_rate),
        lead_time_days: Number(detailForm.lead_time_days),
        wear_level: Number(detailForm.wear_level),
        repair_cost: Number(detailForm.repair_cost),
        replacement_cost: Number(detailForm.replacement_cost),
        purchase_cost: Number(detailForm.purchase_cost),
        maintenance_interval_days: Number(detailForm.maintenance_interval_days),
        maintenance_interval_hours: Number(detailForm.maintenance_interval_hours),
        maintenance_interval_usage_count: Number(detailForm.maintenance_interval_usage_count),
        lifespan: Number(detailForm.lifespan),
        expected_lifespan_years: Number(detailForm.expected_lifespan_years),
        allocation_year: Number(detailForm.allocation_year) || null
      };
      await api.equipment.update(selectedEquipment.equipment_id, p); await fetchData(); setEditMode(false);
      try {
        const u = await api.equipment.get(selectedEquipment.equipment_id);
        const normalized = normalizeEquipmentRecord(u);
        setSelectedEquipment(normalized);
        setDetailForm({ ...normalized });
      } catch {}
      showToast('Cập nhật trang bị thành công!', 'success');
    } catch (e) { console.error(e); showToast('Lỗi khi cập nhật trang bị', 'error'); }
  };

  const handleDeleteEquipment = (item) => {
    setConfirmDialog({
      show: true,
      message: `Xác nhận xóa trang bị "${item.name}" (${item.serial_number})?`,
      onConfirm: async () => {
        try {
          await api.equipment.delete(item.equipment_id); await fetchData();
          if (selectedEquipment?.equipment_id === item.equipment_id) setSelectedEquipment(null);
          showToast('Đã xóa trang bị thành công!', 'success');
        } catch (e) { console.error(e); showToast('Lỗi khi xóa trang bị', 'error'); }
        setConfirmDialog({ show: false, message: '', onConfirm: null });
      }
    });
  };

  const handleAddEquipment = async (e) => {
    e.preventDefault();
    if (!addForm.name || !addForm.name.trim()) { showToast('Vui lòng nhập tên trang bị', 'error'); return; }
    const addManagerId = String(addForm.manager_id || '').trim();
    const addManagerValid = !addManagerId || addManagerCandidateMap.has(addManagerId);
    if (!addManagerValid) {
      showToast('Người quản lý đã chọn không hợp lệ theo phạm vi trang bị', 'error');
      return;
    }
    if (addManagerCandidates.length > 0 && !String(addForm.manager_id || '').trim()) {
      showToast('Vui lòng chọn người quản lý từ danh sách đủ điều kiện', 'error');
      return;
    }
    try {
      const p = {
        ...addForm,
        image: normalizeEquipmentImage(addForm.image),
        serial_number: autoSerial ? 'auto' : addForm.serial_number,
        manager_id: addForm.manager_id || null,
        manager_name: addForm.manager_name || null,
        condition_score: Number(addForm.condition_score),
        usage_per_week: Number(addForm.usage_per_week),
        usage_hours: Number(addForm.usage_hours),
        usage_count: Number(addForm.usage_count),
        total_run_km: Number(addForm.total_run_km),
        current_quantity: Number(addForm.current_quantity),
        minimum_quantity: Number(addForm.minimum_quantity),
        monthly_consumption_rate: Number(addForm.monthly_consumption_rate),
        lead_time_days: Number(addForm.lead_time_days),
        wear_level: Number(addForm.wear_level),
        repair_cost: Number(addForm.repair_cost),
        replacement_cost: Number(addForm.replacement_cost),
        purchase_cost: Number(addForm.purchase_cost),
        maintenance_interval_days: Number(addForm.maintenance_interval_days),
        maintenance_interval_hours: Number(addForm.maintenance_interval_hours),
        maintenance_interval_usage_count: Number(addForm.maintenance_interval_usage_count),
        lifespan: Number(addForm.lifespan),
        expected_lifespan_years: Number(addForm.expected_lifespan_years),
        allocation_year: Number(addForm.allocation_year) || new Date().getFullYear()
      };
      await api.equipment.create(p); await fetchData(); setAddForm({ ...DEFAULT_FORM }); setInventoryTab('all');
      showToast('Thêm trang bị thành công!', 'success');
    } catch (e) { console.error(e); showToast('Lỗi khi thêm trang bị: ' + (e.message || 'Không xác định'), 'error'); }
  };

  const handleGenerateSerial = async () => {
    try { const r = await api.equipment.generateSerial({ category: addForm.category, managing_unit: addForm.managing_unit, allocation_year: addForm.allocation_year }); setAddForm(p => ({ ...p, serial_number: r.serial_number })); } catch (e) { console.error(e); }
  };

  const handleResetAddForm = () => {
    setAddForm({ ...DEFAULT_FORM });
    setAutoSerial(true);
  };

  const handleLoadSampleEquipment = () => {
    const sampleNameByGroup = {
      'I. Vũ khí bộ binh': 'Súng trường huấn luyện tiêu chuẩn',
      'II. Pháo binh': 'Pháo kéo huấn luyện',
      'III. Tăng – Thiết giáp': 'Xe bọc thép cơ động',
      'IV. Phòng không': 'Radar cảnh giới cơ động',
      'V. Không quân': 'Thiết bị bảo dưỡng hàng không',
      'VI. Hải quân': 'Thiết bị liên lạc hải quân',
      'VII. Tên lửa chiến dịch': 'Bệ phóng mô phỏng',
      'VIII. Tác chiến điện tử': 'Máy gây nhiễu tín hiệu',
      'IX. Công binh – Hóa học': 'Bộ công cụ công binh',
      'X. Thông tin – Chỉ huy': 'Trạm vô tuyến dã chiến',
      'XI. Hậu cần – Kỹ thuật': 'Xe vận tải kỹ thuật'
    };

    const group = addForm.group || CATEGORY_GROUPS[0].label;
    const options = CATEGORIES.filter(c => c.groupLabel === group);
    const pickCategory = options[0]?.value || addForm.category || CATEGORIES[0]?.value || '';
    const firstManager = addManagerCandidates[0] || null;
    const firstManagerId = String(firstManager?.manager_id || firstManager?.soldier_id || '').trim();

    setAddForm(prev => ({
      ...prev,
      name: sampleNameByGroup[group] || 'Trang bị mẫu kiểm thử',
      category: pickCategory,
      model: prev.model || 'Hệ cơ khí tiêu chuẩn',
      unit: prev.unit || 'cái',
      status: 'Sẵn sàng',
      condition_score: 85,
      usage_hours: 120,
      usage_per_week: 12,
      usage_count: 24,
      current_quantity: 8,
      minimum_quantity: 2,
      managing_unit: prev.managing_unit || 'Kho Trung tâm',
      manager_id: prev.manager_id || firstManagerId || '',
      manager_name: prev.manager_name || firstManager?.full_name || '',
      manufacturer: prev.manufacturer || MANUFACTURERS[0],
      equipment_type: prev.equipment_type || 'Tiêu chuẩn',
      import_date: prev.import_date || new Date().toISOString().slice(0, 10),
      purchase_date: prev.purchase_date || new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10),
      commissioning_date: prev.commissioning_date || new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10),
      warranty_until: prev.warranty_until || new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10),
      last_maintenance: prev.last_maintenance || new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10),
      next_maintenance_due: prev.next_maintenance_due || new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
      ai_alert_level: 'Thấp',
      notes: prev.notes || 'Mẫu dữ liệu phục vụ nhập nhanh và kiểm thử quy trình bảo dưỡng.'
    }));
    showToast('Đã nạp mẫu trang bị', 'success');
  };

  const handleSeedBulkSampleEquipment = async () => {
    try {
      const result = await api.equipment.seedBulkSample(15);
      await fetchData();
      showToast(`Đã nạp mẫu thành công ${Number(result?.created || 0)} trang bị ngẫu nhiên (tối đa 15/lần).`, 'success');
    } catch (e) {
      console.error(e);
      showToast(e?.message || 'Không thể nạp mẫu hàng loạt', 'error');
    }
  };

  const handleDeleteAllEquipment = () => {
    setConfirmDialog({
      show: true,
      message: 'Xác nhận xóa toàn bộ trang bị trong kho? Hành động này không thể hoàn tác.',
      onConfirm: async () => {
        try {
          const result = await api.equipment.deleteAll();
          await fetchData();
          setSelectedEquipment(null);
          showToast(`Đã xóa toàn bộ trang bị (${Number(result?.deleted_count || 0)} bản ghi).`, 'success');
        } catch (e) {
          console.error(e);
          showToast(e?.message || 'Không thể xóa toàn bộ trang bị', 'error');
        }
        setConfirmDialog({ show: false, message: '', onConfirm: null });
      }
    });
  };

  const safeCsvCell = (value) => {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const downloadTableFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportRowsAsCsv = (headers, rows, filenamePrefix) => {
    const csv = [headers.join(','), ...rows.map(row => row.map(safeCsvCell).join(','))].join('\n');
    downloadTableFile(`\uFEFF${csv}`, `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
    showToast('Xuất CSV thành công!', 'success');
  };

  const exportRowsAsExcel = (headers, rows, filenamePrefix) => {
    const csv = [headers.join(','), ...rows.map(row => row.map(safeCsvCell).join(','))].join('\n');
    downloadTableFile(`\uFEFF${csv}`, `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.xls`, 'application/vnd.ms-excel;charset=utf-8;');
    showToast('Xuất Excel thành công!', 'success');
  };

  const buildAiHistoryExportDataset = useCallback(async () => {
    const dateRangeError = getAiHistoryDateRangeError(aiHistoryFromDate, aiHistoryToDate);
    if (dateRangeError) {
      showToast(dateRangeError, 'error');
      return { headers: [], rows: [] };
    }

    const headers = [
      'Thời gian',
      'Mã trang bị',
      'Tên trang bị',
      'Serial',
      'Phạm vi ngày',
      'AI Score',
      'Bảo trì',
      'Tồn kho',
      'Khuyến nghị thay thế',
      'Kết quả phân loại',
      'Số lượng đề xuất nhập',
      'AI Insight'
    ];

    const historyResponse = await api.ai.listPredictionRuns({
      page: 1,
      page_size: 1000,
      prediction_source: 'ai_service',
      ...(aiHistoryEquipmentFilter !== 'all' ? { equipment_id: aiHistoryEquipmentFilter } : {}),
      ...(aiHistoryFromDate ? { from_date: aiHistoryFromDate } : {}),
      ...(aiHistoryToDate ? { to_date: aiHistoryToDate } : {})
    }).catch(() => ({ items: [] }));

    const rawItems = historyResponse?.items || [];
    const source = aiHistoryResultFilter === 'all'
      ? rawItems
      : rawItems.filter((item) => resolveAiHistoryResultMeta(item).key === aiHistoryResultFilter);

    const rows = source.map((item) => {
      const resultMeta = resolveAiHistoryResultMeta(item);
      return [
        formatDateTime(item.run_at),
        item.equipment_id || '',
        item.equipment_name || '',
        item.serial_number || '',
        item.horizon || '',
        item.ai_score ?? '',
        item.maintenance_status || '',
        item.inventory_status || '',
        getAiReplacementLabel(item.replacement_recommendation || 'KEEP'),
        resultMeta.label,
        item.suggested_order ?? '',
        item.insight || ''
      ];
    });

    return { headers, rows };
  }, [aiHistoryEquipmentFilter, aiHistoryFromDate, aiHistoryResultFilter, aiHistoryToDate]);

  const handleExportAiPredictionCsv = async () => {
    const { headers, rows } = await buildAiHistoryExportDataset();
    if (!rows.length) {
      showToast('Chưa có dữ liệu lịch sử phù hợp để xuất CSV', 'error');
      return;
    }
    exportRowsAsCsv(headers, rows, 'du-doan-ai-trang-bi');
  };

  const handleExportAiPredictionExcel = async () => {
    const { headers, rows } = await buildAiHistoryExportDataset();
    if (!rows.length) {
      showToast('Chưa có dữ liệu lịch sử phù hợp để xuất Excel', 'error');
      return;
    }
    exportRowsAsExcel(headers, rows, 'du-doan-ai-trang-bi');
  };

  const clearAiRunHistory = () => {
    setConfirmDialog({
      show: true,
      message: 'Xác nhận xóa toàn bộ lịch sử dự đoán AI? Hành động này không thể hoàn tác.',
      onConfirm: async () => {
        setAiHistoryClearing(true);
        try {
          await api.ai.clearPredictionRuns();
          setAiHistoryPage(1);
          await fetchAiHistory(1);
          showToast('Đã xóa toàn bộ lịch sử dự đoán AI', 'success');
        } catch (error) {
          console.error(error);
          showToast('Không thể xóa lịch sử AI', 'error');
        } finally {
          setAiHistoryClearing(false);
          setConfirmDialog({ show: false, message: '', onConfirm: null });
        }
      }
    });
  };

  const handleRefreshAiSnapshot = useCallback(async () => {
    if (aiRefreshLoading) return;
    setAiRefreshLoading(true);
    try {
      await Promise.allSettled([
        fetchAiPrediction(),
        fetchAiHistory(aiHistoryPage),
        fetchAiModelDashboard()
      ]);
    } finally {
      setAiRefreshLoading(false);
    }
  }, [aiHistoryPage, aiRefreshLoading, fetchAiHistory, fetchAiModelDashboard, fetchAiPrediction]);

  const formatCellValue = (item, field) => {
    const value = item?.[field];
    if (['import_date', 'last_maintenance', 'next_maintenance_due', 'purchase_date', 'warranty_until', 'commissioning_date'].includes(field)) {
      return formatDate(value);
    }
    if (field === 'usage_hours') return value != null ? `${value}h` : '--';
    if (field === 'usage_per_week') return value != null ? `${value}h` : '--';
    if (field === 'total_run_km') return value != null ? `${value} km` : '--';
    if (field === 'repair_cost' || field === 'replacement_cost' || field === 'purchase_cost') return value != null ? `${Number(value).toLocaleString('vi-VN')} đ` : '--';
    if (field === 'condition_score') return value != null ? `${value}%` : '0%';
    return value ?? '--';
  };

  const handleExportInventoryCsv = async () => {
    try {
      const csv = await api.equipment.exportCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trang-bi-ai-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Xuất CSV thành công!', 'success');
    } catch (error) {
      console.error(error);
      showToast('Lỗi khi xuất CSV', 'error');
    }
  };

  const handleExportInventoryExcel = () => {
    const headers = ['ID', ...TABLE_COLUMNS.map(col => col.label)];
    const rows = filteredEquipment.map((item, index) => {
      const values = [
        index + 1,
        ...TABLE_COLUMNS.map(col => {
          const raw = formatCellValue(item, col.key);
          const text = String(raw ?? '');
          return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        })
      ];
      return values.join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `danh-sach-trang-bi-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Xuất Excel thành công!', 'success');
  };

  const handleImportInventoryJSON = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const valid = items.filter(item => item && typeof item === 'object' && String(item.name || '').trim());

      if (valid.length === 0) {
        showToast('JSON không có bản ghi hợp lệ', 'error');
        return;
      }

      for (const item of valid) {
        const payload = {
          ...DEFAULT_FORM,
          ...item,
          serial_number: item.serial_number || 'auto',
          condition_score: Number(item.condition_score ?? DEFAULT_FORM.condition_score),
          expected_lifespan_years: Number(item.expected_lifespan_years ?? DEFAULT_FORM.expected_lifespan_years),
          lifespan: Number(item.lifespan ?? DEFAULT_FORM.lifespan),
          usage_hours: Number(item.usage_hours ?? DEFAULT_FORM.usage_hours),
          usage_per_week: Number(item.usage_per_week ?? DEFAULT_FORM.usage_per_week),
          usage_count: Number(item.usage_count ?? DEFAULT_FORM.usage_count),
          total_run_km: Number(item.total_run_km ?? DEFAULT_FORM.total_run_km),
          current_quantity: Number(item.current_quantity ?? DEFAULT_FORM.current_quantity),
          minimum_quantity: Number(item.minimum_quantity ?? DEFAULT_FORM.minimum_quantity),
          monthly_consumption_rate: Number(item.monthly_consumption_rate ?? DEFAULT_FORM.monthly_consumption_rate),
          lead_time_days: Number(item.lead_time_days ?? DEFAULT_FORM.lead_time_days),
          wear_level: Number(item.wear_level ?? DEFAULT_FORM.wear_level),
          repair_cost: Number(item.repair_cost ?? DEFAULT_FORM.repair_cost),
          replacement_cost: Number(item.replacement_cost ?? DEFAULT_FORM.replacement_cost),
          allocation_year: Number(item.allocation_year ?? DEFAULT_FORM.allocation_year)
        };
        await api.equipment.create(payload);
      }

      await fetchData();
      showToast(`Nhập JSON thành công ${valid.length} trang bị`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Nhập JSON thất bại: ' + (err.message || 'Lỗi không xác định'), 'error');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const handleImageUpload = (e, isAdd = false) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onloadend = () => { if (isAdd) setAddForm(p => ({ ...p, image: r.result })); else setDetailForm(p => ({ ...p, image: r.result })); };
    r.readAsDataURL(f);
  };

  const openQR = (item) => { setQRTarget(item); setShowQRModal(true); };
  const openAddMaintenance = (item, mode = 'manual') => {
    setScheduleMode(mode);
    setScheduleMessage('');
    setScheduleSubmitting(false);
    setMaintenanceTechnicianRecommendation(null);
    setScheduleForm((prev) => ({
      ...prev,
      equipment_id: item?.equipment_id || prev.equipment_id || equipment[0]?.equipment_id || '',
      scheduled_date: new Date().toISOString().slice(0, 10),
      technician_id: '',
      technician: '',
      maintenance_department: '',
      assignment_status: '',
      assignment_status_label: '',
      assignment_source: ''
    }));
    setShowScheduleModal(true);
  };

  const loadScheduleSuggestions = useCallback(async () => {
    try {
      const payload = await api.ai.autoMaintenanceSchedules();
      const rows = Array.isArray(payload?.suggestions)
        ? payload.suggestions
        : Array.isArray(payload?.data?.suggestions)
          ? payload.data.suggestions
          : Array.isArray(payload)
            ? payload
            : [];
      setScheduleSuggestions(rows);
    } catch {
      setScheduleSuggestions([]);
    }
  }, []);

  useEffect(() => {
    if (!showScheduleModal || scheduleMode !== 'auto') return;
    loadScheduleSuggestions();
  }, [showScheduleModal, scheduleMode, loadScheduleSuggestions]);

  useEffect(() => {
    if (!showScheduleModal || scheduleMode !== 'manual' || !scheduleForm.equipment_id) {
      setMaintenanceTechnicianRecommendation(null);
      return;
    }

    const selectedEquipment = equipment.find((item) => item.equipment_id === scheduleForm.equipment_id);
    if (!selectedEquipment) return;

    let cancelled = false;
    setTechnicianLoading(true);

    api.soldiers.recommendMaintenanceTechnician({
      unit: selectedEquipment.managing_unit || '',
      equipment_category: selectedEquipment.category || ''
    })
      .then((recommendation) => {
        if (cancelled) return;
        setMaintenanceTechnicianRecommendation(recommendation || null);

        const recommendedId = String(recommendation?.recommended_technician_id || '').trim();
        const recommendedName = String(recommendation?.recommended_technician || '').trim();
        const recommendedTeam = String(recommendation?.recommended_team || '').trim();
        const recommendedTech = maintenanceTechnicianLookup.get(recommendedId);
        const resolvedRecommendedId = recommendedTech ? recommendedId : '';
        const resolvedRecommendedName = recommendedTech?.full_name || '';

        setScheduleForm((prev) => {
          if (prev.technician || prev.technician_id) return prev;
          return {
            ...prev,
            technician_id: resolvedRecommendedId,
            technician: resolvedRecommendedName,
            maintenance_department: prev.maintenance_department || recommendedTeam,
            assignment_status: resolvedRecommendedId ? (recommendation?.assignment_status || 'assigned') : 'unassigned',
            assignment_status_label: resolvedRecommendedId ? (recommendation?.assignment_status_label || 'Đề xuất AI') : 'Chưa phân công',
            assignment_source: resolvedRecommendedId ? (recommendation?.assignment_source || 'ai_recommended') : ''
          };
        });
      })
      .catch(() => {
        if (cancelled) return;
        setMaintenanceTechnicianRecommendation(null);
      })
      .finally(() => {
        if (!cancelled) setTechnicianLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showScheduleModal, scheduleMode, scheduleForm.equipment_id, equipment, maintenanceTechnicianLookup]);

  const handleCreateScheduleManual = async () => {
    if (!scheduleForm.equipment_id || !scheduleForm.scheduled_date) {
      setScheduleMessage('Vui lòng chọn trang bị và ngày dự kiến bảo dưỡng.');
      return;
    }

    const selectedTechnician = scheduleForm.technician_id
      ? maintenanceTechnicianLookup.get(String(scheduleForm.technician_id).trim())
      : null;

    if (scheduleForm.technician_id && !selectedTechnician) {
      setScheduleMessage('Kỹ thuật viên đã chọn không hợp lệ. Vui lòng chọn lại từ danh sách lookup.');
      return;
    }

    const resolvedTechnicianName = selectedTechnician?.full_name || '';
    const resolvedTechnicianDepartment = selectedTechnician?.profile?.assigned_workshop_unit || scheduleForm.maintenance_department || '';

    setScheduleSubmitting(true);
    setScheduleMessage('');
    try {
      const result = await api.equipment.createMaintenanceSchedule({
        equipment_id: scheduleForm.equipment_id,
        scheduled_date: scheduleForm.scheduled_date,
        maintenance_type: scheduleForm.maintenance_type,
        priority: scheduleForm.priority,
        technician_id: scheduleForm.technician_id || null,
        technician: resolvedTechnicianName,
        maintenance_department: resolvedTechnicianDepartment || null,
        recommended_team: resolvedTechnicianDepartment || null,
        assignment_status: scheduleForm.assignment_status || (scheduleForm.technician_id ? 'assigned' : 'unassigned'),
        assignment_status_label: scheduleForm.assignment_status_label || (scheduleForm.technician_id ? 'Phân công thủ công' : 'Chưa phân công'),
        assignment_source: scheduleForm.assignment_source || (scheduleForm.technician_id ? 'manual_assigned' : 'ai_recommended'),
        note: scheduleForm.note,
        source: 'manual',
        status: 'pending'
      });
      const reason = result?.data?.reason || result?.reason;
      setScheduleMessage(reason || 'Đã tạo lịch bảo dưỡng thành công.');
      await fetchData();
    } catch (error) {
      setScheduleMessage(error?.message || 'Không thể tạo lịch bảo dưỡng.');
    } finally {
      setScheduleSubmitting(false);
    }
  };

  const handleCreateScheduleFromSuggestion = async (row) => {
    const equipmentId = row?.equipment_id;
    if (!equipmentId) return;

    setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'loading' }));
    try {
      const result = await api.equipment.createMaintenanceSchedule({
        equipment_id: equipmentId,
        scheduled_date: row?.suggested_date || new Date().toISOString().slice(0, 10),
        maintenance_type: row?.maintenance_type || 'Đề xuất AI',
        priority: row?.priority || 'Trung bình',
        technician_id: row?.recommended_technician_id || null,
        technician: row?.recommended_technician || '',
        recommended_technician_id: row?.recommended_technician_id || null,
        recommended_technician: row?.recommended_technician || '',
        recommended_team: row?.recommended_team || null,
        maintenance_department: row?.recommended_team || null,
        assignment_status: row?.assignment_status || null,
        assignment_status_label: row?.assignment_status_label || null,
        assignment_source: row?.assignment_source || null,
        note: row?.reason || 'Tạo từ đề xuất AI trong module Trang bị',
        source: 'ai-auto',
        status: 'pending'
      });

      const reason = result?.data?.reason || result?.reason;
      setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: reason ? 'skipped' : 'done' }));
      if (reason) setScheduleMessage(reason);
      await fetchData();
    } catch {
      setScheduleActionByEquipment((prev) => ({ ...prev, [equipmentId]: 'error' }));
    }
  };

  const handleCreateScheduleAutoBatch = async () => {
    setScheduleSubmitting(true);
    setScheduleMessage('');
    try {
      const result = await api.ai.createAutoMaintenanceSchedules({ max_items: 20 });
      const data = result?.data || {};
      setScheduleMessage(`Đã xử lý ${data.selected_count || 0} đề xuất: tạo ${data.created_count || 0}, bỏ qua ${data.skipped_count || 0}.`);
      await fetchData();
      await loadScheduleSuggestions();
    } catch (error) {
      setScheduleMessage(error?.message || 'Không thể tạo lịch tự động từ AI.');
    } finally {
      setScheduleSubmitting(false);
    }
  };

  const openCompleteMaintenanceModal = (scheduleItem) => {
    if (!scheduleItem?.schedule_id) return;
    const reasonMeta = parseScheduleReason(scheduleItem.reason, scheduleItem.meta);
    const todayYmd = new Date().toISOString().slice(0, 10);
    const fallbackCost = Number(scheduleItem?.equipment?.repair_cost || 0);

    const selectTechnicianById = (candidateId = '') => {
      const normalizedId = String(candidateId || '').trim();
      if (!normalizedId) return null;
      return maintenanceTechnicianLookup.get(normalizedId) || null;
    };

    const selectTechnicianByName = (candidateName = '') => {
      const normalizedName = String(candidateName || '').trim().toLowerCase();
      if (!normalizedName) return null;
      return maintenanceTechnicianOptions.find((row) => String(row?.full_name || '').trim().toLowerCase() === normalizedName) || null;
    };

    const selectedTech = selectTechnicianById(reasonMeta.technician_id)
      || selectTechnicianById(reasonMeta.recommended_technician_id)
      || selectTechnicianByName(reasonMeta.technician)
      || selectTechnicianByName(reasonMeta.recommended_technician)
      || null;

    setCompletionScheduleItem(scheduleItem);
    setCompletionForm({
      technician_id: selectedTech?.soldier_id || '',
      technician: selectedTech?.full_name || reasonMeta.technician || reasonMeta.recommended_technician || '',
      maintenance_department: selectedTech?.profile?.assigned_workshop_unit || reasonMeta.maintenance_department || reasonMeta.recommended_team || '',
      performed_by_unit: reasonMeta.performed_by_unit || selectedTech?.unit || scheduleItem?.equipment?.managing_unit || '',
      maintenance_type: reasonMeta.maintenanceType || scheduleItem?.maintenanceType || 'Định kỳ',
      content: reasonMeta.content || 'Hoàn tất bảo dưỡng theo kế hoạch đã xác nhận',
      estimated_cost: reasonMeta.estimated_cost != null ? String(reasonMeta.estimated_cost) : (fallbackCost ? String(fallbackCost) : ''),
      cost_material: reasonMeta.cost_material != null ? String(reasonMeta.cost_material) : '',
      cost_labor: reasonMeta.cost_labor != null ? String(reasonMeta.cost_labor) : '',
      cost_other: reasonMeta.cost_other != null ? String(reasonMeta.cost_other) : '',
      actual_cost: reasonMeta.actual_cost != null ? String(reasonMeta.actual_cost) : '',
      started_at: reasonMeta.started_at || todayYmd,
      completed_date: reasonMeta.completed_date || todayYmd,
      result_label: reasonMeta.result_label || 'Đã hoàn tất',
      status_after: reasonMeta.status_after || 'Sẵn sàng',
      condition_score_after: '',
      next_due_date: reasonMeta.next_due_date || scheduleItem?.equipment?.next_maintenance_due || '',
      note: normalizeCompletionNote(reasonMeta.note || '')
    });
    setShowCompleteMaintenanceModal(true);
  };

  const handleSubmitMaintenanceCompletion = async () => {
    if (!completionScheduleItem?.schedule_id) return;

    if (!completionForm.technician_id || !selectedCompletionTechnician || !completionForm.performed_by_unit || !completionForm.completed_date) {
      showToast('Cần chọn kỹ thuật viên hợp lệ từ danh sách, đơn vị thực hiện và ngày hoàn tất', 'error');
      return;
    }

    if (!completionCostState.allValid) {
      showToast('Chi phí không hợp lệ: tất cả giá trị phải là số không âm.', 'error');
      return;
    }

    const material = completionCostState.material.value;
    const labor = completionCostState.labor.value;
    const other = completionCostState.other.value;
    const actualCost = completionCostState.actualResolved;
    const estimatedCost = completionCostState.estimated.value;
    const breakdownTotal = completionCostState.breakdownTotal;

    if (actualCost == null) {
      showToast('Không thể hoàn tất bảo dưỡng khi chưa có Tổng chi phí thực tế.', 'error');
      return;
    }

    setCompletionSubmitting(true);
    try {
      await api.equipment.updateMaintenanceScheduleStatus(completionScheduleItem.schedule_id, {
        status: 'completed',
        technician_id: completionForm.technician_id,
        technician: selectedCompletionTechnician.full_name || completionForm.technician,
        maintenance_department: completionForm.maintenance_department || null,
        recommended_team: completionForm.maintenance_department || null,
        performed_by_unit: completionForm.performed_by_unit,
        maintenance_type: completionForm.maintenance_type,
        content: completionForm.content,
        estimated_cost: estimatedCost,
        cost_material: material,
        cost_labor: labor,
        cost_other: other,
        cost_breakdown_total: breakdownTotal,
        actual_cost: actualCost,
        cost: actualCost,
        actual_cost_source: completionCostState.actualInput.value != null
          ? (completionCostState.isOverride ? 'manual_override' : 'manual_entry')
          : (completionCostState.hasBreakdown ? 'breakdown_auto' : 'manual_entry'),
        actual_cost_override: completionCostState.isOverride,
        cost_override_note: completionCostState.isOverride
          ? 'Người dùng đã chỉnh tay tổng chi phí thực tế khác tổng breakdown.'
          : null,
        started_at: completionForm.started_at || null,
        completed_date: completionForm.completed_date,
        result_label: completionForm.result_label,
        status_after: completionForm.status_after,
        condition_score_after: null,
        next_due_date: completionForm.next_due_date || null,
        note: completionForm.note || null,
        assignment_status: 'assigned',
        assignment_status_label: 'Phân công thủ công',
        assignment_source: 'manual_assigned',
        source: 'manual'
      });

      await fetchData();
      setShowCompleteMaintenanceModal(false);
      setCompletionScheduleItem(null);
      showToast('Đã hoàn tất bảo dưỡng và lưu đầy đủ lịch sử', 'success');
    } catch (error) {
      showToast(error?.message || 'Không thể hoàn tất bảo dưỡng', 'error');
    } finally {
      setCompletionSubmitting(false);
    }
  };

  const handleSoftDeleteMaintenanceHistory = (historyItem) => {
    if (!historyItem?.history_id) return;
    setConfirmDialog({
      show: true,
      message: `Xác nhận xóa mềm bản ghi lịch sử ${historyItem.record_id || historyItem.history_id}?`,
      onConfirm: async () => {
        try {
          await api.equipment.deleteMaintenanceHistory(historyItem.history_id, { reason: 'Xóa từ màn hình lịch sử bảo dưỡng' });
          await fetchData();
          setSelectedHistoryEntry((prev) => (prev?.history_id === historyItem.history_id ? null : prev));
          showToast('Đã xóa mềm bản ghi lịch sử bảo dưỡng', 'success');
        } catch (error) {
          showToast(error?.message || 'Không thể xóa lịch sử bảo dưỡng', 'error');
        }
        setConfirmDialog({ show: false, message: '', onConfirm: null });
      }
    });
  };

  const handleDeleteUsageHistory = (historyItem) => {
    if (!historyItem?.history_id && !historyItem?.usage_id) return;
    const historyId = historyItem.history_id || `usage:${historyItem.usage_id}`;
    const equipmentName = historyItem.equipment_name || historyItem.equipment?.name || 'trang bị';
    setConfirmDialog({
      show: true,
      message: `Xác nhận xóa bản ghi sử dụng của ${equipmentName}?`,
      onConfirm: async () => {
        try {
          await api.equipment.deleteUsageHistory(historyId);
          await fetchData();
          setSelectedHistoryEntry((prev) => (prev?.history_id === historyId ? null : prev));
          showToast('Đã xóa bản ghi lịch sử sử dụng', 'success');
        } catch (error) {
          showToast(error?.message || 'Không thể xóa lịch sử sử dụng', 'error');
        }
        setConfirmDialog({ show: false, message: '', onConfirm: null });
      }
    });
  };

  const handleDeleteMovementHistory = (movementItem) => {
    const movementId = String(movementItem?.movement_id || '').trim();
    if (!movementId) return;

    setConfirmDialog({
      show: true,
      message: `Xác nhận xóa phiếu điều chuyển ${movementId}?`,
      onConfirm: async () => {
        try {
          await api.equipment.deleteMovement(movementId);
          await fetchData();
          setSelectedHistoryEntry((prev) => (prev?.movement_id === movementId ? null : prev));
          showToast('Đã xóa phiếu điều chuyển', 'success');
        } catch (error) {
          showToast(error?.message || 'Không thể xóa phiếu điều chuyển', 'error');
        }
        setConfirmDialog({ show: false, message: '', onConfirm: null });
      }
    });
  };

  const handleScheduleLifecycleAction = async (scheduleItem, nextStatus) => {
    const scheduleId = scheduleItem?.schedule_id;
    if (!scheduleId || !nextStatus) return;

    if (nextStatus === 'completed') {
      openCompleteMaintenanceModal(scheduleItem);
      return;
    }

    setScheduleStatusUpdating((prev) => ({ ...prev, [scheduleId]: true }));
    try {
      const reasonMeta = parseScheduleReason(scheduleItem.reason);
      const payload = {
        status: nextStatus,
        technician_id: reasonMeta.technician_id || null,
        technician: reasonMeta.technician || scheduleItem?.equipment?.manager || '',
        maintenance_department: reasonMeta.maintenance_department || reasonMeta.recommended_team || null,
        assignment_status: reasonMeta.assignment_status || null,
        assignment_status_label: reasonMeta.assignment_status_label || null,
        assignment_source: reasonMeta.assignment_source || null,
        note: reasonMeta.note || ''
      };

      if (nextStatus === 'confirmed') {
        payload.started_at = new Date().toISOString().slice(0, 10);
        payload.note = payload.note || 'Xác nhận tiếp nhận bảo dưỡng từ module Trang bị';
      }

      if (nextStatus === 'in_progress') {
        payload.started_at = new Date().toISOString().slice(0, 10);
        payload.note = payload.note || 'Bắt đầu bảo dưỡng theo quy trình đã xác nhận';
      }

      if (nextStatus === 'completed') {
        payload.completed_date = new Date().toISOString().slice(0, 10);
        payload.note = payload.note || 'Hoàn tất bảo dưỡng và ghi nhận kết quả';
      }

      await api.equipment.updateMaintenanceScheduleStatus(scheduleId, payload);
      await fetchData();
      showToast('Cập nhật trạng thái lịch bảo dưỡng thành công', 'success');
    } catch (error) {
      showToast(error?.message || 'Không thể cập nhật trạng thái lịch bảo dưỡng', 'error');
    } finally {
      setScheduleStatusUpdating((prev) => ({ ...prev, [scheduleId]: false }));
    }
  };

  const handleSort = (field) => { if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSortField(field); setSortDir('asc'); } };

  const aiRecommendations = useMemo(() => {
    const recs = [];
    const low = equipment.filter(e => (e.condition_score || 100) < 60);
    if (low.length) recs.push({ id: 1, type: 'warning', title: 'Trang bị cần chú ý', message: `${low.length} trang bị có điểm sức khỏe dưới 60%.`, action: 'Xem' });
    if (stats.needsMaintenance > 0) recs.push({ id: 2, type: 'priority', title: 'Lịch bảo dưỡng', message: `${stats.needsMaintenance} trang bị cần bảo dưỡng trong 7 ngày tới.`, action: 'Lên lịch' });
    const rr = stats.total > 0 ? Math.round((stats.ready / stats.total) * 100) : 0;
    recs.push({ id: 3, type: rr >= 80 ? 'success' : 'info', title: 'Độ sẵn sàng', message: `Tỷ lệ sẵn sàng chiến đấu: ${rr}%`, action: 'Chi tiết' });
    recs.push({ id: 4, type: 'suggestion', title: 'Đề xuất tối ưu', message: 'Nên kiểm tra định kỳ phương tiện thông tin mỗi 30 ngày.', action: 'Áp dụng' });
    return recs;
  }, [equipment, stats]);

  // ==========================================
  // RENDER HELPERS
  // ==========================================
  const renderSortableHeader = (col) => {
    if (!col.sortable) return <th key={col.key} style={col.width ? { width: col.width } : {}}>{col.label}</th>;
    return (
      <th key={col.key} className="eqm-sortable-th" onClick={() => handleSort(col.key)} style={col.width ? { width: col.width } : {}}>
        <span>{col.label}</span>
        {sortField === col.key && <span className="eqm-sort-icon">{sortDir === 'asc' ? Icons.sortAsc : Icons.sortDesc}</span>}
      </th>
    );
  };

  const renderInventoryCell = (item, col) => {
    if (col === 'image') {
      return (
        <div className="eqm-table__thumb">
          {hasEquipmentImage(item.image) ? <img src={normalizeEquipmentImage(item.image)} alt="" /> : <div className="eqm-table__thumb-placeholder">{Icons.box}</div>}
        </div>
      );
    }
    if (col === 'name') return <strong>{item.name || '--'}</strong>;
    if (col === 'serial_number') {
      return <div className="eqm-serial-cell"><span className="eqm-serial-text">{item.serial_number || '--'}</span>{item.serial_number && <button className="eqm-btn-icon eqm-btn-icon--xs" title="QR" onClick={e => { e.stopPropagation(); openQR(item); }}>{Icons.qrCode}</button>}</div>;
    }
    if (col === 'category') {
      const color = CATEGORIES.find(c => c.value === item.category)?.color || '#6b7280';
      return <span className="eqm-category-badge" style={{ backgroundColor: color + '20', color }}>{item.category || '--'}</span>;
    }
    if (col === 'status') return <span className="eqm-status-badge" style={{ backgroundColor: STATUS_MAP[item.status]?.bg, color: STATUS_MAP[item.status]?.color }}>{item.status || '--'}</span>;
    if (col === 'condition_score') return <span className="eqm-health-badge" style={{ backgroundColor: getHealthColor(item.condition_score || 0) + '20', color: getHealthColor(item.condition_score || 0) }}>{item.condition_score || 0}%</span>;
    if (col === 'notes') return <span className="eqm-table__notes">{item.notes ? (item.notes.length > 30 ? item.notes.slice(0, 30) + '...' : item.notes) : '--'}</span>;
    return formatCellValue(item, col);
  };

  const renderFieldInput = (field, form, setForm, readOnly = false) => {
    const label = FIELD_LABELS[field] || field;
    const value = form[field] ?? '';
    const isFullWidth = FULL_WIDTH_FIELDS.includes(field);

    if (field === 'image') {
      const isAdd = form === addForm;
      const normalizedImage = normalizeEquipmentImage(value);
      return (
        <div key={field} className="eqm-form-group eqm-form-group--full">
          <label>{label}</label>
          {readOnly ? (
            hasEquipmentImage(value) ? <img src={normalizedImage} alt="Equipment" className="eqm-detail-image" /> : <div className="eqm-no-image">{Icons.image} Chưa có ảnh</div>
          ) : (
            <div className="eqm-image-upload" onClick={() => isAdd ? addFileInputRef.current?.click() : fileInputRef.current?.click()}>
              {hasEquipmentImage(value) && (
                <button
                  type="button"
                  className="eqm-image-clear-btn"
                  title="Bỏ ảnh"
                  aria-label="Bỏ ảnh"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setForm(prev => ({ ...prev, image: null }));
                    const inputRef = isAdd ? addFileInputRef : fileInputRef;
                    if (inputRef.current) inputRef.current.value = '';
                  }}
                >
                  X
                </button>
              )}
              {hasEquipmentImage(value) ? <img src={normalizedImage} alt="Preview" className="eqm-image-preview" /> : <div className="eqm-image-placeholder">{Icons.image}<span>Nhấn để tải ảnh lên</span></div>}
              <input ref={isAdd ? addFileInputRef : fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageUpload(e, isAdd)} />
            </div>
          )}
        </div>
      );
    }

    if (field === 'serial_number') {
      return (
        <div key={field} className="eqm-form-group">
          <label>{label}</label>
          <div className="eqm-serial-field">
            <input type="text" className="eqm-input" value={value} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))} readOnly={readOnly} placeholder="Tự động hoặc nhập thủ công" />
            {!readOnly && value && <button type="button" className="eqm-btn-icon eqm-btn-icon--qr" title="Xem QR" onClick={(e) => { e.stopPropagation(); openQR({ serial_number: value, name: form.name || 'Trang bị' }); }}>{Icons.qrCode}</button>}
          </div>
        </div>
      );
    }

    if (field === 'notes') {
      return (
        <div key={field} className="eqm-form-group eqm-form-group--full">
          <label>{label}</label>
          {readOnly ? <div className="eqm-readonly-value">{value || '--'}</div> : <textarea className="eqm-textarea" rows={3} value={value} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))} readOnly={readOnly} placeholder="Ghi chú..." />}
        </div>
      );
    }

    if (field === 'manager_id') {
      const isAddForm = form === addForm;
      const candidates = isAddForm ? addManagerCandidates : detailManagerCandidates;
      const candidateMap = isAddForm ? addManagerCandidateMap : detailManagerCandidateMap;
      const selectedId = String(value || '').trim();
      const selectedStillEligible = !selectedId || candidateMap.has(selectedId);
      const filteredManagers = candidates;
      const selectedManager = candidateMap.get(selectedId) || null;
      const readValue = selectedManager
        ? resolveManagerOptionLabel(selectedManager)
        : form?.manager_name || form?.manager || '--';

      return (
        <div key={field} className={`eqm-form-group${isFullWidth ? ' eqm-form-group--full' : ''}`}>
          <label>{label}</label>
          {readOnly ? (
            <div className="eqm-readonly-value">{readValue || '--'}</div>
          ) : (
            <div className="eqm-select-lookup">
              <select
                className="eqm-select"
                value={value || ''}
                title={selectedManager ? resolveManagerOptionLabel(selectedManager) : '--Chọn người quản lý--'}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const picked = candidateMap.get(String(nextId || '').trim()) || null;
                  setForm((prev) => ({
                    ...prev,
                    manager_id: nextId,
                    manager_name: picked?.full_name || ''
                  }));
                }}
                disabled={filteredManagers.length === 0}
              >
                <option value="">-- Chọn người quản lý --</option>
                {filteredManagers.map((opt) => {
                  const optId = String(opt?.manager_id || opt?.soldier_id || '').trim();
                  if (!optId) return null;
                  return <option key={optId} value={optId} title={resolveManagerOptionLabel(opt)}>{resolveManagerOptionLabel(opt)}</option>;
                })}
              </select>
              <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
              {filteredManagers.length === 0 && <small className="eqm-form-helper">Không có quân nhân quản lý kho đã xác nhận phù hợp với bộ lọc hiện tại. Vui lòng kiểm tra hồ sơ quân nhân hoặc xóa từ khóa tìm kiếm.</small>}
              {!selectedStillEligible && <small className="eqm-form-helper">Người quản lý đang gán không còn hợp lệ theo phạm vi nhiệm vụ. Vui lòng chọn lại hoặc sang Trung tâm quân nhân để gán/duyệt nhiệm vụ.</small>}
            </div>
          )}
        </div>
      );
    }

    if (SELECT_OPTIONS[field]) {
      return (
        <div key={field} className={`eqm-form-group${isFullWidth ? ' eqm-form-group--full' : ''}`}>
          <label>{label}</label>
          {readOnly ? (
            <div className="eqm-readonly-value">
              {field === 'status' && STATUS_MAP[value] ? <span className="eqm-status-badge" style={{ backgroundColor: STATUS_MAP[value].bg, color: STATUS_MAP[value].color }}>{value}</span> : value || '--'}
            </div>
          ) : (
            <div className="eqm-select-lookup">
              <select className="eqm-select eqm-select--lookup" value={value} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))}>
                <option value="">-- Chọn --</option>
                {field === 'category' ? renderCategoryOptions() : SELECT_OPTIONS[field].map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
              <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
            </div>
          )}
        </div>
      );
    }

    if (['condition_score', 'usage_hours', 'usage_per_week', 'allocation_year', 'expected_lifespan_years', 'lifespan', 'usage_count', 'total_run_km', 'current_quantity', 'minimum_quantity', 'monthly_consumption_rate', 'lead_time_days', 'wear_level', 'repair_cost', 'replacement_cost', 'purchase_cost', 'maintenance_interval_days', 'maintenance_interval_hours', 'maintenance_interval_usage_count'].includes(field)) {
      return (
        <div key={field} className="eqm-form-group">
          <label>{label}</label>
          {readOnly ? (
            <div className="eqm-readonly-value">
              {field === 'condition_score' ? <span className="eqm-health-badge" style={{ backgroundColor: getHealthColor(Number(value)) + '20', color: getHealthColor(Number(value)) }}>{value}% - {getHealthLabel(Number(value))}</span> : (value || '--')}
            </div>
          ) : <input type="number" className="eqm-input" min={field === 'condition_score' ? 0 : undefined} max={field === 'condition_score' ? 100 : undefined} value={value} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))} />}
        </div>
      );
    }

    if (['last_maintenance', 'next_maintenance_due', 'import_date', 'purchase_date', 'warranty_until', 'commissioning_date'].includes(field)) {
      return (
        <div key={field} className="eqm-form-group">
          <label>{label}</label>
          {readOnly ? <div className="eqm-readonly-value">{formatDate(value)}</div> : <ViDatePicker value={value} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))} />}
        </div>
      );
    }

    return (
      <div key={field} className={`eqm-form-group${isFullWidth ? ' eqm-form-group--full' : ''}`}>
        <label>{label}</label>
        {readOnly ? <div className="eqm-readonly-value">{value || '--'}</div> : <input type="text" className="eqm-input" value={value} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))} placeholder={`Nhập ${label.toLowerCase()}...`} />}
      </div>
    );
  };

  // ==========================================
  // RENDER DASHBOARD
  // ==========================================
  const renderDashboard = () => (
    <div className="eqm-dashboard">
      <div className="eqm-dashboard__stats">
        {[
          { key: 'primary', icon: Icons.box, val: stats.total, label: 'Tổng trang bị' },
          { key: 'success', icon: Icons.checkCircle, val: stats.ready, label: 'Sẵn sàng' },
          { key: 'info', icon: Icons.activity, val: stats.inUse, label: 'Đang sử dụng' },
          { key: 'warning', icon: Icons.maintenance, val: stats.maintenance, label: 'Bảo dưỡng' }
        ].map(s => (
          <div key={s.key} className={`eqm-stat-card eqm-stat-card--${s.key}`}>
            <div className="eqm-stat-card__icon">{s.icon}</div>
            <div className="eqm-stat-card__content"><span className="eqm-stat-card__value">{s.val}</span><span className="eqm-stat-card__label">{s.label}</span></div>
          </div>
        ))}
      </div>
      <div className="eqm-dashboard__grid">
        <div className="eqm-panel eqm-panel--health">
          <div className="eqm-panel__header"><h3>{Icons.activity} Sức khỏe trang bị</h3></div>
          <div className="eqm-panel__body">
            <div className="eqm-health-overview">
              <div className="eqm-health-circle" style={{ '--health-color': getHealthColor(stats.avgHealth) }}>
                <span className="eqm-health-circle__value">{stats.avgHealth}</span>
                <span className="eqm-health-circle__label">Điểm TB</span>
              </div>
              <div className="eqm-health-breakdown">
                <div className="eqm-health-item"><span className="eqm-health-item__label">Tốt (≥80)</span><span className="eqm-health-item__value eqm-health-item__value--good">{equipment.filter(e => (e.condition_score || 0) >= 80).length}</span></div>
                <div className="eqm-health-item"><span className="eqm-health-item__label">Khá (60-79)</span><span className="eqm-health-item__value eqm-health-item__value--medium">{equipment.filter(e => { const s = e.condition_score || 0; return s >= 60 && s < 80; }).length}</span></div>
                <div className="eqm-health-item"><span className="eqm-health-item__label">Cần chú ý (&lt;60)</span><span className="eqm-health-item__value eqm-health-item__value--low">{equipment.filter(e => (e.condition_score || 0) < 60).length}</span></div>
              </div>
            </div>
          </div>
        </div>
        <div className="eqm-panel eqm-panel--categories">
          <div className="eqm-panel__header"><h3>{Icons.filter} Phân loại trang bị</h3></div>
          <div className="eqm-panel__body eqm-category-list">
            {CATEGORY_GROUPS.map(group => {
              const count = equipment.filter(e => group.subcategories.some(sub => sub.value === e.category)).length;
              return (
                <div key={group.id} className="eqm-category-item" onClick={() => { setActiveSection('inventory'); }}>
                  <div className="eqm-category-item__icon" style={{ backgroundColor: `${group.color}15`, color: group.color }}>{group.icon}</div>
                  <div className="eqm-category-item__info">
                    <span className="eqm-category-item__label">{group.label}</span>
                    <span className="eqm-category-item__sub">{group.subcategories.length} phân loại</span>
                  </div>
                  <span className="eqm-category-item__count" style={{ backgroundColor: `${group.color}15`, color: group.color }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="eqm-panel eqm-panel--recent">
          <div className="eqm-panel__header"><h3>{Icons.clock} Bảo dưỡng gần đây</h3><button className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={() => setActiveSection('history')}>Xem tất cả {Icons.chevronRight}</button></div>
          <div className="eqm-panel__body">
            {summary.slice(0, 5).map((item, idx) => (
              <div key={item.equipment_id || idx} className="eqm-recent-item" onClick={() => { setActiveSection('inventory'); selectEquipment(item); }}>
                <div className="eqm-recent-item__icon" style={{ backgroundColor: getHealthColor(item.health_score || item.condition_score || 0) + '20', color: getHealthColor(item.health_score || item.condition_score || 0) }}>{hasEquipmentImage(item.image) ? <img src={normalizeEquipmentImage(item.image)} alt="" className="eqm-recent-item__img" /> : Icons.equipment}</div>
                <div className="eqm-recent-item__info"><h4>{item.name}</h4><p>{Icons.calendar} {formatDate(item.last_maintenance)}</p></div>
                <span className="eqm-health-badge" style={{ backgroundColor: getHealthColor(item.health_score || item.condition_score || 0) + '20', color: getHealthColor(item.health_score || item.condition_score || 0) }}>{item.health_score || item.condition_score || '--'}</span>
              </div>
            ))}
            {summary.length === 0 && <div className="eqm-empty-state eqm-empty-state--small"><p>Chưa có dữ liệu bảo dưỡng</p></div>}
          </div>
        </div>
      </div>
      <div className="eqm-panel eqm-panel--ai">
        <div className="eqm-panel__header"><h3>{Icons.ai} AI Phân tích & Đề xuất</h3></div>
        <div className="eqm-panel__body eqm-ai-grid">
          {aiRecommendations.map(rec => (
            <div key={rec.id} className={`eqm-ai-card eqm-ai-card--${rec.type}`}>
              <div className="eqm-ai-card__icon">{rec.type === 'warning' ? Icons.alertTriangle : rec.type === 'priority' ? Icons.zap : rec.type === 'success' ? Icons.checkCircle : Icons.ai}</div>
              <div className="eqm-ai-card__content"><h4>{rec.title}</h4><p>{rec.message}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ==========================================
  // RENDER INVENTORY (Redesigned like Soldier Center)
  // ==========================================
  const renderInventory = () => (
    <div className="sm-dashboard eqm-sm-dashboard">
      <div className="sm-tabs-wrapper">
      <div className="sm-tabs">
        <button className={`sm-tab ${inventoryTab === 'all' ? 'active' : ''}`} onClick={() => { setInventoryTab('all'); setSelectedEquipment(null); setCurrentPage(1); }}>
          {Icons.list}
          Tất cả trang bị
          <span className="sm-tab__badge">{filteredEquipment.length}</span>
        </button>
        <button className={`sm-tab ${inventoryTab === 'add' ? 'active' : ''}`} onClick={() => { setInventoryTab('add'); setSelectedEquipment(null); }}>
          {Icons.plus}
          Thêm trang bị
        </button>
        <button className={`sm-tab ${inventoryTab === 'transfer' ? 'active' : ''}`} onClick={() => { setInventoryTab('transfer'); setSelectedEquipment(null); }}>
          {Icons.truck}
          Điều chuyển
          <span className="sm-tab__badge">{movementWorkflowRows.length}</span>
        </button>
        <button className={`sm-tab ${inventoryTab === 'search' ? 'active' : ''}`} onClick={() => { setInventoryTab('search'); setSelectedEquipment(null); }}>
          {Icons.search}
          Tìm nhanh
        </button>
      </div>
      </div>

      {loading && <div className="sm-loading"><div className="sm-loading__spinner" /></div>}

      {inventoryTab === 'all' && renderInventoryAll()}
      {inventoryTab === 'add' && renderInventoryAdd()}
      {inventoryTab === 'transfer' && renderInventoryTransfer()}
      {inventoryTab === 'search' && renderInventorySearch()}
    </div>
  );

  const renderInventoryAll = () => (
    <div className={`sm-content sm-content--records eqm-split-view ${selectedEquipment ? 'eqm-split-view--with-detail' : ''}`}>
      <div className="sm-overview-grid eqm-overview-grid--sm">
        <div className="sm-readiness-panel">
          <div className="sm-panel__header">
            <div className="sm-panel__title">
              <span className="sm-panel__icon">{Icons.activity}</span>
              <h3>Mức sẵn sàng kỹ thuật</h3>
            </div>
          </div>
          <div className="sm-readiness-bars">
            {statusOverview.length > 0 ? statusOverview.map((item) => {
              const tone = item.status === 'Sẵn sàng' ? 'success' : ['Bảo dưỡng', 'Đang bảo dưỡng'].includes(item.status) ? 'warning' : item.status === 'Không hoạt động' ? 'danger' : 'info';
              return (
                <div key={item.status} className="sm-readiness-item">
                  <div className="sm-readiness-item__header">
                    <span className={`sm-badge sm-badge--${tone}`}>{item.status}</span>
                    <span className="sm-readiness-item__count">{item.count} trang bị</span>
                  </div>
                  <div className="sm-progress"><div className={`sm-progress__bar sm-progress__bar--${tone}`} style={{ width: `${item.percent}%` }} /></div>
                  <span className="sm-readiness-item__percent">{item.percent}%</span>
                </div>
              );
            }) : <div className="sm-empty sm-empty--compact"><p>Chưa có dữ liệu</p></div>}
          </div>
        </div>

        <div className="sm-breakdown-panel">
          <div className="sm-panel__header">
            <div className="sm-panel__title">
              <span className="sm-panel__icon">{Icons.tag}</span>
              <h3>Phân bố theo nhóm trang bị</h3>
            </div>
          </div>
          <div className="sm-breakdown-list">
            {categoryBreakdown.length > 0 ? categoryBreakdown.map((item) => (
              <div key={item.label} className="sm-breakdown-item">
                <span className="sm-breakdown-item__label">{item.label}</span>
                <span className="sm-breakdown-item__value">{item.count}</span>
              </div>
            )) : <div className="sm-empty sm-empty--compact"><p>Chưa có dữ liệu</p></div>}
          </div>
        </div>

        <div className="sm-breakdown-panel">
          <div className="sm-panel__header">
            <div className="sm-panel__title">
              <span className="sm-panel__icon">{Icons.mapPin}</span>
              <h3>Top đơn vị quản lý</h3>
            </div>
          </div>
          <div className="sm-breakdown-list">
            {topUnitBreakdown.length > 0 ? topUnitBreakdown.map((item) => (
              <div key={item.label} className="sm-breakdown-item">
                <span className="sm-breakdown-item__label">{item.label}</span>
                <span className="sm-breakdown-item__value">{item.count}</span>
              </div>
            )) : <div className="sm-empty sm-empty--compact"><p>Chưa có dữ liệu</p></div>}
          </div>
        </div>
      </div>

      <div className="sm-grid">
      <div className="sm-panel sm-panel--table eqm-split-view__table">
        <div className="admin-card">
          <div className="sm-panel__header">
            <div className="sm-panel__title">
              <span className="sm-panel__icon">{Icons.equipment}</span>
              <h3>Danh sách trang bị ({filteredEquipment.length})</h3>
            </div>
            <div className="sm-panel__actions">
              <button
                type="button"
                className={`sm-btn sm-btn--ghost sm-btn--sm ${showInventoryFilters ? 'active' : ''}`}
                onClick={() => setShowInventoryFilters((prev) => !prev)}
              >
                <span className="sm-btn__icon">{Icons.filter}</span>
                Bộ lọc
              </button>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleExportInventoryExcel}>
                <span className="sm-btn__icon">{Icons.download}</span>
                Xuất Excel
              </button>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleExportInventoryCsv}>
                <span className="sm-btn__icon">{Icons.fileText}</span>
                Xuất CSV cho AI
              </button>
              <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => importJsonInputRef.current?.click()}>
                <span className="sm-btn__icon">{Icons.fileText}</span>
                Nhập JSON
              </button>
              <input ref={importJsonInputRef} type="file" accept="application/json" hidden onChange={handleImportInventoryJSON} />
            </div>
          </div>

          {showInventoryFilters && (
            <div className="sm-filters">
              <div className="sm-filters__row">
                <div className="sm-filter-group">
                  <label>Danh mục</label>
                  <select value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setCurrentPage(1); }}>
                    <option value="">Tất cả loại</option>
                    {renderCategoryOptions()}
                  </select>
                </div>
                <div className="sm-filter-group">
                  <label>Nhóm</label>
                  <select value={filterGroup} onChange={e => { setFilterGroup(e.target.value); setCurrentPage(1); }}>
                    <option value="">Tất cả nhóm</option>
                    {GROUPS.map(g => <option key={g.value} value={g.value}>{g.value}</option>)}
                  </select>
                </div>
                <div className="sm-filter-group">
                  <label>Trạng thái</label>
                  <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
                    <option value="">Tất cả trạng thái</option>
                    {Object.keys(STATUS_MAP).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="sm-filter-group">
                  <label>Đơn vị quản lý</label>
                  <select value={filterUnit} onChange={e => { setFilterUnit(e.target.value); setCurrentPage(1); }}>
                    <option value="">Tất cả đơn vị</option>
                    {MANAGING_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => { setFilterCategory(''); setFilterGroup(''); setFilterStatus(''); setFilterUnit(''); setCurrentPage(1); }}>
                  Đặt lại
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="sm-search-bar">
          <span className="sm-search-bar__icon">{Icons.search}</span>
          <input
            type="text"
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            placeholder="Tìm kiếm theo tên, serial, loại trang bị..."
            className="sm-search-bar__input"
          />
          {searchQuery && (
            <button type="button" className="sm-search-bar__clear" onClick={() => { setSearchQuery(''); setCurrentPage(1); }}>
              {Icons.x}
            </button>
          )}
        </div>

        <div className="sm-table-wrapper eqm-table-container eqm-fm-table-wrap">
          <table className="sm-table sm-table--profile eqm-table eqm-table--profile">
            <thead><tr><th style={{ width: '36px' }}>#</th>{TABLE_COLUMNS.map(col => renderSortableHeader(col))}</tr></thead>
            <tbody>
              {paginatedEquipment.map((item, idx) => (
                <tr key={item.equipment_id} className={`eqm-table-row ${selectedEquipment?.equipment_id === item.equipment_id ? 'eqm-table-row--selected' : ''}`} onClick={() => selectEquipment(item)}>
                  <td className="eqm-table__index">{(currentPage - 1) * pageSize + idx + 1}</td>
                  {TABLE_COLUMNS.map(col => <td key={col.key}>{renderInventoryCell(item, col.key)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {filteredEquipment.length === 0 && <div className="eqm-empty-state"><div className="eqm-empty-state__icon">{Icons.box}</div><p>Không tìm thấy trang bị nào</p><button className="eqm-btn eqm-btn--primary" onClick={() => setInventoryTab('add')}>Thêm trang bị mới</button></div>}
        </div>
        {totalPages > 1 && (
          <div className="sm-pagination eqm-pagination eqm-fm-pagination">
            <div className="eqm-fm-pagination__info">
              Hiển thị {filteredEquipment.length ? ((currentPage - 1) * pageSize + 1) : 0}-{Math.min(currentPage * pageSize, filteredEquipment.length)} / {filteredEquipment.length} trang bị
            </div>
            <button className="eqm-btn eqm-btn--sm eqm-btn--ghost" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>{Icons.chevronLeft} Trước</button>
            <div className="eqm-pagination__pages eqm-fm-pagination__pages">{Array.from({ length: Math.min(totalPages, 10) }, (_, i) => { const p = i + 1; return <button key={p} className={`eqm-pagination__page ${p === currentPage ? 'active' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>; })}</div>
            <button className="eqm-btn eqm-btn--sm eqm-btn--ghost" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Sau {Icons.chevronRight}</button>
          </div>
        )}
      </div>
      

      {/* Detail Panel — Full-width below table (like SoldierModule) */}
      {selectedEquipment && (
        <div className="sm-panel sm-panel--detail eqm-panel eqm-panel--detail">
          <div className="eqm-panel__header">
            <div className="eqm-panel__title">
              <span className="eqm-panel__icon">{Icons.box}</span>
              <h3>Chi tiết trang bị</h3>
            </div>
            <div className="eqm-panel__actions">
              <button type="button" className={`eqm-btn eqm-btn--ghost eqm-btn--sm ${editMode ? 'active' : ''}`} onClick={() => setEditMode(!editMode)}>
                <span className="eqm-btn__icon">{Icons.edit}</span>
                {editMode ? 'Huỷ sửa' : 'Chỉnh sửa'}
              </button>
              <button type="button" className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => { setSelectedEquipment(null); setEditMode(false); }}>Đóng</button>
            </div>
          </div>

          <div className="eqm-detail">
            {/* Header: avatar + info + quick stats */}
            <div className="eqm-detail__header" style={{ '--cat-color': CATEGORIES.find(c => c.value === selectedEquipment.category)?.color || '#6b7280' }}>
              <div className="eqm-detail__avatar">
                {hasEquipmentImage(editMode ? detailForm.image : selectedEquipment.image)
                  ? <img src={normalizeEquipmentImage(editMode ? detailForm.image : selectedEquipment.image)} alt={selectedEquipment.name} />
                  : <div className="eqm-detail__avatar-fallback">{CATEGORIES.find(c => c.value === selectedEquipment.category)?.icon || Icons.box}</div>}
              </div>
              <div className="eqm-detail__info">
                <h2>{selectedEquipment.name}</h2>
                <p>{selectedEquipment.category} • {selectedEquipment.managing_unit || 'Chưa phân đơn vị'}</p>
                <p className="eqm-detail__serial" onClick={() => openQR(selectedEquipment)} title="Nhấn để xem QR">{Icons.qrCode} {selectedEquipment.serial_number}</p>
                <div className="eqm-detail__badges">
                  <span className="eqm-badge eqm-badge--status" style={{ backgroundColor: STATUS_MAP[selectedEquipment.status]?.bg, color: STATUS_MAP[selectedEquipment.status]?.color }}>{selectedEquipment.status}</span>
                  <span className="eqm-badge eqm-badge--category" style={{ backgroundColor: (CATEGORIES.find(c => c.value === selectedEquipment.category)?.color || '#6b7280') + '20', color: CATEGORIES.find(c => c.value === selectedEquipment.category)?.color || '#6b7280' }}>{selectedEquipment.category}</span>
                  <span className="eqm-badge eqm-badge--health" style={{ backgroundColor: getHealthColor(selectedEquipment.condition_score || 0) + '20', color: getHealthColor(selectedEquipment.condition_score || 0) }}>{selectedEquipment.condition_score || 0}% sức khỏe</span>
                </div>
              </div>
              <div className="eqm-detail__quick-stats">
                <div className="eqm-detail__quick-stat">
                  <svg className="eqm-detail__ring" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--eqm-border)" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke={getHealthColor(selectedEquipment.condition_score || 0)} strokeWidth="3" strokeDasharray={`${selectedEquipment.condition_score || 0} ${100 - (selectedEquipment.condition_score || 0)}`} strokeDashoffset="25" strokeLinecap="round" />
                  </svg>
                  <span className="eqm-detail__quick-stat-value" style={{ color: getHealthColor(selectedEquipment.condition_score || 0) }}>{selectedEquipment.condition_score || 0}%</span>
                  <span className="eqm-detail__quick-stat-label">Tình trạng</span>
                </div>
                <div className="eqm-detail__quick-stat">
                  <span className="eqm-detail__quick-stat-value">{selectedEquipment.usage_hours || 0}h</span>
                  <span className="eqm-detail__quick-stat-label">Giờ sử dụng</span>
                </div>
                <div className="eqm-detail__quick-stat">
                  <span className="eqm-detail__quick-stat-value">{selectedEquipment.allocation_year || '--'}</span>
                  <span className="eqm-detail__quick-stat-label">Năm cấp phát</span>
                </div>
              </div>
            </div>

            {/* Actions bar */}
            <div className="eqm-detail__actions">
              <button type="button" className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => openQR(selectedEquipment)}>
                <span className="eqm-btn__icon">{Icons.qrCode}</span>Mã QR
              </button>
              <button type="button" className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => openAddMaintenance(selectedEquipment)}>
                <span className="eqm-btn__icon">{Icons.maintenance}</span>Tạo lịch
              </button>
              <button type="button" className="eqm-btn eqm-btn--primary eqm-btn--sm" onClick={() => openMovementModal(selectedEquipment)}>
                <span className="eqm-btn__icon">{Icons.truck}</span>Điều chuyển
              </button>
              <button type="button" className="eqm-btn eqm-btn--danger eqm-btn--sm" onClick={() => handleDeleteEquipment(selectedEquipment)}>
                <span className="eqm-btn__icon">{Icons.trash}</span>Xoá
              </button>
            </div>

            {/* Field Groups — form like SoldierModule */}
            <form onSubmit={e => { e.preventDefault(); handleSaveDetail(); }} className="eqm-form">
              {EQUIPMENT_FIELD_GROUPS.map(group => (
                <div key={group.title} className="eqm-form__group">
                  <div className="eqm-form__group-header">
                    <span className="eqm-form__group-icon">{Icons[group.icon] || Icons.box}</span>
                    <h4>{group.title}</h4>
                  </div>
                  <div className="eqm-form__fields">
                    {group.fields.map(field => renderFieldInput(field, editMode ? detailForm : selectedEquipment, setDetailForm, !editMode))}
                  </div>
                </div>
              ))}

              {editMode && (
                <div className="eqm-form__actions">
                  <button type="submit" className="eqm-btn eqm-btn--primary">
                    <span className="eqm-btn__icon">{Icons.check}</span>Lưu thay đổi
                  </button>
                  <button type="button" className="eqm-btn eqm-btn--secondary" onClick={() => { setDetailForm({ ...selectedEquipment }); setEditMode(false); }}>Huỷ bỏ</button>
                </div>
              )}
            </form>

            {/* Maintenance History */}
            {maintenanceHistory.length > 0 && (
              <div className="eqm-section">
                <div className="eqm-section__header">
                  <span className="eqm-section__icon">{Icons.history}</span>
                  <h4>Lịch sử bảo dưỡng ({maintenanceHistory.length})</h4>
                </div>
                <div className="eqm-detail-history__list">
                  {maintenanceHistory.slice(0, 5).map((rec, idx) => (
                    <div key={rec.record_id || idx} className="eqm-history-item">
                      <div className="eqm-history-item__date">{formatDate(rec.maintenance_date)}</div>
                      <div className="eqm-history-item__content"><strong>{rec.technician || 'Không rõ'}</strong><p>{rec.note || 'Không có ghi chú'}</p></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );

  const renderInventoryAdd = () => {
    const previewCategory = CATEGORIES.find(c => c.value === addForm.category);
    const previewManager = addManagerCandidateMap.get(String(addForm.manager_id || '').trim());
    const previewSerial = addForm.serial_number || (autoSerial ? 'Tự động tạo' : '--');
    const previewRows = [
      { label: 'Số serial', value: previewSerial },
      { label: 'Loại trang bị', value: addForm.category || '--' },
      { label: 'Nhóm', value: addForm.group || '--' },
      { label: 'Trạng thái', value: addForm.status || '--' },
      { label: 'Điểm sức khỏe', value: addForm.condition_score ? `${addForm.condition_score}%` : '--' },
      { label: 'Đơn vị quản lý', value: addForm.managing_unit || '--' },
      { label: 'Người quản lý', value: previewManager ? resolveManagerOptionLabel(previewManager) : (addForm.manager_name || '--') },
      { label: 'Vị trí', value: addForm.location || '--' },
      { label: 'Năm cấp phát', value: addForm.allocation_year || '--' },
      { label: 'Ngày nhập', value: formatDate(addForm.import_date) || '--' },
      { label: 'Hãng sản xuất', value: addForm.manufacturer || '--' },
      { label: 'Giờ sử dụng', value: addForm.usage_hours || '--' },
      { label: 'Sử dụng/tuần', value: addForm.usage_per_week ? `${addForm.usage_per_week} giờ` : '--' },
      { label: 'Bảo dưỡng gần nhất', value: formatDate(addForm.last_maintenance) || '--' },
      { label: 'Hạn bảo dưỡng', value: formatDate(addForm.next_maintenance_due) || '--' },
      { label: 'Mức cảnh báo AI', value: addForm.ai_alert_level || '--' }
    ];

    return (
      <div className="eqm-add-view">
        <div className="eqm-add-view__form-container">
          <form className="eqm-add-form" onSubmit={handleAddEquipment}>
            <div className="eqm-add-form__serial-controls">
              <label className="eqm-checkbox-label"><input type="checkbox" checked={autoSerial} onChange={e => setAutoSerial(e.target.checked)} /><span>Tự động tạo số serial</span></label>
              {autoSerial && <button type="button" className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={handleGenerateSerial}>{Icons.refresh} Xem trước serial</button>}
              <div className="eqm-add-form__quick-actions">
                <button type="button" className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={handleLoadSampleEquipment}>{Icons.fileText} Nạp mẫu</button>
                <button type="button" className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={handleSeedBulkSampleEquipment}>{Icons.fileText} Nạp mẫu 15 trang bị</button>
                <button type="button" className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={handleResetAddForm}>{Icons.refresh} Làm mới</button>
                <button type="button" className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={handleGenerateSerial}>{Icons.qrCode} Đổi số</button>
                <button type="button" className="eqm-btn eqm-btn--sm eqm-btn--danger" onClick={handleDeleteAllEquipment}>{Icons.trash} Xóa toàn bộ</button>
              </div>
              {addForm.serial_number && (
                <div className="eqm-serial-preview">
                  <span className="eqm-serial-preview__label">Serial:</span>
                  <code className="eqm-serial-preview__value">{addForm.serial_number}</code>
                  <button type="button" className="eqm-btn-icon eqm-btn-icon--xs" onClick={() => openQR({ serial_number: addForm.serial_number, name: addForm.name || 'Trang bị' })}>{Icons.qrCode}</button>
                </div>
              )}
            </div>
            <div className="eqm-serial-format-info">
              <div className="eqm-serial-format-info__title">{Icons.qrCode} Quy tắc số Serial</div>
              <div className="eqm-serial-format-info__table">
                <div className="eqm-serial-part"><code>VKCN</code><span>Loại trang bị</span></div>
                <div className="eqm-serial-sep">-</div>
                <div className="eqm-serial-part"><code>BTL01</code><span>Đơn vị quản lý</span></div>
                <div className="eqm-serial-sep">-</div>
                <div className="eqm-serial-part"><code>2026</code><span>Năm cấp phát</span></div>
                <div className="eqm-serial-sep">-</div>
                <div className="eqm-serial-part"><code>000001</code><span>Số thứ tự</span></div>
              </div>
            </div>
            {EQUIPMENT_FIELD_GROUPS.map(group => (
              <div key={group.title} className="eqm-field-group">
                <div className="eqm-field-group__header"><span className="eqm-field-group__icon">{Icons[group.icon] || Icons.box}</span><h4>{group.title}</h4></div>
                <div className="eqm-field-group__fields">{group.fields.filter(f => !(autoSerial && f === 'serial_number')).map(field => renderFieldInput(field, addForm, setAddForm, false))}</div>
              </div>
            ))}
            <div className="eqm-add-form__actions">
              <button type="submit" className="eqm-btn eqm-btn--primary eqm-btn--lg">{Icons.plus} Thêm trang bị mới</button>
            </div>
          </form>
        </div>
        <div className="eqm-add-view__preview">
          <div className="eqm-preview-card">
            <div className="eqm-preview-card__header"><h3>Xem trước</h3></div>
            <div className="eqm-preview-card__body">
              <div className="eqm-preview-card__top">
                <div className="eqm-preview-card__avatar">{hasEquipmentImage(addForm.image) ? <img src={normalizeEquipmentImage(addForm.image)} alt="Preview" /> : <div className="eqm-preview-card__avatar-placeholder">{previewCategory?.icon || Icons.box}</div>}</div>
                <div className="eqm-preview-card__identity">
                  <h2>{addForm.name || 'Tên trang bị'}</h2>
                  <p className="eqm-preview-card__serial">{previewSerial}</p>
                  <div className="eqm-preview-card__badges">
                    <span className="eqm-status-badge" style={{ backgroundColor: STATUS_MAP[addForm.status]?.bg, color: STATUS_MAP[addForm.status]?.color }}>{addForm.status || '--'}</span>
                    <span className="eqm-category-badge" style={{ backgroundColor: (previewCategory?.color || '#6b7280') + '20', color: previewCategory?.color || '#6b7280' }}>{addForm.category || '--'}</span>
                  </div>
                </div>
              </div>
              <div className="eqm-preview-card__details">
                {previewRows.map(row => (
                  <div key={row.label} className="eqm-preview-card__row">
                    <span className="eqm-preview-card__label">{row.label}</span>
                    <span className="eqm-preview-card__value">{row.value || '--'}</span>
                  </div>
                ))}
              </div>
              {addForm.notes && (
                <div className="eqm-preview-card__note">
                  <strong>Ghi chú</strong>
                  <p>{addForm.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderInventoryTransfer = () => {
    const q = String(movementFlowSearch || '').trim().toLowerCase();
    const workflowRows = [...movementWorkflowRows]
      .filter((item) => {
        if (movementFlowStatusFilter !== 'all' && String(item.status || '') !== movementFlowStatusFilter) return false;
        if (!q) return true;
        const haystack = [
          item.movement_id,
          item.equipment_name,
          item.serial_number,
          item.from_unit,
          item.to_unit,
          item.requested_by,
          item.status_label,
          item.reason
        ].map((v) => String(v || '').toLowerCase()).join(' ');
        return haystack.includes(q);
      })
      .sort((a, b) => String(b.updated_at || b.requested_at || '').localeCompare(String(a.updated_at || a.requested_at || '')));

    return (
      <div className="sm-content sm-content--records eqm-transfer-flow">
        <div className="sm-panel sm-panel--table eqm-transfer-panel">
          <div className="sm-panel__header eqm-transfer-panel__header">
            <div className="sm-panel__title">
              <span className="sm-panel__icon">{Icons.truck}</span>
              <h3>Luồng điều chuyển trang bị</h3>
            </div>
            <div className="sm-panel__actions eqm-transfer-panel__actions">
              <button className="sm-btn sm-btn--primary sm-btn--sm" onClick={() => openMovementModal(selectedEquipment || movementEquipmentOptions[0] || null)}>
                <span className="sm-btn__icon">{Icons.plus}</span>
                Tạo phiếu điều chuyển
              </button>
              <button
                className="sm-btn sm-btn--ghost sm-btn--sm"
                onClick={() => {
                  setActiveSection('history');
                  setHistoryTab('movement');
                  setSelectedHistoryEntry(null);
                }}
              >
                <span className="sm-btn__icon">{Icons.history}</span>
                Xem lịch sử hoàn tất
              </button>
            </div>
          </div>

          <div className="eqm-transfer-filters">
            <div className="eqm-transfer-search">
              <span className="eqm-transfer-search__icon">{Icons.search}</span>
              <input
                type="text"
                value={movementFlowSearch}
                onChange={(e) => setMovementFlowSearch(e.target.value)}
                placeholder="Tìm mã phiếu, trang bị, đơn vị đi/đến, người yêu cầu..."
                className="eqm-transfer-search__input"
              />
            </div>
            <div className="eqm-transfer-status-filter">
              <label>Trạng thái</label>
              <div className="eqm-transfer-status-filter__control">
                <span className="eqm-transfer-status-filter__icon" aria-hidden="true">{Icons.chevronRight}</span>
                <select className="eqm-select eqm-transfer-status-filter__select" value={movementFlowStatusFilter} onChange={(e) => setMovementFlowStatusFilter(e.target.value)}>
                  <option value="all">Tất cả trạng thái</option>
                  {Object.entries(MOVEMENT_STATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="eqm-table-container eqm-table-container--scroll eqm-transfer-table">
            <table className="eqm-table eqm-table--nowrap">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Mã phiếu</th>
                  <th>Trang bị</th>
                  <th>Tuyến</th>
                  <th>Trạng thái</th>
                  <th>Cập nhật gần nhất</th>
                  <th>Xác nhận</th>
                </tr>
              </thead>
              <tbody>
                {workflowRows.map((item, index) => {
                  const nextActions = getMovementActionList(item.status);
                  const statusMeta = getMovementStatusMeta(item.status);
                  const updating = Boolean(movementStatusUpdating[item.movement_id]);
                  const displayMovementCode = formatMovementDisplayCode(item.movement_id, item.requested_at);
                  return (
                    <tr key={item.history_id || item.movement_id}>
                      <td className="eqm-transfer-table__stt">{index + 1}</td>
                      <td>
                        <strong className="eqm-transfer-table__code" title={item.movement_id || ''}>{displayMovementCode}</strong>
                        <small style={{ display: 'block', color: '#64748b' }}>{formatDateTime(item.requested_at)}</small>
                      </td>
                      <td>
                        <strong>{item.equipment_name || item.equipment?.name || '--'}</strong>
                        <small style={{ display: 'block', color: '#64748b' }}>{item.serial_number || item.equipment?.serial_number || '--'}</small>
                      </td>
                      <td>
                        <span>{item.from_display || '--'}</span>
                        <small style={{ display: 'block', color: '#64748b' }}>{item.to_display || '--'}</small>
                      </td>
                      <td>
                        <span className={`eqm-history-v2__result ${statusMeta.tone === 'fail' ? 'eqm-history-v2__result--fail' : statusMeta.tone === 'warn' ? 'eqm-history-v2__result--warn' : 'eqm-history-v2__result--ok'}`}>
                          {statusMeta.icon}
                          {item.status_label || statusMeta.label}
                        </span>
                      </td>
                      <td>{formatDateTime(item.updated_at || item.completed_at || item.received_at || item.shipped_at || item.approved_at || item.requested_at)}</td>
                      <td>
                        <div className="eqm-history-v2__row-actions">
                          {nextActions.length > 0 ? nextActions.map((action) => (
                            <button
                              key={`${item.movement_id}-${action.status}`}
                              className={`eqm-btn ${action.tone === 'danger' ? 'eqm-btn--danger' : 'eqm-btn--primary'} eqm-btn--sm`}
                              disabled={updating}
                              onClick={() => handleMovementLifecycleAction(item, action.status)}
                            >
                              {updating ? Icons.clock : action.tone === 'danger' ? Icons.xCircle : Icons.checkCircle}
                              {action.label}
                            </button>
                          )) : (
                            <>
                              <span style={{ color: '#64748b' }}>Không còn bước xác nhận</span>
                              <button
                                type="button"
                                className="eqm-btn eqm-btn--danger eqm-btn--sm"
                                disabled={updating}
                                onClick={() => handleDeleteMovementHistory(item)}
                              >
                                {Icons.trash}
                                Xóa
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {workflowRows.length === 0 && (
              <div className="eqm-empty-state">
                <div className="eqm-empty-state__icon">{Icons.truck}</div>
                <p>Chưa có phiếu điều chuyển trong luồng xử lý.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const highlightMatch = useCallback((text, query) => {
    if (!query || !text) return text || '';
    const idx = (text || '').toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return text;
    return <>{text.slice(0, idx)}<mark className="eqm-highlight">{text.slice(idx, idx + query.length)}</mark>{text.slice(idx + query.length)}</>;
  }, []);

  const quickSearchResults = useMemo(() => {
    let r = [...equipment];
    if (qsCat) r = r.filter(i => i.category === qsCat);
    if (qsStatus) r = r.filter(i => i.status === qsStatus);
    if (quickSearch) {
      const q = quickSearch.toLowerCase();
      r = r.filter(i => [i.serial_number, i.name, i.category, i.managing_unit, i.manufacturer, i.manager_name || i.manager, i.location, i.notes].some(v => (v || '').toLowerCase().includes(q)));
    }
    return r.slice(0, 30);
  }, [quickSearch, qsCat, qsStatus, equipment]);

  const renderInventorySearch = () => {
    const results = quickSearchResults;
    const hasFilters = quickSearch || qsCat || qsStatus;
    return (
      <div className="eqm-quick-search">
        <div className="eqm-quick-search__toolbar">
          <div className="eqm-search-box eqm-search-box--large">
            <span className="eqm-search-box__icon">{Icons.search}</span>
            <input type="text" placeholder="Tìm theo tên, serial, đơn vị, nhà SX, vị trí..." value={quickSearch} onChange={e => setQuickSearch(e.target.value)} autoFocus />
            {quickSearch && <button className="eqm-search-box__clear" onClick={() => setQuickSearch('')}>{Icons.x}</button>}
          </div>
          <select className="eqm-select eqm-select--filter" value={qsCat} onChange={e => setQsCat(e.target.value)}>
            <option value="">Tất cả danh mục</option>
            {renderCategoryOptions()}
          </select>
          <select className="eqm-select eqm-select--filter" value={qsStatus} onChange={e => setQsStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.keys(STATUS_MAP).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {hasFilters && <div className="eqm-quick-search__count">{Icons.activity} Tìm thấy <strong>{results.length}</strong> trang bị {results.length >= 30 && '(hiển thị 30 đầu tiên)'}</div>}
        <div className="eqm-quick-search__results">
          {results.map(item => {
            const catInfo = CATEGORIES.find(c => c.value === item.category);
            return (
              <div key={item.equipment_id} className="eqm-quick-search__item" onClick={() => { setInventoryTab('all'); selectEquipment(item); }}>
                <div className="eqm-quick-search__item-avatar" style={{ borderColor: catInfo?.color || '#6b7280' }}>{hasEquipmentImage(item.image) ? <img src={normalizeEquipmentImage(item.image)} alt="" /> : <span style={{ color: catInfo?.color }}>{catInfo?.icon || Icons.box}</span>}</div>
                <div className="eqm-quick-search__item-info">
                  <strong>{highlightMatch(item.name, quickSearch)}</strong>
                  <span className="eqm-quick-search__item-serial">{highlightMatch(item.serial_number, quickSearch)}</span>
                  <span className="eqm-quick-search__item-sub">{highlightMatch(item.managing_unit, quickSearch)} {item.location ? `• ${item.location}` : ''}</span>
                </div>
                <div className="eqm-quick-search__item-health">
                  <div className="eqm-quick-search__health-bar"><div className="eqm-quick-search__health-fill" style={{ width: `${item.condition_score || 0}%`, backgroundColor: getHealthColor(item.condition_score || 0) }} /></div>
                  <span style={{ color: getHealthColor(item.condition_score || 0) }}>{item.condition_score || 0}%</span>
                </div>
                <div className="eqm-quick-search__item-meta">
                  <span className="eqm-badge eqm-badge--status" style={{ backgroundColor: STATUS_MAP[item.status]?.bg, color: STATUS_MAP[item.status]?.color }}>{item.status}</span>
                </div>
                <button className="eqm-btn-icon" title="Xem QR" onClick={e => { e.stopPropagation(); openQR(item); }}>{Icons.qrCode}</button>
              </div>
            );
          })}
          {hasFilters && results.length === 0 && <div className="eqm-empty-state"><div className="eqm-empty-state__icon">{Icons.search}</div><p>Không tìm thấy trang bị phù hợp</p><span>Thử thay đổi từ khóa hoặc bộ lọc</span></div>}
          {!hasFilters && <div className="eqm-empty-state"><div className="eqm-empty-state__icon">{Icons.search}</div><h3>Tìm kiếm nhanh</h3><p>Nhập từ khóa hoặc chọn bộ lọc để tìm trang bị</p></div>}
        </div>
      </div>
    );
  };

  // Helper: days left until a date
  const getDaysLeft = (dateStr) => {
    if (!dateStr) return null;
    return Math.ceil((new Date(dateStr) - new Date()) / 864e5);
  };

  // ==========================================
  // RENDER MAINTENANCE
  // ==========================================
  const renderMaintenance = () => {
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();

    const getDateStartMs = (value) => {
      if (!value) return null;
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return null;
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    };

    const isMaintenanceWarningCandidate = (equipmentItem, fallbackDueDate) => {
      const health = Number(equipmentItem?.condition_score ?? 100);
      const isLowHealth = Number.isFinite(health) && health <= 60;
      const dueDate = equipmentItem?.next_maintenance_due || fallbackDueDate;
      const dueDateMs = getDateStartMs(dueDate);
      const isDueOrOverdue = dueDateMs != null && dueDateMs <= todayMs;
      return isLowHealth || isDueOrOverdue;
    };

    const equipmentById = new Map(equipment.map((item) => [item.equipment_id, item]));
    const scheduleRows = [...maintenanceSchedules]
      .map((row) => {
        const status = normalizeScheduleStatus(row.status);
        const parsedMeta = parseScheduleReason(row.reason, row.meta);
        const linkedEquipment = row.equipment || equipmentById.get(row.equipment_id) || null;
        const daysLeft = getDaysLeft(row.scheduled_date);
        return {
          ...row,
          status,
          statusMeta: SCHEDULE_STATUS_META[status] || SCHEDULE_STATUS_META.pending,
          daysLeft,
          maintenanceType: parsedMeta.maintenanceType,
          priority: parsedMeta.priority,
          technicianId: parsedMeta.technician_id || parsedMeta.recommended_technician_id || '',
          technician: parsedMeta.technician || parsedMeta.recommended_technician || linkedEquipment?.manager || '',
          recommendedTeam: parsedMeta.recommended_team || parsedMeta.maintenance_department || '',
          assignmentStatus: parsedMeta.assignment_status || (parsedMeta.technician ? 'assigned' : 'unassigned'),
          assignmentStatusLabel: parsedMeta.assignment_status_label || (parsedMeta.technician ? 'Phân công thủ công' : 'Chưa phân công'),
          sourceLabel: String(row.source || '').toLowerCase().includes('ai') ? 'AI' : 'Thủ công',
          equipment: linkedEquipment
        };
      })
      .filter((row) => row.equipment)
      .sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date));

    const historyRows = [...maintenanceHistoryList]
      .map((row) => {
        const linkedEquipment = row.equipment || equipmentById.get(row.equipment?.equipment_id || row.equipment_id) || null;
        const meta = row.meta && typeof row.meta === 'object' ? row.meta : {};
        const maintenanceType = meta.maintenance_type || meta.maintenanceType || 'Định kỳ';
        const priority = meta.priority || 'Trung bình';
        const technician = meta.technician || meta.recommended_technician || row.technician || '';
        const title = meta.content || meta.description || row.title || row.status_label || 'Sự kiện bảo dưỡng';
        return {
          ...row,
          maintenanceType,
          priority,
          technician,
          assignmentStatusLabel: meta.assignment_status_label || row.assignment_status_label || (technician ? 'Phân công thủ công' : 'Chưa phân công'),
          title,
          sourceType: row.source_type || 'schedule',
          equipment: linkedEquipment
        };
      })
      .filter((row) => row.equipment)
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    const queueItems = scheduleRows.filter((row) => {
      if (!['pending', 'due', 'overdue'].includes(row.status)) return false;
      return isMaintenanceWarningCandidate(row.equipment, row.scheduled_date);
    });
    const confirmedItems = scheduleRows.filter((row) => row.status === 'confirmed');
    const activeItems = scheduleRows.filter((row) => ['confirmed', 'in_progress'].includes(row.status));
    const workshopItems = scheduleRows.filter((row) => ['confirmed', 'in_progress'].includes(row.status));
    const reminderItems = queueItems;
    const completedItems = scheduleRows.filter((row) => row.status === 'completed');
    const historyCompletedCount = historyRows.length;

    // Pick list based on active tab
    let displayItems = maintTab === 'active'
      ? workshopItems
      : maintTab === 'queue'
        ? queueItems
        : maintTab === 'history'
          ? completedItems
          : reminderItems;

    // Apply filters
    if (maintFilterStatus) {
      displayItems = displayItems.filter((row) => {
        if (maintFilterStatus === 'pending') return row.status === 'pending';
        if (maintFilterStatus === 'due') return row.status === 'due';
        if (maintFilterStatus === 'in-progress') return ['confirmed', 'in_progress'].includes(row.status);
        if (maintFilterStatus === 'overdue') return row.status === 'overdue';
        if (maintFilterStatus === 'completed') return row.status === 'completed';
        return true;
      });
    }
    if (maintFilterType) {
      displayItems = displayItems.filter((row) => {
        const lower = String(row.maintenanceType || '').toLowerCase();
        const isPeriodic = lower.includes('định kỳ') || lower.includes('dinh ky');
        if (maintFilterType === 'periodic') return isPeriodic;
        if (maintFilterType === 'emergency') return !isPeriodic;
        return true;
      });
    }
    if (maintTab === 'active' && maintSearch) {
      const q = maintSearch.toLowerCase();
      displayItems = displayItems.filter((row) =>
        [
          row.equipment?.name,
          row.equipment?.serial_number,
          row.technician,
          row.assignmentStatusLabel,
          row.equipment?.managing_unit,
          row.scheduled_date,
          row.sourceLabel,
          row.statusMeta?.label
        ].some((v) => String(v || '').toLowerCase().includes(q))
      );
    }

    // AI suggestion — pick the equipment with lowest health
    const aiTarget = [...equipment].sort((a, b) => (a.condition_score || 100) - (b.condition_score || 100))[0];

    // ---- Calendar helpers ----
    const calYear = calMonth.getFullYear();
    const calMon = calMonth.getMonth();
    const firstDay = new Date(calYear, calMon, 1);
    const lastDay = new Date(calYear, calMon + 1, 0);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Mon=0
    const daysInMonth = lastDay.getDate();
    const calendarDays = [];
    for (let i = 0; i < startWeekday; i++) calendarDays.push(null);
    for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d);
    while (calendarDays.length % 7 !== 0) calendarDays.push(null);

    const scheduledItems = [...equipment]
      .filter((item) => item.next_maintenance_due)
      .map((item) => {
        const type = item.maintenance_type || item.maintenanceType || item.ai_maintenance_type || 'Định kỳ';
        return {
          ...item,
          maintenanceType: type
        };
      })
      .sort((a, b) => new Date(a.next_maintenance_due) - new Date(b.next_maintenance_due));

    const filteredScheduledItems = scheduledItems.filter((item) => {
      if (!maintFilterType) return true;
      const lower = String(item.maintenanceType || '').toLowerCase();
      const isPeriodic = lower.includes('định kỳ') || lower.includes('dinh ky');
      if (maintFilterType === 'periodic') return isPeriodic;
      if (maintFilterType === 'emergency') return !isPeriodic;
      return true;
    });

    const calendarReminderItems = filteredScheduledItems.filter((item) => {
      const days = getDaysLeft(item.next_maintenance_due);
      return days != null && days <= 14;
    });

    const calEvents = {};
    filteredScheduledItems.forEach((item) => {
      const due = new Date(item.next_maintenance_due);
      if (Number.isNaN(due.getTime())) return;
      if (due.getFullYear() === calYear && due.getMonth() === calMon) {
        const day = due.getDate();
        if (!calEvents[day]) calEvents[day] = [];
        const dl = getDaysLeft(item.next_maintenance_due);
        const lower = String(item.maintenanceType || '').toLowerCase();
        const isPeriodic = lower.includes('định kỳ') || lower.includes('dinh ky');
        calEvents[day].push({ ...item, daysLeft: dl, isPeriodic });
      }
    });

    const prevMonth = () => setCalMonth(new Date(calYear, calMon - 1, 1));
    const nextMonth = () => setCalMonth(new Date(calYear, calMon + 1, 1));
    const goToday = () => { const d = new Date(); setCalMonth(new Date(d.getFullYear(), d.getMonth(), 1)); };
    const todayDate = now.getDate();
    const isCurrentMonth = now.getFullYear() === calYear && now.getMonth() === calMon;

    const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

    // ---- Reminder pagination helpers ----
    const remPageSize = 10;
    const filteredReminders = reminderItems.filter((item) => {
      const matchSearch = !reminderSearch
        || (item.equipment?.name || '').toLowerCase().includes(reminderSearch.toLowerCase())
        || (item.equipment?.serial_number || '').toLowerCase().includes(reminderSearch.toLowerCase());
      if (!matchSearch) return false;
      if (!maintFilterType) return true;
      const lower = String(item.maintenanceType || '').toLowerCase();
      const isPeriodic = lower.includes('định kỳ') || lower.includes('dinh ky');
      if (maintFilterType === 'periodic') return isPeriodic;
      if (maintFilterType === 'emergency') return !isPeriodic;
      return true;
    });

    const filteredQueueItems = queueItems.filter((item) => {
      if (maintFilterType) {
        const lower = String(item.maintenanceType || '').toLowerCase();
        const isPeriodic = lower.includes('định kỳ') || lower.includes('dinh ky');
        if (maintFilterType === 'periodic' && !isPeriodic) return false;
        if (maintFilterType === 'emergency' && isPeriodic) return false;
      }
      return true;
    });

    const exportMaintenanceRows = (items, prefix, excel = false) => {
      const headers = ['Trang bị', 'Serial', 'Hạn bảo dưỡng', 'Còn lại (ngày)', 'Loại', 'Kỹ thuật viên', 'Sức khỏe (%)'];
      const rows = items.map((item) => {
        const dueDate = item.scheduled_date || item.next_maintenance_due;
        const equipmentName = item.equipment?.name || item.name;
        const serialNumber = item.equipment?.serial_number || item.serial_number;
        const health = item.equipment?.condition_score ?? item.condition_score ?? 0;
        const technician = item.technician || item.equipment?.manager || item.manager || '';
        const assignmentLabel = item.assignmentStatusLabel || (technician ? 'Phân công thủ công' : 'Chưa phân công');
        const daysLeft = getDaysLeft(dueDate);
        const lower = String(item.maintenanceType || '').toLowerCase();
        const isPeriodic = lower.includes('định kỳ') || lower.includes('dinh ky');
        return [
          equipmentName || '--',
          serialNumber || '--',
          formatDate(dueDate),
          daysLeft ?? '--',
          isPeriodic ? 'Định kỳ' : 'Đột xuất',
          technician || assignmentLabel,
          health,
        ];
      });
      if (excel) exportRowsAsExcel(headers, rows, prefix);
      else exportRowsAsCsv(headers, rows, prefix);
    };
    const remTotalPages = Math.max(1, Math.ceil(filteredReminders.length / remPageSize));
    const remStart = (reminderPage - 1) * remPageSize;
    const remPageItems = filteredReminders.slice(remStart, remStart + remPageSize);

    // =============== RENDER CALENDAR TAB ===============
    const renderCalendarTab = () => (
      <div className="eqm-cal">
        <div className="eqm-maint-toolbar">
          <div className="eqm-maint-toolbar__hint">Lịch bảo dưỡng định kỳ theo tháng</div>
          <div className="eqm-maint-toolbar__actions">
            <button className={`eqm-btn eqm-btn--ghost eqm-btn--sm ${showScheduleFilters ? 'active' : ''}`} onClick={() => setShowScheduleFilters(v => !v)}>{Icons.filter} Bộ lọc</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(filteredScheduledItems, 'lich-bao-duong')}>{Icons.fileText} Xuất CSV</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(filteredScheduledItems, 'lich-bao-duong', true)}>{Icons.download} Xuất Excel</button>
          </div>
        </div>

        {showScheduleFilters && (
          <div className="eqm-floating-filters">
            <div className="eqm-floating-filters__grid">
              <div className="eqm-history-v2__filter-group">
                <label>Loại bảo dưỡng</label>
                <select className="eqm-select" value={maintFilterType} onChange={e => setMaintFilterType(e.target.value)}>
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
            {/* Calendar Header */}
            <div className="eqm-cal__header">
              <div className="eqm-cal__nav">
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={prevMonth}>{Icons.chevronLeft}</button>
                <h3 className="eqm-cal__month">{monthNames[calMon]} {calYear}</h3>
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={nextMonth}>{Icons.chevronRight}</button>
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm eqm-cal__today-btn" onClick={goToday}>Hôm nay</button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="eqm-cal__grid">
              <div className="eqm-cal__weekdays">
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => <div key={d} className="eqm-cal__weekday">{d}</div>)}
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
                          {events.slice(0, 2).map((ev, i) => (
                            <div key={ev.equipment_id || i} className={`eqm-cal__event ${ev.isPeriodic ? 'eqm-cal__event--periodic' : ev.daysLeft < 0 ? 'eqm-cal__event--overdue' : 'eqm-cal__event--emergency'}`} title={ev.name}>
                              <span className="eqm-cal__event-dot" />
                              {ev.isPeriodic ? 'Định kỳ' : ev.daysLeft < 0 ? 'Trễ hạn' : 'Đột xuất'} {ev.name.length > 10 ? ev.name.slice(0, 10) + '...' : ev.name}
                            </div>
                          ))}
                          {events.length > 2 && <span className="eqm-cal__more">+{events.length - 2} khác</span>}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="eqm-cal__legend">
              <span className="eqm-cal__legend-item"><span className="eqm-cal__legend-dot eqm-cal__legend-dot--periodic" /> Định kỳ</span>
              <span className="eqm-cal__legend-item"><span className="eqm-cal__legend-dot eqm-cal__legend-dot--emergency" /> Đột xuất</span>
              <span className="eqm-cal__legend-item"><span className="eqm-cal__legend-dot eqm-cal__legend-dot--overdue" /> Trễ hạn</span>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="eqm-cal__sidebar">
            <div className="eqm-cal__sidebar-panel">
              <div className="eqm-cal__sidebar-header">
                <h4>{Icons.list} Danh Sách Bảo Dưỡng</h4>
                <span className="eqm-cal__sidebar-count">{filteredScheduledItems.length}</span>
              </div>
              <div className="eqm-cal__sidebar-list">
                {filteredScheduledItems.slice(0, 6).map((item, idx) => {
                  const days = getDaysLeft(item.next_maintenance_due);
                  const catColor = CATEGORIES.find(c => c.value === item.category)?.color || '#6b7280';
                  return (
                    <div key={item.equipment_id || idx} className="eqm-cal__sidebar-item" onClick={() => openAddMaintenance(item)} style={{ cursor: 'pointer' }}>
                      <div className="eqm-cal__sidebar-item-icon" style={{ backgroundColor: catColor + '15', color: catColor }}>
                        {CATEGORIES.find(c => c.value === item.category)?.icon || Icons.box}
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

            {/* Bottom reminder */}
            <div className="eqm-cal__sidebar-panel eqm-cal__sidebar-panel--remind">
              <div className="eqm-cal__sidebar-header">
                <h4>{Icons.alertTriangle} Nhắc Bảo Dưỡng</h4>
                <span className="eqm-cal__sidebar-count eqm-cal__sidebar-count--warn">{calendarReminderItems.length}</span>
              </div>
              <div className="eqm-cal__sidebar-list">
                {calendarReminderItems.slice(0, 4).map((item, idx) => {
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
      </div>
    );

    // =============== RENDER REMINDER TAB ===============
    const renderQueueTab = () => (
      <div className="eqm-remind">
        {/* Filters below title */}
        <div className="eqm-remind__filter-bar">
          <div className="eqm-remind__search">
            {Icons.search}
            <input type="text" placeholder="Tìm kiếm trang bị..." value={reminderSearch} onChange={e => { setReminderSearch(e.target.value); setReminderPage(1); }} />
          </div>
          <div className="eqm-maint-toolbar__actions">
            <button className={`eqm-btn eqm-btn--ghost eqm-btn--sm ${showReminderFilters ? 'active' : ''}`} onClick={() => setShowReminderFilters(v => !v)}>{Icons.filter} Bộ lọc</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(filteredReminders, 'xac-nhan-bao-duong')}>{Icons.fileText} Xuất CSV</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(filteredReminders, 'xac-nhan-bao-duong', true)}>{Icons.download} Xuất Excel</button>
          </div>
        </div>

        {showReminderFilters && (
          <div className="eqm-floating-filters">
            <div className="eqm-floating-filters__row">
              <div className="eqm-floating-filters__grid">
                <div className="eqm-history-v2__filter-group eqm-remind-filter-group--compact">
                  <label>Loại bảo dưỡng</label>
                  <div className="eqm-select-lookup eqm-remind-filter-select">
                    <select className="eqm-select eqm-select--lookup" value={maintFilterType} onChange={e => setMaintFilterType(e.target.value)}>
                      <option value="">Tất cả loại</option>
                      <option value="periodic">Định kỳ</option>
                      <option value="emergency">Đột xuất</option>
                    </select>
                    <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                  </div>
                </div>
              </div>

              <div className="eqm-floating-filters__actions">
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => setMaintFilterType('')}>
                  {Icons.refresh} Đặt lại
                </button>
                <button className="eqm-btn eqm-btn--primary eqm-btn--sm" onClick={() => setShowReminderFilters(false)}>
                  {Icons.check} Áp dụng
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="eqm-remind__body">
          <div className="eqm-remind__table-area">
            <div className="eqm-remind__count">Hiển thị {filteredReminders.length > 0 ? remStart + 1 : 0}-{Math.min(remStart + remPageSize, filteredReminders.length)} của {filteredReminders.length}</div>
            <div className="eqm-table-container">
              <table className="eqm-table">
                <thead>
                  <tr>
                    <th>Trang bị</th>
                    <th>Loại bảo dưỡng</th>
                    <th>Hạn bảo dưỡng</th>
                    <th>Còn</th>
                    <th>Kỹ thuật viên</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {remPageItems.map((item, idx) => {
                    const daysLeft = getDaysLeft(item.scheduled_date);
                    const isOverdue = daysLeft !== null && daysLeft < 0;
                    const isUrgent = daysLeft !== null && daysLeft <= 3 && daysLeft >= 0;
                    const lowerType = String(item.maintenanceType || '').toLowerCase();
                    const isPeriodic = lowerType.includes('định kỳ') || lowerType.includes('dinh ky');
                    return (
                      <tr key={item.schedule_id || idx}>
                        <td>
                          <div className="eqm-remind__equip">
                            <div className="eqm-remind__equip-img" style={{ backgroundColor: (CATEGORIES.find(c => c.value === item.equipment?.category)?.color || '#6b7280') + '15', color: CATEGORIES.find(c => c.value === item.equipment?.category)?.color || '#6b7280' }}>
                              {hasEquipmentImage(item.equipment?.image) ? <img src={normalizeEquipmentImage(item.equipment?.image)} alt={item.equipment?.name} /> : (CATEGORIES.find(c => c.value === item.equipment?.category)?.icon || Icons.box)}
                            </div>
                            <div>
                              <strong>{item.equipment?.name}</strong>
                              <small>{item.equipment?.serial_number}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`eqm-maint-type-badge ${isPeriodic ? 'eqm-maint-type-badge--periodic' : 'eqm-maint-type-badge--emergency'}`}>
                            {isPeriodic ? 'Định kỳ' : 'Đột xuất'}
                          </span>
                        </td>
                        <td>{formatDate(item.scheduled_date)}</td>
                        <td>
                          <span className={`eqm-remind__days ${isOverdue ? 'eqm-remind__days--overdue' : isUrgent ? 'eqm-remind__days--urgent' : 'eqm-remind__days--ok'}`}>
                            {isOverdue ? `−${Math.abs(daysLeft)}` : daysLeft} ngày
                          </span>
                        </td>
                          <td>
                            <div className="eqm-remind__tech">
                              <span>{item.technician || item.assignmentStatusLabel || 'Chưa phân công'}</span>
                              <small>{item.assignmentStatusLabel || (item.technician ? 'Phân công thủ công' : 'Chưa phân công')}</small>
                            </div>
                          </td>
                        <td>
                          <button
                            className="eqm-btn eqm-btn--sm eqm-btn--primary eqm-btn--confirm-maint"
                            onClick={() => handleScheduleLifecycleAction(item, 'confirmed')}
                            disabled={Boolean(scheduleStatusUpdating[item.schedule_id])}
                          >
                            {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : (
                              <>
                                <span className="eqm-btn__leading-icon">{Icons.check}</span>
                                Bảo dưỡng
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {remPageItems.length === 0 && (
                <div className="eqm-empty-state"><div className="eqm-empty-state__icon">{Icons.alertTriangle}</div><p>Không có lịch chờ xác nhận</p></div>
              )}
            </div>

            {/* Pagination */}
            {remTotalPages > 1 && (
              <div className="eqm-remind__pagination">
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" disabled={reminderPage <= 1} onClick={() => setReminderPage(p => p - 1)}>{Icons.chevronLeft}</button>
                {Array.from({ length: remTotalPages }, (_, i) => i + 1).map(p => (
                  <button key={p} className={`eqm-btn eqm-btn--sm ${p === reminderPage ? 'eqm-btn--primary' : 'eqm-btn--ghost'}`} onClick={() => setReminderPage(p)}>{p}</button>
                ))}
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" disabled={reminderPage >= remTotalPages} onClick={() => setReminderPage(p => p + 1)}>{Icons.chevronRight}</button>
              </div>
            )}
          </div>

          {/* Right Sidebar: AI Suggestion */}
          <div className="eqm-remind__sidebar">
            {aiTarget && (
              <div className="eqm-maint-ai-card">
                <div className="eqm-maint-ai-card__header">
                  {Icons.ai} <span>AI Đề Xuất Bảo Dưỡng</span>
                </div>
                <div className="eqm-maint-ai-card__body">
                  <div className="eqm-remind__ai-img" style={{ backgroundColor: (CATEGORIES.find(c => c.value === aiTarget.category)?.color || '#6b7280') + '10' }}>
                    {aiTarget.image ? <img src={aiTarget.image} alt={aiTarget.name} /> : (CATEGORIES.find(c => c.value === aiTarget.category)?.icon || Icons.box)}
                  </div>
                  <div className="eqm-maint-ai-card__equip">
                    <strong>{aiTarget.name}</strong>
                    <small>{aiTarget.serial_number}</small>
                  </div>
                  <p className="eqm-maint-ai-card__reason">
                    Sức khỏe: <strong style={{ color: getHealthColor(aiTarget.condition_score || 0) }}>{aiTarget.condition_score || 0}%</strong> — nên bảo dưỡng trong {getDaysLeft(aiTarget.next_maintenance_due) || 15} ngày nữa
                  </p>
                  <button className="eqm-btn eqm-btn--sm eqm-btn--accent" onClick={() => openAddMaintenance(aiTarget)}>
                    {Icons.eye} Xem Đề Xuất
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );

    // =============== RENDER MAINTENANCE OVERVIEW ===============
    const renderMaintenanceOverview = () => {
      const now2 = new Date();
      const overdueItems2 = scheduleRows.filter((row) => row.status === 'overdue');
      const urgentItems2 = scheduleRows.filter((row) => {
        if (!['pending', 'due', 'overdue'].includes(row.status)) return false;
        const d = getDaysLeft(row.scheduled_date);
        return d != null && d >= 0 && d <= 7;
      });
      const total2 = Math.max(equipment.length, 1);
      const excellent = equipment.filter(e => (e.condition_score || 0) >= 80).length;
      const good2 = equipment.filter(e => (e.condition_score || 0) >= 60 && (e.condition_score || 0) < 80).length;
      const fair2 = equipment.filter(e => (e.condition_score || 0) >= 40 && (e.condition_score || 0) < 60).length;
      const critical2 = equipment.filter(e => (e.condition_score || 0) < 40).length;

      const catStats = {};
      equipment.forEach(e => {
        const cat = e.category || 'Khác';
        if (!catStats[cat]) catStats[cat] = { total: 0, inMaint: 0, overdue: 0, healthSum: 0 };
        catStats[cat].total++;
        catStats[cat].healthSum += (e.condition_score || 0);
        if (['Bảo dưỡng', 'Đang bảo dưỡng'].includes(e.status)) catStats[cat].inMaint++;
        if (e.next_maintenance_due && new Date(e.next_maintenance_due) < now2) catStats[cat].overdue++;
      });
      const catList = Object.entries(catStats)
        .map(([cat, s]) => ({ cat, ...s, avgHealth: s.total > 0 ? Math.round(s.healthSum / s.total) : 0 }))
        .sort((a, b) => b.total - a.total);

      const upcoming30 = scheduleRows
        .filter((row) => {
          if (!['pending', 'due', 'overdue'].includes(row.status)) return false;
          const d = getDaysLeft(row.scheduled_date);
          return d != null && d >= 0 && d <= 30;
        })
        .sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date))
        .slice(0, 8);

      const ovCards = [
        { icon: Icons.maintenance, value: activeItems.length, label: 'Đang bảo dưỡng (đã tiếp nhận)', color: '#2E7D32', bg: '#E8F5E9', tab: 'active' },
        { icon: Icons.alertTriangle, value: queueItems.length, label: 'Chờ xác nhận', color: '#C62828', bg: '#FFEBEE', tab: 'queue' },
        { icon: Icons.clock, value: confirmedItems.length, label: 'Đã tiếp nhận bảo dưỡng', color: '#E09A3D', bg: '#FFF3E0', tab: 'active' },
        { icon: Icons.calendar, value: completedItems.length, label: 'Đã hoàn tất', color: '#1565C0', bg: '#E3F2FD', tab: 'history' },
      ];

      return (
        <div className="eqm-maint-overview">
          {/* Stat Cards */}
          <div className="eqm-maint-overview__stats">
            {ovCards.map((c, i) => (
              <div key={i} className="eqm-maint-ov-card" style={{ borderLeft: `4px solid ${c.color}`, cursor: 'pointer' }} onClick={() => setMaintTab(c.tab)}>
                <div className="eqm-maint-ov-card__icon" style={{ background: c.bg, color: c.color }}>{c.icon}</div>
                <div className="eqm-maint-ov-card__info">
                  <span className="eqm-maint-ov-card__val" style={{ color: c.color }}>{c.value}</span>
                  <span className="eqm-maint-ov-card__lbl">{c.label}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="eqm-maint-overview__body">
            {/* Left column */}
            <div className="eqm-maint-overview__col">
              {/* Health distribution */}
              <div className="eqm-maint-ov-panel">
                <div className="eqm-maint-ov-panel__header">
                  <h3>{Icons.activity} Phân bổ Sức khỏe Trang bị</h3>
                </div>
                <div className="eqm-maint-ov-panel__body">
                  <div className="eqm-maint-health-dist">
                    {[
                      { label: 'Tốt (80-100%)', count: excellent, color: '#2E7D32' },
                      { label: 'Khá (60-79%)', count: good2, color: '#558B2F' },
                      { label: 'Trung bình (40-59%)', count: fair2, color: '#E09A3D' },
                      { label: 'Kém (<40%)', count: critical2, color: '#C62828' },
                    ].map((row, i) => (
                      <div key={i} className="eqm-maint-health-dist__row">
                        <div className="eqm-maint-health-dist__label" style={{ color: row.color }}>
                          <span className="eqm-maint-health-dist__dot" style={{ background: row.color }} />
                          {row.label}
                        </div>
                        <div className="eqm-maint-health-dist__bar-wrap">
                          <div className="eqm-maint-health-dist__bar" style={{ width: `${Math.round((row.count / total2) * 100)}%`, background: row.color }} />
                        </div>
                        <span className="eqm-maint-health-dist__count" style={{ color: row.color }}>{row.count}</span>
                        <span className="eqm-maint-health-dist__pct">{Math.round((row.count / total2) * 100)}%</span>
                      </div>
                    ))}
                  </div>
                  <div className="eqm-maint-ov-summary">
                    <span>Sức khỏe trung bình: <strong style={{ color: getHealthColor(stats.avgHealth) }}>{stats.avgHealth}%</strong></span>
                    <span>Tỷ lệ sẵn sàng: <strong style={{ color: '#2E7D32' }}>{stats.total > 0 ? Math.round((stats.ready / stats.total) * 100) : 0}%</strong></span>
                  </div>
                </div>
              </div>

              {/* Category breakdown */}
              <div className="eqm-maint-ov-panel eqm-maint-ov-panel--mt">
                <div className="eqm-maint-ov-panel__header">
                  <h3>{Icons.list} Bảo dưỡng theo Danh mục</h3>
                </div>
                <div className="eqm-maint-ov-panel__body">
                  <div className="eqm-maint-cat-table">
                    <div className="eqm-maint-cat-table__head">
                      <span>Danh mục</span>
                      <span>Số lượng</span>
                      <span>Sức khỏe TB</span>
                      <span>Đang BD</span>
                      <span>Quá hạn</span>
                    </div>
                    {catList.map((row, i) => {
                      const catInfo = CATEGORIES.find(c => c.value === row.cat);
                      return (
                        <div key={i} className="eqm-maint-cat-table__row">
                          <span className="eqm-maint-cat-table__name" style={{ color: catInfo?.color || '#6b7280' }}>
                            <span style={{ display: 'inline-flex', width: 14, height: 14 }}>{catInfo?.icon || Icons.box}</span>
                            {row.cat}
                          </span>
                          <span>{row.total}</span>
                          <span style={{ color: getHealthColor(row.avgHealth), fontWeight: 700 }}>{row.avgHealth}%</span>
                          <span className={row.inMaint > 0 ? 'eqm-maint-cat-table__badge eqm-maint-cat-table__badge--warn' : ''}>{row.inMaint > 0 ? row.inMaint : '--'}</span>
                          <span className={row.overdue > 0 ? 'eqm-maint-cat-table__badge eqm-maint-cat-table__badge--danger' : ''}>{row.overdue > 0 ? row.overdue : '--'}</span>
                        </div>
                      );
                    })}
                    {catList.length === 0 && <p className="eqm-maint-ov-empty">Chưa có dữ liệu</p>}
                  </div>
                </div>
              </div>
            </div>

            {/* Right column */}
            <div className="eqm-maint-overview__col eqm-maint-overview__col--side">
              {/* Upcoming 30 days */}
              <div className="eqm-maint-ov-panel">
                <div className="eqm-maint-ov-panel__header">
                  <h3>{Icons.calendar} Lịch Bảo Dưỡng 30 Ngày Tới</h3>
                  <span className="eqm-maint-ov-panel__count">{upcoming30.length}</span>
                </div>
                <div className="eqm-maint-ov-panel__body">
                  <div className="eqm-maint-ov-timeline">
                    {upcoming30.map((item, idx) => {
                      const days2 = getDaysLeft(item.scheduled_date);
                      const isUrgent2 = days2 !== null && days2 <= 3;
                      const catInfo = CATEGORIES.find(c => c.value === item.equipment?.category);
                      return (
                        <div key={item.schedule_id || idx} className={`eqm-maint-ov-timeline__item ${isUrgent2 ? 'eqm-maint-ov-timeline__item--urgent' : ''}`} onClick={() => openAddMaintenance(item.equipment)} style={{ cursor: 'pointer' }}>
                          <div className="eqm-maint-ov-timeline__dot" style={{ background: catInfo?.color || '#6b7280' }} />
                          <div className="eqm-maint-ov-timeline__content">
                            <div className="eqm-maint-ov-timeline__title">{item.equipment?.name}</div>
                            <div className="eqm-maint-ov-timeline__meta">
                              <span>{item.equipment?.serial_number}</span>
                              <span>{formatDate(item.scheduled_date)}</span>
                            </div>
                          </div>
                          <div className={`eqm-maint-ov-timeline__days ${isUrgent2 ? 'eqm-maint-ov-timeline__days--urgent' : ''}`}>
                            <span>{days2}</span>
                            <small>ngày</small>
                          </div>
                        </div>
                      );
                    })}
                    {upcoming30.length === 0 && <div className="eqm-maint-ov-empty">Không có lịch trong 30 ngày tới</div>}
                  </div>
                  {upcoming30.length > 0 && (
                    <button className="eqm-btn eqm-btn--ghost eqm-btn--sm eqm-maint-ov-see-all" onClick={() => setMaintTab('queue')}>
                      {Icons.calendar} Mở luồng chờ xác nhận {Icons.chevronRight}
                    </button>
                  )}
                </div>
              </div>

              {/* Overdue — needs attention */}
              {overdueItems2.length > 0 && (
                <div className="eqm-maint-ov-panel eqm-maint-ov-panel--mt eqm-maint-ov-panel--danger">
                  <div className="eqm-maint-ov-panel__header">
                    <h3>{Icons.alertTriangle} Cần Xử Lý Ngay</h3>
                    <span className="eqm-maint-ov-panel__count eqm-maint-ov-panel__count--danger">{overdueItems2.length}</span>
                  </div>
                  <div className="eqm-maint-ov-panel__body">
                    {overdueItems2.slice(0, 5).map((item, idx) => {
                      const days2 = getDaysLeft(item.scheduled_date);
                      return (
                        <div key={item.schedule_id || idx} className="eqm-maint-ov-overdue-item" onClick={() => openAddMaintenance(item.equipment)} style={{ cursor: 'pointer' }}>
                          <div className="eqm-maint-ov-overdue-item__info">
                            <strong>{item.equipment?.name}</strong>
                            <small>{item.equipment?.serial_number} · Quá hạn {days2 !== null ? Math.abs(days2) : '?'} ngày</small>
                          </div>
                          <span style={{ color: getHealthColor(item.equipment?.condition_score || 0), fontWeight: 700 }}>{item.equipment?.condition_score || 0}%</span>
                        </div>
                      );
                    })}
                    <button className="eqm-btn eqm-btn--sm eqm-btn--primary eqm-maint-ov-see-all" onClick={() => setMaintTab('queue')}>
                      {Icons.maintenance} Xem tất cả chờ xác nhận {Icons.chevronRight}
                    </button>
                  </div>
                </div>
              )}

              {/* AI suggestion */}
              {aiTarget && (
                <div className="eqm-maint-ov-panel eqm-maint-ov-panel--mt eqm-maint-ov-panel--ai">
                  <div className="eqm-maint-ov-panel__header">
                    <h3>{Icons.ai} AI Đề Xuất Bảo Dưỡng</h3>
                  </div>
                  <div className="eqm-maint-ov-panel__body">
                    <div className="eqm-maint-ov-ai-target">
                      <div className="eqm-maint-ov-ai-target__icon" style={{ background: (CATEGORIES.find(c => c.value === aiTarget.category)?.color || '#6b7280') + '15', color: CATEGORIES.find(c => c.value === aiTarget.category)?.color || '#6b7280' }}>
                        {CATEGORIES.find(c => c.value === aiTarget.category)?.icon || Icons.box}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong>{aiTarget.name}</strong>
                        <small style={{ display: 'block', color: 'var(--eqm-text-secondary)', fontSize: '0.72rem' }}>{aiTarget.serial_number}</small>
                      </div>
                      <div className="eqm-maint-ov-ai-target__score">
                        <span style={{ color: getHealthColor(aiTarget.condition_score || 0), fontWeight: 800, fontSize: '1.1rem' }}>{aiTarget.condition_score || 0}%</span>
                        <small style={{ fontSize: '0.65rem', color: 'var(--eqm-text-secondary)' }}>Sức khỏe</small>
                      </div>
                    </div>
                    <p className="eqm-maint-ov-ai-reason">
                      {(aiTarget.condition_score || 100) < 40 ? '⚠️ Tình trạng nguy hiểm — cần bảo dưỡng khẩn cấp' : (aiTarget.condition_score || 100) < 60 ? '🔔 Sức khỏe thấp — nên lên lịch bảo dưỡng sớm' : '✅ Hoạt động tốt — tiếp tục theo dõi định kỳ'}
                    </p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="eqm-btn eqm-btn--sm eqm-btn--primary" onClick={() => openAddMaintenance(aiTarget)}>{Icons.maintenance} Tạo lịch ngay</button>
                      <button className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={() => setActiveSection('ai')}>{Icons.ai} Xem AI</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    };

    return (
      <div className="eqm-maint-redesign">
        {/* Tabs + Actions */}
        <div className="eqm-maint-redesign__toolbar">
          <div className="eqm-maint-tabs">
            <button className={`eqm-maint-tab ${maintTab === 'overview' ? 'eqm-maint-tab--active' : ''}`} onClick={() => setMaintTab('overview')}>
              {Icons.dashboard} Tổng quan
            </button>
            <button className={`eqm-maint-tab ${maintTab === 'queue' ? 'eqm-maint-tab--active' : ''}`} onClick={() => setMaintTab('queue')}>
              {Icons.alertTriangle} Xác nhận bảo dưỡng <span className="eqm-maint-tab__count">{queueItems.length}</span>
            </button>
            <button className={`eqm-maint-tab ${maintTab === 'active' ? 'eqm-maint-tab--active' : ''}`} onClick={() => setMaintTab('active')}>
              {Icons.maintenance} Đang bảo dưỡng <span className="eqm-maint-tab__count">{workshopItems.length}</span>
            </button>
            <button className={`eqm-maint-tab ${maintTab === 'history' ? 'eqm-maint-tab--active' : ''}`} onClick={() => setMaintTab('history')}>
              {Icons.history} Lịch bảo dưỡng <span className="eqm-maint-tab__count">{historyCompletedCount}</span>
            </button>
          </div>
          <div className="eqm-maint-toolbar__actions">
            <button className="eqm-btn eqm-btn--primary" style={{ whiteSpace: 'nowrap' }} onClick={() => { const first = equipment[0]; if (first) openAddMaintenance(first); }}>
              {Icons.plus} Tạo Lịch Bảo Dưỡng
            </button>
          </div>
        </div>

        {/* Overview tab */}
        {maintTab === 'overview' && renderMaintenanceOverview()}

        {/* Toolbar for active tab */}
        {maintTab === 'active' && (
          <div className="eqm-maint-toolbar">
            <div className="eqm-maint-toolbar__search">
              {Icons.search}
              <input
                type="text"
                placeholder="Tìm trang bị, serial, kỹ thuật viên, trạng thái xử lý..."
                value={maintSearch}
                onChange={(e) => setMaintSearch(e.target.value)}
              />
            </div>
            <div className="eqm-maint-toolbar__actions">
              <button className={`eqm-btn eqm-btn--ghost eqm-btn--sm ${showMaintFilters ? 'active' : ''}`} onClick={() => setShowMaintFilters(v => !v)}>
                {Icons.filter} Bộ lọc
              </button>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(displayItems, 'bao-duong-dang-thuc-hien')}>{Icons.fileText} Xuất CSV</button>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportMaintenanceRows(displayItems, 'bao-duong-dang-thuc-hien', true)}>{Icons.download} Xuất Excel</button>
            </div>
          </div>
        )}

        {maintTab === 'active' && showMaintFilters && (
          <div className="eqm-floating-filters">
            <div className="eqm-floating-filters__row">
              <div className="eqm-floating-filters__grid">
                <div className="eqm-history-v2__filter-group">
                  <label>Trạng thái</label>
                  <div className="eqm-select-lookup">
                    <select className="eqm-select eqm-select--lookup" value={maintFilterStatus} onChange={e => setMaintFilterStatus(e.target.value)}>
                      <option value="">Tất cả</option>
                      <option value="pending">Chờ thực hiện</option>
                      <option value="due">Đến hạn / Chờ thực hiện</option>
                      <option value="confirmed">Đã xác nhận bảo dưỡng</option>
                      <option value="in-progress">Đang bảo dưỡng</option>
                      <option value="overdue">Quá hạn</option>
                      <option value="completed">Hoàn tất</option>
                    </select>
                    <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                  </div>
                </div>
                <div className="eqm-history-v2__filter-group">
                  <label>Loại bảo dưỡng</label>
                  <div className="eqm-select-lookup">
                    <select className="eqm-select eqm-select--lookup" value={maintFilterType} onChange={e => setMaintFilterType(e.target.value)}>
                      <option value="">Tất cả loại</option>
                      <option value="periodic">Định kỳ</option>
                      <option value="emergency">Đột xuất</option>
                    </select>
                    <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                  </div>
                </div>
              </div>

              <div className="eqm-floating-filters__actions">
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => { setMaintFilterStatus(''); setMaintFilterType(''); }}>
                  {Icons.refresh} Đặt lại
                </button>
                <button className="eqm-btn eqm-btn--primary eqm-btn--sm" onClick={() => setShowMaintFilters(false)}>
                  {Icons.check} Áp dụng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content */}
        {maintTab === 'active' && (
          <div className="eqm-maint-redesign__body">
            {/* Table */}
            <div className="eqm-maint-redesign__table-area">
              <div className="eqm-table-container eqm-table-container--scroll">
                <table className="eqm-table eqm-table--nowrap">
                  <thead>
                    <tr>
                      <th>Trang bị</th>
                      <th>Ngày lịch</th>
                      <th>Nguồn</th>
                      <th>Mức ưu tiên</th>
                      <th>Tình trạng lịch</th>
                      <th>Kỹ thuật viên</th>
                      <th>Loại bảo dưỡng</th>
                      <th>Sức khỏe</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map((item, idx) => {
                      const eq = item.equipment || {};
                      const daysLeft = getDaysLeft(item.scheduled_date);
                      const isOverdue = daysLeft !== null && daysLeft < 0;
                      const isUrgent = daysLeft !== null && daysLeft <= 3 && daysLeft >= 0;
                      const isPeriodic = String(item.maintenanceType || '').toLowerCase().includes('định kỳ') || String(item.maintenanceType || '').toLowerCase().includes('dinh ky');
                      const canStartMaintenance = item.status === 'confirmed';
                      const canComplete = item.status === 'in_progress';
                      const canCancel = ['pending', 'due', 'overdue', 'confirmed', 'in_progress'].includes(item.status);
                      return (
                        <tr key={item.schedule_id || idx}>
                          <td>
                            <div className="eqm-maint-table__equip">
                              <div className="eqm-maint-table__equip-img" style={{ backgroundColor: (CATEGORIES.find(c => c.value === eq.category)?.color || '#6b7280') + '15', color: CATEGORIES.find(c => c.value === eq.category)?.color || '#6b7280' }}>
                                {hasEquipmentImage(eq.image) ? <img src={normalizeEquipmentImage(eq.image)} alt={eq.name} /> : (CATEGORIES.find(c => c.value === eq.category)?.icon || Icons.box)}
                              </div>
                              <div><strong>{eq.name}</strong><small>{eq.serial_number}</small></div>
                            </div>
                          </td>
                          <td>
                            <span className={`eqm-maint-due ${isOverdue ? 'eqm-maint-due--overdue' : isUrgent ? 'eqm-maint-due--urgent' : ''}`}>
                              {formatDate(item.scheduled_date)}
                              {daysLeft !== null && <small>{isOverdue ? `(Quá hạn ${Math.abs(daysLeft)} ngày)` : `(Còn ${daysLeft} ngày)`}</small>}
                            </span>
                          </td>
                          <td>
                            <span className={`eqm-maint-source-badge ${String(item.sourceLabel || '').toLowerCase() === 'ai' ? 'eqm-maint-source-badge--ai' : 'eqm-maint-source-badge--manual'}`}>{item.sourceLabel}</span>
                          </td>
                          <td><span className="eqm-maint-priority">{item.priority || '--'}</span></td>
                          <td><span className={`eqm-maint-status-badge ${item.statusMeta.className}`}>{item.statusMeta.label}</span></td>
                          <td>
                            <div className="eqm-remind__tech">
                              <span>{item.technician || item.assignmentStatusLabel || 'Chưa phân công'}</span>
                              <small>{item.assignmentStatusLabel || (item.technician ? 'Phân công thủ công' : 'Chưa phân công')}</small>
                            </div>
                          </td>
                          <td>
                            <span className={`eqm-maint-type-badge ${isPeriodic ? 'eqm-maint-type-badge--periodic' : 'eqm-maint-type-badge--emergency'}`}>
                              {isPeriodic ? 'Định kỳ' : 'Đột xuất'}
                            </span>
                          </td>
                          <td>
                            <div className="eqm-maint-health">
                              <div className="eqm-maint-health__bar"><div className="eqm-maint-health__fill" style={{ width: `${eq.condition_score || 0}%`, backgroundColor: getHealthColor(eq.condition_score || 0) }}></div></div>
                              <span style={{ color: getHealthColor(eq.condition_score || 0) }}>{eq.condition_score || 0}%</span>
                            </div>
                          </td>
                          <td>
                            <div className="eqm-maint-table__actions">
                              <button className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={() => { setActiveSection('inventory'); selectEquipment(eq); }}>{Icons.eye} Xem chi tiết</button>
                              {canStartMaintenance && (
                                <button className="eqm-btn eqm-btn--sm eqm-btn--primary" onClick={() => handleScheduleLifecycleAction(item, 'in_progress')} disabled={Boolean(scheduleStatusUpdating[item.schedule_id])}>
                                  {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : (
                                    <>
                                      <span className="eqm-btn__leading-icon">{Icons.activity}</span>
                                      Bắt đầu bảo dưỡng
                                    </>
                                  )}
                                </button>
                              )}
                              {canComplete && (
                                <button className="eqm-btn eqm-btn--sm eqm-btn--primary" onClick={() => handleScheduleLifecycleAction(item, 'completed')} disabled={Boolean(scheduleStatusUpdating[item.schedule_id])}>
                                  {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : (
                                    <>
                                      <span className="eqm-btn__leading-icon">{Icons.check}</span>
                                      Hoàn tất bảo dưỡng
                                    </>
                                  )}
                                </button>
                              )}
                              {canCancel && (
                                <button className="eqm-btn eqm-btn--sm eqm-btn--ghost" onClick={() => handleScheduleLifecycleAction(item, 'cancelled')} disabled={Boolean(scheduleStatusUpdating[item.schedule_id])}>
                                  {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Hủy lịch'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {displayItems.length === 0 && (
                  <div className="eqm-empty-state">
                    <div className="eqm-empty-state__icon">{Icons.checkCircle}</div>
                    <p>Không có lịch bảo dưỡng phù hợp bộ lọc</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="eqm-maint-redesign__sidebar">
              <div className="eqm-maint-remind-panel">
                <div className="eqm-maint-remind-panel__header">
                  <h3>{Icons.clock} Chờ Xác Nhận</h3>
                </div>
                <div className="eqm-maint-remind-panel__list">
                  {reminderItems.slice(0, 5).map((item, idx) => {
                    const days = getDaysLeft(item.scheduled_date);
                    const isOverdue = days < 0;
                    return (
                      <div key={item.equipment_id || idx} className={`eqm-maint-remind-card ${isOverdue ? 'eqm-maint-remind-card--overdue' : days <= 3 ? 'eqm-maint-remind-card--urgent' : ''}`}>
                        <div className="eqm-maint-remind-card__header">
                        <span className="eqm-maint-remind-card__name">{item.equipment?.name || '--'}</span>
                        <span className="eqm-maint-remind-card__serial">{item.equipment?.serial_number || '--'}</span>
                        </div>
                        <div className="eqm-maint-remind-card__countdown">
                          <span className={`eqm-maint-remind-card__days ${isOverdue ? 'eqm-maint-remind-card__days--overdue' : days <= 3 ? 'eqm-maint-remind-card__days--urgent' : ''}`}>
                            {isOverdue ? `Quá hạn ${Math.abs(days)}` : days} ngày
                          </span>
                          <small>{isOverdue ? 'Cần xử lý ngay' : 'còn lại'}</small>
                        </div>
                        <button
                          className="eqm-btn eqm-btn--sm eqm-btn--ghost eqm-maint-remind-card__btn"
                          onClick={() => handleScheduleLifecycleAction(item, 'confirmed')}
                          disabled={Boolean(scheduleStatusUpdating[item.schedule_id])}
                        >
                          {scheduleStatusUpdating[item.schedule_id] ? 'Đang cập nhật...' : 'Xác nhận'}
                        </button>
                      </div>
                    );
                  })}
                  {reminderItems.length === 0 && <p className="eqm-maint-remind-panel__empty">Không có lịch chờ xác nhận</p>}
                </div>
              </div>

              {aiTarget && (
                <div className="eqm-maint-ai-card">
                  <div className="eqm-maint-ai-card__header">
                    {Icons.ai} <span>AI Đề Xuất Bảo Dưỡng</span>
                  </div>
                  <div className="eqm-maint-ai-card__body">
                    <div className="eqm-maint-ai-card__equip">
                      <strong>{aiTarget.name}</strong>
                      <small>{aiTarget.serial_number}</small>
                    </div>
                    <p className="eqm-maint-ai-card__reason">
                      Sức khỏe hiện tại: <strong style={{ color: getHealthColor(aiTarget.condition_score || 0) }}>{aiTarget.condition_score || 0}%</strong> — {getHealthLabel(aiTarget.condition_score || 0)}.
                      {(aiTarget.condition_score || 100) < 60 ? ' Đề xuất bảo dưỡng ngay để đảm bảo sẵn sàng chiến đấu.' : ' Tình trạng tốt, tiếp tục theo dõi.'}
                    </p>
                    <button className="eqm-btn eqm-btn--sm eqm-btn--accent" onClick={() => openAddMaintenance(aiTarget)}>
                      {Icons.zap} Thao Đề Xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {maintTab === 'queue' && renderQueueTab()}
        {maintTab === 'history' && renderCalendarTab()}

        {/* Bottom AI Banner */}
        <div className="eqm-maint-ai-banner">
          <div className="eqm-maint-ai-banner__icon">{Icons.ai}</div>
          <div className="eqm-maint-ai-banner__content">
            <h4>AI Phân Tích Bảo Dưỡng</h4>
            <p>Hệ thống AI đang theo dõi {equipment.length} trang bị. {stats.needsMaintenance > 0 ? `Có ${stats.needsMaintenance} trang bị cần bảo dưỡng sớm.` : 'Tất cả trang bị đang trong tình trạng tốt.'} Tỷ lệ sẵn sàng chiến đấu: {stats.total > 0 ? Math.round((stats.ready / stats.total) * 100) : 0}%</p>
          </div>
          <button className="eqm-btn eqm-btn--primary" onClick={() => setActiveSection('ai')}>
            {Icons.ai} Xem Phân Tích
          </button>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER HISTORY
  // ==========================================
  const renderHistory = () => {
    const historyPageSize = 8;
    const focusHistoryEntry = (entry) => {
      if (!entry) return;
      openHistoryDetail(entry, historyTab);
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          const detailPanel = document.querySelector('.eqm-history-v2__journal');
          if (detailPanel && typeof detailPanel.scrollIntoView === 'function') {
            detailPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      }
    };
    const tabRows = historyTab === 'maintenance'
      ? historyMaintenanceRows
      : historyTab === 'usage'
        ? historyUsageRows
        : historyMovementRows;

    const unitOptions = [...new Set(tabRows
      .map((item) => historyTab === 'usage'
        ? (item.unit_name || item.used_by_unit || item.equipment?.managing_unit)
        : historyTab === 'maintenance'
          ? (item.performed_by_unit || item.managing_unit || item.equipment?.managing_unit)
          : [item.from_unit, item.to_unit])
      .flat()
      .filter(Boolean))];

    const sessionOptions = historyTab === 'usage'
      ? [...new Set(tabRows
        .map((item) => ({
          session_id: item.training_session_id || item.session?.session_id || '',
          session_name: item.training_session_name || item.session?.title || ''
        }))
        .filter((item) => item.session_id && item.session_name)
        .map((item) => `${item.session_id}|||${item.session_name}`))]
        .map((value) => {
          const [session_id, session_name] = String(value).split('|||');
          return { session_id, session_name };
        })
      : [];

    const typeOptions = historyTab === 'maintenance'
      ? [...new Set(tabRows.map((item) => item.maintenance_type).filter(Boolean))]
      : historyTab === 'usage'
        ? [...new Set(tabRows.map((item) => item.category || item.equipment?.category).filter(Boolean))]
        : [...new Set(tabRows.map((item) => item.status_label || MOVEMENT_STATUS_LABELS[normalizeMovementStatusKey(item.status)]).filter(Boolean))];

    const resultOptions = historyTab === 'maintenance'
      ? [...new Set(tabRows.map((item) => item.result_label || item.result).filter(Boolean))]
      : historyTab === 'usage'
        ? [...new Set(tabRows.map((item) => item.condition_status_label || item.result).filter(Boolean))]
        : [...new Set(tabRows.map((item) => item.handover_receive_display).filter(Boolean))];

    const filteredRows = tabRows.filter((item) => {
      const q = String(historySearch || '').trim().toLowerCase();
      if (q) {
        const haystack = historyTab === 'maintenance'
          ? [
            item.equipment?.name,
            item.equipment?.serial_number,
            item.equipment?.equipment_id,
            item.maintenance_type,
            item.technician,
            item.content,
            item.note,
            item.result,
            item.performed_by_unit,
            item.equipment?.managing_unit
          ]
          : historyTab === 'usage'
            ? [
              item.equipment_name || item.equipment?.name,
              item.serial_number || item.equipment?.serial_number,
              item.equipment_id || item.equipment?.equipment_id,
              item.training_session_name || item.session?.title,
              item.training_topic,
              item.responsible_person || item.used_by,
              item.unit_name || item.used_by_unit,
              item.purpose,
              item.note,
              item.location,
              item.category || item.equipment?.category
            ]
            : [
              item.equipment_name,
              item.serial_number,
              item.equipment_id,
              item.status_label,
              item.from_display,
              item.to_display,
              item.reason,
              item.handover_by,
              item.received_by,
              item.requested_by,
              item.approved_by,
              item.note
            ];
        const merged = haystack.map((v) => String(v || '').toLowerCase()).join(' ');
        if (!merged.includes(q)) return false;
      }

      if (historyFilterUnit) {
        const unit = historyTab === 'usage'
          ? (item.unit_name || item.used_by_unit || item.equipment?.managing_unit)
          : historyTab === 'maintenance'
            ? (item.performed_by_unit || item.managing_unit || item.equipment?.managing_unit)
            : [item.from_unit, item.to_unit].filter(Boolean);
        if (historyTab === 'movement') {
          if (!unit.includes(historyFilterUnit)) return false;
        } else if (String(unit || '') !== historyFilterUnit) return false;
      }

      if (historyFilterType) {
        if (historyTab === 'maintenance' && String(item.maintenance_type || '') !== historyFilterType) return false;
        if (historyTab === 'usage' && String(item.category || item.equipment?.category || '') !== historyFilterType) return false;
        if (historyTab === 'movement' && String(item.status_label || MOVEMENT_STATUS_LABELS[normalizeMovementStatusKey(item.status)] || '') !== historyFilterType) return false;
      }

      if (historyTab === 'usage' && historyFilterSession) {
        const currentSessionId = String(item.training_session_id || item.session?.session_id || '');
        if (currentSessionId !== historyFilterSession) return false;
      }

      if (historyFilterResult) {
        const currentResult = historyTab === 'maintenance'
          ? String(item.result_label || item.result || '')
          : historyTab === 'usage'
            ? String(item.condition_status_label || item.result || '')
          : String(item.handover_receive_display || '');
        if (currentResult !== historyFilterResult) return false;
      }

      if ((historyTab === 'maintenance' || historyTab === 'usage' || historyTab === 'movement') && (historyFromDate || historyToDate)) {
        const completedDate = historyTab === 'maintenance'
          ? String(item.completed_date || item.completed_at || item.maintenance_date || '').slice(0, 10)
          : historyTab === 'usage'
            ? String(item.usage_date || item.used_at || '').slice(0, 10)
            : String(item.completed_at || item.received_at || item.shipped_at || item.requested_at || '').slice(0, 10);
        if (historyFromDate && completedDate && completedDate < historyFromDate) return false;
        if (historyToDate && completedDate && completedDate > historyToDate) return false;
      }

      return true;
    });

    const histTotalPages = Math.ceil(filteredRows.length / historyPageSize) || 1;
    const histStart = (historyPage - 1) * historyPageSize;
    const histPageItems = filteredRows.slice(histStart, histStart + historyPageSize);

    const previewEntry = selectedHistoryEntry
      && filteredRows.some((item) => item.history_id === selectedHistoryEntry.history_id)
      ? selectedHistoryEntry
      : null;

    const detailRecordCode = historyTab === 'maintenance'
      ? (previewEntry?.record_id || previewEntry?.history_id || '')
      : historyTab === 'usage'
        ? (previewEntry?.record_id || previewEntry?.usage_id || previewEntry?.history_id || '')
        : (previewEntry?.movement_id || previewEntry?.history_id || '');

    const handleCopyHistoryCode = async () => {
      if (!detailRecordCode) {
        showToast('Không có mã bản ghi để sao chép', 'error');
        return;
      }
      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(detailRecordCode);
          showToast('Đã sao chép mã bản ghi', 'success');
          return;
        }
      } catch (_error) {
      }
      showToast('Không thể sao chép mã bản ghi trên trình duyệt hiện tại', 'error');
    };

    const handleDeleteHistoryFromDetail = () => {
      if (!previewEntry) return;
      if (historyTab === 'maintenance') {
        handleSoftDeleteMaintenanceHistory(previewEntry);
        return;
      }
      if (historyTab === 'usage') {
        handleDeleteUsageHistory(previewEntry);
        return;
      }

      const movementId = String(previewEntry.movement_id || '').trim();
      if (!movementId) {
        showToast('Không tìm thấy mã phiếu điều chuyển để xóa', 'error');
        return;
      }

      setConfirmDialog({
        show: true,
        message: `Xác nhận xóa phiếu điều chuyển ${movementId}?`,
        onConfirm: async () => {
          try {
            await api.equipment.deleteMovement(movementId);
            await fetchData();
            setSelectedHistoryEntry((prev) => (prev?.movement_id === movementId ? null : prev));
            showToast('Đã xóa phiếu điều chuyển', 'success');
          } catch (error) {
            showToast(error?.message || 'Không thể xóa phiếu điều chuyển', 'error');
          }
          setConfirmDialog({ show: false, message: '', onConfirm: null });
        }
      });
    };

    const exportHistory = (excel = false) => {
      let headers = [];
      let rows = [];

      if (historyTab === 'maintenance') {
        headers = [
          'Thời gian hoàn tất',
          'Trang bị',
          'Serial',
          'Loại bảo dưỡng',
          'Kỹ thuật viên',
          'Nội dung',
          'Ghi chú',
          'Chi phí dự kiến',
          'Chi phí vật tư',
          'Chi phí nhân công',
          'Chi phí phát sinh khác',
          'Tổng chi phí thực tế',
          'Nguồn tổng thực tế',
          'Kết quả',
          'Sức khỏe sau BD',
          'Đơn vị thực hiện'
        ];
        rows = filteredRows.map((item) => [
          formatDate(item.completed_at),
          item.equipment?.name || '--',
          item.equipment?.serial_number || '--',
          item.maintenance_type || '--',
          item.technician || '--',
          item.content || '--',
          item.note || '--',
          item.estimated_cost ?? '--',
          item.cost_material ?? '--',
          item.cost_labor ?? '--',
          item.cost_other ?? '--',
          item.actual_cost ?? item.cost ?? '--',
          item.actual_cost_source || '--',
          item.result_label || item.result || '--',
          item.condition_score_after ?? item.health_after ?? '--',
          item.performed_by_unit || item.managing_unit || item.equipment?.managing_unit || '--'
        ]);
      } else if (historyTab === 'usage') {
        headers = [
          'Thời gian',
          'Trang bị',
          'Serial',
          'Loại trang bị',
          'Buổi huấn luyện',
          'Chủ đề huấn luyện',
          'Đơn vị sử dụng',
          'Người phụ trách',
          'Số lượng',
          'Thời lượng',
          'Mục đích',
          'Địa điểm',
          'Tình trạng trước',
          'Tình trạng sau',
          'Hao mòn phát sinh',
          'Ghi chú'
        ];
        rows = filteredRows.map((item) => [
          formatDate(item.used_at || item.usage_date),
          item.equipment_name || item.equipment?.name || '--',
          item.serial_number || item.equipment?.serial_number || '--',
          item.category || item.equipment?.category || '--',
          item.training_session_name || item.session?.title || '--',
          item.training_topic || '--',
          item.unit_name || item.used_by_unit || '--',
          item.responsible_person || item.used_by || '--',
          item.quantity_used ?? 0,
          formatUsageDuration(item.duration_hours),
          item.purpose || '--',
          item.location || '--',
          item.condition_before != null ? `${item.condition_before}%` : '--',
          item.condition_after != null ? `${item.condition_after}%` : '--',
          item.wear_delta != null ? `${item.wear_delta}%` : '--',
          item.note || '--'
        ]);
      } else {
        headers = ['Thời gian', 'Mã điều chuyển', 'Trang bị', 'Serial', 'Số lượng', 'Từ', 'Đến', 'Lý do', 'Người bàn giao / nhận', 'Trạng thái'];
        rows = filteredRows.map((item) => [
          formatDate(item.completed_at || item.received_at || item.shipped_at || item.requested_at),
          item.movement_id || '--',
          item.equipment_name || item.equipment?.name || '--',
          item.serial_number || item.equipment?.serial_number || '--',
          item.quantity ?? 0,
          item.from_display || '--',
          item.to_display || '--',
          item.reason || '--',
          item.handover_receive_display || '--',
          item.status_label || MOVEMENT_STATUS_LABELS[normalizeMovementStatusKey(item.status)] || '--'
        ]);
      }

      const fileDate = new Date().toISOString().slice(0, 10);
      const filePrefix = historyTab === 'maintenance'
        ? `lich-su-bao-duong-${fileDate}`
        : historyTab === 'usage'
          ? `lich-su-su-dung-${fileDate}`
          : `lich-su-di-chuyen-${fileDate}`;

      if (excel) exportRowsAsExcel(headers, rows, filePrefix);
      else exportRowsAsCsv(headers, rows, filePrefix);
    };

    return (
      <div className="eqm-history-v2">
        <div className="eqm-history-v2__tabs">
          <button className={`eqm-history-v2__tab ${historyTab === 'maintenance' ? 'eqm-history-v2__tab--active' : ''}`} onClick={() => { setHistoryTab('maintenance'); setHistoryPage(1); setHistorySearch(''); setHistoryFilterUnit(''); setHistoryFilterType(''); setHistoryFilterSession(''); setHistoryFilterResult(''); setHistoryFromDate(''); setHistoryToDate(''); setHistoryDetailError(''); setSelectedHistoryEntry(null); }}>
            {Icons.maintenance} Lịch Sử Bảo Dưỡng
            <span className="eqm-maint-tab__count">{historyMaintenanceRows.length}</span>
          </button>
          <button className={`eqm-history-v2__tab ${historyTab === 'usage' ? 'eqm-history-v2__tab--active' : ''}`} onClick={() => { setHistoryTab('usage'); setHistoryPage(1); setHistorySearch(''); setHistoryFilterUnit(''); setHistoryFilterType(''); setHistoryFilterSession(''); setHistoryFilterResult(''); setHistoryFromDate(''); setHistoryToDate(''); setHistoryDetailError(''); setSelectedHistoryEntry(null); }}>
            {Icons.activity} Lịch Sử Sử Dụng
            <span className="eqm-maint-tab__count">{historyUsageRows.length}</span>
          </button>
          <button className={`eqm-history-v2__tab ${historyTab === 'movement' ? 'eqm-history-v2__tab--active' : ''}`} onClick={() => { setHistoryTab('movement'); setHistoryPage(1); setHistorySearch(''); setHistoryFilterUnit(''); setHistoryFilterType(''); setHistoryFilterSession(''); setHistoryFilterResult(''); setHistoryFromDate(''); setHistoryToDate(''); setHistoryDetailError(''); setSelectedHistoryEntry(null); }}>
            {Icons.list} Lịch Sử Di Chuyển
            <span className="eqm-maint-tab__count">{historyMovementRows.length}</span>
          </button>
        </div>

        <div className="eqm-maint-toolbar">
          <div className="eqm-maint-toolbar__search">
            {Icons.search}
            <input
              type="text"
              placeholder={historyTab === 'maintenance'
                ? 'Tìm trang bị, serial, kỹ thuật viên, nội dung...'
                : historyTab === 'usage'
                  ? 'Tìm trang bị, serial, buổi huấn luyện, đơn vị, người phụ trách, mục đích...'
                  : 'Tìm mã lệnh, trang bị, đơn vị đi/đến, người bàn giao/nhận...'}
              value={historySearch}
              onChange={(e) => { setHistorySearch(e.target.value); setHistoryPage(1); }}
            />
          </div>
          <div className="eqm-maint-toolbar__actions">
            <button className={`eqm-btn eqm-btn--ghost eqm-btn--sm ${showHistoryFilters ? 'active' : ''}`} onClick={() => setShowHistoryFilters((v) => !v)}>{Icons.filter} Bộ lọc</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportHistory(false)}>{Icons.fileText} Xuất CSV</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => exportHistory(true)}>{Icons.download} Xuất Excel</button>
          </div>
        </div>

        {showHistoryFilters && (
          <div className="eqm-floating-filters">
            <div className="eqm-floating-filters__row">
              <div className="eqm-floating-filters__grid">
                <div className="eqm-history-v2__filter-group">
                  <label>{historyTab === 'maintenance' ? 'Đơn vị thực hiện' : historyTab === 'movement' ? 'Đơn vị đi / đến' : 'Đơn vị'}</label>
                  <div className="eqm-select-lookup">
                    <select className="eqm-select eqm-select--lookup" value={historyFilterUnit} onChange={(e) => { setHistoryFilterUnit(e.target.value); setHistoryPage(1); }}>
                      <option value="">{historyTab === 'maintenance' ? 'Tất cả đơn vị thực hiện' : historyTab === 'movement' ? 'Tất cả đơn vị đi/đến' : 'Tất cả đơn vị'}</option>
                      {unitOptions.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                    </select>
                    <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                  </div>
                </div>
                <div className="eqm-history-v2__filter-group">
                  <label>{historyTab === 'maintenance' ? 'Loại bảo dưỡng' : historyTab === 'usage' ? 'Loại trang bị' : 'Trạng thái luồng'}</label>
                  <div className="eqm-select-lookup">
                    <select className="eqm-select eqm-select--lookup" value={historyFilterType} onChange={(e) => { setHistoryFilterType(e.target.value); setHistoryPage(1); }}>
                      <option value="">Tất cả</option>
                      {typeOptions.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                    <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                  </div>
                </div>
                {historyTab === 'usage' && (
                  <div className="eqm-history-v2__filter-group">
                    <label>Buổi huấn luyện</label>
                    <div className="eqm-select-lookup">
                      <select className="eqm-select eqm-select--lookup" value={historyFilterSession} onChange={(e) => { setHistoryFilterSession(e.target.value); setHistoryPage(1); }}>
                        <option value="">Tất cả buổi huấn luyện</option>
                        {sessionOptions.map((session) => (
                          <option key={session.session_id} value={session.session_id}>{session.session_name}</option>
                        ))}
                      </select>
                      <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                    </div>
                  </div>
                )}
                <div className="eqm-history-v2__filter-group">
                  <label>{historyTab === 'movement' ? 'Người bàn giao / nhận' : 'Kết quả'}</label>
                  <div className="eqm-select-lookup">
                    <select className="eqm-select eqm-select--lookup" value={historyFilterResult} onChange={(e) => { setHistoryFilterResult(e.target.value); setHistoryPage(1); }}>
                      <option value="">Tất cả</option>
                      {resultOptions.map((result) => <option key={result} value={result}>{result}</option>)}
                    </select>
                    <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                  </div>
                </div>
                {(historyTab === 'maintenance' || historyTab === 'usage' || historyTab === 'movement') && (
                  <>
                    <div className="eqm-history-v2__filter-group">
                      <label>{historyTab === 'maintenance' ? 'Từ ngày hoàn tất' : historyTab === 'usage' ? 'Từ ngày sử dụng' : 'Từ ngày tạo/yêu cầu'}</label>
                      <ViDatePicker value={historyFromDate} onChange={(e) => { setHistoryFromDate(e.target.value); setHistoryPage(1); }} />
                    </div>
                    <div className="eqm-history-v2__filter-group">
                      <label>{historyTab === 'maintenance' ? 'Đến ngày hoàn tất' : historyTab === 'usage' ? 'Đến ngày sử dụng' : 'Đến ngày tạo/yêu cầu'}</label>
                      <ViDatePicker value={historyToDate} onChange={(e) => { setHistoryToDate(e.target.value); setHistoryPage(1); }} />
                    </div>
                  </>
                )}
              </div>
              <div className="eqm-floating-filters__actions">
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => { setHistoryFilterUnit(''); setHistoryFilterType(''); setHistoryFilterSession(''); setHistoryFilterResult(''); setHistoryFromDate(''); setHistoryToDate(''); setHistoryPage(1); }}>
                  {Icons.refresh} Đặt lại
                </button>
                <button className="eqm-btn eqm-btn--primary eqm-btn--sm" onClick={() => setShowHistoryFilters(false)}>
                  {Icons.check} Áp dụng
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="eqm-history-v2__body">
          <div className="eqm-history-v2__main">
            <div className="eqm-table-container eqm-table-container--scroll">
              <table className="eqm-table eqm-table--nowrap">
                <thead>
                  {historyTab === 'maintenance' && (
                    <tr>
                      <th>Hoàn tất</th>
                      <th>Trang bị</th>
                      <th>Loại bảo dưỡng</th>
                      <th>Kỹ thuật viên</th>
                      <th>Kết quả</th>
                      <th>Chi phí</th>
                      <th>Đơn vị</th>
                      <th>Thao tác</th>
                    </tr>
                  )}
                  {historyTab === 'usage' && (
                    <tr>
                      <th>Thời gian</th>
                      <th>Trang bị</th>
                      <th>Buổi huấn luyện</th>
                      <th>Đơn vị / Người dùng</th>
                      <th>Số lượng</th>
                      <th>Thời lượng</th>
                      <th>Địa điểm</th>
                      <th>Tình trạng sau sử dụng</th>
                      <th>Thao tác</th>
                    </tr>
                  )}
                  {historyTab === 'movement' && (
                    <tr>
                      <th>Hoàn tất</th>
                      <th>Trang bị</th>
                      <th>Số lượng</th>
                      <th>Từ</th>
                      <th>Đến</th>
                      <th>Lý do</th>
                      <th>Người bàn giao / nhận</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {histPageItems.map((item) => {
                    const catInfo = CATEGORIES.find((c) => c.value === item.equipment?.category);
                    const isSelected = selectedHistoryEntry?.history_id === item.history_id;
                    return (
                      <tr key={item.history_id} style={{ backgroundColor: isSelected ? 'rgba(46, 125, 50, 0.06)' : undefined }}>
                        {historyTab === 'maintenance' && (
                          <>
                            <td>{formatMaintenanceCompletedLabel(item)}</td>
                            <td>
                              <div className="eqm-history-v2__equip">
                                <div className="eqm-history-v2__equip-icon" style={{ backgroundColor: (catInfo?.color || '#6b7280') + '15', color: catInfo?.color || '#6b7280' }}>
                                  {catInfo?.icon || Icons.box}
                                </div>
                                <div>
                                  <strong>{item.equipment?.name || '--'}</strong>
                                  <small>{item.equipment?.serial_number || '--'}</small>
                                </div>
                              </div>
                            </td>
                            <td>{item.maintenance_type || '--'}</td>
                            <td>{item.technician || '--'}</td>
                            <td>
                              <span className={`eqm-history-v2__result ${String(item.result_label || item.result || '').toLowerCase().includes('xử lý') ? 'eqm-history-v2__result--fail' : 'eqm-history-v2__result--ok'}`}>
                                {String(item.result_label || item.result || '').toLowerCase().includes('xử lý') ? Icons.alertTriangle : Icons.checkCircle}
                                {item.result_label || item.result || 'Đã hoàn tất'}
                              </span>
                            </td>
                            <td>{item.actual_cost != null ? Number(item.actual_cost).toLocaleString('vi-VN') : (item.cost != null ? Number(item.cost).toLocaleString('vi-VN') : '--')}</td>
                            <td>{item.performed_by_unit || item.managing_unit || item.equipment?.managing_unit || '--'}</td>
                            <td>
                              <div className="eqm-history-v2__row-actions">
                                <button
                                  className="eqm-btn eqm-btn--ghost eqm-btn--sm"
                                  onClick={(event) => { event.stopPropagation(); focusHistoryEntry(item); }}
                                >
                                  {Icons.eye} Xem
                                </button>
                                <button
                                  className="eqm-btn eqm-btn--danger eqm-btn--sm"
                                  onClick={(event) => { event.stopPropagation(); handleSoftDeleteMaintenanceHistory(item); }}
                                >
                                  {Icons.trash} Xóa
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                        {historyTab === 'usage' && (
                          <>
                            <td>{formatDate(item.used_at || item.usage_date)}</td>
                            <td>
                              <div className="eqm-history-v2__equip">
                                <div className="eqm-history-v2__equip-icon" style={{ backgroundColor: (catInfo?.color || '#6b7280') + '15', color: catInfo?.color || '#6b7280' }}>
                                  {catInfo?.icon || Icons.box}
                                </div>
                                <div>
                                  <strong>{item.equipment_name || item.equipment?.name || '--'}</strong>
                                  <small>{item.serial_number || item.equipment?.serial_number || '--'}</small>
                                </div>
                              </div>
                            </td>
                            <td>{item.training_session_name || item.session?.title || '--'}</td>
                            <td>{item.unit_name || item.used_by_unit || item.responsible_person || item.used_by || '--'}</td>
                            <td>{item.quantity_used ?? 0}</td>
                            <td>{formatUsageDuration(item.duration_hours)}</td>
                            <td>{item.location || '--'}</td>
                            <td>
                              {(() => {
                                const conditionMeta = getUsageConditionMeta(item.condition_status_label || item.result, item.condition_after, item.wear_delta);
                                return (
                                  <span className={`eqm-history-v2__result ${conditionMeta.tone === 'fail' ? 'eqm-history-v2__result--fail' : conditionMeta.tone === 'warn' ? 'eqm-history-v2__result--warn' : 'eqm-history-v2__result--ok'}`}>
                                    {conditionMeta.tone === 'fail' ? Icons.alertTriangle : conditionMeta.tone === 'warn' ? Icons.activity : Icons.checkCircle}
                                    {conditionMeta.label}
                                  </span>
                                );
                              })()}
                            </td>
                            <td>
                              <div className="eqm-history-v2__row-actions">
                                <button
                                  className="eqm-btn eqm-btn--ghost eqm-btn--sm"
                                  onClick={(event) => { event.stopPropagation(); focusHistoryEntry(item); }}
                                >
                                  {Icons.eye} Xem
                                </button>
                                <button
                                  className="eqm-btn eqm-btn--danger eqm-btn--sm"
                                  onClick={(event) => { event.stopPropagation(); handleDeleteUsageHistory(item); }}
                                >
                                  {Icons.trash} Xóa
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                        {historyTab === 'movement' && (
                          <>
                            <td>{formatDate(item.completed_at || item.received_at || item.shipped_at || item.requested_at)}</td>
                            <td>
                              <div className="eqm-history-v2__equip">
                                <div className="eqm-history-v2__equip-icon" style={{ backgroundColor: (catInfo?.color || '#6b7280') + '15', color: catInfo?.color || '#6b7280' }}>
                                  {catInfo?.icon || Icons.box}
                                </div>
                                <div>
                                  <strong>{item.equipment_name || item.equipment?.name || '--'}</strong>
                                  <small>{item.serial_number || item.equipment?.serial_number || '--'}</small>
                                </div>
                              </div>
                            </td>
                            <td>{item.quantity ?? 0}</td>
                            <td>{item.from_display || '--'}</td>
                            <td>{item.to_display || '--'}</td>
                            <td>{item.reason || '--'}</td>
                            <td>{item.handover_receive_display || '--'}</td>
                            <td>
                              {(() => {
                                const statusMeta = getMovementStatusMeta(item.status);
                                return (
                                  <span className={`eqm-history-v2__result ${statusMeta.tone === 'fail' ? 'eqm-history-v2__result--fail' : statusMeta.tone === 'warn' ? 'eqm-history-v2__result--warn' : 'eqm-history-v2__result--ok'}`}>
                                    {statusMeta.icon}
                                    {item.status_label || statusMeta.label}
                                  </span>
                                );
                              })()}
                            </td>
                            <td>
                              <div className="eqm-history-v2__row-actions">
                                <button
                                  className="eqm-btn eqm-btn--ghost eqm-btn--sm"
                                  onClick={(event) => { event.stopPropagation(); focusHistoryEntry(item); }}
                                >
                                  {Icons.eye} Xem
                                </button>
                                <button
                                  className="eqm-btn eqm-btn--danger eqm-btn--sm"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleDeleteMovementHistory(item);
                                  }}
                                >
                                  {Icons.trash} Xóa
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {historyLoading && (
                <div className="eqm-empty-state">
                  <div className="eqm-empty-state__icon">{Icons.clock}</div>
                  <p>Đang tải dữ liệu lịch sử...</p>
                </div>
              )}

              {!historyLoading && histPageItems.length === 0 && (
                <div className="eqm-empty-state">
                  <div className="eqm-empty-state__icon">{historyTab === 'maintenance' ? Icons.history : historyTab === 'usage' ? Icons.activity : Icons.list}</div>
                  <p>
                    {historyTab === 'maintenance'
                      ? 'Chưa có lịch sử bảo dưỡng hoàn tất từ luồng bảo dưỡng.'
                      : historyTab === 'usage'
                        ? 'Chưa có lịch sử sử dụng trang bị phát sinh từ các buổi huấn luyện.'
                        : 'Chưa có lệnh điều chuyển nào. Hãy tạo phiếu từ Kho trang bị để bắt đầu quy trình phê duyệt và bàn giao.'}
                  </p>
                </div>
              )}
            </div>

            {histTotalPages > 1 && (
              <div className="eqm-history-v2__pagination">
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" disabled={historyPage <= 1} onClick={() => setHistoryPage((p) => p - 1)}>{Icons.chevronLeft}</button>
                {Array.from({ length: histTotalPages }, (_, i) => i + 1).map((p) => (
                  <button key={p} className={`eqm-btn eqm-btn--sm ${p === historyPage ? 'eqm-btn--primary' : 'eqm-btn--ghost'}`} onClick={() => setHistoryPage(p)}>{p}</button>
                ))}
                <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" disabled={historyPage >= histTotalPages} onClick={() => setHistoryPage((p) => p + 1)}>{Icons.chevronRight}</button>
              </div>
            )}
          </div>

          <div className="eqm-history-v2__sidebar">
            <div className="eqm-history-v2__journal">
              <div className="eqm-history-v2__journal-header">
                <h4>{Icons.clipboard} Chi Tiết Bản Ghi</h4>
                {previewEntry && (
                  <div className="eqm-history-v2__row-actions">
                    <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => setSelectedHistoryEntry(null)}>
                      {Icons.x} Đóng
                    </button>
                    <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => window.print()}>
                      {Icons.fileText} In
                    </button>
                    <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={handleCopyHistoryCode}>
                      {Icons.tag} Sao chép mã
                    </button>
                    <button className="eqm-btn eqm-btn--danger eqm-btn--sm" onClick={handleDeleteHistoryFromDetail}>
                      {Icons.trash} Xóa
                    </button>
                  </div>
                )}
              </div>
              {historyDetailLoading && (historyTab === 'maintenance' || historyTab === 'usage') && (
                <div className="eqm-empty-state">
                  <div className="eqm-empty-state__icon">{Icons.clock}</div>
                  <p>Đang tải chi tiết bản ghi...</p>
                </div>
              )}
              {!historyDetailLoading && historyDetailError && (
                <div className="eqm-empty-state">
                  <div className="eqm-empty-state__icon">{Icons.alertTriangle}</div>
                  <p>{historyDetailError}</p>
                </div>
              )}
              {!previewEntry && (
                <div className="eqm-empty-state">
                  <div className="eqm-empty-state__icon">{Icons.eye}</div>
                  <p>Chọn một bản ghi để xem chi tiết</p>
                </div>
              )}

              {previewEntry && (
                <div className="eqm-history-v2__timeline">
                  <div className="eqm-history-v2__timeline-item">
                    <div className="eqm-history-v2__timeline-content" style={{ width: '100%' }}>
                      <div className="eqm-history-v2__timeline-date">
                        {historyTab === 'maintenance'
                          ? formatMaintenanceCompletedLabel(previewEntry)
                          : formatDate(previewEntry.completed_at || previewEntry.used_at || previewEntry.moved_at)}
                      </div>
                      {historyTab === 'maintenance' && (
                        <div className="eqm-history-v2__detail-card" style={{ cursor: 'default' }}>
                          <div className="eqm-history-v2__detail-header">
                            <div>
                              <h5>{previewEntry.equipment?.name || previewEntry.name || 'Trang bị'}</h5>
                              <p>{previewEntry.equipment?.serial_number || previewEntry.serial_number || '--'}</p>
                            </div>
                            <div className="eqm-history-v2__detail-badges">
                              <span className="eqm-history-v2__tag eqm-history-v2__tag--type">{previewEntry.maintenance_type || '--'}</span>
                              <span className={`eqm-history-v2__tag ${String(previewEntry.result_label || previewEntry.result || '').toLowerCase().includes('xử lý') ? 'eqm-history-v2__tag--warn' : 'eqm-history-v2__tag--ok'}`}>
                                {previewEntry.result_label || previewEntry.result || 'Đã hoàn tất'}
                              </span>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Thông tin trang bị</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Tên trang bị</span><strong>{previewEntry.equipment?.name || previewEntry.name || '--'}</strong></div>
                              <div><span>Serial / mã trang bị</span><strong>{previewEntry.equipment?.serial_number || previewEntry.serial_number || '--'} / {previewEntry.equipment_id || previewEntry.equipment?.equipment_id || '--'}</strong></div>
                              <div><span>Mã bản ghi</span><strong>{previewEntry.record_id || previewEntry.history_id || '--'}</strong></div>
                              <div><span>Đơn vị quản lý</span><strong>{previewEntry.managing_unit || previewEntry.equipment?.managing_unit || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Thông tin bảo dưỡng</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Loại bảo dưỡng</span><strong>{previewEntry.maintenance_type || '--'}</strong></div>
                              <div><span>Kỹ thuật viên</span><strong>{previewEntry.technician || '--'}</strong></div>
                              <div><span>Đơn vị thực hiện</span><strong>{previewEntry.performed_by_unit || '--'}</strong></div>
                              <div><span>Người hoàn tất</span><strong>{previewEntry.completed_by || '--'}</strong></div>
                              <div><span>Ngày bắt đầu</span><strong>{previewEntry.started_at ? formatDate(previewEntry.started_at) : '--'}</strong></div>
                              <div><span>Ngày hoàn tất</span><strong>{formatMaintenanceCompletedLabel(previewEntry)}</strong></div>
                            </div>
                            <div className="eqm-history-v2__text-block">
                              <span>Nội dung bảo dưỡng</span>
                              <p>{previewEntry.content || '--'}</p>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Kết quả sau bảo dưỡng</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Kết quả</span><strong>{previewEntry.result_label || previewEntry.result || '--'}</strong></div>
                              <div><span>Trạng thái sau bảo dưỡng</span><strong>{previewEntry.status_after || '--'}</strong></div>
                              <div><span>Sức khỏe sau bảo dưỡng</span><strong className="eqm-history-v2__value-highlight">{previewEntry.condition_score_after != null ? `${previewEntry.condition_score_after}%` : '--'}</strong></div>
                              <div><span>Lần bảo dưỡng tiếp theo</span><strong className="eqm-history-v2__value-highlight">{previewEntry.next_due_date ? formatDate(previewEntry.next_due_date) : '--'}</strong></div>
                              <div><span>Nguồn tạo bản ghi</span><strong>{previewEntry.source_label || previewEntry.source || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Chi phí</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Chi phí dự kiến</span><strong>{previewEntry.estimated_cost != null ? `${Number(previewEntry.estimated_cost).toLocaleString('vi-VN')} VNĐ` : '--'}</strong></div>
                              <div><span>Chi phí vật tư</span><strong>{previewEntry.cost_material != null ? `${Number(previewEntry.cost_material).toLocaleString('vi-VN')} VNĐ` : '--'}</strong></div>
                              <div><span>Chi phí nhân công</span><strong>{previewEntry.cost_labor != null ? `${Number(previewEntry.cost_labor).toLocaleString('vi-VN')} VNĐ` : '--'}</strong></div>
                              <div><span>Chi phí phát sinh khác</span><strong>{previewEntry.cost_other != null ? `${Number(previewEntry.cost_other).toLocaleString('vi-VN')} VNĐ` : '--'}</strong></div>
                              <div><span>Tổng chi phí thực tế</span><strong>{previewEntry.actual_cost != null ? `${Number(previewEntry.actual_cost).toLocaleString('vi-VN')} VNĐ` : (previewEntry.cost != null ? `${Number(previewEntry.cost).toLocaleString('vi-VN')} VNĐ` : '--')}</strong></div>
                              <div><span>Nguồn tổng thực tế</span><strong>{previewEntry.actual_cost_source || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Ghi chú</h6>
                            <div className="eqm-history-v2__text-block">
                              <span>Ghi chú</span>
                              <p>{previewEntry.note || 'Không có ghi chú bổ sung.'}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {historyTab === 'usage' && (
                        <div className="eqm-history-v2__detail-card" style={{ cursor: 'default' }}>
                          <div className="eqm-history-v2__detail-header">
                            <div>
                              <h5>{previewEntry.equipment_name || previewEntry.equipment?.name || 'Trang bị'}</h5>
                              <p>{previewEntry.serial_number || previewEntry.equipment?.serial_number || '--'}</p>
                            </div>
                            <div className="eqm-history-v2__detail-badges">
                              <span className="eqm-history-v2__tag eqm-history-v2__tag--type">{previewEntry.training_topic || 'Huấn luyện tổng hợp'}</span>
                              {(() => {
                                const conditionMeta = getUsageConditionMeta(previewEntry.condition_status_label || previewEntry.result, previewEntry.condition_after, previewEntry.wear_delta);
                                return (
                                  <span className={`eqm-history-v2__tag ${conditionMeta.tone === 'fail' ? 'eqm-history-v2__tag--warn' : conditionMeta.tone === 'warn' ? 'eqm-history-v2__tag--type' : 'eqm-history-v2__tag--ok'}`}>
                                    {conditionMeta.label}
                                  </span>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Thông tin trang bị</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Tên trang bị</span><strong>{previewEntry.equipment_name || previewEntry.equipment?.name || '--'}</strong></div>
                              <div><span>Serial / mã trang bị</span><strong>{previewEntry.serial_number || previewEntry.equipment?.serial_number || '--'} / {previewEntry.equipment_id || previewEntry.equipment?.equipment_id || '--'}</strong></div>
                              <div><span>Mã bản ghi</span><strong>{previewEntry.record_id || previewEntry.usage_id || previewEntry.history_id || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Thông tin buổi huấn luyện</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Buổi huấn luyện</span><strong>{previewEntry.training_session_name || previewEntry.session?.title || '--'}</strong></div>
                              <div><span>Chủ đề huấn luyện</span><strong>{previewEntry.training_topic || '--'}</strong></div>
                              <div><span>Đơn vị sử dụng</span><strong>{previewEntry.unit_name || previewEntry.used_by_unit || '--'}</strong></div>
                              <div><span>Người phụ trách</span><strong>{previewEntry.responsible_person || previewEntry.used_by || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Thông tin sử dụng</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Số lượng sử dụng</span><strong>{previewEntry.quantity_used ?? 0}</strong></div>
                              <div><span>Thời gian sử dụng</span><strong>{formatDate(previewEntry.used_at || previewEntry.usage_date)}</strong></div>
                              <div><span>Thời lượng</span><strong>{formatUsageDuration(previewEntry.duration_hours)}</strong></div>
                              <div><span>Địa điểm</span><strong>{previewEntry.location || '--'}</strong></div>
                              <div><span>Mục đích sử dụng</span><strong>{previewEntry.purpose || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Tình trạng sau sử dụng</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Tình trạng trước sử dụng</span><strong>{previewEntry.condition_before != null ? `${previewEntry.condition_before}%` : 'Chưa ghi nhận'}</strong></div>
                              <div><span>Tình trạng sau sử dụng</span><strong>{previewEntry.condition_after != null ? `${previewEntry.condition_after}%` : 'Chưa ghi nhận'}</strong></div>
                              <div><span>Hao mòn phát sinh</span><strong>{previewEntry.wear_delta != null ? `${previewEntry.wear_delta}%` : 'Chưa ghi nhận'}</strong></div>
                              <div><span>Đánh giá nhanh</span><strong>{getUsageConditionMeta(previewEntry.condition_status_label || previewEntry.result, previewEntry.condition_after, previewEntry.wear_delta).label}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Ghi chú</h6>
                            <div className="eqm-history-v2__text-block">
                              <span>Ghi chú sử dụng</span>
                              <p>{previewEntry.note || 'Không có ghi chú bổ sung.'}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {historyTab === 'movement' && (
                        <div className="eqm-history-v2__detail-card" style={{ cursor: 'default' }}>
                          <div className="eqm-history-v2__detail-header">
                            <div>
                              <h5>{previewEntry.equipment_name || previewEntry.equipment?.name || 'Trang bị'}</h5>
                              <p>{previewEntry.serial_number || previewEntry.equipment?.serial_number || '--'} · {previewEntry.movement_id || '--'}</p>
                            </div>
                            <div className="eqm-history-v2__detail-badges">
                              <span className="eqm-history-v2__tag eqm-history-v2__tag--type">SL: {previewEntry.quantity ?? 0}</span>
                              {(() => {
                                const statusMeta = getMovementStatusMeta(previewEntry.status);
                                return (
                                  <span className={`eqm-history-v2__tag ${statusMeta.tone === 'fail' ? 'eqm-history-v2__tag--warn' : statusMeta.tone === 'warn' ? 'eqm-history-v2__tag--type' : 'eqm-history-v2__tag--ok'}`}>
                                    {previewEntry.status_label || statusMeta.label}
                                  </span>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Thông tin điều chuyển</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Từ đơn vị / vị trí</span><strong>{previewEntry.from_display || '--'}</strong></div>
                              <div><span>Đến đơn vị / vị trí</span><strong>{previewEntry.to_display || '--'}</strong></div>
                              <div><span>Người yêu cầu</span><strong>{previewEntry.requested_by || '--'}</strong></div>
                              <div><span>Lý do</span><strong>{previewEntry.reason || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Tiến trình nghiệp vụ</h6>
                            <div className="eqm-history-v2__detail-grid">
                              <div><span>Yêu cầu</span><strong>{previewEntry.requested_at ? formatDateTime(previewEntry.requested_at) : '--'}</strong></div>
                              <div><span>Phê duyệt</span><strong>{previewEntry.approved_at ? `${formatDateTime(previewEntry.approved_at)} · ${previewEntry.approved_by || '--'}` : '--'}</strong></div>
                              <div><span>Bàn giao</span><strong>{previewEntry.shipped_at ? `${formatDateTime(previewEntry.shipped_at)} · ${previewEntry.handover_by || '--'}` : '--'}</strong></div>
                              <div><span>Nhận tại nơi đến</span><strong>{previewEntry.received_at ? `${formatDateTime(previewEntry.received_at)} · ${previewEntry.received_by || '--'}` : '--'}</strong></div>
                              <div><span>Hoàn tất</span><strong>{previewEntry.completed_at ? formatDateTime(previewEntry.completed_at) : '--'}</strong></div>
                              <div><span>Bàn giao / nhận</span><strong>{previewEntry.handover_receive_display || '--'}</strong></div>
                            </div>
                          </div>

                          <div className="eqm-history-v2__detail-block">
                            <h6>Ghi chú</h6>
                            <div className="eqm-history-v2__text-block">
                              <span>Ghi chú điều chuyển</span>
                              <p>{previewEntry.note || 'Không có ghi chú bổ sung.'}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <button className="eqm-btn eqm-btn--ghost eqm-history-v2__journal-btn" onClick={() => setActiveSection('inventory')}>
                {Icons.equipment} Quản Lý Trang Bị
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER AI
  // ==========================================
  const renderAI = () => {
    const now = new Date();
    const openDeepAnalysis = () => navigate('/admin/ai-maintenance/predict');
    const riskMeta = {
      critical: { label: 'Nguy cơ cao', badgeClass: 'eqm-ai-lite__badge--critical' },
      high: { label: 'Sắp bảo dưỡng', badgeClass: 'eqm-ai-lite__badge--high' },
      medium: { label: 'Theo dõi', badgeClass: 'eqm-ai-lite__badge--medium' },
      low: { label: 'Ổn định', badgeClass: 'eqm-ai-lite__badge--low' }
    };

    const equipWithRisk = equipment
      .map((equipmentItem) => {
        const health = Number(equipmentItem.condition_score || 0);
        const daysLeft = equipmentItem.next_maintenance_due
          ? Math.ceil((new Date(equipmentItem.next_maintenance_due) - now) / 864e5)
          : 999;
        const urgency = daysLeft < 0 ? 100 : daysLeft <= 7 ? 80 : daysLeft <= 14 ? 60 : daysLeft <= 30 ? 35 : 10;
        const usage = Math.min(Math.round((Number(equipmentItem.usage_hours || 0) / 5)), 100);
        const riskScore = Math.min(Math.round((100 - health) * 0.5 + urgency * 0.35 + usage * 0.15), 100);
        const riskLevel = riskScore >= 70 ? 'critical' : riskScore >= 45 ? 'high' : riskScore >= 25 ? 'medium' : 'low';
        return { ...equipmentItem, riskScore, riskLevel, daysLeft };
      })
      .sort((a, b) => b.riskScore - a.riskScore);

    const criticalCount = equipWithRisk.filter((item) => item.riskLevel === 'critical').length;
    const dueSoonCount = equipWithRisk.filter((item) => item.daysLeft <= 30).length;
    const trackingCount = equipWithRisk.filter((item) => item.riskLevel === 'medium').length;
    const stableCount = equipWithRisk.filter((item) => item.riskLevel === 'low').length;

    const matchesRiskFilter = (item, filter) => {
      if (filter === 'all') return true;
      if (filter === 'dueSoon') return item.daysLeft <= 30;
      return item.riskLevel === filter;
    };

    const attentionCandidates = equipWithRisk.filter((item) => {
      const health = Number(item.condition_score || 0);
      return item.daysLeft < 0
        || item.daysLeft <= 30
        || health < 60
        || item.riskLevel === 'critical'
        || item.riskLevel === 'high';
    });

    const filteredRiskItems = attentionCandidates.filter((item) => {
      const q = String(aiRiskSearch || '').trim().toLowerCase();
      const matchesSearch = !q
        || String(item.name || '').toLowerCase().includes(q)
        || String(item.serial_number || '').toLowerCase().includes(q)
        || String(item.equipment_id || '').toLowerCase().includes(q);
      const matchesRisk = matchesRiskFilter(item, aiCardFilter);
      return matchesSearch && matchesRisk;
    });

    const spotlightItems = filteredRiskItems.slice(0, 3);
    const historyPreview = aiFilteredHistory.slice(0, 6);
    const selectedTarget = equipment.find((item) => String(item.equipment_id) === String(aiEquipmentId));
    const historyInsightByEquipment = aiRunHistory.reduce((acc, row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId || acc[equipmentId]) return acc;
      const insight = String(row?.insight || '').trim();
      if (insight) acc[equipmentId] = insight;
      return acc;
    }, {});

    const maintenanceStatus = String(aiPrediction?.maintenance?.status || 'OK').toUpperCase();
    const replacementAction = normalizeAiReplacementAction(
      aiPrediction?.replacement?.recommended_action || aiPrediction?.replacement?.recommendation || 'KEEP'
    );
    const quickRecommendation = aiPrediction?.replacement?.reason
      || (replacementAction === 'REPLACE'
        ? 'Ưu tiên lập phương án thay thế trong đợt bảo trì gần nhất.'
        : replacementAction === 'REVIEW'
          ? 'Theo dõi thêm dữ liệu vận hành trước khi quyết định thay thế.'
          : 'Duy trì khai thác và theo dõi định kỳ.');
    const predictionSourceSet = new Set([
      String(aiPrediction?.forecast?.prediction_source || ''),
      String(aiPrediction?.maintenance?.prediction_source || ''),
      String(aiPrediction?.inventory?.prediction_source || ''),
      String(aiPrediction?.replacement?.prediction_source || '')
    ].map((value) => value.trim()).filter(Boolean));
    const isFallbackPrediction = predictionSourceSet.size > 0 && !Array.from(predictionSourceSet).every((value) => value === 'ai_service');
    const predictionSourceText = isFallbackPrediction
      ? 'Đang dùng máy suy luận nội bộ (fallback) do AI service chưa sẵn sàng hoặc phản hồi lỗi.'
      : 'Kết quả lấy từ AI service.';

    const latestSnapshotAt = aiRunHistory?.[0]?.run_at || aiFilteredHistory?.[0]?.run_at || null;
    const dataFreshText = latestSnapshotAt
      ? `Lần gần nhất: ${formatDateTime(latestSnapshotAt)}`
      : 'Chưa có ảnh nhanh gần đây, nên chạy lại để cập nhật.';

    const overdueCount = equipWithRisk.filter((item) => item.daysLeft < 0).length;
    const visibleCountText = `${filteredRiskItems.length}/${attentionCandidates.length || 0}`;

    const summaryCards = [
      {
        key: 'critical',
        count: criticalCount,
        title: 'Rủi ro cao',
        hint: 'Nên xử lý trong 7 ngày',
        icon: Icons.alertTriangle,
        className: 'eqm-ai-lite__summary-card--critical',
        filter: 'critical'
      },
      {
        key: 'dueSoon',
        count: dueSoonCount,
        title: 'Sắp đến hạn',
        hint: 'Nên tạo lịch bảo dưỡng sớm',
        icon: Icons.calendar,
        className: 'eqm-ai-lite__summary-card--warn',
        filter: 'dueSoon'
      },
      {
        key: 'medium',
        count: trackingCount,
        title: 'Đang theo dõi',
        hint: 'Tiếp tục theo dõi diễn biến',
        icon: Icons.eye,
        className: 'eqm-ai-lite__summary-card--info',
        filter: 'medium'
      },
      {
        key: 'low',
        count: stableCount,
        title: 'Ổn định',
        hint: 'Chưa cần hành động ngay',
        icon: Icons.checkCircle,
        className: 'eqm-ai-lite__summary-card--ok',
        filter: 'low'
      }
    ];

    return (
      <div className="eqm-ai-lite">
        <div className="eqm-ai-lite__hero">
          <div className="eqm-ai-lite__hero-main">
            <h2>AI phân tích nhanh vận hành trang bị</h2>
            <p className="eqm-ai-lite__hero-sub">Bảng điều phối vận hành nhanh cho cảnh báo sức khỏe, tuổi thọ và ưu tiên bảo dưỡng.</p>
            <p className="eqm-ai-lite__hero-note">Dùng cho quyết định vận hành tức thời; phân tích chiến lược nằm ở khối Dự đoán AI chuyên sâu.</p>
            <div className="eqm-ai-lite__hero-meta">
              <span>{Icons.clock} {dataFreshText}</span>
              <span>{Icons.shield} Mô hình: AI nhanh vận hành</span>
            </div>
          </div>
          <div className="eqm-ai-lite__hero-actions">
            <button className="eqm-btn eqm-btn--primary" onClick={openDeepAnalysis}>
              {Icons.trendUp} Mở trung tâm dự đoán AI
            </button>
            <button className="eqm-btn eqm-btn--ghost" onClick={handleRefreshAiSnapshot} disabled={aiRefreshLoading || aiPredictionLoading || aiHistoryLoading || aiModelDashboardLoading}>
              {Icons.refresh} {aiRefreshLoading ? 'Đang làm mới...' : 'Làm mới'}
            </button>
          </div>
        </div>

        <div className="eqm-ai-lite__summary-grid">
          {summaryCards.map((card) => (
            <button
              key={card.key}
              type="button"
              className={`eqm-ai-lite__summary-card ${card.className} ${aiCardFilter === card.filter ? 'is-active' : ''}`}
              onClick={() => setAiCardFilter((prev) => (prev === card.filter ? 'all' : card.filter))}
            >
              <span>{card.icon}</span>
              <div>
                <strong>{card.count}</strong>
                <small>{card.title}</small>
                <p>{card.hint}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="eqm-ai-lite__status-strip">
          <span>{Icons.filter} Đang hiển thị: {visibleCountText} trang bị trong nhóm cần chú ý</span>
          <span>{Icons.alertTriangle} Quá hạn bảo dưỡng: {overdueCount}</span>
          <span>{Icons.calendar} Đến hạn trong 30 ngày: {dueSoonCount}</span>
        </div>

        <section className="eqm-ai-lite__panel">
          <div className="eqm-ai-lite__panel-head">
            <h3>{Icons.ai} Chạy AI ảnh nhanh</h3>
            <p>Chọn trang bị, cửa sổ dự báo và nhận kết quả tóm tắt để thao tác ngay.</p>
          </div>
          <div className="eqm-ai-lite__control-grid">
            <div className="eqm-ai-lite__field">
              <label>Trang bị</label>
              <div className="eqm-select-lookup">
                <select className="eqm-select eqm-select--lookup" value={aiEquipmentId} onChange={(e) => setAiEquipmentId(e.target.value)}>
                  {equipment.map((item) => (
                    <option key={item.equipment_id} value={item.equipment_id}>
                      {item.name} ({item.serial_number || item.equipment_id})
                    </option>
                  ))}
                </select>
                <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
              </div>
            </div>
            <div className="eqm-ai-lite__field">
              <label>Cửa sổ dự báo</label>
              <div className="eqm-select-lookup">
                <select className="eqm-select eqm-select--lookup" value={aiHorizon} onChange={(e) => setAiHorizon(e.target.value)}>
                  <option value="7">7 ngày</option>
                  <option value="30">30 ngày</option>
                  <option value="90">90 ngày</option>
                </select>
                <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
              </div>
            </div>
            <div className="eqm-ai-lite__run">
              <button className="eqm-btn eqm-btn--primary" onClick={fetchAiPrediction} disabled={aiPredictionLoading || !aiEquipmentId}>
                {Icons.zap} {aiPredictionLoading ? 'Đang phân tích...' : 'Chạy AI ảnh nhanh'}
              </button>
            </div>
          </div>
          <div className="eqm-ai-lite__search-filter-row">
            <div className="eqm-ai-lite__search-box">
              <span>{Icons.search}</span>
              <input
                type="text"
                value={aiRiskSearch}
                onChange={(e) => setAiRiskSearch(e.target.value)}
                placeholder="Tìm theo tên, serial hoặc mã trang bị..."
              />
            </div>
            <button className="eqm-btn eqm-btn--ghost" onClick={() => setAiShowQuickFilters((prev) => !prev)}>
              {Icons.filter} Bộ lọc nhanh
            </button>
            <button className="eqm-btn eqm-btn--ghost" onClick={openDeepAnalysis}>
              {Icons.chevronRight} Sang trung tâm dự đoán
            </button>
          </div>
          {aiShowQuickFilters && (
            <div className="eqm-ai-lite__quick-filters">
              <div className="eqm-select-lookup">
                <select className="eqm-select eqm-select--lookup" value={aiCardFilter} onChange={(e) => setAiCardFilter(e.target.value)}>
                  <option value="all">Tất cả mức cảnh báo</option>
                  <option value="critical">Nguy cơ cao</option>
                  <option value="dueSoon">Sắp bảo dưỡng (30 ngày)</option>
                  <option value="high">Rủi ro cao cần theo dõi</option>
                  <option value="medium">Theo dõi</option>
                  <option value="low">Ổn định</option>
                </select>
                <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
              </div>
              <div className="eqm-select-lookup">
                <select className="eqm-select eqm-select--lookup" value={aiHistoryResultFilter} onChange={(e) => setAiHistoryResultFilter(e.target.value)}>
                  <option value="all">Tất cả kết quả</option>
                  <option value="urgent">Nguy cơ cao / chờ xử lý</option>
                  <option value="stable">Đã xử lý / ổn</option>
                  <option value="monitor">Theo dõi</option>
                </select>
                <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
              </div>
            </div>
          )}
        </section>

        {aiPredictionError && (
          <div className="eqm-ai-lite__error">
            <div className="eqm-ai-lite__error-head">{Icons.alertTriangle} Không thể chạy AI ảnh nhanh</div>
            <p>{aiPredictionError}</p>
            <div className="eqm-ai-lite__error-actions">
              <button className="eqm-btn eqm-btn--primary eqm-btn--sm" onClick={fetchAiPrediction}>
                {Icons.refresh} Thử lại
              </button>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => setActiveSection('inventory')}>
                {Icons.equipment} Kiểm tra dữ liệu trang bị
              </button>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={openDeepAnalysis}>
                {Icons.trendUp} Mở tại Bảo trì
              </button>
            </div>
          </div>
        )}
        {aiPredictionLoading && <div className="eqm-ai-lite__loading">{Icons.clock} Đang chạy dự đoán AI, vui lòng chờ...</div>}

        {aiPrediction && (
          <section className="eqm-ai-lite__snapshot-panel">
            <div className="eqm-ai-lite__panel-head">
              <h3>{Icons.activity} Khuyến nghị AI nhanh</h3>
              <p>Tóm tắt kết quả cho {selectedTarget?.name || 'trang bị đã chọn'}.</p>
            </div>
            <div className="eqm-ai-lite__snapshot-grid">
              <div className="eqm-ai-lite__snapshot-item">
                <span>Điểm sức khỏe</span>
                <strong>{Math.round(Number(aiPrediction.maintenance?.healthScore || aiPrediction.maintenance?.health_score || 0))}%</strong>
              </div>
              <div className="eqm-ai-lite__snapshot-item">
                <span>Trạng thái rủi ro</span>
                <strong>{maintenanceStatus === 'CRITICAL' ? 'Nguy cơ cao' : maintenanceStatus === 'WARNING' ? 'Cảnh báo' : 'Ổn định'}</strong>
              </div>
              <div className="eqm-ai-lite__snapshot-item">
                <span>Số ngày tồn kho</span>
                <strong>{aiPrediction.inventory?.days_left ?? '--'} ngày</strong>
              </div>
              <div className="eqm-ai-lite__snapshot-item">
                <span>Khuyến nghị thay thế</span>
                <strong>{aiPrediction?.replacement?.recommendation_label || getAiReplacementLabel(replacementAction)}</strong>
              </div>
            </div>
            <p className="eqm-ai-lite__snapshot-note">{quickRecommendation}</p>
            <p className={`eqm-ai-lite__snapshot-source ${isFallbackPrediction ? 'is-warning' : ''}`}>{predictionSourceText}</p>
            <div className="eqm-ai-lite__snapshot-actions">
              <button
                className="eqm-btn eqm-btn--primary eqm-btn--sm"
                onClick={() => {
                  if (selectedTarget) openAddMaintenance(selectedTarget);
                }}
                disabled={!selectedTarget}
              >
                {Icons.plus} Tạo lịch bảo dưỡng
              </button>
              <button
                className="eqm-btn eqm-btn--ghost eqm-btn--sm"
                onClick={() => {
                  if (selectedTarget) {
                    setActiveSection('inventory');
                    selectEquipment(selectedTarget);
                  }
                }}
                disabled={!selectedTarget}
              >
                {Icons.eye} Xem chi tiết
              </button>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={openDeepAnalysis}>
                {Icons.trendUp} Mở phân tích sâu
              </button>
            </div>
          </section>
        )}

        <section className="eqm-ai-lite__panel">
          <div className="eqm-ai-lite__panel-head eqm-ai-lite__panel-head--split">
            <div>
              <h3>{Icons.target} Danh sách trang bị cần chú ý</h3>
              <p>Danh sách ưu tiên theo cảnh báo AI để xử lý nhanh theo mức độ cần thiết.</p>
              <p className="eqm-ai-lite__panel-note">Tiêu chí vào danh sách: quá hạn/sắp hạn bảo dưỡng, sức khỏe dưới 60%, hoặc rủi ro cao.</p>
            </div>
            <span className="eqm-ai-lite__panel-chip">Nhóm ưu tiên: {spotlightItems.length} trang bị</span>
          </div>
          {!spotlightItems.length && !aiPredictionLoading && (
            <div className="eqm-ai-lite__empty">Không có trang bị phù hợp với bộ lọc hiện tại.</div>
          )}
          <div className="eqm-ai-lite__attention-grid">
            {spotlightItems.map((item, index) => {
              const meta = riskMeta[item.riskLevel] || riskMeta.low;
              const dueText = item.daysLeft < 0
                ? `Quá hạn ${Math.abs(item.daysLeft)} ngày`
                : item.daysLeft <= 60
                  ? `Còn ${item.daysLeft} ngày tới hạn`
                  : 'Chu kỳ bảo dưỡng còn xa';
              const insight = historyInsightByEquipment[item.equipment_id]
                || (item.daysLeft < 0
                  ? 'Đã vượt hạn bảo dưỡng, cần xử lý sớm.'
                  : item.daysLeft <= 7
                    ? 'Đang gần hạn bảo dưỡng trong 7 ngày.'
                    : Number(item.condition_score || 0) <= 60
                      ? 'Điểm sức khỏe thấp, cần tăng tần suất kiểm tra.'
                      : 'Dữ liệu hiện tại chưa ghi nhận cảnh báo bất thường mới.');
              return (
                <article key={item.equipment_id} className="eqm-ai-lite__attention-card">
                  <div className="eqm-ai-lite__attention-head">
                    <div>
                      <span className="eqm-ai-lite__priority-rank">Ưu tiên #{index + 1}</span>
                      <h4>{item.name}</h4>
                      <small>{item.serial_number || item.equipment_id}</small>
                    </div>
                    <span className={`eqm-ai-lite__badge ${meta.badgeClass}`}>{meta.label}</span>
                  </div>
                  <div className="eqm-ai-lite__attention-metrics">
                    <span>Sức khỏe <strong>{Math.round(Number(item.condition_score || 0))}%</strong></span>
                    <span>Hao mòn <strong>{Math.max(0, 100 - Math.round(Number(item.condition_score || 0)))}%</strong></span>
                    <span>Rủi ro <strong>{item.riskScore}%</strong></span>
                    <span>{dueText}</span>
                  </div>
                  <p className="eqm-ai-lite__attention-insight">Nhận định gần nhất: {insight}</p>
                  <div className="eqm-ai-lite__attention-actions">
                    <button className="eqm-btn eqm-btn--primary eqm-btn--sm" onClick={() => openAddMaintenance(item)}>
                      {Icons.maintenance} Tạo lịch bảo dưỡng
                    </button>
                    <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => { setActiveSection('inventory'); selectEquipment(item); }}>
                      {Icons.eye} Xem chi tiết
                    </button>
                    <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={openDeepAnalysis}>
                      {Icons.chevronRight} Mở tại Bảo trì
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="eqm-ai-lite__panel">
          <div className="eqm-ai-lite__panel-head">
            <h3>{Icons.history} Lịch sử dự đoán AI</h3>
            <p>Rà soát các lần chạy đã lưu từ AI service theo trang bị đang chọn; có thể đổi bộ lọc để xem toàn bộ.</p>
          </div>

          <div className="eqm-ai-lite__history-toolbar">
            <div className="eqm-ai-lite__history-filter-grid">
              <div className="eqm-ai-lite__history-field">
                <label>Trang bị</label>
                <div className="eqm-select-lookup">
                  <select className="eqm-select eqm-select--lookup" value={aiHistoryEquipmentFilter} onChange={(e) => setAiHistoryEquipmentFilter(e.target.value)}>
                    <option value="all">Tất cả trang bị</option>
                    {equipment.map((item) => (
                      <option key={item.equipment_id} value={item.equipment_id}>{item.name} ({item.serial_number || item.equipment_id})</option>
                    ))}
                  </select>
                  <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                </div>
              </div>

              <div className="eqm-ai-lite__history-field">
                <label>Từ ngày</label>
                <input
                  type="date"
                  className="eqm-input"
                  value={aiHistoryFromDate}
                  onChange={(e) => setAiHistoryFromDate(e.target.value)}
                  max={aiHistoryToDate || undefined}
                />
              </div>

              <div className="eqm-ai-lite__history-field">
                <label>Đến ngày</label>
                <input
                  type="date"
                  className="eqm-input"
                  value={aiHistoryToDate}
                  onChange={(e) => setAiHistoryToDate(e.target.value)}
                  min={aiHistoryFromDate || undefined}
                />
              </div>

              <div className="eqm-ai-lite__history-field">
                <label>Kết quả</label>
                <div className="eqm-select-lookup">
                  <select className="eqm-select eqm-select--lookup" value={aiHistoryResultFilter} onChange={(e) => setAiHistoryResultFilter(e.target.value)}>
                    <option value="all">Tất cả kết quả</option>
                    <option value="urgent">Nguy cơ cao / chờ xử lý</option>
                    <option value="stable">Đã xử lý / ổn</option>
                    <option value="monitor">Theo dõi</option>
                  </select>
                  <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                </div>
              </div>
            </div>
          </div>

          {aiHistoryFilterError && <div className="eqm-ai-lite__error eqm-ai-lite__error--inline">{aiHistoryFilterError}</div>}

          <div className="eqm-ai-lite__history-actions">
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={handleExportAiPredictionCsv}>{Icons.download} Xuất CSV</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={handleExportAiPredictionExcel}>{Icons.fileText} Xuất Excel</button>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={clearAiRunHistory} disabled={!aiRunHistory.length || aiHistoryClearing}>{Icons.trash} {aiHistoryClearing ? 'Đang xóa...' : 'Xóa lịch sử'}</button>
            <span>Tổng: {aiHistoryTotal} lần chạy</span>
          </div>

          {aiHistoryError && <div className="eqm-ai-lite__error eqm-ai-lite__error--inline">{aiHistoryError}</div>}
          {aiHistoryLoading && <div className="eqm-ai-lite__loading">{Icons.clock} Đang tải lịch sử...</div>}
          {!aiHistoryLoading && !historyPreview.length && <div className="eqm-ai-lite__empty">Chưa có lịch sử phù hợp bộ lọc.</div>}
          {!aiHistoryLoading && historyPreview.length > 0 && (
            <div className="eqm-ai-lite__history-list">
              <div className="eqm-ai-lite__history-head">
                <span>Trang bị</span>
                <span>Kết quả</span>
                <span>Thời gian</span>
                <span>Thao tác</span>
              </div>
              {historyPreview.map((row, idx) => {
                const eq = equipment.find((item) => item.equipment_id === row.equipment_id);
                const resultMeta = getHistoryResultMeta(row);
                return (
                  <div key={`${row.run_at}-${row.equipment_id}-${idx}`} className="eqm-ai-lite__history-row">
                    <div className="eqm-ai-lite__history-equip">
                      <strong>{row.equipment_name || 'Trang bị không xác định'}</strong>
                      <small>{row.serial_number || row.equipment_id}</small>
                    </div>
                    <span>
                      <span className={resultMeta.badgeClass}>{resultMeta.label}</span>
                    </span>
                    <span>{formatDateTime(row.run_at)}</span>
                    <button
                      className="eqm-btn eqm-btn--ghost eqm-btn--sm"
                      onClick={() => {
                        if (eq) {
                          setActiveSection('inventory');
                          selectEquipment(eq);
                        }
                      }}
                    >
                      {Icons.eye} Xem chi tiết
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {aiHistoryTotalPages > 1 && (
            <div className="eqm-ai-lite__history-pagination">
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" disabled={aiHistoryPage <= 1} onClick={() => setAiHistoryPage((p) => p - 1)}>{Icons.chevronLeft}</button>
              <span>Trang {aiHistoryPage}/{aiHistoryTotalPages}</span>
              <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" disabled={aiHistoryPage >= aiHistoryTotalPages} onClick={() => setAiHistoryPage((p) => p + 1)}>{Icons.chevronRight}</button>
            </div>
          )}
        </section>

        <section className="eqm-ai-lite__deep-callout">
          <div>
            <h4>{Icons.trendUp} Cần phân tích sâu hơn?</h4>
            <p>Với bài toán chi phí sửa so với thay mới, dự báo hỏng theo kịch bản và chiến lược thay thế, hãy chuyển sang Bảo trì - Dự đoán AI.</p>
          </div>
          <button className="eqm-btn eqm-btn--primary" onClick={openDeepAnalysis}>
            {Icons.chevronRight} Sang Bảo trì phân tích sâu
          </button>
        </section>

        <section className="eqm-ai-lite__panel eqm-ai-lite__panel--system">
          <div className="eqm-ai-lite__panel-head">
            <h3>{Icons.settings} Thông tin hệ thống AI</h3>
            <p>Khối kỹ thuật phụ trợ, mặc định thu gọn để không ảnh hưởng nghiệp vụ vận hành.</p>
          </div>
          <div className="eqm-ai-lite__system-top">
            <span>Trạng thái model: {aiModelDashboardLoading ? 'Đang tải...' : aiModelDashboard ? 'Sẵn sàng một phần' : 'Chưa có dữ liệu'}</span>
            <button className="eqm-btn eqm-btn--ghost eqm-btn--sm" onClick={() => setAiTechExpanded((prev) => !prev)}>
              {aiTechExpanded ? Icons.chevronLeft : Icons.chevronRight}
              {aiTechExpanded ? ' Thu gọn kỹ thuật' : ' Xem chi tiết kỹ thuật'}
            </button>
          </div>
          {aiTechExpanded && (
            <div className="eqm-ai-lite__system-detail">
              {!aiModelDashboard && !aiModelDashboardLoading && <p>Chưa lấy được thông tin model.</p>}
              {aiModelDashboard && (
                <>
                  <ul>
                    <li>Phiên bản model: {aiModelDashboard?.model_status?.version || '--'}</li>
                    <li>Lần cập nhật gần nhất: {formatDateTime(aiModelDashboard?.model_status?.last_trained_at)}</li>
                    <li>Ảnh nhanh AI: {aiModelDashboard?.model_status?.usage || aiModelDashboard?.model_status?.maintenance ? 'Sẵn sàng chạy' : 'Chưa sẵn sàng'}</li>
                    <li>Dữ liệu cập nhật: {aiModelDashboard?.model_status?.last_trained_at ? 'Đã đồng bộ' : 'Cần cập nhật'}</li>
                    <li>Khuyến nghị vận hành: {aiModelDashboard?.model_status?.replacement ? 'Có hỗ trợ thay thế' : 'Chỉ hỗ trợ cảnh báo cơ bản'}</li>
                  </ul>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    );
  };

  // ==========================================
  // MODALS
  // ==========================================
  const renderQRModal = () => {
    if (!qrTarget) return null;
    const parts = (qrTarget.serial_number || '').split('-');
    const catInfo = CATEGORIES.find(c => c.value === qrTarget.category);
    return (
      <div className="eqm-modal-overlay" onClick={() => setShowQRModal(false)}>
        <div className="eqm-modal eqm-modal--qr" onClick={e => e.stopPropagation()}>
          <div className="eqm-modal__header"><h3>{Icons.qrCode} Mã QR Trang Bị</h3><button className="eqm-modal__close" onClick={() => setShowQRModal(false)}>{Icons.x}</button></div>
          <div className="eqm-modal__body eqm-qr-body">
            <div className="eqm-qr-card">
              <div className="eqm-qr-card__qr-group">
                <div className="eqm-qr-card__qr">
                  <span className="eqm-qr-card__qr-label">Thông tin trang bị</span>
                  {qrDataUrl ? <img src={qrDataUrl} alt="QR Info" className="eqm-qr-card__img" /> : <div className="eqm-qr-card__loading">Đang tạo QR...</div>}
                  <p className="eqm-qr-card__hint">Quét để xem đầy đủ thông tin</p>
                </div>
                <div className="eqm-qr-card__qr">
                  <span className="eqm-qr-card__qr-label">Số Serial</span>
                  {qrSerialUrl ? <img src={qrSerialUrl} alt="QR Serial" className="eqm-qr-card__img eqm-qr-card__img--serial" /> : <div className="eqm-qr-card__loading">Đang tạo QR...</div>}
                  <p className="eqm-qr-card__hint">{qrTarget.serial_number}</p>
                </div>
              </div>
              <div className="eqm-qr-card__info">
                <div className="eqm-qr-card__title">
                  <span className="eqm-qr-card__icon" style={{color: catInfo?.color || '#6b7280'}}>{catInfo?.icon || Icons.box}</span>
                  <div><h4>{qrTarget.name}</h4><code className="eqm-qr-serial">{qrTarget.serial_number}</code></div>
                </div>
                <div className="eqm-qr-card__grid">
                  <div className="eqm-qr-card__field"><span className="eqm-qr-card__field-label">Mã loại</span><span className="eqm-qr-card__field-value">{parts[0] || '--'}</span></div>
                  <div className="eqm-qr-card__field"><span className="eqm-qr-card__field-label">Đơn vị</span><span className="eqm-qr-card__field-value">{parts[1] || '--'}</span></div>
                  <div className="eqm-qr-card__field"><span className="eqm-qr-card__field-label">Năm</span><span className="eqm-qr-card__field-value">{parts[2] || '--'}</span></div>
                  <div className="eqm-qr-card__field"><span className="eqm-qr-card__field-label">Số TT</span><span className="eqm-qr-card__field-value">{parts[3] || '--'}</span></div>
                </div>
                <div className="eqm-qr-card__details">
                  <div className="eqm-qr-card__row"><span>{Icons.tag} Danh mục</span><span>{qrTarget.category || '--'}</span></div>
                  <div className="eqm-qr-card__row"><span>{Icons.clipboard} Trạng thái</span><span className="eqm-badge eqm-badge--status" style={{backgroundColor: STATUS_MAP[qrTarget.status]?.bg, color: STATUS_MAP[qrTarget.status]?.color}}>{qrTarget.status}</span></div>
                  <div className="eqm-qr-card__row"><span>{Icons.users} Đơn vị QL</span><span>{qrTarget.managing_unit || '--'}</span></div>
                  <div className="eqm-qr-card__row"><span>{Icons.user} Người QLD</span><span>{qrTarget.manager_name || qrTarget.manager || '--'}</span></div>
                  <div className="eqm-qr-card__row"><span>{Icons.mapPin} Vị trí</span><span>{qrTarget.location || '--'}</span></div>
                  <div className="eqm-qr-card__row"><span>{Icons.settings} Nhà SX</span><span>{qrTarget.manufacturer || '--'}</span></div>
                  <div className="eqm-qr-card__row"><span>{Icons.activity} Sức khỏe</span><span style={{color: getHealthColor(qrTarget.condition_score || 0), fontWeight: 600}}>{qrTarget.condition_score || 0}%</span></div>
                  <div className="eqm-qr-card__row"><span>{Icons.clock} Giờ SD</span><span>{qrTarget.usage_hours || 0}h</span></div>
                </div>
              </div>
            </div>
          </div>
          <div className="eqm-modal__actions">
            <button className="eqm-btn eqm-btn--ghost" onClick={() => setShowQRModal(false)}>Đóng</button>
            <button className="eqm-btn eqm-btn--primary" onClick={() => {
              if (!qrDataUrl) return;
              const a = document.createElement('a');
              a.href = qrDataUrl;
              a.download = `QR-Info-${qrTarget.serial_number}.png`;
              a.click();
            }}>{Icons.download} Tải QR Thông tin</button>
            <button className="eqm-btn eqm-btn--accent" onClick={() => {
              if (!qrSerialUrl) return;
              const a = document.createElement('a');
              a.href = qrSerialUrl;
              a.download = `QR-Serial-${qrTarget.serial_number}.png`;
              a.click();
            }}>{Icons.download} Tải QR Serial</button>
          </div>
        </div>
      </div>
    );
  };

  const renderScheduleModal = () => {
    const selectedRow = equipment.find((row) => row.equipment_id === scheduleForm.equipment_id) || null;
    const activeSchedules = selectedRow
      ? maintenanceSchedules.filter((row) => row?.equipment_id === selectedRow.equipment_id && ['pending', 'due', 'overdue', 'confirmed', 'in_progress'].includes(String(row.status || '').toLowerCase())).length
      : 0;

    const normalizePriorityTone = (value) => {
      const raw = String(value || '').toLowerCase();
      if (raw.includes('cao') || raw.includes('high')) return 'high';
      if (raw.includes('thap') || raw.includes('thấp') || raw.includes('low')) return 'low';
      return 'medium';
    };

    return (
      <div className="eqm-modal-overlay" onClick={() => setShowScheduleModal(false)}>
        <div className="eqm-modal eqm-modal--schedule" onClick={e => e.stopPropagation()}>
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
                <div className="eqm-schedule-modal__hero-kpi"><span>Đề xuất AI</span><strong>{scheduleSuggestions.length}</strong></div>
                <div className="eqm-schedule-modal__hero-kpi"><span>Lịch đang chờ</span><strong>{maintenanceSchedules.filter((item) => ['pending', 'due', 'overdue'].includes(String(item.status || '').toLowerCase())).length}</strong></div>
                <div className="eqm-schedule-modal__hero-kpi"><span>Trang bị chọn</span><strong>{selectedRow?.serial_number || '--'}</strong></div>
              </div>
            </div>

            <div className="eqm-schedule-modal__switch">
              <button
                type="button"
                className={`eqm-schedule-modal__switch-btn ${scheduleMode === 'manual' ? 'is-active' : ''}`}
                onClick={() => setScheduleMode('manual')}
              >
                <span>{Icons.edit} Tạo thủ công</span>
                <small>Nhập chi tiết lịch theo biểu mẫu</small>
              </button>
              <button
                type="button"
                className={`eqm-schedule-modal__switch-btn ${scheduleMode === 'auto' ? 'is-active' : ''}`}
                onClick={() => setScheduleMode('auto')}
              >
                <span>{Icons.ai} Tạo tự động từ AI</span>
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
                    <div className="eqm-select-lookup">
                      <select
                        className="eqm-select eqm-select--lookup"
                        value={scheduleForm.equipment_id}
                        onChange={(e) => setScheduleForm((prev) => ({ ...prev, equipment_id: e.target.value }))}
                      >
                        <option value="">Chọn trang bị</option>
                        {equipment.map((row) => (
                          <option key={row.equipment_id} value={row.equipment_id}>
                            {(row.name || 'Trang bị')} - {row.serial_number || row.equipment_id}
                          </option>
                        ))}
                      </select>
                      <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                    </div>
                  </div>

                  {selectedRow ? (
                    <div className="eqm-schedule-modal__equipment-card">
                      <h5>{selectedRow.name}</h5>
                      <p>{selectedRow.serial_number || selectedRow.equipment_id}</p>
                      <div className="eqm-schedule-modal__equipment-meta">
                        <span>{Icons.clock} Hạn gần nhất: {formatDate(selectedRow.next_maintenance_due)}</span>
                        <span>{Icons.activity} Sức khỏe: {selectedRow.condition_score ?? '--'}%</span>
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
                  {!technicianLoading && maintenanceTechnicianRecommendation?.assignment_status_label && (
                    <div className="eqm-schedule-modal__equipment-placeholder" style={{ marginBottom: 10 }}>
                      {Icons.ai} {maintenanceTechnicianRecommendation.assignment_status_label}
                      {maintenanceTechnicianRecommendation?.recommended_technician ? `: ${maintenanceTechnicianRecommendation.recommended_technician}` : ''}
                    </div>
                  )}
                  <div className="eqm-schedule-modal__grid">
                    <div className="eqm-form-group">
                      <label>Kỹ thuật viên bảo dưỡng</label>
                      <div className="eqm-select-lookup">
                        <select
                          className="eqm-select eqm-select--lookup"
                          value={scheduleForm.technician_id || ''}
                          onChange={(e) => {
                            const selectedId = String(e.target.value || '').trim();
                            const selectedTech = maintenanceTechnicianLookup.get(selectedId);

                            if (selectedId && !selectedTech) {
                              showToast('ID kỹ thuật viên không hợp lệ. Vui lòng chọn trong danh sách.', 'error');
                              return;
                            }

                            setScheduleForm((prev) => ({
                              ...prev,
                              technician_id: selectedId,
                              technician: selectedTech?.full_name || '',
                              maintenance_department: selectedTech?.profile?.assigned_workshop_unit || '',
                              assignment_status: selectedId ? 'assigned' : 'unassigned',
                              assignment_status_label: selectedId ? 'Phân công thủ công' : 'Chưa phân công',
                              assignment_source: selectedId ? 'manual_assigned' : ''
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
                        <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                      </div>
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
                  <span className="eqm-schedule-modal__summary-chip">{Icons.ai} Tổng đề xuất AI: <strong>{scheduleSuggestions.length}</strong></span>
                  <span className="eqm-schedule-modal__summary-chip">{Icons.clock} Lịch đang chờ: <strong>{maintenanceSchedules.filter((item) => ['pending', 'due', 'overdue'].includes(String(item.status || '').toLowerCase())).length}</strong></span>
                </div>

                <div className="eqm-schedule-modal__list">
                  {scheduleSuggestions.slice(0, 10).map((row, idx) => {
                    const actionState = scheduleActionByEquipment[row.equipment_id];
                    const priorityText = row.priority || 'Trung bình';
                    const priorityTone = normalizePriorityTone(priorityText);
                    return (
                      <article key={`${row.equipment_id || idx}-${row.suggested_date || idx}`} className="eqm-schedule-modal__item">
                        <div className="eqm-schedule-modal__item-top">
                          <strong>{row.equipment_name || row.equipment?.name || 'Trang bị'}</strong>
                          <span className={`eqm-schedule-modal__priority eqm-schedule-modal__priority--${priorityTone}`}>{priorityText}</span>
                        </div>

                        <p className="eqm-schedule-modal__item-code">{row.equipment_id || '--'} · {row.maintenance_type || 'Đề xuất AI'}</p>

                        <div className="eqm-schedule-modal__item-meta">
                          <span>{Icons.calendar} {row.suggested_date || '--'}</span>
                          <span>{Icons.sparkles} AI đề xuất</span>
                          <span>{Icons.users} {row.recommended_technician || row.assignment_status_label || 'Chưa phân công'}</span>
                          {row.recommended_team ? <span>{Icons.users} {row.recommended_team}</span> : null}
                        </div>

                        <div className="eqm-schedule-modal__item-actions">
                          <button
                            type="button"
                            className="eqm-btn eqm-btn--sm eqm-btn--outline"
                            onClick={() => handleCreateScheduleFromSuggestion(row)}
                            disabled={actionState === 'loading' || actionState === 'done'}
                          >
                            {actionState === 'loading' ? 'Đang tạo...' : actionState === 'done' ? 'Đã tạo' : actionState === 'skipped' ? 'Bị trùng' : (<>{Icons.plus} Tạo lịch</>)}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                  {scheduleSuggestions.length === 0 && <p className="eqm-schedule-modal__empty">Hiện chưa có đề xuất AI để tạo lịch tự động.</p>}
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
              <button type="button" className="eqm-btn eqm-btn--primary" onClick={handleCreateScheduleManual} disabled={scheduleSubmitting}>
                {scheduleSubmitting ? 'Đang tạo...' : <>{Icons.check} Xác nhận tạo lịch</>}
              </button>
            ) : (
              <button type="button" className="eqm-btn eqm-btn--primary" onClick={handleCreateScheduleAutoBatch} disabled={scheduleSubmitting || scheduleSuggestions.length === 0}>
                {scheduleSubmitting ? 'Đang xử lý...' : <>{Icons.ai} Tạo hàng loạt từ AI</>}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderCompleteMaintenanceModal = () => {
    if (!completionScheduleItem) return null;
    const eq = completionScheduleItem.equipment || {};

    return (
      <div className="eqm-modal-overlay" onClick={() => { if (!completionSubmitting) setShowCompleteMaintenanceModal(false); }}>
        <div className="eqm-modal eqm-modal--schedule" onClick={(e) => e.stopPropagation()}>
          <div className="eqm-modal__header eqm-schedule-modal__header">
            <div className="eqm-schedule-modal__head-main">
              <span className="eqm-schedule-modal__head-icon">{Icons.checkCircle}</span>
              <div className="eqm-schedule-modal__head-text">
                <h3>Hoàn tất bảo dưỡng</h3>
                <p>Chốt nhân sự, kết quả kỹ thuật, mốc thời gian và chi phí trong một biểu mẫu gọn.</p>
              </div>
            </div>
            <button className="eqm-modal__close" onClick={() => setShowCompleteMaintenanceModal(false)}>{Icons.x}</button>
          </div>

          <div className="eqm-modal__body eqm-schedule-modal__body eqm-completion-modal__body">
            <div className="eqm-schedule-modal__equipment-card eqm-completion-modal__equipment-card" style={{ marginBottom: 12 }}>
              <h5>{eq.name || 'Trang bị'}</h5>
              <p>{eq.serial_number || completionScheduleItem.equipment_id}</p>
              <div className="eqm-schedule-modal__equipment-meta eqm-completion-modal__equipment-meta">
                <span>{Icons.calendar} Lịch: {formatDate(completionScheduleItem.scheduled_date)}</span>
                <span>{Icons.activity} Sức khỏe hiện tại: {eq.condition_score ?? '--'}%</span>
              </div>
            </div>

            <div className="eqm-schedule-modal__manual-grid eqm-completion-modal__grid">
              <section className="eqm-schedule-modal__section eqm-completion-modal__section eqm-completion-modal__section--personnel">
                <div className="eqm-schedule-modal__section-head"><h4>{Icons.users} Nhân sự thực hiện</h4></div>
                <div className="eqm-schedule-modal__grid">
                  <div className="eqm-form-group">
                    <label>Kỹ thuật viên phụ trách</label>
                    <div className="eqm-select-lookup">
                      <select
                        className="eqm-select eqm-select--lookup"
                        value={completionForm.technician_id || ''}
                        onChange={(e) => {
                          const selectedId = String(e.target.value || '').trim();
                          const selectedTech = maintenanceTechnicianLookup.get(selectedId);
                          if (selectedId && !selectedTech) {
                            showToast('ID kỹ thuật viên không hợp lệ. Vui lòng chọn trong danh sách.', 'error');
                            return;
                          }
                          setCompletionForm((prev) => ({
                            ...prev,
                            technician_id: selectedId,
                            technician: selectedTech?.full_name || '',
                            maintenance_department: selectedTech?.profile?.assigned_workshop_unit || prev.maintenance_department,
                            performed_by_unit: selectedTech?.unit || prev.performed_by_unit
                          }));
                        }}
                      >
                        <option value="">Chọn kỹ thuật viên đã xác nhận</option>
                        {maintenanceTechnicianOptions.map((item) => (
                          <option key={item.soldier_id} value={item.soldier_id}>
                            {formatMaintenanceTechnicianOptionLabel(item)}
                          </option>
                        ))}
                      </select>
                      <span className="eqm-select-lookup__icon" aria-hidden="true">{Icons.chevronRight}</span>
                    </div>
                  </div>
                  <div className="eqm-form-group"><label>Tổ/Bộ phận bảo dưỡng</label><input className="eqm-input" value={completionForm.maintenance_department} onChange={(e) => setCompletionForm((prev) => ({ ...prev, maintenance_department: e.target.value }))} /></div>
                  <div className="eqm-form-group"><label>Đơn vị thực hiện</label><input className="eqm-input" value={completionForm.performed_by_unit} onChange={(e) => setCompletionForm((prev) => ({ ...prev, performed_by_unit: e.target.value }))} /></div>
                  <div className="eqm-form-group"><label>Loại bảo dưỡng</label><select className="eqm-select" value={completionForm.maintenance_type} onChange={(e) => setCompletionForm((prev) => ({ ...prev, maintenance_type: e.target.value }))}><option value="Định kỳ">Định kỳ</option><option value="Khẩn cấp">Khẩn cấp</option><option value="Sửa chữa">Sửa chữa</option><option value="Kiểm tra chuyên sâu">Kiểm tra chuyên sâu</option></select></div>
                  <div className="eqm-form-group eqm-form-group--full">
                    <label>Thông tin kỹ thuật viên đã chọn</label>
                    <input
                      className="eqm-input"
                      value={selectedCompletionTechnician
                        ? `${selectedCompletionTechnician.full_name || '--'}${selectedCompletionTechnician.service_number ? ` · ${selectedCompletionTechnician.service_number}` : ''}${selectedCompletionTechnician.profile?.assigned_workshop_unit ? ` · ${selectedCompletionTechnician.profile.assigned_workshop_unit}` : ''}`
                        : 'Chưa chọn kỹ thuật viên'}
                      readOnly
                    />
                  </div>
                </div>
              </section>

              <section className="eqm-schedule-modal__section eqm-completion-modal__section eqm-completion-modal__section--content">
                <div className="eqm-schedule-modal__section-head"><h4>{Icons.fileText} Nội dung & kết quả</h4></div>
                <div className="eqm-schedule-modal__grid">
                  <div className="eqm-form-group eqm-form-group--full"><label>Nội dung công việc</label><textarea className="eqm-textarea" rows={3} value={completionForm.content} onChange={(e) => setCompletionForm((prev) => ({ ...prev, content: e.target.value }))} /></div>
                  <div className="eqm-form-group"><label>Kết quả sau bảo dưỡng</label><input className="eqm-input" value={completionForm.result_label} onChange={(e) => setCompletionForm((prev) => ({ ...prev, result_label: e.target.value }))} /></div>
                  <div className="eqm-form-group"><label>Tình trạng sau bảo dưỡng</label><input className="eqm-input" value={completionForm.status_after} onChange={(e) => setCompletionForm((prev) => ({ ...prev, status_after: e.target.value }))} /></div>
                  <div className="eqm-form-group eqm-form-group--full">
                    <label>Sức khỏe sau bảo dưỡng (%)</label>
                    <div className="eqm-completion-ai-health">
                      <strong style={{ color: getHealthColor(aiEstimatedConditionAfterMaintenance || 0) }}>
                        {aiEstimatedConditionAfterMaintenance != null ? `${aiEstimatedConditionAfterMaintenance}%` : '--'}
                      </strong>
                      <small>
                        AI tự động quyết định theo tình trạng hiện tại, mức hao mòn và loại bảo dưỡng. Giá trị được giới hạn tối đa 98%.
                      </small>
                    </div>
                  </div>
                  <div className="eqm-form-group eqm-form-group--full"><label>Ghi chú</label><textarea className="eqm-textarea" rows={3} value={completionForm.note} onChange={(e) => setCompletionForm((prev) => ({ ...prev, note: e.target.value }))} /></div>
                </div>
              </section>

              <section className="eqm-schedule-modal__section eqm-completion-modal__section eqm-completion-modal__section--timeline">
                <div className="eqm-schedule-modal__section-head"><h4>{Icons.calendar} Mốc thời gian</h4></div>
                <div className="eqm-schedule-modal__grid">
                  <div className="eqm-form-group"><label>Ngày bắt đầu</label><ViDatePicker value={completionForm.started_at} onChange={(e) => setCompletionForm((prev) => ({ ...prev, started_at: e.target.value }))} /></div>
                  <div className="eqm-form-group"><label>Ngày hoàn tất</label><ViDatePicker value={completionForm.completed_date} onChange={(e) => setCompletionForm((prev) => ({ ...prev, completed_date: e.target.value }))} /></div>
                  <div className="eqm-form-group"><label>Lần bảo dưỡng tiếp theo</label><ViDatePicker value={completionForm.next_due_date} onChange={(e) => setCompletionForm((prev) => ({ ...prev, next_due_date: e.target.value }))} /></div>
                </div>
              </section>

              <section className="eqm-schedule-modal__section eqm-completion-modal__section eqm-completion-modal__section--cost">
                <div className="eqm-schedule-modal__section-head"><h4>{Icons.analytics} Chi phí bảo dưỡng</h4></div>
                <div className="eqm-schedule-modal__cost-note">
                  Nhập các khoản chi phí chi tiết. Nếu để trống tổng thực tế, hệ thống tự cộng.
                </div>
                <div className="eqm-schedule-modal__grid">
                  <div className="eqm-form-group">
                    <label>Chi phí dự kiến</label>
                    <input className="eqm-input" type="number" min="0" value={completionForm.estimated_cost} onChange={(e) => setCompletionForm((prev) => ({ ...prev, estimated_cost: e.target.value }))} />
                    <small className="eqm-schedule-modal__cost-hint">Mốc tham chiếu ban đầu để so sánh với chi phí thực tế.</small>
                  </div>
                  <div className="eqm-form-group">
                    <label>Chi phí vật tư</label>
                    <input className="eqm-input" type="number" min="0" value={completionForm.cost_material} onChange={(e) => setCompletionForm((prev) => ({ ...prev, cost_material: e.target.value }))} />
                  </div>
                  <div className="eqm-form-group">
                    <label>Chi phí nhân công</label>
                    <input className="eqm-input" type="number" min="0" value={completionForm.cost_labor} onChange={(e) => setCompletionForm((prev) => ({ ...prev, cost_labor: e.target.value }))} />
                  </div>
                  <div className="eqm-form-group">
                    <label>Chi phí phát sinh khác</label>
                    <input className="eqm-input" type="number" min="0" value={completionForm.cost_other} onChange={(e) => setCompletionForm((prev) => ({ ...prev, cost_other: e.target.value }))} />
                  </div>
                  <div className="eqm-form-group">
                    <label>Tổng chi phí thực tế</label>
                    <input className="eqm-input" type="number" min="0" value={completionForm.actual_cost} onChange={(e) => setCompletionForm((prev) => ({ ...prev, actual_cost: e.target.value }))} placeholder="Để trống để tự cộng từ các khoản chi tiết" />
                    <small className="eqm-schedule-modal__cost-hint">
                      {completionCostState.actualInput.value != null
                        ? 'Đã chỉnh tay tổng thực tế'
                        : completionCostState.hasBreakdown
                          ? 'Tự động tính từ chi phí chi tiết'
                          : 'Bắt buộc nhập trước khi hoàn tất'}
                    </small>
                  </div>
                  <div className="eqm-form-group eqm-form-group--full eqm-schedule-modal__cost-summary">
                    <span>Tổng từ chi tiết: <strong>{completionCostState.breakdownTotal != null ? Number(completionCostState.breakdownTotal).toLocaleString('vi-VN') : '--'} VNĐ</strong></span>
                    <span>Tổng thực tế sẽ lưu: <strong>{completionCostState.actualResolved != null ? Number(completionCostState.actualResolved).toLocaleString('vi-VN') : '--'} VNĐ</strong></span>
                    {completionCostState.isOverride && (
                      <span className="eqm-schedule-modal__cost-warning">Tổng thực tế đang khác tổng chi tiết: hệ thống sẽ ghi nhận trạng thái "Đã chỉnh tay".</span>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>

          <div className="eqm-modal__actions eqm-schedule-modal__actions">
            <button type="button" className="eqm-btn eqm-btn--ghost" onClick={() => setShowCompleteMaintenanceModal(false)} disabled={completionSubmitting}>{Icons.x} Hủy</button>
            <button type="button" className="eqm-btn eqm-btn--primary" onClick={handleSubmitMaintenanceCompletion} disabled={completionSubmitting}>{completionSubmitting ? 'Đang lưu...' : (<>{Icons.checkCircle} Xác nhận hoàn tất</>)}</button>
          </div>
        </div>
      </div>
    );
  };

  const renderMovementModal = () => {
    if (!showMovementModal) return null;
    const maxQty = Math.max(1, Number(selectedMovementEquipment?.current_quantity || 1));
    return (
      <div className="eqm-modal-overlay" onClick={() => { if (!movementSubmitting) setShowMovementModal(false); }}>
        <div className="eqm-modal eqm-modal--schedule" onClick={(e) => e.stopPropagation()}>
          <div className="eqm-modal__header eqm-schedule-modal__header">
            <div className="eqm-schedule-modal__head-main">
              <span className="eqm-schedule-modal__head-icon">{Icons.truck}</span>
              <div className="eqm-schedule-modal__head-text">
                <h3>Tạo Lệnh Điều Chuyển</h3>
                <p>Khởi tạo quy trình Chờ duyệt → Bàn giao → Vận chuyển → Nhận → Hoàn tất</p>
              </div>
            </div>
            <button className="eqm-modal__close" onClick={() => setShowMovementModal(false)} disabled={movementSubmitting}>{Icons.x}</button>
          </div>

          <div className="eqm-modal__body eqm-schedule-modal__body">
            <div className="eqm-schedule-modal__manual-grid">
              <section className="eqm-schedule-modal__section">
                <div className="eqm-schedule-modal__section-head"><h4>{Icons.equipment} Trang bị</h4></div>
                <div className="eqm-schedule-modal__grid">
                  <div className="eqm-form-group eqm-form-group--full">
                    <label>Chọn trang bị</label>
                    <select
                      value={movementForm.equipment_id}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, equipment_id: e.target.value }))}
                      disabled={movementSubmitting}
                    >
                      <option value="">-- Chọn trang bị --</option>
                      {movementEquipmentOptions.map((item) => (
                        <option key={item.equipment_id} value={item.equipment_id}>
                          {item.name} ({item.serial_number || item.equipment_id}) - Tồn: {item.current_quantity ?? 0}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="eqm-form-group">
                    <label>Số lượng điều chuyển</label>
                    <input
                      type="number"
                      min="1"
                      max={maxQty}
                      value={movementForm.quantity}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, quantity: e.target.value }))}
                      disabled={movementSubmitting}
                    />
                  </div>
                </div>
              </section>

              <section className="eqm-schedule-modal__section">
                <div className="eqm-schedule-modal__section-head"><h4>{Icons.mapPin} Tuyến điều chuyển</h4></div>
                <div className="eqm-schedule-modal__grid">
                  <div className="eqm-form-group">
                    <label>Đơn vị đi</label>
                    <select
                      value={movementForm.from_unit}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, from_unit: e.target.value }))}
                      disabled={movementSubmitting}
                    >
                      <option value="">-- Chọn đơn vị đi --</option>
                      {movementUnitOptions.map((unit) => (
                        <option key={unit} value={unit}>{unit}</option>
                      ))}
                    </select>
                  </div>
                  <div className="eqm-form-group">
                    <label>Vị trí đi</label>
                    <select
                      value={movementForm.from_location}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, from_location: e.target.value }))}
                      disabled={movementSubmitting}
                    >
                      <option value="">-- Chọn vị trí đi --</option>
                      {movementFromLocationOptions.map((location) => (
                        <option key={`from-${location}`} value={location}>{location}</option>
                      ))}
                    </select>
                  </div>
                  <div className="eqm-form-group">
                    <label>Đơn vị đến</label>
                    <select
                      value={movementForm.to_unit}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, to_unit: e.target.value, to_location: '' }))}
                      disabled={movementSubmitting}
                    >
                      <option value="">-- Chọn đơn vị đến --</option>
                      {movementUnitOptions.map((unit) => (
                        <option key={`to-${unit}`} value={unit}>{unit}</option>
                      ))}
                    </select>
                  </div>
                  <div className="eqm-form-group">
                    <label>Vị trí đến</label>
                    {movementToLocationOptions.length > 0 ? (
                      <select
                        value={movementForm.to_location}
                        onChange={(e) => setMovementForm((prev) => ({ ...prev, to_location: e.target.value }))}
                        disabled={movementSubmitting}
                      >
                        <option value="">-- Chọn vị trí đến --</option>
                        {movementToLocationOptions.map((location) => (
                          <option key={`to-location-${location}`} value={location}>{location}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={movementForm.to_location}
                        onChange={(e) => setMovementForm((prev) => ({ ...prev, to_location: e.target.value }))}
                        placeholder="VD: Kho tiếp nhận B"
                        disabled={movementSubmitting}
                      />
                    )}
                  </div>
                </div>
              </section>

              <section className="eqm-schedule-modal__section">
                <div className="eqm-schedule-modal__section-head"><h4>{Icons.fileText} Thông tin phiếu</h4></div>
                <div className="eqm-schedule-modal__grid">
                  <div className="eqm-form-group eqm-form-group--full">
                    <label>Người yêu cầu</label>
                    <input
                      type="text"
                      value={movementForm.requested_by}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, requested_by: e.target.value }))}
                      placeholder="Nhập người chịu trách nhiệm điều chuyển"
                      disabled={movementSubmitting}
                    />
                  </div>
                  <div className="eqm-form-group eqm-form-group--full">
                    <label>Lý do điều chuyển</label>
                    <textarea
                      rows={3}
                      value={movementForm.movement_reason}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, movement_reason: e.target.value }))}
                      placeholder="Nêu rõ mục tiêu nghiệp vụ hoặc kế hoạch triển khai"
                      disabled={movementSubmitting}
                    />
                  </div>
                  <div className="eqm-form-group eqm-form-group--full">
                    <label>Ghi chú</label>
                    <textarea
                      rows={2}
                      value={movementForm.note}
                      onChange={(e) => setMovementForm((prev) => ({ ...prev, note: e.target.value }))}
                      placeholder="Thông tin bổ sung (nếu có)"
                      disabled={movementSubmitting}
                    />
                  </div>
                </div>
              </section>
            </div>
          </div>

          <div className="eqm-modal__actions eqm-schedule-modal__actions">
            <button type="button" className="eqm-btn eqm-btn--ghost" onClick={() => setShowMovementModal(false)} disabled={movementSubmitting}>{Icons.x} Hủy</button>
            <button type="button" className="eqm-btn eqm-btn--primary" onClick={handleSubmitMovementOrder} disabled={movementSubmitting}>
              {movementSubmitting ? 'Đang tạo lệnh...' : (<>{Icons.checkCircle} Tạo lệnh điều chuyển</>)}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // MAIN RENDER
  // ==========================================
  return (
    <div className="eqm-container eqm-container--no-sidebar">
      <main className="eqm-main">
        <header className="sm-header">
          <div className="sm-header__info">
            <h1 className="sm-header__title">
              {NAV_ITEMS.find(n => n.id === activeSection)?.label || 'Bảng điều hành'}
            </h1>
            <p className="sm-header__subtitle">
              {activeSection === 'dashboard' && 'Tổng quan toàn bộ hệ thống quản lý trang bị'}
              {activeSection === 'inventory' && 'Quản lý kho trang bị, danh mục kỹ thuật và hiện trạng vận hành'}
              {activeSection === 'maintenance' && 'Điều phối lịch bảo dưỡng, phân công kỹ thuật viên và theo dõi tiến độ'}
              {activeSection === 'history' && 'Rà soát lịch sử bảo dưỡng, sử dụng và điều chuyển trang bị'}
              {activeSection === 'ai' && 'Phân tích AI và đề xuất ưu tiên xử lý theo mức độ rủi ro'}
            </p>
          </div>
          <button
            type="button"
            className="sm-btn sm-btn--primary eqm-btn eqm-btn--primary"
            onClick={() => {
              setActiveSection('inventory');
              setInventoryTab('all');
              setSelectedEquipment(null);
            }}
          >
            <span className="sm-btn__icon">{Icons.equipment}</span>
            Trung tâm trang bị
          </button>
        </header>
        <div className="eqm-content">
          {activeSection === 'dashboard' && renderDashboard()}
          {activeSection === 'inventory' && renderInventory()}
          {activeSection === 'maintenance' && renderMaintenance()}
          {activeSection === 'history' && renderHistory()}
          {activeSection === 'ai' && renderAI()}
        </div>
      </main>
      {showScheduleModal && renderScheduleModal()}
      {showCompleteMaintenanceModal && renderCompleteMaintenanceModal()}
      {showMovementModal && renderMovementModal()}
      {showQRModal && renderQRModal()}

      {/* Toast Notification */}
      {toast.show && (
        <div className={`eqm-toast eqm-toast--${toast.type}`}>
          <div className="eqm-toast__icon">
            {toast.type === 'success' ? Icons.checkCircle : toast.type === 'error' ? Icons.alertTriangle : Icons.activity}
          </div>
          <span className="eqm-toast__message">{toast.message}</span>
          <button className="eqm-toast__close" onClick={() => setToast(t => ({ ...t, show: false }))}>{Icons.x}</button>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog.show && (
        <div className="eqm-modal-overlay eqm-confirm-overlay" onClick={() => setConfirmDialog({ show: false, message: '', onConfirm: null })}>
          <div className="eqm-confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="eqm-confirm-dialog__icon">{Icons.alertTriangle}</div>
            <h3 className="eqm-confirm-dialog__title">Xác nhận</h3>
            <p className="eqm-confirm-dialog__message">{confirmDialog.message}</p>
            <div className="eqm-confirm-dialog__actions">
              <button className="eqm-btn eqm-btn--ghost" onClick={() => setConfirmDialog({ show: false, message: '', onConfirm: null })}>Hủy</button>
              <button className="eqm-btn eqm-btn--danger" onClick={confirmDialog.onConfirm}>Xác nhận</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EquipmentModule;
