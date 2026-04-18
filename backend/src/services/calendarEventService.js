const prisma = require('../config/db');
const { recordAudit } = require('./auditService');
const trainingService = require('./trainingService');
const { v4: uuid } = require('uuid');

const CALENDAR_LINK_PREFIX = '[[CALENDAR_EVENT:';
const EVENT_SETUP_KEY_PREFIX = 'calendar_event_setup::';
const EVENT_RESPONSES_KEY_PREFIX = 'calendar_event_responses::';

const EVENT_DEFAULT_SETUPS = {
  training: {
    objective: '',
    requires_checkin: true,
    required_items: []
  },
  health: {
    screening_scope: '',
    requires_symptom_form: true,
    required_documents: []
  },
  meeting: {
    agenda: '',
    confirm_deadline: '',
    materials: []
  },
  competition: {
    format: '',
    scoring_rule: '',
    registration_deadline: ''
  }
};

const EVENT_INTERACTION_ACTIONS = {
  training: ['checkin_training', 'report_absence', 'submit_training_note'],
  health: ['confirm_health_attendance', 'report_health_issue'],
  meeting: ['confirm_meeting_attendance', 'submit_meeting_question'],
  competition: ['register_competition', 'submit_competition_result']
};

function buildCalendarLinkTag(eventId) {
  return `${CALENDAR_LINK_PREFIX}${eventId}]]`;
}

function getEventSetupKey(eventId) {
  return `${EVENT_SETUP_KEY_PREFIX}${eventId}`;
}

function getEventResponsesKey(eventId) {
  return `${EVENT_RESPONSES_KEY_PREFIX}${eventId}`;
}

function parseEventIdFromConfigKey(key, prefix) {
  if (!String(key || '').startsWith(prefix)) return null;
  return String(key).slice(prefix.length) || null;
}

function toArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeEventType(type) {
  const normalized = String(type || '').trim().toLowerCase();
  if (!normalized) return 'training';
  if (['training', 'health', 'meeting', 'competition'].includes(normalized)) return normalized;
  return 'meeting';
}

function normalizeSetupByType(type, setup) {
  const eventType = normalizeEventType(type);
  const defaults = EVENT_DEFAULT_SETUPS[eventType] || {};
  const payload = setup && typeof setup === 'object' ? setup : {};
  return {
    ...defaults,
    ...payload,
    required_items: toArray(payload.required_items ?? defaults.required_items),
    required_documents: toArray(payload.required_documents ?? defaults.required_documents),
    materials: toArray(payload.materials ?? defaults.materials)
  };
}

function createWorkflowView(setupData = {}, eventRecord = {}) {
  const eventType = normalizeEventType(setupData.type || eventRecord.type);
  return {
    type: eventType,
    start_date: setupData.start_date || eventRecord.date || null,
    end_date: setupData.end_date || setupData.start_date || eventRecord.date || null,
    start_time: setupData.start_time || eventRecord.time || null,
    end_time: setupData.end_time || inferEndTime(setupData.start_time || eventRecord.time) || null,
    setup: normalizeSetupByType(eventType, setupData.setup),
    linked_training_session_id: setupData.linked_training_session_id || null,
    updated_at: setupData.updated_at || null
  };
}

function normalizeInteractionStore(value = {}, eventId) {
  const rawItems = Array.isArray(value?.items) ? value.items : [];
  const items = rawItems
    .filter((item) => item && item.action)
    .map((item) => ({
      interaction_id: item.interaction_id || uuid(),
      event_id: eventId,
      action: String(item.action),
      note: item.note || '',
      payload: item.payload && typeof item.payload === 'object' ? item.payload : {},
      actor_user_id: item.actor_user_id || null,
      actor_role: item.actor_role || null,
      soldier_id: item.soldier_id || null,
      soldier_name: item.soldier_name || null,
      status: item.status === 'processed' ? 'processed' : 'pending',
      processing_note: item.processing_note || '',
      processed_by_user_id: item.processed_by_user_id || null,
      processed_by_role: item.processed_by_role || null,
      processed_at: item.processed_at || null,
      created_at: item.created_at || new Date().toISOString(),
      updated_at: item.updated_at || item.created_at || new Date().toISOString()
    }));

  return {
    event_id: eventId,
    items,
    updated_at: value?.updated_at || new Date().toISOString()
  };
}

function buildInteractionSummary(items = []) {
  const summary = {
    total: items.length,
    by_action: {},
    unique_users: new Set()
  };
  items.forEach((item) => {
    summary.by_action[item.action] = (summary.by_action[item.action] || 0) + 1;
    if (item.actor_user_id) summary.unique_users.add(item.actor_user_id);
  });
  return {
    total: summary.total,
    by_action: summary.by_action,
    unique_users: summary.unique_users.size
  };
}

function mapResponseByEventId(configRows = [], prefix, normalizer) {
  return configRows.reduce((acc, row) => {
    const eventId = parseEventIdFromConfigKey(row.key, prefix);
    if (!eventId) return acc;
    acc[eventId] = normalizer(row.value || {}, eventId);
    return acc;
  }, {});
}

async function loadWorkflowMaps() {
  const configs = await prisma.systemConfig.findMany({
    where: {
      OR: [
        { key: { startsWith: EVENT_SETUP_KEY_PREFIX } },
        { key: { startsWith: EVENT_RESPONSES_KEY_PREFIX } }
      ]
    }
  });

  return {
    setupMap: mapResponseByEventId(
      configs.filter((row) => String(row.key).startsWith(EVENT_SETUP_KEY_PREFIX)),
      EVENT_SETUP_KEY_PREFIX,
      (value) => value
    ),
    responsesMap: mapResponseByEventId(
      configs.filter((row) => String(row.key).startsWith(EVENT_RESPONSES_KEY_PREFIX)),
      EVENT_RESPONSES_KEY_PREFIX,
      normalizeInteractionStore
    )
  };
}

async function readEventSetup(eventId, eventRecord = null) {
  const config = await prisma.systemConfig.findUnique({ where: { key: getEventSetupKey(eventId) } });
  const current = config?.value && typeof config.value === 'object' ? config.value : {};
  return createWorkflowView(current, eventRecord || {});
}

async function writeEventSetup(eventId, value, description = 'Workflow setup cho sự kiện lịch tác chiến') {
  return prisma.systemConfig.upsert({
    where: { key: getEventSetupKey(eventId) },
    update: { value, description },
    create: { key: getEventSetupKey(eventId), value, description }
  });
}

async function readEventResponses(eventId) {
  const config = await prisma.systemConfig.findUnique({ where: { key: getEventResponsesKey(eventId) } });
  return normalizeInteractionStore(config?.value || {}, eventId);
}

async function writeEventResponses(eventId, value) {
  return prisma.systemConfig.upsert({
    where: { key: getEventResponsesKey(eventId) },
    update: { value, description: 'Tương tác quân nhân theo sự kiện lịch tác chiến' },
    create: {
      key: getEventResponsesKey(eventId),
      value,
      description: 'Tương tác quân nhân theo sự kiện lịch tác chiến'
    }
  });
}

async function buildEventView(record, setupMap, responsesMap, actor = null) {
  const setup = createWorkflowView(setupMap?.[record.event_id], record);
  const responseStore = normalizeInteractionStore(responsesMap?.[record.event_id], record.event_id);
  const items = responseStore.items || [];
  const actorUserId = actor?.user_id || null;
  const myInteractions = actorUserId
    ? items.filter((item) => item.actor_user_id === actorUserId)
    : [];
  const actorRole = String(actor?.role || '').toLowerCase();
  const canViewAllInteractions = actorRole === 'system_admin' || actorRole === 'commander';
  const pendingInteractions = items.filter((item) => item.status !== 'processed').length;

  return {
    id: record.event_id,
    event_id: record.event_id,
    title: record.title,
    type: normalizeEventType(record.type),
    location: record.location,
    unit: record.unit,
    participants: record.participants || 0,
    date: setup.start_date || record.date,
    time: setup.start_time || record.time || null,
    start_date: setup.start_date,
    end_date: setup.end_date,
    start_time: setup.start_time,
    end_time: setup.end_time,
    setup: setup.setup,
    linked_training_session_id: setup.linked_training_session_id || null,
    interaction_summary: buildInteractionSummary(items),
    interaction_pending_count: pendingInteractions,
    my_interactions: myInteractions,
    interactions: canViewAllInteractions ? items : undefined,
    created_at: record.created_at,
    updated_at: record.updated_at
  };
}

function mapCalendarEventToTrainingType(type) {
  const normalized = normalizeEventType(type);
  if (normalized === 'health') return 'medical';
  return 'tactical';
}

function parseTimeToMinutes(timeText) {
  const text = String(timeText || '').trim();
  const match = text.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return (hours * 60) + minutes;
}

function formatMinutesToTime(totalMinutes) {
  const normalized = Math.max(0, Number(totalMinutes) || 0) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function inferEndTime(startTime, fallbackDurationMinutes = 120) {
  const startMinutes = parseTimeToMinutes(startTime);
  if (startMinutes == null) return null;
  return formatMinutesToTime(startMinutes + fallbackDurationMinutes);
}

function resolveDateRangeFromPayload(data, existingDate = null) {
  const startDate = String(data.start_date || data.date || existingDate || '').trim();
  if (!startDate) {
    const error = new Error('Thiếu ngày bắt đầu sự kiện');
    error.status = 400;
    throw error;
  }
  const endDate = String(data.end_date || startDate).trim();
  if (endDate < startDate) {
    const error = new Error('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    error.status = 400;
    throw error;
  }
  return { startDate, endDate };
}

function resolveTimeRangeFromPayload(data, fallbackTime = null) {
  const startTime = String(data.start_time || data.time || fallbackTime || '').trim() || null;
  const endTime = String(data.end_time || '').trim() || inferEndTime(startTime) || null;
  return { startTime, endTime };
}

function getTodayDateString() {
  return new Date().toISOString().split('T')[0];
}

function normalizeInteractionPayload(action, payloadData = {}) {
  const payload = payloadData && typeof payloadData === 'object' ? payloadData : {};
  if (action === 'submit_competition_result') {
    const scoreRaw = payload.score;
    const score = scoreRaw === '' || scoreRaw == null ? null : Number(scoreRaw);
    if (score != null && (!Number.isFinite(score) || score < 0 || score > 100)) {
      const err = new Error('Điểm thi đua phải nằm trong khoảng từ 0 đến 100');
      err.status = 400;
      throw err;
    }
    const result = String(payload.result || '').trim();
    return {
      ...(score != null ? { score } : {}),
      ...(result ? { result } : {})
    };
  }
  return payload;
}

function validateInteractionByWorkflow(eventView, action, note, payloadData) {
  const eventType = normalizeEventType(eventView.type);
  const setup = eventView.setup && typeof eventView.setup === 'object' ? eventView.setup : {};
  const noteText = String(note || '').trim();
  const today = getTodayDateString();

  if (eventType === 'training') {
    if (action === 'checkin_training' && eventView.end_date && eventView.end_date < today) {
      const err = new Error('Không thể điểm danh cho sự kiện huấn luyện đã kết thúc');
      err.status = 400;
      throw err;
    }
    if (action === 'report_absence' && !noteText) {
      const err = new Error('Báo vắng buổi huấn luyện cần ghi rõ lý do');
      err.status = 400;
      throw err;
    }
    if (Boolean(setup.requires_checkin) && action === 'submit_training_note' && !noteText) {
      const err = new Error('Sự kiện yêu cầu điểm danh, vui lòng nhập ghi chú huấn luyện cụ thể');
      err.status = 400;
      throw err;
    }
  }

  if (eventType === 'health') {
    if (Boolean(setup.requires_symptom_form) && action === 'report_health_issue' && !noteText) {
      const err = new Error('Báo vấn đề sức khỏe yêu cầu mô tả triệu chứng');
      err.status = 400;
      throw err;
    }
  }

  if (eventType === 'meeting') {
    if (setup.confirm_deadline && setup.confirm_deadline < today && action === 'confirm_meeting_attendance') {
      const err = new Error('Đã quá hạn xác nhận tham dự cuộc họp');
      err.status = 400;
      throw err;
    }
    if (action === 'submit_meeting_question' && !noteText) {
      const err = new Error('Gửi câu hỏi họp cần có nội dung câu hỏi');
      err.status = 400;
      throw err;
    }
  }

  if (eventType === 'competition') {
    if (setup.registration_deadline && setup.registration_deadline < today && action === 'register_competition') {
      const err = new Error('Đã quá hạn đăng ký thi đua');
      err.status = 400;
      throw err;
    }
    if (action === 'submit_competition_result') {
      const hasScore = payloadData && Object.prototype.hasOwnProperty.call(payloadData, 'score');
      const hasResult = Boolean(payloadData && String(payloadData.result || '').trim());
      if (!hasScore && !hasResult && !noteText) {
        const err = new Error('Nộp kết quả thi đua cần có điểm, xếp loại hoặc ghi chú');
        err.status = 400;
        throw err;
      }
    }
  }
}

async function resolveActorSoldier(actor) {
  if (!actor?.user_id) return { soldier_id: null, soldier_name: null, user_email: null };

  const user = await prisma.user.findUnique({
    where: { user_id: actor.user_id },
    select: { email: true }
  });
  const email = String(user?.email || '').trim().toLowerCase();
  const localPart = email.split('@')[0] || '';

  const soldier = await prisma.soldier.findFirst({
    where: {
      OR: [
        ...(email ? [{ work_email: { equals: email, mode: 'insensitive' } }] : []),
        ...(localPart ? [{ service_number: { equals: localPart, mode: 'insensitive' } }] : [])
      ]
    },
    select: { soldier_id: true, full_name: true }
  });

  return {
    soldier_id: soldier?.soldier_id || null,
    soldier_name: soldier?.full_name || null,
    user_email: email || null
  };
}

async function syncTrainingByEvent(record, workflow, actor) {
  if (normalizeEventType(record.type) !== 'training') {
    return null;
  }

  const soldierIds = await resolveSoldierIdsByUnit(record.unit);
  const payload = buildTrainingPayloadFromEvent({
    ...record,
    date: workflow.start_date,
    time: workflow.start_time
  }, soldierIds);
  payload.start_time = workflow.start_time || payload.start_time;
  payload.end_time = workflow.end_time || payload.end_time;

  const existingSessionId = workflow.linked_training_session_id || null;
  if (existingSessionId) {
    const updated = await trainingService.updateSession(existingSessionId, payload, actor || null);
    return updated?.session_id || existingSessionId;
  }

  const linkedSession = await syncLinkedTrainingSession({
    ...record,
    date: workflow.start_date,
    time: workflow.start_time
  }, actor || null);
  return linkedSession?.session_id || null;
}

async function notifyCommand(payload) {
  return prisma.notification.create({
    data: {
      notification_id: uuid(),
      type: payload.type || 'he_thong',
      title: payload.title,
      message: payload.message,
      target_type: payload.target_type || 'global',
      target_ref: payload.target_ref || null,
      due_date: payload.due_date || null,
      channel: 'in-app',
      status: 'pending'
    }
  });
}

async function applyInteractionBusinessRules(eventView, interaction, actorContext, actor) {
  const eventType = normalizeEventType(eventView.type);

  if (eventType === 'training' && interaction.action === 'checkin_training' && eventView.linked_training_session_id && actorContext.soldier_id) {
    await trainingService.upsertResult({
      session_id: eventView.linked_training_session_id,
      soldier_id: actorContext.soldier_id,
      present: true,
      note: interaction.note || 'Đã xác nhận tham gia buổi huấn luyện từ Portal'
    }, actor || null);
  }

  if (eventType === 'training' && interaction.action === 'report_absence' && eventView.linked_training_session_id && actorContext.soldier_id) {
    await trainingService.upsertResult({
      session_id: eventView.linked_training_session_id,
      soldier_id: actorContext.soldier_id,
      present: false,
      note: interaction.note || 'Báo vắng buổi huấn luyện từ Portal'
    }, actor || null);
  }

  if (eventType === 'health' && interaction.action === 'report_health_issue') {
    await notifyCommand({
      type: 'health',
      title: `Báo cáo sức khỏe: ${eventView.title}`,
      message: `${actorContext.soldier_name || actorContext.user_email || 'Quân nhân'} đã báo vấn đề sức khỏe. Nội dung: ${interaction.note || 'Không có ghi chú'}`,
      target_type: 'unit',
      target_ref: eventView.unit || null,
      due_date: eventView.start_date || null
    });
  }

  if (eventType === 'meeting' && interaction.action === 'submit_meeting_question') {
    await notifyCommand({
      type: 'meeting',
      title: `Câu hỏi trước họp: ${eventView.title}`,
      message: `${actorContext.soldier_name || actorContext.user_email || 'Quân nhân'} gửi câu hỏi: ${interaction.note || 'Không có nội dung'}`,
      target_type: 'unit',
      target_ref: eventView.unit || null,
      due_date: eventView.start_date || null
    });
  }

  if (eventType === 'competition' && interaction.action === 'submit_competition_result') {
    await notifyCommand({
      type: 'competition',
      title: `Nộp kết quả thi đua: ${eventView.title}`,
      message: `${actorContext.soldier_name || actorContext.user_email || 'Quân nhân'} đã nộp kết quả: ${interaction.note || 'Không có ghi chú'}`,
      target_type: 'unit',
      target_ref: eventView.unit || null,
      due_date: eventView.end_date || eventView.start_date || null
    });
  }
}

async function resolveSoldierIdsByUnit(unit) {
  const normalizedUnit = String(unit || '').trim();
  if (!normalizedUnit) return [];

  const where = normalizedUnit === 'Toàn đơn vị'
    ? {}
    : { unit: normalizedUnit };

  const soldiers = await prisma.soldier.findMany({
    where,
    select: { soldier_id: true }
  });

  return soldiers.map((item) => item.soldier_id).filter(Boolean);
}

function buildTrainingPayloadFromEvent(eventRecord, soldierIds) {
  const linkTag = buildCalendarLinkTag(eventRecord.event_id);
  const baseNote = eventRecord.location
    ? `Sự kiện lịch tác chiến tại ${eventRecord.location}`
    : 'Sự kiện lịch tác chiến';

  return {
    title: eventRecord.title,
    date: eventRecord.date,
    start_time: eventRecord.time || null,
    end_time: inferEndTime(eventRecord.time) || null,
    location: eventRecord.location || null,
    unit: eventRecord.unit || null,
    training_type: mapCalendarEventToTrainingType(eventRecord.type),
    status: 'scheduled',
    note: `${linkTag}\n${baseNote}`,
    description: `Đồng bộ tự động từ Lịch tác chiến (${eventRecord.event_id})`,
    soldier_ids: soldierIds
  };
}

async function syncLinkedTrainingSession(eventRecord, actor) {
  const linkTag = buildCalendarLinkTag(eventRecord.event_id);
  const soldierIds = await resolveSoldierIdsByUnit(eventRecord.unit);
  const payload = buildTrainingPayloadFromEvent(eventRecord, soldierIds);
  const existingSession = await prisma.trainingSession.findFirst({
    where: {
      note: {
        contains: linkTag
      }
    },
    select: { session_id: true }
  });

  if (existingSession?.session_id) {
    return trainingService.updateSession(existingSession.session_id, payload, actor);
  }
  return trainingService.createSession(payload, actor);
}

async function removeLinkedTrainingSession(eventId, actor) {
  const linkTag = buildCalendarLinkTag(eventId);
  const linkedSessions = await prisma.trainingSession.findMany({
    where: {
      note: {
        contains: linkTag
      }
    },
    select: { session_id: true }
  });

  for (const item of linkedSessions) {
    await trainingService.deleteSession(item.session_id, actor);
  }
}

async function listEvents(actor) {
  const records = await prisma.calendarEvent.findMany({
    orderBy: { date: 'asc' }
  });
  const { setupMap, responsesMap } = await loadWorkflowMaps();

  const views = [];
  for (const record of records) {
    views.push(await buildEventView(record, setupMap, responsesMap, actor || null));
  }
  return views;
}

async function createEvent(data, actor) {
  const eventType = normalizeEventType(data.type || 'training');
  const { startDate, endDate } = resolveDateRangeFromPayload(data);
  const { startTime, endTime } = resolveTimeRangeFromPayload(data);

  const record = await prisma.calendarEvent.create({
    data: {
      title: data.title,
      date: startDate,
      time: startTime,
      location: data.location || null,
      type: eventType,
      unit: data.unit || null,
      participants: parseInt(data.participants) || 0
    }
  });

  const workflow = createWorkflowView({
    type: eventType,
    start_date: startDate,
    end_date: endDate,
    start_time: startTime,
    end_time: endTime,
    setup: normalizeSetupByType(eventType, data.setup)
  }, record);

  workflow.linked_training_session_id = await syncTrainingByEvent(record, workflow, actor || null);
  workflow.updated_at = new Date().toISOString();
  await writeEventSetup(record.event_id, workflow);

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'calendar_event.create',
    detail: `Tạo sự kiện: ${data.title} - ${startDate}${workflow.linked_training_session_id ? ' (đã liên kết huấn luyện)' : ''}`,
    metadata: { event_id: record.event_id, linked_training_session_id: workflow.linked_training_session_id }
  });

  return buildEventView(record, { [record.event_id]: workflow }, {}, actor || null);
}

async function updateEvent(eventId, data, actor) {
  const existing = await prisma.calendarEvent.findUnique({ where: { event_id: eventId } });
  if (!existing) {
    const err = new Error('Không tìm thấy sự kiện');
    err.status = 404;
    throw err;
  }

  const currentWorkflow = await readEventSetup(eventId, existing);
  const eventType = normalizeEventType(data.type !== undefined ? data.type : existing.type);
  const { startDate, endDate } = resolveDateRangeFromPayload(data, currentWorkflow.start_date || existing.date);
  const { startTime, endTime } = resolveTimeRangeFromPayload(data, currentWorkflow.start_time || existing.time);

  const record = await prisma.calendarEvent.update({
    where: { event_id: eventId },
    data: {
      title: data.title !== undefined ? data.title : existing.title,
      date: startDate,
      time: startTime,
      location: data.location !== undefined ? data.location : existing.location,
      type: eventType,
      unit: data.unit !== undefined ? data.unit : existing.unit,
      participants: data.participants !== undefined ? (parseInt(data.participants) || 0) : existing.participants
    }
  });

  const nextWorkflow = createWorkflowView({
    type: eventType,
    start_date: startDate,
    end_date: endDate,
    start_time: startTime,
    end_time: endTime,
    setup: normalizeSetupByType(eventType, data.setup !== undefined ? data.setup : currentWorkflow.setup),
    linked_training_session_id: currentWorkflow.linked_training_session_id || null
  }, record);

  if (normalizeEventType(record.type) === 'training') {
    nextWorkflow.linked_training_session_id = await syncTrainingByEvent(record, nextWorkflow, actor || null);
  } else if (normalizeEventType(existing.type) === 'training') {
    await removeLinkedTrainingSession(eventId, actor || null);
    nextWorkflow.linked_training_session_id = null;
  }
  nextWorkflow.updated_at = new Date().toISOString();
  await writeEventSetup(eventId, nextWorkflow);

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'calendar_event.update',
    detail: `Cập nhật sự kiện ${eventId}`,
    metadata: { event_id: eventId, linked_training_session_id: nextWorkflow.linked_training_session_id }
  });

  const responsesStore = await readEventResponses(eventId);
  return buildEventView(record, { [eventId]: nextWorkflow }, { [eventId]: responsesStore }, actor || null);
}

async function deleteEvent(eventId, actor) {
  const existing = await prisma.calendarEvent.findUnique({ where: { event_id: eventId } });
  if (!existing) {
    const err = new Error('Không tìm thấy sự kiện');
    err.status = 404;
    throw err;
  }

  if (String(existing.type || '').toLowerCase() === 'training') {
    await removeLinkedTrainingSession(eventId, actor || null);
  }

  await prisma.calendarEvent.delete({ where: { event_id: eventId } });
  await prisma.systemConfig.deleteMany({
    where: {
      key: {
        in: [getEventSetupKey(eventId), getEventResponsesKey(eventId)]
      }
    }
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'calendar_event.delete',
    detail: `Xóa sự kiện ${eventId}`,
    metadata: { event_id: eventId }
  });

  return { deleted: true };
}

async function getEventWorkflow(eventId, actor) {
  const record = await prisma.calendarEvent.findUnique({ where: { event_id: eventId } });
  if (!record) {
    const err = new Error('Không tìm thấy sự kiện');
    err.status = 404;
    throw err;
  }

  const workflow = await readEventSetup(eventId, record);
  const responses = await readEventResponses(eventId);
  return buildEventView(record, { [eventId]: workflow }, { [eventId]: responses }, actor || null);
}

async function updateEventSetup(eventId, setupPayload, actor) {
  const existing = await prisma.calendarEvent.findUnique({ where: { event_id: eventId } });
  if (!existing) {
    const err = new Error('Không tìm thấy sự kiện');
    err.status = 404;
    throw err;
  }

  const currentWorkflow = await readEventSetup(eventId, existing);
  const eventType = normalizeEventType(setupPayload.type || currentWorkflow.type || existing.type);
  const { startDate, endDate } = resolveDateRangeFromPayload(setupPayload, currentWorkflow.start_date || existing.date);
  const { startTime, endTime } = resolveTimeRangeFromPayload(setupPayload, currentWorkflow.start_time || existing.time);

  const merged = createWorkflowView({
    type: eventType,
    start_date: startDate,
    end_date: endDate,
    start_time: startTime,
    end_time: endTime,
    setup: normalizeSetupByType(eventType, setupPayload.setup !== undefined ? setupPayload.setup : currentWorkflow.setup),
    linked_training_session_id: currentWorkflow.linked_training_session_id || null
  }, existing);

  if (eventType === 'training') {
    merged.linked_training_session_id = await syncTrainingByEvent(existing, merged, actor || null);
  } else if (normalizeEventType(existing.type) === 'training' && currentWorkflow.linked_training_session_id) {
    await removeLinkedTrainingSession(eventId, actor || null);
    merged.linked_training_session_id = null;
  }

  await prisma.calendarEvent.update({
    where: { event_id: eventId },
    data: {
      date: startDate,
      time: startTime,
      type: eventType
    }
  });

  merged.updated_at = new Date().toISOString();
  await writeEventSetup(eventId, merged);

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'calendar_event.setup.update',
    detail: `Cập nhật workflow setup cho sự kiện ${eventId}`,
    metadata: { event_id: eventId, type: eventType }
  });

  return getEventWorkflow(eventId, actor || null);
}

async function submitEventInteraction(eventId, payload, actor) {
  const eventView = await getEventWorkflow(eventId, actor || null);
  const eventType = normalizeEventType(eventView.type);
  const action = String(payload?.action || '').trim();
  if (!action) {
    const err = new Error('Thiếu hành động tương tác');
    err.status = 400;
    throw err;
  }

  const allowed = EVENT_INTERACTION_ACTIONS[eventType] || [];
  if (!allowed.includes(action)) {
    const err = new Error(`Hành động ${action} không hợp lệ cho loại sự kiện ${eventType}`);
    err.status = 400;
    throw err;
  }

  const actorContext = await resolveActorSoldier(actor || {});
  const responseStore = await readEventResponses(eventId);
  const nowIso = new Date().toISOString();
  const payloadData = normalizeInteractionPayload(action, payload?.payload && typeof payload.payload === 'object' ? payload.payload : {});
  validateInteractionByWorkflow(eventView, action, payload?.note || '', payloadData);

  const existingIndex = responseStore.items.findIndex((item) => (
    item.action === action && item.actor_user_id && item.actor_user_id === actor?.user_id
  ));

  const nextItem = {
    interaction_id: existingIndex >= 0 ? responseStore.items[existingIndex].interaction_id : uuid(),
    event_id: eventId,
    action,
    note: payload?.note || '',
    payload: payloadData,
    actor_user_id: actor?.user_id || null,
    actor_role: actor?.role || null,
    soldier_id: actorContext.soldier_id,
    soldier_name: actorContext.soldier_name,
    status: 'pending',
    processing_note: '',
    processed_by_user_id: null,
    processed_by_role: null,
    processed_at: null,
    created_at: existingIndex >= 0 ? responseStore.items[existingIndex].created_at : nowIso,
    updated_at: nowIso
  };

  if (existingIndex >= 0) {
    responseStore.items[existingIndex] = nextItem;
  } else {
    responseStore.items.push(nextItem);
  }
  responseStore.updated_at = nowIso;
  await writeEventResponses(eventId, responseStore);

  await applyInteractionBusinessRules(eventView, nextItem, actorContext, actor || null);

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'calendar_event.interaction.submit',
    detail: `Tương tác sự kiện ${eventId}: ${action}`,
    metadata: { event_id: eventId, action, soldier_id: actorContext.soldier_id }
  });

  return {
    event: await getEventWorkflow(eventId, actor || null),
    interaction: nextItem
  };
}

async function processEventInteraction(eventId, interactionId, payload, actor) {
  const eventView = await getEventWorkflow(eventId, actor || null);
  const responseStore = await readEventResponses(eventId);
  const index = responseStore.items.findIndex((item) => item.interaction_id === interactionId);
  if (index < 0) {
    const err = new Error('Không tìm thấy xác nhận cần xử lý');
    err.status = 404;
    throw err;
  }

  const nowIso = new Date().toISOString();
  const nextStatus = String(payload?.status || 'processed').trim().toLowerCase() === 'pending' ? 'pending' : 'processed';
  const current = responseStore.items[index];
  const updated = {
    ...current,
    status: nextStatus,
    processing_note: String(payload?.processing_note || '').trim(),
    processed_by_user_id: nextStatus === 'processed' ? (actor?.user_id || null) : null,
    processed_by_role: nextStatus === 'processed' ? (actor?.role || null) : null,
    processed_at: nextStatus === 'processed' ? nowIso : null,
    updated_at: nowIso
  };

  responseStore.items[index] = updated;
  responseStore.updated_at = nowIso;
  await writeEventResponses(eventId, responseStore);

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'calendar_event.interaction.process',
    detail: `Xử lý xác nhận ${interactionId} của sự kiện ${eventId}`,
    metadata: { event_id: eventId, interaction_id: interactionId, status: nextStatus }
  });

  return {
    event: await getEventWorkflow(eventId, actor || null),
    interaction: updated,
    interaction_pending_count: (responseStore.items || []).filter((item) => item.status !== 'processed').length
  };
}

module.exports = {
  listEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventWorkflow,
  updateEventSetup,
  submitEventInteraction,
  processEventInteraction
};
