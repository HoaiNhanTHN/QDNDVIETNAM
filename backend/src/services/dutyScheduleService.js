const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { recordAudit } = require('./auditService');

const DUTY_NOTE_META_PREFIX = '[[DUTY_META]]';

function parseDutyNoteMeta(rawNote) {
  if (!rawNote || typeof rawNote !== 'string' || !rawNote.startsWith(DUTY_NOTE_META_PREFIX)) {
    return {
      start_time: null,
      end_time: null,
      cleanNote: rawNote || null
    };
  }

  const rest = rawNote.slice(DUTY_NOTE_META_PREFIX.length);
  const newlineIndex = rest.indexOf('\n');
  const jsonPart = (newlineIndex >= 0 ? rest.slice(0, newlineIndex) : rest).trim();
  const plainNote = newlineIndex >= 0 ? rest.slice(newlineIndex + 1).trim() : '';

  try {
    const meta = JSON.parse(jsonPart || '{}');
    return {
      start_time: meta.start_time || null,
      end_time: meta.end_time || null,
      cleanNote: plainNote || null
    };
  } catch {
    return {
      start_time: null,
      end_time: null,
      cleanNote: rawNote
    };
  }
}

function composeDutyNote(note, startTime, endTime) {
  const cleanNote = String(note || '').trim();
  const hasTimeMeta = Boolean(startTime || endTime);
  if (!hasTimeMeta) {
    return cleanNote || null;
  }
  const payload = JSON.stringify({
    ...(startTime ? { start_time: startTime } : {}),
    ...(endTime ? { end_time: endTime } : {})
  });
  return `${DUTY_NOTE_META_PREFIX}${payload}${cleanNote ? `\n${cleanNote}` : ''}`;
}

function parseTimeToMinutes(value) {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return hour * 60 + minute;
}

function normalizeTimeWindow(startTime, endTime) {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start == null || end == null) return null;
  if (end <= start) return { start, end: end + 24 * 60 };
  return { start, end };
}

function rangesOverlap(left, right) {
  return left.start < right.end && right.start < left.end;
}

function resolveShiftWindow(shift = '') {
  const map = {
    'Sáng': { start_time: '06:00', end_time: '12:00' },
    'Chiều': { start_time: '12:00', end_time: '18:00' },
    'Đêm': { start_time: '18:00', end_time: '06:00' },
    '24h': { start_time: '00:00', end_time: '23:59' }
  };
  return map[shift] || null;
}

async function assertNoTrainingSessionConflict({ soldierId, date, start_time, end_time, shift }) {
  const normalizedWindow = normalizeTimeWindow(start_time, end_time)
    || normalizeTimeWindow(resolveShiftWindow(shift)?.start_time, resolveShiftWindow(shift)?.end_time);

  if (!soldierId || !date || !normalizedWindow) return;

  const soldier = await prisma.soldier.findUnique({
    where: { soldier_id: soldierId },
    select: { unit: true }
  });

  const assignments = await prisma.trainingAssignment.findMany({
    where: { soldier_id: soldierId },
    select: { program_id: true }
  });
  const programIds = assignments.map((item) => item.program_id).filter(Boolean);

  const orFilters = [];
  if (programIds.length) {
    orFilters.push({ program_id: { in: programIds } });
  }
  if (soldier?.unit) {
    orFilters.push({ unit: soldier.unit });
  }

  const sessions = await prisma.trainingSession.findMany({
    where: {
      date,
      status: { not: 'cancelled' },
      ...(orFilters.length ? { OR: orFilters } : {})
    },
    select: {
      session_id: true,
      title: true,
      start_time: true,
      end_time: true
    }
  });

  const conflict = sessions.find((session) => {
    const trainingWindow = normalizeTimeWindow(session.start_time, session.end_time);
    if (!trainingWindow) return false;
    return rangesOverlap(normalizedWindow, trainingWindow);
  });

  if (conflict) {
    const error = new Error(`Trùng lịch huấn luyện "${conflict.title || 'Buổi huấn luyện'}" (${conflict.start_time || '--:--'} - ${conflict.end_time || '--:--'})`);
    error.status = 409;
    error.code = 'SCHEDULE_CONFLICT';
    throw error;
  }
}

/* ═══════════════════════════════════════════
   DUTY SCHEDULE SERVICE  (LICH_TRUC + KET_QUA_THUC_TE)
   ═══════════════════════════════════════════ */

// ── 1. List duty schedules (with result joined) ──
async function listDutySchedules(filters = {}) {
  const where = {};
  if (filters.month) {
    where.date = { startsWith: filters.month }; // "2026-03"
  }
  if (filters.date) {
    where.date = filters.date;
  }
  if (filters.unit) {
    where.unit = filters.unit;
  }
  if (filters.type) {
    where.type = filters.type;
  }
  if (filters.soldier_id) {
    where.soldier_id = filters.soldier_id;
  }

  const records = await prisma.dutySchedule.findMany({
    where,
    include: { result: true },
    orderBy: [{ date: 'asc' }, { shift: 'asc' }]
  });

  return records.map(r => ({
    ...(() => {
      const noteMeta = parseDutyNoteMeta(r.note);
      return {
        start_time: noteMeta.start_time,
        end_time: noteMeta.end_time,
        note: noteMeta.cleanNote
      };
    })(),
    id: r.duty_id,
    duty_id: r.duty_id,
    soldier_id: r.soldier_id,
    soldier_name: r.soldier_name,
    rank: r.rank,
    unit: r.unit,
    position: r.position,
    date: r.date,
    type: r.type,
    shift: r.shift,
    status: r.result?.status || 'SCHEDULED',
    check_in: r.result?.check_in || null,
    check_out: r.result?.check_out || null,
    result_note: r.result?.note || null,
    result_id: r.result?.result_id || null,
    created_at: r.created_at
  }));
}

// ── 2. Create duty schedule (kế hoạch) ──
async function createDutySchedule(data, actor) {
  await assertNoTrainingSessionConflict({
    soldierId: data.soldier_id,
    date: data.date,
    start_time: data.start_time,
    end_time: data.end_time,
    shift: data.shift
  });

  const normalizedNote = composeDutyNote(data.note, data.start_time, data.end_time);
  const record = await prisma.dutySchedule.create({
    data: {
      soldier_id: data.soldier_id,
      soldier_name: data.soldier_name || '',
      rank: data.rank || '',
      unit: data.unit || '',
      position: data.position || '',
      date: data.date,
      type: data.type,
      shift: data.shift,
      note: normalizedNote
    }
  });
  await recordAudit(actor?.user_id, actor?.role, 'CREATE_DUTY', 'DutySchedule', `Tạo lịch trực ${data.date} cho ${data.soldier_name}`);
  return record;
}

// ── 3. Update duty schedule ──
async function updateDutySchedule(dutyId, data, actor) {
  const existing = await prisma.dutySchedule.findUnique({ where: { duty_id: dutyId } });
  if (!existing) {
    throw new Error('Duty schedule not found');
  }

  const parsedExistingNote = parseDutyNoteMeta(existing.note);
  const nextStartTime = data.start_time !== undefined ? data.start_time : parsedExistingNote.start_time;
  const nextEndTime = data.end_time !== undefined ? data.end_time : parsedExistingNote.end_time;
  const nextNote = data.note !== undefined ? data.note : parsedExistingNote.cleanNote;

  const updateData = {};
  if (data.soldier_id !== undefined) updateData.soldier_id = data.soldier_id;
  if (data.soldier_name !== undefined) updateData.soldier_name = data.soldier_name;
  if (data.rank !== undefined) updateData.rank = data.rank;
  if (data.unit !== undefined) updateData.unit = data.unit;
  if (data.position !== undefined) updateData.position = data.position;
  if (data.date !== undefined) updateData.date = data.date;
  if (data.type !== undefined) updateData.type = data.type;
  if (data.shift !== undefined) updateData.shift = data.shift;
  if (data.note !== undefined || data.start_time !== undefined || data.end_time !== undefined) {
    updateData.note = composeDutyNote(nextNote, nextStartTime, nextEndTime);
  }

  await assertNoTrainingSessionConflict({
    soldierId: updateData.soldier_id || existing.soldier_id,
    date: updateData.date || existing.date,
    start_time: nextStartTime,
    end_time: nextEndTime,
    shift: updateData.shift || existing.shift
  });

  const record = await prisma.dutySchedule.update({
    where: { duty_id: dutyId },
    data: updateData
  });
  await recordAudit(actor?.user_id, actor?.role, 'UPDATE_DUTY', 'DutySchedule', `Cập nhật lịch trực ${dutyId}`);
  return record;
}

// ── 4. Delete duty schedule ──
async function removeDutySchedule(dutyId, actor) {
  // Delete result first (if any), then schedule
  await prisma.dutyResult.deleteMany({ where: { duty_id: dutyId } });
  await prisma.dutySchedule.delete({ where: { duty_id: dutyId } });
  await recordAudit(actor?.user_id, actor?.role, 'DELETE_DUTY', 'DutySchedule', `Xoá lịch trực ${dutyId}`);
  return { success: true };
}

// ── 5. Update actual result (KET_QUA_THUC_TE) ──
async function updateDutyResult(dutyId, data, actor) {
  // Check if result exists
  const existing = await prisma.dutyResult.findUnique({ where: { duty_id: dutyId } });
  const schedule = await prisma.dutySchedule.findUnique({ where: { duty_id: dutyId } });

  if (!schedule) throw new Error('Duty schedule not found');

  if (existing) {
    const updated = await prisma.dutyResult.update({
      where: { duty_id: dutyId },
      data: {
        status: data.status,
        check_in: data.check_in || existing.check_in,
        check_out: data.check_out || existing.check_out,
        note: data.note !== undefined ? data.note : existing.note
      }
    });
    await recordAudit(actor?.user_id, actor?.role, 'UPDATE_DUTY_RESULT', 'DutyResult', `Cập nhật kết quả thực tế ${dutyId} → ${data.status}`);
    return updated;
  } else {
    const created = await prisma.dutyResult.create({
      data: {
        duty_id: dutyId,
        soldier_id: schedule.soldier_id,
        date: schedule.date,
        status: data.status,
        check_in: data.check_in || null,
        check_out: data.check_out || null,
        note: data.note || null
      }
    });
    await recordAudit(actor?.user_id, actor?.role, 'CREATE_DUTY_RESULT', 'DutyResult', `Ghi nhận kết quả thực tế ${dutyId} → ${data.status}`);
    return created;
  }
}

// ── 6. Get payroll stats for a soldier in a period ──
async function getDutyStatsForPayroll(soldierId, period) {
  // period = "2026-03"
  const schedules = await prisma.dutySchedule.findMany({
    where: { soldier_id: soldierId, date: { startsWith: period } },
    include: { result: true }
  });

  const results = schedules.map(s => s.result).filter(Boolean);
  const completedSchedules = schedules.filter((s) => s.result?.status === 'HOAN_THANH');

  const completedByType = completedSchedules.reduce((acc, schedule) => {
    const key = schedule.type || 'UNKNOWN';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return {
    totalScheduled: schedules.length,
    completed: results.filter(r => r.status === 'HOAN_THANH').length,
    absent: results.filter(r => r.status === 'VANG').length,
    leave: results.filter(r => r.status === 'NGHI_PHEP').length,
    swapped: results.filter(r => r.status === 'DOI_CA').length,
    dutyShifts: completedSchedules.filter(s => s.type === 'TRUC_DOAN' || s.type === 'TRUC_BAN').length,
    specialMissions: completedSchedules.filter(s => s.type === 'NHIEM_VU_DAC_BIET').length,
    trainingDays: completedSchedules.filter(s => s.type === 'HUAN_LUYEN').length,
    completedByType
  };
}

// ── 7. Get attendance/monitoring summary for a date ──
async function getMonitoringSummary(date, filters = {}) {
  const where = { date };
  if (filters.unit) where.unit = filters.unit;
  if (filters.type) where.type = filters.type;

  const schedules = await prisma.dutySchedule.findMany({
    where,
    include: { result: true }
  });

  const totalScheduled = schedules.length;
  const withResult = schedules.filter(s => s.result);
  const completed = withResult.filter(s => s.result.status === 'HOAN_THANH').length;
  const absent = withResult.filter(s => s.result.status === 'VANG').length;
  const leave = withResult.filter(s => s.result.status === 'NGHI_PHEP').length;
  const swapped = withResult.filter(s => s.result.status === 'DOI_CA').length;
  const pending = totalScheduled - withResult.length;

  return {
    date,
    totalScheduled,
    completed,
    absent,
    leave,
    swapped,
    pending,
    details: schedules.map(s => {
      const noteMeta = parseDutyNoteMeta(s.note);
      return {
        duty_id: s.duty_id,
        soldier_id: s.soldier_id,
        soldier_name: s.soldier_name,
        rank: s.rank,
        unit: s.unit,
        position: s.position,
        type: s.type,
        shift: s.shift,
        start_time: noteMeta.start_time,
        end_time: noteMeta.end_time,
        note: noteMeta.cleanNote,
        status: s.result?.status || 'SCHEDULED',
        check_in: s.result?.check_in || null,
        check_out: s.result?.check_out || null,
        result_note: s.result?.note || null
      };
    })
  };
}

module.exports = {
  listDutySchedules,
  createDutySchedule,
  updateDutySchedule,
  removeDutySchedule,
  updateDutyResult,
  getDutyStatsForPayroll,
  getMonitoringSummary
};
