import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import LogoPng from '../Images/Logo.png';
import ViDatePicker from '../components/ViDatePicker.jsx';
import ViMonthPicker from '../components/ViMonthPicker.jsx';
import ForceMonitoringCommandCenter from './forceMonitoring/ForceMonitoringCommandCenter.jsx';
import realtimeFallback from '../services/realtimeFallback.js';
import { hasUnsavedRecordInput, toggleSort } from './rewardDisciplineUiLogic.js';
import RewardsPanel from './reward-discipline/RewardsPanel.jsx';
import DisciplinePanel from './reward-discipline/DisciplinePanel.jsx';
import './SoldierModule.css';
import './SoldierPayroll.css';

// ============================================
// SVG ICONS - Thống nhất cho toàn hệ thống
// ============================================
const Icons = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  ),
  organization: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  ),
  requests: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="12" y1="18" x2="12" y2="12" />
      <line x1="9" y1="15" x2="15" y2="15" />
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
  attendance: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  payrolls: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),
  soldiers: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  upload: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  print: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  edit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  alert: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  archive: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="21 8 21 21 3 21 3 8" />
      <rect x="1" y="3" width="22" height="5" />
      <line x1="10" y1="12" x2="14" y2="12" />
    </svg>
  ),
  fitness: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 6.5h11" />
      <path d="M6.5 17.5h11" />
      <path d="M4 10h3v4H4z" />
      <path d="M17 10h3v4h-3z" />
      <path d="M7 8h10v8H7z" />
    </svg>
  ),
  training: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  certificate: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  chevronRight: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
  chevronDown: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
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
  star: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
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
  filter: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  ),
  sort: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="11" y2="6" />
      <line x1="4" y1="12" x2="11" y2="12" />
      <line x1="4" y1="18" x2="13" y2="18" />
      <polyline points="15 15 18 18 21 15" />
      <line x1="18" y1="6" x2="18" y2="18" />
    </svg>
  ),
  eye: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  mapPin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  restore: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </svg>
  ),
  award: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="7" />
      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
    </svg>
  ),
  briefcase: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  ),
  target: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  anchor: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5" r="3" />
      <line x1="12" y1="22" x2="12" y2="8" />
      <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
    </svg>
  ),
  plane: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
    </svg>
  ),
  qrCode: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="8" height="8" rx="1" /><rect x="14" y="2" width="8" height="8" rx="1" /><rect x="2" y="14" width="8" height="8" rx="1" />
      <path d="M14 14h2v2h-2z" /><path d="M20 14h2v2h-2z" /><path d="M14 20h2v2h-2z" /><path d="M20 20h2v2h-2z" /><path d="M17 17h2v2h-2z" />
    </svg>
  ),
  tag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  ),
  heart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),
};

const DashboardHorizontalBars = memo(function DashboardHorizontalBars({ items, valueKey, labelKey, fillClass, emptyText }) {
  if (!items.length) return <p className="sm-chart-empty">{emptyText}</p>;
  const maxValue = Math.max(...items.map((item) => Number(item[valueKey] || 0)), 1);
  return items.map((item) => (
    <div key={`${item[labelKey]}-${item[valueKey]}`} className="sm-hbar">
      <span className="sm-hbar__label" title={item[labelKey]}>{item[labelKey]}</span>
      <div className="sm-hbar__track">
        <div className={`sm-hbar__fill ${fillClass}`} style={{ width: `${(Number(item[valueKey] || 0) / maxValue) * 100}%` }} />
      </div>
      <strong className="sm-hbar__count">{item[valueKey]}</strong>
    </div>
  ));
});

const DashboardDonutLegend = memo(function DashboardDonutLegend({ data, colors, totalLabel, valueFormatter }) {
  if (!data.length) return <p className="sm-chart-empty">Chưa có dữ liệu</p>;
  let offset = 0;
  const total = data.reduce((sum, item) => sum + (item.count || 0), 0) || 1;
  return (
    <>
      <div className="sm-donut-chart sm-donut-chart--lg">
        <svg viewBox="0 0 200 200" className="sm-donut-svg">
          {data.map((item, idx) => {
            const pct = ((item.count || 0) / total) * 100;
            const dashArray = `${pct * 3.14} ${314 - pct * 3.14}`;
            const dashOffset = -offset * 3.14;
            offset += pct;
            return (
              <circle
                key={`${item.label}-${idx}`}
                cx="100"
                cy="100"
                r="50"
                fill="none"
                stroke={colors[idx % colors.length]}
                strokeWidth="30"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="sm-donut-center">
          <strong>{total}</strong>
          <span>{totalLabel}</span>
        </div>
      </div>
      <div className="sm-chart-legend">
        {data.map((item, idx) => (
          <div key={`${item.label}-legend-${idx}`} className="sm-chart-legend__item">
            <span className="sm-chart-legend__dot" style={{ background: colors[idx % colors.length] }} />
            <span className="sm-chart-legend__label">{item.label}</span>
            <strong className="sm-chart-legend__value">{valueFormatter ? valueFormatter(item) : item.count}</strong>
          </div>
        ))}
      </div>
    </>
  );
});

const DashboardDistributionCard = memo(function DashboardDistributionCard({ title, icon, rows, tone = 'primary', emptyText = 'Chưa có dữ liệu' }) {
  return (
    <section className={`sm-panel sm-panel--dark sm-panel--distribution sm-panel--distribution-${tone}`}>
      <div className="sm-panel__header">
        <div className="sm-panel__title"><span className="sm-panel__icon">{icon}</span><h3>{title}</h3></div>
      </div>
      <div className="sm-distribution-list">
        {rows.length > 0 ? rows.map((row) => (
          <div key={`${title}-${row.label}`} className="sm-distribution-item">
            <div className="sm-distribution-item__top">
              <span className="sm-distribution-item__label" title={row.label}>{row.label}</span>
              <span className="sm-distribution-item__value">{row.valueText || `${row.value}`}</span>
            </div>
            <div className="sm-distribution-item__bar">
              <div className="sm-distribution-item__fill" style={{ width: `${Math.max(2, row.percent || 0)}%` }} />
            </div>
            <div className="sm-distribution-item__meta">{row.percent || 0}%</div>
          </div>
        )) : <p className="sm-chart-empty">{emptyText}</p>}
      </div>
    </section>
  );
});
// ============================================
// QR CODE HELPER — uses 'qrcode' library for real scannable QR
// Outputs a human-readable formatted text (not raw JSON)
// ============================================
function buildSoldierQRData(soldier) {
  const lines = [
    '══════════════════════════',
    '   THÔNG TIN QUÂN NHÂN   ',
    '══════════════════════════',
    '',
    `Họ và tên  : ${soldier.full_name || ''}`,
    `Số hiệu   : ${soldier.service_number || ''}`,
    `Cấp bậc   : ${soldier.rank || ''}`,
    `Đơn vị    : ${soldier.unit || ''}`,
    `Chức vụ   : ${soldier.position || ''}`,
    `Binh chủng : ${soldier.branch || ''}`,
  ];
  if (soldier.date_of_birth) {
    const dob = new Date(soldier.date_of_birth);
    lines.push(`Ngày sinh  : ${dob.toLocaleDateString('vi-VN')}`);
  }
  if (soldier.enlistment_date) {
    const enl = new Date(soldier.enlistment_date);
    lines.push(`Nhập ngũ   : ${enl.toLocaleDateString('vi-VN')}`);
  }
  if (soldier.id_number)   lines.push(`CMND/CCCD  : ${soldier.id_number}`);
  if (soldier.blood_type)  lines.push(`Nhóm máu   : ${soldier.blood_type}`);
  if (soldier.contact_phone) lines.push(`Điện thoại : ${soldier.contact_phone}`);
  if (soldier.work_email)  lines.push(`Email      : ${soldier.work_email}`);
  lines.push('', `Trạng thái : ${soldier.status || ''}`);
  lines.push(`SSCĐ       : ${soldier.readiness_level || ''}`);
  lines.push('', '══════════════════════════');
  lines.push('   HỆ THỐNG QUÂN ĐỘI v1.0   ');
  lines.push('══════════════════════════');
  return lines.join('\n');
}

// ============================================
// CONSTANTS & CONFIGURATIONS
// ============================================
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Bảng điều hành', icon: 'dashboard' },
  { id: 'organization', label: 'Cơ cấu đơn vị', icon: 'organization' },
  { id: 'requests', label: 'Yêu cầu quân nhân', icon: 'requests' },
  { id: 'calendar', label: 'Lịch tác chiến', icon: 'calendar' },
  { id: 'attendance', label: 'Giám sát lực lượng', icon: 'attendance' },
  { id: 'payrolls', label: 'Chế độ đãi ngộ', icon: 'payrolls' },
  { id: 'soldiers', label: 'Trung tâm quân nhân', icon: 'soldiers' }
];

const TAB_ITEMS = [
  { id: 'all', label: 'Tất cả hồ sơ', icon: 'users' },
  { id: 'create', label: 'Thêm quân nhân', icon: 'plus' },
  { id: 'find', label: 'Tìm kiếm nhanh', icon: 'search' },
  { id: 'archive', label: 'Lưu trữ', icon: 'archive' },
  { id: 'rewards', label: 'Khen thưởng', icon: 'award' },
  { id: 'discipline', label: 'Kỷ luật', icon: 'shield' }
];

const SOLDIER_TABLE_COLUMN_COUNT = 36;

const REQUEST_FORM_INITIAL = { type: '', soldier_name: '', from_unit: '', to_unit: '', reason: '' };
const EVENT_FORM_INITIAL = {
  title: '',
  start_date: '',
  end_date: '',
  start_time: '',
  end_time: '',
  location: '',
  type: 'training',
  unit: '',
  participants: '',
  setup: {
    objective: '',
    requires_checkin: true,
    required_items: '',
    screening_scope: '',
    requires_symptom_form: true,
    required_documents: '',
    agenda: '',
    confirm_deadline: '',
    materials: '',
    format: '',
    scoring_rule: '',
    registration_deadline: ''
  }
};

const REWARD_FORM_INITIAL = {
  target_type: 'individual',
  target_soldier_id: '',
  target_unit: '',
  soldier_id: '',
  decision_number: '',
  decision_date: '',
  issued_by: '',
  effective_from: '',
  effective_to: '',
  attachments: [],
  reward_type: '',
  reason: '',
  level: '',
  status: 'pending',
  notes: '',
  payroll_impact_enabled: false,
  payroll_impact_type: 'bonus',
  payroll_impact_calc_type: 'fixed_amount',
  payroll_impact_scope: 'one-time',
  payroll_impact_apply_statuses: ['approved', 'executed'],
  payroll_impact_value: '',
  payroll_impact_amount: '',
  payroll_impact_start_period: '',
  payroll_impact_end_period: ''
};

const DISCIPLINE_FORM_INITIAL = {
  target_type: 'individual',
  target_soldier_id: '',
  target_unit: '',
  soldier_id: '',
  decision_number: '',
  decision_date: '',
  issued_by: '',
  effective_from: '',
  effective_to: '',
  attachments: [],
  violation_type: '',
  reason: '',
  disciplinary_action: '',
  level: '',
  status: 'pending',
  notes: '',
  payroll_impact_enabled: false,
  payroll_impact_type: 'deduction',
  payroll_impact_calc_type: 'fixed_amount',
  payroll_impact_scope: 'one-time',
  payroll_impact_apply_statuses: ['approved', 'executed'],
  payroll_impact_value: '',
  payroll_impact_amount: '',
  payroll_impact_start_period: '',
  payroll_impact_end_period: ''
};

const EVENT_TYPE_BADGE_MAP = {
  training: { tone: 'warning', label: 'Huấn luyện' },
  health: { tone: 'success', label: 'Y tế' },
  meeting: { tone: 'info', label: 'Họp' },
  competition: { tone: 'info', label: 'Thi đua' }
};

const PAYROLL_TASK_ALLOWANCE_SAMPLE = {
  TRUC_BAN: 150000,
  TRUC_DOAN: 180000,
  CONG_TAC: 220000,
  HUAN_LUYEN: 90000,
  NHIEM_VU_DAC_BIET: 350000
};

const SOLDIER_CONFIG_KEYS = {
  payroll: 'forceops.payroll.config.v2',
  lockedMonths: 'forceops.duty.locked-months.v1'
};

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function mergePayrollConfig(baseConfig, incomingConfig) {
  const incoming = incomingConfig && typeof incomingConfig === 'object' ? incomingConfig : {};
  return {
    ...baseConfig,
    ...incoming,
    phu_cap_truc: Number(incoming?.phu_cap_truc || baseConfig?.phu_cap_truc || PAYROLL_TASK_ALLOWANCE_SAMPLE.TRUC_BAN),
    phu_cap_theo_loai_nhiem_vu: {
      ...PAYROLL_TASK_ALLOWANCE_SAMPLE,
      ...baseConfig?.phu_cap_theo_loai_nhiem_vu,
      ...(incoming?.phu_cap_theo_loai_nhiem_vu || {})
    }
  };
}

const EVENT_ACTION_LABELS = {
  checkin_training: 'Xác nhận tham gia huấn luyện',
  report_absence: 'Báo vắng huấn luyện',
  submit_training_note: 'Gửi ghi chú huấn luyện',
  confirm_health_attendance: 'Xác nhận đã kiểm tra y tế',
  report_health_issue: 'Báo vấn đề sức khỏe',
  confirm_meeting_attendance: 'Xác nhận tham dự họp',
  submit_meeting_question: 'Gửi câu hỏi họp',
  register_competition: 'Xác nhận đăng ký thi đua',
  submit_competition_result: 'Xác nhận nộp kết quả thi đua'
};

function splitCsvText(value) {
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function stringifyCsv(values) {
  if (!Array.isArray(values)) return String(values || '');
  return values.join(', ');
}

function downloadCsvText(content, fileName) {
  const blob = new Blob([String(content || '')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getEventStartDate(event = {}) {
  return event.start_date || event.date || '';
}

function getEventEndDate(event = {}) {
  return event.end_date || getEventStartDate(event);
}

function getEventStartTime(event = {}) {
  return event.start_time || event.time || '';
}

function getEventEndTime(event = {}) {
  return event.end_time || '';
}

function buildEventSetupPayload(form) {
  const type = form?.type;
  const setup = form?.setup || {};
  if (type === 'training') {
    return {
      objective: setup.objective,
      requires_checkin: Boolean(setup.requires_checkin),
      required_items: splitCsvText(setup.required_items)
    };
  }
  if (type === 'health') {
    return {
      screening_scope: setup.screening_scope,
      requires_symptom_form: Boolean(setup.requires_symptom_form),
      required_documents: splitCsvText(setup.required_documents)
    };
  }
  if (type === 'meeting') {
    return {
      agenda: setup.agenda,
      confirm_deadline: setup.confirm_deadline,
      materials: splitCsvText(setup.materials)
    };
  }
  if (type === 'competition') {
    return {
      format: setup.format,
      scoring_rule: setup.scoring_rule,
      registration_deadline: setup.registration_deadline
    };
  }
  return {};
}

function eventToFormValue(event = {}) {
  const setup = event.setup || {};
  return {
    title: event.title || '',
    start_date: getEventStartDate(event),
    end_date: getEventEndDate(event),
    start_time: getEventStartTime(event),
    end_time: getEventEndTime(event),
    location: event.location || '',
    type: event.type || 'training',
    unit: event.unit || '',
    participants: event.participants == null ? '' : String(event.participants),
    setup: {
      objective: setup.objective || '',
      requires_checkin: setup.requires_checkin !== false,
      required_items: stringifyCsv(setup.required_items),
      screening_scope: setup.screening_scope || '',
      requires_symptom_form: setup.requires_symptom_form !== false,
      required_documents: stringifyCsv(setup.required_documents),
      agenda: setup.agenda || '',
      confirm_deadline: setup.confirm_deadline || '',
      materials: stringifyCsv(setup.materials),
      format: setup.format || '',
      scoring_rule: setup.scoring_rule || '',
      registration_deadline: setup.registration_deadline || ''
    }
  };
}

function isDateInEventRange(dateStr, event = {}) {
  const start = getEventStartDate(event);
  const end = getEventEndDate(event);
  if (!start || !dateStr) return false;
  return dateStr >= start && dateStr <= (end || start);
}

function formatEventDateRange(event = {}) {
  const start = getEventStartDate(event);
  const end = getEventEndDate(event);
  if (!start) return '—';
  const startText = new Date(start).toLocaleDateString('vi-VN');
  if (!end || end === start) return startText;
  return `${startText} → ${new Date(end).toLocaleDateString('vi-VN')}`;
}

function formatEventTimeRange(event = {}) {
  const start = getEventStartTime(event);
  const end = getEventEndTime(event);
  if (!start && !end) return '—';
  if (!end) return start || '—';
  return `${start || '--:--'} - ${end}`;
}

function formatEventInteractionAction(action = '') {
  return EVENT_ACTION_LABELS[action] || action || 'Chưa xác định';
}

function formatEventRoleLabel(role = '') {
  const normalized = String(role || '').toLowerCase().trim();
  if (!normalized) return 'Hệ thống';
  if (normalized === 'commander') return 'Chỉ huy';
  if (normalized === 'system_admin' || normalized === 'admin') return 'Quản trị hệ thống';
  if (normalized === 'operator') return 'Quân nhân';
  return role;
}

function normalizeEventDisplayText(value = '') {
  const raw = String(value || '').trim();
  if (!raw) return raw;

  const replacements = [
    [/\[SEED_MONITORING\]\s*/gi, '[Giám sát hệ thống] '],
    [/\bHop\b/gi, 'Họp'],
    [/\bphoi hop\b/gi, 'phối hợp'],
    [/\blien nganh\b/gi, 'liên ngành'],
    [/\bbao dam\b/gi, 'bảo đảm'],
    [/\bkhu vuc\b/gi, 'khu vực'],
    [/\bCong an\b/gi, 'Công an'],
    [/\bdia phuong\b/gi, 'địa phương'],
    [/\bSo chi huy\b/gi, 'Sở chỉ huy'],
    [/\bPhoi hop\b/gi, 'Phối hợp'],
    [/\bxu ly\b/gi, 'xử lý'],
    [/\btinh huong\b/gi, 'tình huống'],
    [/\bdoi tuong\b/gi, 'đối tượng'],
    [/\bvi pham\b/gi, 'vi phạm'],
    [/\bDa xac nhan tham gia\b/gi, 'Đã xác nhận tham gia'],
    [/\bBao cao can bo sung luc luong\b/gi, 'Báo cáo cần bổ sung lực lượng']
  ];

  return replacements.reduce((acc, [pattern, replacement]) => acc.replace(pattern, replacement), raw);
}

function buildEventSetupDetails(event = {}) {
  const type = event?.type;
  const setup = event?.setup || {};
  if (type === 'training') {
    return [
      { label: 'Mục tiêu huấn luyện', value: setup.objective || 'Chưa cập nhật' },
      { label: 'Yêu cầu điểm danh', value: setup.requires_checkin ? 'Bắt buộc' : 'Không bắt buộc' },
      { label: 'Vật dụng bắt buộc', value: stringifyCsv(setup.required_items) || 'Không yêu cầu' }
    ];
  }
  if (type === 'health') {
    return [
      { label: 'Phạm vi khám / kiểm tra', value: setup.screening_scope || 'Chưa cập nhật' },
      { label: 'Khai báo triệu chứng', value: setup.requires_symptom_form ? 'Bắt buộc' : 'Không bắt buộc' },
      { label: 'Giấy tờ yêu cầu', value: stringifyCsv(setup.required_documents) || 'Không yêu cầu' }
    ];
  }
  if (type === 'meeting') {
    return [
      { label: 'Nội dung cuộc họp', value: setup.agenda || 'Chưa cập nhật' },
      { label: 'Hạn xác nhận tham dự', value: setup.confirm_deadline || 'Chưa đặt' },
      { label: 'Tài liệu cần đọc trước', value: stringifyCsv(setup.materials) || 'Không có' }
    ];
  }
  if (type === 'competition') {
    return [
      { label: 'Thể thức thi đua', value: setup.format || 'Chưa cập nhật' },
      { label: 'Quy tắc chấm điểm', value: setup.scoring_rule || 'Chưa cập nhật' },
      { label: 'Hạn đăng ký', value: setup.registration_deadline || 'Chưa đặt' }
    ];
  }
  return [];
}

const SOLDIER_FIELD_GROUPS = [
  {
    title: 'Lý lịch cơ bản',
    icon: 'soldiers',
    fields: [
      'soldier_photo',
      'full_name',
      'service_number',
      'date_of_birth',
      'age_display',
      'birthday_info',
      'gender',
      'id_number',
      'marital_status',
      'children_count',
      'ethnicity',
      'religion',
      'nationality'
    ]
  },
  {
    title: 'Đơn vị & nhiệm vụ',
    icon: 'organization',
    fields: [
      'rank',
      'unit',
      'position',
      'branch',
      'status',
      'readiness_level',
      'enlistment_date',
      'discharge_date',
      'enlistment_status'
    ]
  },
  {
    title: 'Hồ sơ kỹ thuật viên bảo dưỡng',
    icon: 'briefcase',
    fields: [
      'maintenance_is_technician',
      'maintenance_level',
      'maintenance_workshop_unit',
      'maintenance_availability',
      'maintenance_current_workload',
      'maintenance_is_team_lead',
      'maintenance_specialties',
      'maintenance_equipment_categories',
      'maintenance_notes'
    ]
  },
  {
    title: 'Hồ sơ quản lý kho',
    icon: 'archive',
    fields: [
      'warehouse_is_manager',
      'warehouse_unit'
    ]
  },
  {
    title: 'Liên lạc & Địa chỉ',
    icon: 'phone',
    fields: ['contact_phone', 'work_email', 'emergency_contact', 'street_number', 'ward', 'province', 'address']
  },
  {
    title: 'Hành chính & Hồ sơ',
    icon: 'archive',
    fields: ['social_security_number', 'tax_code', 'related_documents']
  },
  {
    title: 'Thể lực & Sức khỏe',
    icon: 'fitness',
    fields: ['height_cm', 'weight_kg', 'bmi_display', 'health_classification_display', 'blood_type', 'health_vision_left', 'health_vision_right', 'health_hearing', 'health_dental', 'health_chronic', 'health_allergy', 'health_surgical_history']
  },
  {
    title: 'Tài chính & Ngân hàng',
    icon: 'payrolls',
    fields: ['starting_salary', 'current_salary', 'bank_account', 'bank_name']
  },
  {
    title: 'Thông tin gia đình',
    icon: 'users',
    fields: ['family_info']
  }
];

const TIMELINE_VARIANTS = [
  { key: 'ready', label: 'Trực SSCĐ' },
  { key: 'training', label: 'Huấn luyện' },
  { key: 'mission', label: 'Công tác' },
  { key: 'leave', label: 'Nghỉ phép' },
  { key: 'transfer', label: 'Điều động' }
];

const FIELD_LABELS = {
  full_name: 'Họ và tên',
  service_number: 'Số hiệu quân nhân',
  date_of_birth: 'Ngày sinh',
  gender: 'Giới tính',
  id_number: 'Số CMND/CCCD',
  marital_status: 'Tình trạng hôn nhân',
  children_count: 'Số người con',
  ethnicity: 'Dân tộc',
  religion: 'Tôn giáo',
  nationality: 'Quốc tịch',
  rank: 'Cấp bậc',
  unit: 'Đơn vị',
  position: 'Chức vụ',
  branch: 'Binh chủng',
  warehouse_is_manager: 'Là người quản lý kho',
  warehouse_unit: 'Kho phụ trách',
  readiness_level: 'Mức sẵn sàng chiến đấu',
  status: 'Tình trạng công tác',
  enlistment_date: 'Ngày nhập ngũ',
  discharge_date: 'Ngày xuất ngũ (nếu có)',
  enlistment_status: 'Trạng thái nhập ngũ',
  maintenance_is_technician: 'Là kỹ thuật viên bảo dưỡng',
  maintenance_specialties: 'Chuyên môn kỹ thuật (phân tách bằng dấu phẩy)',
  maintenance_equipment_categories: 'Nhóm trang bị phụ trách (phân tách bằng dấu phẩy)',
  maintenance_level: 'Bậc kỹ thuật',
  maintenance_workshop_unit: 'Tổ/Bộ phận bảo dưỡng',
  maintenance_availability: 'Trạng thái sẵn sàng',
  maintenance_current_workload: 'Tải công việc hiện tại',
  maintenance_is_team_lead: 'Trưởng nhóm kỹ thuật',
  maintenance_notes: 'Ghi chú năng lực bảo dưỡng',
  height_cm: 'Chiều cao (cm)',
  weight_kg: 'Cân nặng (kg)',
  blood_type: 'Nhóm máu',
  bmi_display: 'Chỉ số BMI',
  health_classification_display: 'Phân loại sức khỏe',
  health_vision_left: 'Thị lực mắt trái',
  health_vision_right: 'Thị lực mắt phải',
  health_hearing: 'Thính lực',
  health_dental: 'Răng miệng',
  health_chronic: 'Bệnh mãn tính',
  health_allergy: 'Dị ứng',
  health_surgical_history: 'Tiền sử phẫu thuật',
  contact_phone: 'Số điện thoại',
  work_email: 'Email công việc',
  emergency_contact: 'Liên hệ khẩn cấp',
  street_number: 'Số nhà/Đường',
  ward: 'Phường/Xã',
  province: 'Tỉnh/Thành phố',
  address: 'Địa chỉ thường trú',
  social_security_number: 'Số BHXH',
  tax_code: 'Mã số thuế',
  related_documents: 'Hồ sơ liên quan',
  soldier_photo: 'Ảnh quân nhân',
  age_display: 'Tuổi',
  birthday_info: 'Sinh nhật',
  starting_salary: 'Lương khởi điểm',
  current_salary: 'Lương hiện tại',
  bank_account: 'Số tài khoản',
  bank_name: 'Ngân hàng',
  family_info: 'Thông tin gia đình'
};

const FIELD_TYPES = {
  date_of_birth: 'date',
  enlistment_date: 'date',
  discharge_date: 'date',
  children_count: 'number',
  maintenance_current_workload: 'number',
  height_cm: 'number',
  weight_kg: 'number',
  starting_salary: 'number',
  current_salary: 'number',
  contact_phone: 'tel',
  emergency_contact: 'tel',
  work_email: 'email'
};

const TEXTAREA_FIELDS = new Set(['address', 'related_documents', 'health_chronic', 'health_allergy', 'health_surgical_history', 'maintenance_specialties', 'maintenance_equipment_categories', 'maintenance_notes']);
const FULL_WIDTH_FIELDS = new Set(['address', 'related_documents', 'soldier_photo', 'family_info', 'health_chronic', 'health_allergy', 'health_surgical_history', 'maintenance_specialties', 'maintenance_equipment_categories', 'maintenance_notes']);
const COMPUTED_FIELDS = new Set(['age_display', 'birthday_info', 'bmi_display', 'health_classification_display']);
const SOLDIER_PHOTO_MAX_SIZE = 5 * 1024 * 1024;
const FIELD_INPUT_PROPS = {
  children_count: { min: 0, step: 1 },
  height_cm: { min: 0, step: 1 },
  weight_kg: { min: 0, step: 0.1 },
  starting_salary: { min: 0, step: 100000 },
  current_salary: { min: 0, step: 100000 },
  health_vision_left: { min: 0, max: 10, step: 0.1, placeholder: 'VD: 10/10' },
  health_vision_right: { min: 0, max: 10, step: 0.1, placeholder: 'VD: 10/10' }
};

const FAMILY_OCCUPATION_OPTIONS = [
  'Nông dân', 'Công nhân', 'Cán bộ/Công chức', 'Giáo viên', 'Bác sĩ/Y tá',
  'Bộ đội/Công an', 'Kinh doanh/Buôn bán', 'Kỹ sư', 'Lái xe', 'Nội trợ',
  'Hưu trí', 'Sinh viên/Học sinh', 'Thợ thủ công', 'Ngư dân', 'Khác'
];

const FAMILY_RELATIONSHIP_OPTIONS = [
  'Anh trai', 'Chị gái', 'Em trai', 'Em gái'
];

const FAMILY_HOMETOWN_OPTIONS = [
  '01 - Hà Nội', '02 - Hà Giang', '04 - Cao Bằng', '06 - Bắc Kạn',
  '08 - Tuyên Quang', '10 - Lào Cai', '11 - Điện Biên', '12 - Lai Châu',
  '14 - Sơn La', '15 - Yên Bái', '17 - Hoà Bình', '19 - Thái Nguyên',
  '20 - Lạng Sơn', '22 - Quảng Ninh', '24 - Bắc Giang', '25 - Phú Thọ',
  '26 - Vĩnh Phúc', '27 - Bắc Ninh', '30 - Hải Dương', '31 - Hải Phòng',
  '33 - Hưng Yên', '34 - Thái Bình', '35 - Hà Nam', '36 - Nam Định',
  '37 - Ninh Bình', '38 - Thanh Hóa', '40 - Nghệ An', '42 - Hà Tĩnh',
  '44 - Quảng Bình', '45 - Quảng Trị', '46 - Thừa Thiên Huế',
  '48 - Đà Nẵng', '49 - Quảng Nam', '51 - Quảng Ngãi', '52 - Bình Định',
  '54 - Phú Yên', '56 - Khánh Hòa', '58 - Ninh Thuận', '60 - Bình Thuận',
  '62 - Kon Tum', '64 - Gia Lai', '66 - Đắk Lắk', '67 - Đắk Nông',
  '68 - Lâm Đồng', '70 - Bình Phước', '72 - Tây Ninh', '74 - Bình Dương',
  '75 - Đồng Nai', '77 - Bà Rịa - Vũng Tàu', '79 - TP. Hồ Chí Minh',
  '80 - Long An', '82 - Tiền Giang', '83 - Bến Tre', '84 - Trà Vinh',
  '86 - Vĩnh Long', '87 - Đồng Tháp', '89 - An Giang',
  '91 - Kiên Giang', '92 - Cần Thơ', '93 - Hậu Giang',
  '94 - Sóc Trăng', '95 - Bạc Liêu', '96 - Cà Mau'
];

const calculateBMI = (heightCm, weightKg) => {
  const h = parseFloat(heightCm);
  const w = parseFloat(weightKg);
  if (!h || !w || h <= 0 || w <= 0) return null;
  const heightM = h / 100;
  return w / (heightM * heightM);
};

const classifyHealth = (bmi) => {
  if (!bmi) return '';
  const val = parseFloat(bmi);
  if (val < 18.5) return 'Gầy - Loại 3';
  if (val < 23) return 'Bình thường - Loại 1';
  if (val < 25) return 'Thừa cân - Loại 2';
  if (val < 30) return 'Béo phì độ I - Loại 3';
  return 'Béo phì độ II+ - Loại 4';
};

// Hệ số lương theo cấp bậc quân hàm (Quyết định của Chính phủ về phụ cấp quân nhân)
const RANK_SALARY_COEFFICIENT = {
  'Đại tướng':    10.4,
  'Thượng tướng': 9.8,
  'Trung tướng':  9.2,
  'Thiếu tướng':  8.6,
  'Đại tá':       8.0,
  'Thượng tá':    7.3,
  'Trung tá':     6.6,
  'Thiếu tá':     6.0,
  'Đại úy':       5.4,
  'Thượng úy':    5.0,
  'Trung úy':     4.6,
  'Thiếu úy':     4.2,
  'Thượng sĩ':    3.8,
  'Trung sĩ':     3.5,
  'Hạ sĩ':        3.2,
  'Binh nhất':    2.8,
  'Binh nhì':     2.5,
};

const PAYROLL_RANK_TABLE = [
  { rank: 'Đại tướng', heSo: 10.4, mucLuong: 26282880 },
  { rank: 'Thượng tướng', heSo: 9.8, mucLuong: 24766560 },
  { rank: 'Trung tướng', heSo: 9.2, mucLuong: 23250240 },
  { rank: 'Thiếu tướng', heSo: 8.6, mucLuong: 21733920 },
  { rank: 'Đại tá', heSo: 8.0, mucLuong: 20217600 },
  { rank: 'Thượng tá', heSo: 7.3, mucLuong: 18448560 },
  { rank: 'Trung tá', heSo: 6.6, mucLuong: 16679520 },
  { rank: 'Thiếu tá', heSo: 6.0, mucLuong: 15163200 },
  { rank: 'Đại úy', heSo: 5.4, mucLuong: 13646880 },
  { rank: 'Thượng úy', heSo: 5.0, mucLuong: 12636000 },
  { rank: 'Trung úy', heSo: 4.6, mucLuong: 11625120 },
  { rank: 'Thiếu úy', heSo: 4.2, mucLuong: 10614240 },
  { rank: 'Thượng sĩ', heSo: 3.8, mucLuong: 9603360 },
  { rank: 'Trung sĩ', heSo: 3.5, mucLuong: 8845200 },
  { rank: 'Hạ sĩ', heSo: 3.2, mucLuong: 8087040 }
];

const SELECT_OPTIONS = {
  rank: [
    'Binh nhì', 'Binh nhất', 'Hạ sĩ', 'Trung sĩ', 'Thượng sĩ',
    'Thiếu úy', 'Trung úy', 'Thượng úy', 'Đại úy',
    'Thiếu tá', 'Trung tá', 'Thượng tá', 'Đại tá',
    'Thiếu tướng', 'Trung tướng', 'Thượng tướng', 'Đại tướng'
  ],
  branch: ['Lục quân', 'Hải quân', 'Phòng không - Không quân', 'Bộ đội Biên phòng', 'Cảnh sát biển', 'Đặc công'],
  status: ['active', 'reserve', 'training', 'leave', 'discharged', 'inactive'],
  readiness_level: ['A', 'B', 'C', 'D'],
  gender: ['Nam', 'Nữ'],
  blood_type: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  marital_status: ['Độc thân', 'Đã kết hôn', 'Ly hôn', 'Góa'],
  enlistment_status: ['Đang tại ngũ', 'Chuẩn bị nhập ngũ', 'Hoàn tất nghĩa vụ', 'Tạm hoãn', 'Dự bị'],
  health_hearing: ['Bình thường', 'Giảm nhẹ', 'Giảm trung bình', 'Giảm nặng'],
  health_dental: ['Tốt', 'Trung bình', 'Kém', 'Cần điều trị'],
  maintenance_is_technician: ['true', 'false'],
  warehouse_is_manager: ['false', 'true'],
  warehouse_unit: Array.from({ length: 10 }, (_, idx) => `Kho số ${idx + 1}`),
  maintenance_is_team_lead: ['true', 'false'],
  maintenance_level: ['junior', 'intermediate', 'senior'],
  maintenance_availability: ['available', 'busy', 'off'],
  bank_name: [
    'Vietcombank (VCB)', 'VietinBank (CTG)', 'BIDV', 'Agribank',
    'Techcombank (TCB)', 'MB Bank', 'ACB', 'Sacombank (STB)',
    'VPBank', 'TPBank', 'HDBank', 'SHB', 'SeABank',
    'LienVietPostBank', 'OCB', 'MSB', 'Eximbank (EIB)',
    'VIB', 'NCB', 'BaoVietBank', 'PVcomBank', 'ABBank'
  ],
  province: [
    '01 - Hà Nội', '02 - Hà Giang', '04 - Cao Bằng', '06 - Bắc Kạn',
    '08 - Tuyên Quang', '10 - Lào Cai', '11 - Điện Biên', '12 - Lai Châu',
    '14 - Sơn La', '15 - Yên Bái', '17 - Hoà Bình', '19 - Thái Nguyên',
    '20 - Lạng Sơn', '22 - Quảng Ninh', '24 - Bắc Giang', '25 - Phú Thọ',
    '26 - Vĩnh Phúc', '27 - Bắc Ninh', '30 - Hải Dương', '31 - Hải Phòng',
    '33 - Hưng Yên', '34 - Thái Bình', '35 - Hà Nam', '36 - Nam Định',
    '37 - Ninh Bình', '38 - Thanh Hóa', '40 - Nghệ An', '42 - Hà Tĩnh',
    '44 - Quảng Bình', '45 - Quảng Trị', '46 - Thừa Thiên Huế',
    '48 - Đà Nẵng', '49 - Quảng Nam', '51 - Quảng Ngãi', '52 - Bình Định',
    '54 - Phú Yên', '56 - Khánh Hòa', '58 - Ninh Thuận', '60 - Bình Thuận',
    '62 - Kon Tum', '64 - Gia Lai', '66 - Đắk Lắk', '67 - Đắk Nông',
    '68 - Lâm Đồng', '70 - Bình Phước', '72 - Tây Ninh', '74 - Bình Dương',
    '75 - Đồng Nai', '77 - Bà Rịa - Vũng Tàu', '79 - TP. Hồ Chí Minh',
    '80 - Long An', '82 - Tiền Giang', '83 - Bến Tre', '84 - Trà Vinh',
    '86 - Vĩnh Long', '87 - Đồng Tháp', '89 - An Giang',
    '91 - Kiên Giang', '92 - Cần Thơ', '93 - Hậu Giang',
    '94 - Sóc Trăng', '95 - Bạc Liêu', '96 - Cà Mau'
  ]
};

const FIELD_OPTION_LABELS = {
  maintenance_is_technician: {
    true: 'Có',
    false: 'Không'
  },
  maintenance_is_team_lead: {
    true: 'Có',
    false: 'Không'
  },
  warehouse_is_manager: {
    true: 'Có',
    false: 'Không'
  },
  maintenance_level: {
    junior: 'Cơ bản',
    intermediate: 'Trung cấp',
    senior: 'Cao cấp'
  },
  maintenance_availability: {
    available: 'Sẵn sàng',
    busy: 'Đang bận',
    off: 'Nghỉ/Không trực'
  }
};

const STATUS_LABELS = {
  active: 'Đang công tác',
  reserve: 'Dự bị',
  training: 'Đang huấn luyện',
  leave: 'Nghỉ phép',
  discharged: 'Xuất ngũ',
  inactive: 'Không hoạt động'
};

const REQUIRED_FIELDS = new Set(['full_name', 'service_number', 'rank', 'unit', 'position', 'status', 'readiness_level']);

const ORG_UNIT_LEVELS = [
  { key: 'org_level_1_id', label: 'Quân khu', level: 1 },
  { key: 'org_level_2_id', label: 'Quân đoàn', level: 2 },
  { key: 'org_level_3_id', label: 'Sư đoàn', level: 3 },
  { key: 'org_level_4_id', label: 'Trung đoàn', level: 4 },
  { key: 'org_level_5_id', label: 'Tiểu đoàn', level: 5 },
  { key: 'org_level_6_id', label: 'Đại đội', level: 6 },
  { key: 'org_level_7_id', label: 'Trung đội', level: 7 },
  { key: 'org_level_8_id', label: 'Tiểu đội', level: 8 }
];

const UNITS = [
  'Lữ đoàn 308', 'Lữ đoàn 312', 'Lữ đoàn 316', 'Sư đoàn 390',
  'Quân đoàn 1', 'Quân đoàn 2', 'Quân đoàn 3', 'Quân đoàn 4',
  'Vùng 1 Hải quân', 'Vùng 3 Hải quân', 'Sư đoàn Không quân 370',
  'Trung đoàn Đặc công 198', 'Bộ Chỉ huy Quân sự TP.HCM', 'Bộ Chỉ huy Quân sự Hà Nội'
];

const POSITIONS = [
  'Chiến sĩ', 'Tiểu đội trưởng', 'Trung đội trưởng', 'Đại đội trưởng',
  'Tiểu đoàn trưởng', 'Trung đoàn trưởng', 'Lữ đoàn trưởng', 'Sư đoàn trưởng',
  'Chính trị viên', 'Phó Chỉ huy trưởng', 'Chỉ huy trưởng', 'Tham mưu trưởng'
];

const READINESS_LEVELS = ['A', 'B', 'C', 'D'];

const COMMAND_TIERS = [
  'Quân khu 1',
  'Quân khu 2',
  'Quân khu 3',
  'Quân khu 4',
  'Quân khu 5',,
  'Quân khu 7',,
  'Quân khu 9'
];

const MILITARY_DISTRICTS = [
  'Sư đoàn 3',
  'Sư đoàn 346',
  'Sư đoàn 311',
  'Sư đoàn 338',
  'Sư đoàn 316',
  'Sư đoàn 355',
  'Sư đoàn 304',
  'Sư đoàn 395',
  'Sư đoàn 350',
  'Sư đoàn 324',
  'Sư đoàn 341',
  'Sư đoàn 968',
  'Sư đoàn 2',
  'Sư đoàn 305',
  'Sư đoàn 315',
  'Sư đoàn 5',
  'Sư đoàn 302',
  'Sư đoàn 317',
  'Sư đoàn 7',
  'Sư đoàn 309',
  'Sư đoàn 4',
  'Sư đoàn 8',
  'Sư đoàn 330',
  'Sư đoàn 9',
  'Quân đoàn 12, Sư đoàn 308',
  'Quân đoàn 12, Sư đoàn 312',
  'Quân đoàn 12, Sư đoàn 125',
  'Quân đoàn 12, Sư đoàn 367',
  'Quân đoàn 34, Sư đoàn 10',
  'Quân đoàn 34, Sư đoàn 31',
  'Quân đoàn 34, Sư đoàn 320',
  'Sư đoàn không quân 370',
  'Sư đoàn không quân 371',
  'Sư đoàn không quân 372',
  'Sư đoàn phòng không 361',
  'Sư đoàn phòng không 363',
  'Sư đoàn phòng không 365',
  'Sư đoàn phòng không 375',
  'Sư đoàn phòng không 377',
];

const MILITARY_REGIMENTS = [
  // Trung đoàn thuộc các Sư đoàn bộ binh lừng danh
  'Sư đoàn 308, Trung đoàn 102 (Thủ Đô)',
  'Sư đoàn 308, Trung đoàn 36 (Bắc Bắc)',
  'Sư đoàn 308, Trung đoàn 88 (Tu Vũ)',
  'Sư đoàn 312, Trung đoàn 141',
  'Sư đoàn 312, Trung đoàn 165 (Thành Đồng Biên Giới)',
  'Sư đoàn 312, Trung đoàn 209 (Sông Lô)',
  'Sư đoàn 316, Trung đoàn 174 (Cao Bắc Lạng)',
  'Sư đoàn 316, Trung đoàn 148 (Sơn La)',
  'Sư đoàn 316, Trung đoàn 98',
  'Sư đoàn 320, Trung đoàn 48 (Thăng Long)',
  'Sư đoàn 320, Trung đoàn 64 (Quyết Thắng)',
  'Sư đoàn 324, Trung đoàn 1',
  'Sư đoàn 324, Trung đoàn 3',
  'Sư đoàn 325, Trung đoàn 95 (Thiện Thuật)',
  'Sư đoàn 325, Trung đoàn 101 (Cao Vân)',
  'Sư đoàn 3, Trung đoàn 2 (An Lão)',
  'Sư đoàn 3, Trung đoàn 12 (Tây Sơn)',
  'Sư đoàn 2, Trung đoàn 1 (Ba Gia)',
  'Sư đoàn 9, Trung đoàn 1 (Gia Định)',
  
  // Trung đoàn Không quân (PK-KQ)
  'Sư đoàn 371, Trung đoàn Không quân 921 (Lam Sơn)',
  'Sư đoàn 371, Trung đoàn Không quân 923 (Yên Thế)',
  'Sư đoàn 371, Trung đoàn Không quân 927 (Lam Giang)',
  'Sư đoàn 370, Trung đoàn Không quân 935 (Biên Hòa)',
  'Sư đoàn 370, Trung đoàn Không quân 937 (Hậu Giang)',
  'Sư đoàn 372, Trung đoàn Không quân 925',
  'Sư đoàn 372, Trung đoàn Không quân 929',
  'Trung đoàn Không quân Vận tải 918',
  'Trung đoàn Trực thăng 916',
  'Trung đoàn Trực thăng 917',

  // Trung đoàn Tên lửa & Phòng không
  'Sư đoàn 361, Trung đoàn Tên lửa 236 (Đoàn Sông Đà)',
  'Sư đoàn 361, Trung đoàn Tên lửa 257 (Đoàn Cờ Đỏ)',
  'Sư đoàn 363, Trung đoàn Tên lửa 285',
  'Sư đoàn 367, Trung đoàn Tên lửa 263',
  'Sư đoàn 375, Trung đoàn Tên lửa 282',
  'Trung đoàn Pháo phòng không 218',
  'Trung đoàn Pháo phòng không 280',

  // Trung đoàn Hải quân & Binh chủng
  'Trung đoàn Hải quân Đánh bộ 101',
  'Trung đoàn Hải quân Đánh bộ 147',
  'Trung đoàn Tàu ngầm 189',
  'Trung đoàn Tàu ngầm 196',
  'Trung đoàn Tăng - Thiết giáp 201',
  'Trung đoàn Tăng - Thiết giáp 202',
  'Trung đoàn Tăng - Thiết giáp 203',
  'Trung đoàn Đặc công 113',
  'Trung đoàn Đặc công 198',
  'Trung đoàn Pháo binh 45 (Tất Thắng)',
  'Trung đoàn Pháo binh 204',
  'Trung đoàn Công binh 229',
  'Trung đoàn Thông tin 601'
];

const MILITARY_BATTALIONS = [
  // Các Tiểu đoàn bộ binh giàu truyền thống (D)
  'Trung đoàn 102, Tiểu đoàn 54',
  'Trung đoàn 102, Tiểu đoàn 18',
  'Trung đoàn 88, Tiểu đoàn 29',
  'Trung đoàn 141, Tiểu đoàn 1',
  'Trung đoàn 141, Tiểu đoàn 2',
  'Trung đoàn 141, Tiểu đoàn 3',
  'Trung đoàn 174, Tiểu đoàn 1 (Tiểu đoàn Cao Bắc Lạng)',
  'Trung đoàn 174, Tiểu đoàn 2',
  'Trung đoàn 174, Tiểu đoàn 3',
  'Trung đoàn 1, Tiểu đoàn 40 (Tiểu đoàn Ba Gia)',
  'Trung đoàn 1, Tiểu đoàn 60',
  'Trung đoàn 1, Tiểu đoàn 90',
  'Tiểu đoàn 307 (Tiểu đoàn lừng danh Nam Bộ)',
  'Tiểu đoàn 261 (Tiểu đoàn Gò Bắc)',
  'Tiểu đoàn 308 (Tiểu đoàn Tây Đô)',
  
  // Các Tiểu đoàn Đặc công, Trinh sát, Vệ binh
  'Tiểu đoàn Đặc công 18 (Quân khu 1)',
  'Tiểu đoàn Đặc công 19 (Quân khu 2)',
  'Tiểu đoàn Đặc công 20 (Quân khu 3)',
  'Tiểu đoàn Đặc công 31 (Quân đoàn 34)',
  'Tiểu đoàn Đặc công 409 (Quân khu 5)',
  'Tiểu đoàn Đặc công 60 (Quân khu 7)',
  'Tiểu đoàn Đặc công 1 (Bộ Tư lệnh Thủ đô)',
  'Tiểu đoàn Trinh sát 20 (Quân đoàn 12)',
  'Tiểu đoàn Vệ binh 20 (Bộ Tổng Tham mưu)',

  // Các Tiểu đoàn chuyên biệt (Pháo binh, Tăng - Thiết giáp, Công binh)
  'Tiểu đoàn Tăng 1 (Trung đoàn 202)',
  'Tiểu đoàn Tăng 2 (Trung đoàn 203)',
  'Tiểu đoàn Tên lửa 61 (Trung đoàn 236)',
  'Tiểu đoàn Tên lửa 64 (Trung đoàn 236)',
  'Tiểu đoàn Tên lửa 77 (Trung đoàn 257)',
  'Tiểu đoàn Tên lửa 72 (Trung đoàn 285)',
  'Tiểu đoàn Công binh 17 (Sư đoàn 316)',
  'Tiểu đoàn Thông tin 18 (Sư đoàn 312)',
  'Tiểu đoàn Quân y 24 (Sư đoàn 308)',

  // Các Tiểu đoàn thuộc Hải quân và Cảnh sát biển
  'Tiểu đoàn 471 (Đặc công Hải quân)',
  'Tiểu đoàn 472 (Đặc công Hải quân)',
  'Tiểu đoàn 861 (Hải quân đánh bộ)',
  'Tiểu đoàn 862 (Hải quân đánh bộ)',
  'Tiểu đoàn 863 (Hải quân đánh bộ)'
];

const MILITARY_COMPANIES = [
  // Các Đại đội bộ binh (thường đánh số từ C1 đến C12 trong một Tiểu đoàn/Trung đoàn)
  'Đại đội 1 (C1) - Đại đội bộ binh chủ lực',
  'Đại đội 2 (C2) - Đại đội bộ binh chủ lực',
  'Đại đội 3 (C3) - Đại đội bộ binh chủ lực',
  'Đại đội 4 (C4) - Đại đội hỏa lực trợ chiến (Cối, Đại liên)',
  
  // Các Đại đội chuyên biệt thường trực thuộc Sư đoàn hoặc Trung đoàn
  'Đại đội Trinh sát 20',
  'Đại đội Thông tin 18',
  'Đại đội Công binh 17',
  'Đại đội Quân y 24',
  'Đại đội Hóa học 19',
  'Đại đội Vệ binh 25',
  'Đại đội Vận tải 21',

  // Các Đại đội có tên gọi truyền thống hoặc đặc biệt
  'Đại đội Ký Con (Đơn vị lừng danh thời kỳ đầu)',
  'Đại đội 915 (Đội Thanh niên xung phong anh hùng)',
  'Đại đội 1 (Tiểu đoàn Đặc công 1, BTL Thủ đô)',
  'Đại đội Hỗn hợp (Đồn trú tại các đảo, vùng biên giới)',
  
  // Các đơn vị thuộc các quân chủng khác
  'Đại đội Pháo cao xạ 37mm',
  'Đại đội Radar cảnh giới',
  'Đại đội Tàu tuần tiễu (Hải quân)',
  'Đại đội Đặc công nước'
];

const MILITARY_PLATOONS = [
  // --- TRUNG ĐỘI BỘ BINH (Đánh số theo Đại đội) ---
  'Trung đội 1 (B1) - Thuộc Đại đội bộ binh',
  'Trung đội 2 (B2) - Thuộc Đại đội bộ binh',
  'Trung đội 3 (B3) - Thuộc Đại đội bộ binh',
  
  // --- TRUNG ĐỘI HỎA LỰC (Trợ chiến trong Đại đội/Tiểu đoàn) ---
  'Trung đội Cối 60mm (thường thuộc C bộ binh)',
  'Trung đội Đại liên (trang bị súng PKMS/K53)',
  'Trung đội Súng máy phòng không 12.7mm',
  'Trung đội Chống tăng (B41, RPG-7)',
  'Trung đội Cối 82mm (thuộc Đại đội hỏa lực C4)',
  'Trung đội ĐKZ (Súng không giật 75mm/82mm)',

  // --- TRUNG ĐỘI CHUYÊN BIỆT (Binh chủng) ---
  'Trung đội Trinh sát (B.Trinh sát)',
  'Trung đội Thông tin (B.Thông tin)',
  'Trung đội Công binh (B.Công binh)',
  'Trung đội Vệ binh',
  'Trung đội Vận tải (trang bị xe tải hoặc xe thô sơ)',
  'Trung đội Quân y (thường có ở cấp Tiểu đoàn)',
  'Trung đội Hóa học (phun khử độc, thả khói)',
  'Trung đội Sửa chữa (Kỹ thuật)',
  'Trung đội Kho (Hậu cần)',

  // --- TRUNG ĐỘI ĐẶC THÙ ---
  'Trung đội Đặc công (B.Đặc công)',
  'Trung đội Xe tăng (thường gồm 3 xe)',
  'Trung đội Thiết giáp',
  'Trung đội Radar',
  'Trung đội Tàu (thuộc Hải quân)',
  'Trung đội Dân quân tự vệ (tại các xã/phường/cơ quan)'
];

const MILITARY_SQUADS = [
  // --- TIỂU ĐỘI BỘ BINH (Đánh số theo Trung đội) ---
  'Tiểu đội 1 (A1) - Thuộc Trung đội 1',
  'Tiểu đội 2 (A2) - Thuộc Trung đội 1',
  'Tiểu đội 3 (A3) - Thuộc Trung đội 1',
  'Tiểu đội 4 (A4) - Thuộc Trung đội 2',
  'Tiểu đội 5 (A5) - Thuộc Trung đội 2',
  'Tiểu đội 6 (A6) - Thuộc Trung đội 2',
  'Tiểu đội 7 (A7) - Thuộc Trung đội 3',
  'Tiểu đội 8 (A8) - Thuộc Trung đội 3',
  'Tiểu đội 9 (A9) - Thuộc Trung đội 3',

  // --- TIỂU ĐỘI HỎA LỰC & CHUYÊN MÔN ---
  'Tiểu đội Đại liên (trang bị súng máy PKMS)',
  'Tiểu đội Cối 60mm',
  'Tiểu đội B41 (Súng diệt tăng)',
  'Tiểu đội Trinh sát',
  'Tiểu đội Thông tin (Hữu tuyến/Vô tuyến)',
  'Tiểu đội Công binh',
  'Tiểu đội Vệ binh',
  'Tiểu đội Vận tải',
  'Tiểu đội Quân y',
  'Tiểu đội Nuôi quân (phụ trách bếp ăn)',
  'Tiểu đội Sửa chữa (Kỹ thuật)',

  // --- TIỂU ĐỘI ĐẶC THÙ ---
  'Tiểu đội Xe tăng (thường là 1 xe với kíp xe 3-4 người)',
  'Tiểu đội Tên lửa tầm thấp (A72/Igla)',
  'Tiểu đội Đặc công',
  'Tiểu đội Dân quân tự vệ (tổ chức tại thôn, bản, tổ dân phố)'
];

const UNIT_LOOKUP_CHAIN = [
  'command_tier',
  'military_district',
  'military_regiment',
  'military_battalion',
  'military_company',
  'military_platoon',
  'military_squads'
];

const COMMAND_TIER_TO_DISTRICTS = {
  'Quân khu 1': ['Sư đoàn 3', 'Sư đoàn 346'],
  'Quân khu 2': ['Sư đoàn 316'],
  'Quân khu 3': ['Sư đoàn 395', 'Sư đoàn 350'],
  'Quân khu 4': ['Sư đoàn 324', 'Sư đoàn 341', 'Sư đoàn 968'],
  'Quân khu 5': ['Sư đoàn 2', 'Sư đoàn 305', 'Sư đoàn 315'],
  'Quân khu 7': ['Sư đoàn 5', 'Sư đoàn 302', 'Sư đoàn 317', 'Sư đoàn 7', 'Sư đoàn 309'],
  'Quân khu 9': ['Sư đoàn 4', 'Sư đoàn 8', 'Sư đoàn 330', 'Sư đoàn 9']
};

const DEFAULT_PHOTO_CROP = { x: 50, y: 35, zoom: 1.1 };


const TRAINING_TYPES = [
  'Huấn luyện thể lực',
  'Huấn luyện bắn súng',
  'Huấn luyện chiến thuật',
  'Huấn luyện kỹ thuật',
  'Huấn luyện y tế',
  'Huấn luyện thông tin liên lạc',
  'Huấn luyện công binh',
  'Diễn tập tổng hợp',
  'Huấn luyện đặc biệt'
];

// Default form values
const BASE_FORM = {
  full_name: '',
  service_number: '',
  date_of_birth: '',
  gender: 'Nam',
  id_number: '',
  marital_status: '',
  children_count: '',
  ethnicity: '',
  religion: '',
  nationality: 'Việt Nam',
  rank: '',
  unit: '',
  command_tier: '',
  military_district: '',
  military_regiment: '',
  military_battalion: '',
  military_company: '',
  military_platoon: '',
  military_squads: '',
  org_level_1_id: '',
  org_level_2_id: '',
  org_level_3_id: '',
  org_level_4_id: '',
  org_level_5_id: '',
  org_level_6_id: '',
  org_level_7_id: '',
  org_level_8_id: '',
  position: '',
  branch: 'Lục quân',
  warehouse_is_manager: 'false',
  warehouse_unit: '',
  readiness_level: 'B',
  status: 'active',
  enlistment_date: '',
  discharge_date: '',
  enlistment_status: '',
  maintenance_is_technician: 'false',
  maintenance_specialties: '',
  maintenance_equipment_categories: '',
  maintenance_level: 'intermediate',
  maintenance_workshop_unit: '',
  maintenance_availability: 'available',
  maintenance_current_workload: '0',
  maintenance_is_team_lead: 'false',
  maintenance_notes: '',
  height_cm: '',
  weight_kg: '',
  blood_type: '',
  health_vision_left: '',
  health_vision_right: '',
  health_hearing: '',
  health_dental: '',
  health_chronic: '',
  health_allergy: '',
  health_surgical_history: '',
  health_classification: '',
  contact_phone: '',
  work_email: '',
  emergency_contact: '',
  street_number: '',
  ward: '',
  province: '',
  address: '',
  social_security_number: '',
  tax_code: '',
  related_documents: '',
  soldier_photo: '',
  starting_salary: '',
  current_salary: '',
  bank_account: '',
  bank_name: '',
  family_info: {
    father: { name: '', birth_year: '', hometown: '', occupation: '' },
    mother: { name: '', birth_year: '', hometown: '', occupation: '' },
    spouse: { name: '', birth_year: '', hometown: '', occupation: '' },
    siblings_count: '',
    siblings: [],
    children: []
  }
};

const MAINTENANCE_PROFILE_DEFAULTS = {
  maintenance_level: 'intermediate',
  maintenance_workshop_unit: '',
  maintenance_availability: 'available',
  maintenance_current_workload: '0',
  maintenance_is_team_lead: 'false',
  maintenance_specialties: '',
  maintenance_equipment_categories: '',
  maintenance_notes: ''
};

const WAREHOUSE_MANAGER_DEFAULTS = {
  warehouse_is_manager: 'false',
  warehouse_unit: ''
};

const resolveVisibleGroupFields = (group, form) => {
  if (!Array.isArray(group?.fields)) return [];
  let visibleFields = group.fields;

  if (visibleFields.includes('maintenance_is_technician')) {
    visibleFields = String(form?.maintenance_is_technician || 'false') === 'true'
      ? visibleFields
      : ['maintenance_is_technician'];
  }

  if (visibleFields.includes('warehouse_is_manager')) {
    visibleFields = String(form?.warehouse_is_manager || 'false') === 'true'
      ? visibleFields
      : visibleFields.filter((field) => field !== 'warehouse_unit');
  }

  return visibleFields;
};

const TRAINING_FORM_DEFAULT = {
  training_date: '',
  training_type: '',
  location: '',
  result_score: '',
  notes: ''
};

const CERT_FORM_DEFAULT = {
  title: '',
  issued_by: '',
  issued_at: '',
  expires_at: '',
  certificate_number: ''
};

const HISTORY_FORM_DEFAULT = {
  event_type: '',
  event_date: '',
  description: '',
  location: '',
  remarks: ''
};

// ============================================
// HELPER FUNCTIONS
// ============================================
const normalizeText = (value = '') => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/gi, 'd')
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '');

const normalizeStatusValue = (value = '') => {
  const key = normalizeText(value);
  if (!key) return '';
  if (['active', 'dangcongtac', 'congtac', 'san sang', 'sansang'.replace(/\s+/g, '')].includes(key)) return 'active';
  if (['training', 'danghuanluyen', 'huanluyen'].includes(key)) return 'training';
  if (['reserve', 'dubi'].includes(key)) return 'reserve';
  if (['leave', 'nghiphep', 'nghi'].includes(key)) return 'leave';
  if (['discharged', 'xuatngu'].includes(key)) return 'discharged';
  if (['inactive', 'khonghoatdong', 'ngunghoatdong'].includes(key)) return 'inactive';
  return key;
};

const normalizeRequestTypeValue = (value = '') => {
  const key = normalizeText(value);
  if (['leave', 'nghiphep', 'xinnghiphep'].includes(key)) return 'leave';
  if (['transfer', 'dieuchuyen'].includes(key)) return 'transfer';
  if (['promotion', 'thangcap'].includes(key)) return 'promotion';
  if (['training', 'huanluyen'].includes(key)) return 'training';
  return key;
};

const normalizeReadinessValue = (value = '') => {
  const text = String(value || '').trim().toUpperCase();
  if (!text) return '';
  if (['A', 'B', 'C', 'D'].includes(text)) return text;
  if (text.includes('A')) return 'A';
  if (text.includes('B')) return 'B';
  if (text.includes('C')) return 'C';
  if (text.includes('D')) return 'D';
  return text;
};

const toVietnameseDisplay = (value = '') => {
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
    [/\bPhuong tien\b/gi, 'Phương tiện'],
    [/\bVu khi\b/gi, 'Vũ khí'],
    [/\bca nhan\b/gi, 'cá nhân'],
    [/\bcong dong\b/gi, 'cộng đồng']
  ];
  replacements.forEach(([pattern, replacement]) => {
    text = text.replace(pattern, replacement);
  });
  return text;
};

const renderCroppedPhotoDataUrl = (source, crop = DEFAULT_PHOTO_CROP, size = 480) => new Promise((resolve, reject) => {
  if (!source) {
    resolve('');
    return;
  }
  const image = new Image();
  image.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Trình duyệt không hỗ trợ canvas.'));
        return;
      }

      const imageW = image.naturalWidth || image.width;
      const imageH = image.naturalHeight || image.height;
      const zoom = Math.max(1, Number(crop.zoom) || 1);
      const baseScale = Math.max(size / imageW, size / imageH);
      const drawW = imageW * baseScale * zoom;
      const drawH = imageH * baseScale * zoom;
      const focusX = ((Number(crop.x) || 50) / 100) * drawW;
      const focusY = ((Number(crop.y) || 50) / 100) * drawH;
      const unclampedDx = (size / 2) - focusX;
      const unclampedDy = (size / 2) - focusY;
      const minDx = size - drawW;
      const minDy = size - drawH;
      const dx = Math.min(0, Math.max(minDx, unclampedDx));
      const dy = Math.min(0, Math.max(minDy, unclampedDy));

      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(image, dx, dy, drawW, drawH);
      resolve(canvas.toDataURL('image/jpeg', 0.92));
    } catch (error) {
      reject(error);
    }
  };
  image.onerror = () => reject(new Error('Không thể xử lý ảnh đã chọn.'));
  image.src = source;
});

const isDoanTypeUnitName = (value = '') => {
  const normalized = normalizeText(value);
  return normalized.includes('quandoan')
    || normalized.includes('sudoan')
    || normalized.includes('lu doan'.replace(/\s+/g, ''))
    || normalized.includes('trungdoan')
    || normalized.includes('tieudoan');
};

const isDoiTypeUnitName = (value = '') => {
  const normalized = normalizeText(value);
  return normalized.includes('daidoi')
    || normalized.includes('trungdoi')
    || normalized.includes('tieudoi');
};

const normalizeSoldierPhoto = (value) => {
  if (typeof value !== 'string') return '';
  const normalized = value.trim();
  if (!normalized || normalized === 'null' || normalized === 'undefined') return '';
  return normalized;
};

const hasSoldierPhoto = (value) => normalizeSoldierPhoto(value).length > 0;

const normalizeSoldierRecord = (soldier) => {
  if (!soldier || typeof soldier !== 'object') return soldier;
  const profile = soldier?.ai_recommendation?.maintenance_profile || {};
  const managerProfile = soldier?.ai_recommendation?.equipment_manager_profile || {};
  const orgUnit = soldier?.ai_recommendation?.organization_unit || {};
  const toCsv = (value) => (Array.isArray(value) ? value.join(', ') : String(value || ''));
  const pathNames = Array.isArray(orgUnit.path_names) ? orgUnit.path_names.filter(Boolean) : [];
  const resolvedUnit = pathNames[pathNames.length - 1] || soldier.unit || '';
  return {
    ...soldier,
    unit: resolvedUnit,
    soldier_photo: normalizeSoldierPhoto(soldier.soldier_photo),
    org_level_1_id: orgUnit.org_level_1_id || '',
    org_level_2_id: orgUnit.org_level_2_id || '',
    org_level_3_id: orgUnit.org_level_3_id || '',
    org_level_4_id: orgUnit.org_level_4_id || '',
    org_level_5_id: orgUnit.org_level_5_id || '',
    org_level_6_id: orgUnit.org_level_6_id || '',
    org_level_7_id: orgUnit.org_level_7_id || '',
    org_level_8_id: orgUnit.org_level_8_id || '',
    command_tier: orgUnit.command_tier || '',
    military_district: orgUnit.military_district || soldier.military_district || '',
    military_regiment: orgUnit.military_regiment || soldier.military_regiment || '',
    military_battalion: orgUnit.military_battalion || soldier.military_battalion || '',
    military_company: orgUnit.military_company || soldier.military_company || '',
    military_platoon: orgUnit.military_platoon || soldier.military_platoon || '',
    military_squads: orgUnit.military_squads || soldier.military_squads || '',
    unit_path_display: pathNames.join(' -> '),
    maintenance_is_technician: profile.is_maintenance_technician === true ? 'true' : 'false',
    maintenance_specialties: toCsv(profile.technical_specialties),
    maintenance_equipment_categories: toCsv(profile.equipment_categories_supported),
    maintenance_level: profile.maintenance_level || 'intermediate',
    maintenance_workshop_unit: profile.assigned_workshop_unit || '',
    maintenance_availability: profile.availability_status || 'available',
    maintenance_current_workload: profile.current_workload != null ? String(profile.current_workload) : '0',
    maintenance_is_team_lead: profile.is_team_lead === true ? 'true' : 'false',
    maintenance_notes: profile.notes || '',
    warehouse_is_manager: managerProfile.is_equipment_manager === true ? 'true' : 'false',
    warehouse_unit: Array.isArray(managerProfile.assigned_warehouses)
      ? String(managerProfile.assigned_warehouses[0] || '')
      : Array.isArray(managerProfile.assigned_units)
        ? String(managerProfile.assigned_units[0] || '')
        : String(managerProfile.primary_warehouse || '')
  };
};

const PROVINCE_CODE_MAP = {
  hanoi: '01',
  hagiang: '02',
  caobang: '04',
  backan: '06',
  tuyenquang: '08',
  laocai: '10',
  dienbien: '11',
  laichau: '12',
  sonla: '14',
  yenbai: '15',
  hoabinh: '17',
  thainguyen: '19',
  langson: '20',
  quangninh: '22',
  bacgiang: '24',
  phutho: '25',
  vinhphuc: '26',
  bacninh: '27',
  haiduong: '30',
  haiphong: '31',
  hungyen: '33',
  thaibinh: '34',
  hanam: '35',
  namdinh: '36',
  ninhbinh: '37',
  thanhhoa: '38',
  nghean: '40',
  hatinh: '42',
  quangbinh: '44',
  quangtri: '45',
  thuathienhue: '46',
  danang: '48',
  quangnam: '49',
  quangngai: '51',
  binhdinh: '52',
  phuyen: '54',
  khanhhoa: '56',
  ninhthuan: '58',
  binhthuan: '60',
  kontum: '62',
  gialai: '64',
  daklak: '66',
  daknong: '67',
  lamdong: '68',
  binhphuoc: '70',
  tayninh: '72',
  binhduong: '74',
  dongnai: '75',
  bariavungtau: '77',
  hochiminh: '79',
  tphochiminh: '79',
  hochiminhcity: '79',
  tphcm: '79',
  longan: '80',
  tiengiang: '82',
  bentre: '83',
  travinh: '84',
  vinhlong: '86',
  dongthap: '87',
  angiang: '89',
  kiengiang: '91',
  cantho: '92',
  haugiang: '93',
  soctrang: '94',
  baclieu: '95',
  camau: '96'
};

const getProvinceCode = (province) => {
  if (!province) return '00';
  const normalized = normalizeText(province);
  return PROVINCE_CODE_MAP[normalized] || '00';
};

const extractYearCode = (dateInput) => {
  if (!dateInput) return '00';
  const parsed = new Date(dateInput);
  if (!Number.isNaN(parsed.getTime())) {
    return String(parsed.getFullYear()).slice(-2);
  }
  const match = `${dateInput}`.match(/(\d{4})/);
  return match ? match[1].slice(-2) : '00';
};

const generateRandomSuffix = (seed) => {
  if (Number.isFinite(seed)) {
    return Math.abs(Math.floor(seed) % 10000).toString().padStart(4, '0');
  }
  return Math.floor(Math.random() * 10000).toString().padStart(4, '0');
};

const extractRandomSuffix = (serviceNumber) => {
  if (typeof serviceNumber !== 'string') return undefined;
  const match = serviceNumber.match(/^QN-\d{6}(\d{4})$/);
  return match ? Number(match[1]) : undefined;
};

const generateServiceNumber = (metadata = {}) => {
  const {
    enlistmentDate,
    province,
    dateOfBirth,
    randomSeed
  } = metadata;
  const enlistCode = extractYearCode(enlistmentDate);
  const provinceCode = getProvinceCode(province);
  const birthCode = extractYearCode(dateOfBirth);
  const randomCode = generateRandomSuffix(randomSeed);
  return `QN-${enlistCode}${provinceCode}${birthCode}${randomCode}`;
};

const buildCreateForm = () => ({
  ...BASE_FORM,
  service_number: generateServiceNumber()
});

const getInitials = (value = '') => {
  if (!value) return '';
  const parts = value.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
};

const formatDate = (dateString) => {
  if (!dateString) return '--';
  try {
    return new Date(dateString).toLocaleDateString('vi-VN');
  } catch {
    return dateString;
  }
};

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const calculateServiceYears = (enlistmentDate) => {
  if (!enlistmentDate) return null;
  const today = new Date();
  const enlist = new Date(enlistmentDate);
  const years = ((today - enlist) / (1000 * 60 * 60 * 24 * 365)).toFixed(1);
  return parseFloat(years);
};

const formatCurrency = (value) => {
  if (!value && value !== 0) return '--';
  const amount = Number(value);
  if (Number.isNaN(amount)) {
    return value || '--';
  }
  return amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
};

const formatAddressLine = (record = {}) => {
  const segments = [record.street_number, record.ward, record.address, record.province]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);
  return segments.length ? segments.join(', ') : '--';
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const startOfDay = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const isBirthdayToday = (dateString) => {
  if (!dateString) return false;
  const birth = new Date(dateString);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  return birth.getDate() === today.getDate() && birth.getMonth() === today.getMonth();
};

const getBirthdayInfo = (dateString) => {
  if (!dateString) {
    return { text: '', isToday: false, daysUntil: null, shortDate: '' };
  }
  const birth = new Date(dateString);
  if (Number.isNaN(birth.getTime())) {
    return { text: '', isToday: false, daysUntil: null, shortDate: '' };
  }

  const today = startOfDay(new Date());
  if (!today) {
    return { text: '', isToday: false, daysUntil: null, shortDate: '' };
  }

  let target = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
  if (Number.isNaN(target.getTime())) {
    return { text: '', isToday: false, daysUntil: null, shortDate: '' };
  }

  if (target < today) {
    target = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
  }

  const diffDays = Math.round((target - today) / MS_PER_DAY);
  const dayMonth = birth.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  let suffix = '';
  if (diffDays === 0) suffix = 'Hôm nay sinh nhật!';
  else if (diffDays === 1) suffix = 'Còn 1 ngày';
  else suffix = `Còn ${diffDays} ngày`;

  return {
    text: `${dayMonth} • ${suffix}`,
    isToday: diffDays === 0,
    daysUntil: diffDays,
    shortDate: dayMonth
  };
};

const sampleSoldierTemplate = {
  full_name: 'Nguyễn Văn Minh',
  service_number: '',
  date_of_birth: '1994-08-12',
  gender: 'Nam',
  id_number: '001094012345',
  marital_status: 'Đã kết hôn',
  children_count: '2',
  ethnicity: 'Kinh',
  religion: 'Không',
  nationality: 'Việt Nam',
  rank: 'Đại úy',
  unit: 'Lữ đoàn 308',
  position: 'Đại đội trưởng',
  branch: 'Lục quân',
  readiness_level: 'A',
  status: 'active',
  enlistment_date: '2014-03-15',
  discharge_date: '',
  enlistment_status: 'Đang tại ngũ',
  height_cm: '178',
  weight_kg: '74',
  blood_type: 'O+',
  health_vision_left: '10/10',
  health_vision_right: '10/10',
  health_hearing: 'Bình thường',
  health_dental: 'Tốt',
  health_chronic: '',
  health_allergy: '',
  health_surgical_history: '',
  contact_phone: '0901234567',
  work_email: 'minh.nguyen@forceops.mil.vn',
  emergency_contact: '0902765432',
  street_number: 'Số 12, Ngõ 45',
  ward: 'Phường Cầu Diễn',
  province: '01 - Hà Nội',
  address: 'Quận Nam Từ Liêm, Hà Nội',
  social_security_number: 'BHXH-0123456789',
  tax_code: '0101234567',
  related_documents: 'Quyết định bổ nhiệm Đại đội trưởng ngày 05/08/2024.',
  soldier_photo: '',
  starting_salary: '12000000',
  current_salary: '18500000',
  bank_account: '012345678901',
  bank_name: 'MB Bank',
  family_info: {
    father: { name: 'Nguyễn Văn Hùng', birth_year: '1965', hometown: '01 - Hà Nội', occupation: 'Bộ đội/Công an' },
    mother: { name: 'Trần Thị Lan', birth_year: '1968', hometown: '01 - Hà Nội', occupation: 'Giáo viên' },
    spouse: { name: 'Lê Thị Hương', birth_year: '1996', hometown: '31 - Hải Phòng', occupation: 'Bác sĩ/Y tá' },
    siblings_count: '1',
    siblings: [{ name: 'Nguyễn Văn Nam', birth_year: '1998', hometown: '01 - Hà Nội', occupation: 'Kỹ sư', relationship: 'Em trai' }],
    children: [{ name: 'Nguyễn Minh Anh', birth_year: '2020', hometown: '01 - Hà Nội', occupation: 'Sinh viên/Học sinh' }]
  }
};

const WEEKLY_DUTY_DEFAULT_TEMPLATE = {
  type: 'TRUC_BAN',
  shift: 'Sáng',
  start_time: '',
  end_time: '',
  note: ''
};

function buildWeeklyDutyDayPlan(source = {}) {
  return {
    type: source.type || WEEKLY_DUTY_DEFAULT_TEMPLATE.type,
    shift: source.shift || WEEKLY_DUTY_DEFAULT_TEMPLATE.shift,
    start_time: source.start_time || '',
    end_time: source.end_time || '',
    note: source.note || ''
  };
}

function createWeeklyDutyForm(weekStart = '') {
  const days = [1, 2, 3, 4, 5];
  const dayPlans = Object.fromEntries(days.map((day) => [day, buildWeeklyDutyDayPlan()]));
  return {
    soldier_id: '',
    week_start: weekStart,
    ...WEEKLY_DUTY_DEFAULT_TEMPLATE,
    days,
    day_plans: dayPlans
  };
}

function createWeeklyScheduleForm(weekStart = '', mode = 'duty') {
  const base = createWeeklyDutyForm(weekStart);
  if (mode !== 'training') {
    return {
      ...base,
      program_id: ''
    };
  }

  return {
    ...base,
    type: 'tactical',
    shift: '',
    start_time: '08:00',
    end_time: '10:00',
    note: '',
    day_plans: Object.fromEntries(
      base.days.map((day) => [
        day,
        buildWeeklyDutyDayPlan({
          type: 'tactical',
          shift: '',
          start_time: '08:00',
          end_time: '10:00',
          note: ''
        })
      ])
    ),
    program_id: ''
  };
}

// ============================================
// MAIN COMPONENT
// ============================================
function SoldierModule() {
  // URL-based section navigation
  const { section: urlSection } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const activeSection = urlSection || 'dashboard';
  const setActiveSection = (section) => {
    if (section === 'dashboard') navigate('/admin/soldiers');
    else navigate(`/admin/soldiers/${section}`);
  };
  // State Management
  const [activeTab, setActiveTab] = useState('all');
  const rewardTabActive = activeSection === 'soldiers' && activeTab === 'rewards';
  const disciplineTabActive = activeSection === 'soldiers' && activeTab === 'discipline';
  const [soldiers, setSoldiers] = useState([]);
  const [archivedSoldiers, setArchivedSoldiers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detailForm, setDetailForm] = useState(BASE_FORM);
  const [createForm, setCreateForm] = useState(() => buildCreateForm());
  const [photoCropSettings, setPhotoCropSettings] = useState({
    create: { ...DEFAULT_PHOTO_CROP },
    detail: { ...DEFAULT_PHOTO_CROP }
  });
  const [photoCropSources, setPhotoCropSources] = useState({ create: '', detail: '' });
  const [photoCroppingTarget, setPhotoCroppingTarget] = useState('');
  const [trainingForm, setTrainingForm] = useState(TRAINING_FORM_DEFAULT);
  const [certForm, setCertForm] = useState(CERT_FORM_DEFAULT);
  const [historyForm, setHistoryForm] = useState(HISTORY_FORM_DEFAULT);
  const [unitLookupNodes, setUnitLookupNodes] = useState([]);
  const [unitLookupLoading, setUnitLookupLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickSearch, setQuickSearch] = useState('');
  const [commandMessage, setCommandMessage] = useState('');
  const [autoServiceNumber, setAutoServiceNumber] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Filter states
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterReadiness, setFilterReadiness] = useState('all');
  const [filterUnit, setFilterUnit] = useState('all');
  const [filterBranch, setFilterBranch] = useState('all');
  const [sortBy, setSortBy] = useState('full_name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showFilters, setShowFilters] = useState(false);
  
  // Modal states
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [showBirthdayGreetingModal, setShowBirthdayGreetingModal] = useState(false);
  const [birthdayGreetingSending, setBirthdayGreetingSending] = useState(false);
  const [birthdayGreetingForm, setBirthdayGreetingForm] = useState({
    recipient_email: '',
    custom_message: '',
    force_send: false
  });
  const [equipmentAssignments, setEquipmentAssignments] = useState([]);
  const [equipmentAssignmentLoading, setEquipmentAssignmentLoading] = useState(false);
  const [editingEquipmentAssignmentId, setEditingEquipmentAssignmentId] = useState('');
  const [equipmentAssignmentForm, setEquipmentAssignmentForm] = useState({
    scope_type: 'category',
    scope_value: '',
    managing_unit: '',
    status: 'pending',
    note: ''
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(15);

  useEffect(() => {
    if (activeSection === 'rewards') {
      setActiveSection('soldiers');
      setActiveTab('rewards');
      return;
    }
    if (activeSection === 'discipline') {
      setActiveSection('soldiers');
      setActiveTab('discipline');
    }
  }, [activeSection]);

  const urlFilters = useMemo(() => {
    const params = new URLSearchParams(location.search || '');
    return {
      unit: params.get('unit') || '',
      status: params.get('status') || '',
      readiness: params.get('readiness') || '',
      search: params.get('search') || '',
      date: params.get('date') || '',
      tab: params.get('tab') || ''
    };
  }, [location.search]);

  // ============================================
  // SECTION-SPECIFIC STATES
  // ============================================
  // Organization Section
  const [orgViewMode, setOrgViewMode] = useState('tree'); // 'tree' | 'list'
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [showAddUnitModal, setShowAddUnitModal] = useState(false);

  // Requests Section  
  const [requests, setRequests] = useState([]);
  const [requestFilter, setRequestFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [newRequest, setNewRequest] = useState(REQUEST_FORM_INITIAL);

  // Calendar Section
  const [calendarView, setCalendarView] = useState('month'); // 'month' | 'week' | 'list'
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState('');
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvent, setNewEvent] = useState(EVENT_FORM_INITIAL);
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventDetailModal, setEventDetailModal] = useState({ open: false, loading: false, event: null });
  const [processingInteractionId, setProcessingInteractionId] = useState('');

  // Attendance Section
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [forceMonitoringData, setForceMonitoringData] = useState({
    summary: null,
    alerts: [],
    unitStatus: [],
    aiInsights: [],
    missions: []
  });
  const [forceMonitoringLoading, setForceMonitoringLoading] = useState(false);
  const [forceMonitoringError, setForceMonitoringError] = useState('');
  const [forceMonitoringLastUpdated, setForceMonitoringLastUpdated] = useState(null);
  const [forceMonitoringStreamConnected, setForceMonitoringStreamConnected] = useState(false);
  const [forceMonitoringStreamEpoch, setForceMonitoringStreamEpoch] = useState(0);
  const forceMonitoringReconnectTimerRef = useRef(null);

  // Payrolls Section
  const [payrollMonth, setPayrollMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [showPayslipConfirm, setShowPayslipConfirm] = useState(false);
  const [payrollRecords, setPayrollRecords] = useState([]);
  const [payrollSummary, setPayrollSummary] = useState(null);
  const [payrollLoading, setPayrollLoading] = useState(false);
  const [payrollError, setPayrollError] = useState('');
  const [payrollFilterRank, setPayrollFilterRank] = useState('');
  const [payrollFilterUnit, setPayrollFilterUnit] = useState('');
  const [payrollFilterPosition, setPayrollFilterPosition] = useState('');
  const [payrollFilterBranch, setPayrollFilterBranch] = useState('');
  const [showSendAllConfirm, setShowSendAllConfirm] = useState(false);
  const [sendAllProgress, setSendAllProgress] = useState(null);
  const [showPayrollFilters, setShowPayrollFilters] = useState(false);
  const [payrollSearch, setPayrollSearch] = useState('');
  const [payrollPage, setPayrollPage] = useState(1);
  const PAYROLL_PAGE_SIZE = 15;

  // Rewards Section
  const [rewardRecords, setRewardRecords] = useState([]);
  const [rewardLoading, setRewardLoading] = useState(false);
  const [rewardExporting, setRewardExporting] = useState(false);
  const [rewardTotal, setRewardTotal] = useState(0);
  const [rewardPage, setRewardPage] = useState(1);
  const [rewardPageSize] = useState(10);
  const [rewardTotalPages, setRewardTotalPages] = useState(1);
  const [rewardForm, setRewardForm] = useState(REWARD_FORM_INITIAL);
  const [rewardEditingId, setRewardEditingId] = useState('');
  const [rewardSampleLoading, setRewardSampleLoading] = useState(false);
  const [rewardFilters, setRewardFilters] = useState({
    target_type: 'all',
    target_unit: '',
    soldier_id: '',
    keyword: '',
    reward_type: '',
    status: 'all',
    decision_from: '',
    decision_to: '',
    sortBy: 'decision_date',
    sortOrder: 'desc'
  });

  // Discipline Section
  const [disciplineRecords, setDisciplineRecords] = useState([]);
  const [disciplineLoading, setDisciplineLoading] = useState(false);
  const [disciplineExporting, setDisciplineExporting] = useState(false);
  const [disciplineTotal, setDisciplineTotal] = useState(0);
  const [disciplinePage, setDisciplinePage] = useState(1);
  const [disciplinePageSize] = useState(10);
  const [disciplineTotalPages, setDisciplineTotalPages] = useState(1);
  const [disciplineForm, setDisciplineForm] = useState(DISCIPLINE_FORM_INITIAL);
  const [disciplineEditingId, setDisciplineEditingId] = useState('');
  const [disciplineSampleLoading, setDisciplineSampleLoading] = useState(false);
  const rewardSavingRef = useRef(false);
  const disciplineSavingRef = useRef(false);
  const rewardDebounceReadyRef = useRef(false);
  const disciplineDebounceReadyRef = useRef(false);
  const [disciplineFilters, setDisciplineFilters] = useState({
    target_type: 'all',
    target_unit: '',
    soldier_id: '',
    keyword: '',
    violation_type: '',
    status: 'all',
    decision_from: '',
    decision_to: '',
    sortBy: 'decision_date',
    sortOrder: 'desc'
  });

  // QR Code Section
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrTarget, setQRTarget] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrSerialUrl, setQrSerialUrl] = useState('');

  // Dashboard pagination
  const [dashSoldiersPage, setDashSoldiersPage] = useState(1);
  const [dashboardSearch, setDashboardSearch] = useState('');
  const [dashboardFilterUnit, setDashboardFilterUnit] = useState('all');
  const [dashboardFilterStatus, setDashboardFilterStatus] = useState('all');
  const [dashboardFilterReadiness, setDashboardFilterReadiness] = useState('all');
  const [dashboardTrendWindow, setDashboardTrendWindow] = useState('6');
  const [equipmentManagerOverview, setEquipmentManagerOverview] = useState(null);
  const [equipmentManagerOverviewLoading, setEquipmentManagerOverviewLoading] = useState(false);

  // Payroll sub-tab & config
  const [payrollSubTab, setPayrollSubTab] = useState('list'); // 'list' | 'config'
  const [showCalcConfirm, setShowCalcConfirm] = useState(false);
  const [payrollConfig, setPayrollConfig] = useState({
    luong_co_so: 2340000,
    ty_le_bhxh: 8,
    ty_le_bhyt: 1.5,
    phu_cap_truc: 150000,
    phu_cap_theo_loai_nhiem_vu: {
      ...PAYROLL_TASK_ALLOWANCE_SAMPLE
    }
  });

  // Timeline CRUD
  const [timelineMonth, setTimelineMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [timelineFilterUnit, setTimelineFilterUnit] = useState('');
  const [timelineFilterType, setTimelineFilterType] = useState('');
  const [showDutyModal, setShowDutyModal] = useState(false);
  const [dutyForm, setDutyForm] = useState({ soldier_id: '', date: '', type: 'TRUC_BAN', shift: 'Sáng', start_time: '', end_time: '', note: '' });
  const [calendarSubTab, setCalendarSubTab] = useState('events');
  const [dutyRecords, setDutyRecords] = useState([]);
  const [editingDuty, setEditingDuty] = useState(null);
  const [timelineFilterStatus, setTimelineFilterStatus] = useState('');
  const [timelineFilterPosition, setTimelineFilterPosition] = useState('');
  const [showTimelineFilters, setShowTimelineFilters] = useState(false);
  const [timelineSearch, setTimelineSearch] = useState('');
  const [dutyExpandedSoldiers, setDutyExpandedSoldiers] = useState(new Set());
  const [showWeeklyDutyModal, setShowWeeklyDutyModal] = useState(false);
  const [weeklyDutyForm, setWeeklyDutyForm] = useState(() => createWeeklyScheduleForm());
  const [weeklyScheduleMode, setWeeklyScheduleMode] = useState('duty');
  const [trainingProgramsForWeekly, setTrainingProgramsForWeekly] = useState([]);
  const [fmProfileSoldier, setFmProfileSoldier] = useState(null);
  const [lockedMonths, setLockedMonths] = useState(() => readLocalJson('dutyLockedMonths', []));
  const isMonthLocked = lockedMonths.includes(timelineMonth);
  const persistLockedMonths = useCallback(async (nextMonths) => {
    try {
      await api.support.updateConfig(SOLDIER_CONFIG_KEYS.lockedMonths, {
        value: nextMonths,
        description: 'Danh sach thang da chot lich truc'
      });
    } catch {
      try {
        localStorage.setItem('dutyLockedMonths', JSON.stringify(nextMonths));
      } catch {
        // no-op
      }
    }
  }, []);

  const toggleLockMonth = () => {
    setLockedMonths(prev => {
      const next = prev.includes(timelineMonth) ? prev.filter(m => m !== timelineMonth) : [...prev, timelineMonth];
      persistLockedMonths(next);
      return next;
    });
  };

  // Auth for role-based access
  const authCtx = useAuth() || {};
  const authUser = authCtx.user;
  const userRole = authUser?.role || 'commander'; // default to commander

  // Role mappings for duty schedule
  const ROLE_CONFIG = {
    system_admin: { label: 'Quản trị hệ thống', badge: 'admin', canCreate: true, canEdit: true, canDelete: true, canApprove: true, viewAll: true },
    commander: { label: 'Chỉ huy đơn vị', badge: 'commander', canCreate: true, canEdit: true, canDelete: true, canApprove: true, viewAll: true },
    operator: { label: 'Quân nhân', badge: 'soldier', canCreate: false, canEdit: false, canDelete: false, canApprove: false, viewAll: false }
  };
  const currentRoleConfig = ROLE_CONFIG[userRole] || ROLE_CONFIG.commander;

  // Duty schedule constants
  const DUTY_TYPES = {
    TRUC_DOAN: { label: 'Trực đoàn', color: '#4CAF50', bg: '#E8F5E9' },
    TRUC_BAN: { label: 'Trực ban', color: '#3D8B40', bg: '#eff6ff' },
    NHIEM_VU_DAC_BIET: { label: 'Nhiệm vụ đặc biệt', color: '#7c3aed', bg: '#f5f3ff' },
    HUAN_LUYEN: { label: 'Huấn luyện', color: '#D4A017', bg: '#E8F5E9' },
    CONG_TAC: { label: 'Công tác', color: '#059669', bg: '#ecfdf5' }
  };
  const PAYROLL_TASK_TYPE_LABELS = {
    TRUC_BAN: 'Trực ban',
    TRUC_DOAN: 'Trực đoàn',
    CONG_TAC: 'Công tác',
    HUAN_LUYEN: 'Huấn luyện',
    NHIEM_VU_DAC_BIET: 'Nhiệm vụ đặc biệt'
  };
  const DUTY_STATUSES = {
    SCHEDULED: { label: 'Đã lên lịch', color: '#64748b', bg: '#f1f5f9' },
    HOAN_THANH: { label: 'Hoàn thành', color: '#16a34a', bg: '#f0fdf4' },
    VANG: { label: 'Vắng', color: '#4CAF50', bg: '#E8F5E9' },
    NGHI_PHEP: { label: 'Nghỉ phép', color: '#D4A017', bg: '#E8F5E9' },
    DOI_CA: { label: 'Đổi ca', color: '#3D8B40', bg: '#eff6ff' }
  };
  const TRAINING_TYPE_OPTIONS = {
    tactical: { label: 'Huấn luyện chiến thuật' },
    physical: { label: 'Huấn luyện thể lực' },
    weapons: { label: 'Huấn luyện vũ khí' },
    medical: { label: 'Huấn luyện quân y' },
    communication: { label: 'Huấn luyện thông tin liên lạc' },
    special: { label: 'Huấn luyện đặc biệt' }
  };
  const WEEKDAY_OPTIONS = [
    { value: 1, label: 'Thứ 2' },
    { value: 2, label: 'Thứ 3' },
    { value: 3, label: 'Thứ 4' },
    { value: 4, label: 'Thứ 5' },
    { value: 5, label: 'Thứ 6' },
    { value: 6, label: 'Thứ 7' },
    { value: 0, label: 'Chủ nhật' }
  ];

  const WEEKDAY_LABEL_MAP = useMemo(() => {
    return Object.fromEntries(WEEKDAY_OPTIONS.map((item) => [item.value, item.label]));
  }, [WEEKDAY_OPTIONS]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const configs = await api.support.configs();
        if (cancelled || !Array.isArray(configs)) return;

        const payrollRow = configs.find((item) => item?.key === SOLDIER_CONFIG_KEYS.payroll);
        const lockedMonthsRow = configs.find((item) => item?.key === SOLDIER_CONFIG_KEYS.lockedMonths);

        if (payrollRow?.value) {
          const parsed = typeof payrollRow.value === 'string' ? JSON.parse(payrollRow.value) : payrollRow.value;
          setPayrollConfig((prev) => mergePayrollConfig(prev, parsed));
        } else {
          const localPayroll = readLocalJson('payrollConfigV2', null);
          if (localPayroll) {
            setPayrollConfig((prev) => mergePayrollConfig(prev, localPayroll));
          }
        }

        if (lockedMonthsRow?.value) {
          const parsedMonths = typeof lockedMonthsRow.value === 'string' ? JSON.parse(lockedMonthsRow.value) : lockedMonthsRow.value;
          setLockedMonths(Array.isArray(parsedMonths) ? parsedMonths : []);
        }
      } catch {
        const localPayroll = readLocalJson('payrollConfigV2', null);
        if (localPayroll) {
          setPayrollConfig((prev) => mergePayrollConfig(prev, localPayroll));
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        await api.support.updateConfig(SOLDIER_CONFIG_KEYS.payroll, {
          value: payrollConfig,
          description: 'Cau hinh bang luong module quan nhan'
        });
      } catch {
        try {
          localStorage.setItem('payrollConfigV2', JSON.stringify(payrollConfig));
        } catch {
          // no-op
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [payrollConfig]);

  useEffect(() => {
    if (!showWeeklyDutyModal || weeklyScheduleMode !== 'training') return;
    let cancelled = false;
    (async () => {
      try {
        const programs = await api.training.programs.list();
        if (!cancelled) {
          setTrainingProgramsForWeekly(Array.isArray(programs) ? programs : []);
        }
      } catch {
        if (!cancelled) setTrainingProgramsForWeekly([]);
      }
    })();
    return () => { cancelled = true; };
  }, [showWeeklyDutyModal, weeklyScheduleMode]);

  // Filtered duty records
  const filteredDutyRecords = useMemo(() => {
    const query = timelineSearch.trim().toLowerCase();
    return dutyRecords.filter(d => {
      if (timelineMonth && !d.date?.startsWith(timelineMonth)) return false;
      if (timelineFilterUnit && d.unit !== timelineFilterUnit) return false;
      if (timelineFilterType && d.type !== timelineFilterType) return false;
      if (timelineFilterStatus && d.status !== timelineFilterStatus) return false;
      if (timelineFilterPosition && d.position !== timelineFilterPosition) return false;
      if (query) {
        const name = (d.soldier_name || '').toLowerCase();
        const rank = (d.rank || '').toLowerCase();
        const unit = (d.unit || '').toLowerCase();
        const position = (d.position || '').toLowerCase();
        const typeLabel = (DUTY_TYPES[d.type]?.label || d.type || '').toLowerCase();
        if (!name.includes(query) && !rank.includes(query) && !unit.includes(query) && !position.includes(query) && !typeLabel.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [dutyRecords, timelineMonth, timelineFilterUnit, timelineFilterType, timelineFilterStatus, timelineFilterPosition, timelineSearch]);

  // Duty statistics for payroll linkage
  const dutyPayrollStats = useMemo(() => {
    const monthRecords = dutyRecords.filter(d => d.date?.startsWith(timelineMonth));
    return {
      totalDays: monthRecords.length,
      completedDays: monthRecords.filter(d => d.status === 'HOAN_THANH').length,
      absentDays: monthRecords.filter(d => d.status === 'VANG').length,
      leaveDays: monthRecords.filter(d => d.status === 'NGHI_PHEP').length,
      swapDays: monthRecords.filter(d => d.status === 'DOI_CA').length,
      trucCount: monthRecords.filter(d => d.type === 'TRUC_DOAN' || d.type === 'TRUC_BAN').length,
      specialMissions: monthRecords.filter(d => d.type === 'NHIEM_VU_DAC_BIET').length,
      soldiersInvolved: new Set(monthRecords.map(d => d.soldier_id)).size
    };
  }, [dutyRecords, timelineMonth]);

  // Dynamic month display text
  const timelineMonthDisplay = useMemo(() => {
    if (!timelineMonth) return '--';
    const [y, m] = timelineMonth.split('-');
    return `Tháng ${m}/${y}`;
  }, [timelineMonth]);

  const currentTimelineMonth = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const shiftMonthValue = useCallback((monthValue, delta) => {
    const source = String(monthValue || '').match(/^(\d{4})-(\d{2})$/);
    const now = new Date();
    const baseYear = source ? Number(source[1]) : now.getFullYear();
    const baseMonth = source ? Number(source[2]) - 1 : now.getMonth();
    const shifted = new Date(baseYear, baseMonth + delta, 1);
    return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  // ── Load duty records from API ──
  const loadDutyRecords = useCallback(async (filters = {}) => {
    try {
      const data = await api.dutySchedules.list(filters);
      setDutyRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load duty schedules:', err);
    }
  }, []);

  const loadForceMonitoringData = useCallback(async (dateValue, options = {}) => {
    if (!dateValue) return;
    setForceMonitoringLoading(true);
    setForceMonitoringError('');

    try {
      const payload = {
        date: dateValue,
        unit: options.unit || ''
      };

      const snapshot = await api.forceMonitoring.snapshot({ ...payload, limit: 14 });

      setForceMonitoringData({
        summary: snapshot && typeof snapshot.summary === 'object' ? snapshot.summary : null,
        alerts: Array.isArray(snapshot?.alerts) ? snapshot.alerts : [],
        unitStatus: Array.isArray(snapshot?.unitStatus) ? snapshot.unitStatus : [],
        aiInsights: Array.isArray(snapshot?.aiInsights) ? snapshot.aiInsights : [],
        missions: Array.isArray(snapshot?.missions) ? snapshot.missions : []
      });
      setForceMonitoringLastUpdated(snapshot?.timestamp || new Date().toISOString());
    } catch (err) {
      console.error('Failed to load force monitoring command center:', err);
      setForceMonitoringError(err?.message || 'Không thể tải dữ liệu giám sát lực lượng.');
    } finally {
      setForceMonitoringLoading(false);
    }
  }, []);

  // Auto-load on duty tab open
  useEffect(() => {
    if (activeSection === 'calendar' && calendarSubTab === 'duty') {
      loadDutyRecords({ month: timelineMonth });
    }
  }, [activeSection, calendarSubTab, timelineMonth, loadDutyRecords]);

  // Auto-load on attendance section
  useEffect(() => {
    if (activeSection === 'attendance') {
      loadForceMonitoringData(attendanceDate, {
        unit: filterUnit !== 'all' ? filterUnit : ''
      });
    }
  }, [activeSection, attendanceDate, filterUnit, loadForceMonitoringData]);

  useEffect(() => {
    if (activeSection === 'soldiers') {
      if (urlFilters.unit && urlFilters.unit !== filterUnit) setFilterUnit(urlFilters.unit);
      if (urlFilters.status && urlFilters.status !== filterStatus) setFilterStatus(urlFilters.status);
      if (urlFilters.readiness && urlFilters.readiness !== filterReadiness) setFilterReadiness(urlFilters.readiness);
      if (urlFilters.search && urlFilters.search !== searchQuery) setSearchQuery(urlFilters.search);
      setCurrentPage(1);
      return;
    }

    if (activeSection === 'attendance') {
      if (urlFilters.unit && urlFilters.unit !== filterUnit) setFilterUnit(urlFilters.unit);
      if (urlFilters.date && urlFilters.date !== attendanceDate) setAttendanceDate(urlFilters.date);
      return;
    }

    if (activeSection === 'calendar') {
      if ((urlFilters.tab === 'duty' || urlFilters.tab === 'events') && urlFilters.tab !== calendarSubTab) {
        setCalendarSubTab(urlFilters.tab);
      }
    }
  }, [
    activeSection,
    urlFilters,
    filterUnit,
    filterStatus,
    filterReadiness,
    searchQuery,
    attendanceDate,
    calendarSubTab
  ]);

  useEffect(() => {
    if (activeSection !== 'attendance') return undefined;

    if (authCtx?.token && forceMonitoringStreamConnected) return undefined;

    const intervalMs = document.visibilityState === 'visible' ? 15000 : 45000;
    const key = 'force-monitoring-attendance';
    realtimeFallback.start(key, () => {
      loadForceMonitoringData(attendanceDate, {
        unit: filterUnit !== 'all' ? filterUnit : ''
      });
    }, intervalMs);

    return () => realtimeFallback.stop(key);
  }, [activeSection, attendanceDate, filterUnit, loadForceMonitoringData, forceMonitoringStreamConnected, authCtx?.token]);

  useEffect(() => {
    if (activeSection !== 'attendance') return undefined;
    if (!authCtx?.token) return undefined;

    const streamUrl = api.forceMonitoring.streamUrl(
      {
        date: attendanceDate,
        unit: filterUnit !== 'all' ? filterUnit : ''
      },
      authCtx.token
    );

    const stream = new EventSource(streamUrl);

    stream.onopen = () => {
      if (forceMonitoringReconnectTimerRef.current) {
        window.clearTimeout(forceMonitoringReconnectTimerRef.current);
        forceMonitoringReconnectTimerRef.current = null;
      }
      setForceMonitoringStreamConnected(true);
    };

    stream.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data || '{}');
        setForceMonitoringData({
          summary: payload.summary || null,
          alerts: Array.isArray(payload.alerts) ? payload.alerts : [],
          unitStatus: Array.isArray(payload.unitStatus) ? payload.unitStatus : [],
          aiInsights: Array.isArray(payload.aiInsights) ? payload.aiInsights : [],
          missions: Array.isArray(payload.missions) ? payload.missions : []
        });
        setForceMonitoringLastUpdated(payload.timestamp || new Date().toISOString());
        setForceMonitoringError('');
      } catch (error) {
        console.error('Force monitoring stream payload error:', error);
      }
    };

    stream.onerror = () => {
      setForceMonitoringStreamConnected(false);
      stream.close();

      if (forceMonitoringReconnectTimerRef.current) {
        window.clearTimeout(forceMonitoringReconnectTimerRef.current);
      }

      const retryDelayMs = Math.min(30000, 4000 + (forceMonitoringStreamEpoch * 2000));
      forceMonitoringReconnectTimerRef.current = window.setTimeout(() => {
        setForceMonitoringStreamEpoch((prev) => prev + 1);
      }, retryDelayMs);
    };

    return () => {
      stream.close();
      if (forceMonitoringReconnectTimerRef.current) {
        window.clearTimeout(forceMonitoringReconnectTimerRef.current);
        forceMonitoringReconnectTimerRef.current = null;
      }
      setForceMonitoringStreamConnected(false);
    };
  }, [activeSection, attendanceDate, filterUnit, authCtx?.token, forceMonitoringStreamEpoch]);

  // Duty schedule handlers (API-backed)
  const handleAddDuty = async () => {
    try {
      setError('');
      const soldier = soldiers.find(s => s.soldier_id === dutyForm.soldier_id);
      const payload = {
        ...dutyForm,
        shift: (dutyForm.type === 'TRUC_DOAN' || dutyForm.type === 'TRUC_BAN') ? dutyForm.shift : '',
        soldier_name: soldier?.full_name || '',
        rank: soldier?.rank || '',
        unit: soldier?.unit || '',
        position: soldier?.position || ''
      };
      if (editingDuty) {
        await api.dutySchedules.update(editingDuty.id || editingDuty.duty_id, payload);
      } else {
        await api.dutySchedules.create(payload);
      }
      setDutyForm({ soldier_id: '', date: '', type: 'TRUC_BAN', shift: 'Sáng', start_time: '', end_time: '', note: '' });
      setEditingDuty(null);
      setShowDutyModal(false);
      // Reload by date in FM context, or by month in calendar context
      if (activeSection === 'attendance') {
        await loadDutyRecords();
      } else {
        await loadDutyRecords({ month: timelineMonth });
      }
      setSuccessMessage(editingDuty ? 'Đã cập nhật lịch trực!' : 'Đã thêm lịch trực!');
    } catch (err) {
      setError(err.message || 'Lỗi khi lưu lịch trực');
    }
  };
  const handleEditDuty = (duty) => {
    setEditingDuty(duty);
    setDutyForm({
      soldier_id: duty.soldier_id,
      date: duty.date,
      type: duty.type,
      shift: duty.shift,
      start_time: duty.start_time || duty.check_in || '',
      end_time: duty.end_time || duty.check_out || '',
      note: duty.note || ''
    });
    setShowDutyModal(true);
  };
  const handleDeleteDuty = async (id) => {
    setConfirmAction({
      title: 'Xác nhận xóa lịch trực',
      message: 'Bạn có chắc chắn muốn xóa lịch trực này?',
      onConfirm: async () => {
        try {
          setError('');
          await api.dutySchedules.remove(id);
          // Reload by date in FM context, or by month in calendar context
          if (activeSection === 'attendance') {
            await loadDutyRecords();
          } else {
            await loadDutyRecords({ month: timelineMonth });
          }
          setSuccessMessage('Đã xoá lịch trực!');
        } catch (err) {
          setError(err.message || 'Lỗi khi xoá');
        }
        setConfirmAction(null);
      },
      onCancel: () => setConfirmAction(null)
    });
  };
  const handleUpdateDutyStatus = async (id, status) => {
    try {
      setError('');
      await api.dutySchedules.updateResult(id, { status });
      // Optimistic update
      setDutyRecords(prev => prev.map(d => (d.id === id || d.duty_id === id) ? { ...d, status } : d));
    } catch (err) {
      setError(err.message || 'Lỗi khi cập nhật trạng thái');
    }
  };
  const handleExportDutySchedule = () => {
    if (!filteredDutyRecords.length) return;
    const headers = ['Ngày', 'Quân nhân', 'Cấp bậc', 'Đơn vị', 'Loại nhiệm vụ', 'Ca', 'Trạng thái', 'Ghi chú'];
    const rows = filteredDutyRecords.map(d => [
      d.date,
      d.soldier_name,
      d.rank,
      d.unit,
      DUTY_TYPES[d.type]?.label || d.type,
      d.shift,
      DUTY_STATUSES[d.status]?.label || d.status,
      d.note || ''
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Lich_truc_${timelineMonth}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const unitNodeById = useMemo(() => {
    const map = new Map();
    (unitLookupNodes || []).forEach((node) => {
      if (!node?.unit_id) return;
      map.set(node.unit_id, node);
    });
    return map;
  }, [unitLookupNodes]);

  const unitChildrenByParentId = useMemo(() => {
    const map = new Map();
    (unitLookupNodes || []).forEach((node) => {
      const parentId = String(node?.parent_unit_id || '');
      if (!map.has(parentId)) map.set(parentId, []);
      map.get(parentId).push(node);
    });
    map.forEach((rows) => rows.sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || ''), 'vi')));
    return map;
  }, [unitLookupNodes]);

  const unitNodeByLevelName = useMemo(() => {
    const map = new Map();
    (unitLookupNodes || []).forEach((node) => {
      const level = Number(node?.level || 0);
      const nameKey = normalizeText(node?.name || '');
      if (!nameKey || !level) return;
      const key = `${level}:${nameKey}`;
      if (!map.has(key)) map.set(key, node);
    });
    return map;
  }, [unitLookupNodes]);

  const findAncestorAtLevel = useCallback((node, targetLevel) => {
    if (!node || !targetLevel) return null;
    let current = node;
    const visited = new Set();
    while (current && !visited.has(current.unit_id)) {
      visited.add(current.unit_id);
      if (Number(current.level || 0) === Number(targetLevel)) return current;
      const parentId = String(current.parent_unit_id || '').trim();
      current = parentId ? unitNodeById.get(parentId) || null : null;
    }
    return null;
  }, [unitNodeById]);

  const collectDescendantsAtLevel = useCallback((rootId, targetLevel) => {
    const result = [];
    const queue = [...(unitChildrenByParentId.get(String(rootId || '')) || [])];
    while (queue.length) {
      const item = queue.shift();
      if (!item) continue;
      if (Number(item.level || 0) === Number(targetLevel)) {
        result.push(item);
      }
      const children = unitChildrenByParentId.get(String(item.unit_id || '')) || [];
      if (children.length) queue.push(...children);
    }
    return result.sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || ''), 'vi'));
  }, [unitChildrenByParentId]);

  const resolveSelectedOrgGroupUnitId = useCallback((form, levels) => {
    const levelSet = new Set(levels);
    for (let idx = ORG_UNIT_LEVELS.length - 1; idx >= 0; idx -= 1) {
      const levelDef = ORG_UNIT_LEVELS[idx];
      if (!levelSet.has(levelDef.level)) continue;
      const value = String(form?.[levelDef.key] || '').trim();
      if (value) return value;
    }
    return '';
  }, []);

  const doanUnitOptions = useMemo(() => {
    return (unitLookupNodes || [])
      .filter((node) => isDoanTypeUnitName(node?.name || ''))
      .sort((a, b) => {
        const levelDiff = Number(a?.level || 0) - Number(b?.level || 0);
        if (levelDiff !== 0) return levelDiff;
        return String(a?.name || '').localeCompare(String(b?.name || ''), 'vi');
      });
  }, [unitLookupNodes]);

  const doiUnitOptions = useMemo(() => {
    return (unitLookupNodes || [])
      .filter((node) => isDoiTypeUnitName(node?.name || ''))
      .sort((a, b) => {
        const levelDiff = Number(a?.level || 0) - Number(b?.level || 0);
        if (levelDiff !== 0) return levelDiff;
        return String(a?.name || '').localeCompare(String(b?.name || ''), 'vi');
      });
  }, [unitLookupNodes]);

  const getUnitOptionsForLevel = useCallback((form, levelIndex) => {
    const levelDef = ORG_UNIT_LEVELS[levelIndex];
    if (!levelDef) return [];
    const expectedLevel = levelDef.level;
    if (levelIndex === 0) {
      return unitLookupNodes.filter((node) => Number(node?.level || 0) === expectedLevel && !node?.parent_unit_id);
    }
    const parentKey = ORG_UNIT_LEVELS[levelIndex - 1].key;
    const parentId = String(form?.[parentKey] || '').trim();
    if (!parentId) return [];
    return unitLookupNodes.filter((node) => Number(node?.level || 0) === expectedLevel && String(node?.parent_unit_id || '') === parentId);
  }, [unitLookupNodes]);

  const applyOrgLevelSelection = useCallback((setForm, levelIndex, nextUnitId) => {
    setForm((prev) => {
      const next = { ...prev, [ORG_UNIT_LEVELS[levelIndex].key]: nextUnitId };
      for (let i = levelIndex + 1; i < ORG_UNIT_LEVELS.length; i += 1) {
        next[ORG_UNIT_LEVELS[i].key] = '';
      }

      const selectedNodes = ORG_UNIT_LEVELS
        .map((level) => unitNodeById.get(String(next[level.key] || '').trim()))
        .filter(Boolean);
      const pathNames = selectedNodes.map((node) => node.name).filter(Boolean);
      next.unit = pathNames[pathNames.length - 1] || '';
      next.unit_path_display = pathNames.join(' -> ');
      return next;
    });
  }, [unitNodeById]);

  const applyOrgGroupSelection = useCallback((setForm, group, nextUnitId) => {
    const doanLevels = [2, 3, 4, 5];
    const doiLevels = [6, 7, 8];
    const targetLevels = group === 'doi' ? doiLevels : doanLevels;
    const selectedNode = unitNodeById.get(String(nextUnitId || '').trim());

    setForm((prev) => {
      const next = { ...prev };
      ORG_UNIT_LEVELS.forEach((levelDef) => {
        if (targetLevels.includes(levelDef.level)) {
          next[levelDef.key] = '';
        }
      });

      if (selectedNode) {
        const levelDef = ORG_UNIT_LEVELS.find((item) => item.level === Number(selectedNode.level || 0));
        if (levelDef) {
          next[levelDef.key] = selectedNode.unit_id;
        }
      }

      const selectedDoiId = resolveSelectedOrgGroupUnitId(next, doiLevels);
      const selectedDoanId = resolveSelectedOrgGroupUnitId(next, doanLevels);
      const finalUnitNode = unitNodeById.get(selectedDoiId) || unitNodeById.get(selectedDoanId) || null;
      next.unit = finalUnitNode?.name || '';
      next.unit_path_display = '';
      return next;
    });
  }, [resolveSelectedOrgGroupUnitId, unitNodeById]);

  const getWeekStart = useCallback((dateStr) => {
    const base = new Date(dateStr || new Date().toISOString().slice(0, 10));
    const day = base.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    base.setDate(base.getDate() + diff);
    return base;
  }, []);

  const formatDateInput = useCallback((dateObj) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const handleAddWeeklyDuty = async () => {
    if (!weeklyDutyForm.soldier_id || !weeklyDutyForm.week_start || !weeklyDutyForm.days.length) {
      setError(weeklyScheduleMode === 'training'
        ? 'Vui lòng chọn quân nhân, tuần và ít nhất một ngày huấn luyện.'
        : 'Vui lòng chọn quân nhân, tuần và ít nhất một ngày trực.');
      return;
    }
    try {
      setError('');
      const soldier = soldiers.find((s) => s.soldier_id === weeklyDutyForm.soldier_id);
      const weekStart = getWeekStart(weeklyDutyForm.week_start);

      if (!soldier) {
        setError('Không tìm thấy quân nhân để tạo lịch. Vui lòng thử lại.');
        return;
      }

      const toDutyKey = ({ date, type, shift, start_time, end_time }) => [
        date,
        type || '',
        shift || '',
        start_time || '',
        end_time || ''
      ].join('|');

      const existingByDay = new Set(
        dutyRecords
          .filter((d) => d.soldier_id === weeklyDutyForm.soldier_id)
          .map((d) => toDutyKey(d))
      );
      let createdCount = 0;

      for (const dayNumber of weeklyDutyForm.days) {
        const target = new Date(weekStart);
        const offset = dayNumber === 0 ? 6 : dayNumber - 1;
        target.setDate(target.getDate() + offset);
        const targetDate = formatDateInput(target);

        const dayPlan = buildWeeklyDutyDayPlan(weeklyDutyForm.day_plans?.[dayNumber]);
        const dutyType = dayPlan.type || weeklyDutyForm.type;
        const requiresShift = dutyType === 'TRUC_DOAN' || dutyType === 'TRUC_BAN';
        const dutyShift = requiresShift ? (dayPlan.shift || weeklyDutyForm.shift || 'Sáng') : '';
        const dutyStartTime = dayPlan.start_time || '';
        const dutyEndTime = dayPlan.end_time || '';
        const dutyNote = dayPlan.note || weeklyDutyForm.note || '';

        if (weeklyScheduleMode === 'training') {
          const trainingType = dayPlan.type || 'tactical';
          await api.training.sessions.create({
            title: `Huấn luyện ${soldier.full_name}`,
            program_id: weeklyDutyForm.program_id || undefined,
            date: targetDate,
            start_time: dutyStartTime || undefined,
            end_time: dutyEndTime || undefined,
            location: soldier.unit || undefined,
            unit: soldier.unit || undefined,
            training_type: trainingType,
            note: dutyNote || undefined,
            description: dutyNote || undefined,
            status: 'scheduled',
            soldier_ids: [soldier.soldier_id]
          });
          createdCount += 1;
          continue;
        }

        const nextPayloadKey = toDutyKey({
          date: targetDate,
          type: dutyType,
          shift: dutyShift,
          start_time: dutyStartTime,
          end_time: dutyEndTime
        });
        if (existingByDay.has(nextPayloadKey)) continue;

        await api.dutySchedules.create({
          soldier_id: weeklyDutyForm.soldier_id,
          date: targetDate,
          type: dutyType,
          shift: dutyShift,
          start_time: dutyStartTime || undefined,
          end_time: dutyEndTime || undefined,
          note: dutyNote,
          soldier_name: soldier?.full_name || '',
          rank: soldier?.rank || '',
          unit: soldier?.unit || '',
          position: soldier?.position || ''
        });
        existingByDay.add(nextPayloadKey);
        createdCount += 1;
      }

      await loadDutyRecords();
      setShowWeeklyDutyModal(false);
      setWeeklyDutyForm(createWeeklyScheduleForm('', weeklyScheduleMode));
      setSuccessMessage(
        createdCount > 0
          ? (weeklyScheduleMode === 'training'
            ? `Đã tạo ${createdCount} lịch huấn luyện trong tuần!`
            : `Đã tạo ${createdCount} lịch trực trong tuần!`)
          : (weeklyScheduleMode === 'training' ? 'Không có lịch huấn luyện nào được tạo.' : 'Tất cả ngày đã có lịch trực, không tạo mới.')
      );
    } catch (err) {
      setError(err.message || (weeklyScheduleMode === 'training' ? 'Không thể tạo lịch huấn luyện tuần' : 'Không thể tạo lịch tuần'));
    }
  };

  const selectedId = selected?.soldier_id ?? null;
  const isDutyTypeWithShift = dutyForm.type === 'TRUC_DOAN' || dutyForm.type === 'TRUC_BAN';
  const isWeeklyDutyTypeWithShift = weeklyDutyForm.type === 'TRUC_DOAN' || weeklyDutyForm.type === 'TRUC_BAN';

  const attendanceWeekRange = useMemo(() => {
    const start = getWeekStart(attendanceDate);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return {
      start: formatDateInput(start),
      end: formatDateInput(end)
    };
  }, [attendanceDate, getWeekStart, formatDateInput]);

  const weeklyDutyCountBySoldier = useMemo(() => {
    const map = new Map();
    dutyRecords.forEach((record) => {
      if (!record.date || record.date < attendanceWeekRange.start || record.date > attendanceWeekRange.end) return;
      map.set(record.soldier_id, (map.get(record.soldier_id) || 0) + 1);
    });
    return map;
  }, [dutyRecords, attendanceWeekRange]);

  // ============================================
  // COMPUTED VALUES
  // ============================================
  const readinessClass = useCallback((level = 'na') => {
    const normalized = (level || 'na').toString().toLowerCase();
    const toneMap = { a: 'success', b: 'warning', c: 'danger', d: 'danger', na: 'neutral' };
    return toneMap[normalized] || 'neutral';
  }, []);

  const statusClass = useCallback((status = '') => {
    const normalized = normalizeStatusValue(status);
    const toneMap = { 
      active: 'success', 
      reserve: 'info', 
      training: 'warning', 
      leave: 'neutral',
      discharged: 'danger',
      inactive: 'neutral' 
    };
    return toneMap[normalized] || 'neutral';
  }, []);

  const dashboardUnitOptions = useMemo(() => {
    return Array.from(new Set(soldiers.map((s) => s.unit).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [soldiers]);

  const dashboardFilteredSoldiers = useMemo(() => {
    const query = dashboardSearch.trim();
    const normalizedQuery = normalizeText(query);
    return soldiers.filter((s) => {
      if (dashboardFilterUnit !== 'all' && (s.unit || '') !== dashboardFilterUnit) return false;
      if (dashboardFilterStatus !== 'all' && normalizeStatusValue(s.status) !== dashboardFilterStatus) return false;
      if (dashboardFilterReadiness !== 'all' && normalizeReadinessValue(s.readiness_level) !== dashboardFilterReadiness) return false;
      if (!normalizedQuery) return true;
      return (
        normalizeText(s.full_name || '').includes(normalizedQuery)
        || normalizeText(s.service_number || '').includes(normalizedQuery)
        || normalizeText(s.rank || '').includes(normalizedQuery)
        || normalizeText(s.position || '').includes(normalizedQuery)
        || normalizeText(s.unit || '').includes(normalizedQuery)
      );
    });
  }, [soldiers, dashboardSearch, dashboardFilterUnit, dashboardFilterStatus, dashboardFilterReadiness]);

  const dashboardUpcomingEvents = useMemo(() => {
    const now = new Date();
    return [...events]
      .filter((evt) => {
        const raw = evt.date || evt.start_date;
        if (!raw) return false;
        const date = new Date(raw);
        if (date < now) return false;
        if (dashboardFilterUnit !== 'all') {
          const unit = evt.unit || evt.location || '';
          return unit.includes(dashboardFilterUnit);
        }
        return true;
      })
      .sort((a, b) => new Date(a.date || a.start_date) - new Date(b.date || b.start_date))
      .slice(0, 6);
  }, [events, dashboardFilterUnit]);

  const dashboardTrendData = useMemo(() => {
    const totalMonths = Number(dashboardTrendWindow) || 6;
    const now = new Date();
    const monthStarts = [];
    for (let i = totalMonths - 1; i >= 0; i -= 1) {
      monthStarts.push(new Date(now.getFullYear(), now.getMonth() - i, 1));
    }

    const getValidDate = (value) => {
      if (!value) return null;
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? null : d;
    };

    return monthStarts.map((monthStart, index) => {
      const monthEnd = index === monthStarts.length - 1
        ? new Date(now.getFullYear(), now.getMonth() + 1, 1)
        : monthStarts[index + 1];

      const rosterInMonth = dashboardFilteredSoldiers.filter((s) => {
        const date = getValidDate(s.created_at || s.enlistment_date);
        return date && date < monthEnd;
      });

      const newJoiners = dashboardFilteredSoldiers.filter((s) => {
        const date = getValidDate(s.created_at || s.enlistment_date);
        return date && date >= monthStart && date < monthEnd;
      }).length;

      const leaveCount = requests.filter((req) => {
        if (normalizeRequestTypeValue(req.type) !== 'leave') return false;
        if (dashboardFilterUnit !== 'all' && (req.from_unit || '') !== dashboardFilterUnit) return false;
        const date = getValidDate(req.created_at || req.updated_at);
        return date && date >= monthStart && date < monthEnd;
      }).length;

      const readinessAB = rosterInMonth.length
        ? Math.round((rosterInMonth.filter((s) => ['A', 'B'].includes(normalizeReadinessValue(s.readiness_level))).length / rosterInMonth.length) * 100)
        : 0;

      const eventCount = events.filter((evt) => {
        if (dashboardFilterUnit !== 'all') {
          const unit = evt.unit || evt.location || '';
          if (!unit.includes(dashboardFilterUnit)) return false;
        }
        const date = getValidDate(evt.date || evt.start_date);
        return date && date >= monthStart && date < monthEnd;
      }).length;

      return {
        label: `${String(monthStart.getMonth() + 1).padStart(2, '0')}/${String(monthStart.getFullYear()).slice(-2)}`,
        roster: rosterInMonth.length,
        newJoiners,
        leaveCount,
        readinessAB,
        eventCount
      };
    });
  }, [dashboardTrendWindow, dashboardFilteredSoldiers, requests, events, dashboardFilterUnit]);

  const summaryCards = useMemo(() => {
    const total = dashboardFilteredSoldiers.length;
    const active = dashboardFilteredSoldiers.filter((s) => normalizeStatusValue(s.status) === 'active').length;
    const readinessA = dashboardFilteredSoldiers.filter((s) => normalizeReadinessValue(s.readiness_level) === 'A').length;
    const trainingNow = dashboardFilteredSoldiers.filter((s) => normalizeStatusValue(s.status) === 'training').length;
    const reserve = dashboardFilteredSoldiers.filter((s) => normalizeStatusValue(s.status) === 'reserve').length;
    const onLeave = dashboardFilteredSoldiers.filter((s) => normalizeStatusValue(s.status) === 'leave').length;
    
    return [
      { label: 'Tổng quân số', value: total, icon: 'users', color: 'primary' },
      { label: 'Đang công tác', value: active, icon: 'check', color: 'success' },
      { label: 'Sẵn sàng mức A', value: readinessA, icon: 'shield', color: 'success' },
      { label: 'Đang huấn luyện', value: trainingNow, icon: 'training', color: 'warning' },
      { label: 'Lực lượng dự bị', value: reserve, icon: 'activity', color: 'info' },
      { label: 'Đang nghỉ phép', value: onLeave, icon: 'clock', color: 'neutral' }
    ];
  }, [dashboardFilteredSoldiers]);

  // Dashboard: ALL soldiers sorted by created_at desc (for paginated list)
  const DASH_SOLDIERS_PER_PAGE = 15;
  const allSoldiersSorted = useMemo(() => {
    return [...dashboardFilteredSoldiers].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }, [dashboardFilteredSoldiers]);
  const dashSoldiersTotalPages = Math.ceil(allSoldiersSorted.length / DASH_SOLDIERS_PER_PAGE) || 1;
  const dashPaginatedSoldiers = useMemo(() => {
    const start = (dashSoldiersPage - 1) * DASH_SOLDIERS_PER_PAGE;
    return allSoldiersSorted.slice(start, start + DASH_SOLDIERS_PER_PAGE);
  }, [allSoldiersSorted, dashSoldiersPage]);
  const recentSoldiers = useMemo(() => allSoldiersSorted.slice(0, 5), [allSoldiersSorted]);

  // Dashboard: upcoming events (from calendar events)
  const upcomingEvents = useMemo(() => {
    return dashboardUpcomingEvents;
  }, [dashboardUpcomingEvents]);

  const readinessBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const total = dashboardFilteredSoldiers.length;
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const level = normalizeReadinessValue(s.readiness_level || 'NA');
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    }, {});
    return READINESS_LEVELS.filter((level) => counts[level]).map((level) => ({
      level,
      value: counts[level] || 0,
      percent: Math.round(((counts[level] || 0) / total) * 100)
    }));
  }, [dashboardFilteredSoldiers]);

  const branchBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const branch = s.branch || 'Khác';
      acc[branch] = (acc[branch] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([branch, count]) => ({ branch, count })).sort((a, b) => b.count - a.count);
  }, [dashboardFilteredSoldiers]);

  const unitBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const unit = s.unit || 'Khác';
      acc[unit] = (acc[unit] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([unit, count]) => ({ unit, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Gender breakdown ──
  const genderBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const g = s.gender || 'Khác';
      acc[g] = (acc[g] || 0) + 1;
      return acc;
    }, {});
    const total = dashboardFilteredSoldiers.length;
    return Object.entries(counts).map(([gender, count]) => ({
      gender, count, percent: Math.round((count / total) * 100)
    }));
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Rank breakdown ──
  const rankBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const r = s.rank || 'Khác';
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([rank, count]) => ({ rank, count })).sort((a, b) => b.count - a.count);
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Age group breakdown ──
  const ageGroupBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const now = new Date();
    const groups = { '18-25': 0, '26-30': 0, '31-40': 0, '41-50': 0, '50+': 0 };
    dashboardFilteredSoldiers.forEach(s => {
      if (!s.date_of_birth) return;
      const dob = new Date(s.date_of_birth);
      if (isNaN(dob.getTime())) return;
      const age = Math.floor((now - dob) / (365.25 * 24 * 60 * 60 * 1000));
      if (age <= 25) groups['18-25']++;
      else if (age <= 30) groups['26-30']++;
      else if (age <= 40) groups['31-40']++;
      else if (age <= 50) groups['41-50']++;
      else groups['50+']++;
    });
    const total = dashboardFilteredSoldiers.length;
    return Object.entries(groups).filter(([, c]) => c > 0).map(([group, count]) => ({
      group, count, percent: Math.round((count / total) * 100)
    }));
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Marital status breakdown ──
  const maritalBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const m = s.marital_status || 'Chưa cập nhật';
      acc[m] = (acc[m] || 0) + 1;
      return acc;
    }, {});
    const total = dashboardFilteredSoldiers.length;
    return Object.entries(counts).map(([status, count]) => ({
      status, count, percent: Math.round((count / total) * 100)
    }));
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Status breakdown (tình trạng công tác) ──
  const statusBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const normalizedStatus = normalizeStatusValue(s.status);
      const stLabel = STATUS_LABELS[normalizedStatus] || s.status || 'Khác';
      acc[stLabel] = (acc[stLabel] || 0) + 1;
      return acc;
    }, {});
    const total = dashboardFilteredSoldiers.length;
    return Object.entries(counts).map(([status, count]) => ({
      status, count, percent: Math.round((count / total) * 100)
    }));
  }, [dashboardFilteredSoldiers]);

  const rankDistributionRows = useMemo(() => {
    const total = dashboardFilteredSoldiers.length || 1;
    return rankBreakdown.slice(0, 6).map((item) => ({
      label: item.rank,
      value: item.count,
      valueText: `${item.count}`,
      percent: Math.round((item.count / total) * 100)
    }));
  }, [rankBreakdown, dashboardFilteredSoldiers.length]);

  const statusDistributionRows = useMemo(() => {
    return statusBreakdown.slice(0, 6).map((item) => ({
      label: item.status,
      value: item.count,
      valueText: `${item.count}`,
      percent: item.percent
    }));
  }, [statusBreakdown]);

  const branchDistributionRows = useMemo(() => {
    const total = dashboardFilteredSoldiers.length || 1;
    return branchBreakdown.slice(0, 6).map((item) => ({
      label: item.branch,
      value: item.count,
      valueText: `${item.count}`,
      percent: Math.round((item.count / total) * 100)
    }));
  }, [branchBreakdown, dashboardFilteredSoldiers.length]);

  const ageDistributionRows = useMemo(() => {
    return ageGroupBreakdown.map((item) => ({
      label: `${item.group} tuổi`,
      value: item.count,
      valueText: `${item.percent}%`,
      percent: item.percent
    }));
  }, [ageGroupBreakdown]);

  const genderDistributionRows = useMemo(() => {
    return genderBreakdown.map((item) => ({
      label: item.gender,
      value: item.count,
      valueText: `${item.count} (${item.percent}%)`,
      percent: item.percent
    }));
  }, [genderBreakdown]);

  // ── Dashboard: Position breakdown ──
  const positionBreakdown = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return [];
    const counts = dashboardFilteredSoldiers.reduce((acc, s) => {
      const p = s.position || 'Khác';
      acc[p] = (acc[p] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([position, count]) => ({ position, count })).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Average age ──
  const averageAge = useMemo(() => {
    const now = new Date();
    const ages = dashboardFilteredSoldiers.map(s => {
      if (!s.date_of_birth) return null;
      const dob = new Date(s.date_of_birth);
      if (isNaN(dob.getTime())) return null;
      return Math.floor((now - dob) / (365.25 * 24 * 60 * 60 * 1000));
    }).filter(a => a !== null);
    if (!ages.length) return 0;
    return (ages.reduce((s, a) => s + a, 0) / ages.length).toFixed(1);
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Birthday this month ──
  const birthdayThisMonth = useMemo(() => {
    const now = new Date();
    const month = now.getMonth() + 1;
    return dashboardFilteredSoldiers.filter(s => {
      if (!s.date_of_birth) return false;
      const dob = new Date(s.date_of_birth);
      return dob.getMonth() + 1 === month;
    });
  }, [dashboardFilteredSoldiers]);

  // ── Dashboard: Average service years ──
  const avgServiceYears = useMemo(() => {
    const now = new Date();
    const years = dashboardFilteredSoldiers.map(s => {
      if (!s.enlistment_date) return null;
      const d = new Date(s.enlistment_date);
      if (isNaN(d.getTime())) return null;
      return (now - d) / (365.25 * 24 * 60 * 60 * 1000);
    }).filter(y => y !== null);
    if (!years.length) return 0;
    return (years.reduce((s, y) => s + y, 0) / years.length).toFixed(1);
  }, [dashboardFilteredSoldiers]);

  const readinessABPercent = useMemo(() => {
    if (!dashboardFilteredSoldiers.length) return 0;
    const good = dashboardFilteredSoldiers.filter((s) => {
      const level = normalizeReadinessValue(s.readiness_level);
      return level === 'A' || level === 'B';
    }).length;
    return Math.round((good / dashboardFilteredSoldiers.length) * 100);
  }, [dashboardFilteredSoldiers]);

  const highRiskSoldiers = useMemo(() => {
    return dashboardFilteredSoldiers
      .filter((s) => {
        const level = normalizeReadinessValue(s.readiness_level);
        const st = normalizeStatusValue(s.status);
        return level === 'C' || level === 'D' || st === 'leave';
      })
      .slice(0, 6);
  }, [dashboardFilteredSoldiers]);

  const unitReadinessOverview = useMemo(() => {
    const unitMap = new Map();
    dashboardFilteredSoldiers.forEach((s) => {
      const unit = s.unit || 'Chưa phân đơn vị';
      const level = normalizeReadinessValue(s.readiness_level);
      if (!unitMap.has(unit)) {
        unitMap.set(unit, { unit, total: 0, readyA: 0, readyAB: 0, risk: 0 });
      }
      const item = unitMap.get(unit);
      item.total += 1;
      if (level === 'A') item.readyA += 1;
      if (level === 'A' || level === 'B') item.readyAB += 1;
      if (level === 'C' || level === 'D') item.risk += 1;
    });

    return Array.from(unitMap.values())
      .map((item) => ({
        ...item,
        readyARate: item.total ? Math.round((item.readyA / item.total) * 100) : 0,
        readyABRate: item.total ? Math.round((item.readyAB / item.total) * 100) : 0
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [dashboardFilteredSoldiers]);

  const equipmentManagerRiskUnits = useMemo(() => {
    const rows = Array.isArray(equipmentManagerOverview?.shortage_units)
      ? equipmentManagerOverview.shortage_units
      : [];
    return rows.slice(0, 6).map((item) => ({
      unit: item?.unit || 'Chưa xác định',
      activeAssignments: Number(item?.active_assignments || 0),
      soldiers: Number(item?.unique_soldiers || 0),
      shortage: item?.shortage_level || 'medium'
    }));
  }, [equipmentManagerOverview]);

  const equipmentManagerRecommendations = useMemo(() => {
    const rows = Array.isArray(equipmentManagerOverview?.recommendations)
      ? equipmentManagerOverview.recommendations
      : [];
    return rows.slice(0, 5);
  }, [equipmentManagerOverview]);

  const todayEvents = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    return events
      .filter((evt) => {
        const raw = evt.date || evt.start_date;
        if (!raw) return false;
        const date = new Date(raw);
        return date.getFullYear() === y && date.getMonth() === m && date.getDate() === d;
      })
      .slice(0, 5);
  }, [events]);

  const commandAlerts = useMemo(() => {
    const alerts = [];
    if (highRiskSoldiers.length > 0) {
      alerts.push({
        level: 'danger',
        title: `${highRiskSoldiers.length} quân nhân cần theo dõi ngay`,
        detail: 'Có mức SSCĐ C/D hoặc đang nghỉ phép, cần rà soát khả năng bổ sung lực lượng.'
      });
    }
    if (upcomingEvents.length > 0) {
      alerts.push({
        level: 'warning',
        title: `${upcomingEvents.length} lịch tác chiến đang đến gần`,
        detail: 'Kiểm tra quân số, đơn vị tham gia và phương án hậu cần trước giờ G.'
      });
    }
    if (readinessABPercent < 70 && dashboardFilteredSoldiers.length > 0) {
      alerts.push({
        level: 'danger',
        title: `Tỷ lệ SSCĐ A/B thấp (${readinessABPercent}%)`,
        detail: 'Ưu tiên đánh giá huấn luyện cho các đơn vị có tỷ lệ sẵn sàng thấp.'
      });
    }
    if (todayEvents.length > 0) {
      alerts.push({
        level: 'info',
        title: `${todayEvents.length} hoạt động diễn ra trong hôm nay`,
        detail: 'Bảo đảm quân nhân tham gia đúng thời gian và địa điểm được phân công.'
      });
    }
    if (!alerts.length) {
      alerts.push({
        level: 'success',
        title: 'Không có cảnh báo nghiêm trọng',
        detail: 'Hệ thống đang ổn định, tiếp tục theo dõi theo chu kỳ trong ngày.'
      });
    }
    return alerts.slice(0, 4);
  }, [highRiskSoldiers.length, upcomingEvents.length, readinessABPercent, dashboardFilteredSoldiers.length, todayEvents.length]);

  // Filtered and sorted soldiers
  const filteredSoldiers = useMemo(() => {
    let result = [...soldiers];
    
    // Text search
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      result = result.filter((s) =>
        s.full_name?.toLowerCase().includes(query) ||
        s.service_number?.toLowerCase().includes(query) ||
        s.unit?.toLowerCase().includes(query) ||
        s.rank?.toLowerCase().includes(query) ||
        s.position?.toLowerCase().includes(query)
      );
    }
    
    // Filter by status
    if (filterStatus !== 'all') {
      result = result.filter(s => s.status === filterStatus);
    }
    
    // Filter by readiness
    if (filterReadiness !== 'all') {
      result = result.filter(s => (s.readiness_level || '').toUpperCase() === filterReadiness);
    }
    
    // Filter by unit
    if (filterUnit !== 'all') {
      result = result.filter(s => s.unit === filterUnit);
    }
    
    // Filter by branch
    if (filterBranch !== 'all') {
      result = result.filter(s => s.branch === filterBranch);
    }
    
    // Sort
    result.sort((a, b) => {
      let aVal = a[sortBy] || '';
      let bVal = b[sortBy] || '';
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });
    
    return result;
  }, [soldiers, searchQuery, filterStatus, filterReadiness, filterUnit, filterBranch, sortBy, sortOrder]);

  // Paginated soldiers
  const paginatedSoldiers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSoldiers.slice(start, start + pageSize);
  }, [filteredSoldiers, currentPage, pageSize]);

  const totalPages = useMemo(() => Math.ceil(filteredSoldiers.length / pageSize), [filteredSoldiers.length, pageSize]);

  const quickResults = useMemo(() => {
    const query = quickSearch.trim().toLowerCase();
    if (!query) return [];
    return soldiers
      .filter((s) =>
        s.full_name?.toLowerCase().includes(query) ||
        s.service_number?.toLowerCase().includes(query) ||
        s.unit?.toLowerCase().includes(query) ||
        s.rank?.toLowerCase().includes(query)
      )
      .slice(0, 12);
  }, [soldiers, quickSearch]);

  const selectedInitials = useMemo(() => getInitials(selected?.full_name), [selected?.full_name]);
  const activeDetailPhoto = useMemo(
    () => normalizeSoldierPhoto(editMode ? detailForm?.soldier_photo : selected?.soldier_photo),
    [editMode, detailForm?.soldier_photo, selected?.soldier_photo]
  );
  const createAddressLine = useMemo(() => {
    const segments = [createForm.street_number, createForm.ward, createForm.province, createForm.address]
      .map((part) => part?.trim())
      .filter(Boolean);
    return segments.join(', ');
  }, [createForm.street_number, createForm.ward, createForm.province, createForm.address]);
  const createAge = useMemo(() => calculateAge(createForm.date_of_birth), [createForm.date_of_birth]);
  const createBirthdayInfo = useMemo(() => getBirthdayInfo(createForm.date_of_birth), [createForm.date_of_birth]);
  const selectedBirthdayInfo = useMemo(() => getBirthdayInfo(selected?.date_of_birth), [selected?.date_of_birth]);
  const defaultBirthdayGreetingMessage = useMemo(() => {
    if (!selected) return '';
    const safeName = selected.full_name || 'đồng chí';
    return `Nhân dịp sinh nhật, chỉ huy đơn vị chúc đồng chí ${safeName} nhiều sức khỏe, hạnh phúc, giữ vững phẩm chất Bộ đội Cụ Hồ và hoàn thành xuất sắc mọi nhiệm vụ được giao.`;
  }, [selected]);
  const todaysBirthdays = useMemo(() => soldiers.filter((s) => isBirthdayToday(s.date_of_birth)), [soldiers]);
  const birthdayAlertText = useMemo(() => todaysBirthdays.map((s) => s.full_name).join(', '), [todaysBirthdays]);

  // Get unique units from soldiers
  const availableUnits = useMemo(() => {
    const units = new Set(soldiers.map(s => s.unit).filter(Boolean));
    return Array.from(units).sort();
  }, [soldiers]);

  const soldierNameById = useMemo(() => {
    const map = new Map();
    soldiers.forEach((soldier) => {
      map.set(soldier.soldier_id, soldier.full_name || soldier.service_number || soldier.soldier_id);
    });
    return map;
  }, [soldiers]);

  const hasRewardUnsavedChanges = useMemo(
    () => hasUnsavedRecordInput(
      rewardForm,
      ['soldier_id'],
      { ...REWARD_FORM_INITIAL, soldier_id: rewardForm.soldier_id }
    ),
    [rewardForm]
  );

  const hasDisciplineUnsavedChanges = useMemo(
    () => hasUnsavedRecordInput(
      disciplineForm,
      ['soldier_id'],
      { ...DISCIPLINE_FORM_INITIAL, soldier_id: disciplineForm.soldier_id }
    ),
    [disciplineForm]
  );

  // ============================================
  // SECTION-SPECIFIC COMPUTED VALUES
  // ============================================
  
  // Organization - Unit hierarchy data
  const organizationData = useMemo(() => {
    const normalizedUnitCounts = soldiers.reduce((acc, s) => {
      const normalized = normalizeText(s.unit || '');
      if (!normalized) return acc;
      acc[normalized] = (acc[normalized] || 0) + 1;
      return acc;
    }, {});

    const resolveUnitCount = (name, aliases = []) => {
      const keys = [name, ...aliases].map((item) => normalizeText(item)).filter(Boolean);
      if (!keys.length) return 0;
      let total = 0;
      Object.entries(normalizedUnitCounts).forEach(([unitKey, count]) => {
        const matched = keys.some((aliasKey) => unitKey === aliasKey || unitKey.includes(aliasKey) || aliasKey.includes(unitKey));
        if (matched) total += count;
      });
      return total;
    };

    const makeUnit = (id, name, aliases = []) => ({
      id,
      name,
      type: 'brigade',
      aliases,
      count: resolveUnitCount(name, aliases)
    });
    
    return [
      {
        id: 'cmd',
        name: 'Bộ Tư lệnh',
        type: 'command',
        children: [
          {
            id: 'div1',
            name: 'Quân đoàn 1',
            type: 'division',
            children: [
              makeUnit('brig308', 'Lữ đoàn 308'),
              makeUnit('brig312', 'Lữ đoàn 312'),
              makeUnit('brig316', 'Lữ đoàn 316'),
              makeUnit('div312', 'Sư đoàn 312'),
              makeUnit('div320b', 'Sư đoàn 320B')
            ]
          },
          {
            id: 'div2',
            name: 'Quân đoàn 2',
            type: 'division',
            children: [
              makeUnit('div304', 'Sư đoàn 304'),
              makeUnit('div325', 'Sư đoàn 325'),
              makeUnit('div390', 'Sư đoàn 390'),
              makeUnit('brig673', 'Lữ đoàn 673')
            ]
          },
          {
            id: 'div3',
            name: 'Quân đoàn 3',
            type: 'division',
            children: [
              makeUnit('div10', 'Sư đoàn 10'),
              makeUnit('div31', 'Sư đoàn 31'),
              makeUnit('div320', 'Sư đoàn 320'),
              makeUnit('brig273', 'Lữ đoàn 273')
            ]
          },
          {
            id: 'div4',
            name: 'Quân đoàn 4',
            type: 'division',
            children: [
              makeUnit('div7', 'Sư đoàn 7'),
              makeUnit('div9', 'Sư đoàn 9'),
              makeUnit('div341', 'Sư đoàn 341'),
              makeUnit('brig71', 'Lữ đoàn 71')
            ]
          },
          {
            id: 'navy',
            name: 'Hải quân',
            type: 'division',
            children: [
              makeUnit('navy1', 'Vùng 1 Hải quân'),
              makeUnit('navy2', 'Vùng 2 Hải quân'),
              makeUnit('navy3', 'Vùng 3 Hải quân'),
              makeUnit('navy4', 'Vùng 4 Hải quân'),
              makeUnit('navy5', 'Vùng 5 Hải quân'),
              makeUnit('brig147', 'Lữ đoàn 147')
            ]
          },
          {
            id: 'airforce',
            name: 'Phòng không - Không quân',
            type: 'division',
            children: [
              makeUnit('air361', 'Sư đoàn Phòng không 361'),
              makeUnit('air363', 'Sư đoàn Phòng không 363'),
              makeUnit('air365', 'Sư đoàn Phòng không 365'),
              makeUnit('air367', 'Sư đoàn Không quân 367'),
              makeUnit('air370', 'Sư đoàn Không quân 370')
            ]
          },
          {
            id: 'border-guard',
            name: 'Bộ đội Biên phòng',
            type: 'division',
            children: [
              makeUnit('bdbp-hn', 'BĐBP Hà Nội', ['Bo doi Bien phong Ha Noi']),
              makeUnit('bdbp-qn', 'BĐBP Quảng Ninh', ['Bo doi Bien phong Quang Ninh']),
              makeUnit('bdbp-lc', 'BĐBP Lào Cai', ['Bo doi Bien phong Lao Cai']),
              makeUnit('bdbp-dn', 'BĐBP Đà Nẵng', ['Bo doi Bien phong Da Nang'])
            ]
          },
          {
            id: 'coast-guard',
            name: 'Cảnh sát biển',
            type: 'division',
            children: [
              makeUnit('csb1', 'Vùng Cảnh sát biển 1'),
              makeUnit('csb2', 'Vùng Cảnh sát biển 2'),
              makeUnit('csb3', 'Vùng Cảnh sát biển 3'),
              makeUnit('csb4', 'Vùng Cảnh sát biển 4')
            ]
          },
          {
            id: 'special',
            name: 'Đặc công',
            type: 'division',
            children: [
              makeUnit('spec198', 'Trung đoàn Đặc công 198'),
              makeUnit('spec113', 'Lữ đoàn Đặc công 113'),
              makeUnit('spec429', 'Lữ đoàn Đặc công 429')
            ]
          },
          {
            id: 'cyber',
            name: 'Tác chiến không gian mạng',
            type: 'division',
            children: [
              makeUnit('cyber86', 'Bộ Tư lệnh 86'),
              makeUnit('cyber98', 'Lữ đoàn 98'),
              makeUnit('cyber-admin', 'Trung tâm An ninh mạng')
            ]
          }
        ]
      }
    ];
  }, [soldiers]);

  const organizationUnitAliases = useMemo(() => {
    const aliasMap = {};
    organizationData[0]?.children?.forEach((division) => {
      division.children?.forEach((unit) => {
        aliasMap[unit.name] = [unit.name, ...(unit.aliases || [])];
      });
    });
    return aliasMap;
  }, [organizationData]);

  const selectedUnitSoldiers = useMemo(() => {
    if (!selectedUnit) return [];
    const aliases = (organizationUnitAliases[selectedUnit] || [selectedUnit]).map((item) => normalizeText(item)).filter(Boolean);
    if (!aliases.length) return [];
    return soldiers.filter((s) => {
      const unitKey = normalizeText(s.unit || '');
      return aliases.some((aliasKey) => unitKey === aliasKey || unitKey.includes(aliasKey) || aliasKey.includes(unitKey));
    });
  }, [selectedUnit, soldiers, organizationUnitAliases]);

  const orgDivisionCount = organizationData[0]?.children?.length || 1;

  // Filtered requests
  const filteredRequests = useMemo(() => {
    if (requestFilter === 'all') return requests;
    return requests.filter(r => r.status === requestFilter);
  }, [requests, requestFilter]);

  // Calendar - Get events for selected date/month
  const calendarDays = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Previous month padding
    const prevMonth = new Date(year, month, 0);
    const prevMonthDays = prevMonth.getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthDays - i),
        isCurrentMonth: false,
        events: []
      });
    }
    
    // Current month
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const dateStr = date.toISOString().split('T')[0];
      const dayEvents = events.filter((event) => isDateInEventRange(dateStr, event));
      days.push({
        date,
        isCurrentMonth: true,
        isToday: dateStr === new Date().toISOString().split('T')[0],
        events: dayEvents
      });
    }
    
    // Next month padding
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
        events: []
      });
    }
    
    return days;
  }, [selectedDate, events]);

  const fallbackForceSummary = useMemo(() => {
    const present = soldiers.filter((s) => s.status === 'active').length;
    const leave = soldiers.filter((s) => s.status === 'leave').length;
    const mission = soldiers.filter((s) => s.status === 'training' || s.status === 'reserve').length;
    const absent = Math.max(0, soldiers.length - present - leave - mission);

    return {
      totalPersonnel: soldiers.length,
      available: present + mission,
      missing: absent,
      absenceBreakdown: {
        'Có mặt': present,
        'Làm nhiệm vụ': mission,
        'Vắng mặt': absent,
        'Nghỉ phép': leave
      }
    };
  }, [soldiers]);

  const payrollPeriodValue = payrollMonth || new Date().toISOString().slice(0, 7);

  const payrollPeriodLabel = useMemo(() => {
    if (!payrollPeriodValue) return '';
    const parsed = new Date(`${payrollPeriodValue}-01T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
      return payrollPeriodValue;
    }
    return parsed.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
  }, [payrollPeriodValue]);

  const payrollPeriodDisplay = payrollPeriodLabel || 'hiện tại';
  const effectiveTaskAllowance = {
    TRUC_BAN: payrollConfig.phu_cap_theo_loai_nhiem_vu?.TRUC_BAN ?? payrollConfig.phu_cap_truc ?? PAYROLL_TASK_ALLOWANCE_SAMPLE.TRUC_BAN,
    TRUC_DOAN: payrollConfig.phu_cap_theo_loai_nhiem_vu?.TRUC_DOAN ?? PAYROLL_TASK_ALLOWANCE_SAMPLE.TRUC_DOAN,
    CONG_TAC: payrollConfig.phu_cap_theo_loai_nhiem_vu?.CONG_TAC ?? PAYROLL_TASK_ALLOWANCE_SAMPLE.CONG_TAC,
    HUAN_LUYEN: payrollConfig.phu_cap_theo_loai_nhiem_vu?.HUAN_LUYEN ?? PAYROLL_TASK_ALLOWANCE_SAMPLE.HUAN_LUYEN,
    NHIEM_VU_DAC_BIET: payrollConfig.phu_cap_theo_loai_nhiem_vu?.NHIEM_VU_DAC_BIET ?? PAYROLL_TASK_ALLOWANCE_SAMPLE.NHIEM_VU_DAC_BIET
  };

  const payrollFilterOptions = useMemo(() => {
    // Use static lookup values so filters are always populated,
    // plus any extra values found in actual payroll records
    const staticRanks = SELECT_OPTIONS.rank;
    const staticUnits = UNITS;
    const staticPositions = POSITIONS;
    const staticBranches = SELECT_OPTIONS.branch;

    // Merge with dynamic values from records (in case data has values not in static lists)
    const dynamicRanks = payrollRecords.map(r => r.rank).filter(Boolean);
    const dynamicUnits = payrollRecords.map(r => r.unit).filter(Boolean);
    const dynamicPositions = payrollRecords.map(r => r.position).filter(Boolean);
    const dynamicBranches = payrollRecords.map(r => r.branch).filter(Boolean);

    const ranks = [...new Set([...staticRanks, ...dynamicRanks])];
    const units = [...new Set([...staticUnits, ...dynamicUnits])];
    const positions = [...new Set([...staticPositions, ...dynamicPositions])];
    const branches = [...new Set([...staticBranches, ...dynamicBranches])];

    return { ranks, units, positions, branches };
  }, [payrollRecords]);

  const filteredPayrollRecords = useMemo(() => {
    const q = payrollSearch.trim().toLowerCase();
    return payrollRecords.filter(r => {
      if (payrollFilterRank && r.rank !== payrollFilterRank) return false;
      if (payrollFilterUnit && r.unit !== payrollFilterUnit) return false;
      if (payrollFilterPosition && r.position !== payrollFilterPosition) return false;
      if (payrollFilterBranch && r.branch !== payrollFilterBranch) return false;
      if (q) {
        const name = (r.full_name || r.soldier_name || '').toLowerCase();
        const sn = (r.service_number || '').toLowerCase();
        const rank = (r.rank || '').toLowerCase();
        const unit = (r.unit || '').toLowerCase();
        if (!name.includes(q) && !sn.includes(q) && !rank.includes(q) && !unit.includes(q)) return false;
      }
      return true;
    });
  }, [payrollRecords, payrollFilterRank, payrollFilterUnit, payrollFilterPosition, payrollFilterBranch, payrollSearch]);

  const payrollTotalPages = Math.max(1, Math.ceil(filteredPayrollRecords.length / PAYROLL_PAGE_SIZE));
  const paginatedPayrollRecords = useMemo(() => {
    const start = (payrollPage - 1) * PAYROLL_PAGE_SIZE;
    return filteredPayrollRecords.slice(start, start + PAYROLL_PAGE_SIZE);
  }, [filteredPayrollRecords, payrollPage]);

  const loadPayrolls = useCallback(async ({ silent = false } = {}) => {
    if (activeSection !== 'payrolls') return;
    try {
      if (!silent) setPayrollLoading(true);
      setPayrollError('');
      const data = await api.payrolls.list(payrollPeriodValue);
      setPayrollRecords(data.records || []);
      setPayrollSummary(data.summary || null);
      setSelectedPayroll((prev) => {
        if (!data.records?.length) return null;
        if (prev) {
          return data.records.find((record) => record.payroll_id === prev.payroll_id) || data.records[0];
        }
        return data.records[0];
      });
    } catch (err) {
      setPayrollError(err.message || 'Không thể tải bảng lương');
    } finally {
      if (!silent) setPayrollLoading(false);
    }
  }, [activeSection, payrollPeriodValue]);

  useEffect(() => {
    if (activeSection === 'payrolls') {
      loadPayrolls();
    }
  }, [activeSection, loadPayrolls]);

  // ─── Load Personnel Requests from DB ───
  useEffect(() => {
    if (activeSection !== 'requests') return;
    let cancelled = false;
    (async () => {
      try {
        const data = await api.personnelRequests.list();
        if (!cancelled) setRequests(data || []);
      } catch (err) {
        console.error('Failed to load requests:', err);
      }
    })();
    return () => { cancelled = true; };
  }, [activeSection]);

  useEffect(() => {
    if (!payrollRecords.length) {
      setSelectedPayroll(null);
      return;
    }
    setSelectedPayroll((prev) => {
      if (!prev) return payrollRecords[0];
      return payrollRecords.find((record) => record.payroll_id === prev.payroll_id) || payrollRecords[0];
    });
  }, [payrollRecords]);

  // ─── Real attendance data from DB ───
  const [payrollTimeline, setPayrollTimeline] = useState([]);
  const [payrollAttendanceStats, setPayrollAttendanceStats] = useState(null);
  const [timelineDirty, setTimelineDirty] = useState(false);
  const [timelineSaving, setTimelineSaving] = useState(false);

  useEffect(() => {
    if (!selectedPayroll || !payrollMonth) {
      setPayrollTimeline([]);
      setPayrollAttendanceStats(null);
      setTimelineDirty(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await api.payrolls.attendance(selectedPayroll.soldier_id, payrollMonth);
        if (cancelled) return;
        // Days with real=true show as-is; days with real=false show empty placeholder
        const calendar = (data.calendar || []).map((d) => {
          if (d.real) return d;
          // No fake data — leave as-is (no duty scheduled)
          return { ...d, key: 'leave', label: 'Nghỉ phép' };
        });
        setPayrollTimeline(calendar);
        setPayrollAttendanceStats(data.stats || null);
        setTimelineDirty(false);
      } catch {
        // Fallback to empty calendar if endpoint fails
        const [year, month] = payrollMonth.split('-').map(Number);
        if (!year || !month) return;
        const totalDays = new Date(year, month, 0).getDate();
        const fallback = Array.from({ length: totalDays }, (_, idx) => {
          return { day: idx + 1, key: 'leave', label: 'Nghỉ phép', real: false };
        });
        if (!cancelled) {
          setPayrollTimeline(fallback);
          setPayrollAttendanceStats(null);
          setTimelineDirty(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [selectedPayroll, payrollMonth]);

  const totalWorkingDays = useMemo(() => {
    if (payrollTimeline.length) return payrollTimeline.length;
    if (!payrollMonth) return 30;
    const [year, month] = payrollMonth.split('-').map((value) => Number(value));
    if (!year || !month) return 30;
    return new Date(year, month, 0).getDate();
  }, [payrollTimeline, payrollMonth]);

  const handleSelectPayroll = useCallback((record) => {
    setSelectedPayroll(record);
    setShowPayslipConfirm(false);
  }, []);

  const handleSendPayslip = useCallback(async (accept) => {
    if (!accept) {
      setShowPayslipConfirm(false);
      return;
    }
    if (!selectedPayroll) return;
    try {
      setPayrollLoading(true);
      const result = await api.payrolls.sendPayslip(selectedPayroll.payroll_id);
      const periodText = payrollPeriodLabel ? payrollPeriodLabel.toLowerCase() : 'hiện tại';
      const recipientName = selectedPayroll.full_name || selectedPayroll.soldier_name;
      const emailTo = result?.emailSentTo;
      setSuccessMessage(
        emailTo
          ? `Đã gửi phiếu đãi ngộ ${periodText} cho ${recipientName} đến email ${emailTo}`
          : `Đã gửi phiếu đãi ngộ ${periodText} cho ${recipientName}`
      );
      await loadPayrolls({ silent: true });
    } catch (err) {
      setPayrollError(err.message || 'Không thể gửi phiếu đãi ngộ');
    } finally {
      setShowPayslipConfirm(false);
      setPayrollLoading(false);
    }
  }, [selectedPayroll, payrollPeriodLabel, loadPayrolls]);

  const handleSendAllPayslips = useCallback(async (accept) => {
    if (!accept) {
      setShowSendAllConfirm(false);
      return;
    }
    const records = filteredPayrollRecords.length ? filteredPayrollRecords : payrollRecords;
    if (!records.length) return;
    try {
      setPayrollLoading(true);
      setSendAllProgress({ total: records.length, sent: 0, failed: 0 });
      let sent = 0;
      let failed = 0;
      for (const record of records) {
        try {
          await api.payrolls.sendPayslip(record.payroll_id);
          sent++;
        } catch {
          failed++;
        }
        setSendAllProgress({ total: records.length, sent, failed });
      }
      await loadPayrolls({ silent: true });
      setSuccessMessage(
        `Đã gửi ${sent}/${records.length} phiếu đãi ngộ ${payrollPeriodDisplay}` +
        (failed ? ` (${failed} thất bại)` : '')
      );
    } catch (err) {
      setPayrollError(err.message || 'Không thể gửi tất cả phiếu đãi ngộ');
    } finally {
      setShowSendAllConfirm(false);
      setPayrollLoading(false);
      setSendAllProgress(null);
    }
  }, [filteredPayrollRecords, payrollRecords, payrollPeriodDisplay, loadPayrolls]);

  const handleSaveTimeline = useCallback(async () => {
    if (!selectedPayroll || !payrollTimeline.length || !payrollMonth) return;
    try {
      setTimelineSaving(true);
      await api.payrolls.saveTimeline({
        soldierId: selectedPayroll.soldier_id,
        period: payrollMonth,
        calendar: payrollTimeline.map(d => ({ day: d.day, key: d.key, label: d.label }))
      });
      setTimelineDirty(false);
      setSuccessMessage('Đã lưu lịch trực vào cơ sở dữ liệu!');
    } catch (err) {
      setPayrollError(err.message || 'Không thể lưu lịch trực');
    } finally {
      setTimelineSaving(false);
    }
  }, [selectedPayroll, payrollTimeline, payrollMonth]);

  const handleSyncPayroll = useCallback(async () => {
    try {
      setPayrollLoading(true);
      // First save timeline edits to DB if dirty
      if (timelineDirty && selectedPayroll && payrollTimeline.length && payrollMonth) {
        await api.payrolls.saveTimeline({
          soldierId: selectedPayroll.soldier_id,
          period: payrollMonth,
          calendar: payrollTimeline.map(d => ({ day: d.day, key: d.key, label: d.label }))
        });
        setTimelineDirty(false);
      }
      // Then sync/recalculate payroll using real duty data from DB
      await api.payrolls.sync({
        period: payrollPeriodValue,
        config: {
          luong_co_so: payrollConfig.luong_co_so,
          ty_le_bhxh: payrollConfig.ty_le_bhxh,
          ty_le_bhyt: payrollConfig.ty_le_bhyt,
          phu_cap_theo_loai_nhiem_vu: payrollConfig.phu_cap_theo_loai_nhiem_vu
        }
      });
      await loadPayrolls({ silent: true });
      setSuccessMessage(`Đã tính lại lương toàn bộ quân nhân kỳ ${payrollPeriodDisplay} từ dữ liệu lịch trực thực tế`);
    } catch (err) {
      setPayrollError(err.message || 'Không thể tính lương');
    } finally {
      setPayrollLoading(false);
    }
  }, [payrollPeriodValue, payrollPeriodDisplay, loadPayrolls, timelineDirty, selectedPayroll, payrollTimeline, payrollMonth, payrollConfig]);

  const handleSyncSelectedPayroll = useCallback(async () => {
    if (!selectedPayroll?.soldier_id) return;
    try {
      setPayrollLoading(true);
      if (timelineDirty && payrollTimeline.length && payrollMonth) {
        await api.payrolls.saveTimeline({
          soldierId: selectedPayroll.soldier_id,
          period: payrollMonth,
          calendar: payrollTimeline.map((d) => ({ day: d.day, key: d.key, label: d.label }))
        });
        setTimelineDirty(false);
      }
      await api.payrolls.syncSoldier({
        period: payrollPeriodValue,
        soldierId: selectedPayroll.soldier_id,
        config: {
          luong_co_so: payrollConfig.luong_co_so,
          ty_le_bhxh: payrollConfig.ty_le_bhxh,
          ty_le_bhyt: payrollConfig.ty_le_bhyt,
          phu_cap_theo_loai_nhiem_vu: payrollConfig.phu_cap_theo_loai_nhiem_vu
        }
      });
      await loadPayrolls({ silent: true });
      setSuccessMessage(`Đã tính lại lương cho ${selectedPayroll.full_name || selectedPayroll.soldier_name} kỳ ${payrollPeriodDisplay}`);
    } catch (err) {
      setPayrollError(err.message || 'Không thể tính lương quân nhân đã chọn');
    } finally {
      setPayrollLoading(false);
    }
  }, [selectedPayroll, timelineDirty, payrollTimeline, payrollMonth, payrollPeriodValue, payrollConfig, loadPayrolls, payrollPeriodDisplay]);

  const handleSyncPayrollByRecord = useCallback(async (record) => {
    if (!record?.soldier_id) return;
    try {
      setPayrollLoading(true);
      await api.payrolls.syncSoldier({
        period: payrollPeriodValue,
        soldierId: record.soldier_id,
        config: {
          luong_co_so: payrollConfig.luong_co_so,
          ty_le_bhxh: payrollConfig.ty_le_bhxh,
          ty_le_bhyt: payrollConfig.ty_le_bhyt,
          phu_cap_theo_loai_nhiem_vu: payrollConfig.phu_cap_theo_loai_nhiem_vu
        }
      });
      await loadPayrolls({ silent: true });
      setSuccessMessage(`Đã tính lương cho ${record.full_name || record.soldier_name || 'quân nhân đã chọn'} kỳ ${payrollPeriodDisplay}`);
    } catch (err) {
      setPayrollError(err.message || 'Không thể tính lương quân nhân đã chọn');
    } finally {
      setPayrollLoading(false);
    }
  }, [payrollPeriodValue, payrollConfig, loadPayrolls, payrollPeriodDisplay]);

  const handleApprovePayroll = useCallback(async () => {
    try {
      setPayrollLoading(true);
      await api.payrolls.approve({ period: payrollPeriodValue });
      await loadPayrolls({ silent: true });
      setSuccessMessage(`Đã duyệt bảng lương kỳ ${payrollPeriodDisplay}`);
    } catch (err) {
      setPayrollError(err.message || 'Không thể duyệt bảng lương');
    } finally {
      setPayrollLoading(false);
    }
  }, [payrollPeriodValue, payrollPeriodDisplay, loadPayrolls]);

  const handleExportPayroll = useCallback(() => {
    if (!payrollRecords.length || typeof window === 'undefined') return;
    const headers = ['Họ và tên', 'Cấp bậc', 'Đơn vị', 'Chức vụ', 'Hệ số', 'Buổi trực', 'Thâm niên (năm)', 'Thực lĩnh'];
    const rows = payrollRecords.map((record) => [
      record.soldier_name || record.full_name,
      record.rank,
      record.unit,
      record.position,
      record.he_so || (record.base_salary / 2340000).toFixed(2),
      record.truc_days || record.days_worked || 0,
      record.tham_nien_years || (record.service_days ? (record.service_days / 365).toFixed(1) : '0'),
      formatCurrency(record.net_salary)
    ]);
    const escapeCell = (cell) => {
      if (cell === undefined || cell === null) return '';
      const value = String(cell).replace(/"/g, '""');
      return `"${value}"`;
    };
    const csv = [headers.map(escapeCell).join(','), ...rows.map((row) => row.map(escapeCell).join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `payroll-${payrollPeriodValue}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [payrollRecords, payrollPeriodValue]);

  const earningsBreakdown = selectedPayroll
    ? [
        { label: 'Lương theo hệ số', value: selectedPayroll.base_salary },
        { label: 'Phụ cấp chức vụ', value: selectedPayroll.position_allowance },
        { label: 'Phụ cấp thâm niên', value: selectedPayroll.tham_nien_allowance || selectedPayroll.overtime_hours || 0 },
        ...(((selectedPayroll.task_allowance_breakdown || []).length > 0)
          ? (selectedPayroll.task_allowance_breakdown || []).map((item) => ({
              label: `Phụ cấp ${PAYROLL_TASK_TYPE_LABELS[item.type] || item.type} (${item.count} lượt)` ,
              value: item.total || 0
            }))
          : [{ label: 'Phụ cấp nhiệm vụ theo lịch hoàn thành', value: selectedPayroll.truc_allowance || 0 }]),
        { label: 'Phụ cấp nhiệm vụ theo SSCĐ', value: selectedPayroll.nhiem_vu_allowance || selectedPayroll.readiness_bonus || 0 },
        { label: 'Điều chỉnh cộng từ quyết định', value: selectedPayroll.payroll_adjustment_bonus || 0 }
      ]
    : [];

  const deductionBreakdown = selectedPayroll
    ? [
        { label: 'BHXH (8%)', value: selectedPayroll.bhxh || Math.round(selectedPayroll.base_salary * 0.08) },
        { label: 'BHYT (1.5%)', value: selectedPayroll.bhyt || Math.round(selectedPayroll.base_salary * 0.015) },
        { label: 'Điều chỉnh giảm trừ từ quyết định', value: selectedPayroll.payroll_adjustment_deduction || 0 }
      ]
    : [];

  const payrollAdjustmentItems = selectedPayroll?.payroll_adjustments || [];

  const totalIncome = earningsBreakdown.reduce((sum, item) => sum + (item.value || 0), 0);
  const totalDeductions = deductionBreakdown.reduce((sum, item) => sum + (item.value || 0), 0);

  const payslipStatus = selectedPayroll
    ? selectedPayroll.status === 'paid'
      ? { label: 'Đã thanh toán', tone: 'success' }
      : selectedPayroll.status === 'sent'
        ? { label: 'Đã gửi', tone: 'info' }
        : selectedPayroll.status === 'approved'
          ? { label: 'Đã duyệt', tone: 'success' }
          : selectedPayroll.status === 'on-hold'
            ? { label: 'Tạm giữ', tone: 'warning' }
            : selectedPayroll.status === 'not_calculated'
              ? { label: 'Chưa tính', tone: 'neutral' }
              : { label: 'Chờ duyệt', tone: 'pending' }
    : null;
  const sendStatusText = selectedPayroll?.sent_at ? `Đã gửi ${formatDate(selectedPayroll.sent_at)}` : 'Chưa gửi';
  const sendStatusTone = selectedPayroll?.sent_at ? 'neutral' : 'muted';
  const payrollReference = selectedPayroll?.payroll_id
    ? selectedPayroll.payroll_id.slice(-6).toUpperCase()
    : selectedPayroll?.service_number || '--';
  const summarizedGross = selectedPayroll?.total_salary || totalIncome;
  const summarizedDeductions = selectedPayroll?.deductions || totalDeductions;
  const summarizedNet = selectedPayroll?.net_salary || Math.max(summarizedGross - summarizedDeductions, 0);

  const payrollStats = useMemo(() => {
    const fallback = {
      totalSoldiers: payrollRecords.length,
      paidCount: payrollRecords.filter((r) => r.status === 'paid').length,
      sentCount: payrollRecords.filter((r) => r.status === 'sent' || Boolean(r.sent_at)).length,
      approvedCount: payrollRecords.filter((r) => r.status === 'approved' || Boolean(r.approved_at)).length,
      pendingCount: payrollRecords.filter((r) => r.status === 'pending').length,
      notCalculatedCount: payrollRecords.filter((r) => r.status === 'not_calculated').length,
      onHoldCount: payrollRecords.filter((r) => r.status === 'on-hold').length,
      totalGross: payrollRecords.reduce((sum, record) => sum + record.total_salary, 0),
      totalNet: payrollRecords.reduce((sum, record) => sum + record.net_salary, 0),
      lastSyncedAt: null
    };
    if (payrollSummary) {
      return {
        ...fallback,
        ...payrollSummary,
        lastSyncedAt: payrollSummary.lastSyncedAt || payrollSummary.last_synced_at || fallback.lastSyncedAt
      };
    }
    return fallback;
  }, [payrollRecords, payrollSummary]);

  const payrollSummaryCards = useMemo(() => (
    [
      {
        key: 'headcount',
        label: 'Tổng quân số',
        value: payrollStats.totalSoldiers?.toLocaleString('vi-VN') || '0',
        icon: 'users'
      },
      {
        key: 'gross',
        label: 'Tổng quỹ lương',
        value: formatCurrency(payrollStats.totalGross),
        icon: 'payrolls'
      },
      {
        key: 'net',
        label: 'Thực lĩnh dự kiến',
        value: formatCurrency(payrollStats.totalNet),
        icon: 'check'
      },
      {
        key: 'paid',
        label: 'Đã thanh toán',
        value: `${payrollStats.paidCount}/${Math.max(payrollStats.totalSoldiers || 0, 1)}`,
        icon: 'activity'
      }
    ]
  ), [payrollStats]);

  const payrollLastSyncedText = useMemo(() => {
    if (!payrollStats.lastSyncedAt) return 'Chưa tính lương';
    const parsed = new Date(payrollStats.lastSyncedAt);
    if (Number.isNaN(parsed.getTime())) {
      return payrollStats.lastSyncedAt;
    }
    return parsed.toLocaleString('vi-VN');
  }, [payrollStats.lastSyncedAt]);

  // ============================================
  // API CALLS
  // ============================================
  const refreshSelected = useCallback(async (soldierId) => {
    if (!soldierId) return;
    try {
      const detail = await api.soldiers.detail(soldierId);
      const normalizedDetail = normalizeSoldierRecord(detail);
      setSelected(normalizedDetail);
      setDetailForm({ ...BASE_FORM, ...normalizedDetail });
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadEquipmentAssignments = useCallback(async (soldierId) => {
    const id = String(soldierId || '').trim();
    if (!id) {
      setEquipmentAssignments([]);
      return;
    }
    setEquipmentAssignmentLoading(true);
    try {
      const response = await api.soldiers.listEquipmentManagerAssignments(id);
      const rows = Array.isArray(response?.items)
        ? response.items
        : Array.isArray(response)
          ? response
          : [];
      setEquipmentAssignments(rows);
    } catch (err) {
      console.error(err);
      setEquipmentAssignments([]);
    } finally {
      setEquipmentAssignmentLoading(false);
    }
  }, []);

  const createEquipmentAssignment = useCallback(async (event) => {
    event?.preventDefault?.();
    if (!selectedId) return;
    const scopeValue = String(equipmentAssignmentForm.scope_value || '').trim();
    if (!scopeValue) {
      setError('Vui lòng nhập phạm vi phân nhiệm vụ (scope_value)');
      return;
    }

    try {
      const payload = {
        scope_type: equipmentAssignmentForm.scope_type,
        scope_value: scopeValue,
        managing_unit: equipmentAssignmentForm.managing_unit || selected?.unit || '',
        status: equipmentAssignmentForm.status,
        note: equipmentAssignmentForm.note || null
      };
      if (editingEquipmentAssignmentId) {
        await api.soldiers.updateEquipmentManagerAssignment(editingEquipmentAssignmentId, payload);
        setSuccessMessage('Đã cập nhật phạm vi nhiệm vụ quản lý trang bị');
      } else {
        await api.soldiers.createEquipmentManagerAssignment(selectedId, payload);
        setSuccessMessage('Đã tạo phân nhiệm vụ quản lý trang bị');
      }
      setEditingEquipmentAssignmentId('');
      setEquipmentAssignmentForm((prev) => ({ ...prev, scope_type: 'category', scope_value: '', status: 'pending', note: '' }));
      await loadEquipmentAssignments(selectedId);
    } catch (err) {
      setError(err?.message || 'Không thể lưu phân nhiệm vụ quản lý trang bị');
    }
  }, [editingEquipmentAssignmentId, equipmentAssignmentForm, loadEquipmentAssignments, selected?.unit, selectedId]);

  const updateEquipmentAssignmentStatus = useCallback(async (assignmentId, status) => {
    if (!assignmentId || !status) return;
    try {
      await api.soldiers.updateEquipmentManagerAssignment(assignmentId, { status });
      setSuccessMessage(`Đã cập nhật nhiệm vụ sang trạng thái ${status}`);
      await loadEquipmentAssignments(selectedId);
    } catch (err) {
      setError(err?.message || 'Không thể cập nhật trạng thái nhiệm vụ');
    }
  }, [loadEquipmentAssignments, selectedId]);

  const beginEditEquipmentAssignment = useCallback((assignment) => {
    if (!assignment?.assignment_id) return;
    setEditingEquipmentAssignmentId(assignment.assignment_id);
    setEquipmentAssignmentForm({
      scope_type: assignment.scope_type || 'category',
      scope_value: assignment.scope_value || '',
      managing_unit: assignment.managing_unit || selected?.unit || '',
      status: assignment.status || 'pending',
      note: assignment.note || ''
    });
  }, [selected?.unit]);

  const resetEquipmentAssignmentEditor = useCallback(() => {
    setEditingEquipmentAssignmentId('');
    setEquipmentAssignmentForm((prev) => ({
      ...prev,
      scope_type: 'category',
      scope_value: '',
      status: 'pending',
      note: ''
    }));
  }, []);

  const openSoldierDetailFromAttendance = useCallback(async (soldier) => {
    if (!soldier?.soldier_id) return;
    const normalizedSoldier = normalizeSoldierRecord(soldier);
    // Open modal first so the action always gives immediate visual feedback.
    setSelected(normalizedSoldier);
    setDetailForm({ ...BASE_FORM, ...normalizedSoldier });
    setShowDetailModal(true);
    await refreshSelected(normalizedSoldier.soldier_id);
  }, [refreshSelected]);

  const loadSoldiers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.soldiers.list();
      const normalizedData = (Array.isArray(data) ? data : []).map(normalizeSoldierRecord);
      // Separate active and archived
      const active = normalizedData.filter(s => s.status !== 'discharged');
      const archived = normalizedData.filter(s => s.status === 'discharged');
      setSoldiers(active);
      setArchivedSoldiers(archived);
      
      if (selectedId) {
        const exists = normalizedData.some((s) => s.soldier_id === selectedId);
        if (exists) await refreshSelected(selectedId);
        else {
          setSelected(null);
          setDetailForm(BASE_FORM);
        }
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [refreshSelected, selectedId]);

  const loadRewardRecords = useCallback(async (incomingFilters = {}, nextPage = 1) => {
    setRewardLoading(true);
    try {
      const response = await api.soldiers.listRewardRecordsByTarget({
        target_type: incomingFilters.target_type,
        target_unit: incomingFilters.target_unit,
        soldier_id: incomingFilters.soldier_id,
        status: incomingFilters.status,
        keyword: incomingFilters.keyword,
        reward_type: incomingFilters.reward_type,
        decision_from: incomingFilters.decision_from,
        decision_to: incomingFilters.decision_to,
        sortBy: incomingFilters.sortBy,
        sortOrder: incomingFilters.sortOrder,
        page: nextPage,
        pageSize: rewardPageSize
      });
      const items = Array.isArray(response?.items) ? response.items : (Array.isArray(response) ? response : []);
      const dedupedItems = Array.from(new Map(items.map((item) => [item.reward_id || `${item.soldier_id}-${item.decision_number}-${item.decision_date}`, item])).values());
      setRewardRecords(dedupedItems);
      const total = Number(response?.total || dedupedItems.length || 0);
      const page = Number(response?.page || nextPage || 1);
      const totalPages = Number(response?.totalPages || Math.max(1, Math.ceil(total / rewardPageSize)));
      setRewardTotal(total);
      setRewardPage(page);
      setRewardTotalPages(totalPages);
    } catch (err) {
      const fallbackSoldierId = String(incomingFilters?.soldier_id || '').trim();
      if (fallbackSoldierId) {
        try {
          const legacyResponse = await api.soldiers.listRewards(fallbackSoldierId, {
            status: incomingFilters.status,
            keyword: incomingFilters.keyword,
            reward_type: incomingFilters.reward_type,
            decision_from: incomingFilters.decision_from,
            decision_to: incomingFilters.decision_to,
            sortBy: incomingFilters.sortBy,
            sortOrder: incomingFilters.sortOrder,
            page: nextPage,
            pageSize: rewardPageSize
          });
          const legacyItems = Array.isArray(legacyResponse?.items)
            ? legacyResponse.items
            : (Array.isArray(legacyResponse) ? legacyResponse : []);
          const dedupedLegacyItems = Array.from(new Map(legacyItems.map((item) => [item.reward_id || `${item.soldier_id}-${item.decision_number}-${item.decision_date}`, item])).values());
          setRewardRecords(dedupedLegacyItems);
          const legacyTotal = Number(legacyResponse?.total || dedupedLegacyItems.length || 0);
          setRewardTotal(legacyTotal);
          setRewardPage(Number(legacyResponse?.page || nextPage || 1));
          setRewardTotalPages(Number(legacyResponse?.totalPages || Math.max(1, Math.ceil(legacyTotal / rewardPageSize))));
          setError('');
          return;
        } catch (legacyErr) {
          setError(legacyErr.message || err.message || 'Không thể tải danh sách khen thưởng');
        }
      } else {
        setError(err.message || 'Không thể tải danh sách khen thưởng');
      }
      setRewardRecords([]);
      setRewardTotal(0);
      setRewardTotalPages(1);
    } finally {
      setRewardLoading(false);
    }
  }, [rewardPageSize]);

  const loadDisciplinaryRecords = useCallback(async (incomingFilters = {}, nextPage = 1) => {
    setDisciplineLoading(true);
    try {
      const response = await api.soldiers.listDisciplineRecordsByTarget({
        target_type: incomingFilters.target_type,
        target_unit: incomingFilters.target_unit,
        soldier_id: incomingFilters.soldier_id,
        status: incomingFilters.status,
        keyword: incomingFilters.keyword,
        violation_type: incomingFilters.violation_type,
        decision_from: incomingFilters.decision_from,
        decision_to: incomingFilters.decision_to,
        sortBy: incomingFilters.sortBy,
        sortOrder: incomingFilters.sortOrder,
        page: nextPage,
        pageSize: disciplinePageSize
      });
      const items = Array.isArray(response?.items) ? response.items : (Array.isArray(response) ? response : []);
      const dedupedItems = Array.from(new Map(items.map((item) => [item.disciplinary_id || `${item.soldier_id}-${item.decision_number}-${item.decision_date}`, item])).values());
      setDisciplineRecords(dedupedItems);
      const total = Number(response?.total || dedupedItems.length || 0);
      const page = Number(response?.page || nextPage || 1);
      const totalPages = Number(response?.totalPages || Math.max(1, Math.ceil(total / disciplinePageSize)));
      setDisciplineTotal(total);
      setDisciplinePage(page);
      setDisciplineTotalPages(totalPages);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách kỷ luật');
      setDisciplineRecords([]);
      setDisciplineTotal(0);
      setDisciplineTotalPages(1);
    } finally {
      setDisciplineLoading(false);
    }
  }, [disciplinePageSize]);

  const handleRewardSort = useCallback((sortBy) => {
    const nextSort = toggleSort(rewardFilters.sortBy, rewardFilters.sortOrder, sortBy);
    const next = {
      ...rewardFilters,
      ...nextSort
    };
    setRewardFilters(next);
    setRewardPage(1);
    loadRewardRecords(next, 1);
  }, [loadRewardRecords, rewardFilters]);

  const handleDisciplineSort = useCallback((sortBy) => {
    const nextSort = toggleSort(disciplineFilters.sortBy, disciplineFilters.sortOrder, sortBy);
    const next = {
      ...disciplineFilters,
      ...nextSort
    };
    setDisciplineFilters(next);
    setDisciplinePage(1);
    loadDisciplinaryRecords(next, 1);
  }, [disciplineFilters, loadDisciplinaryRecords]);

  const handleRewardExportCsv = useCallback(async () => {
    const soldierId = String(rewardFilters.soldier_id || '').trim();
    if (!soldierId) {
      setError('Vui lòng chọn mục tiêu cá nhân cụ thể để xuất CSV khen thưởng');
      return;
    }
    setRewardExporting(true);
    try {
      const csv = await api.soldiers.exportRewardsCsv(soldierId, {
        status: rewardFilters.status,
        keyword: rewardFilters.keyword,
        reward_type: rewardFilters.reward_type,
        decision_from: rewardFilters.decision_from,
        decision_to: rewardFilters.decision_to,
        sortBy: rewardFilters.sortBy,
        sortOrder: rewardFilters.sortOrder
      });
      downloadCsvText(csv, `reward-records-${soldierId}.csv`);
    } catch (err) {
      setError(err.message || 'Không thể xuất CSV khen thưởng');
    } finally {
      setRewardExporting(false);
    }
  }, [rewardFilters]);

  const handleDisciplineExportCsv = useCallback(async () => {
    const soldierId = String(disciplineFilters.soldier_id || '').trim();
    if (!soldierId) {
      setError('Vui lòng chọn mục tiêu cá nhân cụ thể để xuất CSV kỷ luật');
      return;
    }
    setDisciplineExporting(true);
    try {
      const csv = await api.soldiers.exportDisciplinesCsv(soldierId, {
        status: disciplineFilters.status,
        keyword: disciplineFilters.keyword,
        violation_type: disciplineFilters.violation_type,
        decision_from: disciplineFilters.decision_from,
        decision_to: disciplineFilters.decision_to,
        sortBy: disciplineFilters.sortBy,
        sortOrder: disciplineFilters.sortOrder
      });
      downloadCsvText(csv, `discipline-records-${soldierId}.csv`);
    } catch (err) {
      setError(err.message || 'Không thể xuất CSV kỷ luật');
    } finally {
      setDisciplineExporting(false);
    }
  }, [disciplineFilters]);

  const handleSaveReward = useCallback(async (event) => {
    event.preventDefault();
    if (rewardSavingRef.current) return;
    rewardSavingRef.current = true;
    const targetType = String(rewardForm.target_type || 'individual').trim().toLowerCase();
    const targetSoldierId = String(rewardForm.target_soldier_id || rewardForm.soldier_id || '').trim();
    const targetUnit = String(rewardForm.target_unit || '').trim();
    if (targetType === 'individual' && !targetSoldierId) {
      setError('Vui lòng chọn quân nhân cụ thể cho hồ sơ khen thưởng');
      return;
    }
    if (targetType === 'unit' && !targetUnit) {
      setError('Vui lòng chọn đơn vị áp dụng cho hồ sơ khen thưởng');
      return;
    }
    try {
      if (rewardEditingId) {
        const row = rewardRecords.find((item) => item.reward_id === rewardEditingId);
        const updateSoldierId = String(row?.soldier_id || targetSoldierId || '').trim();
        if (!updateSoldierId) {
          setError('Không tìm thấy quân nhân gắn với hồ sơ cần cập nhật');
          return;
        }
        await api.soldiers.updateReward(updateSoldierId, rewardEditingId, { ...rewardForm, soldier_id: updateSoldierId });
        setSuccessMessage('Đã cập nhật hồ sơ khen thưởng');
      } else {
        // Duplicate check: existing record with same decision number and decision date
        const dupQuery = {};
        if (targetType === 'individual') dupQuery.soldier_id = targetSoldierId;
        if (targetType === 'unit') dupQuery.target_unit = targetUnit;
        if (String(rewardForm.decision_number || '').trim()) dupQuery.keyword = String(rewardForm.decision_number || '').trim();
        if (String(rewardForm.decision_date || '').trim()) {
          dupQuery.decision_from = String(rewardForm.decision_date).trim();
          dupQuery.decision_to = String(rewardForm.decision_date).trim();
        }
        dupQuery.pageSize = 1;

        let dupFound = false;
        try {
          const dupRes = await api.soldiers.listRewardRecordsByTarget(dupQuery);
          if (dupRes && Number(dupRes.total || 0) > 0) dupFound = true;
        } catch (e) {
          // ignore duplicate check failure and proceed to create
          dupFound = false;
        }

        const doCreate = async () => {
          await api.soldiers.createRewardRecordByTarget({
            ...rewardForm,
            target_type: targetType,
            target_soldier_id: targetSoldierId,
            target_unit: targetUnit,
            soldier_id: targetSoldierId
          });
          setSuccessMessage('Đã thêm hồ sơ khen thưởng');
        };

        if (dupFound) {
          setConfirmAction({
            title: 'Hồ sơ trùng',
            message: 'Đã tồn tại hồ sơ có cùng số quyết định và ngày quyết định. Bạn có muốn tiếp tục tạo hồ sơ mới không?',
            onConfirm: async () => {
              try {
                await doCreate();
                setConfirmAction(null);
                const nextFilters = { ...rewardFilters };
                setRewardFilters(nextFilters);
                setRewardForm({ ...REWARD_FORM_INITIAL });
                setRewardEditingId('');
                await loadRewardRecords(nextFilters);
              } catch (err) {
                setError(err.message || 'Không thể lưu hồ sơ khen thưởng');
              }
            },
            onCancel: () => setConfirmAction(null)
          });
        } else {
          await doCreate();
        }
      }
      // If confirmation modal handled reload/reset, skip here
      if (!confirmAction) {
        const nextFilters = { ...rewardFilters };
        setRewardFilters(nextFilters);
        setRewardForm({ ...REWARD_FORM_INITIAL });
        setRewardEditingId('');
        await loadRewardRecords(nextFilters);
      }
    } catch (err) {
      setError(err.message || 'Không thể lưu hồ sơ khen thưởng');
    } finally {
      rewardSavingRef.current = false;
    }
  }, [rewardEditingId, rewardFilters, rewardForm, rewardRecords, loadRewardRecords]);

  const handleDeleteReward = useCallback((record) => {
    if (!record?.reward_id || !record?.soldier_id) return;
    setConfirmAction({
      title: 'Xóa hồ sơ khen thưởng',
      message: 'Bạn có chắc chắn muốn xóa hồ sơ khen thưởng này?',
      onConfirm: async () => {
        try {
          await api.soldiers.deleteReward(record.soldier_id, record.reward_id);
          setSuccessMessage('Đã xóa hồ sơ khen thưởng');
          await loadRewardRecords({ ...rewardFilters, soldier_id: record.soldier_id });
        } catch (err) {
          setError(err.message || 'Không thể xóa hồ sơ khen thưởng');
        }
        setConfirmAction(null);
      },
      onCancel: () => setConfirmAction(null)
    });
  }, [loadRewardRecords, rewardFilters]);

  const handleCreateRewardSamples = useCallback(async () => {
    if (!Array.isArray(soldiers) || soldiers.length === 0) {
      setError('Chưa có quân nhân để tạo dữ liệu mẫu khen thưởng.');
      return;
    }
    const selectedSoldiers = soldiers.slice(0, 2);
    const today = new Date().toISOString().slice(0, 10);
    const timestamp = Date.now();
    try {
      setRewardSampleLoading(true);
      setError('');
      for (let i = 0; i < selectedSoldiers.length; i += 1) {
        const soldier = selectedSoldiers[i];
        const targetSoldierId = String(soldier?.soldier_id || '').trim();
        if (!targetSoldierId) continue;
        await api.soldiers.createRewardRecordByTarget({
          ...REWARD_FORM_INITIAL,
          target_type: 'individual',
          target_soldier_id: targetSoldierId,
          soldier_id: targetSoldierId,
          target_unit: String(soldier?.unit || availableUnits[0] || '').trim(),
          decision_number: `KT-MAU-${timestamp + i}`,
          decision_date: today,
          effective_from: today,
          reward_type: i === 0 ? 'Giấy khen đơn vị' : 'Bằng khen Bộ tư lệnh',
          level: i === 0 ? 'Đại đội' : 'Sư đoàn',
          status: i === 0 ? 'approved' : 'pending',
          reason: i === 0 ? 'Hoàn thành xuất sắc nhiệm vụ huấn luyện.' : 'Thành tích nổi bật trong công tác trực sẵn sàng chiến đấu.',
          issued_by: i === 0 ? 'Chỉ huy trung đoàn' : 'Bộ tư lệnh',
          notes: 'Dữ liệu mẫu phục vụ kiểm thử giao diện.'
        });
      }
      await loadRewardRecords({ ...rewardFilters }, 1);
      setSuccessMessage('Đã tạo dữ liệu mẫu khen thưởng.');
    } catch (err) {
      setError(err.message || 'Không thể tạo dữ liệu mẫu khen thưởng');
    } finally {
      setRewardSampleLoading(false);
    }
  }, [soldiers, availableUnits, rewardFilters, loadRewardRecords]);

  const handleSaveDiscipline = useCallback(async (event) => {
    event.preventDefault();
    if (disciplineSavingRef.current) return;
    disciplineSavingRef.current = true;
    const targetType = String(disciplineForm.target_type || 'individual').trim().toLowerCase();
    const targetSoldierId = String(disciplineForm.target_soldier_id || disciplineForm.soldier_id || '').trim();
    const targetUnit = String(disciplineForm.target_unit || '').trim();
    if (targetType === 'individual' && !targetSoldierId) {
      setError('Vui lòng chọn quân nhân cụ thể cho hồ sơ kỷ luật');
      return;
    }
    if (targetType === 'unit' && !targetUnit) {
      setError('Vui lòng chọn đơn vị áp dụng cho hồ sơ kỷ luật');
      return;
    }
    try {
      if (disciplineEditingId) {
        const row = disciplineRecords.find((item) => item.disciplinary_id === disciplineEditingId);
        const updateSoldierId = String(row?.soldier_id || targetSoldierId || '').trim();
        if (!updateSoldierId) {
          setError('Không tìm thấy quân nhân gắn với hồ sơ cần cập nhật');
          return;
        }
        await api.soldiers.updateDiscipline(updateSoldierId, disciplineEditingId, { ...disciplineForm, soldier_id: updateSoldierId });
        setSuccessMessage('Đã cập nhật hồ sơ kỷ luật');
      } else {
        await api.soldiers.createDisciplineRecordByTarget({
          ...disciplineForm,
          target_type: targetType,
          target_soldier_id: targetSoldierId,
          target_unit: targetUnit,
          soldier_id: targetSoldierId
        });
        setSuccessMessage('Đã thêm hồ sơ kỷ luật');
      }
      const nextFilters = { ...disciplineFilters };
      setDisciplineFilters(nextFilters);
      setDisciplineForm({ ...DISCIPLINE_FORM_INITIAL });
      setDisciplineEditingId('');
      await loadDisciplinaryRecords(nextFilters);
    } catch (err) {
      setError(err.message || 'Không thể lưu hồ sơ kỷ luật');
    } finally {
      disciplineSavingRef.current = false;
    }
  }, [disciplineEditingId, disciplineFilters, disciplineForm, disciplineRecords, loadDisciplinaryRecords]);

  const handleDeleteDiscipline = useCallback((record) => {
    if (!record?.disciplinary_id || !record?.soldier_id) return;
    setConfirmAction({
      title: 'Xóa hồ sơ kỷ luật',
      message: 'Bạn có chắc chắn muốn xóa hồ sơ kỷ luật này?',
      onConfirm: async () => {
        try {
          await api.soldiers.deleteDiscipline(record.soldier_id, record.disciplinary_id);
          setSuccessMessage('Đã xóa hồ sơ kỷ luật');
          await loadDisciplinaryRecords({ ...disciplineFilters, soldier_id: record.soldier_id });
        } catch (err) {
          setError(err.message || 'Không thể xóa hồ sơ kỷ luật');
        }
        setConfirmAction(null);
      },
      onCancel: () => setConfirmAction(null)
    });
  }, [disciplineFilters, loadDisciplinaryRecords]);

  const handleCreateDisciplineSamples = useCallback(async () => {
    if (!Array.isArray(soldiers) || soldiers.length === 0) {
      setError('Chưa có quân nhân để tạo dữ liệu mẫu kỷ luật.');
      return;
    }
    const selectedSoldiers = soldiers.slice(0, 2);
    const today = new Date().toISOString().slice(0, 10);
    const timestamp = Date.now();
    try {
      setDisciplineSampleLoading(true);
      setError('');
      for (let i = 0; i < selectedSoldiers.length; i += 1) {
        const soldier = selectedSoldiers[i];
        const targetSoldierId = String(soldier?.soldier_id || '').trim();
        if (!targetSoldierId) continue;
        await api.soldiers.createDisciplineRecordByTarget({
          ...DISCIPLINE_FORM_INITIAL,
          target_type: 'individual',
          target_soldier_id: targetSoldierId,
          soldier_id: targetSoldierId,
          target_unit: String(soldier?.unit || availableUnits[0] || '').trim(),
          decision_number: `KL-MAU-${timestamp + i}`,
          decision_date: today,
          effective_from: today,
          violation_type: i === 0 ? 'Vi phạm giờ giấc' : 'Báo cáo chậm',
          disciplinary_action: i === 0 ? 'Khiển trách' : 'Cảnh cáo',
          level: i === 0 ? 'Đại đội' : 'Tiểu đoàn',
          status: i === 0 ? 'approved' : 'pending',
          reason: i === 0 ? 'Đi trực muộn nhiều lần trong tháng.' : 'Nộp báo cáo công tác quá hạn theo quy định.',
          issued_by: i === 0 ? 'Chỉ huy tiểu đoàn' : 'Hội đồng kỷ luật',
          notes: 'Dữ liệu mẫu phục vụ kiểm thử giao diện.'
        });
      }
      await loadDisciplinaryRecords({ ...disciplineFilters }, 1);
      setSuccessMessage('Đã tạo dữ liệu mẫu kỷ luật.');
    } catch (err) {
      setError(err.message || 'Không thể tạo dữ liệu mẫu kỷ luật');
    } finally {
      setDisciplineSampleLoading(false);
    }
  }, [soldiers, availableUnits, disciplineFilters, loadDisciplinaryRecords]);

  const loadUnitLookup = useCallback(async () => {
    setUnitLookupLoading(true);
    try {
      const response = await api.soldiers.unitHierarchy({ active_only: 'true' });
      const flatRows = Array.isArray(response?.flat_items)
        ? response.flat_items
        : [];
      setUnitLookupNodes(flatRows);
    } catch (err) {
      console.error('Failed to load unit lookup:', err);
      setUnitLookupNodes([]);
    } finally {
      setUnitLookupLoading(false);
    }
  }, []);

  const loadCalendarEvents = useCallback(async () => {
    setCalendarLoading(true);
    setCalendarError('');
    try {
      const data = await api.calendarEvents.list();
      setEvents(data || []);
    } catch (err) {
      setCalendarError(err.message || 'Không thể tải lịch sự kiện');
    } finally {
      setCalendarLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeSection !== 'calendar') return;
    loadCalendarEvents();
  }, [activeSection, loadCalendarEvents]);

  const loadEquipmentManagerOverview = useCallback(async () => {
    setEquipmentManagerOverviewLoading(true);
    try {
      const data = await api.soldiers.equipmentManagerOverview();
      setEquipmentManagerOverview(data || null);
    } catch (err) {
      console.error('Failed to load equipment manager overview:', err);
      setEquipmentManagerOverview(null);
    } finally {
      setEquipmentManagerOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSoldiers();
  }, [loadSoldiers]);

  useEffect(() => {
    loadUnitLookup();
  }, [loadUnitLookup]);

  useEffect(() => {
    if (activeSection !== 'dashboard') return;
    loadEquipmentManagerOverview();
  }, [activeSection, loadEquipmentManagerOverview]);

  useEffect(() => {
    if (!rewardTabActive) return;
    loadRewardRecords(rewardFilters, rewardPage);
  }, [
    rewardTabActive,
    rewardFilters.target_type,
    rewardFilters.target_unit,
    rewardFilters.soldier_id,
    rewardFilters.status,
    rewardFilters.decision_from,
    rewardFilters.decision_to,
    rewardFilters.sortBy,
    rewardFilters.sortOrder,
    rewardPage,
    loadRewardRecords
  ]);

  useEffect(() => {
    if (!disciplineTabActive) return;
    loadDisciplinaryRecords(disciplineFilters, disciplinePage);
  }, [
    disciplineTabActive,
    disciplineFilters.target_type,
    disciplineFilters.target_unit,
    disciplineFilters.soldier_id,
    disciplineFilters.status,
    disciplineFilters.decision_from,
    disciplineFilters.decision_to,
    disciplineFilters.sortBy,
    disciplineFilters.sortOrder,
    disciplinePage,
    loadDisciplinaryRecords
  ]);

  useEffect(() => {
    if (!rewardTabActive) return;
    if (!rewardDebounceReadyRef.current) {
      rewardDebounceReadyRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      setRewardPage(1);
      loadRewardRecords(rewardFilters, 1);
    }, 350);
    return () => clearTimeout(timer);
  }, [rewardTabActive, rewardFilters.keyword, rewardFilters.reward_type, rewardFilters.target_type, rewardFilters.target_unit, rewardFilters.soldier_id, loadRewardRecords]);

  useEffect(() => {
    if (!disciplineTabActive) return;
    if (!disciplineDebounceReadyRef.current) {
      disciplineDebounceReadyRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      setDisciplinePage(1);
      loadDisciplinaryRecords(disciplineFilters, 1);
    }, 350);
    return () => clearTimeout(timer);
  }, [disciplineTabActive, disciplineFilters.keyword, disciplineFilters.violation_type, disciplineFilters.target_type, disciplineFilters.target_unit, disciplineFilters.soldier_id, loadDisciplinaryRecords]);

  // Realtime invalidation: listen to mapped events and refresh relevant lists
  useEffect(() => {
    function onInvalidate(e) {
      const mapped = e?.detail || null;
      if (!mapped) return;
      try {
        if (mapped.entity === 'reward') {
          if (rewardTabActive) loadRewardRecords(rewardFilters, rewardPage);
        }
        if (mapped.entity === 'discipline') {
          if (disciplineTabActive) loadDisciplinaryRecords(disciplineFilters, disciplinePage);
        }
        if (mapped.entity === 'calendar' || mapped.entity === 'duty.schedule') {
          if (activeSection === 'calendar') loadCalendarEvents();
        }
        if (mapped.entity === 'soldier') {
          // refresh soldiers list/profile if visible
          loadSoldiers();
        }
      } catch (err) {
        console.error('Realtime invalidate handler error', err);
      }
    }

    window.addEventListener('realtime:invalidate', onInvalidate);
    return () => window.removeEventListener('realtime:invalidate', onInvalidate);
  }, [rewardTabActive, rewardFilters, rewardPage, loadRewardRecords, disciplineTabActive, disciplineFilters, disciplinePage, loadDisciplinaryRecords, activeSection, loadCalendarEvents, loadSoldiers]);

  // ─── Load Personnel Requests on mount for sidebar badge ───
  useEffect(() => {
    (async () => {
      try {
        const data = await api.personnelRequests.list();
        setRequests(data || []);
      } catch (err) {
        console.error('Failed to load requests on mount:', err);
      }
    })();
  }, []);

  // ─── Load Calendar Events on mount for dashboard ───
  useEffect(() => {
    loadCalendarEvents();
  }, [loadCalendarEvents]);

  // ─── Generate QR codes when qrTarget changes ───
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
        const data = buildSoldierQRData(qrTarget);
        const [detailUrl, serialUrl] = await Promise.all([
          QRCode.toDataURL(data, {
            width: 320,
            margin: 2,
            color: { dark: '#334155', light: '#ffffff' },
            errorCorrectionLevel: 'L'
          }),
          QRCode.toDataURL(qrTarget.service_number || '', {
            width: 280,
            margin: 2,
            color: { dark: '#3D8B40', light: '#ffffff' },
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

  const openQR = useCallback((soldier) => {
    setQRTarget(soldier);
    setShowQRModal(true);
  }, []);

  useEffect(() => {
    if (!autoServiceNumber) return;
    const preservedSuffix = extractRandomSuffix(createForm.service_number);
    const nextServiceNumber = generateServiceNumber({
      enlistmentDate: createForm.enlistment_date,
      province: createForm.province,
      dateOfBirth: createForm.date_of_birth,
      randomSeed: preservedSuffix
    });
    if (nextServiceNumber !== createForm.service_number) {
      setCreateForm((prev) => ({ ...prev, service_number: nextServiceNumber }));
    }
  }, [
    autoServiceNumber,
    createForm.enlistment_date,
    createForm.province,
    createForm.date_of_birth,
    createForm.service_number
  ]);

  useEffect(() => {
    setTrainingForm(TRAINING_FORM_DEFAULT);
    setCertForm(CERT_FORM_DEFAULT);
    setHistoryForm(HISTORY_FORM_DEFAULT);
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setEquipmentAssignments([]);
      setEditingEquipmentAssignmentId('');
      return;
    }
    loadEquipmentAssignments(selectedId);
    setEditingEquipmentAssignmentId('');
    setEquipmentAssignmentForm((prev) => ({
      ...prev,
      managing_unit: selected?.unit || prev.managing_unit || ''
    }));
  }, [selectedId, selected?.unit, loadEquipmentAssignments]);

  // Auto clear messages
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    if (commandMessage) {
      const timer = setTimeout(() => setCommandMessage(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [commandMessage]);

  useEffect(() => {
    if (!showRequestModal) {
      setNewRequest(REQUEST_FORM_INITIAL);
    }
  }, [showRequestModal]);

  useEffect(() => {
    if (!showEventModal) {
      setNewEvent(EVENT_FORM_INITIAL);
      setEditingEventId(null);
    }
  }, [showEventModal]);

  // ============================================
  // EVENT HANDLERS
  // ============================================
  const handleTabChange = (tab) => {
    const leavingRewardTab = activeTab === 'rewards' && tab !== 'rewards' && hasRewardUnsavedChanges;
    const leavingDisciplineTab = activeTab === 'discipline' && tab !== 'discipline' && hasDisciplineUnsavedChanges;

    const applyTabChange = () => {
      setActiveTab(tab);
      if (tab === 'create') {
        setSelected(null);
        setDetailForm(BASE_FORM);
      }
      setCurrentPage(1);
    };

    if (leavingRewardTab || leavingDisciplineTab) {
      setConfirmAction({
        title: 'Rời khỏi biểu mẫu?',
        message: 'Bạn có thay đổi chưa lưu. Chuyển tab lúc này sẽ làm mất dữ liệu đang nhập.',
        onConfirm: () => {
          setConfirmAction(null);
          applyTabChange();
        },
        onCancel: () => setConfirmAction(null)
      });
      return;
    }

    applyTabChange();
  };

  const handleNavSelect = (sectionId) => {
    const isRewardTab = activeSection === 'soldiers' && activeTab === 'rewards';
    const isDisciplineTab = activeSection === 'soldiers' && activeTab === 'discipline';
    const isLeavingRewardForm = isRewardTab && sectionId !== 'soldiers' && hasRewardUnsavedChanges;
    const isLeavingDisciplineForm = isDisciplineTab && sectionId !== 'soldiers' && hasDisciplineUnsavedChanges;

    const applySectionChange = () => {
      setActiveSection(sectionId);
      setActiveTab('all');
      if (sectionId !== 'soldiers') {
        setSelected(null);
        setDetailForm(BASE_FORM);
      }
    };

    if (isLeavingRewardForm || isLeavingDisciplineForm) {
      setConfirmAction({
        title: 'Rời khỏi biểu mẫu?',
        message: 'Bạn có thay đổi chưa lưu. Rời đi sẽ mất dữ liệu biểu mẫu hiện tại.',
        onConfirm: () => {
          setConfirmAction(null);
          applySectionChange();
        },
        onCancel: () => setConfirmAction(null)
      });
      return;
    }

    applySectionChange();
  };

  const openEventDetailModal = useCallback(async (event) => {
    const eventId = event?.event_id || event?.id;
    if (!eventId) return;
    setEventDetailModal({ open: true, loading: true, event: event || null });
    try {
      const detail = await api.calendarEvents.workflow(eventId);
      setEventDetailModal({ open: true, loading: false, event: detail || event || null });
    } catch (err) {
      setEventDetailModal({ open: true, loading: false, event: event || null });
      setError(err.message || 'Không thể tải chi tiết sự kiện');
    }
  }, []);

  const closeEventDetailModal = useCallback(() => {
    setEventDetailModal({ open: false, loading: false, event: null });
    setProcessingInteractionId('');
  }, []);

  const handleProcessEventInteraction = useCallback(async (eventId, interactionId) => {
    if (!eventId || !interactionId) return;
    setProcessingInteractionId(interactionId);
    try {
      const result = await api.calendarEvents.processInteraction(eventId, interactionId, {
        status: 'processed',
        processing_note: 'Đã xử lý tại trang quản trị'
      });
      const updatedEvent = result?.event || null;
      if (updatedEvent) {
        setEvents((prev) => prev.map((item) => (
          (item.event_id || item.id) === (updatedEvent.event_id || updatedEvent.id) ? updatedEvent : item
        )));
        setEventDetailModal({ open: true, loading: false, event: updatedEvent });
      }
      setSuccessMessage('Đã xử lý xác nhận của quân nhân.');
    } catch (err) {
      setError(err.message || 'Không thể xử lý xác nhận');
    } finally {
      setProcessingInteractionId('');
    }
  }, []);

  const selectSoldier = (soldier) => {
    if (!soldier?.soldier_id) return;
    refreshSelected(soldier.soldier_id);
    setEditMode(false);
  };

  const openBirthdayGreetingModal = useCallback(() => {
    if (!selected?.soldier_id) return;
    setBirthdayGreetingForm({
      recipient_email: selected.work_email || '',
      custom_message: defaultBirthdayGreetingMessage,
      force_send: !selectedBirthdayInfo?.isToday
    });
    setShowBirthdayGreetingModal(true);
  }, [defaultBirthdayGreetingMessage, selected, selectedBirthdayInfo?.isToday]);

  const handleSendBirthdayGreeting = useCallback(async () => {
    if (!selected?.soldier_id) return;
    try {
      setBirthdayGreetingSending(true);
      setError('');
      const payload = {
        email: String(birthdayGreetingForm.recipient_email || '').trim(),
        custom_message: String(birthdayGreetingForm.custom_message || '').trim(),
        force_send: Boolean(birthdayGreetingForm.force_send)
      };
      if (!payload.email) {
        setError('Vui lòng nhập email nhận lời chúc.');
        return;
      }
      await api.soldiers.sendBirthdayGreeting(selected.soldier_id, payload);
      setSuccessMessage('Đã gửi lời chúc sinh nhật qua email thành công.');
      setShowBirthdayGreetingModal(false);
    } catch (err) {
      setError(err.message || 'Không thể gửi lời chúc sinh nhật');
    } finally {
      setBirthdayGreetingSending(false);
    }
  }, [birthdayGreetingForm.custom_message, birthdayGreetingForm.force_send, birthdayGreetingForm.recipient_email, selected?.soldier_id]);

  const buildSoldierPayloadForApi = useCallback((form = {}) => {
    const csvToArray = (value) => String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const toBool = (value) => String(value || '').trim().toLowerCase() === 'true';

    const selectedNodes = ORG_UNIT_LEVELS
      .map((level) => {
        const unitId = String(form?.[level.key] || '').trim();
        if (!unitId) return null;
        return unitNodeById.get(unitId) || null;
      })
      .filter(Boolean);
    const pathNames = selectedNodes.map((node) => node.name).filter(Boolean);
    const resolvedUnit = pathNames[pathNames.length - 1] || String(form.unit || '').trim();

    const existingRecommendation = form.ai_recommendation && typeof form.ai_recommendation === 'object'
      ? form.ai_recommendation
      : {};
    const organizationUnit = {
      command_tier: String(form.command_tier || '').trim(),
      military_district: String(form.military_district || '').trim(),
      military_regiment: String(form.military_regiment || '').trim(),
      military_battalion: String(form.military_battalion || '').trim(),
      military_company: String(form.military_company || '').trim(),
      military_platoon: String(form.military_platoon || '').trim(),
      military_squads: String(form.military_squads || '').trim(),
      org_level_1_id: String(form.org_level_1_id || '').trim(),
      org_level_2_id: String(form.org_level_2_id || '').trim(),
      org_level_3_id: String(form.org_level_3_id || '').trim(),
      org_level_4_id: String(form.org_level_4_id || '').trim(),
      org_level_5_id: String(form.org_level_5_id || '').trim(),
      org_level_6_id: String(form.org_level_6_id || '').trim(),
      org_level_7_id: String(form.org_level_7_id || '').trim(),
      org_level_8_id: String(form.org_level_8_id || '').trim(),
      path_names: pathNames,
      unit_name: resolvedUnit
    };

    return {
      ...form,
      unit: resolvedUnit,
      ai_recommendation: {
        ...existingRecommendation,
        organization_unit: organizationUnit
      },
      maintenance_is_technician: toBool(form.maintenance_is_technician),
      warehouse_is_manager: toBool(form.warehouse_is_manager),
      warehouse_unit: String(form.warehouse_unit || '').trim(),
      maintenance_specialties: csvToArray(form.maintenance_specialties),
      maintenance_equipment_categories: csvToArray(form.maintenance_equipment_categories),
      maintenance_current_workload: form.maintenance_current_workload === ''
        ? 0
        : Number(form.maintenance_current_workload || 0),
      maintenance_is_team_lead: toBool(form.maintenance_is_team_lead)
    };
  }, [unitNodeById]);

  const handleDetailSubmit = async (event) => {
    event.preventDefault();
    if (!selectedId) return;
    try {
      setError('');
      const shouldArchive = Boolean(String(detailForm.discharge_date || '').trim());
      const payload = buildSoldierPayloadForApi({
        ...detailForm,
        status: shouldArchive ? 'discharged' : (detailForm.status || 'active')
      });
      await api.soldiers.update(selectedId, payload);
      await refreshSelected(selectedId);
      await loadSoldiers();
      setSuccessMessage(shouldArchive ? 'Đã cập nhật hồ sơ và tự động chuyển vào kho lưu trữ!' : 'Đã cập nhật hồ sơ thành công!');
      setEditMode(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    setConfirmAction({
      title: 'Xác nhận xoá hồ sơ',
      message: `Bạn có chắc chắn muốn xoá hồ sơ của ${selected?.full_name}? Hành động này không thể hoàn tác.`,
      onConfirm: async () => {
        try {
          setError('');
          await api.soldiers.remove(selectedId);
          setSelected(null);
          setDetailForm(BASE_FORM);
          await loadSoldiers();
          setSuccessMessage('Đã xoá hồ sơ thành công!');
        } catch (err) {
          setError(err.message);
        }
        setConfirmAction(null);
      },
      onCancel: () => setConfirmAction(null)
    });
  };

  const handleArchive = async () => {
    if (!selectedId) return;
    setConfirmAction({
      title: 'Xác nhận lưu trữ',
      message: `Bạn có chắc chắn muốn chuyển hồ sơ của ${selected?.full_name} vào kho lưu trữ (xuất ngũ)?`,
      onConfirm: async () => {
        try {
          setError('');
          await api.soldiers.update(selectedId, buildSoldierPayloadForApi({ ...detailForm, status: 'discharged' }));
          setSelected(null);
          setDetailForm(BASE_FORM);
          await loadSoldiers();
          setSuccessMessage('Đã chuyển hồ sơ vào kho lưu trữ!');
        } catch (err) {
          setError(err.message);
        }
        setConfirmAction(null);
      },
      onCancel: () => setConfirmAction(null)
    });
  };

  const handleRestore = async (soldier) => {
    try {
      setError('');
      await api.soldiers.update(soldier.soldier_id, buildSoldierPayloadForApi({ ...soldier, status: 'active' }));
      await loadSoldiers();
      setSuccessMessage(`Đã khôi phục hồ sơ ${soldier.full_name}!`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateSubmit = async (event) => {
    event.preventDefault();
    try {
      setError('');
      let payload = { ...createForm };
      if (!payload.service_number) {
        payload = {
          ...payload,
          service_number: generateServiceNumber({
            enlistmentDate: payload.enlistment_date,
            province: payload.province,
            dateOfBirth: payload.date_of_birth
          })
        };
      }
      if (String(payload.discharge_date || '').trim()) {
        payload.status = 'discharged';
      }
      const created = await api.soldiers.create(buildSoldierPayloadForApi(payload));
      setCreateForm(buildCreateForm());
      setAutoServiceNumber(true);
      await loadSoldiers();
      setSuccessMessage('Đã thêm quân nhân mới thành công!');
      if (created?.soldier_id) {
        await refreshSelected(created.soldier_id);
        setActiveTab('all');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateReset = () => {
    setCreateForm(buildCreateForm());
    setAutoServiceNumber(true);
  };

  const handleLoadSampleSoldier = () => {
    setCreateForm({
      ...sampleSoldierTemplate,
      service_number: generateServiceNumber({
        enlistmentDate: sampleSoldierTemplate.enlistment_date,
        province: sampleSoldierTemplate.province,
        dateOfBirth: sampleSoldierTemplate.date_of_birth
      })
    });
    setAutoServiceNumber(false);
  };

  const handleSeedBulkSampleSoldiers = async () => {
    try {
      setError('');
      const result = await api.soldiers.seedBulkSample(15);
      await loadSoldiers();
      setSuccessMessage(`Da nap mau thanh cong ${Number(result?.created || 0)} quan nhan ngau nhien (toi da 15/lần).`);
      setActiveTab('all');
    } catch (err) {
      setError(err.message || 'Khong the nap mau hang loat');
    }
  };

  const handleGenerateServiceNumber = () => {
    setCreateForm((prev) => ({
      ...prev,
      service_number: generateServiceNumber({
        enlistmentDate: prev.enlistment_date,
        province: prev.province,
        dateOfBirth: prev.date_of_birth
      })
    }));
  };

  // Training management
  const assignTraining = async (event) => {
    event.preventDefault();
    if (!selectedId) return;
    try {
      await api.soldiers.assignTraining(selectedId, trainingForm);
      setTrainingForm(TRAINING_FORM_DEFAULT);
      await refreshSelected(selectedId);
      setSuccessMessage('Đã thêm lịch huấn luyện!');
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTraining = async (scheduleId) => {
    if (!scheduleId) return;
    try {
      await api.soldiers.removeTraining(scheduleId);
      await refreshSelected(selectedId);
      setSuccessMessage('Đã xoá lịch huấn luyện!');
    } catch (err) {
      setError(err.message);
    }
  };

  // Certification management
  const addCertification = async (event) => {
    event.preventDefault();
    if (!selectedId) return;
    try {
      await api.soldiers.addCertification(selectedId, certForm);
      setCertForm(CERT_FORM_DEFAULT);
      await refreshSelected(selectedId);
      setSuccessMessage('Đã thêm chứng chỉ!');
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteCertification = async (certId) => {
    if (!selectedId || !certId) return;
    try {
      await api.soldiers.removeCertification(selectedId, certId);
      await refreshSelected(selectedId);
      setSuccessMessage('Đã xoá chứng chỉ!');
    } catch (err) {
      setError(err.message);
    }
  };

  // History management
  const addHistory = async (event) => {
    event.preventDefault();
    if (!selectedId) return;
    try {
      await api.soldiers.addHistory(selectedId, historyForm);
      setHistoryForm(HISTORY_FORM_DEFAULT);
      await refreshSelected(selectedId);
      setSuccessMessage('Đã ghi nhận sự kiện!');
    } catch (err) {
      setError(err.message);
    }
  };

  // Export/Import
  const handleExport = () => {
    if (!soldiers.length) {
      setCommandMessage('Không có dữ liệu để xuất.');
      return;
    }
    const headers = Object.keys(FIELD_LABELS).filter((field) => !COMPUTED_FIELDS.has(field));
    const csv = [
      headers.map(h => FIELD_LABELS[h]).join(','),
      ...soldiers.map((s) =>
        headers.map((key) => `"${(s[key] ?? '').toString().replace(/"/g, '""')}"`).join(',')
      )
    ].join('\n');
    try {
      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csv], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `danh-sach-quan-nhan-${new Date().toISOString().split('T')[0]}.xls`;
      anchor.click();
      URL.revokeObjectURL(url);
      setCommandMessage('Đã xuất file Excel thành công!');
    } catch (err) {
      setCommandMessage(`Không thể xuất Excel: ${err.message}`);
    }
  };

  const handleExportSelected = () => {
    if (!selected) {
      setCommandMessage('Vui lòng chọn một quân nhân để xuất hồ sơ.');
      return;
    }
    const data = JSON.stringify(selected, null, 2);
    try {
      const blob = new Blob([data], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `ho-so-${selected.service_number}-${Date.now()}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setCommandMessage('Đã xuất hồ sơ cá nhân thành công!');
    } catch (err) {
      setCommandMessage(`Không thể xuất hồ sơ: ${err.message}`);
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      if (Array.isArray(payload)) {
        // Batch import
        let successCount = 0;
        for (const soldier of payload) {
          try {
            await api.soldiers.create({
              ...soldier,
              service_number: soldier.service_number || generateServiceNumber({
                enlistmentDate: soldier.enlistment_date,
                province: soldier.province,
                dateOfBirth: soldier.date_of_birth
              })
            });
            successCount++;
          } catch {
            // Skip invalid records
          }
        }
        await loadSoldiers();
        setCommandMessage(`Đã nhập thành công ${successCount}/${payload.length} hồ sơ từ tệp JSON.`);
      } else if (payload && typeof payload === 'object') {
        // Single import
        await api.soldiers.create({
          ...payload,
          service_number: payload.service_number || generateServiceNumber({
            enlistmentDate: payload.enlistment_date,
            province: payload.province,
            dateOfBirth: payload.date_of_birth
          })
        });
        await loadSoldiers();
        setCommandMessage('Đã nhập thành công 1 hồ sơ từ tệp JSON.');
      } else {
        setCommandMessage('Định dạng tệp không hợp lệ.');
      }
    } catch (err) {
      setCommandMessage(`Không thể đọc tệp: ${err.message}`);
    } finally {
      event.target.value = '';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Sorting
  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const resetFilters = () => {
    setFilterStatus('all');
    setFilterReadiness('all');
    setFilterUnit('all');
    setFilterBranch('all');
    setSearchQuery('');
    setSortBy('full_name');
    setSortOrder('asc');
    setCurrentPage(1);
  };

  const renderSortableHeader = (field, label) => (
    <th onClick={() => handleSort(field)} className="sm-table__sortable">
      {label}
      {sortBy === field && (
        <span className="sm-table__sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>
      )}
    </th>
  );

  // ============================================
  // RENDER HELPERS
  // ============================================
  const renderFieldInput = (field, form, setForm, disabled = false) => {
    const value = form[field] ?? '';
    const type = FIELD_TYPES[field] || 'text';
    const options = SELECT_OPTIONS[field];
    const isRequired = REQUIRED_FIELDS.has(field);
    const customProps = FIELD_INPUT_PROPS[field] || {};
    const formContext = form === detailForm ? 'detail' : 'create';
    if (field === 'family_info') {
      const fi = value && typeof value === 'object' ? value : { father: {}, mother: {}, spouse: {}, siblings_count: '', siblings: [], children: [] };
      const updateFI = (path, val) => {
        const newFI = JSON.parse(JSON.stringify(fi));
        const parts = path.split('.');
        let obj = newFI;
        for (let i = 0; i < parts.length - 1; i++) {
          const key = parts[i];
          if (obj[key] === undefined) {
            obj[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
          }
          obj = obj[key];
        }
        obj[parts[parts.length - 1]] = val;
        setForm(prev => ({ ...prev, family_info: newFI }));
      };
      const isMarried = (form.marital_status === 'Đã kết hôn');
      const children = Array.isArray(fi.children) ? fi.children : [];
      const siblings = Array.isArray(fi.siblings) ? fi.siblings : [];
      const siblingsCount = parseInt(fi.siblings_count) || 0;
      const addChild = () => {
        const newFI = JSON.parse(JSON.stringify(fi));
        if (!Array.isArray(newFI.children)) newFI.children = [];
        newFI.children.push({ name: '', birth_year: '', hometown: '', occupation: '' });
        setForm(prev => ({ ...prev, family_info: newFI }));
      };
      const removeChild = (idx) => {
        const newFI = JSON.parse(JSON.stringify(fi));
        newFI.children.splice(idx, 1);
        setForm(prev => ({ ...prev, family_info: newFI }));
      };
      const handleSiblingsCountChange = (count) => {
        const num = parseInt(count) || 0;
        const newFI = JSON.parse(JSON.stringify(fi));
        newFI.siblings_count = count;
        if (!Array.isArray(newFI.siblings)) newFI.siblings = [];
        while (newFI.siblings.length < num) {
          newFI.siblings.push({ name: '', birth_year: '', hometown: '', occupation: '', relationship: '' });
        }
        if (num < newFI.siblings.length) {
          newFI.siblings = newFI.siblings.slice(0, num);
        }
        setForm(prev => ({ ...prev, family_info: newFI }));
      };
      const yearOptions = [];
      for (let y = 2010; y >= 1940; y--) yearOptions.push(String(y));

      const renderPerson = (label, prefix, data, showRelationship) => (
        <div className="sm-family-person" key={prefix}>
          <h5 className="sm-family-person__label">{label}</h5>
          <div className="sm-family-person__fields">
            <div className="sm-form__field sm-form__field--full-name">
              <label>Họ và tên</label>
              <input type="text" value={data?.name || ''} onChange={e => updateFI(`${prefix}.name`, e.target.value)} disabled={disabled} placeholder="Nhập họ và tên đầy đủ" />
            </div>
            <div className="sm-form__field">
              <label>Năm sinh</label>
              <select value={data?.birth_year || ''} onChange={e => updateFI(`${prefix}.birth_year`, e.target.value)} disabled={disabled}>
                <option value="">-- Chọn năm sinh --</option>
                {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="sm-form__field">
              <label>Nguyên quán</label>
              <select value={data?.hometown || ''} onChange={e => updateFI(`${prefix}.hometown`, e.target.value)} disabled={disabled}>
                <option value="">-- Chọn nguyên quán --</option>
                {FAMILY_HOMETOWN_OPTIONS.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div className="sm-form__field">
              <label>Nghề nghiệp</label>
              <select value={data?.occupation || ''} onChange={e => updateFI(`${prefix}.occupation`, e.target.value)} disabled={disabled}>
                <option value="">-- Chọn nghề nghiệp --</option>
                {FAMILY_OCCUPATION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            {showRelationship && (
              <div className="sm-form__field">
                <label>Mối quan hệ</label>
                <select value={data?.relationship || ''} onChange={e => updateFI(`${prefix}.relationship`, e.target.value)} disabled={disabled}>
                  <option value="">-- Chọn mối quan hệ --</option>
                  {FAMILY_RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>
      );
      return (
        <div className="sm-family-section">
          {renderPerson('Cha', 'father', fi.father || {})}
          {renderPerson('Mẹ', 'mother', fi.mother || {})}
          {isMarried && renderPerson(form.gender === 'Nữ' ? 'Chồng' : 'Vợ', 'spouse', fi.spouse || {})}
          <div className="sm-family-siblings">
            <div className="sm-family-children__header">
              <h5>Anh chị em ruột</h5>
              <div className="sm-form__field sm-form__field--inline">
                <label>Số lượng:</label>
                <input type="number" min="0" max="15" value={fi.siblings_count || ''} onChange={e => handleSiblingsCountChange(e.target.value)} disabled={disabled} placeholder="0" style={{width: '70px'}} />
              </div>
            </div>
            {siblings.slice(0, siblingsCount).map((sib, idx) => (
              <div key={`sib-${idx}`} className="sm-family-child">
                {renderPerson(`Anh/Chị/Em ${idx + 1}`, `siblings.${idx}`, sib, true)}
              </div>
            ))}
            {siblingsCount === 0 && <p className="sm-family-empty">Chưa có thông tin anh chị em ruột</p>}
          </div>
          <div className="sm-family-children">
            <div className="sm-family-children__header">
              <h5>Con ({children.length})</h5>
              {!disabled && <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={addChild}>+ Thêm con</button>}
            </div>
            {children.map((child, idx) => (
              <div key={`child-${idx}`} className="sm-family-child">
                {renderPerson(`Con ${idx + 1}`, `children.${idx}`, child)}
                {!disabled && <button type="button" className="sm-family-child__remove" onClick={() => removeChild(idx)}>Xóa</button>}
              </div>
            ))}
            {children.length === 0 && <p className="sm-family-empty">Chưa có thông tin con</p>}
          </div>
        </div>
      );
    }

    if (field === 'age_display') {
      const computedAge = calculateAge(form.date_of_birth);
      const displayValue = typeof computedAge === 'number' ? `${computedAge} tuổi` : '';
      return (
        <input
          type="text"
          value={displayValue}
          readOnly
          disabled
          className="sm-form__field-readonly"
          placeholder="Tự động theo ngày sinh"
        />
      );
    }

    if (field === 'birthday_info') {
      const info = getBirthdayInfo(form.date_of_birth);
      return (
        <div className="sm-form__field-birthday-info">
          <input
            type="text"
            value={info.text}
            readOnly
            disabled
            className="sm-form__field-readonly"
            placeholder="Sinh nhật sẽ tự cập nhật"
          />
          {info.isToday && <span className="sm-birthday-chip">Sinh nhật hôm nay!</span>}
        </div>
      );
    }

    if (field === 'bmi_display') {
      const bmi = calculateBMI(form.height_cm, form.weight_kg);
      const displayVal = bmi !== null ? bmi.toFixed(1) : '';
      const classification = bmi !== null ? classifyHealth(bmi) : '';
      return (
        <div className="sm-form__field-bmi">
          <input
            type="text"
            value={displayVal ? `${displayVal} (${classification})` : ''}
            readOnly
            disabled
            className="sm-form__field-readonly"
            placeholder="Tự động tính từ chiều cao & cân nặng"
          />
          {bmi !== null && (
            <span className={`sm-bmi-chip ${bmi < 18.5 ? 'sm-bmi-chip--underweight' : bmi < 23 ? 'sm-bmi-chip--normal' : bmi < 25 ? 'sm-bmi-chip--overweight' : 'sm-bmi-chip--obese'}`}>
              {classification.split(' - ')[1] || classification}
            </span>
          )}
        </div>
      );
    }

    if (field === 'health_classification_display') {
      const bmi = calculateBMI(form.height_cm, form.weight_kg);
      const classification = bmi !== null ? classifyHealth(bmi) : '';
      return (
        <input
          type="text"
          value={classification}
          readOnly
          disabled
          className="sm-form__field-readonly"
          placeholder="Tự động phân loại theo BMI"
        />
      );
    }
    
    if (field === 'unit') {
      const getNodeByLevel = (level, idField, nameField) => {
        const id = String(form?.[idField] || '').trim();
        if (id && unitNodeById.has(id)) return unitNodeById.get(id);
        const name = String(form?.[nameField] || '').trim();
        if (!name) return null;
        return unitNodeByLevelName.get(`${level}:${normalizeText(name)}`) || null;
      };

      const selectedTierNode = getNodeByLevel(1, 'org_level_1_id', 'command_tier');
      const selectedDistrictNode = getNodeByLevel(3, 'org_level_3_id', 'military_district');
      const selectedRegimentNode = getNodeByLevel(4, 'org_level_4_id', 'military_regiment');
      const selectedBattalionNode = getNodeByLevel(5, 'org_level_5_id', 'military_battalion');
      const selectedCompanyNode = getNodeByLevel(6, 'org_level_6_id', 'military_company');
      const selectedPlatoonNode = getNodeByLevel(7, 'org_level_7_id', 'military_platoon');
      const selectedSquadNode = getNodeByLevel(8, 'org_level_8_id', 'military_squads');

      const commandTierOptions = (unitChildrenByParentId.get('') || [])
        .filter((node) => Number(node?.level || 0) === 1)
        .sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || ''), 'vi'));
      const districtOptions = selectedTierNode ? collectDescendantsAtLevel(selectedTierNode.unit_id, 3) : [];
      const regimentOptions = selectedDistrictNode ? collectDescendantsAtLevel(selectedDistrictNode.unit_id, 4) : [];
      const battalionOptions = selectedRegimentNode ? collectDescendantsAtLevel(selectedRegimentNode.unit_id, 5) : [];
      const companyOptions = selectedBattalionNode ? collectDescendantsAtLevel(selectedBattalionNode.unit_id, 6) : [];
      const platoonOptions = selectedCompanyNode ? collectDescendantsAtLevel(selectedCompanyNode.unit_id, 7) : [];
      const squadOptions = selectedPlatoonNode ? collectDescendantsAtLevel(selectedPlatoonNode.unit_id, 8) : [];

      const applyUnitSelection = (lookupField, selectedNode) => {
        const fieldConfig = {
          command_tier: { idKey: 'org_level_1_id', nameKey: 'command_tier', level: 1 },
          military_district: { idKey: 'org_level_3_id', nameKey: 'military_district', level: 3 },
          military_regiment: { idKey: 'org_level_4_id', nameKey: 'military_regiment', level: 4 },
          military_battalion: { idKey: 'org_level_5_id', nameKey: 'military_battalion', level: 5 },
          military_company: { idKey: 'org_level_6_id', nameKey: 'military_company', level: 6 },
          military_platoon: { idKey: 'org_level_7_id', nameKey: 'military_platoon', level: 7 },
          military_squads: { idKey: 'org_level_8_id', nameKey: 'military_squads', level: 8 }
        };
        const clearByField = {
          command_tier: ['military_district', 'military_regiment', 'military_battalion', 'military_company', 'military_platoon', 'military_squads'],
          military_district: ['military_regiment', 'military_battalion', 'military_company', 'military_platoon', 'military_squads'],
          military_regiment: ['military_battalion', 'military_company', 'military_platoon', 'military_squads'],
          military_battalion: ['military_company', 'military_platoon', 'military_squads'],
          military_company: ['military_platoon', 'military_squads'],
          military_platoon: ['military_squads'],
          military_squads: []
        };

        setForm((prev) => {
          const next = { ...prev };
          const currentConfig = fieldConfig[lookupField];
          if (!currentConfig) return prev;

          next[currentConfig.nameKey] = selectedNode?.name || '';
          next[currentConfig.idKey] = selectedNode?.unit_id || '';

          (clearByField[lookupField] || []).forEach((childField) => {
            const childConfig = fieldConfig[childField];
            if (!childConfig) return;
            next[childConfig.nameKey] = '';
            next[childConfig.idKey] = '';
          });

          if (selectedNode) {
            const level1Node = findAncestorAtLevel(selectedNode, 1);
            const level2Node = findAncestorAtLevel(selectedNode, 2);
            const level3Node = findAncestorAtLevel(selectedNode, 3);
            const level4Node = findAncestorAtLevel(selectedNode, 4);
            const level5Node = findAncestorAtLevel(selectedNode, 5);
            const level6Node = findAncestorAtLevel(selectedNode, 6);
            const level7Node = findAncestorAtLevel(selectedNode, 7);
            const level8Node = findAncestorAtLevel(selectedNode, 8);

            next.org_level_1_id = level1Node?.unit_id || '';
            next.org_level_2_id = level2Node?.unit_id || '';
            next.org_level_3_id = level3Node?.unit_id || '';
            next.org_level_4_id = level4Node?.unit_id || '';
            next.org_level_5_id = level5Node?.unit_id || '';
            next.org_level_6_id = level6Node?.unit_id || '';
            next.org_level_7_id = level7Node?.unit_id || '';
            next.org_level_8_id = level8Node?.unit_id || '';

            next.command_tier = level1Node?.name || next.command_tier || '';
            next.military_district = level3Node?.name || '';
            next.military_regiment = level4Node?.name || '';
            next.military_battalion = level5Node?.name || '';
            next.military_company = level6Node?.name || '';
            next.military_platoon = level7Node?.name || '';
            next.military_squads = level8Node?.name || '';
          }

          const pathNodes = ORG_UNIT_LEVELS
            .map((levelDef) => unitNodeById.get(String(next[levelDef.key] || '').trim()))
            .filter(Boolean);
          const pathNames = pathNodes.map((node) => node.name).filter(Boolean);
          next.unit = pathNames[pathNames.length - 1] || '';
          next.unit_path_display = pathNames.join(' -> ');

          return next;
        });
      };

      return (
        <div className="sm-form__field-with-list sm-unit-lookup">
          <div className="sm-unit-lookup__group sm-unit-lookup__group--command-tier">
            <select
              id={`unit-command-tier-${formContext}`}
              aria-label="Chọn Quân Khu"
              value={selectedTierNode?.unit_id || ''}
              onChange={(e) => applyUnitSelection('command_tier', unitNodeById.get(String(e.target.value || '').trim()) || null)}
              disabled={disabled}
              required={isRequired}
            >
              <option value="">-- Chọn Quân Khu--</option>
              {commandTierOptions.map((opt) => (
                <option key={opt.unit_id} value={opt.unit_id}>{opt.name}</option>
              ))}
            </select>
          </div>
                    <div className="sm-unit-lookup__group sm-unit-lookup__group--district">
            <select
              id={`unit-military-district-${formContext}`}
              aria-label="Chọn Sư đoàn"
              value={selectedDistrictNode?.unit_id || ''}
              onChange={(e) => applyUnitSelection('military_district', unitNodeById.get(String(e.target.value || '').trim()) || null)}
              disabled={disabled || !selectedTierNode}
              required={isRequired}
            >
              <option value="">-- Chọn Sư đoàn (F)--</option>
              {districtOptions.map((opt) => (
                <option key={opt.unit_id} value={opt.unit_id}>{opt.name}</option>
              ))}
            </select>
          </div>
                    <div className="sm-unit-lookup__group sm-unit-lookup__group--regiment">
            <select
              id={`unit-military-regiment-${formContext}`}
              aria-label="Chọn Trung đoàn"
              value={selectedRegimentNode?.unit_id || ''}
              onChange={(e) => applyUnitSelection('military_regiment', unitNodeById.get(String(e.target.value || '').trim()) || null)}
              disabled={disabled || !selectedDistrictNode}
              required={isRequired}
            >
              <option value="">-- Chọn Trung đoàn (E)--</option>
              {regimentOptions.map((opt) => (
                <option key={opt.unit_id} value={opt.unit_id}>{opt.name}</option>
              ))}
            </select>
          </div>
                    <div className="sm-unit-lookup__group sm-unit-lookup__group--battalion">
            <select
              id={`unit-military-battalion-${formContext}`}
              aria-label="Chọn Tiểu đoàn"
              value={selectedBattalionNode?.unit_id || ''}
              onChange={(e) => applyUnitSelection('military_battalion', unitNodeById.get(String(e.target.value || '').trim()) || null)}
              disabled={disabled || !selectedRegimentNode}
              required={isRequired}
            >
              <option value="">-- Chọn Tiểu đoàn (D)--</option>
              {battalionOptions.map((opt) => (
                <option key={opt.unit_id} value={opt.unit_id}>{opt.name}</option>
              ))}
            </select>
          </div>
          <div className="sm-unit-lookup__group sm-unit-lookup__group--company">
            <select
              id={`unit-military-company-${formContext}`}
              aria-label="Chọn Đại đội"
              value={selectedCompanyNode?.unit_id || ''}
              onChange={(e) => applyUnitSelection('military_company', unitNodeById.get(String(e.target.value || '').trim()) || null)}
              disabled={disabled || !selectedBattalionNode}
              required={isRequired}
            >
              <option value="">-- Chọn Đại đội (C)--</option>
              {companyOptions.map((opt) => (
                <option key={opt.unit_id} value={opt.unit_id}>{opt.name}</option>
              ))}
            </select>
          </div>
                    <div className="sm-unit-lookup__group sm-unit-lookup__group--platoon">
            <select
              id={`unit-military-platoon-${formContext}`}
              aria-label="Chọn Trung đội"
              value={selectedPlatoonNode?.unit_id || ''}
              onChange={(e) => applyUnitSelection('military_platoon', unitNodeById.get(String(e.target.value || '').trim()) || null)}
              disabled={disabled || !selectedCompanyNode}
              required={isRequired}
            >
              <option value="">-- Chọn Trung đội (B)--</option>
              {platoonOptions.map((opt) => (
                <option key={opt.unit_id} value={opt.unit_id}>{opt.name}</option>
              ))}
            </select>
          </div>
                    <div className="sm-unit-lookup__group sm-unit-lookup__group--squad">
            <select
              id={`unit-military-squads-${formContext}`}
              aria-label="Chọn Tiểu đội"
              value={selectedSquadNode?.unit_id || ''}
              onChange={(e) => applyUnitSelection('military_squads', unitNodeById.get(String(e.target.value || '').trim()) || null)}
              disabled={disabled || !selectedPlatoonNode}
              required={isRequired}
            >
              <option value="">-- Chọn Tiểu đội (A)--</option>
              {squadOptions.map((opt) => (
                <option key={opt.unit_id} value={opt.unit_id}>{opt.name}</option>
              ))}
            </select>
          </div>
        </div>
      );
    }
    
    if (field === 'position') {
      return (
        <div className="sm-form__field-with-list">
          <input
            type="text"
            value={value}
            onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
            required={isRequired}
            disabled={disabled}
            list={`${field}-list`}
            placeholder={`Nhập hoặc chọn ${FIELD_LABELS[field].toLowerCase()}`}
          />
          <datalist id={`${field}-list`}>
            {POSITIONS.map((opt) => (
              <option key={opt} value={opt} />
            ))}
          </datalist>
        </div>
      );
    }
    
    if (field === 'soldier_photo') {
      const inputId = `soldier-photo-${formContext}`;
      const activeCrop = photoCropSettings[formContext] || DEFAULT_PHOTO_CROP;
      const isCropping = photoCroppingTarget === `${formContext}:${field}`;
      const applyPhoto = (file) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          setCommandMessage('Vui lòng chọn đúng định dạng ảnh.');
          return;
        }
        if (file.size > SOLDIER_PHOTO_MAX_SIZE) {
          setCommandMessage('Ảnh vượt quá giới hạn 5MB, vui lòng chọn ảnh khác.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const source = String(reader.result || '');
          setPhotoCropSources((prev) => ({ ...prev, [formContext]: source }));
          setPhotoCropSettings((prev) => ({ ...prev, [formContext]: { ...DEFAULT_PHOTO_CROP } }));
          setForm((prev) => ({ ...prev, [field]: source }));
        };
        reader.readAsDataURL(file);
      };

      const handleFileChange = (event) => {
        const file = event.target.files?.[0];
        applyPhoto(file);
        event.target.value = '';
      };

      const handleDrop = (event) => {
        event.preventDefault();
        if (disabled) return;
        const file = event.dataTransfer.files?.[0];
        applyPhoto(file);
      };

      const clearPhoto = () => {
        setPhotoCropSources((prev) => ({ ...prev, [formContext]: '' }));
        setPhotoCropSettings((prev) => ({ ...prev, [formContext]: { ...DEFAULT_PHOTO_CROP } }));
        setForm((prev) => ({ ...prev, [field]: null }));
      };

      const handleCropSettingChange = (cropField, nextValue) => {
        const parsed = Number(nextValue);
        setPhotoCropSettings((prev) => ({
          ...prev,
          [formContext]: {
            ...(prev[formContext] || DEFAULT_PHOTO_CROP),
            [cropField]: Number.isFinite(parsed) ? parsed : DEFAULT_PHOTO_CROP[cropField]
          }
        }));
      };

      const applyCropToPhoto = async () => {
        const source = photoCropSources[formContext] || String(value || '');
        if (!source) {
          setCommandMessage('Chưa có ảnh gốc để căn chỉnh.');
          return;
        }
        setPhotoCroppingTarget(`${formContext}:${field}`);
        try {
          const cropped = await renderCroppedPhotoDataUrl(source, activeCrop);
          if (cropped) {
            setForm((prev) => ({ ...prev, [field]: cropped }));
            setCommandMessage('Đã cập nhật khung ảnh khuôn mặt.');
          }
        } catch (error) {
          setCommandMessage(`Không thể căn chỉnh ảnh: ${error.message}`);
        } finally {
          setPhotoCroppingTarget('');
        }
      };

      const resetCropToDefault = () => {
        setPhotoCropSettings((prev) => ({ ...prev, [formContext]: { ...DEFAULT_PHOTO_CROP } }));
      };

      return (
        <div className={`sm-photo-dropzone ${value ? 'sm-photo-dropzone--has-photo' : ''} ${disabled ? 'sm-photo-dropzone--disabled' : ''}`}>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            className="sm-photo-dropzone__input"
            disabled={disabled}
            onChange={handleFileChange}
          />
          <label
            htmlFor={inputId}
            className="sm-photo-dropzone__inner"
            onDragOver={(event) => { if (!disabled) event.preventDefault(); }}
            onDrop={handleDrop}
          >
            {value ? (
              <>
                <img
                  src={value}
                  alt="Ảnh quân nhân"
                  className="sm-photo-dropzone__preview"
                  style={{
                    objectPosition: `${activeCrop.x}% ${activeCrop.y}%`,
                    transform: `scale(${Math.max(1, activeCrop.zoom)})`,
                    transformOrigin: 'center center'
                  }}
                />
                {!disabled && <span className="sm-photo-dropzone__overlay">Đổi ảnh</span>}
              </>
            ) : (
              <>
                <span className="sm-photo-dropzone__icon">+</span>
                <span className="sm-photo-dropzone__text">Thêm ảnh quân nhân</span>
                <span className="sm-photo-dropzone__hint">PNG/JPG, tối đa 5MB</span>
              </>
            )}
          </label>
          {value && !disabled && (
            <button
              type="button"
              className="sm-photo-dropzone__clear"
              onClick={clearPhoto}
              aria-label="Bỏ chọn ảnh"
              title="Bỏ chọn ảnh"
            >
              {Icons.x}
            </button>
          )}
          {value && !disabled && (
            <div className="sm-photo-adjust">
              <div className="sm-photo-adjust__row">
                <label>Dịch ngang</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={activeCrop.x}
                  onChange={(event) => handleCropSettingChange('x', event.target.value)}
                />
              </div>
              <div className="sm-photo-adjust__row">
                <label>Dịch dọc</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={activeCrop.y}
                  onChange={(event) => handleCropSettingChange('y', event.target.value)}
                />
              </div>
              <div className="sm-photo-adjust__row">
                <label>Zoom</label>
                <input
                  type="range"
                  min="1"
                  max="2.2"
                  step="0.05"
                  value={activeCrop.zoom}
                  onChange={(event) => handleCropSettingChange('zoom', event.target.value)}
                />
              </div>
              <div className="sm-photo-adjust__actions">
                <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={resetCropToDefault}>
                  Reset khung
                </button>
                <button type="button" className="sm-btn sm-btn--primary sm-btn--sm" onClick={applyCropToPhoto} disabled={isCropping}>
                  {isCropping ? 'Đang cập nhật...' : 'Áp dụng khung ảnh'}
                </button>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (options) {
      return (
        <select
          value={value}
          onChange={(e) => {
            const nextValue = e.target.value;
            setForm((prev) => {
              if (field === 'maintenance_is_technician' && nextValue !== 'true') {
                return {
                  ...prev,
                  maintenance_is_technician: 'false',
                  ...MAINTENANCE_PROFILE_DEFAULTS
                };
              }
              if (field === 'warehouse_is_manager' && nextValue !== 'true') {
                return {
                  ...prev,
                  ...WAREHOUSE_MANAGER_DEFAULTS
                };
              }
              return { ...prev, [field]: nextValue };
            });
          }}
          required={isRequired}
          disabled={disabled}
        >
          <option value="">-- Chọn {FIELD_LABELS[field].toLowerCase()} --</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {field === 'status'
                ? STATUS_LABELS[opt] || opt
                : FIELD_OPTION_LABELS[field]?.[opt] || opt}
            </option>
          ))}
        </select>
      );
    }
    
    if (TEXTAREA_FIELDS.has(field)) {
      return (
        <textarea
          value={value}
          onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
          required={isRequired}
          disabled={disabled}
          rows={field === 'related_documents' ? 3 : 2}
          placeholder={`Nhập ${FIELD_LABELS[field].toLowerCase()}`}
        />
      );
    }

    if (type === 'date') {
      return (
        <ViDatePicker
          value={value}
          onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
          required={isRequired}
          disabled={disabled || (field === 'service_number' && autoServiceNumber)}
          placeholder={`Chọn ${FIELD_LABELS[field].toLowerCase()}`}
        />
      );
    }
    
    return (
      <input
        type={type}
        value={value}
        onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
        required={isRequired}
        disabled={disabled || (field === 'service_number' && autoServiceNumber)}
        placeholder={`Nhập ${FIELD_LABELS[field].toLowerCase()}`}
        {...customProps}
      />
    );
  };
    const forceSummary = forceMonitoringData.summary || {
      combatReadiness: 0,
      totalPersonnel: fallbackForceSummary.totalPersonnel,
      available: fallbackForceSummary.available,
      missing: fallbackForceSummary.missing,
      qualityForceIndex: 0,
      personnelReadiness: 0,
      trainingReadiness: null,
      equipmentReadiness: 0,
      unitsAtRisk: 0,
      activeMissions: 0,
      absenceBreakdown: fallbackForceSummary.absenceBreakdown,
      personnelNeedingAttention: []
    };

    const formatForcePercent = (value) => (Number.isFinite(value) ? `${value}%` : 'Chưa có dữ liệu');

    const toForceStatusClass = (status) => {
      if (status === 'Critical') return 'danger';
      if (status === 'Warning') return 'warning';
      return 'success';
    };

    const toMissionStatusClass = (status) => {
      if (status === 'Thiếu người') return 'danger';
      if (status === 'Theo dõi') return 'warning';
      return 'success';
    };

    const openForceLink = useCallback((target) => {
      if (!target) return;
      navigate(target);
    }, [navigate]);

    const forceSummaryCards = useMemo(() => ([
      {
        key: 'readiness',
        title: 'Chỉ số SSCĐ tổng hợp',
        value: `${forceSummary.combatReadiness || 0}%`,
        tone: 'success',
        onClick: () => openForceLink('/admin/soldiers/attendance')
      },
      {
        key: 'force-quality',
        title: 'Chỉ số chất lượng lực lượng',
        value: `${forceSummary.qualityForceIndex || 0}%`,
        tone: 'info',
        onClick: () => openForceLink('/admin/training/results')
      },
      {
        key: 'personnel-readiness',
        title: 'Quân số sẵn sàng',
        value: `${forceSummary.personnelReadiness || 0}%`,
        tone: 'success',
        onClick: () => openForceLink('/admin/soldiers/soldiers?status=active')
      },
      {
        key: 'training-readiness',
        title: 'Sẵn sàng huấn luyện',
        value: formatForcePercent(forceSummary.trainingReadiness),
        tone: Number.isFinite(forceSummary.trainingReadiness) ? 'warning' : 'info',
        onClick: () => openForceLink('/admin/training/results')
      },
      {
        key: 'equipment-readiness',
        title: 'Tác động VKTB',
        value: `${forceSummary.equipmentReadiness || 0}%`,
        tone: 'warning',
        onClick: () => openForceLink('/admin/equipment/maintenance')
      },
      {
        key: 'risk-unit',
        title: 'Đơn vị rủi ro',
        value: forceSummary.unitsAtRisk || 0,
        tone: 'danger',
        onClick: () => openForceLink('/admin/soldiers/organization')
      }
    ]), [forceSummary, openForceLink]);

    const renderForceMonitoringCommandCenter = () => (
      <ForceMonitoringCommandCenter
        attendanceDate={attendanceDate}
        setAttendanceDate={setAttendanceDate}
        filterUnit={filterUnit}
        setFilterUnit={setFilterUnit}
        availableUnits={availableUnits}
        forceMonitoringLoading={forceMonitoringLoading}
        loadForceMonitoringData={loadForceMonitoringData}
        summaryCards={forceSummaryCards}
        forceMonitoringLastUpdated={forceMonitoringLastUpdated}
        forceMonitoringData={forceMonitoringData}
        openForceLink={openForceLink}
        toForceStatusClass={toForceStatusClass}
        toMissionStatusClass={toMissionStatusClass}
        Icons={Icons}
        forceMonitoringError={forceMonitoringError}
      />
    );

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="sm-container sm-container--no-sidebar">
      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="sm-modal-overlay">
          <div className="sm-modal sm-modal--confirm">
            <div className="sm-modal__header">
              <span className="sm-modal__icon sm-modal__icon--warning">{Icons.alert}</span>
              <h3>{confirmAction.title}</h3>
            </div>
            <div className="sm-modal__body">
              <p>{confirmAction.message}</p>
            </div>
            <div className="sm-modal__actions">
              <button type="button" className="sm-btn sm-btn--secondary" onClick={confirmAction.onCancel}>
                Huỷ bỏ
              </button>
              <button type="button" className="sm-btn sm-btn--danger" onClick={confirmAction.onConfirm}>
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="sm-main">
        <div className="sm-main__inner">
        {activeSection === 'soldiers' ? (
          <div className="sm-dashboard">
            {/* Header */}
            <header className="sm-header">
              <div className="sm-header__info">
                <h1 className="sm-header__title">Trung tâm Quân nhân</h1>
                <p className="sm-header__subtitle">Quản lý toàn diện hồ sơ, huấn luyện và tình trạng sẵn sàng chiến đấu</p>
              </div>
              <div className="sm-header__actions">
                <button type="button" className="sm-btn sm-btn--ghost" onClick={handlePrint} title="In danh sách">
                  <span className="sm-btn__icon">{Icons.print}</span>
                </button>
                <button type="button" className="sm-btn sm-btn--secondary" onClick={loadSoldiers} disabled={loading}>
                  <span className="sm-btn__icon">{Icons.refresh}</span>
                  Đồng bộ
                </button>
                <button type="button" className="sm-btn sm-btn--primary" onClick={() => handleTabChange('create')}>
                  <span className="sm-btn__icon">{Icons.plus}</span>
                  Thêm quân nhân
                </button>
              </div>
            </header>

            {/* Messages */}
            {error && (
              <div className="sm-alert sm-alert--error">
                <span className="sm-alert__icon">{Icons.alert}</span>
                <span>{error}</span>
                <button type="button" className="sm-alert__close" onClick={() => setError('')}>{Icons.x}</button>
              </div>
            )}
            {successMessage && (
              <div className="sm-alert sm-alert--success">
                <span className="sm-alert__icon">{Icons.check}</span>
                <span>{successMessage}</span>
              </div>
            )}
            {commandMessage && (
              <div className="sm-alert sm-alert--info">
                <span className="sm-alert__icon">{Icons.alert}</span>
                <span>{commandMessage}</span>
              </div>
            )}
            {todaysBirthdays.length > 0 && (
              <div className="sm-alert sm-alert--birthday">
                <span className="sm-alert__icon">{Icons.calendar}</span>
                <span>
                  Hôm nay sinh nhật của {birthdayAlertText}. Đừng quên gửi lời chúc!
                </span>
              </div>
            )}

            {/* Tabs */}
            <div className="sm-tabs-wrapper">
              <div className="sm-tabs">
                {TAB_ITEMS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`sm-tab ${tab.id === activeTab ? 'active' : ''}`}
                    onClick={() => handleTabChange(tab.id)}
                  >
                    <span className="sm-tab__icon">{Icons[tab.icon]}</span>
                    <span>{tab.label}</span>
                    {tab.id === 'archive' && archivedSoldiers.length > 0 && (
                      <span className="sm-tab__badge">{archivedSoldiers.length}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {loading && <div className="sm-loading"><div className="sm-loading__spinner" /></div>}

            {/* Tab: All Records */}
            {activeTab === 'all' && !loading && (
              <div className="sm-content sm-content--records">
                {/* Readiness Overview */}
                <div className="sm-overview-grid">
                  <div className="sm-readiness-panel">
                    <div className="sm-panel__header">
                      <div className="sm-panel__title">
                        <span className="sm-panel__icon">{Icons.activity}</span>
                        <h3>Mức sẵn sàng chiến đấu</h3>
                      </div>
                    </div>
                    <div className="sm-readiness-bars">
                      {readinessBreakdown.length > 0 ? readinessBreakdown.map((item) => (
                        <div key={item.level} className="sm-readiness-item">
                          <div className="sm-readiness-item__header">
                            <span className={`sm-badge sm-badge--${readinessClass(item.level)}`}>
                              Mức {item.level}
                            </span>
                            <span className="sm-readiness-item__count">{item.value} người</span>
                          </div>
                          <div className="sm-progress">
                            <div
                              className={`sm-progress__bar sm-progress__bar--${readinessClass(item.level)}`}
                              style={{ width: `${item.percent}%` }}
                            />
                          </div>
                          <span className="sm-readiness-item__percent">{item.percent}%</span>
                        </div>
                      )) : (
                        <div className="sm-empty sm-empty--compact">
                          <p>Chưa có dữ liệu</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="sm-breakdown-panel">
                    <div className="sm-panel__header">
                      <div className="sm-panel__title">
                        <span className="sm-panel__icon">{Icons.organization}</span>
                        <h3>Phân bố theo binh chủng</h3>
                      </div>
                    </div>
                    <div className="sm-breakdown-list">
                      {branchBreakdown.length > 0 ? branchBreakdown.map((item) => (
                        <div key={item.branch} className="sm-breakdown-item">
                          <span className="sm-breakdown-item__label">{item.branch}</span>
                          <span className="sm-breakdown-item__value">{item.count}</span>
                        </div>
                      )) : (
                        <div className="sm-empty sm-empty--compact">
                          <p>Chưa có dữ liệu</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="sm-breakdown-panel">
                    <div className="sm-panel__header">
                      <div className="sm-panel__title">
                        <span className="sm-panel__icon">{Icons.mapPin}</span>
                        <h3>Top đơn vị</h3>
                      </div>
                    </div>
                    <div className="sm-breakdown-list">
                      {unitBreakdown.length > 0 ? unitBreakdown.map((item) => (
                        <div key={item.unit} className="sm-breakdown-item">
                          <span className="sm-breakdown-item__label">{item.unit}</span>
                          <span className="sm-breakdown-item__value">{item.count}</span>
                        </div>
                      )) : (
                        <div className="sm-empty sm-empty--compact">
                          <p>Chưa có dữ liệu</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Main Grid */}
                <div className="sm-grid">
                  {/* Soldiers Table */}
                  <div className="sm-panel sm-panel--table">
                    <div className="sm-panel__header">
                      <div className="sm-panel__title">
                        <span className="sm-panel__icon">{Icons.users}</span>
                        <h3>Danh sách quân nhân ({filteredSoldiers.length})</h3>
                      </div>
                      <div className="sm-panel__actions">
                        <button 
                          type="button" 
                          className={`sm-btn sm-btn--ghost sm-btn--sm ${showFilters ? 'active' : ''}`}
                          onClick={() => setShowFilters(!showFilters)}
                        >
                          <span className="sm-btn__icon">{Icons.filter}</span>
                          Bộ lọc
                        </button>
                        <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleExport}>
                          <span className="sm-btn__icon">{Icons.download}</span>
                          Xuất Excel
                        </button>
                        <label className="sm-btn sm-btn--ghost sm-btn--sm">
                          <span className="sm-btn__icon">{Icons.upload}</span>
                          Nhập JSON
                          <input type="file" accept="application/json" onChange={handleImport} hidden />
                        </label>
                      </div>
                    </div>

                    {/* Filters Panel */}
                    {showFilters && (
                      <div className="sm-filters">
                        <div className="sm-filters__row">
                          <div className="sm-filter-group">
                            <label>Trạng thái</label>
                            <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
                              <option value="all">Tất cả</option>
                              {Object.entries(STATUS_LABELS).filter(([k]) => k !== 'discharged').map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </div>
                          <div className="sm-filter-group">
                            <label>Mức sẵn sàng</label>
                            <select value={filterReadiness} onChange={(e) => { setFilterReadiness(e.target.value); setCurrentPage(1); }}>
                              <option value="all">Tất cả</option>
                              {READINESS_LEVELS.map((level) => (
                                <option key={level} value={level}>Mức {level}</option>
                              ))}
                            </select>
                          </div>
                          <div className="sm-filter-group">
                            <label>Binh chủng</label>
                            <select value={filterBranch} onChange={(e) => { setFilterBranch(e.target.value); setCurrentPage(1); }}>
                              <option value="all">Tất cả</option>
                              {SELECT_OPTIONS.branch.map((branch) => (
                                <option key={branch} value={branch}>{branch}</option>
                              ))}
                            </select>
                          </div>
                          <div className="sm-filter-group">
                            <label>Đơn vị</label>
                            <select value={filterUnit} onChange={(e) => { setFilterUnit(e.target.value); setCurrentPage(1); }}>
                              <option value="all">Tất cả</option>
                              {availableUnits.map((unit) => (
                                <option key={unit} value={unit}>{unit}</option>
                              ))}
                            </select>
                          </div>
                          <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={resetFilters}>
                            Đặt lại
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="sm-search-bar">
                      <span className="sm-search-bar__icon">{Icons.search}</span>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                        placeholder="Tìm kiếm theo tên, số hiệu, đơn vị, cấp bậc..."
                        className="sm-search-bar__input"
                      />
                      {searchQuery && (
                        <button type="button" className="sm-search-bar__clear" onClick={() => setSearchQuery('')}>
                          {Icons.x}
                        </button>
                      )}
                    </div>

                    <div className="sm-table-wrapper">
                      <table className="sm-table sm-table--profile">
                        <thead>
                          <tr>
                            <th>ID</th>
                            {renderSortableHeader('full_name', 'Quân nhân')}
                            {renderSortableHeader('service_number', 'Số hiệu')}
                            {renderSortableHeader('date_of_birth', 'Ngày sinh')}
                            <th>Tuổi</th>
                            <th>Sinh nhật</th>
                            {renderSortableHeader('gender', 'Giới tính')}
                            {renderSortableHeader('id_number', 'CMND/CCCD')}
                            {renderSortableHeader('marital_status', 'Tình trạng hôn nhân')}
                            {renderSortableHeader('children_count', 'Số người con')}
                            {renderSortableHeader('ethnicity', 'Dân tộc')}
                            {renderSortableHeader('religion', 'Tôn giáo')}
                            {renderSortableHeader('nationality', 'Quốc tịch')}
                            {renderSortableHeader('unit', 'Đơn vị công tác')}
                            {renderSortableHeader('branch', 'Binh chủng')}
                            {renderSortableHeader('rank', 'Cấp bậc')}
                            {renderSortableHeader('position', 'Chức vụ')}
                            {renderSortableHeader('status', 'Trạng thái')}
                            {renderSortableHeader('readiness_level', 'SSCĐ')}
                            {renderSortableHeader('enlistment_date', 'Ngày nhập ngũ')}
                            {renderSortableHeader('discharge_date', 'Ngày xuất ngũ')}
                            {renderSortableHeader('enlistment_status', 'Trạng thái nhập ngũ')}
                            {renderSortableHeader('height_cm', 'Chiều cao')}
                            {renderSortableHeader('weight_kg', 'Cân nặng')}
                            {renderSortableHeader('blood_type', 'Nhóm máu')}
                            {renderSortableHeader('contact_phone', 'Điện thoại')}
                            {renderSortableHeader('work_email', 'Email công việc')}
                            {renderSortableHeader('emergency_contact', 'Liên hệ khẩn')}
                            <th>Địa chỉ</th>
                            {renderSortableHeader('social_security_number', 'Số BHXH')}
                            {renderSortableHeader('tax_code', 'Mã số thuế')}
                            {renderSortableHeader('related_documents', 'Hồ sơ liên quan')}
                            {renderSortableHeader('starting_salary', 'Lương khởi điểm')}
                            {renderSortableHeader('current_salary', 'Lương hiện tại')}
                            {renderSortableHeader('bank_name', 'Ngân hàng')}
                            {renderSortableHeader('bank_account', 'Số tài khoản')}
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedSoldiers.length > 0 ? (
                            paginatedSoldiers.map((soldier, idx) => {
                              const birthdayInfo = getBirthdayInfo(soldier.date_of_birth);
                              const birthdayText = birthdayInfo.text || '--';
                              const age = calculateAge(soldier.date_of_birth);
                              const rowId = (currentPage - 1) * pageSize + idx + 1;
                              const childrenDisplay = (soldier.children_count || soldier.children_count === 0)
                                ? soldier.children_count
                                : '--';
                              const statusLabel = STATUS_LABELS[soldier.status] || soldier.status;
                              const readinessLabel = soldier.readiness_level || '--';
                              const heightDisplay = soldier.height_cm ? `${soldier.height_cm} cm` : '--';
                              const weightDisplay = soldier.weight_kg ? `${soldier.weight_kg} kg` : '--';
                              const addressLine = formatAddressLine(soldier);
                              return (
                                <tr
                                  key={soldier.soldier_id}
                                  className={selectedId === soldier.soldier_id ? 'active' : ''}
                                  onClick={() => selectSoldier(soldier)}
                                >
                                  <td>{rowId}</td>
                                  <td>
                                    <div className="sm-table__user">
                                      <div className={`sm-avatar sm-avatar--sm ${hasSoldierPhoto(soldier?.soldier_photo) ? 'sm-avatar--image' : ''}`}>
                                        {hasSoldierPhoto(soldier?.soldier_photo) ? (
                                          <img src={normalizeSoldierPhoto(soldier.soldier_photo)} alt={`Ảnh ${soldier.full_name}`} />
                                        ) : (
                                          getInitials(soldier.full_name)
                                        )}
                                      </div>
                                      <div className="sm-table__user-info">
                                        <strong>{soldier.service_number || '---'} - {soldier.full_name}</strong>
                                        <span>{soldier.service_number}</span>
                                      </div>
                                    </div>
                                  </td>
                                  <td>{soldier.service_number || '--'}</td>
                                  <td>{formatDate(soldier.date_of_birth)}</td>
                                  <td>{typeof age === 'number' ? age : '--'}</td>
                                  <td>{birthdayText}</td>
                                  <td>{soldier.gender || '--'}</td>
                                  <td>{soldier.id_number || '--'}</td>
                                  <td>{soldier.marital_status || '--'}</td>
                                  <td>{childrenDisplay}</td>
                                  <td>{soldier.ethnicity || '--'}</td>
                                  <td>{soldier.religion || '--'}</td>
                                  <td>{soldier.nationality || '--'}</td>
                                  <td>{soldier.unit || '--'}</td>
                                  <td>{soldier.branch || '--'}</td>
                                  <td>{soldier.rank || '--'}</td>
                                  <td>{soldier.position || '--'}</td>
                                  <td>
                                    <span className={`sm-badge sm-badge--${statusClass(soldier.status)}`}>
                                      {statusLabel}
                                    </span>
                                  </td>
                                  <td>
                                    <span className={`sm-badge sm-badge--${readinessClass(soldier.readiness_level)}`}>
                                      {readinessLabel}
                                    </span>
                                  </td>
                                  <td>{formatDate(soldier.enlistment_date)}</td>
                                  <td>{formatDate(soldier.discharge_date)}</td>
                                  <td>{soldier.enlistment_status || '--'}</td>
                                  <td>{heightDisplay}</td>
                                  <td>{weightDisplay}</td>
                                  <td>{soldier.blood_type || '--'}</td>
                                  <td>{soldier.contact_phone || '--'}</td>
                                  <td>{soldier.work_email || '--'}</td>
                                  <td>{soldier.emergency_contact || '--'}</td>
                                  <td>{addressLine}</td>
                                  <td>{soldier.social_security_number || '--'}</td>
                                  <td>{soldier.tax_code || '--'}</td>
                                  <td>{soldier.related_documents || '--'}</td>
                                  <td>{formatCurrency(soldier.starting_salary)}</td>
                                  <td>{formatCurrency(soldier.current_salary)}</td>
                                  <td>{soldier.bank_name || '--'}</td>
                                  <td>{soldier.bank_account || '--'}</td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={SOLDIER_TABLE_COLUMN_COUNT} className="sm-table__empty">
                                <div className="sm-empty">
                                  <span className="sm-empty__icon">{Icons.users}</span>
                                  <h3>Không có dữ liệu</h3>
                                  <p>{searchQuery || filterStatus !== 'all' || filterReadiness !== 'all' ? 'Thử thay đổi điều kiện lọc' : 'Chưa có quân nhân nào trong hệ thống'}</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="sm-pagination">
                        <button
                          type="button"
                          className="sm-pagination__btn"
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                        >
                          ← Trước
                        </button>
                        <div className="sm-pagination__info">
                          Trang {currentPage} / {totalPages} ({filteredSoldiers.length} kết quả)
                        </div>
                        <button
                          type="button"
                          className="sm-pagination__btn"
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Sau →
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Detail Panel */}
                  <div className="sm-panel sm-panel--detail">
                    <div className="sm-panel__header">
                      <div className="sm-panel__title">
                        <span className="sm-panel__icon">{Icons.soldiers}</span>
                        <h3>Chi tiết hồ sơ</h3>
                      </div>
                      {selected && (
                        <div className="sm-panel__actions">
                          <button
                            type="button"
                            className={`sm-btn sm-btn--ghost sm-btn--sm ${editMode ? 'active' : ''}`}
                            onClick={() => setEditMode(!editMode)}
                          >
                            <span className="sm-btn__icon">{Icons.edit}</span>
                            {editMode ? 'Huỷ sửa' : 'Chỉnh sửa'}
                          </button>
                          <button
                            type="button"
                            className="sm-btn sm-btn--ghost sm-btn--sm"
                            onClick={() => { setSelected(null); setDetailForm(BASE_FORM); setEditMode(false); }}
                          >
                            Đóng
                          </button>
                        </div>
                      )}
                    </div>

                    {selected ? (
                      <div className="sm-detail">
                        <div className="sm-detail__header">
                          <div className={`sm-avatar sm-avatar--lg ${hasSoldierPhoto(activeDetailPhoto) ? 'sm-avatar--image' : ''}`}>
                            {hasSoldierPhoto(activeDetailPhoto) ? (
                              <img src={activeDetailPhoto} alt={`Ảnh ${selected.full_name}`} />
                            ) : (
                              selectedInitials
                            )}
                          </div>
                          <div className="sm-detail__info">
                            <h2>{selected.service_number || '---'} - {selected.full_name}</h2>
                            <p>{selected.rank} • {(selected.unit || '--')}</p>
                            <p className="sm-detail__service-number" style={{cursor:'pointer'}} onClick={() => openQR(selected)} title="Nhấn để xem QR">{Icons.qrCode} {selected.service_number}</p>
                            <div className="sm-detail__badges">
                              <span className={`sm-badge sm-badge--${statusClass(selected.status)}`}>
                                {STATUS_LABELS[selected.status] || selected.status}
                              </span>
                              <span className={`sm-badge sm-badge--${readinessClass(selected.readiness_level)}`}>
                                SSCĐ: {selected.readiness_level}
                              </span>
                              {selectedBirthdayInfo.isToday && (
                                <span className="sm-birthday-chip sm-birthday-chip--inline">Sinh nhật hôm nay</span>
                              )}
                            </div>
                          </div>
                          <div className="sm-detail__quick-stats">
                            {selected.date_of_birth && (
                              <div className="sm-detail__quick-stat">
                                <span className="sm-detail__quick-stat-value">{calculateAge(selected.date_of_birth)}</span>
                                <span className="sm-detail__quick-stat-label">Tuổi</span>
                              </div>
                            )}
                            {selected.enlistment_date && (
                              <div className="sm-detail__quick-stat">
                                <span className="sm-detail__quick-stat-value">{calculateServiceYears(selected.enlistment_date)}</span>
                                <span className="sm-detail__quick-stat-label">Năm phục vụ</span>
                              </div>
                            )}
                            {selected.current_salary && (
                              <div className="sm-detail__quick-stat">
                                <span className="sm-detail__quick-stat-value">{formatCurrency(selected.current_salary)}</span>
                                <span className="sm-detail__quick-stat-label">Lương hiện tại</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="sm-detail__actions">
                          <button
                            type="button"
                            className="sm-btn sm-btn--ghost sm-btn--sm"
                            onClick={openBirthdayGreetingModal}
                            title={selectedBirthdayInfo.isToday ? 'Gửi ngay lời chúc sinh nhật' : 'Chưa đến ngày sinh nhật, có thể gửi thử bằng chế độ mẫu'}
                          >
                            <span className="sm-btn__icon">{Icons.mail}</span>
                            Gửi lời chúc sinh nhật
                          </button>
                          <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => openQR(selected)}>
                            <span className="sm-btn__icon">{Icons.qrCode}</span>
                            Mã QR
                          </button>
                          <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleExportSelected}>
                            <span className="sm-btn__icon">{Icons.download}</span>
                            Xuất hồ sơ
                          </button>
                          <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleArchive}>
                            <span className="sm-btn__icon">{Icons.archive}</span>
                            Lưu trữ
                          </button>
                          <button type="button" className="sm-btn sm-btn--danger sm-btn--sm" onClick={handleDelete}>
                            <span className="sm-btn__icon">{Icons.trash}</span>
                            Xoá
                          </button>
                        </div>

                        <form onSubmit={handleDetailSubmit} className={`sm-form ${!editMode ? 'sm-form--readonly' : ''}`}>
                          {SOLDIER_FIELD_GROUPS.map((group) => (
                            <div key={group.title} className="sm-form__group">
                              <div className="sm-form__group-header">
                                <span className="sm-form__group-icon">{Icons[group.icon]}</span>
                                <h4>{group.title}</h4>
                              </div>
                              <div className={`sm-form__fields ${resolveVisibleGroupFields(group, detailForm).includes('family_info') ? '' : 'sm-form__fields--card'}`.trim()}>
                                {resolveVisibleGroupFields(group, detailForm).map((field) => (
                                  <div key={field} className={`sm-form__field ${FULL_WIDTH_FIELDS.has(field) ? 'sm-form__field--full' : ''} ${field === 'unit' ? 'sm-form__field--unit-wide' : ''}`.trim()}>
                                    <label>
                                      {FIELD_LABELS[field]}
                                      {REQUIRED_FIELDS.has(field) && <span className="sm-form__required">*</span>}
                                    </label>
                                    {renderFieldInput(field, detailForm, setDetailForm, !editMode)}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}

                          {editMode && (
                            <div className="sm-form__actions">
                              <button type="submit" className="sm-btn sm-btn--primary">
                                <span className="sm-btn__icon">{Icons.check}</span>
                                Lưu thay đổi
                              </button>
                              <button type="button" className="sm-btn sm-btn--secondary" onClick={() => { setDetailForm({ ...BASE_FORM, ...normalizeSoldierRecord(selected || {}) }); setEditMode(false); }}>
                                Huỷ bỏ
                              </button>
                            </div>
                          )}
                        </form>

                        <div className="sm-section">
                          <div className="sm-section__header">
                            <span className="sm-section__icon">{Icons.users}</span>
                            <h4>Nhiệm vụ quản lý trang bị</h4>
                          </div>
                          <form onSubmit={createEquipmentAssignment} className="sm-mini-form">
                            <div className="sm-mini-form__row">
                              <select
                                value={equipmentAssignmentForm.scope_type}
                                onChange={(e) => setEquipmentAssignmentForm((prev) => ({ ...prev, scope_type: e.target.value }))}
                              >
                                <option value="equipment">Theo trang bị cụ thể</option>
                                <option value="category">Theo loại trang bị</option>
                                <option value="unit">Theo đơn vị</option>
                              </select>
                              <input
                                type="text"
                                value={equipmentAssignmentForm.scope_value}
                                onChange={(e) => setEquipmentAssignmentForm((prev) => ({ ...prev, scope_value: e.target.value }))}
                                placeholder="scope_value (vd: TB-0001 / Súng trường tấn công / Kho Trung tâm)"
                                required
                              />
                            </div>
                            <div className="sm-mini-form__row">
                              <input
                                type="text"
                                value={equipmentAssignmentForm.managing_unit}
                                onChange={(e) => setEquipmentAssignmentForm((prev) => ({ ...prev, managing_unit: e.target.value }))}
                                placeholder="Đơn vị quản lý"
                              />
                              <select
                                value={equipmentAssignmentForm.status}
                                onChange={(e) => setEquipmentAssignmentForm((prev) => ({ ...prev, status: e.target.value }))}
                              >
                                <option value="pending">pending</option>
                                <option value="active">active</option>
                                <option value="revoked">revoked</option>
                                <option value="expired">expired</option>
                              </select>
                              <button type="submit" className="sm-btn sm-btn--primary sm-btn--sm">
                                <span className="sm-btn__icon">{Icons.plus}</span>
                                {editingEquipmentAssignmentId ? 'Lưu cập nhật' : 'Thêm phân nhiệm vụ'}
                              </button>
                              {editingEquipmentAssignmentId && (
                                <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={resetEquipmentAssignmentEditor}>
                                  Hủy sửa
                                </button>
                              )}
                            </div>
                            <div className="sm-mini-form__row">
                              <input
                                type="text"
                                value={equipmentAssignmentForm.note}
                                onChange={(e) => setEquipmentAssignmentForm((prev) => ({ ...prev, note: e.target.value }))}
                                placeholder="Ghi chú phân nhiệm vụ (tuỳ chọn)"
                              />
                            </div>
                          </form>

                          {equipmentAssignmentLoading && <div className="sm-empty-state">Đang tải phân nhiệm vụ...</div>}
                          {!equipmentAssignmentLoading && equipmentAssignments.length === 0 && (
                            <div className="sm-empty-state">Quân nhân này chưa có phân nhiệm vụ quản lý trang bị.</div>
                          )}
                          {!equipmentAssignmentLoading && equipmentAssignments.length > 0 && (
                            <div className="sm-mini-list">
                              {equipmentAssignments.map((assignment) => {
                                const status = String(assignment?.status || 'pending').toLowerCase();
                                const badgeTone = status === 'active' ? 'success' : (status === 'revoked' || status === 'expired') ? 'danger' : 'warning';
                                const statusLabel = status === 'pending'
                                  ? 'Chờ duyệt'
                                  : status === 'active'
                                    ? 'Đang hiệu lực'
                                    : status === 'expired'
                                      ? 'Hết hiệu lực'
                                      : 'Đã thu hồi';
                                return (
                                  <div key={assignment.assignment_id} className="sm-mini-list__item">
                                    <div className="sm-mini-list__item-main">
                                      <strong>{assignment.scope_type}:{' '}{assignment.scope_value}</strong>
                                      <span>
                                        Đơn vị: {assignment.managing_unit || '--'} • Cập nhật: {formatDate(assignment.updated_at)} • Hiệu lực: {assignment.effective_from ? formatDate(assignment.effective_from) : '--'} - {assignment.effective_to ? formatDate(assignment.effective_to) : 'không giới hạn'}
                                      </span>
                                    </div>
                                    <div className="sm-mini-list__item-actions">
                                      <span className={`sm-badge sm-badge--${badgeTone}`}>{statusLabel}</span>
                                      <button
                                        type="button"
                                        className="sm-btn sm-btn--ghost sm-btn--xs"
                                        onClick={() => beginEditEquipmentAssignment(assignment)}
                                      >
                                        Sửa
                                      </button>
                                      {status !== 'active' && (
                                        <button
                                          type="button"
                                          className="sm-btn sm-btn--ghost sm-btn--xs"
                                          onClick={() => updateEquipmentAssignmentStatus(assignment.assignment_id, 'active')}
                                        >
                                          Kích hoạt
                                        </button>
                                      )}
                                      {status !== 'revoked' && status !== 'expired' && (
                                        <button
                                          type="button"
                                          className="sm-btn sm-btn--ghost sm-btn--xs"
                                          onClick={() => updateEquipmentAssignmentStatus(assignment.assignment_id, 'revoked')}
                                        >
                                          Thu hồi
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Training Section */}
                        <div className="sm-section">
                          <div className="sm-section__header">
                            <span className="sm-section__icon">{Icons.training}</span>
                            <h4>Lịch huấn luyện</h4>
                          </div>
                          <form onSubmit={assignTraining} className="sm-mini-form">
                            <div className="sm-mini-form__row">
                              <ViDatePicker
                                value={trainingForm.training_date}
                                onChange={(e) => setTrainingForm((p) => ({ ...p, training_date: e.target.value }))}
                                required
                              />
                              <select
                                value={trainingForm.training_type}
                                onChange={(e) => setTrainingForm((p) => ({ ...p, training_type: e.target.value }))}
                                required
                              >
                                <option value="">-- Chọn loại huấn luyện --</option>
                                {TRAINING_TYPES.map(type => (
                                  <option key={type} value={type}>{type}</option>
                                ))}
                              </select>
                            </div>
                            <div className="sm-mini-form__row">
                              <input
                                type="text"
                                value={trainingForm.location}
                                onChange={(e) => setTrainingForm((p) => ({ ...p, location: e.target.value }))}
                                placeholder="Địa điểm"
                              />
                              <input
                                type="number"
                                value={trainingForm.result_score}
                                onChange={(e) => setTrainingForm((p) => ({ ...p, result_score: e.target.value }))}
                                placeholder="Điểm đánh giá (0-100)"
                                min="0"
                                max="100"
                              />
                              <button type="submit" className="sm-btn sm-btn--primary sm-btn--sm">
                                <span className="sm-btn__icon">{Icons.plus}</span>
                                Thêm
                              </button>
                            </div>
                          </form>
                          {selected.training_schedule?.length > 0 && (
                            <div className="sm-mini-list">
                              {selected.training_schedule.map((item) => (
                                <div key={item.schedule_id} className="sm-mini-list__item">
                                  <div className="sm-mini-list__item-main">
                                    <strong>{item.training_type}</strong>
                                    <span>{formatDate(item.training_date)} • {item.location || 'N/A'}</span>
                                  </div>
                                  <div className="sm-mini-list__item-actions">
                                    {item.result_score && (
                                      <span className={`sm-badge sm-badge--${item.result_score >= 80 ? 'success' : item.result_score >= 60 ? 'warning' : 'danger'}`}>
                                        {item.result_score} điểm
                                      </span>
                                    )}
                                    <button type="button" className="sm-btn sm-btn--ghost sm-btn--xs" onClick={() => deleteTraining(item.schedule_id)}>
                                      {Icons.trash}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Certifications Section */}
                        <div className="sm-section">
                          <div className="sm-section__header">
                            <span className="sm-section__icon">{Icons.certificate}</span>
                            <h4>Chứng chỉ & Bằng cấp</h4>
                          </div>
                          <form onSubmit={addCertification} className="sm-mini-form">
                            <div className="sm-mini-form__row">
                              <input
                                type="text"
                                value={certForm.title}
                                onChange={(e) => setCertForm((p) => ({ ...p, title: e.target.value }))}
                                placeholder="Tên chứng chỉ"
                                required
                              />
                              <input
                                type="text"
                                value={certForm.issued_by}
                                onChange={(e) => setCertForm((p) => ({ ...p, issued_by: e.target.value }))}
                                placeholder="Cơ quan cấp"
                              />
                            </div>
                            <div className="sm-mini-form__row">
                              <ViDatePicker
                                value={certForm.issued_at}
                                onChange={(e) => setCertForm((p) => ({ ...p, issued_at: e.target.value }))}
                                placeholder="Ngày cấp"
                                required
                              />
                              <ViDatePicker
                                value={certForm.expires_at}
                                onChange={(e) => setCertForm((p) => ({ ...p, expires_at: e.target.value }))}
                                placeholder="Ngày hết hạn"
                              />
                              <button type="submit" className="sm-btn sm-btn--primary sm-btn--sm">
                                <span className="sm-btn__icon">{Icons.plus}</span>
                                Thêm
                              </button>
                            </div>
                          </form>
                          {selected.certifications?.length > 0 && (
                            <div className="sm-cert-list">
                              {selected.certifications.map((c) => (
                                <div key={c.certification_id} className="sm-cert-item">
                                  <div className="sm-cert-item__icon">{Icons.award}</div>
                                  <div className="sm-cert-item__content">
                                    <strong>{c.title}</strong>
                                    <span>{c.issued_by || 'N/A'} • {formatDate(c.issued_at)}</span>
                                    {c.expires_at && (
                                      <span className={`sm-cert-item__expiry ${new Date(c.expires_at) < new Date() ? 'expired' : ''}`}>
                                        {new Date(c.expires_at) < new Date() ? 'Đã hết hạn' : `Hết hạn: ${formatDate(c.expires_at)}`}
                                      </span>
                                    )}
                                  </div>
                                  <button type="button" className="sm-btn sm-btn--ghost sm-btn--xs" onClick={() => deleteCertification(c.certification_id)}>
                                    {Icons.trash}
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* History Section */}
                        <div className="sm-section">
                          <div className="sm-section__header">
                            <span className="sm-section__icon">{Icons.history}</span>
                            <h4>Lịch sử hoạt động</h4>
                          </div>
                          <form onSubmit={addHistory} className="sm-mini-form">
                            <div className="sm-mini-form__row">
                              <ViDatePicker
                                value={historyForm.event_date}
                                onChange={(e) => setHistoryForm((p) => ({ ...p, event_date: e.target.value }))}
                                required
                              />
                              <input
                                type="text"
                                value={historyForm.event_type}
                                onChange={(e) => setHistoryForm((p) => ({ ...p, event_type: e.target.value }))}
                                placeholder="Loại sự kiện"
                                required
                              />
                            </div>
                            <div className="sm-mini-form__row">
                              <input
                                type="text"
                                value={historyForm.description}
                                onChange={(e) => setHistoryForm((p) => ({ ...p, description: e.target.value }))}
                                placeholder="Mô tả chi tiết"
                                required
                              />
                            </div>
                            <div className="sm-mini-form__row">
                              <input
                                type="text"
                                value={historyForm.location}
                                onChange={(e) => setHistoryForm((p) => ({ ...p, location: e.target.value }))}
                                placeholder="Địa điểm"
                              />
                              <input
                                type="text"
                                value={historyForm.remarks}
                                onChange={(e) => setHistoryForm((p) => ({ ...p, remarks: e.target.value }))}
                                placeholder="Ghi chú"
                              />
                              <button type="submit" className="sm-btn sm-btn--primary sm-btn--sm">
                                <span className="sm-btn__icon">{Icons.plus}</span>
                                Ghi
                              </button>
                            </div>
                          </form>
                          {selected.training_history?.length > 0 && (
                            <div className="sm-timeline">
                              {selected.training_history.map((h) => (
                                <div key={h.history_id} className="sm-timeline__item">
                                  <div className="sm-timeline__dot" />
                                  <div className="sm-timeline__content">
                                    <div className="sm-timeline__header">
                                      <strong>{h.event_type || h.training_type}</strong>
                                      <span>{formatDate(h.event_date || h.training_date)}</span>
                                    </div>
                                    <p>{h.description}</p>
                                    {h.location && <span className="sm-timeline__location">{Icons.mapPin} {h.location}</span>}
                                    {h.remarks && <span className="sm-timeline__remarks">{h.remarks}</span>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="sm-empty-detail">
                        <span className="sm-empty-detail__icon">{Icons.soldiers}</span>
                        <h3>Chưa chọn hồ sơ</h3>
                        <p>Chọn một quân nhân từ danh sách bên trái để xem chi tiết thông tin</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Create */}
            {activeTab === 'create' && (
              <div className="sm-content">
                <div className="sm-create-grid">
                  <div className="sm-panel sm-panel--form">
                    <div className="sm-panel__header">
                      <div className="sm-panel__title">
                        <span className="sm-panel__icon">{Icons.plus}</span>
                        <h3>Thêm quân nhân mới</h3>
                      </div>
                    </div>

                    <div className="sm-create-toolbar">
                      <label className="sm-checkbox">
                        <input
                          type="checkbox"
                          checked={autoServiceNumber}
                          onChange={(e) => setAutoServiceNumber(e.target.checked)}
                        />
                        <span>Tự động sinh số hiệu</span>
                      </label>
                      <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleGenerateServiceNumber}>
                        <span className="sm-btn__icon">{Icons.refresh}</span>
                        Sinh số mới
                      </button>
                      <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleLoadSampleSoldier}>
                        <span className="sm-btn__icon">{Icons.eye}</span>
                        Nạp mẫu form
                      </button>
                      <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleSeedBulkSampleSoldiers}>
                        <span className="sm-btn__icon">{Icons.users}</span>
                        Nạp mẫu 15 quân nhân
                      </button>
                      <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleCreateReset}>
                        <span className="sm-btn__icon">{Icons.x}</span>
                        Làm mới
                      </button>
                    </div>

                    <form onSubmit={handleCreateSubmit} className="sm-form">
                      {SOLDIER_FIELD_GROUPS.map((group) => (
                        <div key={group.title} className="sm-form__group">
                          <div className="sm-form__group-header">
                            <span className="sm-form__group-icon">{Icons[group.icon]}</span>
                            <h4>{group.title}</h4>
                          </div>
                          <div className="sm-form__fields">
                            {resolveVisibleGroupFields(group, createForm).map((field) => (
                              <div key={field} className={`sm-form__field ${FULL_WIDTH_FIELDS.has(field) ? 'sm-form__field--full' : ''} ${field === 'unit' ? 'sm-form__field--unit-wide' : ''}`.trim()}>
                                <label>
                                  {FIELD_LABELS[field]}
                                  {REQUIRED_FIELDS.has(field) && <span className="sm-form__required">*</span>}
                                </label>
                                {renderFieldInput(field, createForm, setCreateForm)}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                      <div className="sm-form__actions">
                        <button type="submit" className="sm-btn sm-btn--primary">
                          <span className="sm-btn__icon">{Icons.check}</span>
                          Lưu hồ sơ
                        </button>
                        <button type="button" className="sm-btn sm-btn--secondary" onClick={() => setActiveTab('all')}>
                          <span className="sm-btn__icon">{Icons.x}</span>
                          Huỷ bỏ
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="sm-panel sm-panel--preview">
                    <div className="sm-panel__header">
                      <div className="sm-panel__title">
                        <span className="sm-panel__icon">{Icons.eye}</span>
                        <h3>Xem trước hồ sơ</h3>
                      </div>
                    </div>

                    <div className="sm-preview-details">
                      <div className="sm-preview-section">
                        <h4>Lý lịch cơ bản</h4>
                        <div className="sm-preview-detail">
                          <span>Ảnh quân nhân</span>
                          <strong>{createForm.soldier_photo ? 'Đã tải ảnh quân nhân' : 'Chưa có ảnh quân nhân'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Thêm ảnh quân nhân</span>
                          <strong>PNG/JPG, tối đa 5MB</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Số hiệu</span>
                          <strong>{createForm.service_number || 'QN-xxxxxx'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Ngày sinh</span>
                          <strong>{formatDate(createForm.date_of_birth)}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Tuổi</span>
                          <strong>{typeof createAge === 'number' ? createAge : '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Sinh nhật</span>
                          <strong>{createBirthdayInfo.text || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Giới tính</span>
                          <strong>{createForm.gender || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>CMND/CCCD</span>
                          <strong>{createForm.id_number || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Tình trạng hôn nhân</span>
                          <strong>{createForm.marital_status || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Số người con</span>
                          <strong>{createForm.children_count || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Dân tộc</span>
                          <strong>{createForm.ethnicity || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Tôn giáo</span>
                          <strong>{createForm.religion || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Quốc tịch</span>
                          <strong>{createForm.nationality || '--'}</strong>
                        </div>
                      </div>

                      <div className="sm-preview-section">
                        <h4>Đơn vị & nhiệm vụ</h4>
                        <div className="sm-preview-detail">
                          <span>Cấp bậc</span>
                          <strong>{createForm.rank || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Đơn vị</span>
                          <strong>{createForm.unit || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Chức vụ</span>
                          <strong>{createForm.position || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Chuỗi đơn vị</span>
                          <strong>{createForm.unit_path_display || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Binh chủng</span>
                          <strong>{createForm.branch || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Tình trạng công tác</span>
                          <strong>{STATUS_LABELS[createForm.status] || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Mức sẵn sàng chiến đấu</span>
                          <strong>{createForm.readiness_level || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Ngày nhập ngũ</span>
                          <strong>{formatDate(createForm.enlistment_date)}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Ngày xuất ngũ</span>
                          <strong>{formatDate(createForm.discharge_date)}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Trạng thái nhập ngũ</span>
                          <strong>{createForm.enlistment_status || '--'}</strong>
                        </div>
                      </div>

                      <div className="sm-preview-section">
                        <h4>Hồ sơ kỹ thuật viên bảo dưỡng</h4>
                        <div className="sm-preview-detail">
                          <span>Là kỹ thuật viên bảo dưỡng</span>
                          <strong>{String(createForm.maintenance_is_technician || 'false') === 'true' ? 'Có' : 'Không'}</strong>
                        </div>
                        {String(createForm.maintenance_is_technician || 'false') === 'true' && (
                          <>
                            <div className="sm-preview-detail">
                              <span>Bậc kỹ thuật</span>
                              <strong>{FIELD_OPTION_LABELS.maintenance_level?.[createForm.maintenance_level] || createForm.maintenance_level || '--'}</strong>
                            </div>
                            <div className="sm-preview-detail">
                              <span>Tổ/Bộ phận bảo dưỡng</span>
                              <strong>{createForm.maintenance_workshop_unit || '--'}</strong>
                            </div>
                            <div className="sm-preview-detail">
                              <span>Trạng thái sẵn sàng</span>
                              <strong>{FIELD_OPTION_LABELS.maintenance_availability?.[createForm.maintenance_availability] || createForm.maintenance_availability || '--'}</strong>
                            </div>
                            <div className="sm-preview-detail">
                              <span>Tải công việc hiện tại</span>
                              <strong>{createForm.maintenance_current_workload || '0'}</strong>
                            </div>
                            <div className="sm-preview-detail">
                              <span>Trưởng nhóm kỹ thuật</span>
                              <strong>{String(createForm.maintenance_is_team_lead || 'false') === 'true' ? 'Có' : 'Không'}</strong>
                            </div>
                            <div className="sm-preview-detail">
                              <span>Chuyên môn kỹ thuật</span>
                              <strong>{createForm.maintenance_specialties || '--'}</strong>
                            </div>
                            <div className="sm-preview-detail">
                              <span>Nhóm trang bị phụ trách</span>
                              <strong>{createForm.maintenance_equipment_categories || '--'}</strong>
                            </div>
                            <div className="sm-preview-detail">
                              <span>Ghi chú năng lực bảo dưỡng</span>
                              <strong>{createForm.maintenance_notes || '--'}</strong>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="sm-preview-section">
                        <h4>Hồ sơ quản lý kho</h4>
                        <div className="sm-preview-detail">
                          <span>Là người quản lý kho</span>
                          <strong>{String(createForm.warehouse_is_manager || 'false') === 'true' ? 'Có' : 'Không'}</strong>
                        </div>
                        {String(createForm.warehouse_is_manager || 'false') === 'true' && (
                          <div className="sm-preview-detail">
                            <span>Kho phụ trách</span>
                            <strong>{createForm.warehouse_unit || '--'}</strong>
                          </div>
                        )}
                      </div>

                      <div className="sm-preview-section">
                        <h4>Liên lạc & Địa chỉ</h4>
                        <div className="sm-preview-detail">
                          <span>Điện thoại</span>
                          <strong>{createForm.contact_phone || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Email công việc</span>
                          <strong>{createForm.work_email || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Liên hệ khẩn</span>
                          <strong>{createForm.emergency_contact || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Số nhà/Đường</span>
                          <strong>{createForm.street_number || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Phường/Xã</span>
                          <strong>{createForm.ward || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Tỉnh/Thành phố</span>
                          <strong>{createForm.province || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Địa chỉ</span>
                          <strong>{createAddressLine || '--'}</strong>
                        </div>
                      </div>

                      <div className="sm-preview-section">
                        <h4>Hành chính & Hồ sơ</h4>
                        <div className="sm-preview-detail">
                          <span>Số BHXH</span>
                          <strong>{createForm.social_security_number || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Mã số thuế</span>
                          <strong>{createForm.tax_code || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Hồ sơ liên quan</span>
                          <strong>{createForm.related_documents || '--'}</strong>
                        </div>
                      </div>

                      <div className="sm-preview-section">
                        <h4>Thể lực & Sức khỏe</h4>
                        <div className="sm-preview-detail">
                          <span>Chiều cao</span>
                          <strong>{createForm.height_cm ? `${createForm.height_cm} cm` : '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Cân nặng</span>
                          <strong>{createForm.weight_kg ? `${createForm.weight_kg} kg` : '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Chỉ số BMI</span>
                          <strong>{(() => { const b = calculateBMI(createForm.height_cm, createForm.weight_kg); return b !== null ? b.toFixed(1) : '--'; })()}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Phân loại sức khỏe</span>
                          <strong>{(() => { const b = calculateBMI(createForm.height_cm, createForm.weight_kg); return b !== null ? classifyHealth(b) : '--'; })()}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Nhóm máu</span>
                          <strong>{createForm.blood_type || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Thị lực mắt trái</span>
                          <strong>{createForm.health_vision_left || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Thị lực mắt phải</span>
                          <strong>{createForm.health_vision_right || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Thính lực</span>
                          <strong>{createForm.health_hearing || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Răng miệng</span>
                          <strong>{createForm.health_dental || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Bệnh mãn tính</span>
                          <strong>{createForm.health_chronic || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Dị ứng</span>
                          <strong>{createForm.health_allergy || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Tiền sử phẫu thuật</span>
                          <strong>{createForm.health_surgical_history || '--'}</strong>
                        </div>
                      </div>

                      <div className="sm-preview-section">
                        <h4>Tài chính & Ngân hàng</h4>
                        <div className="sm-preview-detail">
                          <span>Lương khởi điểm</span>
                          <strong>{formatCurrency(createForm.starting_salary)}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Lương hiện tại</span>
                          <strong>{formatCurrency(createForm.current_salary)}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Ngân hàng</span>
                          <strong>{createForm.bank_name || '--'}</strong>
                        </div>
                        <div className="sm-preview-detail">
                          <span>Số tài khoản</span>
                          <strong>{createForm.bank_account || '--'}</strong>
                        </div>
                      </div>

                      <div className="sm-preview-section">
                        <h4>Thông tin gia đình</h4>
                        {(() => {
                          const fi = createForm.family_info && typeof createForm.family_info === 'object' ? createForm.family_info : {};
                          const father = fi.father || {};
                          const mother = fi.mother || {};
                          const spouse = fi.spouse || {};
                          const spouseLabel = createForm.gender === 'Nữ' ? 'Chồng' : 'Vợ';
                          const siblings = Array.isArray(fi.siblings) ? fi.siblings : [];
                          const children = Array.isArray(fi.children) ? fi.children : [];
                          return (
                            <>
                              <div className="sm-preview-detail"><span>Cha</span><strong>{father.name || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Năm sinh (Cha)</span><strong>{father.birth_year || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Nguyên quán (Cha)</span><strong>{father.hometown || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Nghề nghiệp (Cha)</span><strong>{father.occupation || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Mẹ</span><strong>{mother.name || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Năm sinh (Mẹ)</span><strong>{mother.birth_year || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Nguyên quán (Mẹ)</span><strong>{mother.hometown || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Nghề nghiệp (Mẹ)</span><strong>{mother.occupation || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>{spouseLabel}</span><strong>{spouse.name || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Năm sinh ({spouseLabel})</span><strong>{spouse.birth_year || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Nguyên quán ({spouseLabel})</span><strong>{spouse.hometown || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Nghề nghiệp ({spouseLabel})</span><strong>{spouse.occupation || '--'}</strong></div>
                              <div className="sm-preview-detail"><span>Anh chị em ruột - Số lượng</span><strong>{Number(fi.siblings_count || siblings.length || 0)}</strong></div>
                              <div className="sm-preview-detail"><span>Anh chị em ruột</span><strong>{siblings.length ? siblings.map((s, idx) => `${idx + 1}. ${s?.name || '--'}`).join(' | ') : 'Chưa có thông tin anh chị em ruột'}</strong></div>
                              <div className="sm-preview-detail"><span>Con ({children.length})</span><strong>{children.length ? children.map((c, idx) => `${idx + 1}. ${c?.name || '--'}`).join(' | ') : '--'}</strong></div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Find */}
            {activeTab === 'find' && (
              <div className="sm-content">
                <div className="sm-panel">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title">
                      <span className="sm-panel__icon">{Icons.search}</span>
                      <h3>Tìm kiếm nhanh</h3>
                    </div>
                  </div>

                  <div className="sm-search-bar sm-search-bar--lg">
                    <span className="sm-search-bar__icon">{Icons.search}</span>
                    <input
                      type="text"
                      value={quickSearch}
                      onChange={(e) => setQuickSearch(e.target.value)}
                      placeholder="Nhập tên, số hiệu, đơn vị hoặc cấp bậc để tìm kiếm..."
                      className="sm-search-bar__input"
                      autoFocus
                    />
                    {quickSearch && (
                      <button type="button" className="sm-search-bar__clear" onClick={() => setQuickSearch('')}>
                        {Icons.x}
                      </button>
                    )}
                  </div>

                  <div className="sm-search-info">
                    <span>Tổng số: <strong>{soldiers.length}</strong> quân nhân</span>
                    {quickSearch && <span>Tìm thấy: <strong>{quickResults.length}</strong> kết quả</span>}
                  </div>

                  {quickResults.length > 0 ? (
                    <div className="sm-search-results">
                      {quickResults.map((soldier) => (
                        <div
                          key={soldier.soldier_id}
                          className="sm-search-result"
                          onClick={() => { selectSoldier(soldier); setActiveTab('all'); setQuickSearch(''); }}
                        >
                          <div className="sm-avatar sm-avatar--sm">{getInitials(soldier.full_name)}</div>
                          <div className="sm-search-result__info">
                            <strong>{soldier.full_name}</strong>
                            <span>{soldier.service_number} • {soldier.rank} • {soldier.unit}</span>
                          </div>
                          <div className="sm-search-result__badges">
                            <span className={`sm-badge sm-badge--${statusClass(soldier.status)}`}>
                              {STATUS_LABELS[soldier.status]}
                            </span>
                            <span className={`sm-badge sm-badge--${readinessClass(soldier.readiness_level)}`}>
                              {soldier.readiness_level}
                            </span>
                          </div>
                          <span className="sm-search-result__arrow">{Icons.chevronRight}</span>
                        </div>
                      ))}
                    </div>
                  ) : quickSearch ? (
                    <div className="sm-empty">
                      <span className="sm-empty__icon">{Icons.search}</span>
                      <h3>Không tìm thấy kết quả</h3>
                      <p>Thử tìm kiếm với từ khoá khác</p>
                    </div>
                  ) : (
                    <div className="sm-empty">
                      <span className="sm-empty__icon">{Icons.search}</span>
                      <h3>Nhập từ khoá để tìm kiếm</h3>
                      <p>Bạn có thể tìm theo tên, số hiệu, đơn vị hoặc cấp bậc</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Archive */}
            {activeTab === 'archive' && (
              <div className="sm-content">
                <div className="sm-panel">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title">
                      <span className="sm-panel__icon">{Icons.archive}</span>
                      <h3>Kho lưu trữ ({archivedSoldiers.length})</h3>
                    </div>
                    <p className="sm-panel__subtitle">Hồ sơ quân nhân đã xuất ngũ, phục viên</p>
                  </div>

                  {archivedSoldiers.length > 0 ? (
                    <div className="sm-archive-list">
                      {archivedSoldiers.map((soldier) => (
                        <div key={soldier.soldier_id} className="sm-archive-item">
                          <div className="sm-avatar sm-avatar--sm">{getInitials(soldier.full_name)}</div>
                          <div className="sm-archive-item__info">
                            <strong>{soldier.full_name}</strong>
                            <span>{soldier.service_number} • {soldier.rank} • {soldier.unit}</span>
                          </div>
                          <div className="sm-archive-item__actions">
                            <button
                              type="button"
                              className="sm-btn sm-btn--ghost sm-btn--sm"
                              onClick={() => handleRestore(soldier)}
                              title="Khôi phục hồ sơ"
                            >
                              <span className="sm-btn__icon">{Icons.restore}</span>
                              Khôi phục
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="sm-empty">
                      <span className="sm-empty__icon">{Icons.archive}</span>
                      <h3>Chưa có dữ liệu lưu trữ</h3>
                      <p>Hồ sơ quân nhân xuất ngũ sẽ được lưu trữ tại đây</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'rewards' && (
              <RewardsPanel
                rewardFilters={rewardFilters}
                setRewardFilters={setRewardFilters}
                rewardForm={rewardForm}
                setRewardForm={setRewardForm}
                rewardEditingId={rewardEditingId}
                setRewardEditingId={setRewardEditingId}
                rewardLoading={rewardLoading}
                rewardRecords={rewardRecords}
                rewardPage={rewardPage}
                rewardTotalPages={rewardTotalPages}
                rewardTotal={rewardTotal}
                rewardExporting={rewardExporting}
                soldiers={soldiers}
                availableUnits={availableUnits}
                unitLookupLoading={unitLookupLoading}
                soldierNameById={soldierNameById}
                loadRewardRecords={loadRewardRecords}
                handleSaveReward={handleSaveReward}
                handleDeleteReward={handleDeleteReward}
                handleRewardSort={handleRewardSort}
                handleRewardExportCsv={handleRewardExportCsv}
                handleCreateRewardSamples={handleCreateRewardSamples}
                rewardSampleLoading={rewardSampleLoading}
                REWARD_FORM_INITIAL={REWARD_FORM_INITIAL}
                Icons={Icons}
                formatDate={formatDate}
              />
            )}

            {activeTab === 'discipline' && (
              <DisciplinePanel
                disciplineFilters={disciplineFilters}
                setDisciplineFilters={setDisciplineFilters}
                disciplineForm={disciplineForm}
                setDisciplineForm={setDisciplineForm}
                disciplineEditingId={disciplineEditingId}
                setDisciplineEditingId={setDisciplineEditingId}
                disciplineLoading={disciplineLoading}
                disciplineRecords={disciplineRecords}
                disciplinePage={disciplinePage}
                disciplineTotalPages={disciplineTotalPages}
                disciplineTotal={disciplineTotal}
                disciplineExporting={disciplineExporting}
                soldiers={soldiers}
                availableUnits={availableUnits}
                unitLookupLoading={unitLookupLoading}
                soldierNameById={soldierNameById}
                loadDisciplinaryRecords={loadDisciplinaryRecords}
                handleSaveDiscipline={handleSaveDiscipline}
                handleDeleteDiscipline={handleDeleteDiscipline}
                handleDisciplineSort={handleDisciplineSort}
                handleDisciplineExportCsv={handleDisciplineExportCsv}
                handleCreateDisciplineSamples={handleCreateDisciplineSamples}
                disciplineSampleLoading={disciplineSampleLoading}
                DISCIPLINE_FORM_INITIAL={DISCIPLINE_FORM_INITIAL}
                Icons={Icons}
                formatDate={formatDate}
              />
            )}
          </div>
        ) : (
          // Dashboard & Other Sections
          <div className="sm-dashboard">
            <header className="sm-header">
              <div className="sm-header__info">
                <h1 className="sm-header__title">
                  {NAV_ITEMS.find(n => n.id === activeSection)?.label || 'Bảng điều hành'}
                </h1>
                <p className="sm-header__subtitle">
                  {activeSection === 'dashboard' && 'Tổng quan toàn bộ hệ thống quản lý quân nhân'}
                  {activeSection === 'organization' && 'Quản lý cơ cấu tổ chức đơn vị'}
                  {activeSection === 'requests' && 'Xử lý yêu cầu quân nhân từ các đơn vị'}
                  {activeSection === 'calendar' && 'Lịch trình hoạt động và tác chiến'}
                  {activeSection === 'attendance' && 'Giám sát và điểm danh lực lượng'}
                  {activeSection === 'payrolls' && 'Quản lý chế độ chính sách, phụ cấp'}
                </p>
              </div>
              <button type="button" className="sm-btn sm-btn--primary" onClick={() => handleNavSelect('soldiers')}>
                <span className="sm-btn__icon">{Icons.soldiers}</span>
                Trung tâm quân nhân
              </button>
            </header>

            {activeSection === 'dashboard' && (
              <>
              <section className="sm-dashboard-filters">
                <div className="sm-dashboard-filters__search">
                  <span className="sm-search-bar__icon">{Icons.search}</span>
                  <input
                    type="text"
                    placeholder="Lọc nhanh theo tên, số hiệu, cấp bậc..."
                    value={dashboardSearch}
                    onChange={(e) => setDashboardSearch(e.target.value)}
                  />
                </div>
                <select value={dashboardFilterUnit} onChange={(e) => setDashboardFilterUnit(e.target.value)}>
                  <option value="all">Toàn bộ đơn vị</option>
                  {dashboardUnitOptions.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
                <select value={dashboardFilterStatus} onChange={(e) => setDashboardFilterStatus(e.target.value)}>
                  <option value="all">Mọi trạng thái</option>
                  {Object.entries(STATUS_LABELS).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
                </select>
                <select value={dashboardFilterReadiness} onChange={(e) => setDashboardFilterReadiness(e.target.value)}>
                  <option value="all">Mọi mức SSCĐ</option>
                  {READINESS_LEVELS.map((level) => <option key={level} value={level}>Mức {level}</option>)}
                </select>
                <select value={dashboardTrendWindow} onChange={(e) => setDashboardTrendWindow(e.target.value)}>
                  <option value="6">Xu hướng 6 tháng</option>
                  <option value="12">Xu hướng 12 tháng</option>
                </select>
                <button
                  type="button"
                  className="sm-btn sm-btn--ghost sm-btn--sm"
                  onClick={() => {
                    setDashboardSearch('');
                    setDashboardFilterUnit('all');
                    setDashboardFilterStatus('all');
                    setDashboardFilterReadiness('all');
                    setDashboardTrendWindow('6');
                  }}
                >
                  Đặt lại
                </button>
              </section>

              <section className="sm-command-hero">
                <div className="sm-command-hero__intro">
                  <p className="sm-command-hero__eyebrow">Trung tâm điều hành quân nhân</p>
                  <h2>Bức tranh tổng quan toàn lực lượng theo thời gian thực</h2>
                  <p>
                    Theo dõi tình trạng sẵn sàng chiến đấu, biến động quân số, lịch tác chiến và các điểm rủi ro trọng yếu
                    của toàn module Quân nhân trong một màn hình duy nhất.
                  </p>
                  <div className="sm-command-hero__chips">
                    <span className="sm-command-chip sm-command-chip--info">Đang hiển thị: {dashboardFilteredSoldiers.length} quân nhân</span>
                    <span className="sm-command-chip sm-command-chip--ok">SSCĐ A/B: {readinessABPercent}%</span>
                    <span className="sm-command-chip sm-command-chip--warn">Rủi ro cần theo dõi: {highRiskSoldiers.length}</span>
                    <span className="sm-command-chip sm-command-chip--info">Lịch hôm nay: {todayEvents.length}</span>
                  </div>
                </div>
                <div className="sm-command-hero__cards">
                  {summaryCards.slice(0, 4).map((card) => (
                    <article key={card.label} className={`sm-command-kpi sm-command-kpi--${card.color}`}>
                      <div className="sm-command-kpi__icon">{Icons[card.icon] || Icons.activity}</div>
                      <div className="sm-command-kpi__meta">
                        <span>{card.label}</span>
                        <strong>{card.value}</strong>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="sm-panel sm-panel--dark sm-panel--trend">
                <div className="sm-panel__header">
                  <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.activity}</span><h3>Xu hướng lực lượng theo tháng</h3></div>
                </div>
                <div className="sm-trend-grid">
                  <div className="sm-trend-chart">
                    <h4>Quân số tích lũy</h4>
                    <div className="sm-trend-bars">
                      {dashboardTrendData.map((item) => {
                        const max = Math.max(...dashboardTrendData.map((x) => x.roster), 1);
                        const ratio = max ? (item.roster / max) * 100 : 0;
                        const isZero = Number(item.roster) <= 0;
                        return (
                          <div key={`roster-${item.label}`} className="sm-trend-bar-item">
                            <strong className="sm-trend-bar-value">{item.roster}</strong>
                            <div className="sm-trend-bar-track"><div className={`sm-trend-bar-fill sm-trend-bar-fill--roster${isZero ? ' sm-trend-bar-fill--zero' : ''}`} style={{ height: `${ratio}%` }} /></div>
                            <span>{item.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="sm-trend-chart">
                    <h4>Nghỉ phép theo tháng</h4>
                    <div className="sm-trend-bars">
                      {dashboardTrendData.map((item) => {
                        const max = Math.max(...dashboardTrendData.map((x) => x.leaveCount), 1);
                        const ratio = max ? (item.leaveCount / max) * 100 : 0;
                        const isZero = Number(item.leaveCount) <= 0;
                        return (
                          <div key={`leave-${item.label}`} className="sm-trend-bar-item">
                            <strong className="sm-trend-bar-value">{item.leaveCount}</strong>
                            <div className="sm-trend-bar-track"><div className={`sm-trend-bar-fill sm-trend-bar-fill--leave${isZero ? ' sm-trend-bar-fill--zero' : ''}`} style={{ height: `${ratio}%` }} /></div>
                            <span>{item.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="sm-trend-summary">
                    <div className="sm-trend-summary__card">
                      <span>Tân quân tháng gần nhất</span>
                      <strong>{dashboardTrendData[dashboardTrendData.length - 1]?.newJoiners || 0}</strong>
                    </div>
                    <div className="sm-trend-summary__card">
                      <span>SSCĐ A/B tháng gần nhất</span>
                      <strong>{dashboardTrendData[dashboardTrendData.length - 1]?.readinessAB || 0}%</strong>
                    </div>
                    <div className="sm-trend-summary__card">
                      <span>Sự kiện tháng gần nhất</span>
                      <strong>{dashboardTrendData[dashboardTrendData.length - 1]?.eventCount || 0}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <div className="sm-dashboard-grid sm-dashboard-grid--2col-wide">
                <section className="sm-panel sm-panel--dark">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.shield}</span><h3>Chất lượng sẵn sàng chiến đấu</h3></div>
                  </div>
                  <div className="sm-command-readiness">
                    <div className="sm-command-readiness__main">
                      <strong>{readinessABPercent}%</strong>
                      <span>Lực lượng đạt chuẩn A/B</span>
                    </div>
                    <div className="sm-command-readiness__progress">
                      <div className="sm-command-readiness__track">
                        <div className="sm-command-readiness__fill" style={{ width: `${readinessABPercent}%` }} />
                      </div>
                    </div>
                    <div className="sm-classify-bars">
                      {readinessBreakdown.length > 0 ? readinessBreakdown.map((item) => (
                        <div key={item.level} className="sm-classify-bar">
                          <div className="sm-classify-bar__header">
                            <span className="sm-classify-bar__label">Mức {item.level}</span>
                            <span className="sm-classify-bar__pct">{item.value} quân nhân • {item.percent}%</span>
                          </div>
                          <div className="sm-classify-bar__track">
                            <div className="sm-classify-bar__fill" style={{ width: `${item.percent}%` }} />
                          </div>
                        </div>
                      )) : <p className="sm-chart-empty">Chưa có dữ liệu SSCĐ</p>}
                    </div>
                  </div>
                </section>

                <section className="sm-panel sm-panel--dark">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.alert}</span><h3>Cảnh báo ưu tiên</h3></div>
                  </div>
                  <div className="sm-command-alerts">
                    {commandAlerts.map((alert) => (
                      <article key={alert.title} className={`sm-command-alert sm-command-alert--${alert.level}`}>
                        <strong>{alert.title}</strong>
                        <p>{alert.detail}</p>
                      </article>
                    ))}
                  </div>
                </section>
              </div>

              <div className="sm-dashboard-grid sm-dashboard-grid--3col">
                <section className="sm-panel sm-panel--dark">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.organization}</span><h3>Đơn vị trọng điểm</h3></div>
                  </div>
                  <div className="sm-command-units">
                    {unitReadinessOverview.length > 0 ? unitReadinessOverview.map((item) => (
                      <div key={item.unit} className="sm-command-unit-row">
                        <div className="sm-command-unit-row__head">
                          <strong title={item.unit}>{toVietnameseDisplay(item.unit)}</strong>
                          <span>{item.total} quân nhân</span>
                        </div>
                        <div className="sm-command-unit-row__metrics">
                          <span>A: {item.readyA}</span>
                          <span>A/B: {item.readyABRate}%</span>
                          <span>Rủi ro: {item.risk}</span>
                        </div>
                        <div className="sm-command-unit-row__track">
                          <div className="sm-command-unit-row__fill" style={{ width: `${item.readyABRate}%` }} />
                        </div>
                      </div>
                    )) : <p className="sm-chart-empty">Chưa có dữ liệu đơn vị</p>}
                  </div>
                </section>

                <section className="sm-panel sm-panel--dark sm-panel--events-list">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.calendar}</span><h3>Lịch hoạt động gần nhất</h3></div>
                  </div>
                  <div className="sm-schedule-list sm-schedule-list--scroll">
                    {upcomingEvents.length > 0 ? upcomingEvents.map((evt, idx) => {
                      const d = new Date(evt.date || evt.start_date);
                      return (
                        <div key={evt.id || idx} className="sm-schedule-item">
                          <div className="sm-schedule-item__date">
                            <span className="sm-schedule-item__day">{d.getDate()}</span>
                            <span className="sm-schedule-item__month">Th{d.getMonth() + 1}</span>
                          </div>
                          <div className="sm-schedule-item__content">
                            <strong>{evt.title || 'Sự kiện tác chiến'}</strong>
                            <span>{evt.location || evt.unit || 'Địa điểm chưa cập nhật'}{evt.time ? ` • ${evt.time}` : ''}</span>
                          </div>
                        </div>
                      );
                    }) : <p className="sm-chart-empty">Chưa có lịch hoạt động sắp tới</p>}
                  </div>
                </section>

                <section className="sm-panel sm-panel--dark sm-panel--soldiers-list">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.soldiers}</span><h3>Biến động quân nhân mới</h3></div>
                  </div>
                  <div className="sm-activity-list sm-activity-list--scroll">
                    {recentSoldiers.length > 0 ? recentSoldiers.map((s) => (
                      <div
                        key={s.soldier_id}
                        className="sm-activity-item"
                        style={{ cursor: 'pointer' }}
                        onClick={() => { handleNavSelect('soldiers'); refreshSelected(s.soldier_id); }}
                      >
                        <div className="sm-activity-item__icon sm-activity-item__icon--info">{Icons.users}</div>
                        <div className="sm-activity-item__content">
                          <strong>{s.full_name || 'Chưa có tên'}</strong>
                          <span>{s.rank || '--'} • {toVietnameseDisplay(s.unit || '--')} • {STATUS_LABELS[normalizeStatusValue(s.status)] || s.status || '--'}</span>
                        </div>
                        <span className="sm-activity-item__time">{s.service_number || '--'}</span>
                      </div>
                    )) : <p className="sm-chart-empty">Chưa có biến động quân nhân</p>}
                  </div>
                </section>
              </div>

              <div className="sm-dashboard-grid sm-dashboard-grid--3col sm-dashboard-grid--distribution">
                <section className="sm-panel sm-panel--dark">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.alert}</span><h3>Thiếu nhân sự quản lý trang bị</h3></div>
                  </div>
                  {equipmentManagerOverviewLoading ? (
                    <p className="sm-chart-empty">Đang tải thống kê phân nhiệm vụ...</p>
                  ) : equipmentManagerRiskUnits.length > 0 ? (
                    <div className="sm-command-units">
                      {equipmentManagerRiskUnits.map((item) => (
                        <div key={`${item.unit}-${item.shortage}`} className="sm-command-unit-row">
                          <div className="sm-command-unit-row__head">
                            <strong title={item.unit}>{item.unit}</strong>
                            <span>{item.activeAssignments} nhiệm vụ active</span>
                          </div>
                          <div className="sm-command-unit-row__metrics">
                            <span>Nhân sự: {item.soldiers}</span>
                            <span>Mức thiếu: {item.shortage}</span>
                          </div>
                          <div className="sm-command-unit-row__track">
                            <div
                              className="sm-command-unit-row__fill"
                              style={{ width: `${Math.min(100, item.activeAssignments * 25)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="sm-chart-empty">Chưa phát hiện đơn vị thiếu nhân sự quản lý trang bị.</p>
                  )}
                </section>

                <section className="sm-panel sm-panel--dark">
                  <div className="sm-panel__header">
                    <div className="sm-panel__title"><span className="sm-panel__icon">{Icons.activity}</span><h3>Khuyến nghị điều phối</h3></div>
                  </div>
                  {equipmentManagerOverviewLoading ? (
                    <p className="sm-chart-empty">Đang tải khuyến nghị...</p>
                  ) : equipmentManagerRecommendations.length > 0 ? (
                    <div className="sm-command-alerts">
                      {equipmentManagerRecommendations.map((item, idx) => (
                        <article key={`${item?.unit || 'unit'}-${idx}`} className="sm-command-alert sm-command-alert--warning">
                          <strong>{item?.unit || 'Đơn vị chưa xác định'}</strong>
                          <p>{item?.reason || 'Cần rà soát phân nhiệm vụ trang bị.'}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="sm-chart-empty">Chưa có khuyến nghị bổ sung tại thời điểm hiện tại.</p>
                  )}
                </section>

                <DashboardDistributionCard
                  title="Cơ cấu cấp bậc"
                  icon={Icons.shield}
                  rows={rankDistributionRows}
                  tone="primary"
                  emptyText="Chưa có dữ liệu cấp bậc"
                />
                <DashboardDistributionCard
                  title="Tình trạng công tác"
                  icon={Icons.activity}
                  rows={statusDistributionRows}
                  tone="teal"
                  emptyText="Chưa có dữ liệu trạng thái"
                />
                <DashboardDistributionCard
                  title="Binh chủng"
                  icon={Icons.target}
                  rows={branchDistributionRows}
                  tone="green"
                  emptyText="Chưa có dữ liệu binh chủng"
                />
                <DashboardDistributionCard
                  title="Nhóm độ tuổi"
                  icon={Icons.users}
                  rows={ageDistributionRows}
                  tone="amber"
                  emptyText="Chưa có dữ liệu tuổi"
                />
                <DashboardDistributionCard
                  title="Cơ cấu giới tính"
                  icon={Icons.soldiers}
                  rows={genderDistributionRows}
                  tone="blue"
                  emptyText="Chưa có dữ liệu giới tính"
                />
              </div>

              </>
            )}

            {activeSection !== 'dashboard' && (
              <>
                {/* ORGANIZATION SECTION */}
                {activeSection === 'organization' && (
                  <div className="sm-section-content">
                    <div className="sm-section-toolbar">
                      <div className="sm-view-toggle">
                        <button 
                          className={`sm-btn sm-btn--sm ${orgViewMode === 'tree' ? 'sm-btn--primary' : 'sm-btn--ghost'}`}
                          onClick={() => setOrgViewMode('tree')}
                        >
                          <span className="sm-btn__icon">{Icons.organization}</span>
                          Sơ đồ tổ chức
                        </button>
                        <button 
                          className={`sm-btn sm-btn--sm ${orgViewMode === 'list' ? 'sm-btn--primary' : 'sm-btn--ghost'}`}
                          onClick={() => setOrgViewMode('list')}
                        >
                          <span className="sm-btn__icon">{Icons.users}</span>
                          Danh sách
                        </button>
                      </div>
                    </div>

                    {orgViewMode === 'tree' ? (
                      <div className="sm-org-chart">
                        <div className="sm-org-chart__hint">Kéo ngang để xem đầy đủ theo cấp</div>
                        <div className="sm-org-chart__scroll">
                          <div className="sm-org-chart__canvas" style={{ '--sm-org-division-count': orgDivisionCount }}>
                            <div className="sm-org-chart__tier-label">Cấp 1 · Bộ Tư lệnh</div>
                            <div className="sm-org-chart__level sm-org-chart__level--root">
                              <div className="sm-org-card sm-org-card--command">
                                <div className="sm-org-card__icon">
                                  {Icons.shield}
                                </div>
                                <div className="sm-org-card__content">
                                  <h3 className="sm-org-card__title">Bộ Tư lệnh</h3>
                                  <span className="sm-org-card__subtitle">Quân đội Nhân dân Việt Nam</span>
                                </div>
                                <div className="sm-org-card__stats">
                                  <span className="sm-org-card__stat">
                                    <strong>{soldiers.length}</strong>
                                    <small>Tổng quân số</small>
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="sm-org-chart__connector sm-org-chart__connector--vertical"></div>
                            <div className="sm-org-chart__connector sm-org-chart__connector--horizontal"></div>

                            <div className="sm-org-chart__tier-label">Cấp 2 · Khối/Binh chủng</div>
                            <div className="sm-org-chart__level sm-org-chart__level--divisions">
                              {organizationData[0]?.children?.map((division) => {
                            const divisionTotal = division.children?.reduce((sum, u) => sum + u.count, 0) || 0;
                            const divisionIcons = {
                              'Quân đoàn 1': Icons.shield,
                              'Quân đoàn 2': Icons.shield,
                              'Quân đoàn 3': Icons.shield,
                              'Quân đoàn 4': Icons.shield,
                              'Hải quân': Icons.anchor,
                              'Phòng không - Không quân': Icons.plane,
                              'Bộ đội Biên phòng': Icons.shield,
                              'Cảnh sát biển': Icons.anchor,
                              'Đặc công': Icons.target,
                              'Tác chiến không gian mạng': Icons.warning
                            };
                            const divisionColors = {
                              'Quân đoàn 1': 'army',
                              'Quân đoàn 2': 'army',
                              'Quân đoàn 3': 'army',
                              'Quân đoàn 4': 'army',
                              'Hải quân': 'navy',
                              'Phòng không - Không quân': 'airforce',
                              'Bộ đội Biên phòng': 'borderguard',
                              'Cảnh sát biển': 'coastguard',
                              'Đặc công': 'special',
                              'Tác chiến không gian mạng': 'cyber'
                            };
                            return (
                              <div key={division.id} className="sm-org-branch">
                                <div className="sm-org-branch__connector"></div>
                                <div className={`sm-org-card sm-org-card--division sm-org-card--${divisionColors[division.name] || 'army'}`}>
                                  <div className="sm-org-card__icon">
                                    {divisionIcons[division.name] || Icons.organization}
                                  </div>
                                  <div className="sm-org-card__content">
                                    <h4 className="sm-org-card__title">{division.name}</h4>
                                    <span className="sm-org-card__badge">{divisionTotal} người</span>
                                  </div>
                                </div>
                                
                                {/* Unit children */}
                                <div className="sm-org-units">
                                  {division.children?.map(unit => (
                                    <div 
                                      key={unit.id} 
                                      className={`sm-org-unit ${selectedUnit === unit.name ? 'sm-org-unit--active' : ''}`}
                                      onClick={() => setSelectedUnit(unit.name === selectedUnit ? null : unit.name)}
                                    >
                                      <div className="sm-org-unit__connector"></div>
                                      <div className="sm-org-unit__card">
                                        <div className="sm-org-unit__header">
                                          <span className="sm-org-unit__icon">{Icons.users}</span>
                                          <span className="sm-org-unit__name">{unit.name}</span>
                                        </div>
                                        <div className="sm-org-unit__footer">
                                          <span className="sm-org-unit__count">{unit.count}</span>
                                          <span className="sm-org-unit__label">quân nhân</span>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                              })}
                            </div>

                            <div className="sm-org-chart__tier-label">Cấp 3 · Đơn vị trực thuộc</div>
                            <div className="sm-org-legend">
                              <div className="sm-org-legend__item sm-org-legend__item--army">
                                <span className="sm-org-legend__color sm-org-legend__color--army"></span>
                                <span>Lục quân</span>
                              </div>
                              <div className="sm-org-legend__item sm-org-legend__item--navy">
                                <span className="sm-org-legend__color sm-org-legend__color--navy"></span>
                                <span>Hải quân</span>
                              </div>
                              <div className="sm-org-legend__item sm-org-legend__item--airforce">
                                <span className="sm-org-legend__color sm-org-legend__color--airforce"></span>
                                <span>Phòng không - Không quân</span>
                              </div>
                              <div className="sm-org-legend__item sm-org-legend__item--special">
                                <span className="sm-org-legend__color sm-org-legend__color--special"></span>
                                <span>Đặc công</span>
                              </div>
                              <div className="sm-org-legend__item sm-org-legend__item--borderguard">
                                <span className="sm-org-legend__color sm-org-legend__color--borderguard"></span>
                                <span>Bộ đội Biên phòng</span>
                              </div>
                              <div className="sm-org-legend__item sm-org-legend__item--coastguard">
                                <span className="sm-org-legend__color sm-org-legend__color--coastguard"></span>
                                <span>Cảnh sát biển</span>
                              </div>
                              <div className="sm-org-legend__item sm-org-legend__item--cyber">
                                <span className="sm-org-legend__color sm-org-legend__color--cyber"></span>
                                <span>Tác chiến không gian mạng</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="sm-org-list">
                        <div className="sm-panel">
                          <div className="sm-panel__header">
                            <div className="sm-panel__title">
                              <span className="sm-panel__icon">{Icons.users}</span>
                              <h3>Thống kê quân số theo đơn vị</h3>
                            </div>
                          </div>
                          <div className="sm-table-wrapper">
                            <table className="sm-table">
                              <thead>
                                <tr>
                                  <th>Đơn vị</th>
                                  <th>Quân số</th>
                                  <th>Sẵn sàng A</th>
                                  <th>Sẵn sàng B</th>
                                  <th>Đang huấn luyện</th>
                                  <th>Nghỉ phép</th>
                                </tr>
                              </thead>
                              <tbody>
                                {availableUnits.map(unit => {
                                  const unitSoldiers = soldiers.filter(s => s.unit === unit);
                                  const readyA = unitSoldiers.filter(s => s.readiness_level === 'A').length;
                                  const readyB = unitSoldiers.filter(s => s.readiness_level === 'B').length;
                                  const training = unitSoldiers.filter(s => s.status === 'training').length;
                                  const leave = unitSoldiers.filter(s => s.status === 'leave').length;
                                  return (
                                    <tr key={unit} onClick={() => { setFilterUnit(unit); handleNavSelect('soldiers'); }}>
                                      <td><strong>{unit}</strong></td>
                                      <td>{unitSoldiers.length}</td>
                                      <td><span className="sm-badge sm-badge--success">{readyA}</span></td>
                                      <td><span className="sm-badge sm-badge--warning">{readyB}</span></td>
                                      <td>{training}</td>
                                      <td>{leave}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}

                    {selectedUnit && (
                      <div className="sm-panel sm-panel--selected-unit">
                        <div className="sm-panel__header">
                          <div className="sm-panel__title">
                            <span className="sm-panel__icon">{Icons.users}</span>
                            <h3>{selectedUnit}</h3>
                          </div>
                          <button 
                            className="sm-btn sm-btn--primary sm-btn--sm"
                            onClick={() => { setFilterUnit(selectedUnit); handleNavSelect('soldiers'); }}
                          >
                            Xem chi tiết
                          </button>
                        </div>
                        <div className="sm-unit-soldiers">
                          {selectedUnitSoldiers.slice(0, 5).map(s => (
                            <div key={s.soldier_id} className="sm-soldier-mini">
                              <div className="sm-avatar sm-avatar--sm">{getInitials(s.full_name)}</div>
                              <div className="sm-soldier-mini__info">
                                <strong>{s.full_name}</strong>
                                <span>{s.rank} • {s.position}</span>
                              </div>
                              <span className={`sm-badge sm-badge--${readinessClass(s.readiness_level)}`}>
                                {s.readiness_level}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* REQUESTS SECTION */}
                {activeSection === 'requests' && (
                  <div className="sm-section-content">
                    <div className="sm-section-toolbar">
                      <div className="sm-filter-tabs">
                        {[
                          { id: 'all', label: 'Tất cả', count: requests.length },
                          { id: 'pending', label: 'Chờ duyệt', count: requests.filter(r => r.status === 'pending').length },
                          { id: 'approved', label: 'Đã duyệt', count: requests.filter(r => r.status === 'approved').length },
                          { id: 'rejected', label: 'Từ chối', count: requests.filter(r => r.status === 'rejected').length }
                        ].map(tab => (
                          <button
                            key={tab.id}
                            className={`sm-filter-tab ${requestFilter === tab.id ? 'active' : ''}`}
                            onClick={() => setRequestFilter(tab.id)}
                          >
                            {tab.label}
                            <span className="sm-filter-tab__count">{tab.count}</span>
                          </button>
                        ))}
                      </div>
                      <button className="sm-btn sm-btn--primary" onClick={() => setShowRequestModal(true)}>
                        <span className="sm-btn__icon">{Icons.plus}</span>
                        Tạo yêu cầu
                      </button>
                    </div>

                    <div className="sm-request-flow-hint">
                      <span className="sm-request-flow-hint__icon">{Icons.alert}</span>
                      <p>
                        Khi bấm <strong>Duyệt</strong>, yêu cầu chuyển sang trạng thái <strong>Đã duyệt</strong> và được lưu thời gian xử lý.
                        Khi bấm <strong>Từ chối</strong>, trạng thái đổi thành <strong>Từ chối</strong>. Mọi thao tác đều được ghi nhận nhật ký hệ thống.
                      </p>
                    </div>

                    <div className="sm-requests-list">
                      {filteredRequests.map(req => (
                        <div key={req.id} className={`sm-request-card sm-request-card--${req.status}`}>
                          <div className="sm-request-card__header">
                            <span className={`sm-request-type sm-request-type--${req.type}`}>
                              {req.type === 'transfer' && 'Điều chuyển'}
                              {req.type === 'leave' && 'Nghỉ phép'}
                              {req.type === 'promotion' && 'Thăng cấp'}
                              {req.type === 'training' && 'Huấn luyện'}
                            </span>
                            <span className={`sm-badge sm-badge--${req.status === 'pending' ? 'warning' : req.status === 'approved' ? 'success' : 'danger'}`}>
                              {req.status === 'pending' && 'Chờ duyệt'}
                              {req.status === 'approved' && 'Đã duyệt'}
                              {req.status === 'rejected' && 'Từ chối'}
                            </span>
                          </div>
                          <div className="sm-request-card__body">
                            <h4>{req.soldier_name}</h4>
                            <p className="sm-request-card__unit">{req.from_unit}</p>
                            {req.type === 'transfer' && <p>Chuyển đến: <strong>{req.to_unit}</strong></p>}
                            {req.type === 'leave' && <p>Thời gian: <strong>{req.duration}</strong></p>}
                            {req.type === 'promotion' && <p>Thăng cấp: <strong>{req.current_rank} → {req.new_rank}</strong></p>}
                            {req.type === 'training' && <p>Loại: <strong>{req.training_type}</strong></p>}
                            <p className="sm-request-card__reason">{req.reason}</p>
                          </div>
                          <div className="sm-request-card__footer">
                            <div className="sm-request-card__meta">
                              <span className="sm-request-card__date">Tạo: {formatDate(req.created_at)}</span>
                              {req.status !== 'pending' && req.updated_at && (
                                <span className="sm-request-card__processed">
                                  Xử lý: {formatDate(req.updated_at)}
                                </span>
                              )}
                            </div>
                            {req.status === 'pending' && (
                              <div className="sm-request-card__actions">
                                <button 
                                  className="sm-btn sm-btn--success sm-btn--sm"
                                  onClick={async () => {
                                    try {
                                      const updated = await api.personnelRequests.updateStatus(req.request_id || req.id, 'approved');
                                      setRequests(prev => prev.map(r => (r.request_id || r.id) === (req.request_id || req.id) ? updated : r));
                                      await loadSoldiers();
                                      setSuccessMessage('Đã duyệt yêu cầu thành công!');
                                    } catch (err) {
                                      setSuccessMessage('');
                                      setError(err.message || 'Không thể duyệt yêu cầu');
                                    }
                                  }}
                                >
                                  <span className="sm-btn__icon">{Icons.check}</span>
                                  Duyệt
                                </button>
                                <button 
                                  className="sm-btn sm-btn--danger sm-btn--sm"
                                  onClick={async () => {
                                    try {
                                      const updated = await api.personnelRequests.updateStatus(req.request_id || req.id, 'rejected');
                                      setRequests(prev => prev.map(r => (r.request_id || r.id) === (req.request_id || req.id) ? updated : r));
                                      setSuccessMessage('Đã từ chối yêu cầu!');
                                    } catch (err) {
                                      setError(err.message || 'Không thể từ chối yêu cầu');
                                    }
                                  }}
                                >
                                  <span className="sm-btn__icon">{Icons.x}</span>
                                  Từ chối
                                </button>
                              </div>
                            )}
                            <button
                              className="sm-btn sm-btn--danger sm-btn--sm"
                              title="Xóa yêu cầu"
                              onClick={() => {
                                setConfirmAction({
                                  title: 'Xóa yêu cầu',
                                  message: `Bạn có chắc muốn xóa yêu cầu của ${req.soldier_name}?`,
                                  onConfirm: async () => {
                                    try {
                                      await api.personnelRequests.remove(req.request_id || req.id);
                                      setRequests(prev => prev.filter(r => (r.request_id || r.id) !== (req.request_id || req.id)));
                                      setSuccessMessage('Đã xóa yêu cầu!');
                                      setConfirmAction(null);
                                    } catch (err) {
                                      setError(err.message || 'Không thể xóa yêu cầu');
                                    }
                                  },
                                  onCancel: () => setConfirmAction(null)
                                });
                              }}
                            >
                              <span className="sm-btn__icon">{Icons.trash}</span>
                              Xóa
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {showRequestModal && (
                      <div className="sm-modal-overlay" onClick={() => setShowRequestModal(false)}>
                        <div className="sm-modal sm-modal--lg sm-modal--request-create" onClick={e => e.stopPropagation()}>
                          <div className="sm-modal__header">
                            <div className="sm-modal__header-icon sm-modal__header-icon--info">
                              {Icons.requests}
                            </div>
                            <div className="sm-modal__header-text">
                              <h3>Tạo yêu cầu quân nhân</h3>
                              <p>Điều chuyển, nghỉ phép, thăng cấp, cử đi huấn luyện...</p>
                            </div>
                            <button className="sm-modal__close" onClick={() => setShowRequestModal(false)}>{Icons.x}</button>
                          </div>
                          <form className="sm-modal__body" onSubmit={async (e) => {
                            e.preventDefault();
                            if (!newRequest.type) {
                              setError('Vui lòng chọn loại yêu cầu trước khi tạo.');
                              return;
                            }
                            try {
                              const created = await api.personnelRequests.create(newRequest);
                              setRequests(prev => [...prev, created]);
                              setNewRequest(REQUEST_FORM_INITIAL);
                              setShowRequestModal(false);
                              setSuccessMessage('Đã tạo yêu cầu thành công!');
                            } catch (err) {
                              setError(err.message || 'Không thể tạo yêu cầu');
                            }
                          }}>
                            <div className="sm-modal__form-section">
                              <div className="sm-modal__form-section-title">
                                <span className="sm-modal__form-section-icon">{Icons.requests}</span>
                                Loại yêu cầu
                              </div>
                              <div className="sm-request-type-selector">
                                {[
                                  { value: 'transfer', label: 'Điều chuyển', icon: Icons.refresh, color: 'info', desc: 'Chuyển đơn vị công tác' },
                                  { value: 'leave', label: 'Nghỉ phép', icon: Icons.calendar, color: 'warning', desc: 'Xin nghỉ phép có thời hạn' },
                                  { value: 'promotion', label: 'Thăng cấp', icon: Icons.award, color: 'success', desc: 'Đề xuất thăng cấp bậc' },
                                  { value: 'training', label: 'Huấn luyện', icon: Icons.training, color: 'info', desc: 'Cử đi huấn luyện' }
                                ].map(type => (
                                  <button
                                    key={type.value}
                                    type="button"
                                    className={`sm-request-type-btn sm-request-type-btn--${type.color} ${newRequest.type === type.value ? 'active' : ''}`}
                                    onClick={() => setNewRequest({...newRequest, type: type.value})}
                                  >
                                    <span className="sm-request-type-btn__icon">{type.icon}</span>
                                    <span className="sm-request-type-btn__label">{type.label}</span>
                                    <span className="sm-request-type-btn__desc">{type.desc}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="sm-modal__form-section">
                              <div className="sm-modal__form-section-title">
                                <span className="sm-modal__form-section-icon">{Icons.soldiers}</span>
                                Thông tin quân nhân
                              </div>
                              <div className="sm-modal__form-grid">
                                <div className="sm-modal__form-group">
                                  <label>Tên quân nhân <span className="required">*</span></label>
                                  <div className="sm-input-with-icon">
                                    <span className="sm-input-icon">{Icons.soldiers}</span>
                                    <input 
                                      type="text" 
                                      value={newRequest.soldier_name} 
                                      onChange={e => setNewRequest({...newRequest, soldier_name: e.target.value})} 
                                      placeholder="Nhập họ tên quân nhân..."
                                      required 
                                    />
                                  </div>
                                </div>
                                <div className="sm-modal__form-group">
                                  <label>Đơn vị hiện tại <span className="required">*</span></label>
                                  <select value={newRequest.from_unit} onChange={e => setNewRequest({...newRequest, from_unit: e.target.value})} required>
                                    <option value="">-- Chọn đơn vị --</option>
                                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                  </select>
                                </div>
                                {newRequest.type === 'transfer' && (
                                  <div className="sm-modal__form-group">
                                    <label>Đơn vị điều chuyển đến <span className="required">*</span></label>
                                    <select value={newRequest.to_unit} onChange={e => setNewRequest({...newRequest, to_unit: e.target.value})} required>
                                      <option value="">-- Chọn đơn vị đích --</option>
                                      {UNITS.filter(u => u !== newRequest.from_unit).map(u => <option key={u} value={u}>{u}</option>)}
                                    </select>
                                  </div>
                                )}
                                {newRequest.type === 'leave' && (
                                  <div className="sm-modal__form-group">
                                    <label>Thời gian nghỉ phép <span className="required">*</span></label>
                                    <select value={newRequest.duration || ''} onChange={e => setNewRequest({...newRequest, duration: e.target.value})} required>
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
                                {newRequest.type === 'promotion' && (
                                  <>
                                    <div className="sm-modal__form-group">
                                      <label>Cấp bậc hiện tại <span className="required">*</span></label>
                                      <select value={newRequest.current_rank || ''} onChange={e => setNewRequest({...newRequest, current_rank: e.target.value})} required>
                                        <option value="">-- Chọn cấp bậc --</option>
                                        {SELECT_OPTIONS.rank.map(r => <option key={r} value={r}>{r}</option>)}
                                      </select>
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Đề xuất thăng lên <span className="required">*</span></label>
                                      <select value={newRequest.new_rank || ''} onChange={e => setNewRequest({...newRequest, new_rank: e.target.value})} required>
                                        <option value="">-- Chọn cấp bậc mới --</option>
                                        {SELECT_OPTIONS.rank.map(r => <option key={r} value={r}>{r}</option>)}
                                      </select>
                                    </div>
                                  </>
                                )}
                                {newRequest.type === 'training' && (
                                  <div className="sm-modal__form-group">
                                    <label>Loại huấn luyện <span className="required">*</span></label>
                                    <select value={newRequest.training_type || ''} onChange={e => setNewRequest({...newRequest, training_type: e.target.value})} required>
                                      <option value="">-- Chọn loại huấn luyện --</option>
                                      {TRAINING_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="sm-modal__form-section">
                              <div className="sm-modal__form-section-title">
                                <span className="sm-modal__form-section-icon">{Icons.edit}</span>
                                Lý do yêu cầu
                              </div>
                              <div className="sm-modal__form-group sm-modal__form-group--full">
                                <label>Nội dung lý do <span className="required">*</span></label>
                                <textarea 
                                  value={newRequest.reason} 
                                  onChange={e => setNewRequest({...newRequest, reason: e.target.value})} 
                                  placeholder="Trình bày chi tiết lý do của yêu cầu..."
                                  required 
                                  rows={4} 
                                />
                              </div>
                            </div>

                            <div className="sm-modal__actions">
                              <button type="button" className="sm-btn sm-btn--ghost" onClick={() => setShowRequestModal(false)}>
                                Huỷ bỏ
                              </button>
                              <button type="submit" className="sm-btn sm-btn--primary">
                                <span className="sm-btn__icon">{Icons.plus}</span>
                                Tạo yêu cầu
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* CALENDAR SECTION */}
                {activeSection === 'calendar' && (
                  <div className="sm-section-content">
                    {/* Calendar Sub-tabs */}
                    <nav className="tl-subtabs">
                      <button className={`tl-subtab${calendarSubTab === 'events' ? ' tl-subtab--active' : ''}`} onClick={() => setCalendarSubTab('events')}>
                        <span className="tl-subtab__ico">{Icons.calendar}</span>
                        Lịch sự kiện
                      </button>
                      <button className={`tl-subtab${calendarSubTab === 'duty' ? ' tl-subtab--active' : ''}`} onClick={() => setCalendarSubTab('duty')}>
                        <span className="tl-subtab__ico">{Icons.shield}</span>
                        Lịch trực &amp; nhiệm vụ
                      </button>
                    </nav>

                    {calendarSubTab === 'events' && (
                    <div className="sm-calendar-shell">
                    <div className="sm-section-toolbar">
                      <div className="sm-calendar-nav">
                        <button
                          className="sm-btn sm-btn--ghost sm-calendar-nav__btn sm-calendar-nav__btn--prev"
                          onClick={() => setSelectedDate((prev) => {
                            const next = new Date(prev);
                            next.setMonth(next.getMonth() - 1);
                            return next;
                          })}
                          aria-label="Tháng trước"
                        >
                          <span className="sm-calendar-nav__chevron sm-calendar-nav__chevron--prev">{Icons.chevronRight}</span>
                          <span>Tháng trước</span>
                        </button>
                        <h3 className="sm-calendar-title" aria-live="polite">
                          {selectedDate.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
                        </h3>
                        <button
                          className="sm-btn sm-btn--ghost sm-calendar-nav__btn sm-calendar-nav__btn--next"
                          onClick={() => setSelectedDate((prev) => {
                            const next = new Date(prev);
                            next.setMonth(next.getMonth() + 1);
                            return next;
                          })}
                          aria-label="Tháng sau"
                        >
                          <span>Tháng sau</span>
                          <span className="sm-calendar-nav__chevron">{Icons.chevronRight}</span>
                        </button>
                      </div>
                      <button
                        className="sm-btn sm-btn--ghost sm-calendar-today-btn"
                        onClick={() => setSelectedDate(new Date())}
                        title="Quay về tháng hiện tại"
                      >
                        Hôm nay
                      </button>
                      <div className="sm-view-toggle">
                        <button 
                          className={`sm-btn sm-btn--sm ${calendarView === 'month' ? 'sm-btn--primary' : 'sm-btn--ghost'}`}
                          onClick={() => setCalendarView('month')}
                        >
                          Tháng
                        </button>
                        <button 
                          className={`sm-btn sm-btn--sm ${calendarView === 'list' ? 'sm-btn--primary' : 'sm-btn--ghost'}`}
                          onClick={() => setCalendarView('list')}
                        >
                          Danh sách
                        </button>
                      </div>
                      <button className="sm-btn sm-btn--primary" onClick={() => { setEditingEventId(null); setNewEvent(EVENT_FORM_INITIAL); setShowEventModal(true); }}>
                        <span className="sm-btn__icon">{Icons.plus}</span>
                        Thêm sự kiện
                      </button>
                    </div>

                    {calendarLoading ? (
                      <div className="sm-calendar-state">
                        <div className="sm-table-skeleton" />
                        <p>Đang tải dữ liệu lịch sự kiện...</p>
                      </div>
                    ) : calendarError ? (
                      <div className="sm-calendar-state sm-calendar-state--error">
                        <p>{calendarError}</p>
                        <button type="button" className="sm-btn sm-btn--ghost sm-btn--sm" onClick={loadCalendarEvents}>
                          Thử lại
                        </button>
                      </div>
                    ) : calendarView === 'month' ? (
                      <div className="sm-calendar">
                        <div className="sm-calendar__header">
                          {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(day => (
                            <div key={day} className="sm-calendar__day-name">{day}</div>
                          ))}
                        </div>
                        <div className="sm-calendar__grid">
                          {calendarDays.map((day, idx) => (
                            <div 
                              key={idx} 
                              className={`sm-calendar__day ${!day.isCurrentMonth ? 'sm-calendar__day--other' : ''} ${day.isToday ? 'sm-calendar__day--today' : ''}`}
                            >
                              <span className="sm-calendar__day-number">{day.date.getDate()}</span>
                              {day.events.length > 0 && (
                                <div className="sm-calendar__events">
                                  {day.events.slice(0, 2).map(event => (
                                    <div key={event.id} className={`sm-calendar__event sm-calendar__event--${event.type}`}>
                                      {event.title}
                                    </div>
                                  ))}
                                  {day.events.length > 2 && (
                                    <span className="sm-calendar__more">+{day.events.length - 2}</span>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="sm-events-list">
                        {!events.length ? (
                          <div className="sm-calendar-state">
                            <p>Chưa có sự kiện trong phạm vi hiện tại.</p>
                          </div>
                        ) : events.sort((a, b) => new Date(getEventStartDate(a) || 0) - new Date(getEventStartDate(b) || 0)).map(event => (
                          <div key={event.event_id || event.id} className={`sm-event-card sm-event-card--${event.type}`}>
                            <div className="sm-event-card__head">
                              <h4>{event.title || 'Sự kiện chưa đặt tên'}</h4>
                              <span className={`sm-badge sm-badge--${EVENT_TYPE_BADGE_MAP[event.type]?.tone || 'info'}`}>
                                {EVENT_TYPE_BADGE_MAP[event.type]?.label || event.type}
                              </span>
                            </div>
                            <div className="sm-event-card__body">
                              <div className="sm-event-card__date">
                                <span className="sm-event-card__day">{getEventStartDate(event) ? new Date(getEventStartDate(event)).getDate() : '—'}</span>
                                <span className="sm-event-card__month">{getEventStartDate(event) ? new Date(getEventStartDate(event)).toLocaleDateString('vi-VN', { month: 'long' }) : ''}</span>
                              </div>
                              <div className="sm-event-card__content">
                                <p><span className="sm-event-card__icon">{Icons.calendar}</span> {formatEventDateRange(event)}</p>
                                <p><span className="sm-event-card__icon">{Icons.clock}</span> {formatEventTimeRange(event)}</p>
                                <p><span className="sm-event-card__icon">{Icons.mapPin}</span> {event.location || 'Chưa cập nhật địa điểm'}</p>
                                <p><span className="sm-event-card__icon">{Icons.users}</span> {event.unit || 'Chưa chọn đơn vị'} ({event.participants || 0} người)</p>
                              </div>
                            </div>
                            <div className="sm-event-card__actions">
                              <button
                                className="sm-btn sm-btn--secondary sm-btn--sm sm-btn--detail"
                                title="Xem chi tiết sự kiện"
                                onClick={() => openEventDetailModal(event)}
                              >
                                <span className="sm-btn__icon">{Icons.eye}</span>
                                Chi tiết đầy đủ
                              </button>
                              <button
                                className="sm-btn sm-btn--ghost sm-btn--sm"
                                title="Sửa sự kiện"
                                onClick={() => {
                                  setEditingEventId(event.event_id || event.id);
                                  setNewEvent(eventToFormValue(event));
                                  setShowEventModal(true);
                                }}
                              >
                                <span className="sm-btn__icon">{Icons.edit}</span>
                                Sửa
                              </button>
                              <button
                                className="sm-btn sm-btn--danger sm-btn--sm"
                                title="Xóa sự kiện"
                                onClick={() => {
                                  setConfirmAction({
                                    title: 'Xác nhận xóa sự kiện',
                                    message: `Bạn có chắc muốn xóa sự kiện "${event.title}"? Hành động này không thể hoàn tác.`,
                                    onConfirm: async () => {
                                      try {
                                        await api.calendarEvents.remove(event.event_id || event.id);
                                        setEvents(prev => prev.filter(e => (e.event_id || e.id) !== (event.event_id || event.id)));
                                        setSuccessMessage('Đã xóa sự kiện!');
                                      } catch (err) {
                                        setError(err.message || 'Không thể xóa sự kiện');
                                      } finally {
                                        setConfirmAction(null);
                                      }
                                    },
                                    onCancel: () => setConfirmAction(null)
                                  });
                                }}
                              >
                                <span className="sm-btn__icon">{Icons.trash}</span>
                                Xóa
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {showEventModal && (
                      <div className="sm-modal-overlay" onClick={() => setShowEventModal(false)}>
                        <div className="sm-modal sm-modal--lg sm-modal--event-create" onClick={e => e.stopPropagation()}>
                          <div className="sm-modal__header">
                            <div className="sm-modal__header-icon">
                              {Icons.calendar}
                            </div>
                            <div className="sm-modal__header-text">
                              <h3>{editingEventId ? 'Cập nhật sự kiện' : 'Thêm sự kiện mới'}</h3>
                              <p>{editingEventId ? 'Chỉnh sửa lịch và thiết lập nghiệp vụ của sự kiện.' : 'Tạo lịch huấn luyện, họp, kiểm tra sức khỏe...'}</p>
                            </div>
                            <button className="sm-modal__close" onClick={() => setShowEventModal(false)}>{Icons.x}</button>
                          </div>
                          <form className="sm-modal__body" onSubmit={async (e) => {
                            e.preventDefault();
                            if (!newEvent.type) {
                              setError('Vui lòng chọn loại sự kiện trước khi thêm.');
                              return;
                            }
                            try {
                              const setupPayload = buildEventSetupPayload(newEvent);
                              const requestPayload = {
                                title: newEvent.title,
                                type: newEvent.type,
                                location: newEvent.location,
                                unit: newEvent.unit,
                                participants: parseInt(newEvent.participants) || 0,
                                start_date: newEvent.start_date,
                                end_date: newEvent.end_date || newEvent.start_date,
                                start_time: newEvent.start_time,
                                end_time: newEvent.end_time,
                                setup: setupPayload
                              };

                              if (editingEventId) {
                                const updated = await api.calendarEvents.update(editingEventId, requestPayload);
                                setEvents((prev) => prev.map((item) => (
                                  (item.event_id || item.id) === editingEventId ? updated : item
                                )));
                                setSuccessMessage('Đã cập nhật sự kiện thành công!');
                              } else {
                                const created = await api.calendarEvents.create(requestPayload);
                                setEvents(prev => [...prev, created]);
                                setSuccessMessage('Đã thêm sự kiện thành công!');
                              }
                              setNewEvent(EVENT_FORM_INITIAL);
                              setEditingEventId(null);
                              setShowEventModal(false);
                            } catch (err) {
                              setError(err.message || (editingEventId ? 'Không thể cập nhật sự kiện' : 'Không thể tạo sự kiện'));
                            }
                          }}>
                            <div className="sm-modal__form-section">
                              <div className="sm-modal__form-section-title">
                                <span className="sm-modal__form-section-icon">{Icons.edit}</span>
                                Thông tin cơ bản
                              </div>
                              <div className="sm-modal__form-grid">
                                <div className="sm-modal__form-group sm-modal__form-group--full">
                                  <label>Tiêu đề sự kiện <span className="required">*</span></label>
                                  <input 
                                    type="text" 
                                    value={newEvent.title} 
                                    onChange={e => setNewEvent({...newEvent, title: e.target.value})} 
                                    placeholder="VD: Diễn tập tổng hợp, Khám sức khỏe định kỳ..."
                                    required 
                                  />
                                </div>
                                <div className="sm-modal__form-group sm-modal__form-group--full">
                                  <label>Loại sự kiện <span className="required">*</span></label>
                                  <div className="sm-event-type-selector">
                                    {[
                                      { value: 'training', label: 'Huấn luyện', icon: Icons.training, color: 'warning' },
                                      { value: 'health', label: 'Y tế', icon: Icons.fitness, color: 'success' },
                                      { value: 'meeting', label: 'Họp', icon: Icons.users, color: 'info' },
                                      { value: 'competition', label: 'Thi đua', icon: Icons.award, color: 'info' }
                                    ].map(type => (
                                      <button
                                        key={type.value}
                                        type="button"
                                        className={`sm-event-type-btn sm-event-type-btn--${type.color} ${newEvent.type === type.value ? 'active' : ''}`}
                                        onClick={() => setNewEvent({...newEvent, type: type.value})}
                                      >
                                        <span className="sm-event-type-btn__icon">{type.icon}</span>
                                        <span>{type.label}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="sm-modal__form-section">
                              <div className="sm-modal__form-section-title">
                                <span className="sm-modal__form-section-icon">{Icons.clock}</span>
                                Khung thời gian & Địa điểm
                              </div>
                              <div className="sm-modal__form-grid">
                                <div className="sm-modal__form-group">
                                  <label>Ngày bắt đầu <span className="required">*</span></label>
                                  <ViDatePicker 
                                    value={newEvent.start_date} 
                                    onChange={e => setNewEvent({...newEvent, start_date: e.target.value})} 
                                    required 
                                  />
                                </div>
                                <div className="sm-modal__form-group">
                                  <label>Ngày kết thúc <span className="required">*</span></label>
                                  <ViDatePicker 
                                    value={newEvent.end_date || newEvent.start_date} 
                                    onChange={e => setNewEvent({...newEvent, end_date: e.target.value})} 
                                    required 
                                  />
                                </div>
                                <div className="sm-modal__form-group">
                                  <label>Giờ bắt đầu <span className="required">*</span></label>
                                  <input 
                                    type="time" 
                                    value={newEvent.start_time} 
                                    onChange={e => setNewEvent({...newEvent, start_time: e.target.value})} 
                                    required 
                                  />
                                </div>
                                <div className="sm-modal__form-group">
                                  <label>Giờ kết thúc <span className="required">*</span></label>
                                  <input 
                                    type="time" 
                                    value={newEvent.end_time} 
                                    onChange={e => setNewEvent({...newEvent, end_time: e.target.value})} 
                                    required 
                                  />
                                </div>
                                <div className="sm-modal__form-group sm-modal__form-group--full">
                                  <label>Địa điểm <span className="required">*</span></label>
                                  <div className="sm-input-with-icon">
                                    <span className="sm-input-icon">{Icons.mapPin}</span>
                                    <input 
                                      type="text" 
                                      value={newEvent.location} 
                                      onChange={e => setNewEvent({...newEvent, location: e.target.value})} 
                                      placeholder="VD: Trường bắn Miếu Môn, Thao trường A..."
                                      required 
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="sm-modal__form-section">
                              <div className="sm-modal__form-section-title">
                                <span className="sm-modal__form-section-icon">{Icons.edit}</span>
                                Thiết lập nghiệp vụ theo loại sự kiện
                              </div>
                              <div className="sm-modal__form-grid">
                                {newEvent.type === 'training' && (
                                  <>
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Mục tiêu huấn luyện</label>
                                      <textarea
                                        rows={3}
                                        value={newEvent.setup.objective}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, objective: e.target.value } })}
                                        placeholder="VD: Rèn kỹ năng hiệp đồng đội hình, xử lý tình huống khẩn cấp..."
                                      />
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Yêu cầu điểm danh</label>
                                      <select
                                        value={newEvent.setup.requires_checkin ? 'yes' : 'no'}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, requires_checkin: e.target.value === 'yes' } })}
                                      >
                                        <option value="yes">Có</option>
                                        <option value="no">Không</option>
                                      </select>
                                    </div>
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Vật dụng bắt buộc (cách nhau bằng dấu phẩy)</label>
                                      <input
                                        type="text"
                                        value={newEvent.setup.required_items}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, required_items: e.target.value } })}
                                        placeholder="VD: Sổ tay, bộ đàm, giày chiến thuật"
                                      />
                                    </div>
                                  </>
                                )}

                                {newEvent.type === 'health' && (
                                  <>
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Phạm vi khám / kiểm tra</label>
                                      <textarea
                                        rows={3}
                                        value={newEvent.setup.screening_scope}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, screening_scope: e.target.value } })}
                                        placeholder="VD: Khám tổng quát, đo huyết áp, thị lực, xét nghiệm máu..."
                                      />
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Yêu cầu khai báo triệu chứng</label>
                                      <select
                                        value={newEvent.setup.requires_symptom_form ? 'yes' : 'no'}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, requires_symptom_form: e.target.value === 'yes' } })}
                                      >
                                        <option value="yes">Có</option>
                                        <option value="no">Không</option>
                                      </select>
                                    </div>
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Giấy tờ yêu cầu (dấu phẩy)</label>
                                      <input
                                        type="text"
                                        value={newEvent.setup.required_documents}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, required_documents: e.target.value } })}
                                        placeholder="VD: CCCD, sổ khám bệnh, kết quả xét nghiệm gần nhất"
                                      />
                                    </div>
                                  </>
                                )}

                                {newEvent.type === 'meeting' && (
                                  <>
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Nội dung cuộc họp</label>
                                      <textarea
                                        rows={3}
                                        value={newEvent.setup.agenda}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, agenda: e.target.value } })}
                                        placeholder="VD: Tình hình quân số, kế hoạch tuần, phân công nhiệm vụ trọng tâm..."
                                      />
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Hạn xác nhận tham dự</label>
                                      <ViDatePicker
                                        value={newEvent.setup.confirm_deadline}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, confirm_deadline: e.target.value } })}
                                      />
                                    </div>
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Tài liệu cần đọc trước (dấu phẩy)</label>
                                      <input
                                        type="text"
                                        value={newEvent.setup.materials}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, materials: e.target.value } })}
                                        placeholder="VD: Báo cáo tuần, kế hoạch huấn luyện tháng"
                                      />
                                    </div>
                                  </>
                                )}

                                {newEvent.type === 'competition' && (
                                  <>
                                    <div className="sm-modal__form-group">
                                      <label>Thể thức thi đua</label>
                                      <input
                                        type="text"
                                        value={newEvent.setup.format}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, format: e.target.value } })}
                                        placeholder="VD: Cá nhân / đồng đội / vòng loại"
                                      />
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Hạn đăng ký</label>
                                      <ViDatePicker
                                        value={newEvent.setup.registration_deadline}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, registration_deadline: e.target.value } })}
                                      />
                                    </div>
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Quy tắc chấm điểm</label>
                                      <textarea
                                        rows={3}
                                        value={newEvent.setup.scoring_rule}
                                        onChange={e => setNewEvent({ ...newEvent, setup: { ...newEvent.setup, scoring_rule: e.target.value } })}
                                        placeholder="VD: 40% thể lực, 40% kỹ thuật, 20% kỷ luật"
                                      />
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="sm-modal__form-section">
                              <div className="sm-modal__form-section-title">
                                <span className="sm-modal__form-section-icon">{Icons.users}</span>
                                Đơn vị tham gia
                              </div>
                              <div className="sm-modal__form-grid">
                                <div className="sm-modal__form-group">
                                  <label>Đơn vị</label>
                                  <select 
                                    value={newEvent.unit} 
                                    onChange={e => setNewEvent({...newEvent, unit: e.target.value})}
                                  >
                                    <option value="">-- Chọn đơn vị --</option>
                                    <option value="Toàn đơn vị">Toàn đơn vị</option>
                                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                  </select>
                                </div>
                                <div className="sm-modal__form-group">
                                  <label>Số người tham gia (dự kiến)</label>
                                  <div className="sm-input-with-icon">
                                    <span className="sm-input-icon">{Icons.users}</span>
                                    <input 
                                      type="number" 
                                      value={newEvent.participants} 
                                      onChange={e => setNewEvent({...newEvent, participants: e.target.value})} 
                                      placeholder="VD: 50"
                                      min="1"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="sm-modal__actions">
                              <button type="button" className="sm-btn sm-btn--ghost" onClick={() => setShowEventModal(false)}>
                                Huỷ bỏ
                              </button>
                              <button type="submit" className="sm-btn sm-btn--primary">
                                <span className="sm-btn__icon">{editingEventId ? Icons.check : Icons.plus}</span>
                                {editingEventId ? 'Lưu cập nhật' : 'Thêm sự kiện'}
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    )}

                    {eventDetailModal.open && (
                      <div className="sm-modal-overlay" onClick={closeEventDetailModal}>
                        <div className="sm-modal sm-modal--lg sm-modal--event-detail" onClick={(e) => e.stopPropagation()}>
                          <div className="sm-modal__header">
                            <div className="sm-modal__header-icon">{Icons.calendar}</div>
                            <div className="sm-modal__header-text">
                              <h3>Chi tiết sự kiện</h3>
                              <p>Toàn bộ thông tin đã tạo, trạng thái xác nhận và lịch sử xử lý</p>
                            </div>
                            <button className="sm-modal__close" onClick={closeEventDetailModal}>{Icons.x}</button>
                          </div>
                          <div className="sm-modal__body">
                            {eventDetailModal.loading ? (
                              <div className="sm-loading"><div className="sm-loading__spinner" /></div>
                            ) : eventDetailModal.event ? (
                              <>
                                <div className="sm-modal__form-section sm-event-detail__section">
                                  <div className="sm-modal__form-section-title">
                                    <span className="sm-modal__form-section-icon">{Icons.info}</span>
                                    Tổng quan sự kiện
                                  </div>
                                  <div className="sm-modal__form-grid">
                                    <div className="sm-modal__form-group sm-modal__form-group--full">
                                      <label>Tiêu đề</label>
                                      <p>{normalizeEventDisplayText(eventDetailModal.event.title) || '—'}</p>
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Loại sự kiện</label>
                                      <p>{EVENT_TYPE_BADGE_MAP[eventDetailModal.event.type]?.label || eventDetailModal.event.type || '—'}</p>
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Số người tham gia</label>
                                      <p>{eventDetailModal.event.participants || 0} người</p>
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Ngày</label>
                                      <p>{formatEventDateRange(eventDetailModal.event)}</p>
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Giờ</label>
                                      <p>{formatEventTimeRange(eventDetailModal.event)}</p>
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Đơn vị</label>
                                      <p>{normalizeEventDisplayText(eventDetailModal.event.unit) || '—'}</p>
                                    </div>
                                    <div className="sm-modal__form-group">
                                      <label>Địa điểm</label>
                                      <p>{normalizeEventDisplayText(eventDetailModal.event.location) || '—'}</p>
                                    </div>
                                  </div>
                                </div>

                                <div className="sm-modal__form-section sm-event-detail__section">
                                  <div className="sm-modal__form-section-title">
                                    <span className="sm-modal__form-section-icon">{Icons.settings}</span>
                                    Thiết lập nghiệp vụ
                                  </div>
                                  <div className="sm-modal__form-grid">
                                    {buildEventSetupDetails(eventDetailModal.event).length > 0 ? (
                                      buildEventSetupDetails(eventDetailModal.event).map((item) => (
                                        <div key={item.label} className="sm-modal__form-group">
                                          <label>{item.label}</label>
                                          <p>{normalizeEventDisplayText(item.value) || '—'}</p>
                                        </div>
                                      ))
                                    ) : (
                                      <div className="sm-modal__form-group sm-modal__form-group--full">
                                        <p>Chưa có thiết lập nghiệp vụ cho sự kiện này.</p>
                                      </div>
                                    )}
                                    {(eventDetailModal.event.description || eventDetailModal.event.note) && (
                                      <div className="sm-modal__form-group sm-modal__form-group--full">
                                        <label>Mô tả / ghi chú bổ sung</label>
                                        <p>{normalizeEventDisplayText(eventDetailModal.event.description || eventDetailModal.event.note)}</p>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="sm-modal__form-section sm-event-detail__section">
                                  <div className="sm-modal__form-section-title">
                                    <span className="sm-modal__form-section-icon">{Icons.users}</span>
                                    Xác nhận từ quân nhân
                                  </div>
                                  <p style={{ marginBottom: 10 }}>
                                    Tổng: {eventDetailModal.event.interaction_summary?.total || 0} ·
                                    Chờ xử lý: {eventDetailModal.event.interaction_pending_count || 0}
                                  </p>
                                  {Array.isArray(eventDetailModal.event.interactions) && eventDetailModal.event.interactions.length > 0 ? (
                                    <div style={{ overflowX: 'auto' }}>
                                      <table className="sm-table" style={{ minWidth: 860 }}>
                                        <thead>
                                          <tr>
                                            <th>Quân nhân</th>
                                            <th>Xác nhận</th>
                                            <th>Ghi chú</th>
                                            <th>Thời điểm</th>
                                            <th>Trạng thái</th>
                                            <th>Xử lý</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {eventDetailModal.event.interactions
                                            .slice()
                                            .sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0))
                                            .map((item) => (
                                              <tr key={item.interaction_id}>
                                                <td>{item.soldier_name || item.soldier_id || '—'}</td>
                                                <td>{formatEventInteractionAction(item.action)}</td>
                                                <td>{normalizeEventDisplayText(item.note) || '—'}</td>
                                                <td>{item.updated_at ? new Date(item.updated_at).toLocaleString('vi-VN') : '—'}</td>
                                                <td>
                                                  <span className={`sm-badge sm-badge--${item.status === 'processed' ? 'success' : 'warning'}`}>
                                                    {item.status === 'processed' ? 'Đã xử lý' : 'Chờ xử lý'}
                                                  </span>
                                                </td>
                                                <td>
                                                  {item.status !== 'processed' ? (
                                                    <button
                                                      type="button"
                                                      className="sm-btn sm-btn--primary sm-btn--sm"
                                                      disabled={processingInteractionId === item.interaction_id}
                                                      onClick={() => handleProcessEventInteraction(eventDetailModal.event.event_id || eventDetailModal.event.id, item.interaction_id)}
                                                    >
                                                      {processingInteractionId === item.interaction_id ? 'Đang xử lý...' : 'Đánh dấu xử lý'}
                                                    </button>
                                                  ) : (
                                                    <small>{item.processed_at ? `Bởi ${formatEventRoleLabel(item.processed_by_role)} lúc ${new Date(item.processed_at).toLocaleString('vi-VN')}` : '—'}</small>
                                                  )}
                                                </td>
                                              </tr>
                                            ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  ) : (
                                    <p>Chưa có xác nhận nào từ /app cho sự kiện này.</p>
                                  )}
                                </div>

                                <div className="sm-modal__actions">
                                  <button type="button" className="sm-btn sm-btn--ghost" onClick={closeEventDetailModal}>Đóng</button>
                                </div>
                              </>
                            ) : (
                              <p>Không có dữ liệu chi tiết sự kiện.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                    </div>
                    )}

                    {/* DUTY SCHEDULE SUB-TAB */}
                    {calendarSubTab === 'duty' && (
                      <div className="tl-duty">
                        {/* Duty Header with dynamic month */}
                        <div className="tl-duty__header">
                          <div className="tl-duty__title-group">
                            <div className="tl-duty__icon-box">{Icons.shield}</div>
                            <div>
                              <h3 className="tl-duty__title">Lịch trực &amp; Nhiệm vụ — {timelineMonthDisplay}</h3>
                              <p className="tl-duty__sub">Quản lý ca trực, nhiệm vụ đặc biệt và phân công · Dữ liệu tự động cập nhật theo tháng/năm</p>
                            </div>
                          </div>
                          <div className="tl-duty__header-right">
                            {/* Role badge */}
                            <div className={`tl-role-badge tl-role-badge--${currentRoleConfig.badge}`}>
                              <span className="tl-role-badge__icon">{userRole === 'operator' ? Icons.soldiers : userRole === 'system_admin' ? Icons.settings : Icons.shield}</span>
                              <span className="tl-role-badge__label">{currentRoleConfig.label}</span>
                            </div>
                            <div className="tl-duty__actions">
                              <div className="tl-duty__month-nav">
                                <button className="sm-btn sm-btn--ghost sm-btn--sm" type="button" onClick={() => setTimelineMonth((prev) => shiftMonthValue(prev, -1))} title="Tháng trước">
                                  &lsaquo;
                                </button>
                                <ViMonthPicker
                                  className="tl-duty__month-control"
                                  value={timelineMonth}
                                  onChange={e => setTimelineMonth(e.target.value)}
                                />
                                <button className="sm-btn sm-btn--ghost sm-btn--sm" type="button" onClick={() => setTimelineMonth((prev) => shiftMonthValue(prev, 1))} title="Tháng sau">
                                  &rsaquo;
                                </button>
                                {timelineMonth !== currentTimelineMonth && (
                                  <button className="sm-btn sm-btn--ghost sm-btn--sm tl-duty__month-current" type="button" onClick={() => setTimelineMonth(currentTimelineMonth)}>
                                    Tháng hiện tại
                                  </button>
                                )}
                              </div>
                              {currentRoleConfig.canEdit && (
                                <button className={`sm-btn sm-btn--sm ${isMonthLocked ? 'sm-btn--danger' : 'sm-btn--ghost'}`} onClick={toggleLockMonth} title={isMonthLocked ? 'Mở khóa tháng này' : 'Chốt/Khóa tháng này'}>
                                  <span className="sm-btn__icon">
                                    {isMonthLocked ? (
                                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                    ) : (
                                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>
                                    )}
                                  </span>
                                  {isMonthLocked ? 'Mở khóa' : 'Chốt tháng'}
                                </button>
                              )}
                              <button className="sm-btn sm-btn--ghost sm-btn--sm" onClick={handleExportDutySchedule} disabled={!filteredDutyRecords.length}>
                                <span className="sm-btn__icon">{Icons.download}</span>
                                Xuất Excel
                              </button>
                              {currentRoleConfig.canCreate && !isMonthLocked && (
                                <button className="sm-btn sm-btn--ghost sm-btn--sm" onClick={() => {
                                  const weekStart = formatDateInput(getWeekStart(timelineMonth ? `${timelineMonth}-01` : attendanceDate));
                                  setWeeklyScheduleMode('duty');
                                    setWeeklyDutyForm(createWeeklyScheduleForm(weekStart, 'duty'));
                                  setShowWeeklyDutyModal(true);
                                }}>
                                  <span className="sm-btn__icon">{Icons.calendar}</span>
                                  Tạo lịch tuần
                                </button>
                              )}
                              {currentRoleConfig.canCreate && !isMonthLocked && (
                                <button className="sm-btn sm-btn--primary sm-btn--sm" onClick={() => { setEditingDuty(null); setDutyForm({ soldier_id: '', date: '', type: 'TRUC_BAN', shift: 'Sáng', start_time: '', end_time: '', note: '' }); setShowDutyModal(true); }}>
                                  <span className="sm-btn__icon">{Icons.plus}</span>
                                  Thêm lịch trực
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Lock Banner */}
                        {isMonthLocked && (
                          <div className="tl-duty__lock-banner">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                            <span>Tháng <strong>{timelineMonthDisplay}</strong> đã được chốt. Không thể thêm/sửa/xóa lịch trực. Nhấn "Mở khóa" để chỉnh sửa lại.</span>
                          </div>
                        )}

                        {/* Warning Alerts */}
                        {(() => {
                          const monthRecords = dutyRecords.filter(d => d.date?.startsWith(timelineMonth));
                          const warnings = [];
                          // Check soldiers with too many consecutive duty days
                          const soldierDays = {};
                          monthRecords.forEach(d => {
                            if (!soldierDays[d.soldier_id]) soldierDays[d.soldier_id] = { name: d.soldier_name, dates: [] };
                            soldierDays[d.soldier_id].dates.push(d.date);
                          });
                          Object.values(soldierDays).forEach(({ name, dates }) => {
                            const sorted = dates.sort();
                            let consecutive = 1, maxConsec = 1;
                            for (let i = 1; i < sorted.length; i++) {
                              const prev = new Date(sorted[i-1] + 'T00:00');
                              const curr = new Date(sorted[i] + 'T00:00');
                              if ((curr - prev) === 86400000) { consecutive++; maxConsec = Math.max(maxConsec, consecutive); }
                              else consecutive = 1;
                            }
                            if (maxConsec >= 5) warnings.push({ type: 'warning', text: `${name} trực ${maxConsec} ngày liên tiếp (khuyến nghị ≤ 4 ngày)` });
                          });
                          // Check soldiers absent too many days
                          Object.values(soldierDays).forEach(({ name, dates }) => {
                            const absentDays = monthRecords.filter(d => d.soldier_name === name && d.status === 'VANG').length;
                            if (absentDays >= 3) warnings.push({ type: 'danger', text: `${name} vắng ${absentDays} ngày trong tháng (≥ 3 ngày)` });
                          });
                          // Check units with low coverage
                          const unitCoverage = {};
                          monthRecords.forEach(d => { unitCoverage[d.unit] = (unitCoverage[d.unit] || 0) + 1; });
                          availableUnits.forEach(u => {
                            const unitSize = soldiers.filter(s => s.unit === u).length;
                            if (unitSize > 0 && (!unitCoverage[u] || unitCoverage[u] < unitSize * 0.3)) {
                              warnings.push({ type: 'warning', text: `Đơn vị "${u}" thiếu phân công (${unitCoverage[u] || 0} lịch / ${unitSize} quân nhân)` });
                            }
                          });
                          if (!warnings.length) return null;
                          return (
                            <div className="fm-alerts">
                              {warnings.map((w, i) => (
                                <div key={i} className={`fm-alert fm-alert--${w.type}`}>
                                  <span className="fm-alert__icon">{w.type === 'danger' ? Icons.alert : Icons.clock}</span>
                                  <span>{w.text}</span>
                                </div>
                              ))}
                            </div>
                          );
                        })()}

                        {/* Payroll Linkage Summary */}
                        <div className="tl-duty__payroll-link">
                          <div className="tl-duty__payroll-title">
                            <span>{Icons.activity}</span>
                            <strong>Tổng hợp kết quả thực tế — {timelineMonthDisplay}</strong>
                            <span className="tl-duty__payroll-hint">(Dữ liệu liên kết module Tính lương)</span>
                          </div>
                          <div className="tl-duty__payroll-grid">
                            <div className="tl-pstat">
                              <span className="tl-pstat__value">{dutyPayrollStats.totalDays}</span>
                              <span className="tl-pstat__label">Tổng bản ghi</span>
                            </div>
                            <div className="tl-pstat tl-pstat--success">
                              <span className="tl-pstat__value">{dutyPayrollStats.completedDays}</span>
                              <span className="tl-pstat__label">Hoàn thành</span>
                            </div>
                            <div className="tl-pstat tl-pstat--danger">
                              <span className="tl-pstat__value">{dutyPayrollStats.absentDays}</span>
                              <span className="tl-pstat__label">Vắng mặt</span>
                            </div>
                            <div className="tl-pstat tl-pstat--warning">
                              <span className="tl-pstat__value">{dutyPayrollStats.leaveDays}</span>
                              <span className="tl-pstat__label">Nghỉ phép</span>
                            </div>
                            <div className="tl-pstat tl-pstat--info">
                              <span className="tl-pstat__value">{dutyPayrollStats.trucCount}</span>
                              <span className="tl-pstat__label">Ca trực</span>
                            </div>
                            <div className="tl-pstat tl-pstat--purple">
                              <span className="tl-pstat__value">{dutyPayrollStats.specialMissions}</span>
                              <span className="tl-pstat__label">NV đặc biệt</span>
                            </div>
                            <div className="tl-pstat">
                              <span className="tl-pstat__value">{dutyPayrollStats.soldiersInvolved}</span>
                              <span className="tl-pstat__label">Quân nhân có lịch (tháng lọc)</span>
                            </div>
                            <div className="tl-pstat tl-pstat--info">
                              <span className="tl-pstat__value">{soldiers.length}</span>
                              <span className="tl-pstat__label">Tổng quân nhân</span>
                            </div>
                          </div>
                          <p className="tl-duty__payroll-formula">
                            Lương = Lương theo hệ số + PC chức vụ + PC thâm niên + Σ(Loại nhiệm vụ hoàn thành × đơn giá).
                            Trực ban: {effectiveTaskAllowance.TRUC_BAN.toLocaleString('vi-VN')}₫ · Trực đoàn: {effectiveTaskAllowance.TRUC_DOAN.toLocaleString('vi-VN')}₫ · Công tác: {effectiveTaskAllowance.CONG_TAC.toLocaleString('vi-VN')}₫ · Huấn luyện: {effectiveTaskAllowance.HUAN_LUYEN.toLocaleString('vi-VN')}₫ · NV đặc biệt: {effectiveTaskAllowance.NHIEM_VU_DAC_BIET.toLocaleString('vi-VN')}₫
                          </p>
                        </div>

                        {/* Stats chips */}
                        <div className="tl-duty__chips">
                          <span className="tl-chip">Tổng: <strong>{filteredDutyRecords.length}</strong></span>
                          {Object.entries(DUTY_TYPES).map(([k, v]) => {
                            const count = filteredDutyRecords.filter(d => d.type === k).length;
                            return count > 0 ? (
                              <span key={k} className="tl-chip" style={{ background: v.bg, color: v.color }}>
                                {v.label}: <strong>{count}</strong>
                              </span>
                            ) : null;
                          })}
                        </div>

                        {/* Duty Table — Grouped by Soldier */}
                        {filteredDutyRecords.length > 0 ? (
                          <div className="tl-duty__table-wrap">
                            {(() => {
                              // Group records by soldier
                              const sorted = [...filteredDutyRecords].sort((a, b) => a.date?.localeCompare(b.date));
                              const groups = new Map();
                              sorted.forEach(duty => {
                                const key = duty.soldier_id || duty.soldier_name;
                                if (!groups.has(key)) groups.set(key, { name: duty.soldier_name, rank: duty.rank, unit: duty.unit, items: [] });
                                groups.get(key).items.push(duty);
                              });
                              const allExpanded = dutyExpandedSoldiers.size >= groups.size && groups.size > 0;
                              return (
                                <>
                                  <div className="tl-duty__group-toolbar">
                                    <div className="tl-duty__group-left">
                                      <button className="tl-duty__group-toggle-all" onClick={() => {
                                        if (allExpanded) { setDutyExpandedSoldiers(new Set()); }
                                        else { setDutyExpandedSoldiers(new Set(groups.keys())); }
                                      }}>
                                        {allExpanded ? '▾ Thu gọn tất cả' : '▸ Mở rộng tất cả'}
                                      </button>
                                      <span className="tl-duty__group-count">{groups.size}/{soldiers.length} quân nhân có lịch</span>
                                    </div>
                                    <button
                                      className="tl-duty__filter-toggle"
                                      onClick={() => setShowTimelineFilters((prev) => !prev)}
                                      type="button"
                                    >
                                      {Icons.filter} {showTimelineFilters ? 'Ẩn bộ lọc' : 'Bộ lọc'}
                                    </button>
                                  </div>

                                  {showTimelineFilters && (
                                    <div className="tl-duty__filters">
                                      <div className="tl-duty__filter-group">
                                        <label>Tháng/Năm</label>
                                        <ViMonthPicker
                                          className="tl-duty__month-input"
                                          value={timelineMonth}
                                          onChange={e => setTimelineMonth(e.target.value)}
                                        />
                                      </div>
                                      <div className="tl-duty__filter-group">
                                        <label>Đơn vị</label>
                                        <select value={timelineFilterUnit} onChange={e => setTimelineFilterUnit(e.target.value)}>
                                          <option value="">Tất cả đơn vị</option>
                                          {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                        </select>
                                      </div>
                                      <div className="tl-duty__filter-group">
                                        <label>Chức vụ</label>
                                        <select value={timelineFilterPosition} onChange={e => setTimelineFilterPosition(e.target.value)}>
                                          <option value="">Tất cả chức vụ</option>
                                          {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                      </div>
                                      <div className="tl-duty__filter-group">
                                        <label>Loại nhiệm vụ</label>
                                        <select value={timelineFilterType} onChange={e => setTimelineFilterType(e.target.value)}>
                                          <option value="">Tất cả loại</option>
                                          {Object.entries(DUTY_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                                        </select>
                                      </div>
                                      <div className="tl-duty__filter-group">
                                        <label>Trạng thái</label>
                                        <select value={timelineFilterStatus} onChange={e => setTimelineFilterStatus(e.target.value)}>
                                          <option value="">Tất cả</option>
                                          {Object.entries(DUTY_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                                        </select>
                                      </div>
                                      {(timelineFilterUnit || timelineFilterType || timelineFilterStatus || timelineFilterPosition) && (
                                        <button className="tl-duty__clear-filter" onClick={() => { setTimelineFilterUnit(''); setTimelineFilterType(''); setTimelineFilterStatus(''); setTimelineFilterPosition(''); }}>
                                          {Icons.trash}
                                          Xoá bộ lọc
                                        </button>
                                      )}
                                    </div>
                                  )}

                                  <div className="tl-duty__search">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                      <circle cx="11" cy="11" r="8" />
                                      <path d="m21 21-4.35-4.35" />
                                    </svg>
                                    <input
                                      type="text"
                                      value={timelineSearch}
                                      onChange={(e) => setTimelineSearch(e.target.value)}
                                      placeholder="Tìm theo tên quân nhân, cấp bậc, đơn vị, loại nhiệm vụ..."
                                    />
                                    {timelineSearch && (
                                      <button type="button" className="tl-duty__search-clear" onClick={() => setTimelineSearch('')}>
                                        ×
                                      </button>
                                    )}
                                  </div>

                                  {[...groups.entries()].map(([soldierId, group], soldierIndex) => {
                                    const isOpen = dutyExpandedSoldiers.has(soldierId);
                                    const dutyTypes = {};
                                    group.items.forEach(d => { dutyTypes[d.type] = (dutyTypes[d.type] || 0) + 1; });
                                    return (
                                      <div key={soldierId} className={`tl-duty__soldier-group ${isOpen ? 'tl-duty__soldier-group--open' : ''}`}>
                                        <div className="tl-duty__soldier-header" onClick={() => {
                                          setDutyExpandedSoldiers(prev => {
                                            const next = new Set(prev);
                                            if (next.has(soldierId)) next.delete(soldierId); else next.add(soldierId);
                                            return next;
                                          });
                                        }}>
                                          <span className="tl-duty__soldier-arrow">{isOpen ? '▾' : '▸'}</span>
                                          <span className="tl-duty__soldier-index">{soldierIndex + 1}</span>
                                          <span className="tl-duty__soldier-avatar">{(group.name || '?')[0]}</span>
                                          <div className="tl-duty__soldier-info">
                                            <strong>{group.name}</strong>
                                            <small>{group.rank} • {group.unit}</small>
                                          </div>
                                          <div className="tl-duty__soldier-chips">
                                            {Object.entries(dutyTypes).map(([type, count]) => {
                                              const ti = DUTY_TYPES[type] || {};
                                              return <span key={type} className="tl-chip tl-chip--sm" style={{background: ti.bg, color: ti.color}}>{ti.label}: {count}</span>;
                                            })}
                                          </div>
                                          <span className="tl-duty__soldier-total">{group.items.length} bản ghi</span>
                                        </div>
                                        {isOpen && (
                                          <table className="tl-duty__table">
                                            <thead>
                                              <tr>
                                                <th>Ngày</th>
                                                <th>Loại nhiệm vụ</th>
                                                <th>Ca</th>
                                                <th>Trạng thái</th>
                                                <th>Ghi chú</th>
                                                <th style={{width: '120px'}}>Thao tác</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {group.items.map(duty => {
                                                const typeInfo = DUTY_TYPES[duty.type] || {};
                                                const statusInfo = DUTY_STATUSES[duty.status] || {};
                                                return (
                                                  <tr key={duty.id}>
                                                    <td className="tl-duty__date-cell">
                                                      <strong>{duty.date ? new Date(duty.date + 'T00:00').toLocaleDateString('vi-VN', {day:'2-digit',month:'2-digit'}) : '--'}</strong>
                                                      <small>{duty.date ? new Date(duty.date + 'T00:00').toLocaleDateString('vi-VN', {weekday:'short'}) : ''}</small>
                                                    </td>
                                                    <td>
                                                      <span className="tl-type-badge" style={{background: typeInfo.bg, color: typeInfo.color}}>
                                                        {typeInfo.label || duty.type}
                                                      </span>
                                                    </td>
                                                    <td>
                                                      <div className="tl-duty__time-cell">
                                                        <span>{duty.shift || '—'}</span>
                                                        {(duty.start_time || duty.end_time) && (
                                                          <small>{duty.start_time || '--:--'} - {duty.end_time || '--:--'}</small>
                                                        )}
                                                      </div>
                                                    </td>
                                                    <td>
                                                      <select
                                                        className="tl-status-select"
                                                        value={duty.status}
                                                        disabled={isMonthLocked}
                                                        style={{background: statusInfo.bg, color: statusInfo.color, borderColor: statusInfo.color + '40'}}
                                                        onChange={e => handleUpdateDutyStatus(duty.id, e.target.value)}
                                                      >
                                                        {Object.entries(DUTY_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                                                      </select>
                                                    </td>
                                                    <td className="tl-duty__note-cell">{duty.note || '—'}</td>
                                                    <td>
                                                      <div className="tl-duty__row-actions">
                                                        {currentRoleConfig.canEdit && !isMonthLocked && (
                                                          <button className="tl-action-btn tl-action-btn--edit" title="Sửa" onClick={() => handleEditDuty(duty)}>
                                                            {Icons.edit}
                                                          </button>
                                                        )}
                                                        {currentRoleConfig.canDelete && !isMonthLocked && (
                                                          <button className="tl-action-btn tl-action-btn--delete" title="Xoá" onClick={() => handleDeleteDuty(duty.id)}>
                                                            {Icons.trash}
                                                          </button>
                                                        )}
                                                        {(isMonthLocked || (!currentRoleConfig.canEdit && !currentRoleConfig.canDelete)) && (
                                                          <span className="tl-duty__readonly">Chỉ xem</span>
                                                        )}
                                                      </div>
                                                    </td>
                                                  </tr>
                                                );
                                              })}
                                            </tbody>
                                          </table>
                                        )}
                                      </div>
                                    );
                                  })}
                                </>
                              );
                            })()}
                          </div>
                        ) : (
                          <div className="tl-duty__empty">
                            <div className="tl-duty__empty-icon">{Icons.calendar}</div>
                            <h3>Chưa có lịch trực</h3>
                            <p>Nhấn <strong>"Thêm lịch trực"</strong> để tạo phân công ca trực và nhiệm vụ cho quân nhân</p>
                            <button className="sm-btn sm-btn--primary" onClick={() => { setEditingDuty(null); setDutyForm({ soldier_id: '', date: '', type: 'TRUC_BAN', shift: 'Sáng', start_time: '', end_time: '', note: '' }); setShowDutyModal(true); }}>
                              <span className="sm-btn__icon">{Icons.plus}</span>
                              Thêm lịch trực đầu tiên
                            </button>
                          </div>
                        )}

                      </div>
                    )}
                  </div>
                )}

                {activeSection === 'attendance' && (
                  <div className="sm-section-content fm-module">
                    {renderForceMonitoringCommandCenter()}
                  </div>
                )}

                {/* PAYROLLS SECTION */}
                {activeSection === 'payrolls' && (
                  <div className="sp-page">
                    {/*  Header  */}
                    <header className="sp-header">
                      <div className="sp-header__left">
                        <div className="sp-header__title-group">
                          <div className="sp-header__icon-box">{Icons.payrolls}</div>
                          <div>
                            <h2 className="sp-header__title">Chế độ đãi ngộ</h2>
                            <p className="sp-header__sub">Quản lý lương &amp; phụ cấp quân nhân  Kỳ {payrollPeriodDisplay}</p>
                          </div>
                        </div>
                      </div>
                      <div className="sp-header__right">
                        <div className="sp-month-picker">
                          <ViMonthPicker
                            value={payrollMonth}
                            onChange={(e) => setPayrollMonth(e.target.value)}
                            className="sp-month-picker__input"
                          />
                        </div>
                        <div className="sp-header__chips">
                          <span className="sp-chip sp-chip--success">
                            <i className="sp-chip__dot" />
                            {payrollStats.paidCount} đã thanh toán
                          </span>
                          <span className="sp-chip sp-chip--info">
                            <i className="sp-chip__dot" />
                            {payrollStats.approvedCount} đã duyệt
                          </span>
                          <span className="sp-chip sp-chip--warning">
                            <i className="sp-chip__dot" />
                            {payrollStats.pendingCount} chờ duyệt
                          </span>
                        </div>
                        <div className="sp-header__btns">
                          <button className="sp-btn sp-btn--ghost" onClick={() => setShowCalcConfirm(true)} disabled={payrollLoading}>
                            <span className="sp-btn__ico">{Icons.refresh}</span>
                            {payrollLoading ? 'Đang xử lý...' : 'Tính lương toàn quân'}
                          </button>
                          <button className="sp-btn sp-btn--ghost" onClick={handleExportPayroll} disabled={!payrollRecords.length || payrollLoading}>
                            <span className="sp-btn__ico">{Icons.download}</span>
                            Xuất Excel
                          </button>
                          <button className="sp-btn sp-btn--primary" onClick={handleApprovePayroll} disabled={!payrollRecords.length || payrollLoading}>
                            <span className="sp-btn__ico">{Icons.check}</span>
                            Duyệt bảng lương
                          </button>
                        </div>
                      </div>
                    </header>

                    {/* Tính lương Confirmation Dialog */}
                    {showCalcConfirm && (
                      <div className="sp-calc-confirm">
                        <div className="sp-calc-confirm__card">
                          <div className="sp-calc-confirm__header">
                            <span className="sp-calc-confirm__icon">{Icons.refresh}</span>
                            <h3>Xác nhận tính lương</h3>
                          </div>
                          <div className="sp-calc-confirm__body">
                            <p className="sp-calc-confirm__desc">
                              Hệ thống sẽ tính lương kỳ <strong>{payrollPeriodDisplay}</strong> cho tất cả quân nhân hiện tại.
                            </p>
                            {payrollRecords.length > 0 && (
                              <div className="sp-calc-confirm__warn">
                                <span>{Icons.alert}</span>
                                <span>Bảng lương kỳ này đã tồn tại ({payrollRecords.length} bản ghi). Tính lại sẽ cập nhật dữ liệu hiện tại.</span>
                              </div>
                            )}
                            <div className="sp-calc-confirm__checks">
                              <div className="sp-calc-confirm__check">
                                <span className="sp-calc-confirm__dot sp-calc-confirm__dot--ok">{Icons.check}</span>
                                <span>Kỳ lương: <strong>Tháng {payrollPeriodDisplay}</strong></span>
                              </div>
                              <div className="sp-calc-confirm__check">
                                <span className="sp-calc-confirm__dot sp-calc-confirm__dot--ok">{Icons.check}</span>
                                <span>Lương cơ sở: <strong>{payrollConfig.luong_co_so.toLocaleString('vi-VN')}₫</strong></span>
                              </div>
                              <div className="sp-calc-confirm__check">
                                <span className="sp-calc-confirm__dot sp-calc-confirm__dot--ok">{Icons.check}</span>
                                <span>BHXH: <strong>{payrollConfig.ty_le_bhxh}%</strong> · BHYT: <strong>{payrollConfig.ty_le_bhyt}%</strong></span>
                              </div>
                              <div className="sp-calc-confirm__check">
                                <span className="sp-calc-confirm__dot sp-calc-confirm__dot--ok">{Icons.check}</span>
                                <span>
                                  Đơn giá nhiệm vụ: <strong>Trực ban {effectiveTaskAllowance.TRUC_BAN.toLocaleString('vi-VN')}₫</strong> ·
                                  <strong> Trực đoàn {effectiveTaskAllowance.TRUC_DOAN.toLocaleString('vi-VN')}₫</strong> ·
                                  <strong> Công tác {effectiveTaskAllowance.CONG_TAC.toLocaleString('vi-VN')}₫</strong>
                                </span>
                              </div>
                            </div>
                            <div className="sp-calc-confirm__workflow">
                              <small>Quy trình sau khi tính:</small>
                              <div className="sp-calc-confirm__flow">
                                <span className="sp-flow-step sp-flow-step--active">Tính lương toàn quân</span>
                                <span className="sp-flow-arrow">→</span>
                                <span className="sp-flow-step">Chờ duyệt</span>
                                <span className="sp-flow-arrow">→</span>
                                <span className="sp-flow-step">Đã duyệt</span>
                                <span className="sp-flow-arrow">→</span>
                                <span className="sp-flow-step">Đã gửi</span>
                                <span className="sp-flow-arrow">→</span>
                                <span className="sp-flow-step">Đã thanh toán</span>
                              </div>
                            </div>
                          </div>
                          <div className="sp-calc-confirm__actions">
                            <button className="sp-btn sp-btn--ghost" onClick={() => setShowCalcConfirm(false)}>Huỷ bỏ</button>
                            <button className="sp-btn sp-btn--primary" onClick={() => { setShowCalcConfirm(false); handleSyncPayroll(); }} disabled={payrollLoading}>
                              <span className="sp-btn__ico">{Icons.refresh}</span>
                              {payrollRecords.length > 0 ? 'Tính lại toàn bộ quân nhân' : 'Tính lương toàn bộ quân nhân'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Sub-tab bar */}
                    <nav className="sp-subtabs">
                      <button className={`sp-subtab${payrollSubTab === 'list' ? ' sp-subtab--active' : ''}`} onClick={() => setPayrollSubTab('list')}>
                        <span className="sp-subtab__ico">{Icons.list}</span>
                        Bảng lương
                      </button>
                      <button className={`sp-subtab${payrollSubTab === 'config' ? ' sp-subtab--active' : ''}`} onClick={() => setPayrollSubTab('config')}>
                        <span className="sp-subtab__ico">{Icons.settings}</span>
                        Cấu hình
                      </button>
                    </nav>

                    {payrollSubTab === 'config' && (
                      <div className="sp-config">
                        <div className="sp-config__grid">
                          <div className="sp-config__card">
                            <div className="sp-config__card-header">
                              <span className="sp-config__card-icon">{Icons.payrolls}</span>
                              <h4>Lương cơ sở</h4>
                            </div>
                            <div className="sp-config__field">
                              <label className="sp-config__label">Mức lương cơ sở (₫)</label>
                              <input
                                type="number"
                                className="sp-config__input"
                                value={payrollConfig.luong_co_so}
                                onChange={(e) => setPayrollConfig(prev => ({...prev, luong_co_so: Number(e.target.value)}))}
                              />
                              <small className="sp-config__hint">Theo Nghị định hiện hành, áp dụng từ 01/07/2024</small>
                            </div>
                          </div>

                          <div className="sp-config__card">
                            <div className="sp-config__card-header">
                              <span className="sp-config__card-icon">{Icons.shield}</span>
                              <h4>Bảo hiểm xã hội</h4>
                            </div>
                            <div className="sp-config__field">
                              <label className="sp-config__label">Tỷ lệ BHXH (%)</label>
                              <input
                                type="number"
                                step="0.1"
                                className="sp-config__input"
                                value={payrollConfig.ty_le_bhxh}
                                onChange={(e) => setPayrollConfig(prev => ({...prev, ty_le_bhxh: Number(e.target.value)}))}
                              />
                              <small className="sp-config__hint">Mức đóng BHXH phần người lao động</small>
                            </div>
                          </div>

                          <div className="sp-config__card">
                            <div className="sp-config__card-header">
                              <span className="sp-config__card-icon">{Icons.activity}</span>
                              <h4>Bảo hiểm y tế</h4>
                            </div>
                            <div className="sp-config__field">
                              <label className="sp-config__label">Tỷ lệ BHYT (%)</label>
                              <input
                                type="number"
                                step="0.1"
                                className="sp-config__input"
                                value={payrollConfig.ty_le_bhyt}
                                onChange={(e) => setPayrollConfig(prev => ({...prev, ty_le_bhyt: Number(e.target.value)}))}
                              />
                              <small className="sp-config__hint">Mức đóng BHYT phần người lao động</small>
                            </div>
                          </div>

                          <div className="sp-config__card">
                            <div className="sp-config__card-header">
                              <span className="sp-config__card-icon">{Icons.calendar}</span>
                              <h4>Phụ cấp trực SSCĐ</h4>
                            </div>
                            <div className="sp-config__field">
                              <label className="sp-config__label">Mức phụ cấp trực (₫/buổi)</label>
                              <input
                                type="number"
                                className="sp-config__input"
                                value={effectiveTaskAllowance.TRUC_BAN}
                                onChange={(e) => {
                                  const value = Number(e.target.value) || 0;
                                  setPayrollConfig(prev => ({
                                    ...prev,
                                    phu_cap_truc: value,
                                    phu_cap_theo_loai_nhiem_vu: {
                                      ...prev.phu_cap_theo_loai_nhiem_vu,
                                      TRUC_BAN: value
                                    }
                                  }));
                                }}
                              />
                              <small className="sp-config__hint">Phụ cấp cho mỗi buổi trực sẵn sàng chiến đấu</small>
                            </div>
                          </div>

                          <div className="sp-config__card sp-config__card--allowances">
                            <div className="sp-config__card-header">
                              <span className="sp-config__card-icon">{Icons.target}</span>
                              <h4>Đơn giá theo loại nhiệm vụ</h4>
                              <button
                                type="button"
                                className="sp-btn sp-btn--ghost sp-btn--sm"
                                onClick={() => {
                                  setPayrollConfig((prev) => ({
                                    ...prev,
                                    phu_cap_truc: PAYROLL_TASK_ALLOWANCE_SAMPLE.TRUC_BAN,
                                    phu_cap_theo_loai_nhiem_vu: {
                                      ...PAYROLL_TASK_ALLOWANCE_SAMPLE
                                    }
                                  }));
                                  setSuccessMessage('Đã nạp dữ liệu mẫu cho phụ cấp theo loại nhiệm vụ.');
                                }}
                              >
                                <span className="sp-btn__ico">{Icons.refresh}</span>
                                Nạp dữ liệu mẫu
                              </button>
                            </div>
                            <div className="sp-config__allowance-grid">
                              {Object.entries(PAYROLL_TASK_TYPE_LABELS)
                                .map(([type, label]) => (
                                  <div key={type} className="sp-config__field">
                                    <label className="sp-config__label">{label} (₫/lượt)</label>
                                    <input
                                      type="number"
                                      className="sp-config__input"
                                      value={effectiveTaskAllowance[type] || 0}
                                      placeholder={`${(PAYROLL_TASK_ALLOWANCE_SAMPLE[type] || 0).toLocaleString('vi-VN')} ₫`}
                                      onChange={(e) => {
                                        const value = Number(e.target.value) || 0;
                                        setPayrollConfig(prev => ({
                                          ...prev,
                                          phu_cap_truc: type === 'TRUC_BAN' ? value : prev.phu_cap_truc,
                                          phu_cap_theo_loai_nhiem_vu: {
                                            ...prev.phu_cap_theo_loai_nhiem_vu,
                                            [type]: value
                                          }
                                        }));
                                      }}
                                    />
                                  </div>
                                ))}
                            </div>
                            <small className="sp-config__hint">Áp dụng khi quân nhân đánh dấu hoàn thành nhiệm vụ ở app.</small>
                          </div>
                        </div>

                        <div className="sp-config__summary">
                          <h4 className="sp-config__summary-title">Tóm tắt cấu hình hiện tại</h4>
                          <div className="sp-config__summary-grid">
                            <div className="sp-config__summary-item">
                              <span className="sp-config__summary-label">Lương cơ sở</span>
                              <strong className="sp-config__summary-value">{payrollConfig.luong_co_so.toLocaleString('vi-VN')}₫</strong>
                            </div>
                            <div className="sp-config__summary-item">
                              <span className="sp-config__summary-label">BHXH</span>
                              <strong className="sp-config__summary-value">{payrollConfig.ty_le_bhxh}%</strong>
                            </div>
                            <div className="sp-config__summary-item">
                              <span className="sp-config__summary-label">BHYT</span>
                              <strong className="sp-config__summary-value">{payrollConfig.ty_le_bhyt}%</strong>
                            </div>
                            <div className="sp-config__summary-item">
                              <span className="sp-config__summary-label">Phụ cấp trực</span>
                              <strong className="sp-config__summary-value">{effectiveTaskAllowance.TRUC_BAN.toLocaleString('vi-VN')}₫</strong>
                            </div>
                          </div>
                          <div className="sp-config__summary-allowances">
                            {Object.entries(PAYROLL_TASK_TYPE_LABELS).map(([type, label]) => (
                              <div key={type} className="sp-config__summary-allowance-item">
                                <span>{label}</span>
                                <strong>{(effectiveTaskAllowance[type] || 0).toLocaleString('vi-VN')}₫</strong>
                              </div>
                            ))}
                          </div>
                          <p className="sp-config__note">
                            Lưu ý: Thay đổi cấu hình chỉ áp dụng cho lần tính lương tiếp theo. Các bảng lương đã tính không bị ảnh hưởng.
                          </p>

                          <div className="sp-config__rank-table-wrap">
                            <h4 className="sp-config__summary-title">Bảng hệ số lương theo cấp bậc quân hàm</h4>
                            <table className="sp-config__rank-table">
                              <thead>
                                <tr>
                                  <th>STT</th>
                                  <th>Cấp bậc quân hàm</th>
                                  <th>Hệ số</th>
                                  <th>Mức lương</th>
                                </tr>
                              </thead>
                              <tbody>
                                {PAYROLL_RANK_TABLE.map((item, idx) => (
                                  <tr key={item.rank}>
                                    <td>{idx + 1}</td>
                                    <td>{item.rank}</td>
                                    <td>{item.heSo.toLocaleString('vi-VN')}</td>
                                    <td>{item.mucLuong.toLocaleString('vi-VN')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}

                    {payrollSubTab === 'list' && (
                    <>
                    {/*  Summary Cards  */}
                    <section className="sp-stats">
                      {payrollSummaryCards.map((card) => (
                        <div key={card.key} className="sp-stat">
                          <div className="sp-stat__icon">{Icons[card.icon]}</div>
                          <div className="sp-stat__body">
                            <strong className="sp-stat__value">{card.value}</strong>
                            <span className="sp-stat__label">{card.label}</span>
                          </div>
                        </div>
                      ))}
                    </section>

                    {/*  Error / Loading  */}
                    {payrollError && (
                      <div className="sp-alert sp-alert--danger">
                        <span className="sp-alert__ico">{Icons.alert}</span>
                        <p className="sp-alert__msg">{payrollError}</p>
                        <button className="sp-alert__action" onClick={() => loadPayrolls()}>Thử lại</button>
                      </div>
                    )}
                    {payrollLoading && (
                      <div className="sp-loader">
                        <div className="sp-loader__ring" />
                        <span>Đang xử lý dữ liệu bảng lương</span>
                      </div>
                    )}

                    {/*  Main Content  */}
                    {payrollRecords.length ? (
                      <div className="sp-body">
                        {/*  Table Panel  */}
                        <section className="sp-roster">
                          <div className="sp-roster__head">
                            <div className="sp-roster__title">
                              <h3>Bảng lương tháng {payrollPeriodDisplay}</h3>
                              <p>{filteredPayrollRecords.length}/{payrollRecords.length} quân nhân  Chọn dòng để xem phiếu lương</p>
                            </div>
                            <div className="sp-roster__cta">
                              <button
                                className="sp-btn sp-btn--primary sp-btn--sm"
                                onClick={() => setShowPayslipConfirm((prev) => !prev)}
                                disabled={!selectedPayroll || payrollLoading}
                              >
                                <span className="sp-btn__ico">{Icons.mail}</span>
                                Gửi phiếu
                              </button>
                              <button
                                className="sp-btn sp-btn--ghost sp-btn--sm"
                                onClick={handleSyncSelectedPayroll}
                                disabled={!selectedPayroll || payrollLoading}
                              >
                                <span className="sp-btn__ico">{Icons.refresh}</span>
                                Tính lương người này
                              </button>
                              <button
                                className="sp-btn sp-btn--accent sp-btn--sm"
                                onClick={() => setShowSendAllConfirm((prev) => !prev)}
                                disabled={payrollLoading}
                              >
                                <span className="sp-btn__ico">{Icons.mail}</span>
                                Gửi tất cả {filteredPayrollRecords.length < payrollRecords.length ? `(${filteredPayrollRecords.length})` : `(${payrollRecords.length})`}
                              </button>
                              <button
                                className="sp-btn sp-btn--ghost sp-btn--sm"
                                onClick={() => setShowPayrollFilters(prev => !prev)}
                                title="Bộ lọc"
                              >
                                <span className="sp-btn__ico">{Icons.filter}</span>
                                {showPayrollFilters ? 'Ẩn lọc' : 'Bộ lọc'}{(payrollFilterRank || payrollFilterUnit || payrollFilterPosition || payrollFilterBranch) ? ' ●' : ''}
                              </button>
                              {showSendAllConfirm && (
                                <div className="sp-popover">
                                  <p className="sp-popover__msg">
                                    Gửi email phiếu đãi ngộ tháng <strong>{payrollPeriodDisplay}</strong> đến <strong>{filteredPayrollRecords.length < payrollRecords.length ? filteredPayrollRecords.length : payrollRecords.length}</strong> quân nhân?
                                  </p>
                                  {sendAllProgress && (
                                    <div style={{ margin: '8px 0', fontSize: '12px', color: '#6b7280' }}>
                                      Đang gửi: {sendAllProgress.sent + sendAllProgress.failed}/{sendAllProgress.total}
                                      {sendAllProgress.failed > 0 && <span style={{ color: '#C62828' }}> ({sendAllProgress.failed} lỗi)</span>}
                                    </div>
                                  )}
                                  <div className="sp-popover__actions">
                                    <button className="sp-btn sp-btn--ghost sp-btn--sm" onClick={() => handleSendAllPayslips(false)} disabled={payrollLoading}>Huỷ</button>
                                    <button className="sp-btn sp-btn--primary sp-btn--sm" onClick={() => handleSendAllPayslips(true)} disabled={payrollLoading}>
                                      {payrollLoading && sendAllProgress ? 'Đang gửi...' : 'Gửi tất cả'}
                                    </button>
                                  </div>
                                </div>
                              )}
                              {showPayslipConfirm && selectedPayroll && (
                                <div className="sp-popover">
                                  <p className="sp-popover__msg">
                                    Gửi email phiếu đãi ngộ tháng <strong>{payrollPeriodDisplay}</strong> đến <strong>{selectedPayroll.full_name || selectedPayroll.soldier_name}</strong>?
                                  </p>
                                  {selectedPayroll.work_email ? (
                                    <p className="sp-popover__email" style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 8px' }}>
                                      📧 {selectedPayroll.work_email}
                                    </p>
                                  ) : (
                                    <p className="sp-popover__email" style={{ fontSize: '12px', color: '#C62828', margin: '4px 0 8px' }}>
                                      ⚠️ Quân nhân chưa có email — hệ thống sẽ dùng email gốc từ cơ sở dữ liệu
                                    </p>
                                  )}
                                  <div className="sp-popover__actions">
                                    <button className="sp-btn sp-btn--ghost sp-btn--sm" onClick={() => handleSendPayslip(false)}>Huỷ</button>
                                    <button className="sp-btn sp-btn--primary sp-btn--sm" onClick={() => handleSendPayslip(true)}>Gửi ngay</button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Payroll Filters — collapsible */}
                          {showPayrollFilters && (
                          <div className="sp-filters">
                            <div className="sp-filters__group">
                              <label className="sp-filters__label">Cấp bậc</label>
                              <select className="sp-filters__select" value={payrollFilterRank} onChange={e => { setPayrollFilterRank(e.target.value); setPayrollPage(1); }}>
                                <option value="">Tất cả</option>
                                {payrollFilterOptions.ranks.map(r => <option key={r} value={r}>{r}</option>)}
                              </select>
                            </div>
                            <div className="sp-filters__group">
                              <label className="sp-filters__label">Đơn vị</label>
                              <select className="sp-filters__select" value={payrollFilterUnit} onChange={e => { setPayrollFilterUnit(e.target.value); setPayrollPage(1); }}>
                                <option value="">Tất cả</option>
                                {payrollFilterOptions.units.map(u => <option key={u} value={u}>{u}</option>)}
                              </select>
                            </div>
                            <div className="sp-filters__group">
                              <label className="sp-filters__label">Chức vụ</label>
                              <select className="sp-filters__select" value={payrollFilterPosition} onChange={e => { setPayrollFilterPosition(e.target.value); setPayrollPage(1); }}>
                                <option value="">Tất cả</option>
                                {payrollFilterOptions.positions.map(p => <option key={p} value={p}>{p}</option>)}
                              </select>
                            </div>
                            <div className="sp-filters__group">
                              <label className="sp-filters__label">Binh chủng</label>
                              <select className="sp-filters__select" value={payrollFilterBranch} onChange={e => { setPayrollFilterBranch(e.target.value); setPayrollPage(1); }}>
                                <option value="">Tất cả</option>
                                {payrollFilterOptions.branches.map(b => <option key={b} value={b}>{b}</option>)}
                              </select>
                            </div>
                            {(payrollFilterRank || payrollFilterUnit || payrollFilterPosition || payrollFilterBranch) && (
                              <button
                                type="button"
                                className="sp-filters__clear"
                                onClick={() => { setPayrollFilterRank(''); setPayrollFilterUnit(''); setPayrollFilterPosition(''); setPayrollFilterBranch(''); setPayrollPage(1); }}
                              >
                                <span className="sp-filters__clear-icon">{Icons.trash}</span>
                                Xoá bộ lọc
                              </button>
                            )}
                          </div>
                          )}

                          {/* Search bar */}
                          <div className="sp-search-bar">
                            <svg className="sp-search-bar__ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                            <input
                              className="sp-search-bar__input"
                              type="text"
                              placeholder="Tìm theo ID quân nhân, họ tên, cấp bậc, đơn vị..."
                              value={payrollSearch}
                              onChange={e => { setPayrollSearch(e.target.value); setPayrollPage(1); }}
                            />
                            {payrollSearch && (
                              <button className="sp-search-bar__clear" onClick={() => { setPayrollSearch(''); setPayrollPage(1); }}>✕</button>
                            )}
                          </div>

                          <div className="sp-roster__scroll">
                            <table className="sp-table">
                              <thead>
                                <tr>
                                  <th>STT</th>
                                  <th>Quân nhân</th>
                                  <th>Hệ số</th>
                                  <th>Mức lương</th>
                                  <th>Nhiệm vụ HT</th>
                                  <th>Thâm niên</th>
                                  <th>Thực lĩnh</th>
                                  <th>Trạng thái</th>
                                  <th>Tính lương</th>
                                </tr>
                              </thead>
                              <tbody>
                                {paginatedPayrollRecords.map((record, idx) => {
                                  const name = record.full_name || record.soldier_name;
                                  const displayName = `${record.service_number || '---'} - ${name}`;
                                  const rowId = (payrollPage - 1) * PAYROLL_PAGE_SIZE + idx + 1;
                                  const isActive = selectedPayroll?.payroll_id === record.payroll_id;
                                  const cls = record.status === 'paid' ? 'success' : record.status === 'approved' ? 'success' : record.status === 'sent' ? 'info' : record.status === 'on-hold' ? 'warning' : record.status === 'not_calculated' ? 'neutral' : 'neutral';
                                  const txt = record.status === 'paid' ? 'Đã thanh toán' : record.status === 'approved' ? 'Đã duyệt' : record.status === 'sent' ? 'Đã gửi' : record.status === 'on-hold' ? 'Tạm giữ' : record.status === 'not_calculated' ? 'Chưa tính' : 'Chờ duyệt';
                                  const rankCoef = RANK_SALARY_COEFFICIENT[record.rank] || record.he_so || (record.base_salary ? (record.base_salary / 2340000).toFixed(1) : '—');
                                  const mucLuong = RANK_SALARY_COEFFICIENT[record.rank] ? formatCurrency(Math.round(RANK_SALARY_COEFFICIENT[record.rank] * 2527200)) : '—';
                                  const completedTaskCount = record.completed_duty_days || record.days_worked || 0;
                                  const thamNienYears = record.tham_nien_years || (record.service_days ? (record.service_days / 365).toFixed(1) : '0');
                                  return (
                                    <tr key={record.payroll_id || record.soldier_id} className={isActive ? 'is-selected' : ''} onClick={() => handleSelectPayroll(record)}>
                                      <td>{rowId}</td>
                                      <td>
                                        <div className="sp-soldier">
                                          <span className="sp-soldier__av">{(name || '?')[0]}</span>
                                          <div className="sp-soldier__info">
                                            <strong>{displayName}</strong>
                                            <small>{record.rank}  {record.unit}</small>
                                          </div>
                                        </div>
                                      </td>
                                      <td><code className="sp-code">{rankCoef}</code></td>
                                      <td className="sp-td-amount">{mucLuong}</td>
                                      <td>{completedTaskCount} lượt</td>
                                      <td>{thamNienYears} năm</td>
                                      <td className="sp-td-amount">{formatCurrency(record.net_salary)}</td>
                                      <td><span className={`sp-badge sp-badge--${cls}`}>{txt}</span></td>
                                      <td>
                                        <button
                                          type="button"
                                          className="sp-btn sp-btn--ghost sp-btn--sm"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleSelectPayroll(record);
                                            handleSyncPayrollByRecord(record);
                                          }}
                                          disabled={payrollLoading}
                                        >
                                          <span className="sp-btn__ico">{Icons.refresh}</span>
                                          Tính lương
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Pagination */}
                          {payrollTotalPages > 1 && (
                            <div className="sp-pagination">
                              <span className="sp-pagination__info">
                                Trang {payrollPage}/{payrollTotalPages} — {filteredPayrollRecords.length} quân nhân
                              </span>
                              <div className="sp-pagination__controls">
                                <button className="sp-pagination__btn" disabled={payrollPage <= 1} onClick={() => setPayrollPage(1)}>«</button>
                                <button className="sp-pagination__btn" disabled={payrollPage <= 1} onClick={() => setPayrollPage(p => p - 1)}>‹</button>
                                {Array.from({ length: payrollTotalPages }, (_, i) => i + 1)
                                  .filter(p => p === 1 || p === payrollTotalPages || Math.abs(p - payrollPage) <= 2)
                                  .reduce((acc, p, i, arr) => { if (i > 0 && p - arr[i - 1] > 1) acc.push('…'); acc.push(p); return acc; }, [])
                                  .map((item, i) => item === '…'
                                    ? <span key={`d${i}`} className="sp-pagination__dots">…</span>
                                    : <button key={item} className={`sp-pagination__btn${item === payrollPage ? ' sp-pagination__btn--active' : ''}`} onClick={() => setPayrollPage(item)}>{item}</button>
                                  )}
                                <button className="sp-pagination__btn" disabled={payrollPage >= payrollTotalPages} onClick={() => setPayrollPage(p => p + 1)}>›</button>
                                <button className="sp-pagination__btn" disabled={payrollPage >= payrollTotalPages} onClick={() => setPayrollPage(payrollTotalPages)}>»</button>
                              </div>
                            </div>
                          )}
                          <div className="sp-timeline">
                            <div className="sp-timeline__header">
                              <h4 className="sp-timeline__title">
                                Lịch trực & nhiệm vụ — Tháng {payrollPeriodDisplay}
                                {timelineDirty && <span style={{color:'#D4A017', fontSize:'12px', marginLeft:'8px', fontWeight:400}}>(chưa lưu)</span>}
                              </h4>
                              {selectedPayroll && (
                                <div className="sp-timeline__actions" style={{display:'flex', gap:'8px'}}>
                                  {timelineDirty && (
                                    <button className="sp-btn sp-btn--sm" onClick={handleSaveTimeline} disabled={timelineSaving}
                                      style={{background:'#10b981', color:'#fff', border:'none', borderRadius:'6px', padding:'6px 14px', cursor:'pointer', fontSize:'13px', fontWeight:600}}>
                                      <span className="sp-btn__ico">{timelineSaving ? Icons.refresh : Icons.check}</span>
                                      {timelineSaving ? 'Đang lưu...' : 'Lưu lịch trực'}
                                    </button>
                                  )}
                                  <button className="sp-btn sp-btn--accent sp-btn--sm" onClick={() => { setShowCalcConfirm(true); }} title="Lưu lịch trực vào DB rồi tính lại lương cho TẤT CẢ quân nhân dựa trên dữ liệu thực tế">
                                    <span className="sp-btn__ico">{Icons.refresh}</span>
                                    Tính lại lương
                                  </button>
                                </div>
                              )}
                            </div>
                            <p className="sp-timeline__hint">Bấm vào ô ngày để thay đổi loại nhiệm vụ. Chỉ các nhiệm vụ có trạng thái "Hoàn thành" trong Lịch trực & nhiệm vụ mới được tính lương. Nhấn "Lưu lịch trực" để lưu vào CSDL, sau đó "Tính lại lương" để cập nhật bảng lương.</p>
                            <div className="sp-timeline__grid">
                              {payrollTimeline.map((day, dayIdx) => (
                                <div
                                  key={day.day}
                                  className={`sp-day sp-day--${day.key} sp-day--editable ${day.status === 'HOAN_THANH' ? 'sp-day--locked' : ''}`}
                                  title={`Ngày ${day.day}: ${day.label || 'Chưa phân công'}${day.status ? ` · Trạng thái: ${DUTY_STATUSES[day.status]?.label || day.status}` : ''}${day.status === 'HOAN_THANH' ? ' — Đã khóa vì nhiệm vụ đã hoàn thành' : ' — Bấm để đổi'}`}
                                  onClick={() => {
                                    if (day.status === 'HOAN_THANH') return;
                                    const currentIdx = TIMELINE_VARIANTS.findIndex(v => v.key === day.key);
                                    const nextIdx = (currentIdx + 1) % TIMELINE_VARIANTS.length;
                                    const next = TIMELINE_VARIANTS[nextIdx];
                                    setPayrollTimeline(prev => prev.map((d, i) => i === dayIdx ? { ...d, key: next.key, label: next.label } : d));
                                    setTimelineDirty(true);
                                  }}
                                >
                                  <span className="sp-day__num">{day.day}</span>
                                  <small className="sp-day__lab">{day.label}</small>
                                  {day.status === 'HOAN_THANH' && (
                                    <span className="sp-day__done" aria-label="Đã hoàn thành">{Icons.check}</span>
                                  )}
                                </div>
                              ))}
                            </div>
                            <div className="sp-timeline__legend">
                              {TIMELINE_VARIANTS.map((v) => (
                                <span key={v.key} className="sp-legend-item">
                                  <i className={`sp-legend-dot sp-legend-dot--${v.key}`} />
                                  {v.label}
                                </span>
                              ))}
                            </div>
                          </div>
                        </section>

                        {/*  Payslip Panel  */}
                        <aside className="sp-slip-wrap">
                          {selectedPayroll ? (
                            <div className="sp-slip">
                              <div className="sp-slip__glow" />
                              <div className="sp-slip__watermark" aria-hidden="true">
                                <img src={LogoPng} alt="" />
                              </div>

                              <header className="sp-slip__top">
                                <div className="sp-slip__brand">
                                  <span className="sp-slip__logo sp-slip__logo--image">
                                    <img src={LogoPng} alt="Quân đội" />
                                  </span>
                                  <div className="sp-slip__brand-copy">
                                    <strong>Quân đội</strong>
                                    <small>Trung tâm Chính sách</small>
                                  </div>
                                </div>
                                <div className="sp-slip__meta">
                                  <small className="sp-slip__kp">Kỳ lương</small>
                                  <strong className="sp-slip__period">Tháng {payrollPeriodDisplay}</strong>
                                  <div className="sp-slip__tags">
                                    {payslipStatus && (
                                      <span className={`sp-tag-mini sp-tag-mini--${payslipStatus.tone === 'success' ? 'success' : payslipStatus.tone === 'warning' ? 'warning' : 'info'}`}>
                                        {payslipStatus.label}
                                      </span>
                                    )}
                                    <span className={`sp-tag-mini sp-tag-mini--${selectedPayroll?.sent_at ? 'muted' : 'dim'}`}>
                                      {sendStatusText}
                                    </span>
                                  </div>
                                </div>
                              </header>

                              <p className="sp-slip__doc-title">PHIẾU ĐÃI NGỘ QUÂN NHÂN</p>
                              <div className="sp-slip__hr" />

                              <div className="sp-slip__info-grid">
                                <div className="sp-field">
                                  <span className="sp-field__label">Mã quân nhân</span>
                                  <strong className="sp-field__value sp-code">{selectedPayroll.service_number}</strong>
                                </div>
                                <div className="sp-field">
                                  <span className="sp-field__label">Họ và tên</span>
                                  <strong className="sp-field__value">{selectedPayroll.service_number || '---'} - {selectedPayroll.full_name || selectedPayroll.soldier_name}</strong>
                                </div>
                                <div className="sp-field">
                                  <span className="sp-field__label">Cấp bậc</span>
                                  <strong className="sp-field__value">{selectedPayroll.rank}</strong>
                                </div>
                                <div className="sp-field">
                                  <span className="sp-field__label">Đơn vị</span>
                                  <strong className="sp-field__value">{selectedPayroll.unit}</strong>
                                </div>
                                <div className="sp-field">
                                  <span className="sp-field__label">Chức vụ</span>
                                  <strong className="sp-field__value">{selectedPayroll.position}</strong>
                                </div>
                              </div>

                              <div className="sp-slip__work-row">
                                <div className="sp-work">
                                  <span className="sp-work__ico">{Icons.award}</span>
                                  <div>
                                    <small>Hệ số quân hàm</small>
                                    <strong>{selectedPayroll.he_so || (selectedPayroll.base_salary / 2340000).toFixed(2)}</strong>
                                  </div>
                                </div>
                                <div className="sp-work">
                                  <span className="sp-work__ico">{Icons.calendar}</span>
                                  <div>
                                    <small>Buổi trực SSCĐ</small>
                                    <strong>{selectedPayroll.truc_days || selectedPayroll.days_worked || 0} buổi</strong>
                                  </div>
                                </div>
                                <div className="sp-work">
                                  <span className="sp-work__ico">{Icons.clock}</span>
                                  <div>
                                    <small>Thâm niên</small>
                                    <strong>{selectedPayroll.tham_nien_years || (selectedPayroll.service_days ? (selectedPayroll.service_days / 365).toFixed(1) : '0')} năm</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="sp-slip__finance">
                                <div className="sp-fin sp-fin--income">
                                  <span className="sp-fin__label">Tổng thu nhập</span>
                                  <strong className="sp-fin__amount">{formatCurrency(summarizedGross)}</strong>
                                  <small className="sp-fin__hint">Lương &amp; phụ cấp</small>
                                </div>
                                <div className="sp-fin sp-fin--deduct">
                                  <span className="sp-fin__label">Khấu trừ</span>
                                  <strong className="sp-fin__amount">{formatCurrency(summarizedDeductions)}</strong>
                                  <small className="sp-fin__hint">Bảo hiểm &amp; phí</small>
                                </div>
                              </div>

                              <div className="sp-hero">
                                <div className="sp-hero__deco" />
                                <span className="sp-hero__label">THỰC LĨNH</span>
                                <strong className="sp-hero__amount">{formatCurrency(summarizedNet)}</strong>
                                <small className="sp-hero__period">Tháng {payrollPeriodDisplay}</small>
                              </div>

                              <div className="sp-details">
                                <div className="sp-details__col">
                                  <div className="sp-details__head">
                                    <span>Khoản thu nhập</span>
                                    <strong>{formatCurrency(totalIncome)}</strong>
                                  </div>
                                  <ul className="sp-details__list">
                                    {earningsBreakdown.map((item) => (
                                      <li key={item.label}>
                                        <span>{item.label}</span>
                                        <strong>{formatCurrency(item.value)}</strong>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="sp-details__col sp-details__col--ded">
                                  <div className="sp-details__head">
                                    <span>Giảm trừ</span>
                                    <strong>{formatCurrency(totalDeductions)}</strong>
                                  </div>
                                  <ul className="sp-details__list">
                                    {deductionBreakdown.map((item) => (
                                      <li key={item.label}>
                                        <span>{item.label}</span>
                                        <strong>{formatCurrency(item.value)}</strong>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>

                              {payrollAdjustmentItems.length > 0 && (
                                <div className="sp-details" style={{ marginTop: 14 }}>
                                  <div className="sp-details__col" style={{ width: '100%' }}>
                                    <div className="sp-details__head">
                                      <span>Nguồn điều chỉnh đãi ngộ</span>
                                      <strong>{payrollAdjustmentItems.length} quyết định</strong>
                                    </div>
                                    <ul className="sp-details__list">
                                      {payrollAdjustmentItems.map((item) => (
                                        <li key={item.adjustment_id || `${item.source_type}-${item.source_record_id}`}>
                                          <span>
                                            [{item.source_type === 'discipline' ? 'Kỷ luật' : 'Khen thưởng'}] {item.title || 'Điều chỉnh'}
                                          </span>
                                          <strong>
                                            {item.direction === 'deduction' ? '-' : '+'}
                                            {formatCurrency(item.amount || 0)}
                                          </strong>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              )}

                              <div className="sp-slip__hr" />

                              <footer className="sp-slip__foot">
                                <div className="sp-slip__ref">
                                  <small>Mã tham chiếu</small>
                                  <code>{payrollReference}</code>
                                </div>
                                <div className="sp-slip__foot-btns">
                                  <button className="sp-btn sp-btn--ghost sp-btn--sm">
                                    <span className="sp-btn__ico">{Icons.download}</span>
                                    PDF
                                  </button>
                                  <button className="sp-btn sp-btn--ghost sp-btn--sm">
                                    <span className="sp-btn__ico">{Icons.print}</span>
                                    In
                                  </button>
                                </div>
                              </footer>
                            </div>
                          ) : (
                            <div className="sp-empty">
                              <div className="sp-empty__ico">{Icons.payrolls}</div>
                              <h3>Chưa chọn quân nhân</h3>
                              <p>Nhấn vào dòng trong bảng lương để xem chi tiết phiếu đãi ngộ</p>
                            </div>
                          )}
                        </aside>
                      </div>
                    ) : (
                      !payrollLoading && (
                        <div className="sp-empty sp-empty--lg">
                          <div className="sp-empty__ico">{Icons.payrolls}</div>
                          <h3>Chưa có dữ liệu lương</h3>
                          <p>Nhấn <strong>Tính lương</strong> để tạo bảng lương kỳ {payrollPeriodDisplay}</p>
                          <button className="sp-btn sp-btn--primary" onClick={() => { setShowCalcConfirm(true); }} disabled={payrollLoading}>
                            <span className="sp-btn__ico">{Icons.refresh}</span>
                            Tính lương ngay
                          </button>
                        </div>
                      )
                    )}
                    </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
        </div>
      </main>

      {/* Duty CRUD Modal (top-level so it works from ALL sections) */}
      {showDutyModal && (
        <div className="sm-modal-overlay" onClick={() => setShowDutyModal(false)}>
          <div className="sm-modal sm-modal--lg sm-modal--duty" onClick={e => e.stopPropagation()}>
            <div className="sm-modal__header">
              <div className="sm-modal__header-icon">{Icons.shield}</div>
              <div className="sm-modal__header-text">
                <h3>{editingDuty ? 'Cập nhật lịch trực trong ngày' : 'Tạo lịch trực trong ngày'}</h3>
                <p>Lập kế hoạch theo ngày để đồng bộ trạng thái hoàn thành và tính lương tự động</p>
              </div>
              <button className="sm-modal__close" onClick={() => setShowDutyModal(false)}>{Icons.x}</button>
            </div>
            <form className="sm-modal__body" onSubmit={e => { e.preventDefault(); handleAddDuty(); }}>
              <div className="sm-modal__form-section">
                <div className="sm-modal__form-section-title">
                  <span className="sm-modal__form-section-icon">{Icons.users}</span>
                  Thông tin phân công
                </div>
                <div className="sm-modal__form-grid">
                  <div className="sm-modal__form-group">
                    <label>Quân nhân <span className="required">*</span></label>
                    <select value={dutyForm.soldier_id} onChange={e => setDutyForm({...dutyForm, soldier_id: e.target.value})} required>
                      <option value="">-- Chọn quân nhân --</option>
                      {soldiers.map(s => <option key={s.soldier_id} value={s.soldier_id}>{s.full_name} — {s.rank}</option>)}
                    </select>
                  </div>
                  <div className="sm-modal__form-group">
                    <label>Ngày <span className="required">*</span></label>
                    <ViDatePicker value={dutyForm.date} onChange={e => setDutyForm({...dutyForm, date: e.target.value})} required />
                  </div>
                </div>
              </div>
              <div className="sm-modal__form-section">
                <div className="sm-modal__form-section-title">
                  <span className="sm-modal__form-section-icon">{Icons.shield}</span>
                  Cấu hình nhiệm vụ
                </div>
                <div className="sm-modal__form-grid">
                  <div className="sm-modal__form-group">
                    <label>Loại nhiệm vụ <span className="required">*</span></label>
                    <select value={dutyForm.type} onChange={e => setDutyForm({...dutyForm, type: e.target.value})} required>
                      {Object.entries(DUTY_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  {isDutyTypeWithShift && (
                    <div className="sm-modal__form-group">
                      <label>Ca trực</label>
                      <select value={dutyForm.shift} onChange={e => setDutyForm({...dutyForm, shift: e.target.value})}>
                        <option value="Sáng">Sáng (06:00 - 12:00)</option>
                        <option value="Chiều">Chiều (12:00 - 18:00)</option>
                        <option value="Đêm">Đêm (18:00 - 06:00)</option>
                        <option value="24h">24 giờ</option>
                      </select>
                    </div>
                  )}
                  <div className="sm-modal__form-group">
                    <label>{isDutyTypeWithShift ? 'Giờ vào ca' : 'Giờ bắt đầu nhiệm vụ'}</label>
                    <input type="time" value={dutyForm.start_time || ''} onChange={e => setDutyForm({...dutyForm, start_time: e.target.value})} />
                  </div>
                  <div className="sm-modal__form-group">
                    <label>{isDutyTypeWithShift ? 'Giờ ra ca' : 'Giờ kết thúc nhiệm vụ'}</label>
                    <input type="time" value={dutyForm.end_time || ''} onChange={e => setDutyForm({...dutyForm, end_time: e.target.value})} />
                  </div>
                  <div className="sm-modal__form-group sm-modal__form-group--full">
                    <label>Ghi chú</label>
                    <textarea
                      value={dutyForm.note}
                      onChange={e => setDutyForm({...dutyForm, note: e.target.value})}
                      placeholder="Ví dụ: Trực cổng chính, mang theo bộ đàm, báo cáo sau ca"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="sm-modal__actions">
                <button type="button" className="sm-btn sm-btn--ghost" onClick={() => setShowDutyModal(false)}>Huỷ bỏ</button>
                <button type="submit" className="sm-btn sm-btn--primary">
                  <span className="sm-btn__icon">{editingDuty ? Icons.check : Icons.plus}</span>
                  {editingDuty ? 'Lưu cập nhật' : 'Tạo phân công'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showWeeklyDutyModal && (
        <div className="sm-modal-overlay" onClick={() => setShowWeeklyDutyModal(false)}>
          <div className="sm-modal sm-modal--lg sm-modal--duty sm-modal--weekly-duty" onClick={e => e.stopPropagation()}>
            <div className="sm-modal__header">
              <div className="sm-modal__header-icon">{Icons.calendar}</div>
              <div className="sm-modal__header-text">
                <h3>{weeklyScheduleMode === 'training' ? 'Tạo lịch huấn luyện theo tuần' : 'Tạo lịch trực theo tuần'}</h3>
                <p>{weeklyScheduleMode === 'training' ? 'Lên lịch huấn luyện theo ngày và liên kết với chương trình/phân công' : 'Phân công nhanh nhiều ngày cho một quân nhân trong cùng tuần'}</p>
              </div>
              <button className="sm-modal__close" onClick={() => setShowWeeklyDutyModal(false)}>{Icons.x}</button>
            </div>
            <form className="sm-modal__body" onSubmit={(e) => { e.preventDefault(); handleAddWeeklyDuty(); }}>
              <div className="sm-modal__form-grid">
                <div className="sm-modal__form-group">
                  <label>Quân nhân <span className="required">*</span></label>
                  <select value={weeklyDutyForm.soldier_id} onChange={e => setWeeklyDutyForm(prev => ({ ...prev, soldier_id: e.target.value }))} required>
                    <option value="">-- Chọn quân nhân --</option>
                    {soldiers.map(s => <option key={s.soldier_id} value={s.soldier_id}>{s.full_name} — {s.rank}</option>)}
                  </select>
                </div>
                <div className="sm-modal__form-group">
                  <label>Tuần bắt đầu từ <span className="required">*</span></label>
                  <ViDatePicker value={weeklyDutyForm.week_start} onChange={e => setWeeklyDutyForm(prev => ({ ...prev, week_start: e.target.value }))} required />
                </div>
                <div className="sm-modal__form-group">
                  <label>{weeklyScheduleMode === 'training' ? 'Loại huấn luyện mặc định' : 'Loại nhiệm vụ mặc định'}</label>
                  <select
                    value={weeklyDutyForm.type}
                    onChange={e => setWeeklyDutyForm(prev => ({ ...prev, type: e.target.value }))}
                  >
                    {(weeklyScheduleMode === 'training' ? Object.entries(TRAINING_TYPE_OPTIONS) : Object.entries(DUTY_TYPES))
                      .map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                {weeklyScheduleMode !== 'training' && isWeeklyDutyTypeWithShift && (
                  <div className="sm-modal__form-group">
                    <label>Ca trực mặc định</label>
                    <select
                      value={weeklyDutyForm.shift}
                      onChange={e => setWeeklyDutyForm(prev => ({ ...prev, shift: e.target.value }))}
                    >
                      <option value="Sáng">Sáng (06:00 - 12:00)</option>
                      <option value="Chiều">Chiều (12:00 - 18:00)</option>
                      <option value="Đêm">Đêm (18:00 - 06:00)</option>
                      <option value="24h">24 giờ</option>
                    </select>
                  </div>
                )}
                <div className="sm-modal__form-group">
                  <label>{weeklyScheduleMode === 'training' ? 'Giờ bắt đầu buổi huấn luyện' : (isWeeklyDutyTypeWithShift ? 'Giờ vào ca mặc định' : 'Giờ bắt đầu mặc định')}</label>
                  <input type="time" value={weeklyDutyForm.start_time || ''} onChange={e => setWeeklyDutyForm(prev => ({ ...prev, start_time: e.target.value }))} />
                </div>
                <div className="sm-modal__form-group">
                  <label>{weeklyScheduleMode === 'training' ? 'Giờ kết thúc buổi huấn luyện' : (isWeeklyDutyTypeWithShift ? 'Giờ ra ca mặc định' : 'Giờ kết thúc mặc định')}</label>
                  <input type="time" value={weeklyDutyForm.end_time || ''} onChange={e => setWeeklyDutyForm(prev => ({ ...prev, end_time: e.target.value }))} />
                </div>
                {weeklyScheduleMode === 'training' && (
                  <div className="sm-modal__form-group sm-modal__form-group--full">
                    <label>Chương trình huấn luyện (liên kết module Huấn luyện)</label>
                    <select value={weeklyDutyForm.program_id || ''} onChange={e => setWeeklyDutyForm(prev => ({ ...prev, program_id: e.target.value }))}>
                      <option value="">-- Không gắn chương trình --</option>
                      {trainingProgramsForWeekly.map((program) => (
                        <option key={program.program_id} value={program.program_id}>{program.title}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="sm-modal__form-group sm-modal__form-group--full">
                  <label>{weeklyScheduleMode === 'training' ? 'Ngày huấn luyện trong tuần' : 'Ngày trực trong tuần'}</label>
                  <div className="fm-weekly-duty-days">
                    {WEEKDAY_OPTIONS.map((day) => {
                      const checked = weeklyDutyForm.days.includes(day.value);
                      return (
                        <label key={day.value} className={`fm-weekly-duty-day ${checked ? 'is-active' : ''}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setWeeklyDutyForm(prev => {
                                const nextDays = e.target.checked
                                  ? [...prev.days, day.value]
                                  : prev.days.filter(v => v !== day.value);
                                const nextPlans = { ...(prev.day_plans || {}) };
                                if (e.target.checked) {
                                  nextPlans[day.value] = nextPlans[day.value] || buildWeeklyDutyDayPlan(prev);
                                } else {
                                  delete nextPlans[day.value];
                                }
                                return { ...prev, days: nextDays, day_plans: nextPlans };
                              });
                            }}
                          />
                          <span>{day.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                {weeklyDutyForm.days.length > 0 && (
                  <div className="sm-modal__form-group sm-modal__form-group--full">
                    <label>Cấu hình chi tiết theo từng ngày</label>
                    <div className="fm-weekly-duty-day-plans">
                      {[...weeklyDutyForm.days].sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b)).map((dayValue) => {
                        const plan = buildWeeklyDutyDayPlan(weeklyDutyForm.day_plans?.[dayValue] || weeklyDutyForm);
                        const withShift = weeklyScheduleMode !== 'training' && (plan.type === 'TRUC_DOAN' || plan.type === 'TRUC_BAN');
                        return (
                          <div key={dayValue} className="fm-weekly-duty-day-plan">
                            <div className="fm-weekly-duty-day-plan__title">{WEEKDAY_LABEL_MAP[dayValue] || `Ngày ${dayValue}`}</div>
                            <div className="fm-weekly-duty-day-plan__grid">
                              <select
                                value={plan.type}
                                onChange={(e) => {
                                  const type = e.target.value;
                                  setWeeklyDutyForm((prev) => ({
                                    ...prev,
                                    day_plans: {
                                      ...(prev.day_plans || {}),
                                      [dayValue]: {
                                        ...buildWeeklyDutyDayPlan(prev.day_plans?.[dayValue] || prev),
                                        type,
                                        shift: type === 'TRUC_DOAN' || type === 'TRUC_BAN'
                                          ? (prev.day_plans?.[dayValue]?.shift || prev.shift || 'Sáng')
                                          : ''
                                      }
                                    }
                                  }));
                                }}
                              >
                                {(weeklyScheduleMode === 'training' ? Object.entries(TRAINING_TYPE_OPTIONS) : Object.entries(DUTY_TYPES))
                                  .map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                              </select>
                              {withShift ? (
                                <select
                                  value={plan.shift || 'Sáng'}
                                  onChange={(e) => {
                                    const shift = e.target.value;
                                    setWeeklyDutyForm((prev) => ({
                                      ...prev,
                                      day_plans: {
                                        ...(prev.day_plans || {}),
                                        [dayValue]: {
                                          ...buildWeeklyDutyDayPlan(prev.day_plans?.[dayValue] || prev),
                                          shift
                                        }
                                      }
                                    }));
                                  }}
                                >
                                  <option value="Sáng">Sáng</option>
                                  <option value="Chiều">Chiều</option>
                                  <option value="Đêm">Đêm</option>
                                  <option value="24h">24 giờ</option>
                                </select>
                              ) : (
                                <input value="Không áp dụng ca" disabled />
                              )}
                              <input
                                type="time"
                                value={plan.start_time || ''}
                                onChange={(e) => {
                                  const start_time = e.target.value;
                                  setWeeklyDutyForm((prev) => ({
                                    ...prev,
                                    day_plans: {
                                      ...(prev.day_plans || {}),
                                      [dayValue]: {
                                        ...buildWeeklyDutyDayPlan(prev.day_plans?.[dayValue] || prev),
                                        start_time
                                      }
                                    }
                                  }));
                                }}
                              />
                              <input
                                type="time"
                                value={plan.end_time || ''}
                                onChange={(e) => {
                                  const end_time = e.target.value;
                                  setWeeklyDutyForm((prev) => ({
                                    ...prev,
                                    day_plans: {
                                      ...(prev.day_plans || {}),
                                      [dayValue]: {
                                        ...buildWeeklyDutyDayPlan(prev.day_plans?.[dayValue] || prev),
                                        end_time
                                      }
                                    }
                                  }));
                                }}
                              />
                            </div>
                            <textarea
                              value={plan.note || ''}
                              rows={2}
                              placeholder={weeklyScheduleMode === 'training' ? 'Mục tiêu huấn luyện cho ngày này' : 'Ghi chú riêng cho ngày này'}
                              onChange={(e) => {
                                const note = e.target.value;
                                setWeeklyDutyForm((prev) => ({
                                  ...prev,
                                  day_plans: {
                                    ...(prev.day_plans || {}),
                                    [dayValue]: {
                                      ...buildWeeklyDutyDayPlan(prev.day_plans?.[dayValue] || prev),
                                      note
                                    }
                                  }
                                }));
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="sm-modal__form-group sm-modal__form-group--full">
                  <label>{weeklyScheduleMode === 'training' ? 'Mục tiêu huấn luyện mặc định' : 'Ghi chú'}</label>
                  <textarea
                    value={weeklyDutyForm.note}
                    onChange={e => setWeeklyDutyForm(prev => ({ ...prev, note: e.target.value }))}
                    placeholder={weeklyScheduleMode === 'training'
                      ? 'Mục tiêu/ghi chú mặc định cho cả tuần huấn luyện...'
                      : 'Ghi chú mặc định cho cả tuần (sẽ dùng nếu ngày đó chưa có ghi chú riêng)...'}
                    rows={3}
                  />
                </div>
              </div>
              <div className="sm-modal__actions">
                <button type="button" className="sm-btn sm-btn--ghost" onClick={() => setShowWeeklyDutyModal(false)}>Hủy bỏ</button>
                <button type="submit" className="sm-btn sm-btn--primary">
                  <span className="sm-btn__icon">{Icons.plus}</span>
                  {weeklyScheduleMode === 'training' ? 'Tạo lịch huấn luyện tuần' : 'Tạo lịch tuần'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBirthdayGreetingModal && selected && (
        <div className="sm-modal-overlay" onClick={() => setShowBirthdayGreetingModal(false)}>
          <div className="sm-modal sm-modal--lg sm-modal--birthday" onClick={(e) => e.stopPropagation()}>
            <div className="sm-modal__header">
              <div className="sm-modal__header-icon">{Icons.mail}</div>
              <div className="sm-modal__header-text">
                <h3>Gửi lời chúc sinh nhật</h3>
                <p>Mẫu email chuẩn quân đội, có logo và thông tin quân nhân</p>
              </div>
              <button className="sm-modal__close" onClick={() => setShowBirthdayGreetingModal(false)}>{Icons.x}</button>
            </div>
            <div className="sm-modal__body">
              <div className="sm-birthday-mail-preview">
                <div className="sm-birthday-mail-preview__brand">
                  <img src={LogoPng} alt="Quân đội Nhân dân Việt Nam" />
                  <div>
                    <strong>Quân đội Nhân dân Việt Nam</strong>
                    <span>Phòng Chính sách</span>
                  </div>
                </div>
                <div className="sm-birthday-mail-preview__meta">
                  <span>{selected.service_number || '--'} - {selected.full_name || 'Quân nhân'}</span>
                  <span>{selected.rank || '--'} • {selected.unit || '--'}</span>
                </div>
              </div>
              <div className="sm-modal__form-grid">
                <div className="sm-modal__form-group sm-modal__form-group--full">
                  <label>Email nhận lời chúc <span className="required">*</span></label>
                  <input
                    type="email"
                    value={birthdayGreetingForm.recipient_email}
                    onChange={(e) => setBirthdayGreetingForm((prev) => ({ ...prev, recipient_email: e.target.value }))}
                    placeholder="vd: dongchi@qn.local"
                  />
                </div>
                <div className="sm-modal__form-group sm-modal__form-group--full">
                  <label>Nội dung lời chúc</label>
                  <textarea
                    value={birthdayGreetingForm.custom_message}
                    onChange={(e) => setBirthdayGreetingForm((prev) => ({ ...prev, custom_message: e.target.value }))}
                    rows={6}
                    placeholder="Nhập thêm nội dung lời chúc theo đơn vị"
                  />
                </div>
                <div className="sm-modal__form-group sm-modal__form-group--full">
                  <label className="sm-checkbox-inline">
                    <input
                      type="checkbox"
                      checked={birthdayGreetingForm.force_send}
                      onChange={(e) => setBirthdayGreetingForm((prev) => ({ ...prev, force_send: e.target.checked }))}
                    />
                    <span>Cho phép gửi mẫu ngay cả khi chưa đến ngày sinh nhật</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="sm-modal__actions">
              <button type="button" className="sm-btn sm-btn--ghost" onClick={() => setShowBirthdayGreetingModal(false)} disabled={birthdayGreetingSending}>
                Hủy
              </button>
              <button type="button" className="sm-btn sm-btn--primary" onClick={handleSendBirthdayGreeting} disabled={birthdayGreetingSending}>
                <span className="sm-btn__icon">{birthdayGreetingSending ? Icons.refresh : Icons.mail}</span>
                {birthdayGreetingSending ? 'Đang gửi...' : 'Gửi email lời chúc'}
              </button>
            </div>
          </div>
        </div>
      )}

      {fmProfileSoldier && (
        <div className="sm-modal-overlay" onClick={() => setFmProfileSoldier(null)}>
          <div className="sm-modal sm-modal--lg" onClick={e => e.stopPropagation()}>
            <div className="sm-modal__header">
              <div className="sm-modal__header-icon">{Icons.users}</div>
              <div className="sm-modal__header-text">
                <h3>Hồ sơ quân nhân</h3>
                <p>Thông tin chi tiết phục vụ công tác phân công nhiệm vụ</p>
              </div>
              <button className="sm-modal__close" onClick={() => setFmProfileSoldier(null)}>{Icons.x}</button>
            </div>
            <div className="sm-modal__body">
              <div className="sm-modal__form-grid">
                <div className="sm-modal__form-group"><label>Họ tên</label><input value={fmProfileSoldier.full_name || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Mã quân nhân</label><input value={fmProfileSoldier.service_number || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Cấp bậc</label><input value={fmProfileSoldier.rank || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Đơn vị</label><input value={fmProfileSoldier.unit || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Chức vụ</label><input value={fmProfileSoldier.position || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Binh chủng</label><input value={fmProfileSoldier.military_branch || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Ngày sinh</label><input value={fmProfileSoldier.date_of_birth || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Giới tính</label><input value={fmProfileSoldier.gender || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Email</label><input value={fmProfileSoldier.work_email || fmProfileSoldier.personal_email || ''} readOnly /></div>
                <div className="sm-modal__form-group"><label>Số điện thoại</label><input value={fmProfileSoldier.phone || ''} readOnly /></div>
                <div className="sm-modal__form-group sm-modal__form-group--full"><label>Địa chỉ</label><input value={fmProfileSoldier.address || ''} readOnly /></div>
              </div>
            </div>
            <div className="sm-modal__actions">
              <button type="button" className="sm-btn sm-btn--ghost" onClick={() => setFmProfileSoldier(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {showQRModal && qrTarget && (
        <div className="sm-modal-overlay" onClick={() => setShowQRModal(false)}>
          <div className="sm-modal sm-modal--qr" onClick={e => e.stopPropagation()}>
            <div className="sm-modal__header">
              <h3>{Icons.qrCode} Mã QR Quân nhân</h3>
              <button className="sm-modal__close" onClick={() => setShowQRModal(false)}>{Icons.x}</button>
            </div>
            <div className="sm-modal__body sm-qr-body">
              <div className="sm-qr-card">
                <div className="sm-qr-card__qr-group">
                  <div className="sm-qr-card__qr">
                    <span className="sm-qr-card__qr-label">Thông tin quân nhân</span>
                    {qrDataUrl ? <img src={qrDataUrl} alt="QR Info" className="sm-qr-card__img" /> : <div className="sm-qr-card__loading">Đang tạo QR...</div>}
                    <p className="sm-qr-card__hint">Quét để xem đầy đủ thông tin</p>
                  </div>
                  <div className="sm-qr-card__qr">
                    <span className="sm-qr-card__qr-label">Số hiệu quân nhân</span>
                    {qrSerialUrl ? <img src={qrSerialUrl} alt="QR Service Number" className="sm-qr-card__img sm-qr-card__img--serial" /> : <div className="sm-qr-card__loading">Đang tạo QR...</div>}
                    <p className="sm-qr-card__hint">{qrTarget.service_number}</p>
                  </div>
                </div>
                <div className="sm-qr-card__info">
                  <div className="sm-qr-card__title">
                    <div className={`sm-avatar sm-avatar--sm ${qrTarget.soldier_photo ? 'sm-avatar--image' : ''}`}>
                      {qrTarget.soldier_photo ? <img src={qrTarget.soldier_photo} alt="" /> : (qrTarget.full_name || '').split(' ').slice(-2).map(n => n[0]).join('').toUpperCase()}
                    </div>
                    <div><h4>{qrTarget.full_name}</h4><code className="sm-qr-serial">{qrTarget.service_number}</code></div>
                  </div>
                  <div className="sm-qr-card__details">
                    <div className="sm-qr-card__row"><span>{Icons.shield} Cấp bậc</span><span>{qrTarget.rank || '--'}</span></div>
                    <div className="sm-qr-card__row"><span>{Icons.users} Đơn vị</span><span>{qrTarget.unit || '--'}</span></div>
                    <div className="sm-qr-card__row"><span>{Icons.star} Chức vụ</span><span>{qrTarget.position || '--'}</span></div>
                    <div className="sm-qr-card__row"><span>{Icons.tag} Binh chủng</span><span>{qrTarget.branch || '--'}</span></div>
                    <div className="sm-qr-card__row"><span>{Icons.activity} Trạng thái</span><span className={`sm-badge sm-badge--${statusClass(qrTarget.status)}`}>{STATUS_LABELS[qrTarget.status] || qrTarget.status}</span></div>
                    <div className="sm-qr-card__row"><span>{Icons.shield} Mức SSCĐ</span><span className={`sm-badge sm-badge--${readinessClass(qrTarget.readiness_level)}`}>{qrTarget.readiness_level || '--'}</span></div>
                    <div className="sm-qr-card__row"><span>{Icons.calendar} Ngày nhập ngũ</span><span>{qrTarget.enlistment_date ? new Date(qrTarget.enlistment_date).toLocaleDateString('vi-VN') : '--'}</span></div>
                    <div className="sm-qr-card__row"><span>{Icons.mapPin} Quê quán</span><span>{qrTarget.province || '--'}</span></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="sm-modal__footer sm-qr-actions">
              <button className="sm-btn sm-btn--ghost" onClick={() => setShowQRModal(false)}>Đóng</button>
              <button className="sm-btn sm-btn--primary" onClick={() => {
                if (!qrDataUrl) return;
                const a = document.createElement('a'); a.href = qrDataUrl;
                a.download = `QR-Info-${qrTarget.service_number}.png`; a.click();
              }}>{Icons.download} Tải QR Thông tin</button>
              <button className="sm-btn sm-btn--accent" style={{background:'linear-gradient(135deg, #2563eb, #1d4ed8)', color:'#fff'}} onClick={() => {
                if (!qrSerialUrl) return;
                const a = document.createElement('a'); a.href = qrSerialUrl;
                a.download = `QR-SoHieu-${qrTarget.service_number}.png`; a.click();
              }}>{Icons.download} Tải QR Số hiệu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SoldierModule;

