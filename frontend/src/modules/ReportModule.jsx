import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import './ReportModule.css';

let pdfMakeLoaderPromise = null;

const getPdfMake = async () => {
  if (!pdfMakeLoaderPromise) {
    pdfMakeLoaderPromise = Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/vfs_fonts'),
    ]).then(([pdfMakeModule, pdfFontsModule]) => {
      const pdfMake = pdfMakeModule?.default || pdfMakeModule;
      const pdfFonts = pdfFontsModule?.default || pdfFontsModule;
      const embeddedVfs = pdfFonts?.pdfMake?.vfs || pdfFonts?.vfs;
      if (embeddedVfs && !pdfMake.vfs) {
        pdfMake.vfs = embeddedVfs;
      }
      return pdfMake;
    });
  }

  return pdfMakeLoaderPromise;
};

/* ============================================
   SVG ICONS
   ============================================ */
const Icons = {
  dashboard: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  target: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
  shield: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  tool: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>,
  award: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7"/><polyline points="8.21,13.89 7,23 12,20 17,23 15.79,13.88"/></svg>,
  server: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>,
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  zap: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10 13,2"/></svg>,
  download: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  file: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>,
  fileText: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10,9 9,9 8,9"/></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20,6 9,17 4,12"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>,
  trendUp: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,6 13.5,15.5 8.5,10.5 1,18"/><polyline points="17,6 23,6 23,12"/></svg>,
  trendDown: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,18 13.5,8.5 8.5,13.5 1,6"/><polyline points="17,18 23,18 23,12"/></svg>,
  alertTriangle: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  chart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  pieChart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,4 23,10 17,10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  calendar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  activity: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/></svg>,
  x: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  info: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
  checkCircle: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/></svg>,
  star: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26 12,2"/></svg>,
  barChart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>,
  clipboard: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>,
  brain: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2z"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>,
};

/* ============================================
   NAV ITEMS
   ============================================ */
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: Icons.dashboard },
  { id: 'soldiers', label: 'Quân nhân', icon: Icons.users },
  { id: 'training', label: 'Huấn luyện', icon: Icons.target },
  { id: 'equipment', label: 'Trang bị', icon: Icons.shield },
  { id: 'maintenance', label: 'Bảo dưỡng', icon: Icons.tool },
  { id: 'export', label: 'Xuất báo cáo', icon: Icons.download },
];

const CORE_SECTIONS = new Set(NAV_ITEMS.map((item) => item.id));

/* ============================================
   HELPER: format date
   ============================================ */
const fmtDate = (d) => {
  if (!d) return '--';
  const dt = new Date(d);
  return dt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const fmtDateTime = (d) => {
  if (!d) return '--';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '--';
  return dt.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const normalizeTrainingReport = (raw) => {
  if (!raw) {
    return {
      assignments: { total: 0, completed: 0, inProgress: 0, notStarted: 0 },
      calendar: [],
      avgFitnessScore: null,
    };
  }

  if (raw.assignments) {
    return {
      assignments: {
        total: Number(raw.assignments.total || 0),
        completed: Number(raw.assignments.completed || 0),
        inProgress: Number(raw.assignments.inProgress || 0),
        notStarted: Number(raw.assignments.notStarted || 0),
      },
      calendar: Array.isArray(raw.calendar) ? raw.calendar : [],
      avgFitnessScore: raw.avgFitnessScore ?? raw.avgScore ?? null,
    };
  }

  const assignmentStatus = raw.assignmentStatus || {};
  const completed = Number(
    assignmentStatus.completed || assignmentStatus.done || assignmentStatus['Hoàn thành'] || assignmentStatus['Da hoan thanh'] || 0
  );
  const inProgress = Number(
    assignmentStatus.in_progress || assignmentStatus.inProgress || assignmentStatus.processing || assignmentStatus['Đang thực hiện'] || assignmentStatus['Dang thuc hien'] || 0
  );
  const notStarted = Number(
    assignmentStatus.not_started || assignmentStatus.pending || assignmentStatus['Chưa bắt đầu'] || assignmentStatus['Chua bat dau'] || 0
  );
  const total = Number(raw.total || (completed + inProgress + notStarted));

  const calendar = Array.isArray(raw.calendar)
    ? raw.calendar.map((item) => ({
        title: item.title || item.training_type || item.name || 'Huấn luyện',
        date: item.date || item.training_date || item.start_date,
        location: item.location || item.unit || item.status,
      }))
    : [];

  return {
    assignments: {
      total,
      completed,
      inProgress,
      notStarted: Math.max(0, notStarted || (total - completed - inProgress)),
    },
    calendar,
    avgFitnessScore: raw.avgFitnessScore ?? raw.avgScore ?? null,
  };
};

const normalizeMaintenanceReport = (raw) => {
  if (!raw) {
    return {
      statusBreakdown: { total: 0, completed: 0, scheduled: 0, inProgress: 0, overdue: 0 },
      upcoming: [],
    };
  }

  if (raw.statusBreakdown) {
    return {
      statusBreakdown: {
        total: Number(raw.statusBreakdown.total || 0),
        completed: Number(raw.statusBreakdown.completed || 0),
        scheduled: Number(raw.statusBreakdown.scheduled || 0),
        inProgress: Number(raw.statusBreakdown.inProgress || 0),
        overdue: Number(raw.statusBreakdown.overdue || 0),
      },
      upcoming: Array.isArray(raw.upcoming) ? raw.upcoming : [],
    };
  }

  const byStatus = raw.byStatus || {};
  const completed = Number(byStatus.completed || byStatus.done || byStatus['Hoàn thành'] || byStatus['Da hoan thanh'] || 0);
  const scheduled = Number(byStatus.scheduled || byStatus.planned || byStatus['Đã lên lịch'] || byStatus['Da len lich'] || 0);
  const inProgress = Number(byStatus.in_progress || byStatus.inProgress || byStatus.processing || byStatus['Đang thực hiện'] || byStatus['Dang thuc hien'] || 0);
  const overdue = Number(byStatus.overdue || byStatus.late || byStatus['Quá hạn'] || byStatus['Qua han'] || 0);
  const total = Number(raw.total || Object.values(byStatus).reduce((acc, n) => acc + Number(n || 0), 0));

  const upcoming = Array.isArray(raw.upcoming)
    ? raw.upcoming.map((item) => ({
        equipment_name: item.equipment_name || item.name || item.equipment_id || '--',
        date: item.date || item.scheduled_date || item.next_due_date,
        type: item.type || item.status || item.description || '--',
      }))
    : [];

  return {
    statusBreakdown: { total, completed, scheduled, inProgress, overdue },
    upcoming,
  };
};

const toCsv = (rows, columns) => {
  const escapeCell = (v) => {
    const value = v === undefined || v === null ? '' : String(v);
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCell(row[c.key])).join(','));
  return [header, ...lines].join('\n');
};

const downloadFile = (content, filename, mime) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const getPeriodStart = (period) => {
  const now = new Date();
  const start = new Date(now);
  if (period === 'week') {
    start.setDate(now.getDate() - 7);
    return start;
  }
  if (period === 'month') {
    start.setMonth(now.getMonth() - 1);
    return start;
  }
  if (period === 'quarter') {
    start.setMonth(now.getMonth() - 3);
    return start;
  }
  if (period === 'year') {
    start.setFullYear(now.getFullYear() - 1);
    return start;
  }
  return null;
};

const isInPeriod = (dateValue, period) => {
  if (!period || period === 'all') return true;
  if (!dateValue) return false;
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return false;
  const start = getPeriodStart(period);
  if (!start) return true;
  return dt >= start;
};

const getPeriodRanges = (period) => {
  const now = new Date();
  if (!period || period === 'all') {
    return { currentStart: null, previousStart: null, previousEnd: null, currentEnd: now };
  }

  const currentStart = getPeriodStart(period);
  if (!currentStart) {
    return { currentStart: null, previousStart: null, previousEnd: null, currentEnd: now };
  }

  const diff = now.getTime() - currentStart.getTime();
  const previousEnd = new Date(currentStart.getTime() - 1);
  const previousStart = new Date(currentStart.getTime() - diff);
  return { currentStart, previousStart, previousEnd, currentEnd: now };
};

const toArraySafe = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.rows)) return value.rows;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.results)) return value.results;
  return [];
};

const normalizeStatusText = (value) => String(value || '').trim().toLowerCase();

const buildTrainingSummaryFromRaw = (reportPayload, scheduleRows = [], assignmentRows = [], sessionRows = [], resultRows = []) => {
  const normalizedFromReport = normalizeTrainingReport(reportPayload);
  const scheduleList = toArraySafe(scheduleRows).map((item) => ({
    title: item.title || item.training_type || item.name || 'Huấn luyện',
    date: item.date || item.training_date || item.start_date,
    location: item.location || item.unit || item.status || '--',
    status: item.status || '--'
  }));
  const sessionList = toArraySafe(sessionRows).map((item) => ({
    title: item.title || item.training_type || item.name || 'Huấn luyện',
    date: item.date || item.training_date || item.start_date,
    location: item.location || item.unit || item.status || '--',
    status: item.status || '--'
  }));

  const assignments = toArraySafe(assignmentRows);
  const assignmentCounts = assignments.reduce((acc, item) => {
    const key = normalizeStatusText(item?.status);
    if (key === 'completed' || key === 'hoàn thành' || key === 'da hoan thanh') {
      acc.completed += 1;
    } else if (key === 'in_progress' || key === 'đang thực hiện' || key === 'dang thuc hien' || key === 'processing') {
      acc.inProgress += 1;
    } else {
      acc.notStarted += 1;
    }
    return acc;
  }, { completed: 0, inProgress: 0, notStarted: 0 });

  const assignmentTotal = assignments.length;
  const sessions = toArraySafe(sessionRows);
  const sessionCounts = sessions.reduce((acc, item) => {
    const key = normalizeStatusText(item?.status);
    if (key === 'completed' || key === 'hoàn thành' || key === 'da hoan thanh') {
      acc.completed += 1;
    } else if (key === 'in_progress' || key === 'in-progress' || key === 'đang thực hiện' || key === 'dang thuc hien' || key === 'processing') {
      acc.inProgress += 1;
    } else {
      acc.notStarted += 1;
    }
    return acc;
  }, { completed: 0, inProgress: 0, notStarted: 0 });
  const sessionTotal = sessions.length;

  const avgScoreFromResults = (() => {
    const scoreValues = toArraySafe(resultRows)
      .map((item) => Number(item?.total_score))
      .filter((value) => Number.isFinite(value));
    if (!scoreValues.length) return null;
    const sum = scoreValues.reduce((acc, value) => acc + value, 0);
    return Number((sum / scoreValues.length).toFixed(1));
  })();

  return {
    assignments: {
      total: assignmentTotal || sessionTotal || normalizedFromReport.assignments.total,
      completed: assignmentTotal ? assignmentCounts.completed : (sessionTotal ? sessionCounts.completed : normalizedFromReport.assignments.completed),
      inProgress: assignmentTotal ? assignmentCounts.inProgress : (sessionTotal ? sessionCounts.inProgress : normalizedFromReport.assignments.inProgress),
      notStarted: assignmentTotal ? assignmentCounts.notStarted : (sessionTotal ? sessionCounts.notStarted : normalizedFromReport.assignments.notStarted),
    },
    calendar: scheduleList.length ? scheduleList : (sessionList.length ? sessionList : normalizedFromReport.calendar),
    avgFitnessScore: normalizedFromReport.avgFitnessScore ?? avgScoreFromResults,
  };
};

const buildMaintenanceSummaryFromRaw = (reportPayload, scheduleRows = [], historyRows = []) => {
  const normalizedFromReport = normalizeMaintenanceReport(reportPayload);
  const schedules = toArraySafe(scheduleRows);
  const history = toArraySafe(historyRows);

  const statusBreakdown = schedules.reduce((acc, item) => {
    const key = normalizeStatusText(item?.status);
    if (key === 'completed' || key === 'hoàn thành' || key === 'da hoan thanh') acc.completed += 1;
    else if (key === 'in_progress' || key === 'đang thực hiện' || key === 'dang thuc hien') acc.inProgress += 1;
    else if (key === 'overdue' || key === 'quá hạn' || key === 'qua han') acc.overdue += 1;
    else acc.scheduled += 1;
    return acc;
  }, { completed: 0, scheduled: 0, inProgress: 0, overdue: 0 });

  const upcoming = schedules
    .map((item) => ({
      equipment_name: item?.equipment?.name || item?.equipment_name || item?.name || '--',
      date: item?.scheduled_date || item?.next_due_date || item?.date,
      type: item?.maintenance_type || item?.type || item?.status || '--',
      status: item?.status || '--',
      technician: item?.technician || item?.technician_name || '--'
    }))
    .filter((item) => item.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const totalFromRaw = schedules.length || history.length;
  return {
    statusBreakdown: {
      total: totalFromRaw || normalizedFromReport.statusBreakdown.total,
      completed: totalFromRaw ? statusBreakdown.completed : normalizedFromReport.statusBreakdown.completed,
      scheduled: totalFromRaw ? statusBreakdown.scheduled : normalizedFromReport.statusBreakdown.scheduled,
      inProgress: totalFromRaw ? statusBreakdown.inProgress : normalizedFromReport.statusBreakdown.inProgress,
      overdue: totalFromRaw ? statusBreakdown.overdue : normalizedFromReport.statusBreakdown.overdue,
    },
    upcoming: upcoming.length ? upcoming : normalizedFromReport.upcoming,
  };
};

const fmtTrend = (current = 0, previous = 0) => {
  const delta = Number(current || 0) - Number(previous || 0);
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const percent = previous > 0 ? Math.round((Math.abs(delta) / previous) * 100) : (delta !== 0 ? 100 : 0);
  return { delta, direction, percent, current, previous };
};

const makePieSlicePath = (cx, cy, radius, startAngle, endAngle) => {
  const startX = cx + radius * Math.cos(startAngle);
  const startY = cy + radius * Math.sin(startAngle);
  const endX = cx + radius * Math.cos(endAngle);
  const endY = cy + radius * Math.sin(endAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY}`;
};

const SvgPieChart = ({ data, title }) => {
  const size = 180;
  const radius = 62;
  const strokeWidth = 24;
  const center = size / 2;
  const total = data.reduce((acc, item) => acc + Number(item.value || 0), 0);
  let currentAngle = -Math.PI / 2;

  return (
    <div className="rpt-svg-chart">
      <svg viewBox={`0 0 ${size} ${size}`} className="rpt-svg-chart__canvas" aria-label={title}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="#e7eeea" strokeWidth={strokeWidth} />
        {total > 0 ? (
          data.map((item, idx) => {
            const value = Number(item.value || 0);
            const angle = (value / total) * Math.PI * 2;
            const startAngle = currentAngle;
            const endAngle = currentAngle + angle;
            const midAngle = startAngle + angle / 2;
            const labelRadius = radius - strokeWidth / 2;
            currentAngle = endAngle;
            const percent = Math.round((value / total) * 100);
            return (
              <g key={`${item.label}-${idx}`}>
                <path
                  d={makePieSlicePath(center, center, radius, startAngle, endAngle)}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />
                {percent >= 7 && (
                  <text
                    x={center + labelRadius * Math.cos(midAngle)}
                    y={center + labelRadius * Math.sin(midAngle) + 3}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#21352b"
                    fontWeight="700"
                  >
                    {percent}%
                  </text>
                )}
              </g>
            );
          })
        ) : (
          <circle cx={center} cy={center} r={radius} fill="none" stroke="#e6ece8" strokeWidth={strokeWidth} />
        )}
        <circle cx={center} cy={center} r={33} fill="#fff" />
        <text x={center} y={center + 4} textAnchor="middle" fontSize="13" fill="#1F3A2D" fontWeight="700">{total}</text>
      </svg>
      <div className="rpt-svg-chart__legend">
        {data.map((item) => (
          <div key={item.label} className="rpt-svg-chart__legend-item">
            <span style={{ backgroundColor: item.color }} />
            <small>{item.label}</small>
            <strong>{item.value} ({total > 0 ? Math.round((Number(item.value || 0) / total) * 100) : 0}%)</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

const SvgBarChart = ({ data, title, barColor = '#4CAF50' }) => {
  const chartWidth = 520;
  const chartHeight = 220;
  const padding = { top: 12, right: 16, bottom: 44, left: 16 };
  const plotHeight = chartHeight - padding.top - padding.bottom;
  const plotWidth = chartWidth - padding.left - padding.right;
  const normalized = data.slice(0, 8);
  const maxVal = Math.max(1, ...normalized.map((item) => Number(item.value || 0)));
  const barGap = 10;
  const barWidth = normalized.length > 0 ? (plotWidth - barGap * (normalized.length - 1)) / normalized.length : 0;

  return (
    <div className="rpt-svg-chart rpt-svg-chart--bar" aria-label={title}>
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="rpt-svg-chart__canvas rpt-svg-chart__canvas--wide">
        <line x1={padding.left} y1={chartHeight - padding.bottom} x2={chartWidth - padding.right} y2={chartHeight - padding.bottom} stroke="#dce5df" strokeWidth="1" />
        {normalized.map((item, idx) => {
          const value = Number(item.value || 0);
          const height = (value / maxVal) * plotHeight;
          const x = padding.left + idx * (barWidth + barGap);
          const y = chartHeight - padding.bottom - height;
          return (
            <g key={item.label}>
              <rect x={x} y={y} width={barWidth} height={height} rx="4" fill={barColor} opacity="0.85" />
              <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fontSize="11" fill="#1F3A2D">{value}</text>
              <text x={x + barWidth / 2} y={chartHeight - 20} textAnchor="middle" fontSize="10" fill="#6B7B72">
                {(item.label || '').length > 14 ? `${item.label.slice(0, 14)}...` : item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ============================================
   REPORT MODULE
   ============================================ */
const ReportModule = () => {
  const { section: urlSection } = useParams();
  const navigate = useNavigate();
  const activeSection = CORE_SECTIONS.has(urlSection || 'dashboard') ? (urlSection || 'dashboard') : 'dashboard';
  const setActiveSection = useCallback((section) => {
    if (section === 'dashboard') navigate('/admin/reports');
    else navigate(`/admin/reports/${section}`);
  }, [navigate]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // data stores
  const [soldiers, setSoldiers] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [soldierReport, setSoldierReport] = useState(null);
  const [equipmentReport, setEquipmentReport] = useState(null);
  const [trainingReport, setTrainingReport] = useState(null);
  const [maintenanceReport, setMaintenanceReport] = useState(null);
  const [complianceReport, setComplianceReport] = useState(null);
  const [trainingAssignments, setTrainingAssignments] = useState([]);
  const [trainingScheduleRows, setTrainingScheduleRows] = useState([]);
  const [trainingSessionRows, setTrainingSessionRows] = useState([]);
  const [trainingResultRows, setTrainingResultRows] = useState([]);
  const [maintenanceSchedules, setMaintenanceSchedules] = useState([]);
  const [maintenanceHistoryRows, setMaintenanceHistoryRows] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [aiInsights, setAiInsights] = useState(null);

  // filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterUnit, setFilterUnit] = useState('all');
  const [filterPeriod, setFilterPeriod] = useState('all');
  const [dashboardPeriod, setDashboardPeriod] = useState('month');
  const [notificationPriority, setNotificationPriority] = useState('all');
  const [notificationReadState, setNotificationReadState] = useState('all');
  const [soldierDateFrom, setSoldierDateFrom] = useState('');
  const [soldierDateTo, setSoldierDateTo] = useState('');
  const [maintenanceFilterStatus, setMaintenanceFilterStatus] = useState('all');
  const [maintenanceFilterPeriod, setMaintenanceFilterPeriod] = useState('month');
  const [maintenanceSearch, setMaintenanceSearch] = useState('');
  const [compliancePeriod, setCompliancePeriod] = useState('month');
  const [complianceUnit, setComplianceUnit] = useState('all');
  const [complianceStatus, setComplianceStatus] = useState('all');

  const dashboardPeriodLabel = useMemo(() => {
    const labels = {
      week: '7 ngày gần nhất',
      month: '30 ngày gần nhất',
      quarter: '90 ngày gần nhất',
      year: '1 năm gần nhất',
    };
    return labels[dashboardPeriod] || '30 ngày gần nhất';
  }, [dashboardPeriod]);

  // export
  const [exportConfig, setExportConfig] = useState({
    type: 'soldier', format: 'pdf', period: 'month',
    includeCharts: true, includeSummary: true,
  });

  useEffect(() => {
    if (urlSection && !CORE_SECTIONS.has(urlSection)) {
      navigate('/admin/reports', { replace: true });
    }
  }, [navigate, urlSection]);

  // --- data loading ---
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [soldiersRes, equipRes, dashRes, reportSoldierRes, reportEquipRes, reportTrainingRes, reportMaintenanceRes, trainingAssignmentsRes, trainingScheduleRes, trainingSessionsRes, trainingResultsRes, maintenanceSchedulesRes, maintenanceHistoryRes] = await Promise.all([
        api.soldiers.list().catch(() => ({ data: [] })),
        api.equipment.list().catch(() => ({ data: [] })),
        api.reports.dashboard().catch(() => null),
        api.reports.soldiers().catch(() => null),
        api.reports.equipment().catch(() => null),
        api.reports.training().catch(() => null),
        api.reports.maintenance().catch(() => null),
        api.training.assignments.list().catch(() => ({ data: [] })),
        api.training.schedule().catch(() => ({ data: [] })),
        api.training.sessions.list({ page: 1, pageSize: 500 }).catch(() => ({ items: [] })),
        api.training.results.list({ page: 1, pageSize: 1000 }).catch(() => ({ items: [] })),
        api.equipment.maintenanceSchedules().catch(() => ({ data: [] })),
        api.equipment.maintenanceHistoryList().catch(() => ({ data: [] })),
      ]);
      setSoldiers(soldiersRes.data || soldiersRes || []);
      setEquipment(equipRes.data || equipRes || []);
      setDashboardData(dashRes);
      setSoldierReport(reportSoldierRes);
      setEquipmentReport(reportEquipRes);
      setTrainingReport(reportTrainingRes);
      setMaintenanceReport(reportMaintenanceRes);
      setTrainingAssignments(toArraySafe(trainingAssignmentsRes));
      setTrainingScheduleRows(toArraySafe(trainingScheduleRes));
      setTrainingSessionRows(toArraySafe(trainingSessionsRes));
      setTrainingResultRows(toArraySafe(trainingResultsRes));
      setMaintenanceSchedules(toArraySafe(maintenanceSchedulesRes));
      setMaintenanceHistoryRows(toArraySafe(maintenanceHistoryRes));
    } catch (err) { console.error('Load data error:', err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const loadComplianceReport = useCallback(async () => {
    try {
      const response = await api.reports.compliance({
        period: compliancePeriod,
        unit: complianceUnit,
        status: complianceStatus
      });
      setComplianceReport(response || null);
    } catch {
      setComplianceReport(null);
    }
  }, [compliancePeriod, complianceStatus, complianceUnit]);

  useEffect(() => {
    loadComplianceReport();
  }, [loadComplianceReport]);

  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- computed stats ---
  const soldierStats = useMemo(() => {
    const arr = Array.isArray(soldiers) ? soldiers : [];
    const total = arr.length;
    const byUnit = {};
    const byRank = {};
    const byStatus = { active: 0, inactive: 0, onLeave: 0 };
    arr.forEach(s => {
      byUnit[s.unit || 'Chưa phân bổ'] = (byUnit[s.unit || 'Chưa phân bổ'] || 0) + 1;
      byRank[s.rank || 'Khác'] = (byRank[s.rank || 'Khác'] || 0) + 1;
      if (s.status === 'inactive' || s.status === 'discharged') byStatus.inactive++;
      else if (s.status === 'on_leave') byStatus.onLeave++;
      else byStatus.active++;
    });
    return { total, byUnit, byRank, byStatus };
  }, [soldiers]);

  const equipStats = useMemo(() => {
    const arr = Array.isArray(equipment) ? equipment : [];
    const total = arr.length;
    const byStatus = { operational: 0, maintenance: 0, damaged: 0 };
    const byCategory = {};
    arr.forEach(e => {
      if (e.status === 'maintenance' || e.status === 'under_maintenance') byStatus.maintenance++;
      else if (e.status === 'damaged' || e.status === 'broken') byStatus.damaged++;
      else byStatus.operational++;
      const cat = e.category || e.type || 'Khác';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
    });
    return { total, byStatus, byCategory };
  }, [equipment]);

  const trainingSummary = useMemo(
    () => buildTrainingSummaryFromRaw(trainingReport, trainingScheduleRows, trainingAssignments, trainingSessionRows, trainingResultRows),
    [trainingReport, trainingScheduleRows, trainingAssignments, trainingSessionRows, trainingResultRows]
  );
  const maintenanceSummary = useMemo(
    () => buildMaintenanceSummaryFromRaw(maintenanceReport, maintenanceSchedules, maintenanceHistoryRows),
    [maintenanceReport, maintenanceSchedules, maintenanceHistoryRows]
  );

  const filteredTrainingCalendar = useMemo(
    () => (trainingSummary.calendar || []).filter((item) => {
      const dateValue = item.date || item.training_date || item.start_date;
      return dateValue ? isInPeriod(dateValue, filterPeriod) : true;
    }),
    [trainingSummary.calendar, filterPeriod]
  );

  const trainingSectionAssignments = useMemo(() => {
    const sourceRows = toArraySafe(trainingAssignments).length
      ? toArraySafe(trainingAssignments)
      : toArraySafe(trainingSessionRows);
    const rows = sourceRows.filter((row) => {
      const dateValue = row.assigned_date || row.created_at || row.updated_at || row.date || row.training_date;
      return dateValue ? isInPeriod(dateValue, filterPeriod) : true;
    });
    const counts = rows.reduce((acc, item) => {
      const status = normalizeStatusText(item.status);
      if (status === 'completed' || status === 'hoàn thành' || status === 'da hoan thanh') acc.completed += 1;
      else if (status === 'in_progress' || status === 'đang thực hiện' || status === 'dang thuc hien' || status === 'processing') acc.inProgress += 1;
      else acc.notStarted += 1;
      return acc;
    }, { total: rows.length, completed: 0, inProgress: 0, notStarted: 0 });
    return counts;
  }, [trainingAssignments, trainingSessionRows, filterPeriod]);

  const filteredMaintenanceUpcoming = useMemo(() => {
    const source = toArraySafe(maintenanceSummary.upcoming);
    const term = String(maintenanceSearch || '').trim().toLowerCase();
    return source.filter((item) => {
      const dateValue = item.date || item.scheduled_date || item.next_due_date;
      const status = normalizeStatusText(item.status || item.type);
      const matchPeriod = isInPeriod(dateValue, maintenanceFilterPeriod);
      const matchStatus = maintenanceFilterStatus === 'all' || status.includes(maintenanceFilterStatus);
      const matchText = !term || `${item.equipment_name || ''} ${item.type || ''} ${item.technician || ''}`.toLowerCase().includes(term);
      return matchPeriod && matchStatus && matchText;
    });
  }, [maintenanceSummary.upcoming, maintenanceFilterPeriod, maintenanceFilterStatus, maintenanceSearch]);

  const filteredSoldiers = useMemo(() => {
    return (Array.isArray(soldiers) ? soldiers : []).filter((s) => {
      const matchSearch = !searchTerm || (s.full_name || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchUnit = filterUnit === 'all' || s.unit === filterUnit;
      const enlistDateRaw = s.enlistment_date || s.created_at;
      const enlistDate = enlistDateRaw ? new Date(enlistDateRaw) : null;
      const validEnlistDate = enlistDate && !Number.isNaN(enlistDate.getTime()) ? enlistDate : null;
      const from = soldierDateFrom ? new Date(`${soldierDateFrom}T00:00:00`) : null;
      const to = soldierDateTo ? new Date(`${soldierDateTo}T23:59:59`) : null;
      const matchFrom = !from || (validEnlistDate ? validEnlistDate >= from : false);
      const matchTo = !to || (validEnlistDate ? validEnlistDate <= to : false);
      return matchSearch && matchUnit && matchFrom && matchTo;
    });
  }, [soldiers, searchTerm, filterUnit, soldierDateFrom, soldierDateTo]);

  const soldierSectionStats = useMemo(() => {
    const scoped = Array.isArray(filteredSoldiers) ? filteredSoldiers : [];
    const total = scoped.length;
    const active = scoped.filter((s) => String(s.status || '').toLowerCase() === 'active').length;
    const onLeave = scoped.filter((s) => String(s.status || '').toLowerCase() === 'on_leave').length;

    const notReady = scoped.filter((s) => {
      const status = String(s.status || '').toLowerCase();
      const readiness = String(s.readiness_level || '').toLowerCase();
      const byStatus = status === 'inactive' || status === 'discharged' || status === 'retired' || status === 'suspended';
      const byReadiness = ['thap', 'khong san sang', 'chua san sang', 'can cai thien', 'low', 'not_ready', 'unready']
        .some((token) => readiness.includes(token));
      return byStatus || byReadiness;
    }).length;

    return { total, active, onLeave, notReady };
  }, [filteredSoldiers]);

  const soldierUnitChartData = useMemo(() => {
    const byUnit = {};
    (Array.isArray(filteredSoldiers) ? filteredSoldiers : []).forEach((s) => {
      const unit = s.unit || 'Chưa phân đơn vị';
      byUnit[unit] = (byUnit[unit] || 0) + 1;
    });
    return Object.entries(byUnit)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [filteredSoldiers]);

  const soldierStatusChartData = useMemo(() => {
    return [
      { label: 'Đang tại ngũ', value: soldierSectionStats.active, color: '#2563EB' },
      { label: 'Nghỉ phép', value: soldierSectionStats.onLeave, color: '#F59E0B' },
      { label: 'Chưa sẵn sàng', value: soldierSectionStats.notReady, color: '#DC2626' },
    ];
  }, [soldierSectionStats.active, soldierSectionStats.onLeave, soldierSectionStats.notReady]);

  const handleSoldierExport = () => {
    const rows = (Array.isArray(filteredSoldiers) ? filteredSoldiers : []).map((s) => ({
      ho_ten: s.full_name || '',
      cap_bac: s.rank || '',
      don_vi: s.unit || '',
      chuc_vu: s.position || '',
      trang_thai: s.status === 'active' ? 'Tại ngũ' : s.status === 'on_leave' ? 'Nghỉ phép' : 'Chưa sẵn sàng',
      ngay_nhap_ngu: fmtDate(s.enlistment_date || s.created_at),
    }));

    if (!rows.length) {
      notify('Không có dữ liệu quân nhân theo bộ lọc hiện tại.', 'warning');
      return;
    }

    const columns = [
      { key: 'ho_ten', label: 'Ho ten' },
      { key: 'cap_bac', label: 'Cap bac' },
      { key: 'don_vi', label: 'Don vi' },
      { key: 'chuc_vu', label: 'Chuc vu' },
      { key: 'trang_thai', label: 'Trang thai' },
      { key: 'ngay_nhap_ngu', label: 'Ngay nhap ngu' },
    ];

    const csv = toCsv(rows, columns);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(csv, `soldier-report-${stamp}.csv`, 'text/csv;charset=utf-8');
    notify('Đã xuất báo cáo quân nhân theo bộ lọc hiện tại.');
  };

  const complianceUnitOptions = useMemo(() => {
    const units = new Set((Array.isArray(soldiers) ? soldiers : []).map((item) => item?.unit).filter(Boolean));
    return Array.from(units).sort();
  }, [soldiers]);

  const handleComplianceExport = useCallback(async () => {
    try {
      const csv = await api.reports.complianceCsv({
        period: compliancePeriod,
        unit: complianceUnit,
        status: complianceStatus
      });
      const stamp = new Date().toISOString().slice(0, 10);
      downloadFile(csv, `compliance-report-${stamp}.csv`, 'text/csv;charset=utf-8');
      notify('Đã xuất báo cáo khen thưởng/kỷ luật.');
    } catch {
      notify('Không thể xuất báo cáo khen thưởng/kỷ luật.', 'error');
    }
  }, [compliancePeriod, complianceStatus, complianceUnit]);

  const filteredEquipment = useMemo(() => {
    return (Array.isArray(equipment) ? equipment : []).filter((e) => {
      const matchSearch = !searchTerm || (e.name || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = filterStatus === 'all' ||
        (filterStatus === 'operational' && (!e.status || e.status === 'operational')) ||
        (filterStatus === 'maintenance' && (e.status === 'maintenance' || e.status === 'under_maintenance')) ||
        (filterStatus === 'damaged' && (e.status === 'damaged' || e.status === 'broken'));
      return matchSearch && matchStatus;
    });
  }, [equipment, searchTerm, filterStatus]);

  const filteredAuditLogs = useMemo(() => {
    return (Array.isArray(auditLogs) ? auditLogs : []).filter((l) => {
      if (!searchTerm) return true;
      return JSON.stringify(l).toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [auditLogs, searchTerm]);

  const filteredNotifications = useMemo(() => {
    return (Array.isArray(notifications) ? notifications : []).filter((n) => {
      const text = `${n.title || ''} ${n.message || ''} ${n.content || ''}`.toLowerCase();
      const matchText = !searchTerm || text.includes(searchTerm.toLowerCase());
      const normalizedPriority = (n.priority || '').toLowerCase();
      const isHigh = normalizedPriority === 'high' || normalizedPriority === 'urgent';
      const matchPriority = notificationPriority === 'all' ||
        (notificationPriority === 'high' && isHigh) ||
        (notificationPriority === 'normal' && !isHigh);
      const isRead = n.status === 'read';
      const matchReadState = notificationReadState === 'all' ||
        (notificationReadState === 'read' && isRead) ||
        (notificationReadState === 'unread' && !isRead);
      return matchText && matchPriority && matchReadState;
    });
  }, [notifications, searchTerm, notificationPriority, notificationReadState]);

  const skillsSummary = useMemo(() => {
    const skillCount = {};
    const certCount = {};
    let withSkills = 0;

    (Array.isArray(soldiers) ? soldiers : []).forEach((s) => {
      const skills = Array.isArray(s.skills) ? s.skills : [];
      const certs = Array.isArray(s.certifications) ? s.certifications : [];
      if (skills.length > 0) withSkills += 1;
      skills.forEach((sk) => {
        const key = (typeof sk === 'string' ? sk : sk?.name) || 'Khác';
        skillCount[key] = (skillCount[key] || 0) + 1;
      });
      certs.forEach((c) => {
        const key = (typeof c === 'string' ? c : c?.name) || 'Khác';
        certCount[key] = (certCount[key] || 0) + 1;
      });
    });

    const topSkills = Object.entries(skillCount).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const topCerts = Object.entries(certCount).sort((a, b) => b[1] - a[1]).slice(0, 8);

    return {
      withSkills,
      withoutSkills: Math.max(0, soldierStats.total - withSkills),
      topSkills,
      topCerts,
      totalSkillTags: Object.values(skillCount).reduce((acc, n) => acc + n, 0),
      totalCertTags: Object.values(certCount).reduce((acc, n) => acc + n, 0),
    };
  }, [soldiers, soldierStats.total]);

  const topUnits = useMemo(() => {
    return Object.entries(soldierStats.byUnit).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [soldierStats.byUnit]);

  const topEquipmentCategories = useMemo(() => {
    return Object.entries(equipStats.byCategory).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [equipStats.byCategory]);

  const readinessRate = useMemo(() => {
    if (soldierStats.total <= 0) return 0;
    return Math.round((soldierStats.byStatus.active / soldierStats.total) * 100);
  }, [soldierStats.byStatus.active, soldierStats.total]);

  const equipmentHealthRate = useMemo(() => {
    if (equipStats.total <= 0) return 0;
    return Math.round((equipStats.byStatus.operational / equipStats.total) * 100);
  }, [equipStats.byStatus.operational, equipStats.total]);

  const maintenanceRiskRate = useMemo(() => {
    if (equipStats.total <= 0) return 0;
    const riskCount = (maintenanceSummary.statusBreakdown.overdue || 0) + (equipStats.byStatus.damaged || 0);
    return Math.min(100, Math.round((riskCount / equipStats.total) * 100));
  }, [maintenanceSummary.statusBreakdown.overdue, equipStats.byStatus.damaged, equipStats.total]);

  const readinessState = readinessRate >= 90 ? 'Mức cao' : readinessRate >= 70 ? 'Theo dõi' : 'Cảnh báo';
  const equipmentState = equipmentHealthRate >= 85 ? 'Ổn định' : equipmentHealthRate >= 65 ? 'Cần tối ưu' : 'Cảnh báo';
  const maintenanceState = maintenanceRiskRate <= 10 ? 'Kiểm soát tốt' : maintenanceRiskRate <= 25 ? 'Theo dõi' : 'Nguy cơ cao';
  const maintenanceSafetyRate = Math.max(0, 100 - maintenanceRiskRate);

  const countCompareByDate = useCallback((items, dateExtractor, predicate = () => true) => {
    const ranges = getPeriodRanges(dashboardPeriod);
    if (!ranges.currentStart || !ranges.previousStart || !ranges.previousEnd) {
      return fmtTrend(0, 0);
    }

    const current = (items || []).filter((item) => {
      if (!predicate(item)) return false;
      const dt = new Date(dateExtractor(item));
      if (Number.isNaN(dt.getTime())) return false;
      return dt >= ranges.currentStart && dt <= ranges.currentEnd;
    }).length;

    const previous = (items || []).filter((item) => {
      if (!predicate(item)) return false;
      const dt = new Date(dateExtractor(item));
      if (Number.isNaN(dt.getTime())) return false;
      return dt >= ranges.previousStart && dt <= ranges.previousEnd;
    }).length;

    return fmtTrend(current, previous);
  }, [dashboardPeriod]);

  const soldierTrend = useMemo(() => {
    return countCompareByDate(soldiers, (s) => s.enlistment_date || s.created_at);
  }, [countCompareByDate, soldiers]);

  const equipmentTrend = useMemo(() => {
    return countCompareByDate(equipment, (e) => e.created_at || e.last_maintenance_date || e.next_maintenance_date);
  }, [countCompareByDate, equipment]);

  const maintenanceTrend = useMemo(() => {
    return countCompareByDate(
      equipment,
      (e) => e.last_maintenance_date || e.next_maintenance_date || e.updated_at || e.created_at,
      (e) => e.status === 'maintenance' || e.status === 'under_maintenance'
    );
  }, [countCompareByDate, equipment]);

  const damagedTrend = useMemo(() => {
    return countCompareByDate(
      equipment,
      (e) => e.updated_at || e.last_maintenance_date || e.created_at,
      (e) => e.status === 'damaged' || e.status === 'broken'
    );
  }, [countCompareByDate, equipment]);

  const trainingTrend = useMemo(() => {
    return countCompareByDate(trainingSummary.calendar || [], (ev) => ev.date || ev.start_date || ev.training_date);
  }, [countCompareByDate, trainingSummary.calendar]);

  const dueMaintenanceTrend = useMemo(() => {
    return countCompareByDate(maintenanceSummary.upcoming || [], (m) => m.date || m.scheduled_date || m.next_due_date);
  }, [countCompareByDate, maintenanceSummary.upcoming]);

  const dashboardKpis = useMemo(() => {
    return [
      { id: 'k1', variant: 'primary', icon: Icons.users, label: 'Tổng quân nhân', value: soldierStats.total, trend: soldierTrend },
      { id: 'k2', variant: 'success', icon: Icons.shield, label: 'Tổng trang bị', value: equipStats.total, trend: equipmentTrend },
      { id: 'k3', variant: 'warning', icon: Icons.tool, label: 'Đang bảo dưỡng', value: equipStats.byStatus.maintenance, trend: maintenanceTrend },
      { id: 'k4', variant: 'danger', icon: Icons.alertTriangle, label: 'Hư hỏng', value: equipStats.byStatus.damaged, trend: damagedTrend },
      {
        id: 'k5',
        variant: 'success',
        icon: Icons.calendar,
        label: 'Huấn luyện sắp tới',
        value: dashboardData?.upcomingTrainings ?? trainingSummary.calendar.length,
        trend: trainingTrend,
      },
      {
        id: 'k6',
        variant: 'warning',
        icon: Icons.tool,
        label: 'Mốc bảo dưỡng tới hạn',
        value: dashboardData?.maintenanceDue ?? maintenanceSummary.statusBreakdown.overdue,
        trend: dueMaintenanceTrend,
      },
    ];
  }, [
    soldierStats.total,
    soldierTrend,
    equipStats.total,
    equipStats.byStatus.maintenance,
    equipStats.byStatus.damaged,
    equipmentTrend,
    maintenanceTrend,
    damagedTrend,
    dashboardData?.upcomingTrainings,
    dashboardData?.maintenanceDue,
    trainingSummary.calendar.length,
    maintenanceSummary.statusBreakdown.overdue,
    trainingTrend,
    dueMaintenanceTrend,
  ]);

  const buildExportTarget = (type, period = 'all') => {
    const normalizedType = type === 'soldiers' ? 'soldier' : type;

        const exportMap = {
      soldier: {
        rows: (Array.isArray(soldiers) ? soldiers : [])
          .filter((s) => isInPeriod(s.enlistment_date || s.created_at, period))
          .map((s) => ({
            ho_ten: s.full_name || '',
            cap_bac: s.rank || '',
            don_vi: s.unit || '',
            chuc_vu: s.position || '',
            trang_thai: s.status || '',
            ngay_nhap_ngu: fmtDate(s.enlistment_date),
          })),
        columns: [
          { key: 'ho_ten', label: 'Ho ten' },
          { key: 'cap_bac', label: 'Cap bac' },
          { key: 'don_vi', label: 'Don vi' },
          { key: 'chuc_vu', label: 'Chuc vu' },
          { key: 'trang_thai', label: 'Trang thai' },
          { key: 'ngay_nhap_ngu', label: 'Ngay nhap ngu' },
        ],
      },
      training: {
        rows: (filteredTrainingCalendar || [])
          .filter((item) => isInPeriod(item.date || item.start_date || item.training_date, period))
          .map((item) => ({
            ten: item.title || '',
            ngay: fmtDate(item.date),
            dia_diem: item.location || '',
            trang_thai: item.status || '--'
          })),
        columns: [
          { key: 'ten', label: 'Noi dung' },
          { key: 'ngay', label: 'Ngay' },
          { key: 'dia_diem', label: 'Dia diem/Don vi' },
          { key: 'trang_thai', label: 'Trang thai' },
        ],
      },
      equipment: {
        rows: (Array.isArray(equipment) ? equipment : [])
          .filter((e) => isInPeriod(e.next_maintenance_date || e.last_maintenance_date || e.created_at, period))
          .map((e) => ({
            ten: e.name || '',
            ma_so: e.serial_number || e.equipment_id || '',
            loai: e.category || e.type || '',
            trang_thai: e.status || '',
            don_vi: e.assigned_unit || e.unit || '',
            bao_duong_tiep: fmtDate(e.next_maintenance_date),
          })),
        columns: [
          { key: 'ten', label: 'Ten trang bi' },
          { key: 'ma_so', label: 'Ma so' },
          { key: 'loai', label: 'Loai' },
          { key: 'trang_thai', label: 'Trang thai' },
          { key: 'don_vi', label: 'Don vi quan ly' },
          { key: 'bao_duong_tiep', label: 'Bao duong tiep' },
        ],
      },
      maintenance: {
        rows: (filteredMaintenanceUpcoming || [])
          .filter((m) => isInPeriod(m.date || m.scheduled_date || m.next_due_date, period))
          .map((m) => ({
            trang_bi: m.equipment_name || '',
            ngay_du_kien: fmtDate(m.date),
            noi_dung: m.type || '',
            ky_thuat_vien: m.technician || '--',
            trang_thai: m.status || '--',
          })),
        columns: [
          { key: 'trang_bi', label: 'Trang bi' },
          { key: 'ngay_du_kien', label: 'Ngay du kien' },
          { key: 'noi_dung', label: 'Noi dung' },
          { key: 'ky_thuat_vien', label: 'Ky thuat vien' },
          { key: 'trang_thai', label: 'Trang thai' },
        ],
      },
    };

    return { normalizedType, target: exportMap[normalizedType] || exportMap.soldier };
  };

  const downloadPdf = async (normalizedType, target, period, options = {}) => {
    const stamp = new Date().toISOString().slice(0, 10);
    const periodLabel =
      period === 'week' ? 'Tuần này' :
      period === 'month' ? 'Tháng này' :
      period === 'quarter' ? 'Quý này' :
      period === 'year' ? 'Năm nay' : 'Tất cả';

    const body = target.rows.length
      ? target.rows.map((row) => target.columns.map((col) => String(row[col.key] ?? '--')))
      : [target.columns.map(() => '--')];

    const summaryRows = target.rows.reduce((acc, row) => {
      const key = String(row[target.columns?.[0]?.key] || '--');
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const topSummaryRows = Object.entries(summaryRows)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));

    const content = [
      { text: `Báo cáo ${String(normalizedType || '').toUpperCase()}`, style: 'title' },
      {
        columns: [
          { text: `Thời gian tạo: ${fmtDateTime(new Date())}`, style: 'meta' },
          { text: `Khoảng lọc: ${periodLabel}`, style: 'meta', alignment: 'right' },
        ],
      },
      { text: `Tổng bản ghi: ${target.rows.length}`, style: 'meta', margin: [0, 2, 0, 12] },
    ];

    if (options.includeSummary !== false) {
      content.push({
        text: `Tóm tắt: ${target.rows.length} bản ghi, ${target.columns.length} trường dữ liệu`,
        style: 'meta',
        margin: [0, 0, 0, 8]
      });
    }

    if (options.includeCharts !== false && topSummaryRows.length) {
      content.push({ text: 'Phân bố theo nhóm dữ liệu chính', style: 'subTitle', margin: [0, 2, 0, 6] });
      content.push({
        table: {
          headerRows: 1,
          widths: ['*', 70],
          body: [
            ['Nhóm', 'Số lượng'],
            ...topSummaryRows.map((item) => [item.label, item.value])
          ]
        },
        layout: 'lightHorizontalLines',
        margin: [0, 0, 0, 10]
      });
    }

    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: false,
        widths: target.columns.map(() => '*'),
        body: [target.columns.map((c) => c.label), ...body],
      },
      layout: {
        fillColor: (rowIndex) => {
          if (rowIndex === 0) return '#2F4F3E';
          return rowIndex % 2 === 0 ? '#F4F6F5' : null;
        },
        hLineColor: () => '#D7E0DA',
        vLineColor: () => '#D7E0DA',
        paddingLeft: () => 6,
        paddingRight: () => 6,
        paddingTop: () => 5,
        paddingBottom: () => 5,
      },
    });

    content.push({
      text: 'PDF sử dụng font Unicode nhúng (Roboto) để hiển thị tiếng Việt ổn định.',
      style: 'foot',
      margin: [0, 8, 0, 0],
    });

    const docDefinition = {
      pageSize: 'A4',
      pageMargins: [28, 28, 28, 28],
      info: {
        title: `Bao cao ${normalizedType}`,
        author: 'Defense Management System',
      },
      content,
      styles: {
        title: { fontSize: 15, bold: true, color: '#1F3A2D', margin: [0, 0, 0, 8] },
        subTitle: { fontSize: 11, bold: true, color: '#1F3A2D' },
        meta: { fontSize: 9, color: '#4A5B52' },
        foot: { fontSize: 8, color: '#6B7B72', italics: true },
      },
      defaultStyle: {
        font: 'Roboto',
        fontSize: 8,
      },
    };

    const pdfMake = await getPdfMake();
    pdfMake.createPdf(docDefinition).download(`${normalizedType}-report-${stamp}.pdf`);
  };

  const handleExport = async (type, format = 'excel', period = 'all') => {
    const normalizedType = type === 'soldiers' ? 'soldier' : type;
    const stamp = new Date().toISOString().slice(0, 10);

    const { target } = buildExportTarget(type, period);
    if (!target.rows.length) {
      notify('Không có dữ liệu để xuất báo cáo.', 'warning');
      return;
    }

    if (format === 'excel') {
      const csv = toCsv(target.rows, target.columns);
      downloadFile(csv, `${normalizedType}-report-${stamp}.csv`, 'text/csv;charset=utf-8');
      notify(`Đã xuất báo cáo ${normalizedType.toUpperCase()} (CSV).`);
      return;
    }

    const pdfOptions = {
      includeCharts: exportConfig.includeCharts,
      includeSummary: exportConfig.includeSummary,
    };
    try {
      await downloadPdf(normalizedType, target, period, pdfOptions);
      notify(`Đã xuất báo cáo ${normalizedType.toUpperCase()} (PDF).`);
    } catch (error) {
      console.error('Failed to export PDF report:', error);
      notify('Không thể xuất PDF lúc này. Vui lòng thử lại.', 'error');
    }
  };

  const exportPreviewTarget = useMemo(() => {
    return buildExportTarget(exportConfig.type, exportConfig.period).target;
  }, [
    exportConfig.type,
    exportConfig.period,
    soldiers,
    equipment,
    trainingSummary,
    maintenanceSummary,
    auditLogs,
    notifications,
  ]);

  const handleNavSelect = (id) => {
    setActiveSection(id);
    setSearchTerm('');
    setFilterStatus('all');
    setFilterUnit('all');
    setNotificationPriority('all');
    setNotificationReadState('all');
  };

  const sectionTitle = NAV_ITEMS.find(n => n.id === activeSection)?.label || 'Trung tâm Báo cáo';

  /* ============================================
     RENDER: LOADING
     ============================================ */
  if (loading) {
    return (
      <div className="rpt rpt--no-sidebar">
        <div className="rpt-loading">
          <div className="rpt-loader"><div /><div /><div /></div>
          <p>Đang tải dữ liệu báo cáo...</p>
        </div>
      </div>
    );
  }

  /* ============================================
     RENDER: MAIN
     ============================================ */
  return (
    <div className="rpt rpt--no-sidebar">
      {toast && <div className={`rpt-toast ${toast.type}`}>{toast.msg}</div>}

      <main className="rpt-main">
        <div className="rpt-main__inner">
          {/* Header */}
          <header className="rpt-header">
            <div className="rpt-header__info">
              <h1 className="rpt-header__title">{sectionTitle}</h1>
              <p className="rpt-header__subtitle">
                {activeSection === 'dashboard' && 'Tổng quan toàn bộ hệ thống báo cáo'}
                {activeSection === 'soldiers' && 'Báo cáo nhân sự, quân số và biên chế'}
                {activeSection === 'training' && 'Báo cáo kết quả và tiến độ huấn luyện'}
                {activeSection === 'equipment' && 'Báo cáo kiểm kê trang bị, vũ khí'}
                {activeSection === 'maintenance' && 'Báo cáo lịch sử bảo dưỡng thiết bị'}
                {activeSection === 'export' && 'Xuất và tải báo cáo các định dạng'}
              </p>
            </div>
          </header>

          <nav className="rpt-nav" aria-label="Điều hướng báo cáo">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`rpt-nav__item ${activeSection === item.id ? 'rpt-nav__item--active' : ''}`}
                onClick={() => handleNavSelect(item.id)}
              >
                <span className="rpt-nav__icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* ============================================
              SECTION: DASHBOARD
              ============================================ */}
          {activeSection === 'dashboard' && (
            <div className="rpt-dashboard">
              <section className="rpt-overview-hero rpt-animate-in" style={{ '--rpt-delay': '0ms' }}>
                <div className="rpt-overview-topline">
                  <div className="rpt-overview-topline__title">
                    <h2>Toàn cảnh vận hành</h2>
                    <p>Bức tranh tổng hợp theo chu kỳ so sánh để theo dõi biến động nhanh.</p>
                    <div className="rpt-overview-pill">
                      {Icons.activity}
                      <span>Dữ liệu đang hiển thị: {dashboardPeriodLabel}</span>
                    </div>
                  </div>
                  <div className="rpt-overview-topline__tools">
                    <label htmlFor="dashboard-period">Chu kỳ so sánh</label>
                    <select
                      id="dashboard-period"
                      className="rpt-overview-period"
                      value={dashboardPeriod}
                      onChange={(e) => setDashboardPeriod(e.target.value)}
                    >
                      <option value="week">7 ngày gần nhất</option>
                      <option value="month">30 ngày gần nhất</option>
                      <option value="quarter">90 ngày gần nhất</option>
                      <option value="year">1 năm gần nhất</option>
                    </select>
                  </div>
                </div>

                <div className="rpt-overview-signals">
                  <article className="rpt-overview-signal rpt-overview-signal--green">
                    <div className="rpt-overview-signal__head">
                      <span className="rpt-overview-signal__label">Sẵn sàng chiến đấu</span>
                      <span className="rpt-overview-signal__state">{readinessState}</span>
                    </div>
                    <strong>{readinessRate}%</strong>
                    <div className="rpt-overview-meter">
                      <div style={{ width: `${readinessRate}%` }} />
                    </div>
                  </article>
                  <article className="rpt-overview-signal rpt-overview-signal--teal">
                    <div className="rpt-overview-signal__head">
                      <span className="rpt-overview-signal__label">Trang bị hoạt động tốt</span>
                      <span className="rpt-overview-signal__state">{equipmentState}</span>
                    </div>
                    <strong>{equipmentHealthRate}%</strong>
                    <div className="rpt-overview-meter">
                      <div style={{ width: `${equipmentHealthRate}%` }} />
                    </div>
                  </article>
                  <article className="rpt-overview-signal rpt-overview-signal--amber">
                    <div className="rpt-overview-signal__head">
                      <span className="rpt-overview-signal__label">Rủi ro bảo dưỡng</span>
                      <span className="rpt-overview-signal__state">{maintenanceState}</span>
                    </div>
                    <strong>{maintenanceRiskRate}%</strong>
                    <div className="rpt-overview-meter">
                      <div style={{ width: `${maintenanceSafetyRate}%` }} />
                    </div>
                  </article>
                </div>

                <div className="rpt-overview-actions-row">
                  <button type="button" className="rpt-btn rpt-btn--primary" onClick={() => handleNavSelect('export')}>
                    {Icons.download} Xuất báo cáo nhanh
                  </button>
                  <button type="button" className="rpt-btn rpt-btn--ghost" onClick={() => handleNavSelect('maintenance')}>
                    {Icons.tool} Xem chi tiết bảo dưỡng
                  </button>
                </div>
              </section>

              <div className="rpt-stat-grid">
                {dashboardKpis.map((kpi, idx) => (
                  <div
                    key={kpi.id}
                    className={`rpt-stat-card rpt-stat-card--${kpi.variant} rpt-animate-in`}
                    style={{ '--rpt-delay': `${70 + idx * 50}ms` }}
                  >
                    <div className="rpt-stat-card__icon">{kpi.icon}</div>
                    <div className="rpt-stat-card__data">
                      <span className="rpt-stat-card__value">{kpi.value}</span>
                      <span className="rpt-stat-card__label">{kpi.label}</span>
                      <span className={`rpt-kpi-trend rpt-kpi-trend--${kpi.trend.direction}`}>
                        {kpi.trend.direction === 'up' ? Icons.trendUp : kpi.trend.direction === 'down' ? Icons.trendDown : Icons.activity}
                        {kpi.trend.delta > 0 ? '+' : ''}{kpi.trend.delta} ({kpi.trend.percent}%) so với kỳ trước
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rpt-grid-2">
                <div className="rpt-panel rpt-animate-in" style={{ '--rpt-delay': '380ms' }}>
                  <div className="rpt-panel__header"><h3>{Icons.users} Đơn vị trọng điểm</h3></div>
                  <div className="rpt-panel__body">
                    {topUnits.length > 0 ? (
                      <div className="rpt-overview-rank">
                        {topUnits.map(([unit, count], idx) => {
                          const pct = soldierStats.total > 0 ? Math.round((count / soldierStats.total) * 100) : 0;
                          return (
                            <div key={unit} className="rpt-overview-rank__item">
                              <div className="rpt-overview-rank__head">
                                <span className="rpt-overview-rank__idx">#{idx + 1}</span>
                                <strong>{unit}</strong>
                                <span>{count} quân nhân</span>
                              </div>
                              <div className="rpt-overview-rank__bar">
                                <div style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.users}</span><p>Chưa có dữ liệu quân nhân</p></div>}
                  </div>
                </div>

                <div className="rpt-panel rpt-animate-in" style={{ '--rpt-delay': '430ms' }}>
                  <div className="rpt-panel__header"><h3>{Icons.shield} Sức khỏe trang bị</h3></div>
                  <div className="rpt-panel__body">
                    <SvgPieChart
                      title="Trang thai trang bi"
                      data={[
                        { label: 'Hoạt động tốt', value: equipStats.byStatus.operational, color: '#4CAF50' },
                        { label: 'Bảo dưỡng', value: equipStats.byStatus.maintenance, color: '#D4A017' },
                        { label: 'Hư hỏng', value: equipStats.byStatus.damaged, color: '#C62828' },
                      ]}
                    />
                    {topEquipmentCategories.length > 0 && (
                      <div className="rpt-overview-topcats">
                        {topEquipmentCategories.map(([cat, count]) => (
                          <div key={cat} className="rpt-overview-topcats__item">
                            <span>{cat}</span>
                            <strong>{count}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="rpt-grid-2">
                <div className="rpt-panel rpt-animate-in" style={{ '--rpt-delay': '480ms' }}>
                  <div className="rpt-panel__header"><h3>{Icons.calendar} Sự kiện cần theo dõi</h3></div>
                  <div className="rpt-panel__body">
                    <div className="rpt-overview-events">
                      {(trainingSummary.calendar || []).slice(0, 3).map((ev, idx) => (
                        <div key={`${ev.title || 'event'}-${idx}`} className="rpt-overview-event">
                          <span className="rpt-overview-event__tag">Huấn luyện</span>
                          <strong>{ev.title || ev.name || 'Nội dung huấn luyện'}</strong>
                          <small>{fmtDate(ev.date || ev.start_date)} • {ev.location || ev.unit || '--'}</small>
                        </div>
                      ))}
                      {(maintenanceSummary.upcoming || []).slice(0, 3).map((m, idx) => (
                        <div key={`${m.equipment_name || 'maintenance'}-${idx}`} className="rpt-overview-event rpt-overview-event--warn">
                          <span className="rpt-overview-event__tag">Bảo dưỡng</span>
                          <strong>{m.equipment_name || m.name || 'Thiết bị'}</strong>
                          <small>{fmtDate(m.date || m.scheduled_date)} • {m.type || m.description || '--'}</small>
                        </div>
                      ))}
                      {(trainingSummary.calendar || []).length === 0 && (maintenanceSummary.upcoming || []).length === 0 && (
                        <div className="rpt-empty-state"><span>{Icons.calendar}</span><p>Không có sự kiện nổi bật</p></div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rpt-panel rpt-animate-in" style={{ '--rpt-delay': '530ms' }}>
                  <div className="rpt-panel__header"><h3>{Icons.activity} Tình trạng quân nhân</h3></div>
                  <div className="rpt-panel__body">
                    <div className="rpt-status-grid rpt-status-grid--stack">
                      <div className="rpt-status-item rpt-status-item--active">
                        <div className="rpt-status-item__dot" /><span>Tại ngũ</span><strong>{soldierStats.byStatus.active}</strong>
                      </div>
                      <div className="rpt-status-item rpt-status-item--leave">
                        <div className="rpt-status-item__dot" /><span>Nghỉ phép</span><strong>{soldierStats.byStatus.onLeave}</strong>
                      </div>
                      <div className="rpt-status-item rpt-status-item--inactive">
                        <div className="rpt-status-item__dot" /><span>Xuất ngũ/Nghỉ</span><strong>{soldierStats.byStatus.inactive}</strong>
                      </div>
                    </div>
                    <div className="rpt-overview-links">
                      <button type="button" onClick={() => handleNavSelect('soldiers')}>Chi tiết quân nhân</button>
                      <button type="button" onClick={() => handleNavSelect('equipment')}>Chi tiết trang bị</button>
                      <button type="button" onClick={() => handleNavSelect('maintenance')}>Chi tiết bảo dưỡng</button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__header">
                  <h3>{Icons.clipboard} Tuân thủ khen thưởng/kỷ luật</h3>
                </div>
                <div className="rpt-panel__body">
                  <div className="rpt-toolbar" style={{ marginBottom: 14 }}>
                    <select value={compliancePeriod} onChange={(e) => setCompliancePeriod(e.target.value)}>
                      <option value="month">30 ngày gần nhất</option>
                      <option value="quarter">90 ngày gần nhất</option>
                      <option value="year">1 năm gần nhất</option>
                      <option value="all">Tất cả</option>
                    </select>
                    <select value={complianceUnit} onChange={(e) => setComplianceUnit(e.target.value)}>
                      <option value="all">Tất cả đơn vị</option>
                      {complianceUnitOptions.map((unit) => (
                        <option key={unit} value={unit}>{unit}</option>
                      ))}
                    </select>
                    <select value={complianceStatus} onChange={(e) => setComplianceStatus(e.target.value)}>
                      <option value="all">Mọi trạng thái</option>
                      <option value="pending">Chờ duyệt</option>
                      <option value="approved">Đã duyệt</option>
                      <option value="executed">Đã thi hành</option>
                      <option value="revoked">Đã hủy</option>
                    </select>
                    <button className="rpt-btn rpt-btn--primary" onClick={handleComplianceExport}>
                      {Icons.download} Xuất CSV
                    </button>
                  </div>

                  <div className="rpt-mini-stats" style={{ marginBottom: 14 }}>
                    <div className="rpt-mini-stat">
                      <span className="rpt-mini-stat__icon">{Icons.award}</span>
                      <div><strong>{complianceReport?.totals?.reward || 0}</strong><span>Khen thưởng</span></div>
                    </div>
                    <div className="rpt-mini-stat">
                      <span className="rpt-mini-stat__icon rpt-mini-stat__icon--warning">{Icons.shield}</span>
                      <div><strong>{complianceReport?.totals?.discipline || 0}</strong><span>Kỷ luật</span></div>
                    </div>
                    <div className="rpt-mini-stat">
                      <span className="rpt-mini-stat__icon rpt-mini-stat__icon--success">{Icons.barChart}</span>
                      <div><strong>{complianceReport?.totals?.combined || 0}</strong><span>Tổng hồ sơ</span></div>
                    </div>
                  </div>

                  <div className="rpt-grid-2">
                    <div>
                      <h4 style={{ margin: '0 0 8px' }}>Top loại khen thưởng</h4>
                      <div className="rpt-tag-grid">
                        {(complianceReport?.topRewardTypes || []).length ? (
                          (complianceReport?.topRewardTypes || []).map((item) => (
                            <div key={`reward-${item.name}`} className="rpt-tag-item rpt-tag-item--teal">
                              <span className="rpt-tag-item__label">{item.name}</span>
                              <span className="rpt-tag-item__count">{item.count}</span>
                            </div>
                          ))
                        ) : (
                          <div className="rpt-empty-state"><p>Không có dữ liệu</p></div>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 8px' }}>Top loại vi phạm</h4>
                      <div className="rpt-tag-grid">
                        {(complianceReport?.topViolationTypes || []).length ? (
                          (complianceReport?.topViolationTypes || []).map((item) => (
                            <div key={`discipline-${item.name}`} className="rpt-tag-item rpt-tag-item--red">
                              <span className="rpt-tag-item__label">{item.name}</span>
                              <span className="rpt-tag-item__count">{item.count}</span>
                            </div>
                          ))
                        ) : (
                          <div className="rpt-empty-state"><p>Không có dữ liệu</p></div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: SOLDIERS
              ============================================ */}
          {activeSection === 'soldiers' && (
            <div className="rpt-section-content rpt-soldier-report">
              <div className="report-header">
                <h2>Báo cáo Quân nhân</h2>
                <div className="filters">
                  <select value={filterUnit} onChange={e => setFilterUnit(e.target.value)}>
                    <option value="all">Tất cả đơn vị</option>
                    {Object.keys(soldierStats.byUnit).map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                  <input type="date" value={soldierDateFrom} onChange={(e) => setSoldierDateFrom(e.target.value)} />
                  <input type="date" value={soldierDateTo} onChange={(e) => setSoldierDateTo(e.target.value)} />
                  <button className="btn-primary" onClick={handleSoldierExport}>{Icons.download} Xuất báo cáo</button>
                </div>
              </div>

              <div className="kpi-grid">
                <div className="kpi-card green">
                  <h3>{soldierSectionStats.total}</h3>
                  <p>Tổng quân nhân</p>
                </div>
                <div className="kpi-card blue">
                  <h3>{soldierSectionStats.active}</h3>
                  <p>Đang tại ngũ</p>
                </div>
                <div className="kpi-card yellow">
                  <h3>{soldierSectionStats.onLeave}</h3>
                  <p>Nghỉ phép</p>
                </div>
                <div className="kpi-card red">
                  <h3>{soldierSectionStats.notReady}</h3>
                  <p>Chưa sẵn sàng</p>
                </div>
              </div>

              <div className="rpt-grid-2 rpt-soldier-charts">
                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.barChart} Phân bố quân nhân theo đơn vị</h3></div>
                  <div className="rpt-panel__body">
                    {soldierUnitChartData.length > 0 ? (
                      <div className="rpt-bar-list">
                        {soldierUnitChartData.map((item) => {
                          const percent = soldierSectionStats.total > 0 ? Math.round((item.value / soldierSectionStats.total) * 100) : 0;
                          return (
                            <div key={item.label} className="rpt-bar-item">
                              <div className="rpt-bar-item__label"><span>{item.label}</span><strong>{item.value} ({percent}%)</strong></div>
                              <div className="rpt-bar-item__track">
                                <div className="rpt-bar-item__fill" style={{ width: `${percent}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.barChart}</span><p>Chưa có dữ liệu theo bộ lọc</p></div>}
                  </div>
                </div>

                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.pieChart} Tình trạng quân nhân</h3></div>
                  <div className="rpt-panel__body">
                    <SvgPieChart title="Tinh trang quan nhan" data={soldierStatusChartData} />
                  </div>
                </div>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__header"><h3>{Icons.clipboard} Bảng chi tiết quân nhân</h3></div>
                <div className="rpt-panel__body rpt-panel__body--table">
                  <table className="rpt-table rpt-soldier-table">
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}>#</th>
                        <th>Họ tên</th>
                        <th>Cấp bậc</th>
                        <th>Đơn vị</th>
                        <th>Chức vụ</th>
                        <th>Trạng thái</th>
                        <th>Ngày nhập ngũ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSoldiers
                        .slice(0, 80)
                        .map((s, i) => {
                        const statusKey = s.status === 'active' ? 'success' : s.status === 'on_leave' ? 'warning' : 'danger';
                        const statusLabel = s.status === 'active' ? 'Tại ngũ' : s.status === 'on_leave' ? 'Nghỉ phép' : 'Chưa sẵn sàng';
                        const initials = String(s.full_name || 'Q N').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
                        return (
                          <tr key={s.soldier_id || i} className="table-row">
                            <td>{i + 1}</td>
                            <td>
                              <div className="rpt-table__soldier">
                                <div className="rpt-table__avatar">{initials}</div>
                                <strong>{s.full_name || '--'}</strong>
                              </div>
                            </td>
                            <td>{s.rank || '--'}</td>
                            <td>{s.unit || '--'}</td>
                            <td>{s.position || '--'}</td>
                            <td>
                              <span className={`rpt-badge rpt-badge--${statusKey}`}>{statusLabel}</span>
                            </td>
                            <td>{fmtDate(s.enlistment_date || s.created_at)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {filteredSoldiers.length === 0 && <div className="rpt-empty-state"><span>{Icons.users}</span><p>Không có dữ liệu quân nhân theo bộ lọc</p></div>}
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: TRAINING
              ============================================ */}
          {activeSection === 'training' && (
            <div className="rpt-section-content">
              <div className="rpt-mini-stats">
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon">{Icons.target}</span>
                  <div><strong>{trainingSectionAssignments.total || 0}</strong><span>Lượt phân công</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--success">{Icons.checkCircle}</span>
                  <div><strong>{trainingSectionAssignments.completed || 0}</strong><span>Hoàn thành</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--warning">{Icons.clock}</span>
                  <div><strong>{trainingSectionAssignments.inProgress || 0}</strong><span>Đang thực hiện</span></div>
                </div>
              </div>

              <div className="rpt-toolbar">
                <select value={filterPeriod} onChange={e => setFilterPeriod(e.target.value)}>
                  <option value="all">Tất cả</option>
                  <option value="week">Tuần này</option>
                  <option value="month">Tháng này</option>
                  <option value="quarter">Quý này</option>
                  <option value="year">Năm nay</option>
                </select>
                <button className="rpt-btn rpt-btn--primary" onClick={() => handleExport('training', 'excel', filterPeriod)}>{Icons.download} Xuất báo cáo</button>
              </div>

              <div className="rpt-grid-2">
                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.chart} Tiến độ huấn luyện</h3></div>
                  <div className="rpt-panel__body">
                    {trainingSectionAssignments.total > 0 ? (
                      <div className="rpt-progress-list">
                        {[
                          { label: 'Hoàn thành', value: trainingSectionAssignments.completed || 0, total: trainingSectionAssignments.total || 1, color: 'success' },
                          { label: 'Đang thực hiện', value: trainingSectionAssignments.inProgress || 0, total: trainingSectionAssignments.total || 1, color: 'warning' },
                          { label: 'Chưa bắt đầu', value: trainingSectionAssignments.notStarted || 0, total: trainingSectionAssignments.total || 1, color: 'muted' },
                        ].map(p => (
                          <div key={p.label} className="rpt-progress-item">
                            <div className="rpt-progress-item__header"><span>{p.label}</span><strong>{p.value}/{p.total} ({Math.round(p.value / p.total * 100)}%)</strong></div>
                            <div className="rpt-progress-item__track">
                              <div className={`rpt-progress-item__fill rpt-progress-item__fill--${p.color}`} style={{ width: `${(p.value / p.total * 100)}%` }}/>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.target}</span><p>Đang tải dữ liệu huấn luyện...</p></div>}
                  </div>
                </div>

                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.calendar} Lịch huấn luyện sắp tới</h3></div>
                  <div className="rpt-panel__body">
                    {filteredTrainingCalendar.length > 0 ? (
                      <div className="rpt-event-list">
                        {filteredTrainingCalendar.slice(0, 5).map((ev, i) => (
                          <div key={i} className="rpt-event-item">
                            <div className="rpt-event-item__date"><span>{fmtDate(ev.date || ev.start_date)}</span></div>
                            <div className="rpt-event-item__info"><strong>{ev.title || ev.name}</strong><small>{ev.location || ev.unit || '--'}</small></div>
                          </div>
                        ))}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.calendar}</span><p>Không có lịch huấn luyện</p></div>}
                  </div>
                </div>
              </div>

              {trainingSummary.avgFitnessScore !== null && trainingSummary.avgFitnessScore !== undefined && (
                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.activity} Điểm thể lực trung bình</h3></div>
                  <div className="rpt-panel__body">
                    <div className="rpt-center-stat">
                      <span className="rpt-center-stat__value">{trainingSummary.avgFitnessScore}</span>
                      <span className="rpt-center-stat__label">/ 100 điểm</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================
              SECTION: EQUIPMENT
              ============================================ */}
          {activeSection === 'equipment' && (
            <div className="rpt-section-content">
              <div className="rpt-mini-stats">
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon">{Icons.shield}</span>
                  <div><strong>{equipStats.total}</strong><span>Tổng trang bị</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--success">{Icons.checkCircle}</span>
                  <div><strong>{equipStats.byStatus.operational}</strong><span>Hoạt động tốt</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--danger">{Icons.alertTriangle}</span>
                  <div><strong>{equipStats.byStatus.damaged}</strong><span>Hư hỏng</span></div>
                </div>
              </div>

              <div className="rpt-toolbar">
                <div className="rpt-search-box rpt-search-box--compact">
                  <span className="rpt-search-box__icon">{Icons.search}</span>
                  <input type="text" placeholder="Tìm kiếm trang bị..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                  <option value="all">Tất cả trạng thái</option>
                  <option value="operational">Hoạt động tốt</option>
                  <option value="maintenance">Đang bảo dưỡng</option>
                  <option value="damaged">Hư hỏng</option>
                </select>
                <button className="rpt-btn rpt-btn--primary" onClick={() => handleExport('equipment', 'excel', 'all')}>{Icons.download} Xuất báo cáo</button>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__body rpt-panel__body--table">
                  <table className="rpt-table">
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}>#</th>
                        <th>Tên trang bị</th>
                        <th>Mã số</th>
                        <th>Loại</th>
                        <th>Trạng thái</th>
                        <th>Đơn vị quản lý</th>
                        <th>Bảo dưỡng tiếp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEquipment
                        .slice(0, 50)
                        .map((e, i) => (
                        <tr key={e.equipment_id || i}>
                          <td>{i + 1}</td>
                          <td><strong>{e.name || '--'}</strong></td>
                          <td>{e.serial_number || e.equipment_id || '--'}</td>
                          <td>{e.category || e.type || '--'}</td>
                          <td>
                            <span className={`rpt-badge rpt-badge--${
                              (e.status === 'maintenance' || e.status === 'under_maintenance') ? 'warning' :
                              (e.status === 'damaged' || e.status === 'broken') ? 'danger' : 'success'
                            }`}>
                              {(e.status === 'maintenance' || e.status === 'under_maintenance') ? 'Bảo dưỡng' :
                               (e.status === 'damaged' || e.status === 'broken') ? 'Hư hỏng' : 'Tốt'}
                            </span>
                          </td>
                          <td>{e.assigned_unit || e.unit || '--'}</td>
                          <td>{fmtDate(e.next_maintenance_date)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {equipment.length === 0 && <div className="rpt-empty-state"><span>{Icons.shield}</span><p>Chưa có dữ liệu trang bị</p></div>}
                </div>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__header"><h3>{Icons.pieChart} Phân loại trang bị</h3></div>
                <div className="rpt-panel__body">
                  <div className="rpt-tag-grid">
                    {Object.entries(equipStats.byCategory).sort((a, b) => b[1] - a[1]).map(([cat, count]) => (
                      <div key={cat} className="rpt-tag-item rpt-tag-item--teal">
                        <span className="rpt-tag-item__label">{cat}</span>
                        <span className="rpt-tag-item__count">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: MAINTENANCE
              ============================================ */}
          {activeSection === 'maintenance' && (
            <div className="rpt-section-content">
              <div className="rpt-mini-stats">
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon">{Icons.tool}</span>
                  <div><strong>{maintenanceSummary.statusBreakdown.total || equipStats.byStatus.maintenance}</strong><span>Bảo dưỡng gần đây</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--success">{Icons.checkCircle}</span>
                  <div><strong>{maintenanceSummary.statusBreakdown.completed || 0}</strong><span>Hoàn thành</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--warning">{Icons.clock}</span>
                  <div><strong>{maintenanceSummary.statusBreakdown.scheduled || 0}</strong><span>Đã lên lịch</span></div>
                </div>
              </div>

              <div className="rpt-toolbar">
                <select value={maintenanceFilterPeriod} onChange={(e) => setMaintenanceFilterPeriod(e.target.value)}>
                  <option value="week">Tuần này</option>
                  <option value="month">Tháng này</option>
                  <option value="quarter">Quý này</option>
                  <option value="year">Năm nay</option>
                  <option value="all">Tất cả</option>
                </select>
                <select value={maintenanceFilterStatus} onChange={(e) => setMaintenanceFilterStatus(e.target.value)}>
                  <option value="all">Tất cả trạng thái</option>
                  <option value="overdue">Quá hạn</option>
                  <option value="scheduled">Đã lên lịch</option>
                  <option value="in_progress">Đang thực hiện</option>
                  <option value="completed">Hoàn thành</option>
                </select>
                <div className="rpt-search-box">
                  <span className="rpt-search-box__icon">{Icons.search}</span>
                  <input type="text" placeholder="Tìm thiết bị/kỹ thuật viên..." value={maintenanceSearch} onChange={(e) => setMaintenanceSearch(e.target.value)} />
                </div>
                <button className="rpt-btn rpt-btn--primary" onClick={() => handleExport('maintenance', 'excel', maintenanceFilterPeriod)}>{Icons.download} Xuất báo cáo</button>
              </div>

              <div className="rpt-grid-2">
                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.chart} Trạng thái bảo dưỡng</h3></div>
                  <div className="rpt-panel__body">
                    {maintenanceSummary.statusBreakdown.total > 0 ? (
                      <div className="rpt-progress-list">
                        {Object.entries(maintenanceSummary.statusBreakdown).filter(([k]) => k !== 'total').map(([key, val]) => (
                          <div key={key} className="rpt-progress-item">
                            <div className="rpt-progress-item__header">
                              <span>{key === 'completed' ? 'Hoàn thành' : key === 'scheduled' ? 'Đã lên lịch' : key === 'inProgress' ? 'Đang thực hiện' : key === 'overdue' ? 'Quá hạn' : key}</span>
                              <strong>{val}</strong>
                            </div>
                            <div className="rpt-progress-item__track">
                              <div className={`rpt-progress-item__fill rpt-progress-item__fill--${key === 'completed' ? 'success' : key === 'scheduled' ? 'warning' : key === 'overdue' ? 'danger' : 'primary'}`}
                                style={{ width: `${maintenanceSummary.statusBreakdown.total > 0 ? (val / maintenanceSummary.statusBreakdown.total * 100) : 0}%` }}/>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.tool}</span><p>Chưa có dữ liệu bảo dưỡng</p></div>}
                  </div>
                </div>

                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.calendar} Lịch bảo dưỡng sắp tới</h3></div>
                  <div className="rpt-panel__body">
                    {filteredMaintenanceUpcoming.length > 0 ? (
                      <div className="rpt-event-list">
                        {filteredMaintenanceUpcoming.slice(0, 8).map((m, i) => (
                          <div key={i} className="rpt-event-item">
                            <div className="rpt-event-item__date"><span>{fmtDate(m.date || m.scheduled_date)}</span></div>
                            <div className="rpt-event-item__info"><strong>{m.equipment_name || m.name || '--'}</strong><small>{m.type || m.description || '--'}</small></div>
                          </div>
                        ))}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.calendar}</span><p>Không có lịch bảo dưỡng</p></div>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: SKILLS
              ============================================ */}
          {activeSection === 'skills' && (
            <div className="rpt-section-content">
              <div className="rpt-mini-stats">
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon">{Icons.award}</span>
                  <div><strong>{soldierStats.total}</strong><span>Quân nhân</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--success">{Icons.checkCircle}</span>
                  <div><strong>{skillsSummary.withSkills}</strong><span>Có kỹ năng</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--warning">{Icons.fileText}</span>
                  <div><strong>{skillsSummary.totalCertTags}</strong><span>Tổng chứng chỉ</span></div>
                </div>
              </div>

              <div className="rpt-toolbar">
                <div className="rpt-search-box">
                  <span className="rpt-search-box__icon">{Icons.search}</span>
                  <input type="text" placeholder="Tìm kiếm quân nhân..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <button className="rpt-btn rpt-btn--primary" onClick={() => handleExport('skills', 'excel', 'all')}>{Icons.download} Xuất báo cáo</button>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__header"><h3>{Icons.award} Kỹ năng &amp; Chứng chỉ theo quân nhân</h3></div>
                <div className="rpt-panel__body rpt-panel__body--table">
                  <table className="rpt-table">
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}>#</th>
                        <th>Họ tên</th>
                        <th>Đơn vị</th>
                        <th>Kỹ năng</th>
                        <th>Chứng chỉ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSoldiers
                        .slice(0, 50)
                        .map((s, i) => (
                        <tr key={s.soldier_id || i}>
                          <td>{i + 1}</td>
                          <td>
                            <div className="rpt-table__soldier">
                              <div className="rpt-table__avatar">{(s.full_name || 'Q')[0]}</div>
                              <strong>{s.full_name || '--'}</strong>
                            </div>
                          </td>
                          <td>{s.unit || '--'}</td>
                          <td>
                            <div className="rpt-skill-tags">
                              {(s.skills || []).length > 0
                                ? s.skills.map((sk, j) => <span key={j} className="rpt-skill-tag">{sk.name || sk}</span>)
                                : <span className="rpt-text-muted">Chưa có</span>}
                            </div>
                          </td>
                          <td>
                            <div className="rpt-skill-tags">
                              {(s.certifications || []).length > 0
                                ? s.certifications.map((c, j) => <span key={j} className="rpt-cert-tag">{c.name || c}</span>)
                                : <span className="rpt-text-muted">Chưa có</span>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {soldiers.length === 0 && <div className="rpt-empty-state"><span>{Icons.award}</span><p>Chưa có dữ liệu kỹ năng</p></div>}
                </div>
              </div>

              <div className="rpt-grid-2">
                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.barChart} Top kỹ năng</h3></div>
                  <div className="rpt-panel__body">
                    {skillsSummary.topSkills.length > 0 ? (
                      <SvgBarChart
                        title="Top ky nang"
                        barColor="#2F7A6E"
                        data={skillsSummary.topSkills.map(([label, value]) => ({ label, value }))}
                      />
                    ) : <div className="rpt-empty-state"><span>{Icons.award}</span><p>Chưa có dữ liệu kỹ năng</p></div>}
                  </div>
                </div>

                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.file} Top chứng chỉ</h3></div>
                  <div className="rpt-panel__body">
                    {skillsSummary.topCerts.length > 0 ? (
                      <SvgPieChart
                        title="Top chung chi"
                        data={skillsSummary.topCerts.map(([label, value], idx) => ({
                          label,
                          value,
                          color: ['#2E86C1', '#4CAF50', '#D4A017', '#2F7A6E', '#6B7B72', '#C62828'][idx % 6],
                        }))}
                      />
                    ) : <div className="rpt-empty-state"><span>{Icons.fileText}</span><p>Chưa có dữ liệu chứng chỉ</p></div>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: SYSTEM
              ============================================ */}
          {activeSection === 'system' && (
            <div className="rpt-section-content">
              <div className="rpt-mini-stats">
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon">{Icons.server}</span>
                  <div><strong>{auditLogs.length}</strong><span>Hoạt động ghi nhận</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--success">{Icons.users}</span>
                  <div><strong>{new Set((auditLogs || []).map((l) => l.user || l.username || l.actor_id).filter(Boolean)).size}</strong><span>Người dùng tác động</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--warning">{Icons.activity}</span>
                  <div><strong>{(auditLogs || []).filter((l) => String(l.action || '').includes('delete')).length}</strong><span>Thao tác xóa</span></div>
                </div>
              </div>

              <div className="rpt-toolbar">
                <div className="rpt-search-box">
                  <span className="rpt-search-box__icon">{Icons.search}</span>
                  <input type="text" placeholder="Tìm kiếm hoạt động..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <button className="rpt-btn rpt-btn--primary" onClick={() => handleExport('system', 'excel', 'all')}>{Icons.download} Xuất nhật ký</button>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__header"><h3>{Icons.clipboard} Nhật ký hoạt động hệ thống</h3></div>
                <div className="rpt-panel__body rpt-panel__body--table">
                  <table className="rpt-table">
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}>#</th>
                        <th>Thời gian</th>
                        <th>Người dùng</th>
                        <th>Hành động</th>
                        <th>Đối tượng</th>
                        <th>Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAuditLogs
                        .slice(0, 50)
                        .map((log, i) => (
                        <tr key={log.id || i}>
                          <td>{i + 1}</td>
                          <td className="rpt-text-nowrap">{fmtDateTime(log.timestamp || log.created_at)}</td>
                          <td><strong>{log.user || log.username || log.actor_id || '--'}</strong></td>
                          <td>
                            <span className={`rpt-badge rpt-badge--${
                              String(log.action || '').includes('create') ? 'success' :
                              String(log.action || '').includes('delete') ? 'danger' :
                              String(log.action || '').includes('update') ? 'warning' : 'info'
                            }`}>{log.action || '--'}</span>
                          </td>
                          <td>{log.target || log.resource || '--'}</td>
                          <td className="rpt-text-muted">{log.detail || log.details || log.description || '--'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {auditLogs.length === 0 && <div className="rpt-empty-state"><span>{Icons.server}</span><p>Chưa có nhật ký hoạt động</p></div>}
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: NOTIFICATIONS
              ============================================ */}
          {activeSection === 'notifications' && (
            <div className="rpt-section-content">
              <div className="rpt-mini-stats">
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon">{Icons.bell}</span>
                  <div><strong>{notifications.length}</strong><span>Tổng thông báo</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--danger">{Icons.alertTriangle}</span>
                  <div><strong>{notifications.filter(n => n.priority === 'high' || n.priority === 'urgent').length}</strong><span>Ưu tiên cao</span></div>
                </div>
                <div className="rpt-mini-stat">
                  <span className="rpt-mini-stat__icon rpt-mini-stat__icon--info">{Icons.eye}</span>
                  <div><strong>{notifications.filter(n => n.status !== 'read').length}</strong><span>Chưa đọc</span></div>
                </div>
              </div>

              <div className="rpt-toolbar">
                <div className="rpt-search-box">
                  <span className="rpt-search-box__icon">{Icons.search}</span>
                  <input type="text" placeholder="Tìm kiếm thông báo..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <select value={notificationPriority} onChange={e => setNotificationPriority(e.target.value)}>
                  <option value="all">Tất cả mức ưu tiên</option>
                  <option value="high">Ưu tiên cao</option>
                  <option value="normal">Bình thường</option>
                </select>
                <select value={notificationReadState} onChange={e => setNotificationReadState(e.target.value)}>
                  <option value="all">Tất cả trạng thái</option>
                  <option value="unread">Chưa đọc</option>
                  <option value="read">Đã đọc</option>
                </select>
                <button className="rpt-btn rpt-btn--primary" onClick={() => handleExport('notifications', 'excel', 'all')}>{Icons.download} Xuất danh sách</button>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__header"><h3>{Icons.bell} Danh sách thông báo</h3></div>
                <div className="rpt-panel__body">
                  {filteredNotifications.length > 0 ? (
                    <div className="rpt-notif-list">
                      {filteredNotifications
                        .slice(0, 30)
                        .map((n, i) => (
                        <div key={n.id || i} className={`rpt-notif-item rpt-notif-item--${n.priority === 'high' || n.priority === 'urgent' ? 'danger' : n.priority === 'medium' ? 'warning' : 'normal'}`}>
                          <div className="rpt-notif-item__icon">
                            {n.priority === 'high' || n.priority === 'urgent' ? Icons.alertTriangle : Icons.info}
                          </div>
                          <div className="rpt-notif-item__content">
                            <strong>{n.title || 'Thông báo'}</strong>
                            <p>{n.message || n.content || '--'}</p>
                            <small>{fmtDateTime(n.created_at || n.date)} • {n.sender || n.author || 'Hệ thống'}</small>
                          </div>
                          <span className={`rpt-badge rpt-badge--${n.status === 'read' ? 'muted' : 'info'}`}>
                            {n.status === 'read' ? 'Đã đọc' : 'Mới'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : <div className="rpt-empty-state"><span>{Icons.bell}</span><p>Không có thông báo nào</p></div>}
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: AI
              ============================================ */}
          {activeSection === 'ai' && (
            <div className="rpt-section-content">
              <div className="rpt-ai-hero">
                <div className="rpt-ai-hero__icon">{Icons.brain}</div>
                <div>
                  <h2>Phân tích dữ liệu bằng AI</h2>
                  <p>Hệ thống trí tuệ nhân tạo phân tích xu hướng, cảnh báo rủi ro và đề xuất giải pháp tối ưu.</p>
                </div>
              </div>

              <div className="rpt-grid-2">
                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.trendUp} Xu hướng &amp; Nhận định</h3></div>
                  <div className="rpt-panel__body">
                    {aiInsights ? (
                      <div className="rpt-ai-insights-list">
                        {(aiInsights.trends || aiInsights.insights || []).map((insight, i) => (
                          <div key={i} className="rpt-ai-insight-item">
                            <div className="rpt-ai-insight-item__icon">
                              {(insight.type === 'positive' || insight.trend === 'up') ? Icons.trendUp : (insight.type === 'negative' || insight.trend === 'down') ? Icons.trendDown : Icons.info}
                            </div>
                            <div>
                              <strong>{insight.title || insight.label || `Nhận định ${i + 1}`}</strong>
                              <p>{insight.description || insight.message || insight.value || '--'}</p>
                            </div>
                          </div>
                        ))}
                        {(!aiInsights.trends?.length && !aiInsights.insights?.length) && (
                          <div className="rpt-empty-state"><span>{Icons.zap}</span><p>Chưa có dữ liệu phân tích</p></div>
                        )}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.zap}</span><p>Đang tải phân tích AI...</p></div>}
                  </div>
                </div>

                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.alertTriangle} Cảnh báo từ AI</h3></div>
                  <div className="rpt-panel__body">
                    {aiInsights?.warnings?.length > 0 || aiInsights?.alerts?.length > 0 ? (
                      <div className="rpt-ai-alerts-list">
                        {(aiInsights.warnings || aiInsights.alerts || []).map((w, i) => (
                          <div key={i} className={`rpt-ai-alert-item rpt-ai-alert-item--${w.severity || w.level || 'medium'}`}>
                            <div className="rpt-ai-alert-item__badge">
                              {(w.severity || w.level) === 'critical' ? 'Nghiêm trọng' : (w.severity || w.level) === 'high' ? 'Cao' : 'Trung bình'}
                            </div>
                            <p>{w.message || w.description || '--'}</p>
                          </div>
                        ))}
                      </div>
                    ) : <div className="rpt-empty-state"><span>{Icons.checkCircle}</span><p>Không có cảnh báo</p></div>}
                  </div>
                </div>
              </div>

              <div className="rpt-panel">
                <div className="rpt-panel__header"><h3>{Icons.brain} Đề xuất cải thiện</h3></div>
                <div className="rpt-panel__body">
                  {aiInsights?.recommendations?.length > 0 ? (
                    <div className="rpt-ai-recs-grid">
                      {aiInsights.recommendations.map((rec, i) => (
                        <div key={i} className="rpt-ai-rec-card">
                          <div className="rpt-ai-rec-card__icon">{Icons.brain}</div>
                          <div>
                            <strong>{rec.title || `Đề xuất ${i + 1}`}</strong>
                            <p>{rec.description || rec.message || '--'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <div className="rpt-empty-state"><span>{Icons.brain}</span><p>Chưa có đề xuất</p></div>}
                </div>
              </div>

              <div className="rpt-grid-3">
                <div className="rpt-ai-stat-card">
                  <span className="rpt-ai-stat-card__icon">{Icons.users}</span>
                  <div className="rpt-ai-stat-card__value">{soldierStats.total}</div>
                  <div className="rpt-ai-stat-card__label">Quân nhân được phân tích</div>
                </div>
                <div className="rpt-ai-stat-card">
                  <span className="rpt-ai-stat-card__icon">{Icons.shield}</span>
                  <div className="rpt-ai-stat-card__value">{equipStats.total}</div>
                  <div className="rpt-ai-stat-card__label">Trang bị được theo dõi</div>
                </div>
                <div className="rpt-ai-stat-card">
                  <span className="rpt-ai-stat-card__icon">{Icons.checkCircle}</span>
                  <div className="rpt-ai-stat-card__value">
                    {soldierStats.total > 0 ? Math.round(soldierStats.byStatus.active / soldierStats.total * 100) : 0}%
                  </div>
                  <div className="rpt-ai-stat-card__label">Tỷ lệ sẵn sàng chiến đấu</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================
              SECTION: EXPORT
              ============================================ */}
          {activeSection === 'export' && (
            <div className="rpt-section-content">
              <div className="rpt-export-layout">
                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.download} Cấu hình xuất báo cáo</h3></div>
                  <div className="rpt-panel__body">
                    <div className="rpt-export-form">
                      <div className="rpt-form-group">
                        <label>Loại báo cáo</label>
                        <div className="rpt-export-type-grid">
                          {[
                            { key: 'soldier', label: 'Quân nhân', icon: Icons.users },
                            { key: 'training', label: 'Huấn luyện', icon: Icons.target },
                            { key: 'equipment', label: 'Trang bị', icon: Icons.shield },
                            { key: 'maintenance', label: 'Bảo dưỡng', icon: Icons.tool },
                          ].map(t => (
                            <button key={t.key} type="button"
                              className={`rpt-export-type-btn ${exportConfig.type === t.key ? 'rpt-export-type-btn--active' : ''}`}
                              onClick={() => setExportConfig({ ...exportConfig, type: t.key })}>
                              <span>{t.icon}</span><span>{t.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rpt-form-group">
                        <label>Định dạng xuất</label>
                        <div className="rpt-export-format-row">
                          {['pdf', 'excel'].map(f => (
                            <label key={f} className={`rpt-export-format-opt ${exportConfig.format === f ? 'rpt-export-format-opt--active' : ''}`}>
                              <input type="radio" name="format" checked={exportConfig.format === f} onChange={() => setExportConfig({ ...exportConfig, format: f })} />
                              <span>{f === 'pdf' ? Icons.file : Icons.fileText}</span>
                              <span>{f.toUpperCase()}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="rpt-form-group">
                        <label>Khoảng thời gian</label>
                        <select value={exportConfig.period} onChange={e => setExportConfig({ ...exportConfig, period: e.target.value })}>
                          <option value="week">Tuần này</option>
                          <option value="month">Tháng này</option>
                          <option value="quarter">Quý này</option>
                          <option value="year">Năm nay</option>
                          <option value="all">Tất cả</option>
                        </select>
                      </div>

                      <div className="rpt-form-group">
                        <label>Tùy chọn</label>
                        <div className="rpt-export-options">
                          <label className="rpt-checkbox">
                            <input type="checkbox" checked={exportConfig.includeCharts} onChange={e => setExportConfig({ ...exportConfig, includeCharts: e.target.checked })} />
                            <span>Bao gồm biểu đồ</span>
                          </label>
                          <label className="rpt-checkbox">
                            <input type="checkbox" checked={exportConfig.includeSummary} onChange={e => setExportConfig({ ...exportConfig, includeSummary: e.target.checked })} />
                            <span>Bao gồm tóm tắt</span>
                          </label>
                        </div>
                      </div>

                      <button type="button" className="rpt-btn rpt-btn--primary rpt-btn--lg" onClick={() => handleExport(exportConfig.type, exportConfig.format, exportConfig.period)}>
                        {Icons.download} Xuất báo cáo
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rpt-panel">
                  <div className="rpt-panel__header"><h3>{Icons.eye} Xem trước</h3></div>
                  <div className="rpt-panel__body">
                    <div className="rpt-export-preview">
                      <div className="rpt-export-preview__header">
                        {Icons.fileText}
                        <div>
                          <strong>Báo cáo {
                            exportConfig.type === 'soldier' ? 'Quân nhân' :
                            NAV_ITEMS.find(n => n.id === exportConfig.type)?.label || exportConfig.type
                          }</strong>
                          <small>{exportConfig.format.toUpperCase()} • {exportConfig.period === 'week' ? 'Tuần này' : exportConfig.period === 'month' ? 'Tháng này' : exportConfig.period === 'quarter' ? 'Quý này' : exportConfig.period === 'year' ? 'Năm nay' : 'Tất cả'}</small>
                        </div>
                      </div>
                      <div className="rpt-export-preview__info">
                        <div><span>Số bản ghi:</span><strong>{exportPreviewTarget.rows.length}</strong></div>
                        <div><span>Biểu đồ:</span><strong>{exportConfig.includeCharts ? 'Có' : 'Không'}</strong></div>
                        <div><span>Tóm tắt:</span><strong>{exportConfig.includeSummary ? 'Có' : 'Không'}</strong></div>
                        <div><span>Định dạng tệp:</span><strong>{exportConfig.format === 'excel' ? 'CSV' : 'PDF'}</strong></div>
                      </div>
                    </div>
                    <div className="rpt-export-tips">
                      <h4>{Icons.info} Hướng dẫn</h4>
                      <ul>
                        <li>Excel sẽ xuất dưới dạng CSV để mở bằng Excel nhanh chóng</li>
                        <li>PDF xuất trực tiếp với font Unicode nhúng để hiển thị tiếng Việt tốt hơn</li>
                        <li>Nên lọc dữ liệu trước khi xuất để giảm dung lượng tệp</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default ReportModule;


