import { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api.js';
import ViMonthPicker from '../../components/ViMonthPicker.jsx';
import './PortalPages.css';

const STATUS_META = {
  pending: { cls: 'warning', label: 'Đã lên lịch' },
  in_progress: { cls: 'primary', label: 'Đang thực hiện' },
  completed: { cls: 'success', label: 'Hoàn thành' },
  cancelled: { cls: 'danger', label: 'Đã hủy' },
  leave: { cls: 'info', label: 'Nghỉ phép' },
  absent: { cls: 'danger', label: 'Vắng' },
  swapped: { cls: 'info', label: 'Đổi ca' },
  default: { cls: 'default', label: 'Chờ xử lý' },
};

function normalizeDutyStatus(status) {
  const raw = (status || '').toString().trim().toUpperCase();
  if (!raw) return 'pending';
  if (raw === 'HOAN_THANH' || raw === 'COMPLETED') return 'completed';
  if (raw === 'IN_PROGRESS' || raw === 'DANG_THUC_HIEN') return 'in_progress';
  if (raw === 'CANCELLED' || raw === 'DA_HUY') return 'cancelled';
  if (raw === 'NGHI_PHEP' || raw === 'LEAVE') return 'leave';
  if (raw === 'VANG' || raw === 'ABSENT') return 'absent';
  if (raw === 'DOI_CA' || raw === 'SWAPPED') return 'swapped';
  if (raw === 'SCHEDULED' || raw === 'PENDING' || raw === 'CHO_THUC_HIEN') return 'pending';
  return raw.toLowerCase();
}

function normalizeDutyRecord(d) {
  const statusKey = normalizeDutyStatus(d.status);
  return {
    ...d,
    dutyId: d.duty_id || d.schedule_id || d.id,
    dateValue: d.date || d.start_date || '',
    titleValue: d.title || d.task || d.type || 'Trực',
    startTimeValue: d.start_time || d.check_in || '',
    endTimeValue: d.end_time || d.check_out || '',
    statusKey,
  };
}

function parseDateValue(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const str = String(value).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day);
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toLocalDateKey(value) {
  const date = parseDateValue(value);
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function currentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonthValue(monthValue, delta) {
  const match = String(monthValue || '').match(/^(\d{4})-(\d{2})$/);
  const now = new Date();
  const baseYear = match ? Number(match[1]) : now.getFullYear();
  const baseMonth = match ? Number(match[2]) - 1 : now.getMonth();
  const shifted = new Date(baseYear, baseMonth + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthValue) {
  const match = String(monthValue || '').match(/^(\d{4})-(\d{2})$/);
  if (!match) return '--';
  return `Tháng ${Number(match[2])}/${match[1]}`;
}

function formatDutyTimeRange(duty) {
  const from = (duty.startTimeValue || duty.check_in || '').trim();
  const to = (duty.endTimeValue || duty.check_out || '').trim();
  if (from && to) return `${from} - ${to}`;
  if (from) return `${from} - --:--`;
  if (to) return `--:-- - ${to}`;
  return 'Chưa có giờ trực';
}

function formatDutyTypeLabel(value) {
  const raw = String(value || '').trim().toUpperCase();
  if (!raw) return 'Nhiệm vụ trực';
  if (raw === 'TRUC_BAN') return 'Trực ban';
  if (raw === 'TRUC_DOAN') return 'Trực đoàn';
  if (raw === 'HUAN_LUYEN') return 'Huấn luyện';
  if (raw === 'BAO_DUONG_TRANG_BI') return 'Bảo dưỡng trang bị';
  return String(value).replaceAll('_', ' ');
}

function formatShiftLabel(value) {
  const raw = String(value || '').trim().toUpperCase();
  if (!raw) return '';
  if (raw === 'SANG' || raw === 'MORNING') return 'Sáng';
  if (raw === 'CHIEU' || raw === 'AFTERNOON') return 'Chiều';
  if (raw === 'DEM' || raw === 'TOI' || raw === 'NIGHT') return 'Đêm';
  return value;
}

function getStatusLabel(statusKey) {
  return (STATUS_META[statusKey] || STATUS_META.default).label;
}

function matchesSoldier(duty, profile, soldierId) {
  if (soldierId && duty.soldier_id === soldierId) return true;
  const profileName = String(profile?.full_name || '').trim().toLowerCase();
  if (profileName && String(duty.soldier_name || '').trim().toLowerCase() === profileName) return true;
  return false;
}

function PortalDutyPage() {
  const [soldierId, setSoldierId] = useState(null);
  const [duties, setDuties] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('list');
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState(() => currentMonthValue());
  const [systemMonth, setSystemMonth] = useState(() => currentMonthValue());

  useEffect(() => {
    const timer = setInterval(() => {
      const nowMonth = currentMonthValue();
      setSystemMonth((prev) => (prev === nowMonth ? prev : nowMonth));
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setSelectedMonth(systemMonth);
    setWeekOffset(0);
  }, [systemMonth]);

  useEffect(() => {
    const load = async () => {
      try {
        const profile = await api.soldiers.myProfile().catch(() => null);
        const currentSoldierId = profile?.soldier_id || null;
        setSoldierId(currentSoldierId);

        const [dutyList, dutyStats] = await Promise.all([
          currentSoldierId
            ? api.dutySchedules.list({ soldier_id: currentSoldierId, month: selectedMonth }).catch(() => [])
            : api.dutySchedules.list({ month: selectedMonth }).catch(() => []),
          currentSoldierId ? api.dutySchedules.stats(currentSoldierId, selectedMonth).catch(() => null) : Promise.resolve(null),
        ]);

        let normalizedList = Array.isArray(dutyList) ? dutyList.map(normalizeDutyRecord) : [];

        if (profile) {
          normalizedList = normalizedList.filter((d) => matchesSoldier(d, profile, currentSoldierId));
        }

        if (normalizedList.length === 0) {
          const allDuties = await api.dutySchedules.list().catch(() => []);
          const allList = Array.isArray(allDuties) ? allDuties.map(normalizeDutyRecord) : [];
          if (profile) {
            normalizedList = allList.filter((d) => matchesSoldier(d, profile, currentSoldierId));
          }
          if (normalizedList.length === 0 && profile?.unit) {
            normalizedList = allList.filter((d) => String(d.unit || '').toLowerCase() === String(profile.unit).toLowerCase());
          }
        }

        normalizedList = normalizedList.filter((d) => toLocalDateKey(d.dateValue).startsWith(selectedMonth));

        setDuties(normalizedList);
        setStats(dutyStats);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, [selectedMonth]);

  const handleComplete = async (id) => {
    try {
      await api.dutySchedules.updateResult(id, { status: 'HOAN_THANH', note: 'Hoàn thành' });
      setDuties((prev) => prev.map((d) => (
        d.dutyId === id
          ? { ...d, status: 'HOAN_THANH', statusKey: 'completed' }
          : d
      )));
    } catch { /* silent */ }
  };

  const getStatusBadge = (status) => {
    const m = STATUS_META[status] || STATUS_META.default;
    return <span className={`portal-page__badge portal-page__badge--${m.cls}`}>{m.label}</span>;
  };

  const dutiesByMonth = useMemo(
    () => duties.filter((d) => toLocalDateKey(d.dateValue).startsWith(selectedMonth)),
    [duties, selectedMonth]
  );

  const filtered = dutiesByMonth.filter(d => {
    if (filter === 'all') return true;
    return d.statusKey === filter;
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcoming = dutiesByMonth.filter(d => {
    const dt = parseDateValue(d.dateValue);
    if (!dt) return false;
    return dt >= today && d.statusKey !== 'completed' && d.statusKey !== 'cancelled';
  }).sort((a, b) => {
    const left = parseDateValue(a.dateValue)?.getTime() || 0;
    const right = parseDateValue(b.dateValue)?.getTime() || 0;
    return left - right;
  });

  // Week calendar data
  const getWeekDates = () => {
    const start = new Date(today);
    const day = start.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + mondayOffset);
    start.setDate(start.getDate() + (weekOffset * 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  };
  const weekDates = getWeekDates();
  const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const weekLabel = `${weekDates[0].toLocaleDateString('vi-VN')} - ${weekDates[6].toLocaleDateString('vi-VN')}`;

  const weekSummary = weekDates.reduce((acc, date) => {
    const dateStr = toLocalDateKey(date);
    const onDay = dutiesByMonth.filter((d) => toLocalDateKey(d.dateValue) === dateStr);
    acc.total += onDay.length;
    acc.completed += onDay.filter((d) => d.statusKey === 'completed').length;
    return acc;
  }, { total: 0, completed: 0 });

  // Next upcoming duty for hero banner
  const nextDuty = upcoming[0] || null;
  const daysUntilNext = nextDuty
    ? Math.ceil(((parseDateValue(nextDuty.dateValue)?.getTime() || 0) - today.getTime()) / 86400000)
    : null;

  const summary = {
    total: dutiesByMonth.length,
    pending: dutiesByMonth.filter((d) => d.statusKey === 'pending').length,
    inProgress: dutiesByMonth.filter((d) => d.statusKey === 'in_progress').length,
    completed: dutiesByMonth.filter((d) => d.statusKey === 'completed').length,
  };
  const completionRate = summary.total ? Math.round((summary.completed / summary.total) * 100) : 0;

  if (loading) return <div className="portal-page"><div className="portal-page__loading">Đang tải lịch trực...</div></div>;

  return (
    <div className="portal-page pd2-page">
      <section className="pd2-hero">
        <div className="pd2-hero__left">
          <p className="pd2-hero__eyebrow">Nhiệm vụ & phân công</p>
          <h2 className="portal-page__title">Bảng điều hành ca trực cá nhân</h2>
          <p className="portal-page__subtitle">Theo dõi ca trực theo thời gian thực, lọc nhanh trạng thái và cập nhật hoàn thành chỉ với một thao tác.</p>
          <div className="pd2-hero__chips">
            <span className="pd2-chip">Tổng nhiệm vụ: {summary.total}</span>
            <span className="pd2-chip">Đang thực hiện: {summary.inProgress}</span>
            <span className="pd2-chip">Hoàn thành: {summary.completed}</span>
            <span className="pd2-chip">Tỉ lệ hoàn thành: {completionRate}%</span>
          </div>
        </div>

        <aside className="pd2-hero__next">
          <span className="pd2-hero__next-label">Ca trực gần nhất</span>
          <strong className="pd2-hero__next-title">{nextDuty?.titleValue || 'Chưa có lịch trực sắp tới'}</strong>
          {nextDuty ? (
            <>
              <p>{parseDateValue(nextDuty.dateValue)?.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) || '--'}</p>
              <div className="pd2-hero__next-meta">
                <span>{daysUntilNext === 0 ? 'Hôm nay' : `${daysUntilNext} ngày nữa`}</span>
                {getStatusBadge(nextDuty.statusKey)}
              </div>
            </>
          ) : (
            <p>Hiện chưa có ca trực đang chờ thực hiện.</p>
          )}
        </aside>
      </section>

      <div className="pd2-toolbar">
        <div className="pd2-toolbar__views">
          <button className={`pd2-toolbar__view ${view === 'list' ? 'is-active' : ''}`} onClick={() => setView('list')}>Danh sách nhiệm vụ</button>
          <button className={`pd2-toolbar__view ${view === 'week' ? 'is-active' : ''}`} onClick={() => setView('week')}>Lịch tuần</button>
        </div>
        <div className="pd2-toolbar__month">
          <button className="pd2-filter" type="button" onClick={() => { setSelectedMonth((prev) => shiftMonthValue(prev, -1)); setWeekOffset(0); }}>
            &lsaquo; Tháng trước
          </button>
          <ViMonthPicker className="pd2-toolbar__month-picker" value={selectedMonth} onChange={(e) => { setSelectedMonth(e.target.value); setWeekOffset(0); }} />
          <button className="pd2-filter" type="button" onClick={() => { setSelectedMonth((prev) => shiftMonthValue(prev, 1)); setWeekOffset(0); }}>
            Tháng sau &rsaquo;
          </button>
          {selectedMonth !== systemMonth && (
            <button className="pd2-filter" type="button" onClick={() => { setSelectedMonth(systemMonth); setWeekOffset(0); }}>
              Về tháng hiện tại
            </button>
          )}
          <span className="pd2-toolbar__month-label">{formatMonthLabel(selectedMonth)}</span>
        </div>
        <div className="pd2-toolbar__filters">
          {['all', 'pending', 'in_progress', 'completed'].map((f) => (
            <button key={f} className={`pd2-filter ${filter === f ? 'is-active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'all' ? 'Tất cả' : f === 'pending' ? 'Chờ thực hiện' : f === 'in_progress' ? 'Đang thực hiện' : 'Hoàn thành'}
            </button>
          ))}
        </div>
      </div>

      {view === 'week' && (
        <section className="pd2-week">
          <header className="pd2-week__header">
            <div>
              <h3>Kế hoạch theo tuần</h3>
              <p>{weekLabel}</p>
            </div>
            <div className="pd2-week__actions">
              <button onClick={() => setWeekOffset((prev) => prev - 1)}>Tuần trước</button>
              <button onClick={() => setWeekOffset(0)}>Tuần hiện tại</button>
              <button onClick={() => setWeekOffset((prev) => prev + 1)}>Tuần sau</button>
            </div>
          </header>

          <div className="pd2-week__summary">
            <span>Tổng ca trong tuần: <strong>{weekSummary.total}</strong></span>
            <span>Đã hoàn thành: <strong>{weekSummary.completed}</strong></span>
            <span>Chưa hoàn thành: <strong>{Math.max(weekSummary.total - weekSummary.completed, 0)}</strong></span>
          </div>

          <div className="pd2-week__grid">
            {weekDates.map((date, i) => {
              const dateStr = toLocalDateKey(date);
              const isToday = date.toDateString() === today.toDateString();
              const dayDuties = duties
                .filter((d) => toLocalDateKey(d.dateValue).startsWith(selectedMonth))
                .filter((d) => toLocalDateKey(d.dateValue) === dateStr)
                .sort((a, b) => {
                  const left = (a.startTimeValue || '').localeCompare(b.startTimeValue || '');
                  if (left !== 0) return left;
                  return (a.shift || '').localeCompare(b.shift || '');
                });
              return (
                <article key={i} className={`pd2-week__day ${isToday ? 'is-today' : ''}`}>
                  <header>
                    <span>{dayNames[i]}</span>
                    <strong>{date.getDate()}/{date.getMonth() + 1}</strong>
                  </header>
                  <div className="pd2-week__items">
                    {dayDuties.length === 0 ? (
                      <p className="pd2-week__empty">Không có nhiệm vụ</p>
                    ) : (
                      dayDuties.map((d, di) => (
                        <div key={di} className={`pd2-week__item pd2-week__item--${d.statusKey}`}>
                          <strong>{formatDutyTypeLabel(d.type || d.titleValue)}</strong>
                          <span className="pd2-week__line">Ngày: {parseDateValue(d.dateValue)?.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) || '--'}</span>
                          <span className="pd2-week__line pd2-week__line--time">{formatDutyTimeRange(d)}</span>
                          <span className="pd2-week__line">Ca: {formatShiftLabel(d.shift) || 'Chưa rõ ca trực'}</span>
                          <span className="pd2-week__line">Trạng thái: {getStatusLabel(d.statusKey)}</span>
                          <span className="pd2-week__line">Đơn vị: {d.unit || d.location || d.position || 'Chưa cập nhật'}</span>
                          {d.note && <span className="pd2-week__line pd2-week__line--note">Ghi chú: {d.note}</span>}
                        </div>
                      ))
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {view === 'list' && (
        <section className="pd2-list">
          {filtered.length === 0 ? (
            <div className="portal-page__empty-state"><p>Không có nhiệm vụ nào.</p></div>
          ) : (
            filtered.map((d, i) => {
              const dateObj = parseDateValue(d.dateValue);
              const isPast = dateObj && dateObj < today && d.statusKey !== 'completed';
              return (
                <article key={d.dutyId || i} className={`pd2-card pd2-card--${d.statusKey}${isPast ? ' pd2-card--overdue' : ''}`}>
                  <div className="pd2-card__date">
                    <strong>{dateObj ? dateObj.getDate() : '—'}</strong>
                    <span>{dateObj ? `Tháng ${dateObj.getMonth() + 1}` : '—'}</span>
                    <small>{dateObj ? dateObj.getFullYear() : ''}</small>
                  </div>

                  <div className="pd2-card__content">
                    <h4>{d.titleValue}</h4>
                    <div className="pd2-card__meta">
                      <span>{dateObj ? dateObj.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}</span>
                      <span>{d.shift ? `Ca: ${d.shift}` : 'Chưa có ca trực'}</span>
                      <span>{d.startTimeValue || d.endTimeValue ? `${d.startTimeValue || '--:--'} - ${d.endTimeValue || '--:--'}` : 'Chưa có giờ trực'}</span>
                      <span>{d.location || d.position || 'Chưa có vị trí'}</span>
                    </div>
                    {d.note && <p>{d.note}</p>}
                  </div>

                  <div className="pd2-card__actions">
                    {getStatusBadge(d.statusKey)}
                    {d.statusKey !== 'completed' && d.statusKey !== 'cancelled' && (
                      <button className="pd2-complete" onClick={() => handleComplete(d.dutyId)}>Đánh dấu hoàn thành</button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="pd2-upcoming">
          <header>
            <h3>Lịch trực sắp tới</h3>
            <span>{upcoming.length} nhiệm vụ đang chờ</span>
          </header>
          <div className="pd2-upcoming__grid">
            {upcoming.slice(0, 6).map((d, i) => (
              <article key={i} className="pd2-upcoming__item">
                <strong>{d.titleValue}</strong>
                <p>{parseDateValue(d.dateValue)?.toLocaleDateString('vi-VN') || '--'} {d.shift ? `• Ca ${d.shift}` : ''}</p>
                <span>{d.location || d.position || 'Chưa có vị trí'}</span>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default PortalDutyPage;
