import { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import { Icon } from './portalIcons.jsx';
import './PortalPages.css';

const STATUS_MAP = {
  scheduled: { label: 'Lên lịch', cls: 'info' },
  in_progress: { label: 'Đang diễn ra', cls: 'warning' },
  completed: { label: 'Hoàn thành', cls: 'success' },
  cancelled: { label: 'Đã hủy', cls: 'danger' },
};

const OPS_EVENT_TYPE_MAP = {
  training: 'Huấn luyện',
  health: 'Y tế',
  meeting: 'Họp',
  competition: 'Thi đua',
};

const OPS_EVENT_STATUS_MAP = {
  scheduled: 'Đang lên kế hoạch',
  in_progress: 'Đang diễn ra',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
};

const TRAINING_TYPE_LABELS = {
  tactical: 'Chiến thuật',
  technical: 'Kỹ thuật',
  fitness: 'Thể lực',
  logistics: 'Hậu cần',
  political: 'Chính trị',
  discipline: 'Điều lệnh',
  medical: 'Quân y',
  shooting: 'Bắn súng',
};

const TRAINING_SETUP_MARKER = '[[TRAINING_TYPE_SETUP]]';
const TRAINING_SETUP_LABELS = {
  drill_scope: 'Phạm vi diễn tập',
  formation: 'Đội hình',
  objective: 'Mục tiêu',
  emphasis: 'Trọng tâm',
  method: 'Phương pháp',
};

function normalizeSessionStatus(status) {
  const raw = String(status || '').toLowerCase().trim();
  if (!raw) return 'scheduled';
  if (raw === 'in-progress') return 'in_progress';
  return raw;
}

function getOpsEventTypeLabel(type) {
  return OPS_EVENT_TYPE_MAP[String(type || '').toLowerCase()] || 'Sự kiện tác chiến';
}

function getOpsEventStatusLabel(status) {
  const key = String(status || 'scheduled').toLowerCase().replace('-', '_');
  return OPS_EVENT_STATUS_MAP[key] || 'Đang lên kế hoạch';
}

function isLikelyTechnicalIdentifier(value) {
  const text = String(value || '').trim();
  if (!text) return false;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)) return true;
  if (!text.includes(' ') && /^[a-z0-9-]{20,}$/i.test(text)) return true;
  return false;
}

function formatInstructorDisplay(session = {}) {
  const preferredName = String(session?.instructor_name || '').trim();
  if (preferredName && !isLikelyTechnicalIdentifier(preferredName)) return preferredName;

  const rawInstructor = String(session?.instructor || '').trim();
  if (rawInstructor && !isLikelyTechnicalIdentifier(rawInstructor)) return rawInstructor;

  const serviceNumber = String(session?.instructor_service_number || '').trim();
  if (serviceNumber) return `Mã quân nhân: ${serviceNumber}`;

  return 'Chưa cập nhật';
}

function formatTrainingTypeLabel(value) {
  const raw = String(value || '').trim();
  if (!raw) return '—';
  const key = raw.toLowerCase();
  return TRAINING_TYPE_LABELS[key] || raw;
}

function formatTrainingNote(rawNote) {
  const raw = String(rawNote || '').trim();
  if (!raw) return '';
  if (!raw.includes(TRAINING_SETUP_MARKER)) return raw;

  const [prefix, markerPart] = raw.split(TRAINING_SETUP_MARKER);
  const base = String(prefix || '').trim();
  const setupRaw = String(markerPart || '').trim();
  if (!setupRaw) return base;

  const jsonStart = setupRaw.indexOf('{');
  const setupJsonText = jsonStart >= 0 ? setupRaw.slice(jsonStart) : setupRaw;

  try {
    const parsed = JSON.parse(setupJsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return base || setupRaw;
    const entries = Object.entries(parsed)
      .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
      .map(([key, value]) => `${TRAINING_SETUP_LABELS[key] || key}: ${String(value).trim()}`);
    const setupLine = entries.length ? `Thiết lập: ${entries.join('; ')}` : '';
    return [base, setupLine].filter(Boolean).join('\n');
  } catch {
    return base || setupRaw;
  }
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeComparable(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9@._\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildIdentityCandidates(profile = {}, authProfile = {}) {
  const values = [
    profile?.full_name,
    profile?.soldier_id,
    profile?.service_number,
    profile?.work_email,
    profile?.email,
    profile?.username,
    authProfile?.full_name,
    authProfile?.email,
    authProfile?.user_id,
    authProfile?.username,
  ];

  return [...new Set(values
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .map((item) => normalizeComparable(item))
    .filter(Boolean))];
}

function isInstructorMatched(instructorText, identityCandidates = []) {
  const normalizedInstructor = normalizeComparable(instructorText);
  if (!normalizedInstructor || identityCandidates.length === 0) return false;
  const instructorTokens = normalizedInstructor.split(/[;,/|]+/g).map((item) => item.trim()).filter(Boolean);

  return identityCandidates.some((candidate) => {
    if (!candidate) return false;
    if (candidate === normalizedInstructor) return true;
    if (instructorTokens.includes(candidate)) return true;
    if (candidate.length >= 4 && normalizedInstructor.includes(candidate)) return true;
    return false;
  });
}

function getAssignmentStatusTone(status) {
  const raw = normalizeText(status);
  if (!raw) return 'primary';
  if (raw.includes('hoàn thành') || raw.includes('completed')) return 'success';
  if (raw.includes('hủy') || raw.includes('cancel')) return 'danger';
  if (raw.includes('thực hiện') || raw.includes('in_progress') || raw.includes('in progress')) return 'warning';
  return 'primary';
}

function buildOpsSetupSummary(event = {}) {
  const setup = event?.setup || {};
  const type = String(event?.type || '').toLowerCase();
  if (type === 'training') {
    return [
      `Mục tiêu: ${setup.objective || 'Chưa cập nhật'}`,
      `Điểm danh: ${setup.requires_checkin ? 'Bắt buộc' : 'Không bắt buộc'}`,
      `Vật dụng bắt buộc: ${Array.isArray(setup.required_items) && setup.required_items.length > 0 ? setup.required_items.join(', ') : 'Không yêu cầu'}`
    ];
  }
  if (type === 'health') {
    return [
      `Phạm vi kiểm tra: ${setup.screening_scope || 'Chưa cập nhật'}`,
      `Khai báo triệu chứng: ${setup.requires_symptom_form ? 'Bắt buộc' : 'Không bắt buộc'}`,
      `Giấy tờ cần mang: ${Array.isArray(setup.required_documents) && setup.required_documents.length > 0 ? setup.required_documents.join(', ') : 'Không yêu cầu'}`
    ];
  }
  if (type === 'meeting') {
    return [
      `Nội dung: ${setup.agenda || 'Chưa cập nhật'}`,
      `Hạn xác nhận: ${setup.confirm_deadline || 'Chưa đặt'}`,
      `Tài liệu cần đọc: ${Array.isArray(setup.materials) && setup.materials.length > 0 ? setup.materials.join(', ') : 'Không có'}`
    ];
  }
  if (type === 'competition') {
    return [
      `Thể thức: ${setup.format || 'Chưa cập nhật'}`,
      `Quy tắc chấm: ${setup.scoring_rule || 'Chưa cập nhật'}`,
      `Hạn đăng ký: ${setup.registration_deadline || 'Chưa đặt'}`
    ];
  }
  return [];
}

function PortalTrainingSchedule() {
  const [sessions, setSessions] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [opsEvents, setOpsEvents] = useState([]);
  const [mySoldierId, setMySoldierId] = useState('');
  const [myServiceNumber, setMyServiceNumber] = useState('');
  const [identityCandidates, setIdentityCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedSession, setSelectedSession] = useState(null);
  const [selectedOpsEvent, setSelectedOpsEvent] = useState(null);
  const [interactionAction, setInteractionAction] = useState('');
  const [interactionNote, setInteractionNote] = useState('');
  const [interactionPayload, setInteractionPayload] = useState({
    competition_score: '',
    competition_result: ''
  });
  const [interactionBusy, setInteractionBusy] = useState(false);
  const [interactionMessage, setInteractionMessage] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [profile, authProfile] = await Promise.all([
          api.soldiers.myProfile().catch(() => null),
          api.auth.me().catch(() => null),
        ]);
        const soldierId = String(profile?.soldier_id || '').trim();
        const serviceNumber = String(profile?.service_number || '').trim();
        const identityPool = buildIdentityCandidates(profile, authProfile);
        setMySoldierId(soldierId);
        setMyServiceNumber(serviceNumber);
        setIdentityCandidates(identityPool);

        const [sess, progs, assigns, events] = await Promise.all([
          api.training.sessions.list().catch(() => []),
          api.training.programs.list().catch(() => []),
          soldierId ? api.training.assignments.list().catch(() => []) : Promise.resolve([]),
          api.calendarEvents.list().catch(() => []),
        ]);

        const programMap = new Map((Array.isArray(progs) ? progs : []).map((p) => [p.program_id, p]));

        const allSessions = (Array.isArray(sess) ? sess : []).map((s) => ({
          session_id: s.session_id,
          date: s.date,
          title: s.title || s.training_type,
          training_type: s.training_type,
          location: s.location,
          start_time: s.start_time,
          end_time: s.end_time,
          instructor: s.instructor,
          instructor_id: s.instructor_id,
          instructor_name: s.instructor_name,
          instructor_service_number: s.instructor_service_number,
          unit: s.unit,
          program_id: s.program_id,
          program_title: s.program_id ? (programMap.get(s.program_id)?.title || programMap.get(s.program_id)?.name || '') : '',
          note: s.note,
          status: normalizeSessionStatus(s.status),
          hasResult: Array.isArray(s.results) ? s.results.some((r) => r.soldier_id === soldierId) : false,
        }));

        const normalizedAssignments = Array.isArray(assigns) ? assigns : [];
        let scopedAssignments = normalizedAssignments;
        let scopedSessions = allSessions;
        if (soldierId) {
          const soldierAssignments = normalizedAssignments.filter((a) => String(a?.soldier_id || '').trim() === soldierId);
          scopedAssignments = soldierAssignments;
          const assignedProgramIds = new Set(soldierAssignments.map((a) => a.program_id).filter(Boolean));
          const profileUnit = String(profile?.unit || '').trim().toLowerCase();
          const isLeadInstructorSession = (session) => {
            const sessionInstructorId = String(session?.instructor_id || '').trim();
            const sessionInstructorServiceNumber = String(session?.instructor_service_number || '').trim();
            const byId = Boolean(sessionInstructorId) && (
              sessionInstructorId === soldierId
              || (serviceNumber && sessionInstructorId === serviceNumber)
            );
            const byServiceNumber = Boolean(serviceNumber)
              && Boolean(sessionInstructorServiceNumber)
              && sessionInstructorServiceNumber === serviceNumber;
            const byLegacyText = isInstructorMatched(session?.instructor, identityPool)
              || isInstructorMatched(session?.instructor_name, identityPool);
            return byId || byServiceNumber || byLegacyText;
          };

          scopedSessions = allSessions.filter((s) => (
            (s.program_id && assignedProgramIds.has(s.program_id))
            || (profileUnit && String(s.unit || '').trim().toLowerCase() === profileUnit)
            || isLeadInstructorSession(s)
            || s.hasResult
          ));
        }

        scopedSessions.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
        setSessions(scopedSessions);
        setAssignments(scopedAssignments);
        setPrograms(Array.isArray(progs) ? progs : []);

        const tactical = (Array.isArray(events) ? events : [])
          .sort((a, b) => new Date(a.date || a.start_date || 0) - new Date(b.date || b.start_date || 0));
        setOpsEvents(tactical);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const dayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  const toDateKey = (dateValue) => {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getSessionDateKey = (session) => {
    const raw = String(session?.date || session?.session_date || '').trim();
    if (!raw) return '';
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
    return toDateKey(raw);
  };

  const getSessionsForDate = (date) => {
    const dateStr = toDateKey(date);
    return sessions.filter(s => {
      return getSessionDateKey(s) === dateStr;
    });
  };

  const monthCursor = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);

  const getMonthCells = (anchorMonth) => {
    const year = anchorMonth.getFullYear();
    const month = anchorMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startPad = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - startPad);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return {
        date,
        inCurrentMonth: date.getMonth() === month,
      };
    });
  };

  const formatWeekRangeLabel = (startDate, endDate) => {
    const sameMonth = startDate.getMonth() === endDate.getMonth() && startDate.getFullYear() === endDate.getFullYear();
    if (sameMonth) {
      return `${String(startDate.getDate()).padStart(2, '0')} - ${String(endDate.getDate()).padStart(2, '0')}/${String(startDate.getMonth() + 1).padStart(2, '0')}/${startDate.getFullYear()}`;
    }
    return `${formatDate(startDate)} - ${formatDate(endDate)} (${endDate.getFullYear()})`;
  };

  const truncateLabel = (text, maxLength = 26) => {
    const value = String(text || '').trim();
    if (!value) return 'Buổi huấn luyện';
    if (value.length <= maxLength) return value;
    return `${value.slice(0, maxLength - 1)}…`;
  };

  const directAssignmentBySessionId = new Map();
  const assignmentByProgramId = new Map();
  (assignments || []).forEach((assignment) => {
    if (!assignment) return;
    const keyBySession = String(assignment.schedule_id || '').trim();
    const keyByProgram = String(assignment.program_id || '').trim();
    if (keyBySession && !directAssignmentBySessionId.has(keyBySession)) {
      directAssignmentBySessionId.set(keyBySession, assignment);
    }
    if (keyByProgram && !assignmentByProgramId.has(keyByProgram)) {
      assignmentByProgramId.set(keyByProgram, assignment);
    }
  });

  const getSessionScopeMeta = (session) => {
    const instructorId = String(session?.instructor_id || '').trim();
    const instructorServiceNumber = String(session?.instructor_service_number || '').trim();
    const isLeadById = Boolean(mySoldierId) && Boolean(instructorId) && instructorId === mySoldierId;
    const isLeadByServiceNumber = Boolean(myServiceNumber) && (
      (Boolean(instructorId) && instructorId === myServiceNumber)
      || (Boolean(instructorServiceNumber) && instructorServiceNumber === myServiceNumber)
    );
    const isLegacyLead = isInstructorMatched(session?.instructor, identityCandidates)
      || isInstructorMatched(session?.instructor_name, identityCandidates);
    const isLeadInstructor = isLeadById || isLeadByServiceNumber || isLegacyLead;
    if (isLeadInstructor) {
      return {
        type: 'lead',
        tone: 'lead',
        label: 'Bạn phụ trách',
        detail: 'Vai trò: Phụ trách buổi huấn luyện',
      };
    }

    const sessionId = String(session?.session_id || '').trim();
    const programId = String(session?.program_id || '').trim();
    const directAssignment = sessionId ? directAssignmentBySessionId.get(sessionId) : null;
    if (directAssignment) {
      return {
        type: 'assigned',
        tone: getAssignmentStatusTone(directAssignment.status),
        label: 'Bạn tham gia',
        detail: `Vai trò: Tham gia theo phân công trực tiếp${directAssignment.status ? ` (${directAssignment.status})` : ''}`,
      };
    }

    const programAssignment = programId ? assignmentByProgramId.get(programId) : null;
    if (programAssignment) {
      return {
        type: 'assigned',
        tone: 'info',
        label: 'Theo phân công',
        detail: `Vai trò: Tham gia theo chương trình${programAssignment.status ? ` (${programAssignment.status})` : ''}`,
      };
    }

    return {
      type: 'unit',
      tone: 'neutral',
      label: 'Lịch đơn vị',
      detail: mySoldierId ? 'Vai trò: Lịch đơn vị' : 'Vai trò: Chưa xác định hồ sơ quân nhân',
    };
  };

  const formatDate = (d) => d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  const formatFullDate = (d) => { if (!d) return '—'; return new Date(d).toLocaleDateString('vi-VN'); };
  const formatTimeRange = (start, end) => {
    const startLabel = start || '00:00';
    return end ? `${startLabel} - ${end}` : startLabel;
  };
  const getTrainingShiftLabel = (startTime) => {
    const hour = Number(String(startTime || '').split(':')[0]);
    if (Number.isNaN(hour)) return 'Không xác định';
    if (hour < 12) return 'Buổi sáng';
    if (hour < 18) return 'Buổi chiều';
    return 'Buổi tối';
  };
  const formatOpsDateRange = (event) => {
    const startRaw = event?.start_date || event?.date;
    if (!startRaw) return '—';
    const startText = new Date(startRaw).toLocaleDateString('vi-VN');
    const endRaw = event?.end_date;
    if (endRaw && endRaw !== startRaw) {
      return `${startText} → ${new Date(endRaw).toLocaleDateString('vi-VN')}`;
    }
    return startText;
  };

  const getOpsActions = (eventType) => {
    if (eventType === 'training') {
      return [
        { value: 'checkin_training', label: 'Xác nhận tham gia huấn luyện' },
        { value: 'report_absence', label: 'Báo vắng buổi huấn luyện' },
        { value: 'submit_training_note', label: 'Xác nhận kèm ghi chú huấn luyện' }
      ];
    }
    if (eventType === 'health') {
      return [
        { value: 'confirm_health_attendance', label: 'Xác nhận đã tham gia kiểm tra y tế' },
        { value: 'report_health_issue', label: 'Báo vấn đề sức khỏe' }
      ];
    }
    if (eventType === 'meeting') {
      return [
        { value: 'confirm_meeting_attendance', label: 'Xác nhận tham dự họp' },
        { value: 'submit_meeting_question', label: 'Xác nhận và gửi câu hỏi trước họp' }
      ];
    }
    if (eventType === 'competition') {
      return [
        { value: 'register_competition', label: 'Xác nhận đăng ký thi đua' },
        { value: 'submit_competition_result', label: 'Xác nhận nộp kết quả thi đua' }
      ];
    }
    return [];
  };

  const handleSubmitEventInteraction = async () => {
    if (!selectedOpsEvent?.event_id || !interactionAction) return;
    setInteractionBusy(true);
    setInteractionMessage('');
    const payload = {};
    if (interactionAction === 'submit_competition_result') {
      if (interactionPayload.competition_score !== '') {
        payload.score = Number(interactionPayload.competition_score);
      }
      if (interactionPayload.competition_result.trim()) {
        payload.result = interactionPayload.competition_result.trim();
      }
    }
    try {
      const response = await api.calendarEvents.submitInteraction(selectedOpsEvent.event_id, {
        action: interactionAction,
        note: interactionNote,
        payload
      });
      const nextEvent = response?.event || null;
      if (nextEvent) {
        setOpsEvents((prev) => prev.map((item) => (
          (item.event_id || item.id) === (nextEvent.event_id || nextEvent.id)
            ? nextEvent
            : item
        )));
        setSelectedOpsEvent(nextEvent);
      }
      setInteractionMessage('Đã ghi nhận xác nhận của bạn cho sự kiện này.');
      setInteractionNote('');
      setInteractionPayload({ competition_score: '', competition_result: '' });
    } catch (error) {
      setInteractionMessage(error?.message || 'Không thể ghi nhận xác nhận. Vui lòng thử lại.');
    } finally {
      setInteractionBusy(false);
    }
  };

  const openOpsEventDetails = (event) => {
    setSelectedOpsEvent(event);
    setInteractionAction('');
    setInteractionNote('');
    setInteractionPayload({ competition_score: '', competition_result: '' });
    setInteractionMessage('');
  };

  const closeOpsEventDetails = () => {
    setSelectedOpsEvent(null);
    setInteractionAction('');
    setInteractionNote('');
    setInteractionPayload({ competition_score: '', competition_result: '' });
    setInteractionMessage('');
  };

  const renderUpcomingPanel = (limit = 5) => (
    <section className="pts-modern-card">
      <div className="pts-modern-card__header">
        <h3 className="pts-modern-card__title"><Icon name="calendar" size={16} /> Buổi huấn luyện sắp tới</h3>
        <span className="pts-modern-card__badge">{Math.min(upcomingSessions.length, limit)}</span>
      </div>
      {upcomingSessions.length === 0 ? (
        <div className="pts-modern-empty">Chưa có buổi huấn luyện sắp tới.</div>
      ) : (
        <div className="pts-modern-upcoming">
          {upcomingSessions.slice(0, limit).map((s, i) => (
            <button
              key={s.session_id || `${s.date || s.session_date || 'd'}-${s.start_time || 't'}-${i}`}
              type="button"
              className="pts-modern-upcoming__item"
              onClick={() => setSelectedSession(s)}
            >
              <div className="pts-modern-upcoming__stamp">
                <span>{formatFullDate(s.date || s.session_date)}</span>
                <strong>{s.start_time || '00:00'}</strong>
              </div>
              <div className="pts-modern-upcoming__body">
                <strong>{s.title || s.subject || 'Buổi huấn luyện'}</strong>
                <span>{s.program_title || (s.program_id ? 'Chương trình đã phân công' : 'Chưa gắn chương trình')}</span>
                <span>{getTrainingShiftLabel(s.start_time)} • {formatTimeRange(s.start_time, s.end_time)}</span>
                <span>{s.location || 'Chưa có địa điểm'} • {formatInstructorDisplay(s)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );

  const renderOpsPanel = (limit = 8) => (
    <section className="pts-modern-card">
      <div className="pts-modern-card__header">
        <h3 className="pts-modern-card__title"><Icon name="calendar" size={16} /> Lịch tác chiến đồng bộ</h3>
        <span className="pts-modern-card__badge">{Math.min(opsEvents.length, limit)}</span>
      </div>
      {opsEvents.length === 0 ? (
        <div className="pts-modern-empty">Chưa có lịch tác chiến nào từ /admin.</div>
      ) : (
        <div className="pts-modern-ops">
          {opsEvents.slice(0, limit).map((event, idx) => (
            <button
              key={event.event_id || event.id || idx}
              type="button"
              className="pts-modern-ops__item"
              onClick={() => openOpsEventDetails(event)}
            >
              <div className="pts-modern-ops__top">
                <strong>{event.title || 'Nhiệm vụ tác chiến'}</strong>
                <span>{getOpsEventTypeLabel(event.type || event.event_type)}</span>
              </div>
              <div className="pts-modern-ops__meta">
                <span>{formatOpsDateRange(event)} • {formatTimeRange(event.start_time || event.time, event.end_time)}</span>
                <span>{event.location || event.unit || 'Chưa có địa điểm'}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );

  const toSessionStartDateTime = (session) => {
    const dateKey = getSessionDateKey(session);
    if (!dateKey) return null;
    const timeKey = String(session?.start_time || '00:00').trim();
    const normalizedTime = /^\d{2}:\d{2}(:\d{2})?$/.test(timeKey) ? timeKey : '00:00';
    const start = new Date(`${dateKey}T${normalizedTime}`);
    return Number.isNaN(start.getTime()) ? null : start;
  };

  const now = new Date();

  const upcomingSessions = [...sessions]
    .filter((s) => s.status !== 'cancelled')
    .filter((s) => {
      const start = toSessionStartDateTime(s);
      return start && start.getTime() >= now.getTime();
    })
    .sort((a, b) => {
      const startA = toSessionStartDateTime(a)?.getTime() || 0;
      const startB = toSessionStartDateTime(b)?.getTime() || 0;
      return startA - startB;
    })
    .slice(0, 5);

  const assignedProgramIds = new Set((assignments || []).map((a) => a.program_id).filter(Boolean));
  const visiblePrograms = programs.filter((p) => assignedProgramIds.has(p.program_id));

  const sessionsByProgramId = sessions.reduce((acc, s) => {
    if (!s.program_id) return acc;
    if (!acc[s.program_id]) acc[s.program_id] = [];
    acc[s.program_id].push(s);
    return acc;
  }, {});

  const totalCompleted = sessions.filter(s => s.status === 'completed').length;
  const totalScheduled = sessions.filter(s => s.status === 'scheduled' || s.status === 'in_progress').length;
  const selectedScopeMeta = selectedSession ? getSessionScopeMeta(selectedSession) : null;
  const selectedSessionNote = selectedSession ? formatTrainingNote(selectedSession.note) : '';

  if (loading) return <div className="portal-page"><div className="portal-page__loading">Đang tải lịch huấn luyện...</div></div>;

  return (
    <div className="portal-page">
      {/* Header */}
      <div className="portal-page__header">
        <div>
          <h2 className="portal-page__title">Lịch huấn luyện</h2>
          <p className="portal-page__subtitle">Thời khóa biểu và chương trình huấn luyện cá nhân</p>
        </div>
        <div className="portal-page__actions">
          {['week', 'month', 'list'].map(v => (
            <button key={v} className={`portal-page__tab ${view === v ? 'is-active' : ''}`}
              onClick={() => setView(v)}>
              {v === 'week' ? 'Tuần' : v === 'month' ? 'Tháng' : 'Danh sách'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className="portal-page__stat-row">
        <div className="portal-page__mini-stat portal-page__mini-stat--primary">
          <span className="portal-page__mini-stat-value">{sessions.length}</span>
          <span className="portal-page__mini-stat-label">Tổng buổi HL</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--success">
          <span className="portal-page__mini-stat-value">{totalCompleted}</span>
          <span className="portal-page__mini-stat-label">Hoàn thành</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--warning">
          <span className="portal-page__mini-stat-value">{totalScheduled}</span>
          <span className="portal-page__mini-stat-label">Sắp tới</span>
        </div>
        <div className="portal-page__mini-stat portal-page__mini-stat--info">
          <span className="portal-page__mini-stat-value">{programs.length}</span>
          <span className="portal-page__mini-stat-label">Chương trình</span>
        </div>
      </div>

      {/* Week View */}
      {view === 'week' && (
        <div className="pts-main-grid">
          <div className="pts-main-grid__left">
            <div className="pts-week">
              <div className="pts-nav">
                <button className="pts-nav-btn" onClick={() => setWeekOffset(w => w - 1)}>← Tuần trước</button>
                <span className="pts-nav-label">
                  Tuần {formatWeekRangeLabel(weekDays[0], weekDays[6])}
                </span>
                <button className={`pts-nav-btn ${weekOffset === 0 ? 'is-active' : ''}`} onClick={() => setWeekOffset(0)}>Tuần này</button>
                <button className="pts-nav-btn" onClick={() => setWeekOffset(w => w + 1)}>Tuần sau →</button>
              </div>
              <div className="pts-legend">
                <span><i className="pts-dot pts-dot--primary" /> Buổi huấn luyện</span>
                <span><i className="pts-dot pts-dot--warning" /> Sắp diễn ra trong tuần</span>
                <span><i className="pts-dot pts-dot--success" /> Đã hoàn thành</span>
              </div>
              <div className="pts-week-grid">
                {weekDays.map((day, i) => {
                  const daySessions = getSessionsForDate(day);
                  const isToday = day.toDateString() === today.toDateString();
                  return (
                    <div key={i} className={`pts-week-col${isToday ? ' pts-week-col--today' : ''}`}>
                      <div className="pts-week-header">
                        <span className="pts-week-day">{dayLabels[i]}</span>
                        <span className="pts-week-date">{formatDate(day)}</span>
                        {daySessions.length > 0 && <span className="pts-week-count">{daySessions.length} buổi</span>}
                      </div>
                      <div className="pts-week-body">
                        {daySessions.length === 0 ? (
                          <span className="pts-week-empty">—</span>
                        ) : (
                          daySessions.map((s, idx) => {
                            const scopeMeta = getSessionScopeMeta(s);
                            return (
                            <div key={idx} className="pts-session-card" onClick={() => setSelectedSession(s)}>
                              <div className="pts-scope-badges">
                                <span className={`pts-scope-badge pts-scope-badge--${scopeMeta.tone}`}>{scopeMeta.label}</span>
                              </div>
                              <div className="pts-session-card__time">{getTrainingShiftLabel(s.start_time)} • {formatTimeRange(s.start_time, s.end_time)}</div>
                              <strong className="pts-session-card__title">{s.title || s.subject || 'Buổi huấn luyện'}</strong>
                              <span className="pts-session-card__role">{scopeMeta.detail}</span>
                              <span className="pts-session-card__meta">Chương trình: {s.program_title || (s.program_id ? 'Đã phân công chương trình' : 'Chưa gắn')}</span>
                              <span className="pts-session-card__meta">Địa điểm: {s.location || 'Chưa cập nhật'}</span>
                              <span className="pts-session-card__meta">Phụ trách: {formatInstructorDisplay(s)}</span>
                            </div>
                          );})
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="pts-main-grid__right pts-main-grid__right--command">
            <section className="pts-modern-card pts-modern-card--summary">
              <div className="pts-modern-summary">
                <div><strong>{sessions.length}</strong><span>Tổng buổi</span></div>
                <div><strong>{totalCompleted}</strong><span>Hoàn thành</span></div>
                <div><strong>{totalScheduled}</strong><span>Sắp tới</span></div>
              </div>
            </section>
            {renderUpcomingPanel(4)}
            {renderOpsPanel(4)}
          </aside>
        </div>
      )}

      {/* Month View */}
      {view === 'month' && (
        <div className="pts-month">
          <div className="pts-nav pts-nav--month">
            <button className="pts-nav-btn" onClick={() => setMonthOffset((prev) => prev - 1)}>← Tháng trước</button>
            <span className="pts-nav-label pts-nav-label--month">{monthCursor.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}</span>
            <button className={`pts-nav-btn ${monthOffset === 0 ? 'is-active' : ''}`} onClick={() => setMonthOffset(0)}>Tháng hiện tại</button>
            <button className="pts-nav-btn" onClick={() => setMonthOffset((prev) => prev + 1)}>Tháng sau →</button>
          </div>
          <div className="pts-month-grid">
            {dayLabels.map(d => <div key={d} className="pts-month-header">{d}</div>)}
            {getMonthCells(monthCursor).map((cell, i) => {
              const daySessions = getSessionsForDate(cell.date);
              const isToday = cell.date.toDateString() === today.toDateString();
              const monthCellCol = i % 7;
              const monthCellRow = Math.floor(i / 7);
              const isTooltipLeft = monthCellCol <= 1;
              const isTooltipRight = monthCellCol >= 5;
              const isTooltipUpward = monthCellRow >= 4;
              const daySessionMeta = daySessions.map((session) => {
                const scopeMeta = getSessionScopeMeta(session);
                const statusMeta = STATUS_MAP[session.status] || STATUS_MAP.scheduled;
                return { session, scopeMeta, statusMeta };
              });
              const directCount = daySessionMeta.filter((item) => item.scopeMeta.type === 'assigned').length;
              const leadCount = daySessionMeta.filter((item) => item.scopeMeta.type === 'lead').length;

              return (
                <div
                  key={i}
                  className={`pts-month-cell${isToday ? ' pts-month-cell--today' : ''}${daySessions.length ? ' pts-month-cell--has' : ''}${cell.inCurrentMonth ? '' : ' pts-month-cell--outside'}${isTooltipLeft ? ' pts-month-cell--tooltip-left' : ''}${isTooltipRight ? ' pts-month-cell--tooltip-right' : ''}${isTooltipUpward ? ' pts-month-cell--tooltip-upward' : ''}`}
                  tabIndex={daySessions.length > 0 ? 0 : -1}
                >
                  <div className="pts-month-day-row">
                    <span className="pts-month-day">{cell.date.getDate()}</span>
                    {daySessions.length > 0 && <span className="pts-month-count">{daySessions.length}</span>}
                  </div>
                  {leadCount > 0 && <span className="pts-month-lead">{leadCount} phụ trách</span>}
                  {directCount > 0 && <span className="pts-month-direct">{directCount} trực tiếp</span>}

                  {daySessionMeta.length > 0 && (
                    <>
                      <div className="pts-month-compact">
                        {daySessionMeta.slice(0, 2).map(({ session, scopeMeta }, idx) => (
                          <button
                            key={session.session_id || idx}
                            type="button"
                            className="pts-month-chip"
                            onClick={() => setSelectedSession(session)}
                            title={`${session.title || session.subject || 'Buổi huấn luyện'} • ${scopeMeta.label}`}
                          >
                            {truncateLabel(session.title || session.subject || 'Buổi huấn luyện')}
                          </button>
                        ))}
                        {daySessionMeta.length > 2 && <span className="pts-month-more">+{daySessionMeta.length - 2}</span>}
                      </div>

                      <div className="pts-month-hover">
                        <div className="pts-month-hover__head">
                          <strong>{formatFullDate(cell.date)}</strong>
                          <span>{daySessionMeta.length} buổi huấn luyện</span>
                        </div>
                        <div className="pts-month-hover__list">
                          {daySessionMeta.map(({ session, scopeMeta, statusMeta }, idx) => (
                            <button
                              key={session.session_id || idx}
                              type="button"
                              className="pts-month-hover__item"
                              onClick={() => setSelectedSession(session)}
                            >
                              <div className="pts-month-hover__meta-top">
                                <span className="pts-month-hover__time">{getTrainingShiftLabel(session.start_time)} • {formatTimeRange(session.start_time, session.end_time)}</span>
                                <span className={`portal-page__badge portal-page__badge--${statusMeta.cls}`}>{statusMeta.label}</span>
                              </div>
                              <strong className="pts-month-hover__title">{session.title || session.subject || 'Buổi huấn luyện'}</strong>
                              <span className="pts-month-hover__meta">Chương trình: {session.program_title || (session.program_id ? 'Đã phân công chương trình' : 'Chưa gắn')}</span>
                              <span className="pts-month-hover__meta">Địa điểm: {session.location || 'Chưa cập nhật'}</span>
                              <span className="pts-month-hover__meta">Phụ trách: {formatInstructorDisplay(session)}</span>
                              <div className="pts-scope-badges">
                                <span className={`pts-scope-badge pts-scope-badge--${scopeMeta.tone}`}>{scopeMeta.label}</span>
                              </div>
                              <span className="pts-month-hover__role">{scopeMeta.detail}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* List View — Card-based */}
      {view === 'list' && (
        <div className="pts-list">
          {sessions.length === 0 ? (
            <div className="portal-page__empty-state"><p>Chưa có lịch huấn luyện nào.</p></div>
          ) : (
            <div className="pts-list-cards">
              {sessions.map((s, i) => {
                const st = STATUS_MAP[s.status] || STATUS_MAP.scheduled;
                const scopeMeta = getSessionScopeMeta(s);
                return (
                  <div key={s.session_id || i} className="pts-list-card" onClick={() => setSelectedSession(s)}>
                    <div className="pts-list-card__left">
                      <div className="pts-list-card__date-box">
                        <span className="pts-list-card__date-day">{s.date || s.session_date ? new Date(s.date || s.session_date).getDate() : '—'}</span>
                        <span className="pts-list-card__date-month">{s.date || s.session_date ? new Date(s.date || s.session_date).toLocaleDateString('vi-VN', { month: 'short' }) : ''}</span>
                      </div>
                    </div>
                    <div className="pts-list-card__body">
                      <div className="pts-scope-badges">
                        <span className={`pts-scope-badge pts-scope-badge--${scopeMeta.tone}`}>{scopeMeta.label}</span>
                      </div>
                      <h4 className="pts-list-card__title">{s.title || s.subject || 'Buổi huấn luyện'}</h4>
                      <div className="pts-session-card__role">{scopeMeta.detail}</div>
                      <div className="pts-list-card__meta">
                        {(s.start_time || s.end_time) && <span><Icon name="calendar" size={12} /> {s.start_time || '--:--'}{s.end_time ? ` - ${s.end_time}` : ''}</span>}
                        {s.location && <span><Icon name="equipment" size={12} /> {s.location}</span>}
                        <span><Icon name="profile" size={12} /> {formatInstructorDisplay(s)}</span>
                      </div>
                    </div>
                    <span className={`portal-page__badge portal-page__badge--${st.cls}`}>{st.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {view !== 'week' && (
        <div className="pts-command-strip">
          {renderUpcomingPanel(6)}
          {renderOpsPanel(8)}
        </div>
      )}

      {/* Programs */}
      {visiblePrograms.length > 0 && (
        <div className="pts-programs">
          <h3 className="pts-programs-title"><Icon name="training" size={16} /> Chương trình huấn luyện được phân công</h3>
          <div className="pts-programs-grid">
            {visiblePrograms.map((p) => {
              const linkedSessions = sessionsByProgramId[p.program_id] || [];
              return (
              <div key={p.program_id} className="pts-program-card">
                <div className="pts-program-card__header">
                  <h4>{p.title || p.name}</h4>
                  <span className={`portal-page__badge portal-page__badge--${linkedSessions.length > 0 ? 'success' : 'warning'}`}>
                    {linkedSessions.length > 0 ? `${linkedSessions.length} buổi đã gắn` : 'Chưa có buổi gắn'}
                  </span>
                </div>
                <p className="pts-program-card__desc">{p.description || p.focus_area || 'Chưa có mô tả chi tiết'}</p>
                <span className="pts-program-card__duration">Thời lượng: {p.duration_days || p.duration || 'N/A'} ngày</span>
              </div>
            );})}
          </div>
        </div>
      )}

      {/* Session Detail Modal */}
      {selectedSession && (
        <div className="pts-modal-overlay" onClick={() => setSelectedSession(null)}>
          <div className="pts-modal" onClick={e => e.stopPropagation()}>
            <div className="pts-modal__header">
              <h3>{selectedSession.title || selectedSession.subject || 'Chi tiết buổi huấn luyện'}</h3>
              <button className="pts-modal__close" onClick={() => setSelectedSession(null)}>
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="pts-modal__body">
              <div className="pts-modal__field pts-modal__field--status">
                <label>Trạng thái</label>
                <span className={`portal-page__badge portal-page__badge--${(STATUS_MAP[selectedSession.status] || STATUS_MAP.scheduled).cls}`}>
                  {(STATUS_MAP[selectedSession.status] || STATUS_MAP.scheduled).label}
                </span>
              </div>
              <div className="pts-modal__field pts-modal__field--scope">
                <label>Phạm vi áp dụng</label>
                <div className="pts-scope-badges">
                  <span className={`pts-scope-badge pts-scope-badge--${selectedScopeMeta?.tone || 'neutral'}`}>{selectedScopeMeta?.label || 'Lịch đơn vị'}</span>
                  <span className="pts-session-card__meta">{selectedScopeMeta?.detail || 'Hiển thị theo đơn vị quản lý'}</span>
                </div>
              </div>
              <div className="pts-modal__grid">
                <div className="pts-modal__field pts-modal__field--type">
                  <label>Chương trình huấn luyện</label>
                  <span>{selectedSession.program_title || (selectedSession.program_id ? 'Chương trình đã phân công' : 'Chưa gắn chương trình')}</span>
                </div>
                <div className="pts-modal__field pts-modal__field--date">
                  <label>Ngày</label>
                  <span>{formatFullDate(selectedSession.date || selectedSession.session_date)}</span>
                </div>
                <div className="pts-modal__field pts-modal__field--time">
                  <label>Buổi huấn luyện</label>
                  <span>{getTrainingShiftLabel(selectedSession.start_time)}</span>
                </div>
                <div className="pts-modal__field pts-modal__field--time">
                  <label>Khung giờ</label>
                  <span>{formatTimeRange(selectedSession.start_time, selectedSession.end_time)}</span>
                </div>
                <div className="pts-modal__field pts-modal__field--location">
                  <label>Địa điểm</label>
                  <span>{selectedSession.location || '—'}</span>
                </div>
                <div className="pts-modal__field pts-modal__field--instructor">
                  <label>Người phụ trách</label>
                  <span>{formatInstructorDisplay(selectedSession)}</span>
                </div>
                <div className="pts-modal__field pts-modal__field--unit">
                  <label>Đơn vị</label>
                  <span>{selectedSession.unit || '—'}</span>
                </div>
                <div className="pts-modal__field pts-modal__field--type">
                  <label>Loại huấn luyện</label>
                  <span className="pts-type-badge">{formatTrainingTypeLabel(selectedSession.training_type)}</span>
                </div>
              </div>
              {selectedSessionNote && (
                <div className="pts-modal__field pts-modal__field--note">
                  <label>Ghi chú</label>
                  <p style={{ whiteSpace: 'pre-line' }}>{selectedSessionNote}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedOpsEvent && (
        <div className="pts-modal-overlay" onClick={closeOpsEventDetails}>
          <div className="pts-modal pts-modal--ops opsx-modal" onClick={e => e.stopPropagation()}>
            <div className="opsx-modal__head">
              <div className="opsx-modal__head-main">
                <h3>{selectedOpsEvent.title || 'Chi tiết sự kiện tác chiến'}</h3>
                <div className="opsx-modal__chips">
                  <span className="opsx-chip">{getOpsEventTypeLabel(selectedOpsEvent.type || selectedOpsEvent.event_type)}</span>
                  <span className="opsx-chip opsx-chip--muted">{getOpsEventStatusLabel(selectedOpsEvent.status)}</span>
                </div>
              </div>
              <button className="pts-modal__close" onClick={closeOpsEventDetails}>
                <Icon name="x" size={18} />
              </button>
            </div>

            <div className="opsx-modal__content">
              <section className="opsx-modal__left">
                <article className="opsx-panel">
                  <h4 className="opsx-panel__title">Tổng quan</h4>
                  <div className="opsx-kv-grid">
                    <div className="opsx-kv"><span>Thời gian sự kiện</span><strong>{formatOpsDateRange(selectedOpsEvent)}</strong></div>
                    <div className="opsx-kv"><span>Khung giờ</span><strong>{formatTimeRange(selectedOpsEvent.start_time || selectedOpsEvent.time, selectedOpsEvent.end_time)}</strong></div>
                    <div className="opsx-kv"><span>Địa điểm</span><strong>{selectedOpsEvent.location || 'Chưa cập nhật'}</strong></div>
                    <div className="opsx-kv"><span>Đơn vị</span><strong>{selectedOpsEvent.unit || 'Chưa cập nhật'}</strong></div>
                    <div className="opsx-kv"><span>Quân số dự kiến</span><strong>{selectedOpsEvent.participants || 0} người</strong></div>
                    <div className="opsx-kv"><span>Mã sự kiện</span><strong>{selectedOpsEvent.event_id || selectedOpsEvent.id || 'N/A'}</strong></div>
                  </div>
                </article>

                {selectedOpsEvent.setup && (
                  <article className="opsx-panel">
                    <h4 className="opsx-panel__title">Thiết lập nghiệp vụ</h4>
                    <ul className="opsx-setup-list">
                      {buildOpsSetupSummary(selectedOpsEvent).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </article>
                )}

                {(selectedOpsEvent.description || selectedOpsEvent.note) && (
                  <article className="opsx-panel">
                    <h4 className="opsx-panel__title">Mô tả bổ sung</h4>
                    <p className="opsx-desc">{selectedOpsEvent.description || selectedOpsEvent.note}</p>
                  </article>
                )}
              </section>

              <aside className="opsx-modal__right">
                <article className="opsx-panel opsx-panel--action">
                  <h4 className="opsx-panel__title">Xác nhận sự kiện</h4>
                  <div className="pts-ops-form-grid">
                    <div className="pts-ops-form-group pts-ops-form-group--full">
                      <label>Hành động</label>
                      <select
                        value={interactionAction}
                        onChange={(e) => {
                          setInteractionAction(e.target.value);
                          setInteractionPayload({ competition_score: '', competition_result: '' });
                        }}
                      >
                        <option value="">-- Chọn hành động --</option>
                        {getOpsActions(String(selectedOpsEvent.type || selectedOpsEvent.event_type || '').toLowerCase()).map((action) => (
                          <option key={action.value} value={action.value}>{action.label}</option>
                        ))}
                      </select>
                    </div>
                    {interactionAction === 'submit_competition_result' && (
                      <>
                        <div className="pts-ops-form-group">
                          <label>Điểm đạt được</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={interactionPayload.competition_score}
                            onChange={(e) => setInteractionPayload((prev) => ({ ...prev, competition_score: e.target.value }))}
                            placeholder="Ví dụ: 92.5"
                          />
                        </div>
                        <div className="pts-ops-form-group">
                          <label>Kết quả xếp loại</label>
                          <input
                            type="text"
                            value={interactionPayload.competition_result}
                            onChange={(e) => setInteractionPayload((prev) => ({ ...prev, competition_result: e.target.value }))}
                            placeholder="Ví dụ: Giỏi / Khá / Đạt"
                          />
                        </div>
                      </>
                    )}
                    <div className="pts-ops-form-group pts-ops-form-group--full">
                      <label>Ghi chú / phản hồi</label>
                      <textarea
                        rows={4}
                        value={interactionNote}
                        onChange={(e) => setInteractionNote(e.target.value)}
                        placeholder="Nhập nội dung xác nhận hoặc ghi chú bổ sung..."
                      />
                    </div>
                  </div>
                  <div className="pts-ops-form-actions">
                    <button
                      type="button"
                      className="sm-btn sm-btn--primary"
                      disabled={!interactionAction || interactionBusy}
                      onClick={handleSubmitEventInteraction}
                    >
                      {interactionBusy ? 'Đang gửi...' : 'Gửi xác nhận'}
                    </button>
                  </div>
                  {interactionMessage && <p className="pts-ops-form-message">{interactionMessage}</p>}
                  {Array.isArray(selectedOpsEvent.my_interactions) && selectedOpsEvent.my_interactions.length > 0 && (
                    <p className="pts-ops-form-message">Bạn đã xác nhận {selectedOpsEvent.my_interactions.length} lần cho sự kiện này.</p>
                  )}
                </article>
              </aside>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PortalTrainingSchedule;
