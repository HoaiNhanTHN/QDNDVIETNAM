import { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import './PortalPages.css';

const SESSION_STATUS_META = {
  scheduled: { cls: 'warning', label: 'Sắp diễn ra' },
  'in-progress': { cls: 'primary', label: 'Đang diễn ra' },
  in_progress: { cls: 'primary', label: 'Đang diễn ra' },
  completed: { cls: 'success', label: 'Đã hoàn thành' },
  cancelled: { cls: 'danger', label: 'Đã hủy' },
  default: { cls: 'default', label: 'Chưa rõ trạng thái' },
};

function normalizeSessionStatus(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw) return 'scheduled';
  if (raw === 'in-progress') return 'in_progress';
  return raw;
}

function getSessionStatusMeta(value) {
  const key = normalizeSessionStatus(value);
  return SESSION_STATUS_META[key] || SESSION_STATUS_META.default;
}

function formatTrainingType(value) {
  const raw = String(value || '').trim().toLowerCase();
  const map = {
    tactical: 'Chiến thuật',
    physical: 'Thể lực',
    weapons: 'Vũ khí',
    medical: 'Quân y',
    communication: 'Thông tin',
    special: 'Đặc biệt',
  };
  return map[raw] || (value || 'Chưa phân loại');
}

function parseDateSafe(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateVi(value) {
  const d = parseDateSafe(value);
  return d ? d.toLocaleDateString('vi-VN') : 'Chưa cập nhật';
}

function inFuture(value) {
  const d = parseDateSafe(value);
  if (!d) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return d >= now;
}

function PortalEquipmentPage() {
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [summary, setSummary] = useState({
    assignmentCount: 0,
    sessionCount: 0,
    upcomingCount: 0,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const profile = await api.soldiers.myProfile().catch(() => null);
        const soldierId = profile?.soldier_id;

        if (!soldierId) {
          setEquipment([]);
          setSummary({ assignmentCount: 0, sessionCount: 0, upcomingCount: 0 });
          return;
        }

        const [assignmentRows, sessionRows, programRows] = await Promise.all([
          api.training.assignments.list().catch(() => []),
          api.training.sessions.list().catch(() => []),
          api.training.programs.list().catch(() => []),
        ]);

        const assignments = (Array.isArray(assignmentRows) ? assignmentRows : []).filter((row) => row?.soldier_id === soldierId);
        const programMap = new Map((Array.isArray(programRows) ? programRows : []).map((p) => [p.program_id, p.title]));

        const scheduleIdSet = new Set(assignments.map((a) => a.schedule_id).filter(Boolean));
        const programIdSet = new Set(assignments.map((a) => a.program_id).filter(Boolean));

        const sessions = (Array.isArray(sessionRows) ? sessionRows : []).filter((session) => (
          scheduleIdSet.has(session.session_id) || (session.program_id && programIdSet.has(session.program_id))
        ));

        const equipmentMap = new Map();

        sessions.forEach((session) => {
          const usages = Array.isArray(session.equipment_usages) ? session.equipment_usages : [];
          usages.forEach((usage) => {
            const item = usage.equipment || {};
            const equipmentId = item.equipment_id || usage.equipment_id;
            if (!equipmentId) return;

            const existing = equipmentMap.get(equipmentId) || {
              equipment_id: equipmentId,
              name: item.name || 'Trang bị huấn luyện',
              category: item.category || 'Chưa phân loại',
              serial_number: item.serial_number || '',
              unit: item.unit || profile?.unit || '',
              total_quantity: 0,
              total_duration: 0,
              programs: new Set(),
              sessions: [],
            };

            existing.total_quantity += Number(usage.quantity || 0);
            existing.total_duration += Number(usage.usage_duration || 0);
            if (session.program_id) {
              existing.programs.add(programMap.get(session.program_id) || `Chương trình ${session.program_id}`);
            }
            existing.sessions.push({
              session_id: session.session_id,
              title: session.title,
              date: session.date,
              start_time: session.start_time,
              end_time: session.end_time,
              location: session.location,
              instructor: session.instructor,
              training_type: session.training_type,
              status: normalizeSessionStatus(session.status),
              quantity: Number(usage.quantity || 0),
              usage_duration: Number(usage.usage_duration || 0),
              program_title: session.program_id ? (programMap.get(session.program_id) || `Chương trình ${session.program_id}`) : 'Chưa gắn chương trình',
            });

            equipmentMap.set(equipmentId, existing);
          });
        });

        const normalized = Array.from(equipmentMap.values()).map((item) => {
          const sortedSessions = [...item.sessions].sort((a, b) => {
            const left = parseDateSafe(a.date)?.getTime() || 0;
            const right = parseDateSafe(b.date)?.getTime() || 0;
            return left - right;
          });

          const upcoming = sortedSessions.find((s) => inFuture(s.date) && s.status !== 'cancelled') || null;
          const latest = sortedSessions[sortedSessions.length - 1] || null;

          return {
            ...item,
            programs: Array.from(item.programs),
            sessions: sortedSessions,
            session_count: sortedSessions.length,
            upcoming,
            latest,
          };
        }).sort((a, b) => {
          const left = parseDateSafe(a.upcoming?.date || a.latest?.date)?.getTime() || 0;
          const right = parseDateSafe(b.upcoming?.date || b.latest?.date)?.getTime() || 0;
          return right - left;
        });

        setEquipment(normalized);
        setSummary({
          assignmentCount: assignments.length,
          sessionCount: sessions.length,
          upcomingCount: sessions.filter((s) => inFuture(s.date) && normalizeSessionStatus(s.status) !== 'cancelled').length,
        });
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const getStatusBadge = (status) => {
    const m = getSessionStatusMeta(status);
    return <span className={`portal-page__badge portal-page__badge--${m.cls}`}>{m.label}</span>;
  };

  const filtered = equipment.filter((e) => {
    const keyword = search.trim().toLowerCase();
    const matchSearch = !keyword
      || String(e.name || '').toLowerCase().includes(keyword)
      || String(e.category || '').toLowerCase().includes(keyword)
      || String(e.serial_number || '').toLowerCase().includes(keyword);

    const statuses = e.sessions.map((session) => session.status);
    const matchFilter = filter === 'all'
      || (filter === 'upcoming' && !!e.upcoming)
      || (filter === 'in_progress' && statuses.includes('in_progress'))
      || (filter === 'completed' && statuses.includes('completed'));

    return matchSearch && matchFilter;
  });

  const stats = {
    total: equipment.length,
    sessionLinked: equipment.filter((e) => e.session_count > 0).length,
    upcoming: equipment.filter((e) => !!e.upcoming).length,
    activePrograms: new Set(equipment.flatMap((e) => e.programs)).size,
  };

  if (loading) return <div className="portal-page"><div className="portal-page__loading">Đang tải trang bị huấn luyện được giao...</div></div>;

  return (
    <div className="portal-page peqx-page">
      <section className="peqx-head">
        <div className="peqx-head__content">
          <p className="peqx-head__eyebrow">Trang bị cá nhân</p>
          <h2 className="portal-page__title peqx-head__title">Trang bị được giao theo chương trình huấn luyện</h2>
          <p className="portal-page__subtitle peqx-head__subtitle">
            Chỉ hiển thị các trang bị phục vụ các buổi huấn luyện mà bạn được phân công, không hiển thị toàn bộ kho.
          </p>
          <div className="peqx-head__chips">
            <span>Phân công: <strong>{summary.assignmentCount}</strong></span>
            <span>Buổi huấn luyện liên quan: <strong>{summary.sessionCount}</strong></span>
            <span>Buổi sắp tới: <strong>{summary.upcomingCount}</strong></span>
          </div>
        </div>

        <div className="peqx-head__stats">
          <article>
            <span>Tổng trang bị được giao</span>
            <strong>{stats.total}</strong>
          </article>
          <article>
            <span>Trang bị có lịch huấn luyện</span>
            <strong>{stats.sessionLinked}</strong>
          </article>
          <article>
            <span>Có lịch sử dụng sắp tới</span>
            <strong>{stats.upcoming}</strong>
          </article>
          <article>
            <span>Chương trình liên quan</span>
            <strong>{stats.activePrograms}</strong>
          </article>
        </div>
      </section>

      <section className="peqx-toolbar">
        <div className="peqx-search">
          <input
            type="text"
            placeholder="Tìm theo tên trang bị, mã hoặc loại..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="peqx-filters">
          {[
            { value: 'all', label: 'Tất cả' },
            { value: 'upcoming', label: 'Sắp sử dụng' },
            { value: 'in_progress', label: 'Đang diễn ra' },
            { value: 'completed', label: 'Đã hoàn thành' },
          ].map((item) => (
            <button
              key={item.value}
              className={filter === item.value ? 'is-active' : ''}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="portal-page__empty-state peqx-empty">
          <h3>Chưa có trang bị huấn luyện được giao</h3>
          <p>
            Hệ thống chỉ hiển thị trang bị nằm trong các buổi huấn luyện thuộc chương trình bạn được phân công.
          </p>
        </div>
      ) : (
        <section className="peqx-grid">
          {filtered.map((eq) => {
            const next = eq.upcoming;
            const latest = eq.latest;

            return (
              <article key={eq.equipment_id} className="peqx-card" onClick={() => setSelected(eq)}>
                <header className="peqx-card__head">
                  <div>
                    <h4>{eq.name}</h4>
                    <p>{eq.category}</p>
                  </div>
                  {getStatusBadge((next || latest)?.status)}
                </header>

                <div className="peqx-card__meta">
                  <span>Mã trang bị: <strong>{eq.serial_number || eq.equipment_id}</strong></span>
                  <span>Đơn vị quản lý: <strong>{eq.unit || 'Chưa cập nhật'}</strong></span>
                </div>

                <div className="peqx-card__kpis">
                  <article>
                    <span>Số buổi dùng</span>
                    <strong>{eq.session_count}</strong>
                  </article>
                  <article>
                    <span>Tổng SL cấp dùng</span>
                    <strong>{eq.total_quantity}</strong>
                  </article>
                  <article>
                    <span>Thời lượng sử dụng</span>
                    <strong>{eq.total_duration} phút</strong>
                  </article>
                </div>

                <div className="peqx-card__timeline">
                  <span>Lần gần nhất: <strong>{formatDateVi(latest?.date)}</strong></span>
                  <span>Sắp tới: <strong>{formatDateVi(next?.date)}</strong></span>
                </div>

                <div className="peqx-card__programs">
                  {eq.programs.slice(0, 3).map((program, idx) => <span key={`${eq.equipment_id}-${idx}`}>{program}</span>)}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {selected && (
        <div className="portal-page__modal-overlay" onClick={() => setSelected(null)}>
          <div className="portal-page__modal peqx-modal" onClick={(e) => e.stopPropagation()}>
            <div className="portal-page__modal-header">
              <h3>Chi tiết trang bị huấn luyện được giao</h3>
              <button className="portal-page__modal-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="portal-page__modal-body">
              <div className="peqx-modal__top">
                <div>
                  <h4>{selected.name}</h4>
                  <p>{selected.category}</p>
                </div>
                <div className="peqx-modal__quick">
                  <span>Tổng buổi: <strong>{selected.session_count}</strong></span>
                  <span>Tổng số lượng: <strong>{selected.total_quantity}</strong></span>
                  <span>Tổng thời lượng: <strong>{selected.total_duration} phút</strong></span>
                </div>
              </div>

              <div className="peqx-modal__programs">
                {selected.programs.map((program, idx) => <span key={`program-${idx}`}>{program}</span>)}
              </div>

              <div className="peqx-modal__sessions">
                {selected.sessions.map((session) => (
                  <article key={`${selected.equipment_id}-${session.session_id}`} className="peqx-modal__session">
                    <header>
                      <strong>{session.title || 'Buổi huấn luyện'}</strong>
                      {getStatusBadge(session.status)}
                    </header>
                    <div className="peqx-modal__session-lines">
                      <span>Ngày: <strong>{formatDateVi(session.date)}</strong></span>
                      <span>Khung giờ: <strong>{session.start_time || '--:--'} - {session.end_time || '--:--'}</strong></span>
                      <span>Nội dung: <strong>{formatTrainingType(session.training_type)}</strong></span>
                      <span>Địa điểm: <strong>{session.location || 'Chưa cập nhật'}</strong></span>
                      <span>HLV phụ trách: <strong>{session.instructor || 'Chưa cập nhật'}</strong></span>
                      <span>Số lượng cấp dùng: <strong>{session.quantity}</strong></span>
                      <span>Thời lượng dùng: <strong>{session.usage_duration} phút</strong></span>
                      <span>Chương trình: <strong>{session.program_title}</strong></span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PortalEquipmentPage;
