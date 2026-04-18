const { v4: uuid } = require('uuid');
const axios = require('axios');
const prisma = require('../config/db');
const { recordAudit } = require('./auditService');

const AI_SIMULATION_HISTORY_KEY = 'training.ai_simulation_history';
const AI_WORKFLOW_ITEMS_KEY = 'training.ai_workflow_items';
const EVALUATION_EXCLUSIONS_KEY = 'training.evaluation_exclusions';
const TRAINING_SESSION_USAGE_PREFIX = 'training-session:';
const REMEDIAL_SCORE_THRESHOLD = 70;
const ASSIGNMENT_SCORE_META_PREFIX = '[[ASSIGNMENT_SCORE_META]]';
const AI_SERVICE_BASE_URL = String(process.env.AI_SERVICE_BASE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');
const AI_SERVICE_TIMEOUT_MS = Number(process.env.AI_SERVICE_TIMEOUT_MS || 4500);
const OPENAI_API_KEY = String(process.env.OPENAI_API_KEY || '').trim();
const OPENAI_API_BASE = String(process.env.OPENAI_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, '');
const OPENAI_MODEL = String(process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
const AI_WORKFLOW_STATUSES = new Set(['new', 'reviewing', 'implemented', 'resolved', 'dismissed']);
const AI_WORKFLOW_CLOSED_STATUSES = new Set(['resolved', 'dismissed']);

// Keep selects centralized so list/detail endpoints always return enough data
// for edit/detail screens in the frontend.
const SESSION_SAFE_SELECT = {
  session_id: true,
  program_id: true,
  title: true,
  date: true,
  duration: true,
  start_time: true,
  end_time: true,
  location: true,
  instructor: true,
  training_type: true,
  weather: true,
  temperature: true,
  unit: true,
  status: true,
  note: true,
  description: true,
  equipment_usages: {
    select: {
      id: true,
      equipment_id: true,
      quantity: true,
      usage_duration: true,
      equipment: {
        select: {
          equipment_id: true,
          name: true,
          category: true,
          unit: true,
          serial_number: true
        }
      }
    }
  }
};

const SESSION_RESULT_SUMMARY_SELECT = {
  result_id: true,
  soldier_id: true,
  total_score: true,
  present: true,
  classification: true
};

const SESSION_RESULT_DETAIL_SELECT = {
  result_id: true,
  soldier_id: true,
  ky_thuat: true,
  the_luc: true,
  ky_luat: true,
  chuyen_can: true,
  total_score: true,
  present: true,
  classification: true,
  note: true
};

async function resolveInstructorReference(input = {}) {
  const directInstructorId = String(input?.instructor_id || input?.instructor_soldier_id || '').trim();
  const instructorText = String(input?.instructor || '').trim();
  const candidate = directInstructorId || instructorText;
  if (!candidate) {
    return {
      storedInstructor: null,
      instructor_id: null,
      instructor_name: null,
      instructor_rank: null,
      instructor_unit: null,
      instructor_service_number: null
    };
  }

  const soldier = await prisma.soldier.findFirst({
    where: {
      OR: [
        { soldier_id: candidate },
        { service_number: candidate }
      ]
    },
    select: {
      soldier_id: true,
      full_name: true,
      rank: true,
      unit: true,
      service_number: true
    }
  });

  if (directInstructorId && !soldier) {
    const error = new Error('Không tìm thấy quân nhân phụ trách huấn luyện theo ID đã chọn.');
    error.status = 400;
    throw error;
  }

  if (!soldier) {
    return {
      storedInstructor: instructorText || null,
      instructor_id: null,
      instructor_name: instructorText || null,
      instructor_rank: null,
      instructor_unit: null,
      instructor_service_number: null
    };
  }

  return {
    storedInstructor: soldier.soldier_id,
    instructor_id: soldier.soldier_id,
    instructor_name: soldier.full_name,
    instructor_rank: soldier.rank,
    instructor_unit: soldier.unit,
    instructor_service_number: soldier.service_number
  };
}

async function enrichSessionsWithInstructor(sessions = []) {
  const rows = Array.isArray(sessions) ? sessions : [];
  if (!rows.length) return rows;

  const rawValues = Array.from(new Set(rows
    .map((session) => String(session?.instructor || '').trim())
    .filter(Boolean)));
  if (!rawValues.length) {
    return rows.map((session) => ({
      ...session,
      instructor_id: null,
      instructor_name: null,
      instructor_rank: null,
      instructor_unit: null,
      instructor_service_number: null
    }));
  }

  const matchedSoldiers = await prisma.soldier.findMany({
    where: {
      OR: [
        { soldier_id: { in: rawValues } },
        { service_number: { in: rawValues } }
      ]
    },
    select: {
      soldier_id: true,
      full_name: true,
      rank: true,
      unit: true,
      service_number: true
    }
  });

  const bySoldierId = new Map(matchedSoldiers.map((item) => [String(item.soldier_id), item]));
  const byServiceNumber = new Map(matchedSoldiers.map((item) => [String(item.service_number || '').trim(), item]));

  return rows.map((session) => {
    const raw = String(session?.instructor || '').trim();
    const matched = bySoldierId.get(raw) || byServiceNumber.get(raw);
    if (!matched) {
      return {
        ...session,
        instructor_id: null,
        instructor_name: raw || null,
        instructor_rank: null,
        instructor_unit: null,
        instructor_service_number: null
      };
    }
    return {
      ...session,
      instructor: matched.soldier_id,
      instructor_id: matched.soldier_id,
      instructor_name: matched.full_name,
      instructor_rank: matched.rank,
      instructor_unit: matched.unit,
      instructor_service_number: matched.service_number
    };
  });
}

// ============================================
// PROGRAMS CRUD
// ============================================
async function listPrograms() {
  return prisma.trainingProgram.findMany({ orderBy: { created_at: 'desc' } });
}

async function createProgram(payload, actor) {
  const program = await prisma.trainingProgram.create({
    data: {
      program_id: uuid(),
      title: payload.title,
      level: payload.level || 'Cơ bản',
      duration_days: payload.duration_days || 5,
      focus_area: payload.focus_area || 'Thể lực tổng hợp',
      objectives: payload.objectives || ['Nâng cao thể lực', 'Chuẩn hóa động tác'],
      content_outline: payload.content_outline || [],
      assessment_method: payload.assessment_method || 'Kiểm tra cuối khóa'
    }
  });
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'training.program.create',
    target: program.program_id,
    detail: `Khởi tạo chương trình ${program.title}`
  });
  return program;
}

async function updateProgram(programId, updates, actor) {
  try {
    const program = await prisma.trainingProgram.update({
      where: { program_id: programId },
      data: {
        ...(updates.title && { title: updates.title }),
        ...(updates.level && { level: updates.level }),
        ...(updates.duration_days != null && { duration_days: updates.duration_days }),
        ...(updates.focus_area && { focus_area: updates.focus_area }),
        ...(updates.objectives && { objectives: updates.objectives }),
        ...(updates.assessment_method && { assessment_method: updates.assessment_method }),
        ...(updates.content_outline && { content_outline: updates.content_outline })
      }
    });
    if (actor) {
      await recordAudit({ actorId: actor.user_id, actorRole: actor.role, action: 'training.program.update', target: programId, detail: `Cập nhật chương trình ${program.title}` });
    }
    return program;
  } catch (error) {
    if (error.code === 'P2025') { const e = new Error('Không tìm thấy chương trình'); e.status = 404; throw e; }
    throw error;
  }
}

async function deleteProgram(programId, actor) {
  try {
    // Delete related assignments first
    await prisma.trainingAssignment.deleteMany({ where: { program_id: programId } });
    const program = await prisma.trainingProgram.delete({ where: { program_id: programId } });
    if (actor) {
      await recordAudit({ actorId: actor.user_id, actorRole: actor.role, action: 'training.program.delete', target: programId, detail: `Xóa chương trình ${program.title}` });
    }
    return { success: true, message: 'Đã xóa chương trình' };
  } catch (error) {
    if (error.code === 'P2025') { const e = new Error('Không tìm thấy chương trình'); e.status = 404; throw e; }
    throw error;
  }
}

// ============================================
// ASSIGNMENTS CRUD
// ============================================
async function assignProgram(payload, actor) {
  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: payload.soldier_id } });
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân');
    error.status = 404;
    throw error;
  }
  const program = await prisma.trainingProgram.findUnique({ where: { program_id: payload.program_id } });
  if (!program) {
    const error = new Error('Không tìm thấy chương trình huấn luyện');
    error.status = 404;
    throw error;
  }

  const remedialResult = await prisma.trainingResult.findFirst({
    where: {
      soldier_id: payload.soldier_id,
      present: true,
      OR: [
        { classification: { in: ['can_cai_thien', 'dat'] } },
        { total_score: { lt: REMEDIAL_SCORE_THRESHOLD } }
      ]
    },
    select: { result_id: true }
  });

  if (!remedialResult) {
    const error = new Error('Chỉ phân công bổ sung cho quân nhân có kết quả chưa tốt hoặc chưa đạt.');
    error.status = 400;
    throw error;
  }

  const detailedScores = {
    ky_thuat: payload.ky_thuat,
    the_luc: payload.the_luc,
    ky_luat: payload.ky_luat,
    chuyen_can: payload.chuyen_can
  };

  const normalizedMetricScores = {
    ky_thuat: normalizeDetailedMetricScore(detailedScores.ky_thuat),
    the_luc: normalizeDetailedMetricScore(detailedScores.the_luc),
    ky_luat: normalizeDetailedMetricScore(detailedScores.ky_luat),
    chuyen_can: normalizeDetailedMetricScore(detailedScores.chuyen_can)
  };
  const hasAllMetricScores = Object.values(normalizedMetricScores).every((value) => value != null);
  const calculatedScore = hasAllMetricScores
    ? calcScore(
      normalizedMetricScores.ky_thuat,
      normalizedMetricScores.the_luc,
      normalizedMetricScores.ky_luat,
      normalizedMetricScores.chuyen_can
    )
    : null;

  const assignment = await prisma.trainingAssignment.create({
    data: {
      assignment_id: uuid(),
      soldier_id: payload.soldier_id,
      program_id: payload.program_id,
      schedule_id: payload.schedule_id || null,
      assigned_at: payload.assigned_at || new Date().toISOString().slice(0, 10),
      status: payload.status || 'Đang chuẩn bị',
      score: normalizeAssignmentScore(payload.score) ?? normalizeAssignmentScore(calculatedScore),
      feedback: buildAssignmentFeedbackWithMeta(payload.feedback, normalizedMetricScores)
    }
  });
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'training.assignment.create',
    target: assignment.assignment_id,
    detail: `Phân công ${soldier.full_name} tham gia ${program.title}`
  });
  return assignment;
}

function normalizeAssignmentScore(rawScore) {
  if (rawScore == null || rawScore === '') return null;
  const numeric = Number(rawScore);
  if (!Number.isFinite(numeric)) return null;
  return Math.max(0, Math.min(100, Math.round(numeric)));
}

function normalizeDetailedMetricScore(rawScore) {
  if (rawScore == null || rawScore === '') return null;
  const numeric = Number(rawScore);
  if (!Number.isFinite(numeric)) return null;
  return Math.max(0, Math.min(100, Math.round(numeric * 100) / 100));
}

function parseAssignmentFeedbackMeta(rawFeedback) {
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
      ky_thuat: normalizeDetailedMetricScore(parsed?.ky_thuat),
      the_luc: normalizeDetailedMetricScore(parsed?.the_luc),
      ky_luat: normalizeDetailedMetricScore(parsed?.ky_luat),
      chuyen_can: normalizeDetailedMetricScore(parsed?.chuyen_can)
    };
    const hasAllScores = Object.values(detailedScores).every((value) => value != null);
    return { note: notePart, detailedScores: hasAllScores ? detailedScores : null };
  } catch {
    return { note: notePart, detailedScores: null };
  }
}

function buildAssignmentFeedbackWithMeta(note, detailedScores) {
  const cleanNote = String(note || '').trim();
  const scores = {
    ky_thuat: normalizeDetailedMetricScore(detailedScores?.ky_thuat),
    the_luc: normalizeDetailedMetricScore(detailedScores?.the_luc),
    ky_luat: normalizeDetailedMetricScore(detailedScores?.ky_luat),
    chuyen_can: normalizeDetailedMetricScore(detailedScores?.chuyen_can)
  };
  const hasAllScores = Object.values(scores).every((value) => value != null);
  if (!hasAllScores) return cleanNote;
  return `${ASSIGNMENT_SCORE_META_PREFIX}${JSON.stringify(scores)}${cleanNote ? `\n${cleanNote}` : ''}`;
}

function buildRemedialResultData(existingResult, score) {
  const normalizedScore = normalizeAssignmentScore(score);
  if (normalizedScore == null) return null;

  const metrics = {
    ky_thuat: Number(existingResult?.ky_thuat ?? 0),
    the_luc: Number(existingResult?.the_luc ?? 0),
    ky_luat: Number(existingResult?.ky_luat ?? 0),
    chuyen_can: Number(existingResult?.chuyen_can ?? 0)
  };

  const weakFields = Object.keys(metrics).filter((field) => Number(metrics[field] || 0) < REMEDIAL_SCORE_THRESHOLD);
  if (weakFields.length === 0) {
    const weakestField = Object.entries(metrics).sort((a, b) => Number(a[1]) - Number(b[1]))[0]?.[0] || 'ky_thuat';
    weakFields.push(weakestField);
  }

  weakFields.forEach((field) => {
    metrics[field] = normalizedScore;
  });

  const totalScore = calcScore(metrics.ky_thuat, metrics.the_luc, metrics.ky_luat, metrics.chuyen_can);
  return {
    ...metrics,
    total_score: totalScore,
    classification: classify(totalScore),
    present: true
  };
}

function buildResultDataFromAssignment(existingResult, assignment) {
  const parsedFeedback = parseAssignmentFeedbackMeta(assignment?.feedback);
  const detailedScores = parsedFeedback.detailedScores;

  if (detailedScores) {
    const totalScore = calcScore(
      detailedScores.ky_thuat,
      detailedScores.the_luc,
      detailedScores.ky_luat,
      detailedScores.chuyen_can
    );

    return {
      data: {
        ...detailedScores,
        total_score: totalScore,
        classification: classify(totalScore),
        present: true
      },
      note: parsedFeedback.note || existingResult?.note || null
    };
  }

  return {
    data: buildRemedialResultData(existingResult, assignment?.score),
    note: parsedFeedback.note || existingResult?.note || null
  };
}

async function updateAssignment(assignmentId, updates) {
  try {
    const assignment = await prisma.$transaction(async (tx) => {
      const existingAssignment = await tx.trainingAssignment.findUnique({
        where: { assignment_id: assignmentId },
        select: {
          assignment_id: true,
          soldier_id: true,
          schedule_id: true,
          status: true,
          score: true,
          feedback: true
        }
      });

      if (!existingAssignment) {
        const notFound = new Error('Không tìm thấy phân công');
        notFound.status = 404;
        throw notFound;
      }

      const existingFeedbackMeta = parseAssignmentFeedbackMeta(existingAssignment.feedback || '');

      const normalizedDetailedScores = {
        ky_thuat: normalizeDetailedMetricScore(updates.ky_thuat),
        the_luc: normalizeDetailedMetricScore(updates.the_luc),
        ky_luat: normalizeDetailedMetricScore(updates.ky_luat),
        chuyen_can: normalizeDetailedMetricScore(updates.chuyen_can)
      };
      const hasDetailedScoreUpdate = ['ky_thuat', 'the_luc', 'ky_luat', 'chuyen_can']
        .some((field) => Object.prototype.hasOwnProperty.call(updates, field));

      const data = {
        ...(Object.prototype.hasOwnProperty.call(updates, 'soldier_id') ? { soldier_id: updates.soldier_id } : {}),
        ...(Object.prototype.hasOwnProperty.call(updates, 'program_id') ? { program_id: updates.program_id } : {}),
        ...(Object.prototype.hasOwnProperty.call(updates, 'schedule_id') ? { schedule_id: updates.schedule_id || null } : {}),
        ...(Object.prototype.hasOwnProperty.call(updates, 'assigned_at') ? { assigned_at: updates.assigned_at } : {}),
        ...(Object.prototype.hasOwnProperty.call(updates, 'status') ? { status: updates.status } : {})
      };

      if (Object.prototype.hasOwnProperty.call(updates, 'score')) {
        data.score = normalizeAssignmentScore(updates.score);
      }

      if (hasDetailedScoreUpdate) {
        const mergedScores = {
          ...(existingFeedbackMeta.detailedScores || {}),
          ...Object.fromEntries(
            Object.entries(normalizedDetailedScores).filter(([, value]) => value != null)
          )
        };
        const hasAllDetailedScores = ['ky_thuat', 'the_luc', 'ky_luat', 'chuyen_can']
          .every((field) => mergedScores[field] != null);
        if (hasAllDetailedScores) {
          const calculatedScore = calcScore(
            mergedScores.ky_thuat,
            mergedScores.the_luc,
            mergedScores.ky_luat,
            mergedScores.chuyen_can
          );
          if (!Object.prototype.hasOwnProperty.call(updates, 'score')) {
            data.score = normalizeAssignmentScore(calculatedScore);
          }
          const noteToKeep = Object.prototype.hasOwnProperty.call(updates, 'feedback')
            ? String(updates.feedback || '')
            : (existingFeedbackMeta.note || '');
          data.feedback = buildAssignmentFeedbackWithMeta(noteToKeep, mergedScores);
        }
      }

      if (Object.prototype.hasOwnProperty.call(updates, 'feedback') && !hasDetailedScoreUpdate) {
        data.feedback = buildAssignmentFeedbackWithMeta(updates.feedback || '', existingFeedbackMeta.detailedScores);
      }

      const updatedAssignment = await tx.trainingAssignment.update({
        where: { assignment_id: assignmentId },
        data
      });

      const finalStatus = String(updatedAssignment.status || '').trim();
      const finalScore = normalizeAssignmentScore(updatedAssignment.score);

      if (finalStatus === 'Hoàn thành' && finalScore != null) {
        if (!updatedAssignment.schedule_id) {
          const error = new Error('Cần liên kết buổi huấn luyện trước khi hoàn thành phân công có điểm.');
          error.status = 400;
          throw error;
        }

        const existingResult = await tx.trainingResult.findUnique({
          where: {
            session_id_soldier_id: {
              session_id: updatedAssignment.schedule_id,
              soldier_id: updatedAssignment.soldier_id
            }
          },
          select: {
            result_id: true,
            ky_thuat: true,
            the_luc: true,
            ky_luat: true,
            chuyen_can: true,
            note: true
          }
        });

        const resultPayload = buildResultDataFromAssignment(existingResult, updatedAssignment);
        if (resultPayload.data) {
          await tx.trainingResult.upsert({
            where: {
              session_id_soldier_id: {
                session_id: updatedAssignment.schedule_id,
                soldier_id: updatedAssignment.soldier_id
              }
            },
            update: {
              ...resultPayload.data,
              note: resultPayload.note
            },
            create: {
              session_id: updatedAssignment.schedule_id,
              soldier_id: updatedAssignment.soldier_id,
              ...resultPayload.data,
              note: resultPayload.note
            }
          });
        }
      }

      return updatedAssignment;
    });

    if (assignment?.schedule_id) {
      const session = await prisma.trainingSession.findUnique({
        where: { session_id: assignment.schedule_id },
        select: { date: true }
      });
      const period = (session?.date || '').slice(0, 7);
      if (period) {
        await aggregateEvaluation(assignment.soldier_id, period).catch(() => {});
      }
    }

    return assignment;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy phân công');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function deleteAssignment(assignmentId, actor) {
  try {
    const assignment = await prisma.trainingAssignment.delete({ where: { assignment_id: assignmentId } });
    if (actor) {
      await recordAudit({ actorId: actor.user_id, actorRole: actor.role, action: 'training.assignment.delete', target: assignmentId, detail: 'Xóa phân công' });
    }
    return { success: true, message: 'Đã xóa phân công' };
  } catch (error) {
    if (error.code === 'P2025') { const e = new Error('Không tìm thấy phân công'); e.status = 404; throw e; }
    throw error;
  }
}

async function listAssignments(filters = {}) {
  const query = {};
  if (filters.status) query.status = filters.status;
  if (filters.soldier_id) query.soldier_id = filters.soldier_id;
  return prisma.trainingAssignment.findMany({ where: query, orderBy: { created_at: 'desc' } });
}

async function listSchedule(range = {}) {
  const filters = {};
  if (range.from && range.to) {
    filters.training_date = { gte: range.from, lte: range.to };
  }
  return prisma.trainingSchedule.findMany({ where: filters, orderBy: { training_date: 'asc' } });
}

// ============================================
// TRAINING SESSIONS CRUD
// ============================================
async function listSessions(filters = {}) {
  const where = {};
  if (filters.date_from && filters.date_to) {
    where.date = { gte: filters.date_from, lte: filters.date_to };
  } else if (filters.date_from) {
    where.date = { gte: filters.date_from };
  }
  if (filters.status) where.status = filters.status;
  if (filters.unit) where.unit = filters.unit;
  if (filters.training_type) where.training_type = filters.training_type;
  if (filters.program_id) where.program_id = filters.program_id;
  const sessions = await prisma.trainingSession.findMany({
    where,
    select: {
      ...SESSION_SAFE_SELECT,
      results: { select: SESSION_RESULT_SUMMARY_SELECT }
    },
    orderBy: { date: 'desc' }
  });

  const sessionsWithInstructor = await enrichSessionsWithInstructor(sessions);

  return sessionsWithInstructor.map((session) => {
    const usages = Array.isArray(session.equipment_usages) ? session.equipment_usages : [];
    return {
      ...session,
      total_equipment_quantity: usages.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
      total_usage_duration: usages.reduce((sum, row) => sum + Number(row.usage_duration || 0), 0)
    };
  });
}

async function getSessionDetail(sessionId) {
  const session = await prisma.trainingSession.findUnique({
    where: { session_id: sessionId },
    select: {
      ...SESSION_SAFE_SELECT,
      results: { select: SESSION_RESULT_DETAIL_SELECT }
    }
  });

  if (!session) {
    const notFound = new Error('Không tìm thấy buổi huấn luyện');
    notFound.status = 404;
    throw notFound;
  }

  const [sessionWithInstructor] = await enrichSessionsWithInstructor([session]);

  const usages = Array.isArray(sessionWithInstructor?.equipment_usages) ? sessionWithInstructor.equipment_usages : [];
  return {
    ...sessionWithInstructor,
    summary: {
      equipment_count: usages.length,
      total_equipment_quantity: usages.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
      total_usage_duration: usages.reduce((sum, row) => sum + Number(row.usage_duration || 0), 0)
    }
  };
}

function normalizeEquipmentUsageRows(rows = []) {
  return (Array.isArray(rows) ? rows : [])
    .filter((row) => row && row.equipment_id)
    .map((row) => ({
      equipment_id: String(row.equipment_id),
      quantity: Math.max(1, Number(row.quantity || 1)),
      usage_duration: Math.max(0, Number(row.usage_duration || 0))
    }));
}

function isEquipmentUnderMaintenanceStatus(rawStatus) {
  const key = String(rawStatus || '').trim().toLowerCase();
  return ['bảo dưỡng', 'bao duong', 'đang bảo dưỡng', 'dang bao duong'].includes(key);
}

async function assertEquipmentUsagesAvailableForTraining(rows = [], contextLabel = 'buổi huấn luyện') {
  const equipmentIds = [...new Set(
    (Array.isArray(rows) ? rows : [])
      .map((row) => String(row?.equipment_id || '').trim())
      .filter(Boolean)
  )];

  if (!equipmentIds.length) return;

  const equipmentRows = await prisma.equipment.findMany({
    where: { equipment_id: { in: equipmentIds } },
    select: {
      equipment_id: true,
      name: true,
      serial_number: true,
      status: true,
      maintenanceSchedules: {
        where: { status: { in: ['confirmed', 'in_progress'] } },
        select: { schedule_id: true },
        take: 1
      }
    }
  });

  const foundIds = new Set(equipmentRows.map((item) => item.equipment_id));
  const missingIds = equipmentIds.filter((id) => !foundIds.has(id));
  if (missingIds.length) {
    const error = new Error(`Không tìm thấy trang bị cho ${contextLabel}: ${missingIds.slice(0, 3).join(', ')}`);
    error.status = 404;
    throw error;
  }

  const locked = equipmentRows.filter((item) => isEquipmentUnderMaintenanceStatus(item.status) || (item.maintenanceSchedules || []).length > 0);
  if (locked.length) {
    const details = locked
      .slice(0, 3)
      .map((item) => `${item.name || 'Trang bị'} (${item.serial_number || item.equipment_id})`)
      .join('; ');
    const error = new Error(`Có trang bị đang bảo dưỡng, không thể gán cho ${contextLabel}: ${details}`);
    error.status = 409;
    throw error;
  }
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

function parseDutyNoteMeta(rawNote) {
  const prefix = '[[DUTY_META]]';
  if (!rawNote || typeof rawNote !== 'string' || !rawNote.startsWith(prefix)) {
    return { start_time: null, end_time: null };
  }
  const rest = rawNote.slice(prefix.length);
  const newlineIndex = rest.indexOf('\n');
  const jsonPart = (newlineIndex >= 0 ? rest.slice(0, newlineIndex) : rest).trim();
  try {
    const meta = JSON.parse(jsonPart || '{}');
    return {
      start_time: meta.start_time || null,
      end_time: meta.end_time || null
    };
  } catch {
    return { start_time: null, end_time: null };
  }
}

function resolveDutyWindow(schedule) {
  const noteMeta = parseDutyNoteMeta(schedule.note);
  const fromNote = normalizeTimeWindow(noteMeta.start_time, noteMeta.end_time);
  if (fromNote) return fromNote;

  const shiftMap = {
    'Sáng': { start_time: '06:00', end_time: '12:00' },
    'Chiều': { start_time: '12:00', end_time: '18:00' },
    'Đêm': { start_time: '18:00', end_time: '06:00' },
    '24h': { start_time: '00:00', end_time: '23:59' }
  };
  const shiftWindow = shiftMap[schedule.shift];
  if (!shiftWindow) return null;
  return normalizeTimeWindow(shiftWindow.start_time, shiftWindow.end_time);
}

async function detectDutyConflictsForTraining({ date, start_time, end_time, soldierIds = [] }) {
  const normalizedWindow = normalizeTimeWindow(start_time, end_time);
  if (!date || !normalizedWindow || !soldierIds.length) return;

  const schedules = await prisma.dutySchedule.findMany({
    where: {
      date,
      soldier_id: { in: soldierIds }
    },
    select: {
      duty_id: true,
      soldier_id: true,
      soldier_name: true,
      type: true,
      shift: true,
      note: true
    }
  });

  const conflict = schedules.find((schedule) => {
    const dutyWindow = resolveDutyWindow(schedule);
    if (!dutyWindow) return false;
    return rangesOverlap(normalizedWindow, dutyWindow);
  });

  if (conflict) {
    const error = new Error(`Trùng với lịch trực/nhiệm vụ của ${conflict.soldier_name || conflict.soldier_id} (${conflict.type || 'NHIEM_VU'})`);
    error.status = 409;
    error.code = 'SCHEDULE_CONFLICT';
    throw error;
  }
}

function normalizeSoldierIds(input = []) {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.map((id) => String(id || '').trim()).filter(Boolean))];
}

async function resolveTargetSoldierIdsForSession(programId, explicitSoldierIds = []) {
  const normalized = normalizeSoldierIds(explicitSoldierIds);
  if (normalized.length) return normalized;
  if (!programId) return [];

  const assignments = await prisma.trainingAssignment.findMany({
    where: { program_id: programId },
    select: { soldier_id: true }
  });
  return [...new Set(assignments.map((item) => item.soldier_id).filter(Boolean))];
}

async function ensureSessionAssignments(programId, sessionId, soldierIds = []) {
  if (!programId || !soldierIds.length) return;

  for (const soldierId of soldierIds) {
    const existing = await prisma.trainingAssignment.findFirst({
      where: {
        soldier_id: soldierId,
        program_id: programId
      },
      select: { assignment_id: true }
    });

    if (existing) {
      await prisma.trainingAssignment.update({
        where: { assignment_id: existing.assignment_id },
        data: { schedule_id: sessionId }
      });
      continue;
    }

    await prisma.trainingAssignment.create({
      data: {
        assignment_id: uuid(),
        soldier_id: soldierId,
        program_id: programId,
        schedule_id: sessionId,
        assigned_at: new Date().toISOString().slice(0, 10),
        status: 'Đang chuẩn bị'
      }
    });
  }
}

function buildTrainingUsagePurpose(sessionId, equipmentId) {
  return `${TRAINING_SESSION_USAGE_PREFIX}${sessionId}:${equipmentId}`;
}

function parseEquipmentIdFromPurpose(purpose = '') {
  const marker = String(purpose || '');
  if (!marker.startsWith(TRAINING_SESSION_USAGE_PREFIX)) return null;
  const parts = marker.split(':');
  return parts.length >= 3 ? parts[2] : null;
}

async function resolveSessionInstructorProfile(instructorRef) {
  const raw = String(instructorRef || '').trim();
  if (!raw) return null;
  return prisma.soldier.findFirst({
    where: {
      OR: [
        { soldier_id: raw },
        { service_number: raw }
      ]
    },
    select: {
      soldier_id: true,
      full_name: true,
      unit: true
    }
  });
}

async function adjustEquipmentCounters(equipmentId, deltaQuantity = 0, deltaHours = 0) {
  const equipment = await prisma.equipment.findUnique({
    where: { equipment_id: equipmentId },
    select: { usage_count: true, usage_hours: true }
  });

  if (!equipment) return;

  const nextUsageCount = Math.max(0, Number(equipment.usage_count || 0) + Number(deltaQuantity || 0));
  const nextUsageHours = Math.max(0, Number(equipment.usage_hours || 0) + Number(deltaHours || 0));

  await prisma.equipment.update({
    where: { equipment_id: equipmentId },
    data: {
      usage_count: nextUsageCount,
      usage_hours: nextUsageHours
    }
  });
}

async function syncCompletedSessionUsage(session) {
  const usages = Array.isArray(session?.equipment_usages) ? session.equipment_usages : [];
  const sessionInstructor = await resolveSessionInstructorProfile(session?.instructor);
  const responsibleName = sessionInstructor?.full_name || session?.instructor || null;
  const responsibleUnit = session?.unit || sessionInstructor?.unit || null;
  const targetByEquipment = usages.reduce((acc, row) => {
    const equipmentId = String(row.equipment_id);
    const quantity = Math.max(1, Number(row.quantity || 1));
    const usageHours = Math.max(0, Number(row.usage_duration || 0) * quantity);
    acc[equipmentId] = {
      quantity,
      usageHours
    };
    return acc;
  }, {});

  const existingLogs = await prisma.usageLog.findMany({
    where: {
      purpose: {
        startsWith: `${TRAINING_SESSION_USAGE_PREFIX}${session.session_id}:`
      }
    }
  });

  const existingUsageHistory = await prisma.equipmentUsageHistory.findMany({
    where: {
      purpose: {
        startsWith: `${TRAINING_SESSION_USAGE_PREFIX}${session.session_id}:`
      }
    }
  });

  // Roll back logs no longer present in this session usage list.
  for (const log of existingLogs) {
    const equipmentId = parseEquipmentIdFromPurpose(log.purpose);
    if (!equipmentId || targetByEquipment[equipmentId]) continue;

    const prevQty = Number(log.quantity_used || 0);
    const prevHours = Math.round(Number(log.duration || 0));
    await adjustEquipmentCounters(equipmentId, -prevQty, -prevHours);
    await prisma.usageLog.delete({ where: { usage_id: log.usage_id } });

    const staleUsageRows = existingUsageHistory.filter((item) => String(item.equipment_id) === String(equipmentId));
    for (const row of staleUsageRows) {
      await prisma.equipmentUsageHistory.delete({ where: { usage_id: row.usage_id } });
    }
  }

  for (const [equipmentId, target] of Object.entries(targetByEquipment)) {
    const purpose = buildTrainingUsagePurpose(session.session_id, equipmentId);
    const currentLog = existingLogs.find((item) => item.purpose === purpose)
      || await prisma.usageLog.findFirst({ where: { purpose } });

    const prevQty = Number(currentLog?.quantity_used || 0);
    const prevHours = Math.round(Number(currentLog?.duration || 0));

    const targetQty = Number(target.quantity || 0);
    const targetHours = Math.round(Number(target.usageHours || 0));

    const deltaQty = targetQty - prevQty;
    const deltaHours = targetHours - prevHours;

    if (currentLog) {
      await prisma.usageLog.update({
        where: { usage_id: currentLog.usage_id },
        data: {
          start_time: session.date,
          end_time: session.date,
          quantity_used: targetQty,
          duration: targetHours,
          user_id: session?.instructor || currentLog.user_id,
          unit_id: responsibleUnit || currentLog.unit_id,
          location: session.location || currentLog.location,
          purpose
        }
      });
    } else {
      await prisma.usageLog.create({
        data: {
          usage_id: uuid(),
          equipment_id: equipmentId,
          user_id: session?.instructor || null,
          start_time: session.date,
          end_time: session.date,
          quantity_used: targetQty,
          duration: targetHours,
          unit_id: responsibleUnit,
          purpose,
          location: session.location || null
        }
      });
    }

    const historyRow = existingUsageHistory.find((item) => String(item.purpose || '') === purpose)
      || await prisma.equipmentUsageHistory.findFirst({ where: { purpose } });
    if (historyRow) {
      await prisma.equipmentUsageHistory.update({
        where: { usage_id: historyRow.usage_id },
        data: {
          used_by: responsibleName,
          used_by_unit: responsibleUnit,
          used_at: session.date,
          duration_hours: targetHours,
          quantity_used: targetQty,
          purpose
        }
      });
    } else {
      await prisma.equipmentUsageHistory.create({
        data: {
          equipment_id: equipmentId,
          used_by: responsibleName,
          used_by_unit: responsibleUnit,
          used_at: session.date,
          duration_hours: targetHours,
          quantity_used: targetQty,
          purpose
        }
      });
    }

    if (deltaQty !== 0 || deltaHours !== 0) {
      await adjustEquipmentCounters(equipmentId, deltaQty, deltaHours);
    }
  }
}

async function rollbackCompletedSessionUsage(sessionId) {
  const logs = await prisma.usageLog.findMany({
    where: {
      purpose: {
        startsWith: `${TRAINING_SESSION_USAGE_PREFIX}${sessionId}:`
      }
    }
  });

  for (const log of logs) {
    const equipmentId = parseEquipmentIdFromPurpose(log.purpose) || log.equipment_id;
    const prevQty = Number(log.quantity_used || 0);
    const prevHours = Math.round(Number(log.duration || 0));

    await adjustEquipmentCounters(equipmentId, -prevQty, -prevHours);
    await prisma.usageLog.delete({ where: { usage_id: log.usage_id } });
  }

  const usageHistoryRows = await prisma.equipmentUsageHistory.findMany({
    where: {
      purpose: {
        startsWith: `${TRAINING_SESSION_USAGE_PREFIX}${sessionId}:`
      }
    }
  });
  for (const row of usageHistoryRows) {
    await prisma.equipmentUsageHistory.delete({ where: { usage_id: row.usage_id } });
  }
}

async function resyncCompletedTrainingUsage(actor) {
  const historicalLogs = await prisma.usageLog.findMany({
    where: {
      purpose: {
        startsWith: TRAINING_SESSION_USAGE_PREFIX
      }
    }
  });

  // Remove previously synced logs and roll back their counters first.
  for (const log of historicalLogs) {
    const equipmentId = parseEquipmentIdFromPurpose(log.purpose) || log.equipment_id;
    const prevQty = Number(log.quantity_used || 0);
    const prevHours = Math.round(Number(log.duration || 0));
    await adjustEquipmentCounters(equipmentId, -prevQty, -prevHours);
    await prisma.usageLog.delete({ where: { usage_id: log.usage_id } });
  }

  await prisma.equipmentUsageHistory.deleteMany({
    where: {
      purpose: {
        startsWith: TRAINING_SESSION_USAGE_PREFIX
      }
    }
  });

  const completedSessions = await prisma.trainingSession.findMany({
    where: { status: 'completed' },
    include: {
      equipment_usages: {
        include: {
          equipment: {
            select: { equipment_id: true, name: true, category: true, unit: true }
          }
        }
      }
    },
    orderBy: { date: 'asc' }
  });

  for (const session of completedSessions) {
    await syncCompletedSessionUsage(session);
  }

  const summary = {
    sessions_synced: completedSessions.length,
    logs_rebuilt: historicalLogs.length
  };

  if (actor) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'training.session.usage.resync',
      target: 'training_sessions',
      detail: `Resync dữ liệu sử dụng huấn luyện: ${summary.sessions_synced} buổi, ${summary.logs_rebuilt} log cũ`
    });
  }

  return summary;
}

async function assertValidProgramForSession(programId) {
  const normalizedProgramId = String(programId || '').trim();
  if (!normalizedProgramId) {
    const error = new Error('Buổi huấn luyện phải thuộc một chương trình. Vui lòng chọn chương trình trước khi tạo buổi.');
    error.status = 400;
    throw error;
  }

  const program = await prisma.trainingProgram.findUnique({
    where: { program_id: normalizedProgramId },
    select: { program_id: true, title: true }
  });

  if (!program) {
    const error = new Error('Không tìm thấy chương trình huấn luyện để gắn buổi huấn luyện.');
    error.status = 404;
    throw error;
  }

  return program;
}

async function createSession(payload, actor) {
  const validProgram = await assertValidProgramForSession(payload.program_id);
  const equipmentUsages = normalizeEquipmentUsageRows(payload.equipment_usages);
  await assertEquipmentUsagesAvailableForTraining(equipmentUsages, 'buổi huấn luyện mới');
  const targetSoldierIds = await resolveTargetSoldierIdsForSession(validProgram.program_id, payload.soldier_ids || []);

  await detectDutyConflictsForTraining({
    date: payload.date,
    start_time: payload.start_time,
    end_time: payload.end_time,
    soldierIds: targetSoldierIds
  });

  const instructorRef = await resolveInstructorReference(payload);

  const session = await prisma.trainingSession.create({
    data: {
      title: payload.title,
      program_id: validProgram.program_id,
      date: payload.date,
      duration: payload.duration != null ? Number(payload.duration) : null,
      start_time: payload.start_time || null,
      end_time: payload.end_time || null,
      location: payload.location || null,
      instructor: instructorRef.storedInstructor,
      training_type: payload.training_type || 'tactical',
      weather: payload.weather || null,
      temperature: payload.temperature != null ? Number(payload.temperature) : null,
      unit: payload.unit || null,
      status: payload.status || 'scheduled',
      note: payload.note || null,
      description: payload.description || null,
      equipment_usages: equipmentUsages.length
        ? { create: equipmentUsages }
        : undefined
    },
    include: {
      equipment_usages: {
        include: {
          equipment: {
            select: { equipment_id: true, name: true, category: true, unit: true }
          }
        }
      }
    }
  });

  await ensureSessionAssignments(validProgram.program_id, session.session_id, targetSoldierIds);

  if (session.status === 'completed') {
    await syncCompletedSessionUsage(session);
  }

  if (actor) {
    await recordAudit({
      actorId: actor.user_id, actorRole: actor.role,
      action: 'training.session.create', target: session.session_id,
      detail: `Tạo buổi huấn luyện: ${session.title}`
    });
  }
  const [sessionWithInstructor] = await enrichSessionsWithInstructor([session]);
  return sessionWithInstructor;
}

async function updateSession(sessionId, updates, actor) {
  const previousSession = await prisma.trainingSession.findUnique({
    where: { session_id: sessionId },
    select: {
      session_id: true,
      status: true,
      date: true,
      start_time: true,
      end_time: true,
      program_id: true
    }
  });

  const equipmentUsages = normalizeEquipmentUsageRows(updates.equipment_usages);
  const shouldUpdateEquipmentUsages = Object.prototype.hasOwnProperty.call(updates, 'equipment_usages');
  if (shouldUpdateEquipmentUsages) {
    await assertEquipmentUsagesAvailableForTraining(equipmentUsages, 'buổi huấn luyện cập nhật');
  }

  const nextStatus = String(updates.status || previousSession?.status || '').trim().toLowerCase();
  const prevStatus = String(previousSession?.status || '').trim().toLowerCase();
  const willTransitionToCompleted = prevStatus !== 'completed' && nextStatus === 'completed';
  if (!shouldUpdateEquipmentUsages && willTransitionToCompleted) {
    const existingUsages = await prisma.trainingEquipmentUsage.findMany({
      where: { session_id: sessionId },
      select: { equipment_id: true, quantity: true, usage_duration: true }
    });
    await assertEquipmentUsagesAvailableForTraining(existingUsages, 'buổi huấn luyện hoàn tất');
  }

  const targetProgramId = updates.program_id !== undefined
    ? String(updates.program_id || '').trim()
    : String(previousSession?.program_id || '').trim();
  const validProgram = await assertValidProgramForSession(targetProgramId);
  const targetSoldierIds = await resolveTargetSoldierIdsForSession(targetProgramId, updates.soldier_ids || []);

  await detectDutyConflictsForTraining({
    date: updates.date ?? previousSession?.date,
    start_time: updates.start_time ?? previousSession?.start_time,
    end_time: updates.end_time ?? previousSession?.end_time,
    soldierIds: targetSoldierIds
  });

  const shouldTouchInstructor = updates.instructor !== undefined || updates.instructor_id !== undefined || updates.instructor_soldier_id !== undefined;
  const instructorRef = shouldTouchInstructor ? await resolveInstructorReference(updates) : null;

  const sessionData = {
    ...(updates.title != null && { title: updates.title }),
    ...(updates.program_id !== undefined && { program_id: validProgram.program_id }),
    ...(updates.date != null && { date: updates.date }),
    ...(updates.duration !== undefined && { duration: updates.duration != null ? Number(updates.duration) : null }),
    ...(updates.start_time !== undefined && { start_time: updates.start_time || null }),
    ...(updates.end_time !== undefined && { end_time: updates.end_time || null }),
    ...(updates.location !== undefined && { location: updates.location || null }),
    ...(shouldTouchInstructor && { instructor: instructorRef.storedInstructor }),
    ...(updates.training_type !== undefined && { training_type: updates.training_type || 'tactical' }),
    ...(updates.weather !== undefined && { weather: updates.weather || null }),
    ...(updates.temperature !== undefined && { temperature: updates.temperature != null ? Number(updates.temperature) : null }),
    ...(updates.unit !== undefined && { unit: updates.unit || null }),
    ...(updates.status !== undefined && { status: updates.status || 'scheduled' }),
    ...(updates.note !== undefined && { note: updates.note || null }),
    ...(updates.description !== undefined && { description: updates.description || null })
  };

  try {
    let session;
    if (shouldUpdateEquipmentUsages) {
      [, session] = await prisma.$transaction([
        prisma.trainingEquipmentUsage.deleteMany({ where: { session_id: sessionId } }),
        prisma.trainingSession.update({
          where: { session_id: sessionId },
          data: {
            ...sessionData,
            equipment_usages: equipmentUsages.length
              ? { create: equipmentUsages }
              : undefined
          },
          include: {
            equipment_usages: {
              include: {
                equipment: {
                  select: { equipment_id: true, name: true, category: true, unit: true }
                }
              }
            }
          }
        })
      ]);
    } else {
      session = await prisma.trainingSession.update({
        where: { session_id: sessionId },
        data: sessionData,
        include: {
          equipment_usages: {
            include: {
              equipment: {
                select: { equipment_id: true, name: true, category: true, unit: true }
              }
            }
          }
        }
      });
    }

    await ensureSessionAssignments(validProgram.program_id, session.session_id, targetSoldierIds);

    if (previousSession?.status === 'completed' && session.status !== 'completed') {
      await rollbackCompletedSessionUsage(sessionId);
    }

    const completedTransition = previousSession?.status !== 'completed' && session.status === 'completed';
    if (completedTransition) {
      await syncCompletedSessionUsage(session);
    } else if (session.status === 'completed') {
      await syncCompletedSessionUsage(session);
    }

    if (actor) {
      await recordAudit({
        actorId: actor.user_id, actorRole: actor.role,
        action: 'training.session.update', target: session.session_id,
        detail: `Cập nhật buổi huấn luyện: ${session.title}`
      });
    }
    const [sessionWithInstructor] = await enrichSessionsWithInstructor([session]);
    return sessionWithInstructor;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy buổi huấn luyện');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function deleteSession(sessionId, actor) {
  try {
    const existing = await prisma.trainingSession.findUnique({
      where: { session_id: sessionId },
      select: { session_id: true, title: true, status: true }
    });

    if (!existing) {
      const notFound = new Error('Không tìm thấy buổi huấn luyện');
      notFound.status = 404;
      throw notFound;
    }

    if (existing.status === 'completed') {
      await rollbackCompletedSessionUsage(sessionId);
    }

    const session = await prisma.trainingSession.delete({ where: { session_id: sessionId } });
    if (actor) {
      await recordAudit({
        actorId: actor.user_id, actorRole: actor.role,
        action: 'training.session.delete', target: sessionId,
        detail: `Xóa buổi huấn luyện: ${session.title}`
      });
    }
    return session;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy buổi huấn luyện');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

// ============================================
// TRAINING RESULTS — SCORE ENTRY
// ============================================
function calcScore(ky_thuat, the_luc, ky_luat, chuyen_can) {
  return Math.round((0.4 * (ky_thuat || 0) + 0.3 * (the_luc || 0) + 0.2 * (ky_luat || 0) + 0.1 * (chuyen_can || 0)) * 100) / 100;
}

function classify(score) {
  if (score >= 85) return 'xuat_sac';
  if (score >= 70) return 'tot';
  if (score >= 60) return 'dat';
  return 'can_cai_thien';
}

function normalizeMetricScore(value) {
  if (value === '' || value == null) return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Math.round(Math.max(0, Math.min(100, numeric)));
}

function normalizeAttendanceScore(value) {
  if (value === '' || value == null) return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Math.round(Math.max(0, Math.min(100, numeric)) * 100) / 100;
}

function buildTrainingResultPayload(payload = {}) {
  const present = payload.present !== false;
  const metrics = {
    ky_thuat: normalizeMetricScore(payload.ky_thuat),
    the_luc: normalizeMetricScore(payload.the_luc),
    ky_luat: normalizeMetricScore(payload.ky_luat),
    chuyen_can: normalizeAttendanceScore(payload.chuyen_can)
  };

  if (!present) {
    return {
      ...metrics,
      total_score: null,
      classification: 'absent',
      present
    };
  }

  const hasAllMetrics = Object.values(metrics).every((value) => value != null);
  if (!hasAllMetrics) {
    return {
      ...metrics,
      total_score: null,
      classification: 'incomplete',
      present
    };
  }

  const totalScore = calcScore(metrics.ky_thuat, metrics.the_luc, metrics.ky_luat, metrics.chuyen_can);
  return {
    ...metrics,
    total_score: totalScore,
    classification: classify(totalScore),
    present
  };
}

function normalizeRiskByScore(score = 0) {
  const value = Number(score || 0);
  if (value < 60) return 'Cao';
  if (value < 75) return 'Trung bình';
  return 'Thấp';
}

function safeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

async function callTrainingAi(path, payload) {
  if (!AI_SERVICE_BASE_URL) return null;
  try {
    const { data } = await axios.post(`${AI_SERVICE_BASE_URL}${path}`, payload, {
      timeout: AI_SERVICE_TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' }
    });
    return data;
  } catch {
    return null;
  }
}

async function callTrainingAiGet(path, params = {}) {
  if (!AI_SERVICE_BASE_URL) return null;
  try {
    const { data } = await axios.get(`${AI_SERVICE_BASE_URL}${path}`, {
      timeout: AI_SERVICE_TIMEOUT_MS,
      params
    });
    return data;
  } catch {
    return null;
  }
}

function safeDivision(numerator, denominator, fallback = 0) {
  const den = Number(denominator || 0);
  if (!Number.isFinite(den) || den === 0) return fallback;
  const num = Number(numerator || 0);
  if (!Number.isFinite(num)) return fallback;
  return num / den;
}

function calcStdDev(values = []) {
  const nums = values.map((value) => Number(value)).filter((value) => Number.isFinite(value));
  if (nums.length < 2) return 0;
  const avg = nums.reduce((sum, value) => sum + value, 0) / nums.length;
  const variance = nums.reduce((sum, value) => sum + ((value - avg) ** 2), 0) / nums.length;
  return Math.sqrt(Math.max(0, variance));
}

function recentPeriods(period, count = 3) {
  const [baseYear, baseMonth] = String(period || '').split('-').map(Number);
  if (!Number.isFinite(baseYear) || !Number.isFinite(baseMonth)) return [];
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const dt = new Date(Date.UTC(baseYear, (baseMonth - 1) - i, 1));
    rows.push(`${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return rows;
}

function countConsecutiveAbsences(results = []) {
  let count = 0;
  for (const row of results) {
    if (row?.present === false) count += 1;
    else break;
  }
  return count;
}

function normalizeRiskLabel(value) {
  const text = String(value || '').trim().toLowerCase();
  if (text === 'cao' || text === 'high') return 'Cao';
  if (text === 'trung bình' || text === 'trung_binh' || text === 'medium') return 'Trung bình';
  if (text === 'thấp' || text === 'thap' || text === 'low') return 'Thấp';
  return 'Trung bình';
}

function evaluateBinaryStats(rows, actualField, predictedField) {
  const valid = rows.filter((row) => row?.[actualField] != null && row?.[predictedField] != null);
  const total = valid.length;
  if (!total) {
    return { accuracy: null, precision: null, recall: null, f1: null, total: 0 };
  }

  let tp = 0;
  let fp = 0;
  let fn = 0;
  let correct = 0;
  valid.forEach((row) => {
    const actual = row[actualField] ? 1 : 0;
    const predicted = row[predictedField] ? 1 : 0;
    if (actual === predicted) correct += 1;
    if (predicted === 1 && actual === 1) tp += 1;
    if (predicted === 1 && actual === 0) fp += 1;
    if (predicted === 0 && actual === 1) fn += 1;
  });

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    accuracy: Number((correct / total).toFixed(4)),
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1: Number(f1.toFixed(4)),
    total
  };
}

function evaluateMulticlassStats(rows, actualField, predictedField, labels = ['Thấp', 'Trung bình', 'Cao']) {
  const valid = rows.filter((row) => row?.[actualField] && row?.[predictedField]);
  const total = valid.length;
  if (!total) {
    return { accuracy: null, precision: null, recall: null, f1: null, total: 0 };
  }

  let correct = 0;
  const perLabel = labels.map((label) => {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    valid.forEach((row) => {
      const actual = normalizeRiskLabel(row[actualField]);
      const predicted = normalizeRiskLabel(row[predictedField]);
      if (actual === predicted) correct += 1;
      if (predicted === label && actual === label) tp += 1;
      if (predicted === label && actual !== label) fp += 1;
      if (predicted !== label && actual === label) fn += 1;
    });
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    return { precision, recall, f1 };
  });

  const macroPrecision = perLabel.reduce((sum, row) => sum + row.precision, 0) / labels.length;
  const macroRecall = perLabel.reduce((sum, row) => sum + row.recall, 0) / labels.length;
  const macroF1 = perLabel.reduce((sum, row) => sum + row.f1, 0) / labels.length;

  return {
    accuracy: Number((correct / total).toFixed(4)),
    precision: Number(macroPrecision.toFixed(4)),
    recall: Number(macroRecall.toFixed(4)),
    f1: Number(macroF1.toFixed(4)),
    total
  };
}

function evaluationToTrainingFeature({
  evaluation,
  soldier,
  previousEvaluation,
  previous3Average,
  previous3Std,
  consecutiveAbsent,
  monthlyImproveRate,
  trainingTypeRatio,
  bmiValue,
  trainingType,
  avgCompletionTime,
  assignmentCount
}) {
  const avgTotal = safeNumber(evaluation?.avg_total);
  return {
    soldier_id: evaluation?.soldier_id || soldier?.soldier_id || null,
    ky_thuat_recent: safeNumber(evaluation?.avg_ky_thuat),
    the_luc_recent: safeNumber(evaluation?.avg_the_luc),
    ky_luat: safeNumber(evaluation?.avg_ky_luat),
    chuyen_can: safeNumber(evaluation?.avg_chuyen_can),
    bmi: safeNumber(bmiValue, 22),
    absent_sessions: safeNumber(evaluation?.absent_count),
    score_trend_1m: previousEvaluation ? Number((avgTotal - safeNumber(previousEvaluation.avg_total)).toFixed(2)) : 0,
    score_trend_3m: previous3Average != null ? Number((avgTotal - safeNumber(previous3Average)).toFixed(2)) : 0,
    avg_score_3_period: previous3Average != null ? Number(safeNumber(previous3Average).toFixed(2)) : avgTotal,
    score_std_3_period: Number(safeNumber(previous3Std).toFixed(2)),
    consecutive_absent: safeNumber(consecutiveAbsent),
    monthly_improve_rate: Number(safeNumber(monthlyImproveRate).toFixed(2)),
    training_type_ratio: Number(safeNumber(trainingTypeRatio).toFixed(4)),
    sessions_joined: safeNumber(evaluation?.present_count),
    training_type: trainingType || 'tactical',
    unit: soldier?.unit || null,
    branch: soldier?.branch || null,
    completion_time: safeNumber(avgCompletionTime, 120),
    previous_result: previousEvaluation?.classification || null,
    actual_pass: avgTotal >= 60,
    actual_score: avgTotal,
    actual_risk: normalizeRiskByScore(avgTotal),
    assignment_count: safeNumber(assignmentCount)
  };
}

function payloadToTrainingFeature(payload = {}, bmi = 22) {
  const shootingRaw = safeNumber(payload.shooting_score);
  const shootingScore = shootingRaw <= 10 ? Math.min(100, shootingRaw * 10) : Math.min(100, shootingRaw);
  const runningTime = safeNumber(payload.running_time);
  const runningScore = runningTime > 0 ? Math.max(0, Math.min(100, 100 - (runningTime - 10) * 8)) : 0;
  const pushUpCount = safeNumber(payload.push_up_count);
  const pushUpScore = Math.max(0, Math.min(100, pushUpCount * 2.5));

  return {
    soldier_id: payload.soldier_id || null,
    ky_thuat_recent: Number(shootingScore.toFixed(2)),
    the_luc_recent: Number(((runningScore * 0.6) + (pushUpScore * 0.4)).toFixed(2)),
    ky_luat: safeNumber(payload.ky_luat, safeNumber(payload.discipline_score, 75)),
    chuyen_can: safeNumber(payload.attendance),
    bmi: safeNumber(bmi, 22),
    absent_sessions: safeNumber(payload.absent_sessions),
    score_trend_1m: safeNumber(payload.score_trend_1m),
    score_trend_3m: safeNumber(payload.score_trend_3m),
    avg_score_3_period: safeNumber(payload.avg_score_3_period, safeNumber(payload.score_trend_3m, 0) + 60),
    score_std_3_period: safeNumber(payload.score_std_3_period),
    consecutive_absent: safeNumber(payload.consecutive_absent),
    monthly_improve_rate: safeNumber(payload.monthly_improve_rate),
    training_type_ratio: safeNumber(payload.training_type_ratio),
    sessions_joined: safeNumber(payload.sessions_joined),
    training_type: payload.training_type || 'tactical',
    unit: payload.unit || null,
    branch: payload.branch || null,
    completion_time: safeNumber(payload.completion_time, 120),
    previous_result: payload.previous_result || null
  };
}

async function listResults(filters = {}) {
  const where = {};
  if (filters.session_id) where.session_id = filters.session_id;
  if (filters.soldier_id) where.soldier_id = filters.soldier_id;
  return prisma.trainingResult.findMany({
    where,
    include: {
      session: { select: { session_id: true, title: true, date: true, training_type: true, unit: true } },
      soldier: { select: { soldier_id: true, full_name: true, rank: true, unit: true } }
    },
    orderBy: { created_at: 'desc' }
  });
}

async function upsertResult(payload, actor) {
  const resultPayload = buildTrainingResultPayload(payload);
  const data = {
    ky_thuat: resultPayload.ky_thuat,
    the_luc: resultPayload.the_luc,
    ky_luat: resultPayload.ky_luat,
    chuyen_can: resultPayload.chuyen_can,
    total_score: resultPayload.total_score,
    classification: resultPayload.classification,
    present: resultPayload.present,
    note: payload.note || null
  };

  const result = await prisma.trainingResult.upsert({
    where: {
      session_id_soldier_id: {
        session_id: payload.session_id,
        soldier_id: payload.soldier_id
      }
    },
    update: data,
    create: {
      session_id: payload.session_id,
      soldier_id: payload.soldier_id,
      ...data
    }
  });

  if (actor) {
    const detailScore = resultPayload.total_score == null ? '--' : `${resultPayload.total_score}`;
    await recordAudit({
      actorId: actor.user_id, actorRole: actor.role,
      action: 'training.result.upsert', target: result.result_id,
      detail: `Cập nhật kết quả: ${payload.soldier_id} – ${detailScore} điểm (${resultPayload.classification})`
    });
  }
  return result;
}

async function bulkUpsertResults(results, actor) {
  const output = [];
  for (const r of results) {
    const res = await upsertResult(r, actor);
    output.push(res);
  }
  return output;
}

async function deleteResult(resultId) {
  try {
    return await prisma.trainingResult.delete({ where: { result_id: resultId } });
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy kết quả');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

function normalizePeriodKey(period) {
  const text = String(period || '').trim();
  const match = text.match(/^(\d{4})-(\d{1,2})$/);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return '';
  return `${year}-${String(month).padStart(2, '0')}`;
}

function buildEvaluationExclusionKey(soldierId, period) {
  return `${String(soldierId || '').trim()}::${normalizePeriodKey(period)}`;
}

async function loadEvaluationExclusions() {
  const row = await prisma.systemConfig.findUnique({ where: { key: EVALUATION_EXCLUSIONS_KEY } });
  return Array.isArray(row?.value) ? row.value : [];
}

async function isEvaluationExcluded(soldierId, period) {
  const key = buildEvaluationExclusionKey(soldierId, period);
  if (!key || key.endsWith('::')) return false;
  const rows = await loadEvaluationExclusions();
  return rows.some((item) => buildEvaluationExclusionKey(item?.soldier_id, item?.period) === key);
}

async function excludeEvaluationFromPeriod(payload = {}, actor = null) {
  const soldierId = String(payload.soldier_id || '').trim();
  const period = normalizePeriodKey(payload.period);

  if (!soldierId || !period) {
    const error = new Error('Thiếu soldier_id hoặc period hợp lệ (YYYY-MM)');
    error.status = 400;
    throw error;
  }

  const existing = await loadEvaluationExclusions();
  const exclusionKey = buildEvaluationExclusionKey(soldierId, period);
  const already = existing.some((item) => buildEvaluationExclusionKey(item?.soldier_id, item?.period) === exclusionKey);
  const createdAt = new Date().toISOString();

  const next = already
    ? existing
    : [
      {
        soldier_id: soldierId,
        period,
        created_at: createdAt,
        actor_id: actor?.user_id || null,
        actor_role: actor?.role || null,
        reason: String(payload.reason || 'excluded_from_admin_results').trim()
      },
      ...existing
    ];

  await prisma.systemConfig.upsert({
    where: { key: EVALUATION_EXCLUSIONS_KEY },
    update: { value: next, description: 'Danh sách quân nhân bị loại khỏi tổng hợp đánh giá theo kỳ' },
    create: {
      key: EVALUATION_EXCLUSIONS_KEY,
      value: next,
      description: 'Danh sách quân nhân bị loại khỏi tổng hợp đánh giá theo kỳ'
    }
  });

  // Ensure stale aggregated row is removed immediately so refresh won't show it.
  await prisma.evaluationHistory.deleteMany({ where: { soldier_id: soldierId, period } });

  return {
    soldier_id: soldierId,
    period,
    excluded: true,
    source_data_deleted: false,
    message: 'Đã loại quân nhân khỏi kết quả tổng hợp kỳ này. Dữ liệu gốc điểm buổi được giữ nguyên.'
  };
}

// ============================================
// EVALUATION HISTORY (Monthly Aggregation)
// ============================================
async function aggregateEvaluation(soldierId, period) {
  // period = 'YYYY-MM'
  if (await isEvaluationExcluded(soldierId, period)) {
    await prisma.evaluationHistory.deleteMany({ where: { soldier_id: soldierId, period } });
    return null;
  }

  const [year, month] = period.split('-').map(Number);
  const dateFrom = `${year}-${String(month).padStart(2, '0')}-01`;
  const dateTo = `${year}-${String(month).padStart(2, '0')}-31`;

  const results = await prisma.trainingResult.findMany({
    where: {
      soldier_id: soldierId,
      session: { date: { gte: dateFrom, lte: dateTo } }
    }
  });

  if (results.length === 0) {
    // Remove stale aggregate row when the source results for this period no longer exist.
    await prisma.evaluationHistory.deleteMany({ where: { soldier_id: soldierId, period } });
    return null;
  }

  const presentCount = results.filter(r => r.present).length;
  const absentCount = results.filter(r => !r.present).length;
  const scored = results.filter((r) => {
    if (r.present !== true) return false;
    if (String(r.classification || '').toLowerCase() === 'incomplete') return false;
    return [r.ky_thuat, r.the_luc, r.ky_luat, r.chuyen_can, r.total_score].every((value) => Number.isFinite(Number(value)));
  });
  if (scored.length === 0) {
    await prisma.evaluationHistory.deleteMany({ where: { soldier_id: soldierId, period } });
    return null;
  }
  const avg = (field) => scored.length > 0 ? Math.round(scored.reduce((s, r) => s + (r[field] || 0), 0) / scored.length * 100) / 100 : 0;

  const avgTotal = avg('total_score');

  const evalData = {
    avg_ky_thuat: avg('ky_thuat'),
    avg_the_luc: avg('the_luc'),
    avg_ky_luat: avg('ky_luat'),
    avg_chuyen_can: results.length > 0 ? Math.round(presentCount / results.length * 100 * 100) / 100 : 0,
    avg_total: avgTotal,
    sessions_count: results.length,
    present_count: presentCount,
    absent_count: absentCount,
    classification: classify(avgTotal),
    tri_score: Math.round((avgTotal * 0.7 + (presentCount / Math.max(results.length, 1)) * 100 * 0.3) * 100) / 100
  };

  return prisma.evaluationHistory.upsert({
    where: { soldier_id_period: { soldier_id: soldierId, period } },
    update: evalData,
    create: { soldier_id: soldierId, period, ...evalData }
  });
}

async function aggregateAllEvaluations(period) {
  const existingSoldiers = await prisma.soldier.findMany({ select: { soldier_id: true } });
  const existingSoldierIds = existingSoldiers.map((item) => item.soldier_id).filter(Boolean);
  if (existingSoldierIds.length > 0) {
    await prisma.evaluationHistory.deleteMany({
      where: {
        period,
        soldier_id: { notIn: existingSoldierIds }
      }
    });
  } else {
    await prisma.evaluationHistory.deleteMany({ where: { period } });
  }

  const soldiers = await prisma.soldier.findMany({ where: { status: 'active' }, select: { soldier_id: true } });
  const results = [];
  for (const s of soldiers) {
    const ev = await aggregateEvaluation(s.soldier_id, period);
    if (ev) results.push(ev);
  }
  return results;
}

async function getEvaluationHistory(filters = {}) {
  const where = {};
  if (filters.soldier_id) where.soldier_id = filters.soldier_id;
  if (filters.period) where.period = filters.period;
  if (filters.period_from && filters.period_to) {
    where.period = { gte: filters.period_from, lte: filters.period_to };
  }
  const rows = await prisma.evaluationHistory.findMany({ where, orderBy: { period: 'desc' } });
  if (!rows.length) return rows;

  const soldierIds = Array.from(new Set(rows.map((row) => String(row?.soldier_id || '').trim()).filter(Boolean)));
  if (!soldierIds.length) return [];

  const existingSoldiers = await prisma.soldier.findMany({
    where: { soldier_id: { in: soldierIds } },
    select: { soldier_id: true }
  });
  const existingSoldierSet = new Set(existingSoldiers.map((item) => String(item.soldier_id || '').trim()));

  // Cleanup stale monthly summaries that no longer map to a real soldier profile.
  const orphanEvalIds = rows
    .filter((row) => !existingSoldierSet.has(String(row?.soldier_id || '').trim()))
    .map((row) => row.eval_id)
    .filter(Boolean);
  if (orphanEvalIds.length > 0) {
    await prisma.evaluationHistory.deleteMany({ where: { eval_id: { in: orphanEvalIds } } });
  }

  const validRows = rows.filter((row) => existingSoldierSet.has(String(row?.soldier_id || '').trim()));
  if (!validRows.length) return [];

  const exclusions = await loadEvaluationExclusions();
  if (!exclusions.length) return validRows;
  const exclusionKeys = new Set(exclusions.map((item) => buildEvaluationExclusionKey(item?.soldier_id, item?.period)));
  return validRows.filter((row) => !exclusionKeys.has(buildEvaluationExclusionKey(row.soldier_id, row.period)));
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || 0));

function evaluateTrainingInput(payload = {}) {
  const shootingRaw = Number(payload.shooting_score || 0);
  const shootingScore = shootingRaw <= 10 ? clamp(shootingRaw * 10, 0, 100) : clamp(shootingRaw, 0, 100);
  const runningTime = Number(payload.running_time || 0);
  const runningScore = runningTime > 0 ? clamp(100 - (runningTime - 10) * 8, 0, 100) : 0;
  const pushUpCount = Number(payload.push_up_count || 0);
  const pushUpScore = clamp(pushUpCount * 2.5, 0, 100);
  const attendanceScore = clamp(payload.attendance || 0, 0, 100);
  const completionTime = Number(payload.completion_time || 0);
  const completionScore = completionTime > 0 ? clamp(100 - Math.max(0, completionTime - 90) * 0.7, 0, 100) : 0;

  const weightedScore = Number((
    shootingScore * 0.3
    + runningScore * 0.25
    + pushUpScore * 0.2
    + attendanceScore * 0.15
    + completionScore * 0.1
  ).toFixed(2));

  const predictedResult = weightedScore >= 60 ? 'Đạt' : 'Chưa đạt';
  const excellence = weightedScore >= 85;
  const riskLevel = weightedScore < 60 ? 'Cao' : weightedScore < 75 ? 'Trung bình' : 'Thấp';
  const intensityLevel = weightedScore >= 85 ? 'Cao' : weightedScore >= 65 ? 'Trung bình' : 'Thấp';
  const cluster = weightedScore >= 85 ? 'Nhóm xuất sắc' : weightedScore >= 70 ? 'Nhóm ổn định' : weightedScore >= 55 ? 'Nhóm cần nâng cao' : 'Nhóm rủi ro';

  const weakness = [];
  const recommendation = [];
  if (runningScore < 60) {
    weakness.push('Chạy bền');
    recommendation.push('Tăng huấn luyện sức bền 3 buổi/tuần');
  }
  if (pushUpScore < 60) {
    weakness.push('Sức mạnh chống đẩy');
    recommendation.push('Bổ sung bài tập sức mạnh thân trên theo lộ trình tăng dần');
  }
  if (shootingScore < 65) {
    weakness.push('Độ chính xác bắn');
    recommendation.push('Bổ sung bài tập thao tác vũ khí và bắn mục tiêu có kiểm soát');
  }
  if (attendanceScore < 85) {
    weakness.push('Chuyên cần');
    recommendation.push('Tăng tỷ lệ tham gia và theo dõi điểm danh hằng tuần');
  }
  if (completionScore < 60) {
    weakness.push('Tốc độ hoàn thành');
    recommendation.push('Rút ngắn thời gian hoàn thành thông qua bài tập theo nhóm nhỏ');
  }
  if (!recommendation.length) {
    recommendation.push('Duy trì giáo án hiện tại, bổ sung bài tập nâng cao theo chu kỳ 4 tuần');
  }

  return {
    soldier_id: payload.soldier_id || null,
    predicted_result: predictedResult,
    excellent_candidate: excellence,
    risk_level: riskLevel,
    weakness,
    recommendation,
    intensity_level: intensityLevel,
    cluster,
    score: weightedScore,
    score_breakdown: {
      diem_ban: Number(shootingScore.toFixed(2)),
      diem_chay: Number(runningScore.toFixed(2)),
      diem_chong_day: Number(pushUpScore.toFixed(2)),
      diem_chuyen_can: Number(attendanceScore.toFixed(2)),
      diem_toc_do_hoan_thanh: Number(completionScore.toFixed(2))
    },
    score_explain: `Bắn ${Number(shootingScore.toFixed(1))}, chạy ${Number(runningScore.toFixed(1))}, chống đẩy ${Number(pushUpScore.toFixed(1))}, chuyên cần ${Number(attendanceScore.toFixed(1))}, tốc độ hoàn thành ${Number(completionScore.toFixed(1))}`,
    factors: {
      shooting_score: Number(shootingRaw || 0),
      running_time: Number(runningTime || 0),
      push_up_count: Number(pushUpCount || 0),
      attendance: Number(attendanceScore || 0),
      completion_time: Number(completionTime || 0)
    }
  };
}

function classifyBmi(bmi) {
  if (bmi < 18.5) return 'Thiếu cân';
  if (bmi < 25) return 'Bình thường';
  if (bmi < 30) return 'Thừa cân';
  return 'Béo phì';
}

function detectBmiTrend(currentBmi, previousBmi) {
  if (!previousBmi || Number.isNaN(previousBmi)) return 'Ổn định';
  const delta = Number((currentBmi - previousBmi).toFixed(2));
  if (delta >= 0.6) return 'Tăng';
  if (delta <= -0.6) return 'Giảm';
  return 'Ổn định';
}

function evaluateEquipmentInput(payload = {}) {
  const usageHours = Number(payload.usage_hours || 0);
  const damageCount = Number(payload.damage_count || 0);
  const repairHistory = Number(payload.repair_history || 0);

  const wearScore = usageHours * 0.35 + damageCount * 15 + repairHistory * 12;
  const status = wearScore >= 80 ? 'Rủi ro cao' : wearScore >= 50 ? 'Rủi ro trung bình' : 'Rủi ro thấp';
  const predictedFailureDays = Math.max(3, Math.round(45 - usageHours * 0.12 - damageCount * 4 - repairHistory * 3));
  const action = status === 'Rủi ro cao'
    ? 'Cần bảo trì ngay'
    : status === 'Rủi ro trung bình'
      ? 'Lên lịch bảo trì phòng ngừa'
      : 'Tiếp tục theo dõi';

  return {
    equipment_id: payload.equipment_id || null,
    status,
    predicted_failure_days: predictedFailureDays,
    action,
    risk_level: status === 'Rủi ro cao' ? 'Cao' : status === 'Rủi ro trung bình' ? 'Trung bình' : 'Thấp',
    score: Number(wearScore.toFixed(2))
  };
}

function parseCsvLine(line = '') {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  values.push(current.trim());
  return values;
}

function parseCsvRows(csvData = '') {
  const lines = String(csvData)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    const error = new Error('CSV không hợp lệ hoặc không có dòng dữ liệu');
    error.status = 400;
    throw error;
  }

  const headers = parseCsvLine(lines[0]).map((h) => String(h || '').toLowerCase());
  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = cols[idx] ?? '';
    });
    return row;
  });
}

async function getAIAnalysisFromCsv(payload = {}) {
  const csvData = payload.csv_data || payload.csvData || '';
  if (!String(csvData).trim()) {
    const error = new Error('Thiếu dữ liệu CSV để phân tích AI');
    error.status = 400;
    throw error;
  }

  const rows = parseCsvRows(csvData);
  const pick = (row, keys, fallback = null) => {
    const found = keys.find((key) => row[key] !== undefined && row[key] !== '');
    return found ? row[found] : fallback;
  };

  const featureRecords = rows.map((row, idx) => payloadToTrainingFeature({
    soldier_id: String(pick(row, ['soldier_id', 'ma_quan_nhan', 'id'], `CSV-${idx + 1}`)),
    shooting_score: Number(pick(row, ['shooting_score', 'diem_ban', 'avg_ky_thuat'], 0)) || 0,
    running_time: Number(pick(row, ['running_time', 'thoi_gian_chay'], 0)) || 0,
    push_up_count: Number(pick(row, ['push_up_count', 'so_lan_chong_day'], 0)) || 0,
    attendance: Number(pick(row, ['attendance', 'chuyen_can', 'avg_chuyen_can'], 0)) || 0,
    completion_time: Number(pick(row, ['completion_time', 'thoi_gian_hoan_thanh'], 0)) || 0,
    training_type: pick(row, ['training_type', 'loai_huan_luyen'], 'tactical'),
    unit: pick(row, ['unit', 'don_vi'], 'Không xác định'),
    branch: pick(row, ['branch', 'binh_chung'], null),
    previous_result: pick(row, ['previous_result', 'ket_qua_truoc_do'], null)
  }));

  const aiBatch = await callTrainingAi('/training/predict', { records: featureRecords });
  const aiPredictions = Array.isArray(aiBatch?.predictions) ? aiBatch.predictions : [];
  const aiMap = Object.fromEntries(aiPredictions.map((item) => [String(item?.soldier_id || ''), item]));

  const predictions = rows.map((row, idx) => {
    const soldierId = String(pick(row, ['soldier_id', 'ma_quan_nhan', 'id'], `CSV-${idx + 1}`));
    const aiPred = aiMap[soldierId];

    if (aiPred) {
      return {
        soldier_id: soldierId,
        soldier_name: String(pick(row, ['soldier_name', 'ho_ten', 'ten', 'full_name'], `Quân nhân ${idx + 1}`)),
        unit: String(pick(row, ['unit', 'don_vi'], 'Không xác định')),
        predicted_result: aiPred.predicted_result,
        risk_level: aiPred.predicted_risk,
        pass_probability: aiPred.pass_probability ?? null,
        high_risk_probability: aiPred.high_risk_probability ?? null,
        risk_probabilities: aiPred.risk_probabilities || null,
        weakness: aiPred.weakness || [],
        recommendation: aiPred.recommendation || [],
        intensity_level: aiPred.intensity_level,
        cluster: aiPred.cluster,
        score: aiPred.predicted_score,
        score_explain: aiPred.score_explain,
        feature_impacts: aiPred.feature_impacts || []
      };
    }

    const fallback = evaluateTrainingInput({
      soldier_id: soldierId,
      shooting_score: Number(pick(row, ['shooting_score', 'diem_ban', 'avg_ky_thuat'], 0)) || 0,
      running_time: Number(pick(row, ['running_time', 'thoi_gian_chay'], 0)) || 0,
      push_up_count: Number(pick(row, ['push_up_count', 'so_lan_chong_day'], 0)) || 0,
      attendance: Number(pick(row, ['attendance', 'chuyen_can', 'avg_chuyen_can'], 0)) || 0,
      completion_time: Number(pick(row, ['completion_time', 'thoi_gian_hoan_thanh'], 0)) || 0
    });

    return {
      soldier_id: fallback.soldier_id,
      soldier_name: String(pick(row, ['soldier_name', 'ho_ten', 'ten', 'full_name'], `Quân nhân ${idx + 1}`)),
      unit: String(pick(row, ['unit', 'don_vi'], 'Không xác định')),
      predicted_result: fallback.predicted_result,
      risk_level: fallback.risk_level,
        pass_probability: null,
        high_risk_probability: null,
        risk_probabilities: null,
      weakness: fallback.weakness,
      recommendation: fallback.recommendation,
      intensity_level: fallback.intensity_level,
      cluster: fallback.cluster,
      score: fallback.score,
        score_explain: fallback.score_explain,
        feature_impacts: []
    };
  });

  const tri = predictions.length
    ? Number((predictions.reduce((sum, row) => sum + Number(row.score || 0), 0) / predictions.length).toFixed(2))
    : 0;

  const classificationBreakdown = predictions.reduce((acc, row) => {
    const score = Number(row.score || 0);
    const key = score >= 85 ? 'xuat_sac' : score >= 70 ? 'tot' : score >= 60 ? 'dat' : 'can_cai_thien';
    acc[key] += 1;
    return acc;
  }, { xuat_sac: 0, tot: 0, dat: 0, can_cai_thien: 0 });

  const clusterSummary = predictions.reduce((acc, row) => {
    const key = row.cluster || 'Khác';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return {
    source: 'csv',
    period: payload.period || new Date().toISOString().slice(0, 7),
    unit_filter: null,
    branch_filter: null,
    tri,
    classification_breakdown: classificationBreakdown,
    alerts: [],
    recommendations: [],
    predictions,
    cluster_summary: clusterSummary,
    health_monitoring: {
      total_soldiers: 0,
      records: [],
      alerts: []
    },
    equipment_ai: {
      summary: { total: 0, high_risk: 0, medium_risk: 0, low_risk: 0 },
      predictions: []
    },
    unit_analysis: [],
    total_evaluated: predictions.length,
    du_lieu_tieng_viet: {
      bo_loc: {
        ky: payload.period || new Date().toISOString().slice(0, 7),
        don_vi: null,
        binh_chung: null
      },
      tong_quan: {
        chi_so_tri: tri,
        tong_quan_nhan_danh_gia: predictions.length
      },
      canh_bao: [],
      de_xuat: [],
      du_doan_huan_luyen: predictions.map((row) => ({
        ma_quan_nhan: row.soldier_id,
        ho_ten: row.soldier_name,
        don_vi: row.unit,
        nguon_du_doan: row.prediction_source,
        do_tin_cay: row.confidence_score,
        ket_qua_du_doan: row.predicted_result,
        muc_rui_ro: row.risk_level,
        xu_huong_diem: row.trend_score,
        so_buoi_vang: row.absent_sessions,
        chi_so_bmi: row.bmi,
        diem_yeu: row.weakness,
        khuyen_nghi: row.recommendation,
        muc_cuong_do: row.intensity_level,
        cum_hieu_suat: row.cluster,
        diem_tong_hop: row.score,
        giai_thich_diem: row.score_explain,
        xac_suat_dat: row.pass_probability,
        xac_suat_rui_ro_cao: row.high_risk_probability,
        dac_trung_anh_huong: row.feature_impacts
      })),
      suc_khoe_bmi: {
        tong_quan_nhan: 0,
        canh_bao: [],
        chi_tiet: []
      },
      trang_bi_ai: {
        tong_hop: { total: 0, high_risk: 0, medium_risk: 0, low_risk: 0 },
        chi_tiet: []
      }
    }
  };
}

async function analyzeAIPayloads(payload = {}) {
  const trainingInput = payload.training || {};
  const bmiInput = payload.bmi || {};
  const equipmentInput = payload.equipment || {};

  const height = Number(bmiInput.height || 0);
  const weight = Number(bmiInput.weight || 0);
  const bmi = height > 0 ? Number((weight / (height * height)).toFixed(2)) : Number(bmiInput.bmi || 0);
  const status = classifyBmi(bmi);
  let previousBmi = null;
  if (bmiInput.soldier_id) {
    const latest = await prisma.fitnessRecord.findMany({
      where: { soldier_id: String(bmiInput.soldier_id) },
      orderBy: { created_at: 'desc' },
      take: 1
    });
    previousBmi = latest[0]?.bmi != null ? Number(latest[0].bmi) : null;
  }
  const trend = detectBmiTrend(bmi, previousBmi);
  const bmiRiskLevel = status === 'Béo phì' || status === 'Thiếu cân' ? 'Cao' : status === 'Thừa cân' ? 'Trung bình' : 'Thấp';

  const bmiResult = {
    soldier_id: bmiInput.soldier_id || null,
    bmi,
    status,
    risk_level: bmiRiskLevel,
    trend,
    period_type: bmiInput.period_type || 'month'
  };

  const trainingFeature = payloadToTrainingFeature(trainingInput, bmiResult.bmi || 22);
  const aiPredict = await callTrainingAi('/training/predict', { record: trainingFeature });
  const aiTraining = Array.isArray(aiPredict?.predictions) ? aiPredict.predictions[0] : null;
  const training = aiTraining
    ? {
      soldier_id: trainingFeature.soldier_id,
      predicted_result: aiTraining.predicted_result,
      excellent_candidate: Number(aiTraining.predicted_score || 0) >= 85,
      risk_level: aiTraining.predicted_risk,
      pass_probability: aiTraining.pass_probability ?? null,
      high_risk_probability: aiTraining.high_risk_probability ?? null,
      risk_probabilities: aiTraining.risk_probabilities || null,
      weakness: aiTraining.weakness || [],
      recommendation: aiTraining.recommendation || [],
      intensity_level: aiTraining.intensity_level,
      cluster: aiTraining.cluster,
      score: Number(aiTraining.predicted_score || 0),
      feature_impacts: aiTraining.feature_impacts || [],
      score_breakdown: {
        diem_ban: Number(trainingFeature.ky_thuat_recent || 0),
        diem_chay: Number(trainingFeature.the_luc_recent || 0),
        diem_chong_day: Number(trainingFeature.the_luc_recent || 0),
        diem_chuyen_can: Number(trainingFeature.chuyen_can || 0),
        diem_toc_do_hoan_thanh: Number(trainingFeature.completion_time || 0)
      },
      score_explain: aiTraining.score_explain || 'Điểm dự báo bởi mô hình XGBoost kết hợp lớp rules.'
    }
    : evaluateTrainingInput(trainingInput);

  const equipment = evaluateEquipmentInput(equipmentInput);

  const result = {
    training,
    bmi: bmiResult,
    equipment
  };

  return {
    ...result,
    du_lieu_tieng_viet: {
      huan_luyen: {
        ma_quan_nhan: training.soldier_id,
        ket_qua_du_doan: training.predicted_result,
        la_ung_vien_xuat_sac: training.excellent_candidate,
        muc_rui_ro: training.risk_level,
        diem_yeu: training.weakness,
        khuyen_nghi: training.recommendation,
        muc_cuong_do: training.intensity_level,
        cum_hieu_suat: training.cluster,
        diem_tong_hop: training.score,
        xac_suat_dat: training.pass_probability,
        xac_suat_rui_ro_cao: training.high_risk_probability,
        dac_trung_anh_huong: training.feature_impacts,
        giai_thich_diem: training.score_explain,
        thanh_phan_diem: training.score_breakdown
      },
      suc_khoe_bmi: {
        ma_quan_nhan: bmiResult.soldier_id,
        bmi: bmiResult.bmi,
        phan_loai: bmiResult.status,
        muc_rui_ro: bmiResult.risk_level,
        xu_huong: bmiResult.trend,
        ky_theo_doi: bmiResult.period_type
      },
      trang_bi: {
        ma_trang_bi: equipment.equipment_id,
        trang_thai: equipment.status,
        so_ngay_du_bao_hong: equipment.predicted_failure_days,
        hanh_dong: equipment.action,
        muc_rui_ro: equipment.risk_level,
        diem_danh_gia: equipment.score
      }
    }
  };
}

async function listAISimulationHistory(query = {}, actor = null) {
  const limit = Math.max(1, Math.min(200, Number(query.limit || 50)));
  const soldierIdFilter = String(query.soldier_id || '').trim();
  const soldierFilterKey = normalizeHistoryText(soldierIdFilter);
  const unitFilter = String(query.unit || '').trim();
  const unitFilterKeyRaw = normalizeHistoryText(unitFilter);
  const unitFilterKey = isAllUnitsFilter(unitFilterKeyRaw) ? '' : unitFilterKeyRaw;
  const actorIdFilter = String(query.actor_id || '').trim();
  const actorUnitKey = normalizeHistoryText(actor?.unit || '');
  const store = await readAiSimulationHistoryStore();
  const values = Array.isArray(store.history) ? store.history : [];
  const isPrivileged = isPrivilegedSimulationHistoryRole(actor?.role);
  const permissionScopeUnitKey = isPrivileged ? '' : actorUnitKey;
  const selectedUnitKey = unitFilterKey;

  const matchesUnitKey = (item, expectedUnitKey) => {
    if (!expectedUnitKey) return true;
    const scopeUnitKey = normalizeHistoryText(item?.scope_unit || '');
    const itemUnitKey = normalizeHistoryText(item?.unit || '');
    const actorUnitSavedKey = normalizeHistoryText(item?.actor_unit || '');
    return scopeUnitKey === expectedUnitKey
      || itemUnitKey === expectedUnitKey
      || actorUnitSavedKey === expectedUnitKey;
  };

  const filtered = values
    .filter((item) => {
      if (!soldierFilterKey) return true;
      const soldierIdKey = normalizeHistoryText(item?.soldier_id || '');
      const soldierCodeKey = normalizeHistoryText(item?.soldier_code || '');
      const soldierNameKey = normalizeHistoryText(item?.soldier_name || '');
      return soldierIdKey === soldierFilterKey
        || soldierCodeKey === soldierFilterKey
        || soldierNameKey.includes(soldierFilterKey);
    })
    .filter((item) => (actorIdFilter ? item.actor_id === actorIdFilter : true))
    .filter((item) => {
      if (!matchesUnitKey(item, permissionScopeUnitKey)) return false;
      if (!matchesUnitKey(item, selectedUnitKey)) return false;
      return true;
    })
    .sort((a, b) => new Date(b.created_at || b.saved_at || 0).getTime() - new Date(a.created_at || a.saved_at || 0).getTime());

  return {
    items: filtered.slice(0, limit),
    total: filtered.length,
    persisted: true,
    source: 'backend-system-config',
    store_updated_at: store.updated_at || null,
    filters: {
      unit: selectedUnitKey || null,
      scope_unit: permissionScopeUnitKey || null,
      selected_unit_label: unitFilter || null,
      scope_unit_label: permissionScopeUnitKey ? String(actor?.unit || '').trim() || null : null,
      soldier_id: soldierIdFilter || null,
      actor_id: actorIdFilter || null
    }
  };
}

async function saveAISimulationHistory(payload = {}, actor = null) {
  const nowIso = new Date().toISOString();
  const soldierId = String(payload.soldier_id || '').trim() || null;
  const soldier = soldierId
    ? await prisma.soldier.findUnique({ where: { soldier_id: soldierId }, select: { full_name: true, unit: true, service_number: true } })
    : null;
  const actorUnit = String(actor?.unit || '').trim() || null;
  const soldierUnit = String(soldier?.unit || '').trim() || null;
  const payloadUnit = String(payload.unit || '').trim() || null;
  const effectiveScopeUnit = actorUnit || payloadUnit || soldierUnit || null;

  const item = {
    id: String(payload.id || uuid()),
    created_at: payload.created_at || nowIso,
    saved_at: nowIso,
    save_status: 'saved',
    soldier_id: soldierId,
    soldier_code: String(payload.soldier_code || soldier?.service_number || '').trim() || null,
    soldier_name: payload.soldier_name || soldier?.full_name || null,
    unit: payloadUnit || soldierUnit || actorUnit || null,
    scope_unit: effectiveScopeUnit,
    training_result: payload.training_result || '--',
    risk_level: payload.risk_level || '--',
    bmi: payload.bmi ?? '--',
    equipment_status: payload.equipment_status || '--',
    note: String(payload.note || '').trim() || null,
    source_data: String(payload.source_data || payload.data_source || 'mo-phong-thu-cong').trim(),
    is_temporary: Boolean(payload.is_temporary),
    input_snapshot: payload.input_snapshot && typeof payload.input_snapshot === 'object' ? payload.input_snapshot : null,
    prediction_summary: payload.prediction_summary && typeof payload.prediction_summary === 'object' ? payload.prediction_summary : null,
    actor_id: actor?.user_id || null,
    actor_name: actor?.full_name || null,
    actor_unit: actorUnit,
    actor_role: actor?.role || null
  };

  const store = await readAiSimulationHistoryStore();
  const merged = [item, ...(Array.isArray(store.history) ? store.history : [])].slice(0, 2000);
  const nextStore = await writeAiSimulationHistoryStore({
    ...store,
    history: merged,
    updated_at: nowIso,
    meta: {
      ...(store.meta || {}),
      last_saved_by: actor?.full_name || actor?.user_id || null,
      last_saved_role: actor?.role || null
    }
  });

  return {
    saved: true,
    persisted: true,
    item,
    total: nextStore.history.length,
    source: 'backend-system-config'
  };
}

async function deleteAISimulationHistory(query = {}, actor = null) {
  const historyId = String(query.id || '').trim();
  const clearAll = String(query.clear_all || '').trim() === '1';

  const store = await readAiSimulationHistoryStore();
  const values = Array.isArray(store.history) ? store.history : [];

  if (!values.length) {
    return { deleted: 0, remaining: 0 };
  }

  const isPrivileged = isPrivilegedSimulationHistoryRole(actor?.role);
  const actorUnitKey = normalizeHistoryText(actor?.unit || '');
  const scoped = isPrivileged
    ? values
    : values.filter((item) => {
      if (!actorUnitKey) return true;
      const scopeUnitKey = normalizeHistoryText(item?.scope_unit || '');
      const itemUnitKey = normalizeHistoryText(item?.unit || '');
      const actorUnitSavedKey = normalizeHistoryText(item?.actor_unit || '');
      return scopeUnitKey === actorUnitKey
        || itemUnitKey === actorUnitKey
        || actorUnitSavedKey === actorUnitKey;
    });

  let next;
  let deleted;

  if (clearAll) {
    const ids = new Set(scoped.map((item) => String(item.id)));
    next = values.filter((item) => !ids.has(String(item.id)));
    deleted = ids.size;
  } else if (historyId) {
    const canDelete = scoped.some((item) => String(item.id) === historyId);
    next = canDelete ? values.filter((item) => String(item.id) !== historyId) : values;
    deleted = canDelete ? 1 : 0;
  } else {
    const error = new Error('Thiếu id hoặc clear_all=1 để xóa lịch sử');
    error.status = 400;
    throw error;
  }

  await writeAiSimulationHistoryStore({
    ...store,
    history: next,
    updated_at: new Date().toISOString(),
    meta: {
      ...(store.meta || {}),
      last_deleted_by: actor?.full_name || actor?.user_id || null,
      last_deleted_role: actor?.role || null
    }
  });

  return {
    deleted,
    remaining: next.length
  };
}

function normalizeHistoryText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function isAllUnitsFilter(value) {
  const normalized = normalizeHistoryText(value);
  return normalized === ''
    || normalized === 'tat ca don vi'
    || normalized === 'tat-ca-don-vi'
    || normalized === 'all'
    || normalized === '__all__'
    || normalized === '*';
}

function isPrivilegedSimulationHistoryRole(role) {
  const normalized = normalizeHistoryText(role);
  return normalized === 'commander'
    || normalized === 'chi huy'
    || normalized === 'chi_huy'
    || normalized === 'admin'
    || normalized === 'administrator'
    || normalized === 'system admin'
    || normalized === 'system_admin';
}

async function readAiSimulationHistoryStore() {
  const row = await prisma.systemConfig.findUnique({
    where: { key: AI_SIMULATION_HISTORY_KEY }
  });

  const value = row?.value;
  if (Array.isArray(value)) {
    return {
      version: 1,
      updated_at: row?.updated_at ? new Date(row.updated_at).toISOString() : null,
      meta: {},
      history: value
    };
  }

  if (value && typeof value === 'object') {
    return {
      version: Number(value.version || 1),
      updated_at: value.updated_at || (row?.updated_at ? new Date(row.updated_at).toISOString() : null),
      meta: value.meta && typeof value.meta === 'object' ? value.meta : {},
      history: Array.isArray(value.history) ? value.history : []
    };
  }

  return {
    version: 1,
    updated_at: row?.updated_at ? new Date(row.updated_at).toISOString() : null,
    meta: {},
    history: []
  };
}

async function writeAiSimulationHistoryStore(store = {}) {
  const normalized = {
    version: 1,
    updated_at: store.updated_at || new Date().toISOString(),
    meta: store.meta && typeof store.meta === 'object' ? store.meta : {},
    history: Array.isArray(store.history) ? store.history.slice(0, 2000) : []
  };

  await prisma.systemConfig.upsert({
    where: { key: AI_SIMULATION_HISTORY_KEY },
    update: {
      value: normalized,
      description: 'Lưu lịch sử mô phỏng AI huấn luyện'
    },
    create: {
      key: AI_SIMULATION_HISTORY_KEY,
      value: normalized,
      description: 'Lưu lịch sử mô phỏng AI huấn luyện'
    }
  });

  return normalized;
}

function normalizeAiWorkflowStatus(status, fallback = 'new') {
  const candidate = String(status || '').trim().toLowerCase();
  if (AI_WORKFLOW_STATUSES.has(candidate)) return candidate;
  return fallback;
}

function buildAiActorMeta(actor = null) {
  if (!actor) return null;
  return {
    user_id: actor.user_id || null,
    full_name: actor.full_name || null,
    role: actor.role || null,
    unit: actor.unit || null
  };
}

function buildAiWorkflowStatusSummary(items = []) {
  const summary = {
    new: 0,
    reviewing: 0,
    implemented: 0,
    resolved: 0,
    dismissed: 0
  };
  items.forEach((item) => {
    const key = normalizeAiWorkflowStatus(item?.status, 'new');
    summary[key] = (summary[key] || 0) + 1;
  });
  return summary;
}

async function readAiWorkflowStore() {
  const row = await prisma.systemConfig.findUnique({
    where: { key: AI_WORKFLOW_ITEMS_KEY }
  });

  const value = row?.value;
  const items = value && typeof value === 'object' && !Array.isArray(value) && value.items && typeof value.items === 'object'
    ? value.items
    : {};
  const history = value && typeof value === 'object' && !Array.isArray(value) && Array.isArray(value.history)
    ? value.history
    : [];

  return {
    version: 1,
    items,
    history
  };
}

async function writeAiWorkflowStore(store = {}) {
  const normalized = {
    version: 1,
    items: store.items && typeof store.items === 'object' ? store.items : {},
    history: Array.isArray(store.history) ? store.history.slice(0, 2000) : []
  };

  await prisma.systemConfig.upsert({
    where: { key: AI_WORKFLOW_ITEMS_KEY },
    update: {
      value: normalized,
      description: 'Lưu vòng đời xử lý cảnh báo và đề xuất AI huấn luyện'
    },
    create: {
      key: AI_WORKFLOW_ITEMS_KEY,
      value: normalized,
      description: 'Lưu vòng đời xử lý cảnh báo và đề xuất AI huấn luyện'
    }
  });

  return normalized;
}

function buildAiWorkflowItemFromSnapshot(snapshot = {}, nowIso = new Date().toISOString()) {
  return {
    item_id: snapshot.item_id,
    item_kind: snapshot.item_kind,
    item_type: snapshot.type || null,
    period: snapshot.period || null,
    soldier_id: snapshot.soldier_id || null,
    soldier_name: snapshot.soldier_name || null,
    unit: snapshot.unit || null,
    severity: snapshot.severity || null,
    message: snapshot.message || null,
    source_origin: snapshot.source_origin || null,
    source_session_id: snapshot.source_session_id || null,
    source_session_title: snapshot.source_session_title || null,
    source_session_date: snapshot.source_session_date || null,
    source_program_id: snapshot.source_program_id || null,
    source_program_title: snapshot.source_program_title || null,
    source_scores: snapshot.source_scores || null,
    source_low_metrics: Array.isArray(snapshot.source_low_metrics) ? snapshot.source_low_metrics : [],
    source_contributors: Array.isArray(snapshot.source_contributors) ? snapshot.source_contributors : [],
    source_text: snapshot.source_text || null,
    created_at: nowIso,
    created_by: snapshot.created_by || 'ai-engine',
    status: 'new',
    updated_at: nowIso,
    handled_by: null,
    handled_at: null,
    reviewed_by: null,
    reviewed_at: null,
    implemented_by: null,
    implemented_at: null,
    implementation_action: null,
    implementation_links: null,
    resolution_note: null,
    dismissed_by: null,
    dismissed_at: null
  };
}

async function syncAiWorkflowItemsFromAnalysis({ period, alerts = [], recommendations = [] } = {}) {
  const snapshots = [
    ...alerts.map((item) => ({ ...item, item_kind: 'alert', period })),
    ...recommendations.map((item) => ({ ...item, item_kind: 'recommendation', period }))
  ].filter((item) => String(item?.item_id || '').trim());

  const store = await readAiWorkflowStore();
  let changed = false;
  const nowIso = new Date().toISOString();

  snapshots.forEach((snapshot) => {
    const itemId = String(snapshot.item_id || '').trim();
    if (!itemId) return;
    const existing = store.items[itemId];
    if (!existing) {
      store.items[itemId] = buildAiWorkflowItemFromSnapshot(snapshot, nowIso);
      changed = true;
      return;
    }

    const nextSourceLowMetrics = Array.isArray(snapshot.source_low_metrics) ? snapshot.source_low_metrics : [];
    const nextSourceContributors = Array.isArray(snapshot.source_contributors) ? snapshot.source_contributors : [];
    const sourceChanged = JSON.stringify(existing.source_scores || null) !== JSON.stringify(snapshot.source_scores || null)
      || JSON.stringify(existing.source_low_metrics || []) !== JSON.stringify(nextSourceLowMetrics)
      || JSON.stringify(existing.source_contributors || []) !== JSON.stringify(nextSourceContributors)
      || String(existing.message || '') !== String(snapshot.message || '')
      || String(existing.severity || '') !== String(snapshot.severity || '')
      || String(existing.source_session_id || '') !== String(snapshot.source_session_id || '')
      || String(existing.source_program_id || '') !== String(snapshot.source_program_id || '');

    if (sourceChanged) {
      store.items[itemId] = {
        ...existing,
        item_kind: snapshot.item_kind || existing.item_kind,
        item_type: snapshot.type || existing.item_type,
        period: snapshot.period || existing.period,
        soldier_id: snapshot.soldier_id || existing.soldier_id,
        soldier_name: snapshot.soldier_name || existing.soldier_name,
        unit: snapshot.unit || existing.unit,
        severity: snapshot.severity || existing.severity,
        message: snapshot.message || existing.message,
        source_origin: snapshot.source_origin || existing.source_origin,
        source_session_id: snapshot.source_session_id || null,
        source_session_title: snapshot.source_session_title || null,
        source_session_date: snapshot.source_session_date || null,
        source_program_id: snapshot.source_program_id || null,
        source_program_title: snapshot.source_program_title || null,
        source_scores: snapshot.source_scores || null,
        source_low_metrics: nextSourceLowMetrics,
        source_contributors: nextSourceContributors,
        source_text: snapshot.source_text || null,
        updated_at: nowIso
      };
      changed = true;
    }
  });

  if (changed) {
    await writeAiWorkflowStore(store);
  }

  return store;
}

function mapAiWorkflowForClient(item = {}) {
  return {
    item_id: item.item_id,
    item_kind: item.item_kind,
    item_type: item.item_type,
    period: item.period,
    status: normalizeAiWorkflowStatus(item.status, 'new'),
    created_at: item.created_at || null,
    created_by: item.created_by || null,
    updated_at: item.updated_at || null,
    handled_by: item.handled_by || null,
    handled_at: item.handled_at || null,
    reviewed_by: item.reviewed_by || null,
    reviewed_at: item.reviewed_at || null,
    implemented_by: item.implemented_by || null,
    implemented_at: item.implemented_at || null,
    implementation_action: item.implementation_action || null,
    implementation_links: item.implementation_links || null,
    resolution_note: item.resolution_note || null,
    dismissed_by: item.dismissed_by || null,
    dismissed_at: item.dismissed_at || null
  };
}

async function listAiWorkflowHistory(query = {}) {
  const periodFilter = String(query.period || '').trim();
  const statusFilter = normalizeAiWorkflowStatus(query.status || '', '');
  const kindFilter = String(query.item_kind || '').trim().toLowerCase();
  const soldierFilter = String(query.soldier_id || '').trim();
  const includeClosed = String(query.include_closed || '').trim() === '1';
  const limit = Math.max(1, Math.min(300, Number(query.limit || 100)));

  const store = await readAiWorkflowStore();
  const items = Object.values(store.items || {})
    .filter((item) => (periodFilter ? String(item.period || '') === periodFilter : true))
    .filter((item) => (kindFilter ? String(item.item_kind || '').toLowerCase() === kindFilter : true))
    .filter((item) => (soldierFilter ? String(item.soldier_id || '') === soldierFilter : true))
    .filter((item) => (statusFilter ? normalizeAiWorkflowStatus(item.status, 'new') === statusFilter : true))
    .filter((item) => (includeClosed ? true : !AI_WORKFLOW_CLOSED_STATUSES.has(normalizeAiWorkflowStatus(item.status, 'new'))))
    .sort((a, b) => String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || '')))
    .slice(0, limit)
    .map((item) => ({
      ...item,
      workflow: mapAiWorkflowForClient(item)
    }));

  const history = (store.history || [])
    .filter((entry) => (periodFilter ? String(entry.period || '') === periodFilter : true))
    .filter((entry) => (kindFilter ? String(entry.item_kind || '').toLowerCase() === kindFilter : true))
    .filter((entry) => (soldierFilter ? String(entry.soldier_id || '') === soldierFilter : true))
    .slice(0, limit);

  return {
    items,
    history,
    summary: buildAiWorkflowStatusSummary(items.map((item) => item.workflow || item))
  };
}

async function updateAiWorkflowItem(payload = {}, actor = null) {
  const itemId = String(payload.item_id || '').trim();
  if (!itemId) {
    const error = new Error('Thiếu item_id để cập nhật workflow AI');
    error.status = 400;
    throw error;
  }

  const nextStatus = normalizeAiWorkflowStatus(payload.status || payload.action, '');
  if (!nextStatus || !AI_WORKFLOW_STATUSES.has(nextStatus)) {
    const error = new Error('Trạng thái workflow AI không hợp lệ');
    error.status = 400;
    throw error;
  }

  const actorMeta = buildAiActorMeta(actor);
  const nowIso = new Date().toISOString();
  const store = await readAiWorkflowStore();
  const snapshot = payload.source_snapshot && typeof payload.source_snapshot === 'object' ? payload.source_snapshot : {};

  const existing = store.items[itemId] || buildAiWorkflowItemFromSnapshot({
    item_id: itemId,
    item_kind: String(payload.item_kind || snapshot.item_kind || 'alert').trim().toLowerCase() || 'alert',
    type: payload.type || snapshot.type || null,
    period: payload.period || snapshot.period || null,
    soldier_id: payload.soldier_id || snapshot.soldier_id || null,
    soldier_name: payload.soldier_name || snapshot.soldier_name || null,
    unit: payload.unit || snapshot.unit || null,
    severity: payload.severity || snapshot.severity || null,
    message: payload.message || snapshot.message || null,
    source_origin: payload.source_origin || snapshot.source_origin || null,
    source_session_id: payload.source_session_id || snapshot.source_session_id || null,
    source_session_title: payload.source_session_title || snapshot.source_session_title || null,
    source_session_date: payload.source_session_date || snapshot.source_session_date || null,
    source_program_id: payload.source_program_id || snapshot.source_program_id || null,
    source_program_title: payload.source_program_title || snapshot.source_program_title || null,
    source_scores: payload.source_scores || snapshot.source_scores || null,
    source_low_metrics: payload.source_low_metrics || snapshot.source_low_metrics || [],
    source_contributors: payload.source_contributors || snapshot.source_contributors || [],
    source_text: payload.source_text || snapshot.source_text || null,
    created_by: actorMeta || 'manual'
  }, nowIso);

  const previousStatus = normalizeAiWorkflowStatus(existing.status, 'new');
  const implementationAction = String(payload.implementation_action || '').trim() || null;
  const resolutionNote = String(payload.resolution_note || payload.note || '').trim() || null;
  const implementationLinks = {
    session_id: String(payload.linked_session_id || '').trim() || null,
    assignment_id: String(payload.linked_assignment_id || '').trim() || null,
    plan_ref: String(payload.linked_plan_ref || '').trim() || null
  };

  const nextItem = {
    ...existing,
    status: nextStatus,
    updated_at: nowIso
  };

  if (nextStatus === 'reviewing') {
    nextItem.reviewed_by = actorMeta;
    nextItem.reviewed_at = nowIso;
  }

  if (nextStatus === 'implemented') {
    nextItem.implemented_by = actorMeta;
    nextItem.implemented_at = nowIso;
    nextItem.implementation_action = implementationAction;
    nextItem.implementation_links = Object.values(implementationLinks).some(Boolean) ? implementationLinks : null;
  }

  if (nextStatus === 'resolved') {
    nextItem.handled_by = actorMeta;
    nextItem.handled_at = nowIso;
    nextItem.resolution_note = resolutionNote;
  }

  if (nextStatus === 'dismissed') {
    nextItem.dismissed_by = actorMeta;
    nextItem.dismissed_at = nowIso;
    nextItem.resolution_note = resolutionNote;
  }

  store.items[itemId] = nextItem;

  const historyEntry = {
    id: uuid(),
    item_id: itemId,
    item_kind: nextItem.item_kind || String(payload.item_kind || '').trim().toLowerCase() || null,
    item_type: nextItem.item_type || null,
    period: nextItem.period || null,
    soldier_id: nextItem.soldier_id || null,
    soldier_name: nextItem.soldier_name || null,
    previous_status: previousStatus,
    next_status: nextStatus,
    action: String(payload.action || nextStatus),
    acted_at: nowIso,
    actor: actorMeta,
    implementation_action: implementationAction,
    implementation_links: Object.values(implementationLinks).some(Boolean) ? implementationLinks : null,
    resolution_note: resolutionNote
  };

  store.history = [historyEntry, ...(Array.isArray(store.history) ? store.history : [])].slice(0, 2000);
  await writeAiWorkflowStore(store);

  if (actorMeta?.user_id) {
    await recordAudit({
      actorId: actorMeta.user_id,
      actorRole: actorMeta.role,
      action: `training.ai.workflow.${nextStatus}`,
      target: itemId,
      detail: `Cập nhật trạng thái AI workflow: ${previousStatus} -> ${nextStatus}`
    });
  }

  return {
    item: {
      ...nextItem,
      workflow: mapAiWorkflowForClient(nextItem)
    },
    history_entry: historyEntry
  };
}

// ============================================
// AI ANALYSIS (Rule-Based)
// ============================================
async function getAIAnalysis(filters = {}) {
  const period = filters.period || new Date().toISOString().slice(0, 7);
  const unitFilter = String(filters.unit || '').trim();
  const branchFilter = String(filters.branch || '').trim();
  const soldierWhere = {
    status: 'active',
    ...(unitFilter ? { unit: unitFilter } : {}),
    ...(branchFilter ? { branch: branchFilter } : {})
  };
  const soldiers = await prisma.soldier.findMany({
    where: soldierWhere,
    select: { soldier_id: true, full_name: true, rank: true, unit: true, branch: true }
  });
  const soldierIds = soldiers.map((s) => s.soldier_id);
  const evaluations = soldierIds.length
    ? await getEvaluationHistory({ period }).then((rows) => rows.filter((row) => soldierIds.includes(row.soldier_id)))
    : [];
  const soldierMap = Object.fromEntries(soldiers.map(s => [s.soldier_id, s]));

  const alerts = [];
  const recommendations = [];
  let totalTri = 0;
  let triCount = 0;
  const classificationBreakdown = { xuat_sac: 0, tot: 0, dat: 0, can_cai_thien: 0 };
  const predictions = [];

  const periods3 = recentPeriods(period, 3);
  const prevPeriod = periods3[1];
  const prevEvals = prevPeriod ? await getEvaluationHistory({ period: prevPeriod }) : [];
  const prevMap = Object.fromEntries(prevEvals.map(e => [e.soldier_id, e]));

  const history3Rows = soldierIds.length
    ? await prisma.evaluationHistory.findMany({
      where: {
        soldier_id: { in: soldierIds },
        period: { in: periods3 }
      },
      select: {
        soldier_id: true,
        period: true,
        avg_total: true,
        classification: true
      }
    })
    : [];
  const history3Map = history3Rows.reduce((acc, row) => {
    if (!acc[row.soldier_id]) acc[row.soldier_id] = [];
    acc[row.soldier_id].push(row);
    return acc;
  }, {});
  Object.values(history3Map).forEach((rows) => rows.sort((a, b) => String(a.period).localeCompare(String(b.period))));

  const [periodYear, periodMonth] = period.split('-').map(Number);
  const periodStart = `${periodYear}-${String(periodMonth).padStart(2, '0')}-01`;
  const periodEnd = `${periodYear}-${String(periodMonth).padStart(2, '0')}-31`;

  const [fitnessRows, periodResults, periodAssignments, absenceRecentRows] = soldierIds.length
    ? await Promise.all([
      prisma.fitnessRecord.findMany({
        where: { soldier_id: { in: soldierIds } },
        orderBy: { created_at: 'desc' },
        select: { soldier_id: true, bmi: true, created_at: true }
      }),
      prisma.trainingResult.findMany({
        where: {
          soldier_id: { in: soldierIds },
          session: { date: { gte: periodStart, lte: periodEnd } }
        },
        select: {
          soldier_id: true,
          result_id: true,
          ky_thuat: true,
          the_luc: true,
          ky_luat: true,
          chuyen_can: true,
          total_score: true,
          session: {
            select: {
              session_id: true,
              title: true,
              date: true,
              program_id: true,
              training_type: true,
              duration: true
            }
          }
        }
      }),
      prisma.trainingAssignment.findMany({
        where: { soldier_id: { in: soldierIds }, assigned_at: { startsWith: period } },
        select: { soldier_id: true }
      }),
      prisma.trainingResult.findMany({
        where: {
          soldier_id: { in: soldierIds }
        },
        select: {
          soldier_id: true,
          present: true,
          session: { select: { date: true } }
        },
        orderBy: [
          { session: { date: 'desc' } }
        ]
      })
    ])
    : [[], [], [], []];

  const bmiLatestMap = new Map();
  fitnessRows.forEach((row) => {
    if (!row?.soldier_id || row.bmi == null) return;
    if (!bmiLatestMap.has(row.soldier_id)) {
      bmiLatestMap.set(row.soldier_id, Number(row.bmi));
    }
  });

  const assignmentCountMap = periodAssignments.reduce((acc, row) => {
    acc[row.soldier_id] = (acc[row.soldier_id] || 0) + 1;
    return acc;
  }, {});

  const sessionFeatureMap = periodResults.reduce((acc, row) => {
    const id = row.soldier_id;
    if (!acc[id]) {
      acc[id] = { durationSum: 0, durationCount: 0, typeCounts: {}, total: 0 };
    }
    const duration = Number(row?.session?.duration || 0);
    if (duration > 0) {
      acc[id].durationSum += duration;
      acc[id].durationCount += 1;
    }
    const type = String(row?.session?.training_type || 'tactical');
    acc[id].typeCounts[type] = (acc[id].typeCounts[type] || 0) + 1;
    acc[id].total += 1;
    return acc;
  }, {});

  const periodProgramIds = Array.from(new Set(periodResults
    .map((row) => String(row?.session?.program_id || '').trim())
    .filter(Boolean)));

  const programRows = periodProgramIds.length
    ? await prisma.trainingProgram.findMany({
      where: { program_id: { in: periodProgramIds } },
      select: { program_id: true, title: true }
    })
    : [];
  const programTitleById = new Map(programRows.map((row) => [String(row.program_id), row.title]));

  const resultRowsBySoldier = periodResults.reduce((acc, row) => {
    const soldierId = String(row?.soldier_id || '').trim();
    if (!soldierId) return acc;
    if (!acc[soldierId]) acc[soldierId] = [];
    acc[soldierId].push(row);
    return acc;
  }, {});

  Object.values(resultRowsBySoldier).forEach((rows) => {
    rows.sort((a, b) => String(b?.session?.date || '').localeCompare(String(a?.session?.date || '')));
  });

  const scoreThreshold = 60;
  const metricRules = [
    { key: 'ky_thuat', label: 'Kỹ thuật' },
    { key: 'the_luc', label: 'Thể lực' },
    { key: 'ky_luat', label: 'Kỷ luật' },
    { key: 'chuyen_can', label: 'Chuyên cần' }
  ];

  const collectLowMetricsFromResult = (resultRow) => {
    return metricRules
      .map((rule) => {
        const value = resultRow?.[rule.key];
        if (value == null || value === '') return null;
        const numeric = Number(value);
        if (!Number.isFinite(numeric) || numeric > scoreThreshold) return null;
        return {
          key: rule.key,
          label: rule.label,
          value: Number(numeric.toFixed(2))
        };
      })
      .filter(Boolean);
  };

  const sourceBySoldier = new Map();
  soldierIds.forEach((soldierId) => {
    const rows = resultRowsBySoldier[soldierId] || [];
    if (!rows.length) {
      sourceBySoldier.set(soldierId, {
        source_origin: 'monthly_aggregate',
        source_session_id: null,
        source_session_title: null,
        source_session_date: null,
        source_program_id: null,
        source_program_title: null,
        source_scores: null,
        source_low_metrics: [],
        source_contributors: [],
        source_text: 'Nguồn: Tổng hợp theo tháng (không có buổi HL cụ thể trong kỳ)'
      });
      return;
    }

    const contributorRows = rows
      .map((row) => {
        const lowMetrics = collectLowMetricsFromResult(row);
        const totalScore = Number(row?.total_score);
        return {
          session_id: row?.session?.session_id || null,
          session_title: row?.session?.title || null,
          session_date: row?.session?.date || null,
          program_id: row?.session?.program_id || null,
          program_title: row?.session?.program_id ? (programTitleById.get(String(row.session.program_id)) || null) : null,
          total_score: Number.isFinite(totalScore) ? Number(totalScore.toFixed(2)) : null,
          score_detail: {
            ky_thuat: row?.ky_thuat == null ? null : Number(row.ky_thuat),
            the_luc: row?.the_luc == null ? null : Number(row.the_luc),
            ky_luat: row?.ky_luat == null ? null : Number(row.ky_luat),
            chuyen_can: row?.chuyen_can == null ? null : Number(row.chuyen_can)
          },
          low_metrics: lowMetrics
        };
      })
      .sort((a, b) => {
        const aLow = Array.isArray(a.low_metrics) ? a.low_metrics.length : 0;
        const bLow = Array.isArray(b.low_metrics) ? b.low_metrics.length : 0;
        if (bLow !== aLow) return bLow - aLow;
        const aScore = Number.isFinite(Number(a.total_score)) ? Number(a.total_score) : Number.POSITIVE_INFINITY;
        const bScore = Number.isFinite(Number(b.total_score)) ? Number(b.total_score) : Number.POSITIVE_INFINITY;
        if (aScore !== bScore) return aScore - bScore;
        return String(b.session_date || '').localeCompare(String(a.session_date || ''));
      })
      .slice(0, 3);

    const primary = contributorRows[0] || null;
    const lowMetrics = Array.isArray(primary?.low_metrics) ? primary.low_metrics : [];
    const sourceScores = primary
      ? {
        ky_thuat: primary.score_detail?.ky_thuat ?? null,
        the_luc: primary.score_detail?.the_luc ?? null,
        ky_luat: primary.score_detail?.ky_luat ?? null,
        chuyen_can: primary.score_detail?.chuyen_can ?? null,
        total_score: primary.total_score
      }
      : null;

    const sourceTextParts = [];
    if (primary?.session_title || primary?.session_date) {
      sourceTextParts.push(`Nguồn: ${primary?.session_title || 'Buổi HL'}${primary?.session_date ? ` - ${primary.session_date}` : ''}`);
    }
    if (primary?.program_title) {
      sourceTextParts.push(`Chương trình: ${primary.program_title}`);
    }
    if (lowMetrics.length) {
      sourceTextParts.push(`Điểm thấp: ${lowMetrics.map((item) => `${item.label} ${item.value}`).join(', ')}`);
    }

    sourceBySoldier.set(soldierId, {
      source_origin: 'training_result_session',
      source_session_id: primary?.session_id || null,
      source_session_title: primary?.session_title || null,
      source_session_date: primary?.session_date || null,
      source_program_id: primary?.program_id || null,
      source_program_title: primary?.program_title || null,
      source_scores: sourceScores,
      source_low_metrics: lowMetrics,
      source_contributors: contributorRows,
      source_text: sourceTextParts.join(' | ') || 'Nguồn: Tổng hợp theo tháng'
    });
  });

  const buildAiItemId = (kind, type, soldierId, fallbackKey = 'general') => {
    const scopedSoldier = String(soldierId || fallbackKey || 'general').trim() || 'general';
    const scopedType = String(type || 'general').trim() || 'general';
    return `${kind}:${scopedType}:${period}:${scopedSoldier}`;
  };

  const attachSource = (soldierId) => {
    if (!soldierId) {
      return {
        source_origin: 'monthly_aggregate',
        source_session_id: null,
        source_session_title: null,
        source_session_date: null,
        source_program_id: null,
        source_program_title: null,
        source_scores: null,
        source_low_metrics: [],
        source_contributors: [],
        source_text: 'Nguồn: Tổng hợp theo tháng'
      };
    }
    return sourceBySoldier.get(soldierId) || {
      source_origin: 'monthly_aggregate',
      source_session_id: null,
      source_session_title: null,
      source_session_date: null,
      source_program_id: null,
      source_program_title: null,
      source_scores: null,
      source_low_metrics: [],
      source_contributors: [],
      source_text: 'Nguồn: Tổng hợp theo tháng'
    };
  };

  const absenceRecentMap = absenceRecentRows.reduce((acc, row) => {
    const id = row.soldier_id;
    if (!acc[id]) acc[id] = [];
    if (acc[id].length < 12) acc[id].push(row);
    return acc;
  }, {});

  const aiFeatureRecords = evaluations.map((ev) => {
    const soldier = soldierMap[ev.soldier_id];
    const prev = prevMap[ev.soldier_id] || null;
    const stats = sessionFeatureMap[ev.soldier_id] || { durationSum: 0, durationCount: 0, typeCounts: {}, total: 0 };
    const topTrainingType = Object.entries(stats.typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'tactical';
    const avgCompletionTime = stats.durationCount > 0 ? stats.durationSum / stats.durationCount : 120;
    const typeRatio = stats.total > 0 ? safeDivision(stats.typeCounts[topTrainingType] || 0, stats.total, 0) : 0;
    const historyRows = history3Map[ev.soldier_id] || [];
    const historyScores = historyRows.map((row) => safeNumber(row.avg_total)).filter((v) => Number.isFinite(v));
    const historyAvg = historyScores.length ? (historyScores.reduce((sum, value) => sum + value, 0) / historyScores.length) : null;
    const historyStd = calcStdDev(historyScores);
    const improveRate = prev ? safeDivision((safeNumber(ev.avg_total) - safeNumber(prev.avg_total)), Math.max(1, safeNumber(prev.avg_total)), 0) * 100 : 0;
    const consecutiveAbsent = countConsecutiveAbsences(absenceRecentMap[ev.soldier_id] || []);
    return evaluationToTrainingFeature({
      evaluation: ev,
      soldier,
      previousEvaluation: prev,
      previous3Average: historyAvg,
      previous3Std: historyStd,
      consecutiveAbsent,
      monthlyImproveRate: improveRate,
      trainingTypeRatio: typeRatio,
      bmiValue: bmiLatestMap.get(ev.soldier_id),
      trainingType: topTrainingType,
      avgCompletionTime,
      assignmentCount: assignmentCountMap[ev.soldier_id] || 0
    });
  });

  const aiPredictBatch = aiFeatureRecords.length
    ? await callTrainingAi('/training/predict', { records: aiFeatureRecords })
    : null;
  const aiPredictMap = new Map(
    (Array.isArray(aiPredictBatch?.predictions) ? aiPredictBatch.predictions : [])
      .map((item) => [String(item?.soldier_id || ''), item])
  );
  const featureBySoldierMap = new Map(aiFeatureRecords.map((item) => [String(item?.soldier_id || ''), item]));

  for (const ev of evaluations) {
    const soldier = soldierMap[ev.soldier_id];
    if (!soldier) continue;
    triCount++;
    totalTri += ev.tri_score || 0;

    if (ev.classification) classificationBreakdown[ev.classification] = (classificationBreakdown[ev.classification] || 0) + 1;

    const fallback = evaluateTrainingInput({
      soldier_id: ev.soldier_id,
      shooting_score: Number(ev.avg_ky_thuat || 0),
      running_time: Number((18 - (Number(ev.avg_the_luc || 0) / 10)).toFixed(1)),
      push_up_count: Number((Number(ev.avg_the_luc || 0) * 0.45).toFixed(0)),
      attendance: Number(ev.avg_chuyen_can || 0),
      completion_time: Number((140 - Number(ev.avg_total || 0)).toFixed(1))
    });
    const aiPred = aiPredictMap.get(String(ev.soldier_id));
    const featureRow = featureBySoldierMap.get(String(ev.soldier_id)) || {};
    const fallbackConfidence = fallback.risk_level === 'Cao' ? 0.82 : fallback.risk_level === 'Trung bình' ? 0.66 : 0.58;
    const confidenceScore = aiPred
      ? Math.max(
        safeNumber(aiPred.pass_probability, 0),
        safeNumber(aiPred.high_risk_probability, 0),
        0.55
      )
      : fallbackConfidence;
    predictions.push({
      soldier_id: ev.soldier_id,
      soldier_name: soldier.full_name,
      unit: soldier.unit,
      prediction_source: aiPred ? 'XGBoost' : 'Fallback Rules',
      predicted_result: aiPred?.predicted_result || fallback.predicted_result,
      risk_level: aiPred?.predicted_risk || fallback.risk_level,
      confidence_score: Number(confidenceScore.toFixed(4)),
      pass_probability: aiPred?.pass_probability ?? null,
      high_risk_probability: aiPred?.high_risk_probability ?? null,
      risk_probabilities: aiPred?.risk_probabilities || null,
      trend_score: safeNumber(featureRow.score_trend_1m, 0),
      absent_sessions: safeNumber(featureRow.absent_sessions, safeNumber(ev.absent_count, 0)),
      bmi: safeNumber(featureRow.bmi, safeNumber(bmiLatestMap.get(ev.soldier_id), 0)),
      weakness: aiPred?.weakness || fallback.weakness,
      recommendation: aiPred?.recommendation || fallback.recommendation,
      intensity_level: aiPred?.intensity_level || fallback.intensity_level,
      cluster: aiPred?.cluster || fallback.cluster,
      score: aiPred?.predicted_score || fallback.score,
      score_explain: aiPred?.score_explain || fallback.score_explain,
      feature_impacts: aiPred?.feature_impacts || []
    });

    // Rule: avg thể lực < 70 → suggest increase
    if (ev.avg_the_luc < 70) {
      const source = attachSource(ev.soldier_id);
      recommendations.push({
        item_id: buildAiItemId('recommendation', 'fitness', ev.soldier_id),
        type: 'fitness',
        soldier_id: ev.soldier_id,
        soldier_name: soldier.full_name,
        unit: soldier.unit,
        message: `${soldier.full_name} có điểm thể lực trung bình ${ev.avg_the_luc} (< 70). Đề xuất tăng cường luyện tập thể lực.`,
        severity: ev.avg_the_luc < 50 ? 'high' : 'medium',
        ...source
      });
    }

    // Rule: absent > 3 sessions
    if (ev.absent_count > 3) {
      const source = attachSource(ev.soldier_id);
      alerts.push({
        item_id: buildAiItemId('alert', 'absence', ev.soldier_id),
        type: 'absence',
        soldier_id: ev.soldier_id,
        soldier_name: soldier.full_name,
        unit: soldier.unit,
        message: `${soldier.full_name} đã vắng mặt ${ev.absent_count} buổi trong tháng. Cần kiểm tra lý do.`,
        severity: 'high',
        ...source
      });
    }

    // Rule: below threshold (< 60)
    if (ev.avg_total < 60) {
      const source = attachSource(ev.soldier_id);
      alerts.push({
        item_id: buildAiItemId('alert', 'below_threshold', ev.soldier_id),
        type: 'below_threshold',
        soldier_id: ev.soldier_id,
        soldier_name: soldier.full_name,
        unit: soldier.unit,
        message: `${soldier.full_name} có điểm tổng trung bình ${ev.avg_total} (< 60). Cần cải thiện.`,
        severity: 'high',
        ...source
      });
    }

    // Rule: ky_luat < 60 → discipline warning
    if (ev.avg_ky_luat < 60) {
      const source = attachSource(ev.soldier_id);
      recommendations.push({
        item_id: buildAiItemId('recommendation', 'discipline', ev.soldier_id),
        type: 'discipline',
        soldier_id: ev.soldier_id,
        soldier_name: soldier.full_name,
        unit: soldier.unit,
        message: `${soldier.full_name} có điểm kỷ luật thấp (${ev.avg_ky_luat}). Cần nhắc nhở cải thiện kỷ luật.`,
        severity: 'medium',
        ...source
      });
    }
  }

  // Check for declining scores (compare with previous month)

  for (const ev of evaluations) {
    const prev = prevMap[ev.soldier_id];
    if (prev && ev.avg_total < prev.avg_total - 5) {
      const soldier = soldierMap[ev.soldier_id];
      if (soldier) {
        const source = attachSource(ev.soldier_id);
        alerts.push({
          item_id: buildAiItemId('alert', 'declining', ev.soldier_id),
          type: 'declining',
          soldier_id: ev.soldier_id,
          soldier_name: soldier.full_name,
          unit: soldier?.unit,
          message: `${soldier.full_name} có xu hướng giảm điểm: ${prev.avg_total} → ${ev.avg_total} (-${Math.round((prev.avg_total - ev.avg_total) * 100) / 100}).`,
          severity: 'medium',
          ...source
        });
      }
    }
  }

  // Unit-level analysis
  const unitMap = {};
  for (const ev of evaluations) {
    const soldier = soldierMap[ev.soldier_id];
    if (!soldier || !soldier.unit) continue;
    if (!unitMap[soldier.unit]) unitMap[soldier.unit] = { scores: [], absences: 0, count: 0 };
    unitMap[soldier.unit].scores.push(ev.avg_total);
    unitMap[soldier.unit].absences += ev.absent_count || 0;
    unitMap[soldier.unit].count++;
  }

  const unitAnalysis = Object.entries(unitMap).map(([unit, data]) => ({
    unit,
    avg_score: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length * 100) / 100,
    soldier_count: data.count,
    total_absences: data.absences
  }));

  // 20% below standard rule
  const belowStandard = evaluations.filter(e => e.avg_total < 60);
  const belowPct = evaluations.length > 0 ? Math.round(belowStandard.length / evaluations.length * 100) : 0;
  if (belowPct >= 20) {
    alerts.unshift({
      item_id: buildAiItemId('alert', 'unit_alert', null, unitFilter || 'all-units'),
      type: 'unit_alert',
      message: `${belowPct}% quân nhân có điểm dưới chuẩn (${belowStandard.length}/${evaluations.length}). Cần xem xét chương trình huấn luyện.`,
      severity: 'critical',
      ...attachSource(null)
    });
  }

  const workflowStore = await syncAiWorkflowItemsFromAnalysis({
    period,
    alerts,
    recommendations
  });

  const withWorkflow = (item) => {
    const workflow = mapAiWorkflowForClient(workflowStore.items?.[item.item_id] || {});
    const status = normalizeAiWorkflowStatus(workflow.status, 'new');
    return {
      ...item,
      status,
      workflow
    };
  };

  const severityWeight = (value) => {
    const key = String(value || '').toLowerCase();
    if (key === 'critical') return 4;
    if (key === 'high') return 3;
    if (key === 'medium') return 2;
    return 1;
  };

  const alertsWithWorkflow = alerts
    .map(withWorkflow)
    .sort((a, b) => severityWeight(b.severity) - severityWeight(a.severity));
  const recommendationsWithWorkflow = recommendations
    .map(withWorkflow)
    .sort((a, b) => severityWeight(b.severity) - severityWeight(a.severity));

  const openAlerts = alertsWithWorkflow.filter((item) => !AI_WORKFLOW_CLOSED_STATUSES.has(normalizeAiWorkflowStatus(item.status, 'new')));
  const openRecommendations = recommendationsWithWorkflow.filter((item) => !AI_WORKFLOW_CLOSED_STATUSES.has(normalizeAiWorkflowStatus(item.status, 'new')));
  const workflowHistory = Array.isArray(workflowStore.history)
    ? workflowStore.history.slice(0, 200)
    : [];
  const workflowSummary = buildAiWorkflowStatusSummary([...alertsWithWorkflow, ...recommendationsWithWorkflow]);

  const clusterSummary = predictions.reduce((acc, row) => {
    const key = row.cluster || 'Khác';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const earlyInterventions = predictions
    .map((row) => {
      const highRiskProb = Number(row.high_risk_probability ?? (row.risk_level === 'Cao' ? 0.8 : row.risk_level === 'Trung bình' ? 0.45 : 0.2));
      const score = Number(row.score || 0);
      let priority = 'Thấp';
      if (highRiskProb >= 0.7 || score < 55) priority = 'Cao';
      else if (highRiskProb >= 0.45 || score < 65) priority = 'Trung bình';
      return {
        soldier_id: row.soldier_id,
        soldier_name: row.soldier_name,
        unit: row.unit,
        priority,
        high_risk_probability: Number(highRiskProb.toFixed(4)),
        suggested_action: priority === 'Cao' ? 'Can thiệp trong 7 ngày' : priority === 'Trung bình' ? 'Theo dõi sát trong 14 ngày' : 'Duy trì kế hoạch hiện tại'
      };
    })
    .sort((a, b) => {
      const rank = { Cao: 3, 'Trung bình': 2, Thấp: 1 };
      return (rank[b.priority] || 0) - (rank[a.priority] || 0);
    });

  const latestFitness = await prisma.fitnessRecord.findMany({
    orderBy: { created_at: 'desc' },
    include: {
      soldier: {
        select: {
          soldier_id: true,
          full_name: true,
          branch: true,
          unit: true
        }
      }
    },
    take: 3000
  });

  const bmiLatestBySoldier = new Map();
  const bmiPreviousBySoldier = new Map();
  latestFitness.forEach((row) => {
    if (!row?.soldier_id || row.bmi == null) return;
    if (!bmiLatestBySoldier.has(row.soldier_id)) {
      bmiLatestBySoldier.set(row.soldier_id, row);
      return;
    }
    if (!bmiPreviousBySoldier.has(row.soldier_id)) {
      bmiPreviousBySoldier.set(row.soldier_id, row);
    }
  });

  const bmiInsights = Array.from(bmiLatestBySoldier.values()).map((row) => {
    const prev = bmiPreviousBySoldier.get(row.soldier_id);
    const currentBmi = Number(row.bmi || 0);
    const previousBmi = prev?.bmi != null ? Number(prev.bmi) : null;
    const trend = detectBmiTrend(currentBmi, previousBmi);
    const status = classifyBmi(currentBmi);
    return {
      soldier_id: row.soldier_id,
      soldier_name: row.soldier?.full_name || row.soldier_id,
      unit: row.soldier?.unit || null,
      branch: row.soldier?.branch || null,
      bmi: currentBmi,
      status,
      trend,
      risk_level: status === 'Bình thường' ? 'Thấp' : status === 'Thừa cân' ? 'Trung bình' : 'Cao'
    };
  });

  const bmiAlerts = bmiInsights
    .filter((row) => row.risk_level !== 'Thấp' || row.trend === 'Tăng')
    .map((row) => ({
      soldier_id: row.soldier_id,
      message: `${row.soldier_name}: BMI ${row.bmi} (${row.status}) - xu huong ${row.trend}`,
      risk_level: row.risk_level
    }))
    .slice(0, 12);

  const [equipment, usageLogs, maintenanceLogs] = await Promise.all([
    prisma.equipment.findMany({ orderBy: { updated_at: 'desc' }, take: 200 }),
    prisma.usageLog.findMany({ orderBy: { start_time: 'desc' }, take: 4000 }),
    prisma.maintenanceLog.findMany({ orderBy: { maintenance_date: 'desc' }, take: 4000 })
  ]);

  const usageByEquipment = usageLogs.reduce((acc, row) => {
    acc[row.equipment_id] = (acc[row.equipment_id] || 0) + Number(row.duration || 0);
    return acc;
  }, {});
  const maintenanceByEquipment = maintenanceLogs.reduce((acc, row) => {
    acc[row.equipment_id] = (acc[row.equipment_id] || 0) + 1;
    return acc;
  }, {});

  const equipmentPredictions = equipment.map((eq) => {
    const model = evaluateEquipmentInput({
      equipment_id: eq.equipment_id,
      usage_hours: Number(eq.usage_hours || usageByEquipment[eq.equipment_id] || 0),
      damage_count: Number(eq.wear_level || 0),
      repair_history: Number(maintenanceByEquipment[eq.equipment_id] || 0)
    });
    return {
      equipment_id: eq.equipment_id,
      equipment_name: eq.name,
      unit: eq.unit || eq.managing_unit || null,
      ...model
    };
  });

  const equipmentSummary = {
    total: equipmentPredictions.length,
    high_risk: equipmentPredictions.filter((row) => row.status === 'Rủi ro cao').length,
    medium_risk: equipmentPredictions.filter((row) => row.status === 'Rủi ro trung bình').length,
    low_risk: equipmentPredictions.filter((row) => row.status === 'Rủi ro thấp').length
  };

  return {
    period,
    unit_filter: unitFilter || null,
    branch_filter: branchFilter || null,
    tri: triCount > 0 ? Math.round(totalTri / triCount * 100) / 100 : 0,
    classification_breakdown: classificationBreakdown,
    alerts: openAlerts,
    recommendations: openRecommendations,
    alerts_all: alertsWithWorkflow,
    recommendations_all: recommendationsWithWorkflow,
    workflow_summary: workflowSummary,
    workflow_history: workflowHistory,
    predictions,
    early_interventions: earlyInterventions,
    cluster_summary: clusterSummary,
    health_monitoring: {
      total_soldiers: bmiInsights.length,
      records: bmiInsights,
      alerts: bmiAlerts
    },
    equipment_ai: {
      summary: equipmentSummary,
      predictions: equipmentPredictions
    },
    unit_analysis: unitAnalysis,
    total_evaluated: evaluations.length,
    du_lieu_tieng_viet: {
      bo_loc: {
        ky: period,
        don_vi: unitFilter || null,
        binh_chung: branchFilter || null
      },
      tong_quan: {
        chi_so_tri: triCount > 0 ? Math.round(totalTri / triCount * 100) / 100 : 0,
        tong_quan_nhan_danh_gia: evaluations.length
      },
      canh_bao: openAlerts.map((item) => ({
        loai: item.type,
        ma_quan_nhan: item.soldier_id || null,
        ho_ten: item.soldier_name || null,
        don_vi: item.unit || null,
        noi_dung: item.message,
        muc_do: item.severity === 'critical'
          ? 'Nghiêm trọng'
          : item.severity === 'high'
            ? 'Cao'
            : 'Trung bình'
      })),
      de_xuat: openRecommendations.map((item) => ({
        loai: item.type,
        ma_quan_nhan: item.soldier_id || null,
        ho_ten: item.soldier_name || null,
        don_vi: item.unit || null,
        noi_dung: item.message,
        muc_do: item.severity === 'high' ? 'Cao' : 'Trung bình'
      })),
      du_doan_huan_luyen: predictions.map((row) => ({
        ma_quan_nhan: row.soldier_id,
        ho_ten: row.soldier_name,
        don_vi: row.unit,
        ket_qua_du_doan: row.predicted_result,
        muc_rui_ro: row.risk_level,
        diem_yeu: row.weakness,
        khuyen_nghi: row.recommendation,
        muc_cuong_do: row.intensity_level,
        cum_hieu_suat: row.cluster,
        diem_tong_hop: row.score,
        giai_thich_diem: row.score_explain,
        xac_suat_dat: row.pass_probability,
        xac_suat_rui_ro_cao: row.high_risk_probability,
        dac_trung_anh_huong: row.feature_impacts
      })),
      can_thiep_som: earlyInterventions,
      suc_khoe_bmi: {
        tong_quan_nhan: bmiInsights.length,
        canh_bao: bmiAlerts,
        chi_tiet: bmiInsights
      },
      trang_bi_ai: {
        tong_hop: equipmentSummary,
        chi_tiet: equipmentPredictions
      }
    }
  };
}

async function exportAIAnalysisCsv(filters = {}) {
  const analysis = await getAIAnalysis(filters);
  const rows = analysis.predictions || [];

  const escape = (value) => {
    const text = String(value ?? '');
    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  };

  const headers = [
    'ky',
    'ma_quan_nhan',
    'ho_ten',
    'don_vi',
    'ket_qua_du_doan',
    'muc_rui_ro',
    'cum_hieu_suat',
    'muc_cuong_do',
    'diem_tong_hop',
    'giai_thich_diem',
    'diem_yeu',
    'khuyen_nghi'
  ];

  const lines = [headers.join(',')];
  rows.forEach((row) => {
    const csvRow = [
      analysis.period,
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
    ].map(escape);
    lines.push(csvRow.join(','));
  });

  return lines.join('\n');
}

async function buildTrainingAiDataset(filters = {}) {
  const period = filters.period || new Date().toISOString().slice(0, 7);
  const unitFilter = String(filters.unit || '').trim();
  const branchFilter = String(filters.branch || '').trim();
  const soldierWhere = {
    status: 'active',
    ...(unitFilter ? { unit: unitFilter } : {}),
    ...(branchFilter ? { branch: branchFilter } : {})
  };

  const soldiers = await prisma.soldier.findMany({
    where: soldierWhere,
    select: { soldier_id: true, full_name: true, unit: true, branch: true }
  });
  const soldierMap = Object.fromEntries(soldiers.map((item) => [item.soldier_id, item]));
  const soldierIds = soldiers.map((item) => item.soldier_id);
  if (!soldierIds.length) return { period, records: [], total_soldiers: 0 };

  const evaluations = await getEvaluationHistory({ period }).then((rows) => rows.filter((row) => soldierIds.includes(row.soldier_id)));

  const periods3 = recentPeriods(period, 3);

  const [year, month] = period.split('-').map(Number);
  const periodStart = `${year}-${String(month).padStart(2, '0')}-01`;
  const periodEnd = `${year}-${String(month).padStart(2, '0')}-31`;

  const [prevYear, prevMonth] = month === 1 ? [year - 1, 12] : [year, month - 1];
  const prevPeriod = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
  const prevMap = Object.fromEntries((await getEvaluationHistory({ period: prevPeriod })).map((row) => [row.soldier_id, row]));

  const history3Rows = await prisma.evaluationHistory.findMany({
    where: {
      soldier_id: { in: soldierIds },
      period: { in: periods3 }
    },
    select: {
      soldier_id: true,
      period: true,
      avg_total: true
    }
  });
  const history3Map = history3Rows.reduce((acc, row) => {
    if (!acc[row.soldier_id]) acc[row.soldier_id] = [];
    acc[row.soldier_id].push(row);
    return acc;
  }, {});
  Object.values(history3Map).forEach((rows) => rows.sort((a, b) => String(a.period).localeCompare(String(b.period))));

  const [fitnessRows, periodResults, periodAssignments, absenceRecentRows] = await Promise.all([
    prisma.fitnessRecord.findMany({
      where: { soldier_id: { in: soldierIds } },
      orderBy: { created_at: 'desc' },
      select: { soldier_id: true, bmi: true }
    }),
    prisma.trainingResult.findMany({
      where: {
        soldier_id: { in: soldierIds },
        session: { date: { gte: periodStart, lte: periodEnd } }
      },
      select: {
        soldier_id: true,
        session: { select: { training_type: true, duration: true } }
      }
    }),
    prisma.trainingAssignment.findMany({
      where: { soldier_id: { in: soldierIds }, assigned_at: { startsWith: period } },
      select: { soldier_id: true }
    }),
    prisma.trainingResult.findMany({
      where: {
        soldier_id: { in: soldierIds }
      },
      select: {
        soldier_id: true,
        present: true,
        session: { select: { date: true } }
      },
      orderBy: [
        { session: { date: 'desc' } }
      ]
    })
  ]);

  const bmiLatestMap = new Map();
  fitnessRows.forEach((row) => {
    if (!row?.soldier_id || row.bmi == null) return;
    if (!bmiLatestMap.has(row.soldier_id)) bmiLatestMap.set(row.soldier_id, Number(row.bmi));
  });

  const assignmentCountMap = periodAssignments.reduce((acc, row) => {
    acc[row.soldier_id] = (acc[row.soldier_id] || 0) + 1;
    return acc;
  }, {});

  const sessionFeatureMap = periodResults.reduce((acc, row) => {
    const id = row.soldier_id;
    if (!acc[id]) acc[id] = { durationSum: 0, durationCount: 0, typeCounts: {}, total: 0 };
    const duration = Number(row?.session?.duration || 0);
    if (duration > 0) {
      acc[id].durationSum += duration;
      acc[id].durationCount += 1;
    }
    const type = String(row?.session?.training_type || 'tactical');
    acc[id].typeCounts[type] = (acc[id].typeCounts[type] || 0) + 1;
    acc[id].total += 1;
    return acc;
  }, {});

  const absenceRecentMap = absenceRecentRows.reduce((acc, row) => {
    const id = row.soldier_id;
    if (!acc[id]) acc[id] = [];
    if (acc[id].length < 12) acc[id].push(row);
    return acc;
  }, {});

  const records = evaluations.map((evaluation) => {
    const soldier = soldierMap[evaluation.soldier_id];
    const stats = sessionFeatureMap[evaluation.soldier_id] || { durationSum: 0, durationCount: 0, typeCounts: {}, total: 0 };
    const topTrainingType = Object.entries(stats.typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'tactical';
    const avgCompletionTime = stats.durationCount > 0 ? stats.durationSum / stats.durationCount : 120;
    const typeRatio = stats.total > 0 ? safeDivision(stats.typeCounts[topTrainingType] || 0, stats.total, 0) : 0;
    const historyRows = history3Map[evaluation.soldier_id] || [];
    const historyScores = historyRows.map((row) => safeNumber(row.avg_total)).filter((v) => Number.isFinite(v));
    const historyAvg = historyScores.length ? (historyScores.reduce((sum, value) => sum + value, 0) / historyScores.length) : null;
    const historyStd = calcStdDev(historyScores);
    const prevEval = prevMap[evaluation.soldier_id] || null;
    const improveRate = prevEval ? safeDivision((safeNumber(evaluation.avg_total) - safeNumber(prevEval.avg_total)), Math.max(1, safeNumber(prevEval.avg_total)), 0) * 100 : 0;
    const consecutiveAbsent = countConsecutiveAbsences(absenceRecentMap[evaluation.soldier_id] || []);

    return evaluationToTrainingFeature({
      evaluation,
      soldier,
      previousEvaluation: prevEval,
      previous3Average: historyAvg,
      previous3Std: historyStd,
      consecutiveAbsent,
      monthlyImproveRate: improveRate,
      trainingTypeRatio: typeRatio,
      bmiValue: bmiLatestMap.get(evaluation.soldier_id),
      trainingType: topTrainingType,
      avgCompletionTime,
      assignmentCount: assignmentCountMap[evaluation.soldier_id] || 0
    });
  });

  const labeledRows = records.filter((row) => Number.isFinite(Number(row.actual_score)));

  return {
    period,
    total_soldiers: soldierIds.length,
    total_evaluations: evaluations.length,
    records: labeledRows,
    records_before_clean: records.length,
    records_after_clean: labeledRows.length
  };
}

async function trainTrainingAiModels(filters = {}) {
  const dataset = await buildTrainingAiDataset(filters);
  const result = await callTrainingAi('/training/train', { records: dataset.records });
  if (!result) {
    const error = new Error('Không thể kết nối ai-service để huấn luyện model huấn luyện');
    error.status = 502;
    throw error;
  }
  return {
    ...result,
    dataset_summary: {
      period: dataset.period,
      total_soldiers: dataset.total_soldiers,
      total_evaluations: dataset.total_evaluations,
      records_before_clean: dataset.records_before_clean ?? dataset.records.length,
      records_after_clean: dataset.records_after_clean ?? dataset.records.length,
      training_rows: dataset.records.length
    }
  };
}

async function evaluateTrainingAiModels(filters = {}) {
  const dataset = await buildTrainingAiDataset(filters);
  const result = await callTrainingAi('/training/evaluate', { records: dataset.records });
  if (!result) {
    const error = new Error('Không thể kết nối ai-service để đánh giá model huấn luyện');
    error.status = 502;
    throw error;
  }
  return {
    ...result,
    dataset_summary: {
      period: dataset.period,
      total_soldiers: dataset.total_soldiers,
      total_evaluations: dataset.total_evaluations,
      records_before_clean: dataset.records_before_clean ?? dataset.records.length,
      records_after_clean: dataset.records_after_clean ?? dataset.records.length,
      evaluation_rows: dataset.records.length
    }
  };
}

async function getTrainingAiModelDashboard() {
  const result = await callTrainingAiGet('/training/model-dashboard');
  if (!result) {
    const error = new Error('Không thể kết nối ai-service để lấy dashboard model AI huấn luyện');
    error.status = 502;
    throw error;
  }
  return result;
}

async function getTrainingAiAbComparison(filters = {}) {
  const dataset = await buildTrainingAiDataset(filters);
  const records = dataset.records || [];
  if (!records.length) {
    return {
      period: dataset.period,
      total_rows: 0,
      metrics: {
        xgboost: { pass: {}, risk: {} },
        rule_based: { pass: {}, risk: {} }
      },
      rows: []
    };
  }

  const soldierIds = records.map((row) => row.soldier_id).filter(Boolean);
  const soldiers = await prisma.soldier.findMany({
    where: { soldier_id: { in: soldierIds } },
    select: { soldier_id: true, full_name: true, unit: true }
  });
  const soldierMap = Object.fromEntries(soldiers.map((row) => [row.soldier_id, row]));

  const aiBatch = await callTrainingAi('/training/predict', { records });
  const aiMap = Object.fromEntries((Array.isArray(aiBatch?.predictions) ? aiBatch.predictions : []).map((item) => [String(item?.soldier_id || ''), item]));

  const rows = records.map((record) => {
    const soldier = soldierMap[record.soldier_id] || null;
    const aiPred = aiMap[record.soldier_id] || null;
    const rulePred = evaluateTrainingInput({
      soldier_id: record.soldier_id,
      shooting_score: record.ky_thuat_recent,
      running_time: Math.max(8, 18 - (safeNumber(record.the_luc_recent) / 10)),
      push_up_count: Math.max(0, safeNumber(record.the_luc_recent) * 0.45),
      attendance: record.chuyen_can,
      completion_time: record.completion_time
    });

    return {
      soldier_id: record.soldier_id,
      soldier_name: soldier?.full_name || record.soldier_id,
      unit: soldier?.unit || record.unit || null,
      actual_pass: Boolean(record.actual_pass),
      actual_risk: normalizeRiskLabel(record.actual_risk),
      xgb_pass: aiPred ? aiPred.predicted_result === 'Đạt' : null,
      xgb_risk: aiPred ? normalizeRiskLabel(aiPred.predicted_risk) : null,
      xgb_pass_probability: aiPred?.pass_probability ?? null,
      xgb_high_risk_probability: aiPred?.high_risk_probability ?? null,
      rule_pass: rulePred.predicted_result === 'Đạt',
      rule_risk: normalizeRiskLabel(rulePred.risk_level)
    };
  });

  return {
    period: dataset.period,
    total_rows: rows.length,
    metrics: {
      xgboost: {
        pass: evaluateBinaryStats(rows, 'actual_pass', 'xgb_pass'),
        risk: evaluateMulticlassStats(rows, 'actual_risk', 'xgb_risk')
      },
      rule_based: {
        pass: evaluateBinaryStats(rows, 'actual_pass', 'rule_pass'),
        risk: evaluateMulticlassStats(rows, 'actual_risk', 'rule_risk')
      }
    },
    rows
  };
}

async function explainTrainingPrediction(payload = {}) {
  const soldierName = String(payload.soldier_name || payload.soldierName || payload.soldier_id || 'Quân nhân').trim();
  const predictedResult = String(payload.predicted_result || payload.predictedResult || '--');
  const riskLevel = String(payload.risk_level || payload.riskLevel || '--');
  const passProbability = Number(payload.pass_probability ?? payload.passProbability);
  const highRiskProbability = Number(payload.high_risk_probability ?? payload.highRiskProbability);
  const weakness = Array.isArray(payload.weakness) ? payload.weakness : [];
  const recommendation = Array.isArray(payload.recommendation) ? payload.recommendation : [];
  const featureImpacts = Array.isArray(payload.feature_impacts) ? payload.feature_impacts : [];

  const fallbackText = [
    `Đánh giá cho ${soldierName}: kết quả dự đoán ${predictedResult}, mức rủi ro ${riskLevel}.`,
    Number.isFinite(passProbability) ? `Xác suất đạt khoảng ${(passProbability * 100).toFixed(1)}%.` : null,
    Number.isFinite(highRiskProbability) ? `Xác suất rủi ro cao khoảng ${(highRiskProbability * 100).toFixed(1)}%.` : null,
    weakness.length ? `Điểm yếu chính: ${weakness.slice(0, 3).join(', ')}.` : null,
    recommendation.length ? `Khuyến nghị ưu tiên: ${recommendation.slice(0, 3).join(' | ')}.` : null,
    featureImpacts.length ? `Đặc trưng ảnh hưởng mạnh: ${featureImpacts.slice(0, 3).map((f) => `${f.feature}=${f.value ?? '--'}`).join(', ')}.` : null
  ].filter(Boolean).join(' ');

  if (!OPENAI_API_KEY) {
    return {
      provider: 'template',
      explanation: fallbackText
    };
  }

  try {
    const response = await axios.post(
      `${OPENAI_API_BASE}/chat/completions`,
      {
        model: OPENAI_MODEL,
        temperature: 0.2,
        max_tokens: 350,
        messages: [
          {
            role: 'system',
            content: 'Bạn là trợ lý quân sự. Viết diễn giải ngắn gọn, rõ ràng, ngôn ngữ phù hợp cho chỉ huy, không phóng đại dữ liệu.'
          },
          {
            role: 'user',
            content: `Hãy diễn giải kết quả AI cho ${soldierName}. Kết quả: ${predictedResult}, rủi ro: ${riskLevel}, xác suất đạt: ${Number.isFinite(passProbability) ? passProbability : 'N/A'}, xác suất rủi ro cao: ${Number.isFinite(highRiskProbability) ? highRiskProbability : 'N/A'}, điểm yếu: ${weakness.join(', ') || 'N/A'}, khuyến nghị: ${recommendation.join(' | ') || 'N/A'}, feature impacts: ${featureImpacts.map((f) => `${f.feature}:${f.value ?? '--'}`).join(', ') || 'N/A'}. Trả lời tiếng Việt, tối đa 6 câu, có 1 đoạn "Hành động đề xuất 2 tuần tới".`
          }
        ]
      },
      {
        timeout: 12000,
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const explanation = response?.data?.choices?.[0]?.message?.content?.trim();
    if (explanation) {
      return {
        provider: 'openai',
        model: OPENAI_MODEL,
        explanation
      };
    }
  } catch {
    // Fall back to template explanation.
  }

  return {
    provider: 'template',
    explanation: fallbackText
  };
}

// ============================================
// DASHBOARD STATS
// ============================================
async function getDashboardStats() {
  const now = new Date();
  const currentPeriod = now.toISOString().slice(0, 7);
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
  const dateFrom = `${now.getFullYear()}-${currentMonth}-01`;
  const dateTo = `${now.getFullYear()}-${currentMonth}-31`;

  const [sessions, results, evaluations, totalSoldiers] = await Promise.all([
    prisma.trainingSession.findMany({
      where: { date: { gte: dateFrom, lte: dateTo } },
      select: { status: true }
    }),
    prisma.trainingResult.findMany({ where: { session: { date: { gte: dateFrom, lte: dateTo } } } }),
    getEvaluationHistory({ period: currentPeriod }),
    prisma.soldier.count({ where: { status: 'active' } })
  ]);

  const completed = sessions.filter(s => s.status === 'completed').length;
  const inProgress = sessions.filter(s => s.status === 'in-progress').length;
  const upcoming = sessions.filter(s => s.status === 'scheduled').length;
  const totalResults = results.filter(r => r.present);
  const avgScore = totalResults.length > 0 ? Math.round(totalResults.reduce((s, r) => s + (r.total_score || 0), 0) / totalResults.length * 100) / 100 : 0;
  const passRate = totalResults.length > 0 ? Math.round(totalResults.filter(r => (r.total_score || 0) >= 60).length / totalResults.length * 100) : 0;

  const avgTri = evaluations.length > 0 ? Math.round(evaluations.reduce((s, e) => s + (e.tri_score || 0), 0) / evaluations.length * 100) / 100 : 0;

  return {
    period: currentPeriod,
    total_sessions: sessions.length,
    completed,
    in_progress: inProgress,
    upcoming,
    total_soldiers: totalSoldiers,
    total_results: results.length,
    avg_score: avgScore,
    pass_rate: passRate,
    tri: avgTri
  };
}

// ============================================
// SOLDIER PROGRESS (for detail view / charts)
// ============================================
async function getSoldierProgress(soldierId, periodFrom, periodTo) {
  const evaluations = await prisma.evaluationHistory.findMany({
    where: {
      soldier_id: soldierId,
      ...(periodFrom && periodTo ? { period: { gte: periodFrom, lte: periodTo } } : {})
    },
    orderBy: { period: 'asc' }
  });

  const results = await prisma.trainingResult.findMany({
    where: { soldier_id: soldierId },
    include: { session: { select: { title: true, date: true, training_type: true } } },
    orderBy: { created_at: 'desc' },
    take: 50
  });

  return { evaluations, results };
}

module.exports = {
  listPrograms,
  createProgram,
  updateProgram,
  deleteProgram,
  assignProgram,
  updateAssignment,
  deleteAssignment,
  listAssignments,
  listSchedule,
  // Sessions
  listSessions,
  getSessionDetail,
  createSession,
  updateSession,
  deleteSession,
  resyncCompletedTrainingUsage,
  // Results
  listResults,
  upsertResult,
  bulkUpsertResults,
  deleteResult,
  // Evaluations
  aggregateEvaluation,
  aggregateAllEvaluations,
  getEvaluationHistory,
  excludeEvaluationFromPeriod,
  // AI
  getAIAnalysis,
  getAIAnalysisFromCsv,
  analyzeAIPayloads,
  trainTrainingAiModels,
  evaluateTrainingAiModels,
  getTrainingAiModelDashboard,
  getTrainingAiAbComparison,
  explainTrainingPrediction,
  listAISimulationHistory,
  saveAISimulationHistory,
  deleteAISimulationHistory,
  listAiWorkflowHistory,
  updateAiWorkflowItem,
  exportAIAnalysisCsv,
  // Dashboard
  getDashboardStats,
  // Progress
  getSoldierProgress,
  // Helpers
  calcScore,
  classify
};
