const { v4: uuid } = require('uuid');
const { Prisma } = require('@prisma/client');
const axios = require('axios');
const prisma = require('../config/db');
const equipmentService = require('./equipmentService');
const soldierService = require('./soldierService');
const {
  computeBmi
} = require('../utils/analytics');

let aiHistoryTableReady = false;
let aiHistoryTableInitPromise = null;
let aiDecisionEventsTableReady = false;
const AI_SERVICE_BASE_URL = String(process.env.AI_SERVICE_BASE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');
const AI_SERVICE_TIMEOUT_MS = Number(process.env.AI_SERVICE_TIMEOUT_MS || 4000);
const AI_WORKFLOW_ACTIONS_KEY = 'training.ai_decision_actions';
const STOCK_WORKFLOWS_KEY = 'ai.stock_workflows';
const AI_WORKFLOW_STATUSES = new Set(['new', 'reviewing', 'applied', 'closed']);
const AI_DECISION_TYPES = new Set(['repair', 'replace', 'review', 'keep']);
const STOCK_WORKFLOW_TYPES = new Set(['shortage_request', 'replacement_request']);
const STOCK_WORKFLOW_STATUSES = new Set(['draft', 'pending_approval', 'approved', 'in_progress', 'completed', 'closed']);
const STOCK_WORKFLOW_OPEN_STATUSES = new Set(['draft', 'pending_approval', 'approved', 'in_progress']);

const STOCK_WORKFLOW_TRANSITIONS = {
  draft: new Set(['pending_approval']),
  pending_approval: new Set(['approved']),
  approved: new Set(['in_progress']),
  in_progress: new Set(['completed']),
  completed: new Set(['closed']),
  closed: new Set([])
};

function normalizeStockWorkflowType(value, fallback = 'shortage_request') {
  const key = String(value || '').trim().toLowerCase();
  if (STOCK_WORKFLOW_TYPES.has(key)) return key;
  return fallback;
}

function normalizeStockWorkflowStatus(value, fallback = 'draft') {
  const key = String(value || '').trim().toLowerCase();
  if (STOCK_WORKFLOW_STATUSES.has(key)) return key;
  return fallback;
}

function normalizeAiDecision(value, fallback = 'review') {
  const key = String(value || '').trim().toLowerCase();
  if (AI_DECISION_TYPES.has(key)) return key;
  return fallback;
}

function buildWorkflowActionFromDecisionEvent(event = {}) {
  const decision = normalizeAiDecision(event.decision, 'review');
  if (decision !== 'replace') return null;

  const confidence = Number(event.confidence);
  return {
    category: 'equipment_maintenance',
    action_type: 'replacement_assessment',
    dedupe_key: `replace-final-${event.equipment_id}`,
    title: `${event.equipment_name || event.equipment_id} - replacement_assessment`,
    description: String(event.reason || 'AI decision board finalized replacement recommendation.').slice(0, 280),
    priority: 'high',
    confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : null,
    risk_level: event.payload?.risk_level || null,
    source_ref: {
      equipment_id: event.equipment_id,
      decision_event_id: event.event_id,
      source: event.source || 'ai_decision_board'
    },
    payload: {
      decision: decision,
      decision_status: normalizeAiWorkflowStatus(event.action_status, 'reviewing'),
      ...(event.payload && typeof event.payload === 'object' ? event.payload : {})
    },
    status: normalizeAiWorkflowStatus(event.action_status, 'reviewing')
  };
}

function normalizeAiWorkflowStatus(status, fallback = 'new') {
  const key = String(status || '').trim().toLowerCase();
  if (AI_WORKFLOW_STATUSES.has(key)) return key;
  return fallback;
}

function buildActionSummary(items = []) {
  const summary = { total: 0, new: 0, reviewing: 0, applied: 0, closed: 0 };
  for (const item of items) {
    const key = normalizeAiWorkflowStatus(item?.status, 'new');
    summary[key] = Number(summary[key] || 0) + 1;
    summary.total += 1;
  }
  return summary;
}

function buildStockWorkflowSummary(items = []) {
  const summary = {
    total: 0,
    draft: 0,
    pending_approval: 0,
    approved: 0,
    in_progress: 0,
    completed: 0,
    closed: 0,
    open: 0
  };

  for (const item of items) {
    const status = normalizeStockWorkflowStatus(item?.status, 'draft');
    summary[status] = Number(summary[status] || 0) + 1;
    summary.total += 1;
    if (STOCK_WORKFLOW_OPEN_STATUSES.has(status)) summary.open += 1;
  }

  return summary;
}

async function readAiWorkflowStore() {
  const row = await prisma.systemConfig.findUnique({ where: { key: AI_WORKFLOW_ACTIONS_KEY } });
  const value = row?.value;
  if (!value || typeof value !== 'object') {
    return { items: [], updated_at: null };
  }

  const items = Array.isArray(value.items) ? value.items : [];
  return {
    items,
    updated_at: value.updated_at || null
  };
}

async function writeAiWorkflowStore(items = []) {
  const payload = {
    items,
    updated_at: new Date().toISOString()
  };

  await prisma.systemConfig.upsert({
    where: { key: AI_WORKFLOW_ACTIONS_KEY },
    create: {
      key: AI_WORKFLOW_ACTIONS_KEY,
      value: payload,
      description: 'AI decision workflow actions for BMI, allocation and equipment optimization'
    },
    update: {
      value: payload,
      description: 'AI decision workflow actions for BMI, allocation and equipment optimization'
    }
  });
}

async function readStockWorkflowStore() {
  const row = await prisma.systemConfig.findUnique({ where: { key: STOCK_WORKFLOWS_KEY } });
  const value = row?.value;
  if (!value || typeof value !== 'object') {
    return { items: [], updated_at: null };
  }

  return {
    items: Array.isArray(value.items) ? value.items : [],
    updated_at: value.updated_at || null
  };
}

async function writeStockWorkflowStore(items = []) {
  const payload = {
    items,
    updated_at: new Date().toISOString()
  };

  await prisma.systemConfig.upsert({
    where: { key: STOCK_WORKFLOWS_KEY },
    create: {
      key: STOCK_WORKFLOWS_KEY,
      value: payload,
      description: 'Stock and replacement operational workflows'
    },
    update: {
      value: payload,
      description: 'Stock and replacement operational workflows'
    }
  });
}

async function ensureAiDecisionEventsTable() {
  if (aiDecisionEventsTableReady) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS ai_equipment_decision_events (
      event_id TEXT PRIMARY KEY,
      equipment_id TEXT NOT NULL,
      equipment_name TEXT,
      decision TEXT NOT NULL,
      confidence DOUBLE PRECISION,
      reason TEXT,
      source TEXT,
      action_status TEXT NOT NULL DEFAULT 'new',
      actor JSONB,
      payload JSONB NOT NULL DEFAULT '{}'::jsonb,
      occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_ai_decision_events_equipment ON ai_equipment_decision_events (equipment_id);');
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_ai_decision_events_occurred_at ON ai_equipment_decision_events (occurred_at DESC);');
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS idx_ai_decision_events_action_status ON ai_equipment_decision_events (action_status);');

  aiDecisionEventsTableReady = true;
}

function buildFallbackDecisionEventsFromWorkflowItems(items = []) {
  return items
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const actionType = String(item?.action_type || '').toLowerCase();
      const recommendation = String(
        item?.payload?.replacement_recommendation
        || item?.payload?.decision
        || item?.source_ref?.replacement_recommendation
        || ''
      ).toLowerCase();
      const isReplacementSignal = actionType.includes('replacement') || recommendation === 'replace';
      if (!isReplacementSignal) return null;

      const equipmentId = item?.source_ref?.equipment_id || item?.payload?.equipment_id || null;
      if (!equipmentId) return null;

      return {
        event_id: `fallback-${item.action_id}`,
        equipment_id: equipmentId,
        equipment_name: String(item?.title || equipmentId).split(' - ')[0],
        decision: normalizeAiDecision(recommendation || 'replace', 'replace'),
        confidence: item?.confidence ?? null,
        reason: item?.description || null,
        source: 'workflow_fallback',
        action_status: normalizeAiWorkflowStatus(item?.status, 'reviewing'),
        actor: item?.created_by || null,
        payload: item?.payload || {},
        occurred_at: item?.updated_at || item?.created_at || new Date().toISOString(),
        created_at: item?.created_at || new Date().toISOString(),
        updated_at: item?.updated_at || item?.created_at || new Date().toISOString(),
        is_fallback: true
      };
    })
    .filter(Boolean);
}

async function createAiDecisionEvent(payload = {}, actor = null) {
  await ensureAiDecisionEventsTable();

  const equipmentId = String(payload.equipment_id || '').trim();
  if (!equipmentId) {
    const error = new Error('Thiếu equipment_id');
    error.status = 400;
    throw error;
  }

  const decision = normalizeAiDecision(payload.decision, 'review');
  const actionStatus = normalizeAiWorkflowStatus(payload.action_status, decision === 'replace' ? 'reviewing' : 'new');
  const event = {
    event_id: uuid(),
    equipment_id: equipmentId,
    equipment_name: payload.equipment_name ? String(payload.equipment_name) : null,
    decision,
    confidence: payload.confidence != null ? Number(payload.confidence) : null,
    reason: payload.reason ? String(payload.reason).slice(0, 600) : null,
    source: payload.source ? String(payload.source).slice(0, 80) : 'ai_decision_board',
    action_status: actionStatus,
    actor: actor ? { user_id: actor.user_id, full_name: actor.full_name } : null,
    payload: payload.payload && typeof payload.payload === 'object' ? payload.payload : {},
    occurred_at: payload.occurred_at ? new Date(payload.occurred_at) : new Date()
  };

  await prisma.$executeRaw`
    INSERT INTO ai_equipment_decision_events
      (event_id, equipment_id, equipment_name, decision, confidence, reason, source, action_status, actor, payload, occurred_at)
    VALUES
      (${event.event_id}, ${event.equipment_id}, ${event.equipment_name}, ${event.decision}, ${event.confidence}, ${event.reason}, ${event.source}, ${event.action_status}, ${event.actor}, ${event.payload}, ${event.occurred_at})
  `;

  if (payload.create_workflow_action === true) {
    const workflowPayload = buildWorkflowActionFromDecisionEvent(event);
    if (workflowPayload) {
      await createAiWorkflowAction(workflowPayload, actor);
    }
  }

  return {
    ...event,
    occurred_at: event.occurred_at.toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

async function listAiDecisionEvents(query = {}) {
  await ensureAiDecisionEventsTable();

  const page = Math.max(1, Number(query.page || 1));
  const pageSize = Math.max(1, Math.min(300, Number(query.page_size || query.limit || 100)));
  const offset = (page - 1) * pageSize;
  const includeFallback = String(query.include_fallback || 'true').toLowerCase() !== 'false';

  const conditions = [];
  if (query.equipment_id) conditions.push(Prisma.sql`equipment_id = ${String(query.equipment_id)}`);
  if (query.decision) conditions.push(Prisma.sql`decision = ${normalizeAiDecision(query.decision, 'review')}`);
  if (query.action_status) conditions.push(Prisma.sql`action_status = ${normalizeAiWorkflowStatus(query.action_status, 'new')}`);
  const where = conditions.length ? Prisma.sql`WHERE ${Prisma.join(conditions, Prisma.sql` AND `)}` : Prisma.sql``;

  const rawItems = await prisma.$queryRaw(Prisma.sql`
    SELECT
      event_id,
      equipment_id,
      equipment_name,
      decision,
      confidence,
      reason,
      source,
      action_status,
      actor,
      payload,
      occurred_at,
      created_at,
      updated_at
    FROM ai_equipment_decision_events
    ${where}
    ORDER BY occurred_at DESC
    LIMIT ${pageSize}
    OFFSET ${offset}
  `);

  const countRows = await prisma.$queryRaw(Prisma.sql`
    SELECT COUNT(*)::int AS total
    FROM ai_equipment_decision_events
    ${where}
  `);
  const total = Number(countRows?.[0]?.total || 0);

  let items = Array.isArray(rawItems) ? [...rawItems] : [];
  if (includeFallback) {
    const store = await readAiWorkflowStore();
    const fallbackRows = buildFallbackDecisionEventsFromWorkflowItems(store.items || []);
    const existingIds = new Set(items.map((item) => String(item?.event_id || '')));
    fallbackRows.forEach((row) => {
      if (!existingIds.has(String(row.event_id || ''))) items.push(row);
    });
  }

  items.sort((a, b) => new Date(b.occurred_at || b.updated_at || 0) - new Date(a.occurred_at || a.updated_at || 0));
  const summary = items.reduce((acc, row) => {
    const key = normalizeAiDecision(row?.decision, 'review');
    acc[key] = Number(acc[key] || 0) + 1;
    acc.total += 1;
    return acc;
  }, { total: 0, repair: 0, replace: 0, review: 0, keep: 0 });

  return {
    items,
    summary,
    pagination: {
      page,
      page_size: pageSize,
      total,
      total_pages: Math.max(1, Math.ceil(Math.max(total, 1) / pageSize))
    }
  };
}

async function listAiDecisionTimeline(query = {}) {
  const equipmentId = String(query.equipment_id || '').trim();
  const [decisionRows, predictionRunsRes, workflowRes, scheduleRes] = await Promise.all([
    listAiDecisionEvents({
      ...(equipmentId ? { equipment_id: equipmentId } : {}),
      include_fallback: true,
      page: 1,
      page_size: 220
    }),
    listPredictionRunHistory({
      ...(equipmentId ? { equipment_id: equipmentId } : {}),
      page: 1,
      page_size: 220
    }),
    listAiWorkflowActions({
      ...(equipmentId ? { q: equipmentId } : {}),
      limit: 220
    }),
    prisma.maintenanceSchedule.findMany({
      where: equipmentId ? { equipment_id: equipmentId } : {},
      orderBy: { updated_at: 'desc' },
      take: 220,
      select: {
        schedule_id: true,
        equipment_id: true,
        scheduled_date: true,
        status: true,
        source: true,
        created_at: true,
        updated_at: true,
        equipment: {
          select: {
            name: true,
            serial_number: true
          }
        }
      }
    })
  ]);

  const timelineItems = [
    ...(decisionRows.items || []).map((row) => ({
      event_id: row.event_id,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name || row.payload?.equipment_name || null,
      source: 'decision_event',
      status: normalizeAiWorkflowStatus(row.action_status, 'new'),
      decision: normalizeAiDecision(row.decision, 'review'),
      summary: row.reason || null,
      event_time: row.occurred_at || row.updated_at || row.created_at
    })),
    ...((predictionRunsRes.items || []).map((run) => ({
      event_id: `run-${run.run_id}`,
      equipment_id: run.equipment_id,
      equipment_name: run.equipment_name,
      source: 'prediction_run',
      status: 'applied',
      decision: normalizeAiDecision(run.replacement_recommendation, 'review'),
      summary: run.insight || null,
      event_time: run.run_at
    }))),
    ...((workflowRes.items || []).map((action) => ({
      event_id: `wf-${action.action_id}`,
      equipment_id: action?.source_ref?.equipment_id || action?.payload?.equipment_id || null,
      equipment_name: String(action?.title || '').split(' - ')[0] || null,
      source: 'workflow_action',
      status: normalizeAiWorkflowStatus(action.status, 'new'),
      decision: normalizeAiDecision(action?.payload?.decision || action?.payload?.replacement_recommendation, 'review'),
      summary: action.description || null,
      event_time: action.updated_at || action.created_at
    }))).filter((row) => row.equipment_id),
    ...(scheduleRes || []).map((row) => ({
      event_id: `schedule-${row.schedule_id}`,
      equipment_id: row.equipment_id,
      equipment_name: row?.equipment?.name || null,
      source: 'maintenance_schedule',
      status: normalizeAiWorkflowStatus(
        row.status === 'completed'
          ? 'closed'
          : (row.status === 'in_progress' || row.status === 'confirmed')
            ? 'applied'
            : 'new',
        'new'
      ),
      decision: 'repair',
      summary: `Lịch bảo dưỡng ${row.status || 'pending'} (${row.source || 'manual'})`,
      event_time: row.updated_at || row.created_at || row.scheduled_date
    }))
  ]
    .filter((row) => row.equipment_id)
    .sort((a, b) => new Date(b.event_time || 0) - new Date(a.event_time || 0));

  return {
    items: timelineItems,
    summary: {
      total: timelineItems.length,
      decision_events: timelineItems.filter((item) => item.source === 'decision_event').length,
      prediction_runs: timelineItems.filter((item) => item.source === 'prediction_run').length,
      workflow_actions: timelineItems.filter((item) => item.source === 'workflow_action').length,
      maintenance_schedules: timelineItems.filter((item) => item.source === 'maintenance_schedule').length
    }
  };
}

async function createAiWorkflowAction(payload = {}, actor = null) {
  const category = String(payload.category || '').trim().toLowerCase();
  const actionType = String(payload.action_type || '').trim().toLowerCase();
  const title = String(payload.title || '').trim();
  if (!category || !actionType || !title) {
    const error = new Error('Thiếu category, action_type hoặc title');
    error.status = 400;
    throw error;
  }

  const dedupeKey = String(payload.dedupe_key || '').trim();
  const store = await readAiWorkflowStore();
  const items = Array.isArray(store.items) ? [...store.items] : [];
  const nowIso = new Date().toISOString();

  let existingIndex = -1;
  if (dedupeKey) {
    existingIndex = items.findIndex((item) => String(item?.dedupe_key || '') === dedupeKey && normalizeAiWorkflowStatus(item?.status, 'new') !== 'closed');
  }

  if (existingIndex >= 0) {
    const existing = items[existingIndex];
    const history = Array.isArray(existing.history) ? [...existing.history] : [];
    history.push({
      action: 'updated',
      at: nowIso,
      by: actor ? { user_id: actor.user_id, full_name: actor.full_name } : null,
      note: payload.note || null
    });

    items[existingIndex] = {
      ...existing,
      title,
      description: payload.description || existing.description || '',
      priority: String(payload.priority || existing.priority || 'normal').toLowerCase(),
      confidence: payload.confidence ?? existing.confidence ?? null,
      risk_level: payload.risk_level || existing.risk_level || null,
      source_ref: payload.source_ref || existing.source_ref || null,
      payload: payload.payload || existing.payload || {},
      updated_at: nowIso,
      history
    };

    await writeAiWorkflowStore(items);
    return {
      ...items[existingIndex],
      upsert_result: {
        operation: 'updated',
        reason: 'Đã cập nhật action đang mở theo dedupe_key'
      }
    };
  }

  const action = {
    action_id: uuid(),
    category,
    action_type: actionType,
    dedupe_key: dedupeKey || null,
    status: normalizeAiWorkflowStatus(payload.status, 'new'),
    title,
    description: String(payload.description || ''),
    priority: String(payload.priority || 'normal').toLowerCase(),
    confidence: payload.confidence != null ? Number(payload.confidence) : null,
    risk_level: payload.risk_level || null,
    source_ref: payload.source_ref || null,
    payload: payload.payload || {},
    created_by: actor ? { user_id: actor.user_id, full_name: actor.full_name } : null,
    created_at: nowIso,
    updated_at: nowIso,
    history: [{ action: 'created', at: nowIso, by: actor ? { user_id: actor.user_id, full_name: actor.full_name } : null }]
  };

  items.unshift(action);
  await writeAiWorkflowStore(items);
  return {
    ...action,
    upsert_result: {
      operation: 'created',
      reason: 'Đã tạo mới workflow action'
    }
  };
}

async function upsertDemandCoordinationActions(payload = {}, actor = null) {
  const source = String(payload?.source || 'database').trim().toLowerCase() || 'database';
  const period = String(payload?.period || 'week').trim().toLowerCase() || 'week';
  const group = String(payload?.group || 'category').trim().toLowerCase() || 'category';
  const dateBucket = String(payload?.date_bucket || new Date().toISOString().slice(0, 10)).trim();
  const inputItems = Array.isArray(payload?.items) ? payload.items : [];

  if (inputItems.length === 0) {
    return {
      created_count: 0,
      updated_count: 0,
      skipped_count: 0,
      items: []
    };
  }

  const items = [];
  for (const row of inputItems) {
    const target = String(row?.target_key || row?.target_label || '').trim();
    if (!target) {
      items.push({
        status: 'skipped',
        reason: 'Thiếu target_key để tạo điều phối',
        target_key: null
      });
      continue;
    }

    const dedupeKey = `demand|${source}|${period}|${group}|${target}|${dateBucket}`;
    const predictedUsage = Math.max(0, Number(row?.predicted_usage || 0));
    const availableStock = Math.max(0, Number(row?.available_stock || 0));
    const shortage = Math.max(0, Number(row?.shortage || (predictedUsage - availableStock)));
    const confidence = Number(row?.confidence ?? 0.78);
    const priority = String(row?.priority || row?.risk_level || (shortage > 0 ? 'P1' : 'P3')).toUpperCase();

    try {
      const upserted = await createAiWorkflowAction({
        category: 'demand_coordination',
        action_type: 'demand_plan',
        dedupe_key: dedupeKey,
        status: 'new',
        title: `Điều phối nhu cầu: ${row?.target_label || target}`,
        description: String(row?.note || `Dự báo ${predictedUsage}, tồn ${availableStock}, thiếu hụt ${shortage}.`).trim(),
        priority,
        confidence,
        risk_level: String(row?.risk_level || priority || 'P3').toUpperCase(),
        source_ref: {
          source,
          period,
          group,
          target,
          target_label: row?.target_label || target
        },
        payload: {
          shortage,
          predicted_usage: predictedUsage,
          available_stock: availableStock,
          confidence,
          inferred_from_training: Boolean(row?.inferred_from_training),
          date_bucket: dateBucket,
          note: String(row?.note || '').trim() || null
        }
      }, actor);

      const operation = String(upserted?.upsert_result?.operation || 'updated').toLowerCase();
      items.push({
        status: operation === 'created' ? 'created' : 'updated',
        reason: upserted?.upsert_result?.reason || null,
        action_id: upserted?.action_id,
        target_key: target,
        dedupe_key: dedupeKey
      });
    } catch (error) {
      items.push({
        status: 'skipped',
        reason: error?.message || 'Không thể upsert action điều phối',
        target_key: target,
        dedupe_key: dedupeKey
      });
    }
  }

  const createdCount = items.filter((item) => item.status === 'created').length;
  const updatedCount = items.filter((item) => item.status === 'updated').length;
  const skippedCount = items.filter((item) => item.status === 'skipped').length;

  return {
    created_count: createdCount,
    updated_count: updatedCount,
    skipped_count: skippedCount,
    items
  };
}

async function listAiWorkflowActions(query = {}) {
  const store = await readAiWorkflowStore();
  const statusFilter = String(query.status || '').trim().toLowerCase();
  const categoryFilter = String(query.category || '').trim().toLowerCase();
  const q = String(query.q || '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(200, Number(query.limit || 80)));

  let items = Array.isArray(store.items) ? [...store.items] : [];
  if (statusFilter) items = items.filter((item) => normalizeAiWorkflowStatus(item?.status, 'new') === statusFilter);
  if (categoryFilter) items = items.filter((item) => String(item?.category || '').toLowerCase() === categoryFilter);
  if (q) {
    items = items.filter((item) => {
      const text = `${item?.title || ''} ${item?.description || ''} ${item?.risk_level || ''}`.toLowerCase();
      return text.includes(q);
    });
  }

  items.sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0));
  const clipped = items.slice(0, limit);
  return {
    items: clipped,
    summary: buildActionSummary(items)
  };
}

async function updateAiWorkflowAction(actionId, payload = {}, actor = null) {
  const normalizedActionId = String(actionId || '').trim();
  if (!normalizedActionId) {
    const error = new Error('Thiếu action_id');
    error.status = 400;
    throw error;
  }

  const store = await readAiWorkflowStore();
  const items = Array.isArray(store.items) ? [...store.items] : [];
  const idx = items.findIndex((item) => String(item?.action_id || '') === normalizedActionId);
  if (idx < 0) {
    const error = new Error('Không tìm thấy action');
    error.status = 404;
    throw error;
  }

  const target = items[idx];
  const nowIso = new Date().toISOString();
  const nextStatus = payload.status ? normalizeAiWorkflowStatus(payload.status, normalizeAiWorkflowStatus(target.status, 'new')) : normalizeAiWorkflowStatus(target.status, 'new');
  const history = Array.isArray(target.history) ? [...target.history] : [];
  history.push({
    action: 'status_changed',
    from: normalizeAiWorkflowStatus(target.status, 'new'),
    to: nextStatus,
    at: nowIso,
    by: actor ? { user_id: actor.user_id, full_name: actor.full_name } : null,
    note: payload.note || null
  });

  items[idx] = {
    ...target,
    status: nextStatus,
    resolution_note: payload.note != null ? String(payload.note) : target.resolution_note || null,
    updated_at: nowIso,
    history
  };

  await writeAiWorkflowStore(items);
  return items[idx];
}

function validateStockWorkflowCompletion(workflow, payload = {}) {
  const type = normalizeStockWorkflowType(workflow?.type, 'shortage_request');
  if (type === 'shortage_request') {
    const receivedQuantity = Number(payload?.received_quantity);
    if (!Number.isFinite(receivedQuantity) || receivedQuantity <= 0) {
      const error = new Error('Không thể hoàn tất phiếu nhập kho khi thiếu received_quantity > 0');
      error.status = 400;
      throw error;
    }
    return;
  }

  const actualReplacementCost = Number(payload?.actual_replacement_cost);
  if (!Number.isFinite(actualReplacementCost) || actualReplacementCost <= 0) {
    const error = new Error('Không thể hoàn tất phiếu thay thế khi thiếu actual_replacement_cost > 0');
    error.status = 400;
    throw error;
  }
}

async function applyStockWorkflowCompletionSideEffects(workflow, payload = {}, actor = null) {
  const equipmentId = String(workflow?.equipment_id || '').trim();
  if (!equipmentId) return { synchronized: false };

  const type = normalizeStockWorkflowType(workflow?.type, 'shortage_request');
  const actorName = actor?.full_name || actor?.user_id || 'Hệ thống';

  if (type === 'shortage_request') {
    const receivedQuantity = Math.max(0, Number(payload?.received_quantity || 0));
    const reasonText = String(payload?.note || workflow?.description || 'Hoàn tất phiếu nhập kho AI').slice(0, 240);

    await prisma.inventory.upsert({
      where: { equipment_id: equipmentId },
      create: {
        equipment_id: equipmentId,
        current_quantity: receivedQuantity,
        min_threshold: 0
      },
      update: {
        current_quantity: { increment: receivedQuantity }
      }
    });

    await prisma.equipment.update({
      where: { equipment_id: equipmentId },
      data: {
        current_quantity: { increment: receivedQuantity },
        updated_at: new Date()
      }
    }).catch(() => null);

    await prisma.stockTransaction.create({
      data: {
        equipment_id: equipmentId,
        type: 'in',
        quantity: receivedQuantity,
        date: new Date().toISOString().slice(0, 10),
        reason: `${reasonText} · Người thực hiện: ${actorName}`
      }
    }).catch(() => null);

    return {
      synchronized: true,
      sync_type: 'inventory_restocked',
      received_quantity: receivedQuantity
    };
  }

  const replacementEquipmentId = String(payload?.replacement_equipment_id || '').trim() || null;
  const actualReplacementCost = Math.max(0, Number(payload?.actual_replacement_cost || 0));
  const actualRepairCost = Number(payload?.actual_repair_cost || 0);
  const note = String(payload?.note || workflow?.description || 'Hoàn tất thay thế AI').slice(0, 240);

  await prisma.equipment.update({
    where: { equipment_id: equipmentId },
    data: {
      status: 'Đã thay thế',
      replacement_cost: actualReplacementCost > 0 ? actualReplacementCost : undefined,
      repair_cost: Number.isFinite(actualRepairCost) && actualRepairCost >= 0 ? actualRepairCost : undefined,
      updated_at: new Date()
    }
  }).catch(() => null);

  if (replacementEquipmentId) {
    await prisma.equipment.update({
      where: { equipment_id: replacementEquipmentId },
      data: {
        status: 'Sẵn sàng',
        updated_at: new Date()
      }
    }).catch(() => null);
  }

  await prisma.maintenanceRecord.create({
    data: {
      record_id: uuid(),
      equipment_id: equipmentId,
      maintenance_date: new Date().toISOString().slice(0, 10),
      technician: actorName,
      content: 'Thực hiện thay thế thiết bị theo workflow AI',
      cost: actualReplacementCost,
      note,
      status: 'completed',
      actions: [{
        action: 'replacement_completed',
        at: new Date().toISOString(),
        replacement_equipment_id: replacementEquipmentId,
        actual_replacement_cost: actualReplacementCost,
        actual_repair_cost: Number.isFinite(actualRepairCost) ? actualRepairCost : null,
        actor: { user_id: actor?.user_id || null, full_name: actor?.full_name || null }
      }]
    }
  }).catch(() => null);

  return {
    synchronized: true,
    sync_type: 'replacement_completed',
    replacement_equipment_id: replacementEquipmentId,
    actual_replacement_cost: actualReplacementCost
  };
}

async function createStockWorkflow(payload = {}, actor = null) {
  const equipmentId = String(payload?.equipment_id || '').trim();
  if (!equipmentId) {
    const error = new Error('Thiếu equipment_id');
    error.status = 400;
    throw error;
  }

  const type = normalizeStockWorkflowType(payload?.type, 'shortage_request');
  const status = normalizeStockWorkflowStatus(payload?.status, 'draft');
  const title = String(payload?.title || (type === 'shortage_request' ? 'Phiếu đề nghị nhập kho' : 'Phiếu đề nghị thay thế')).trim();
  if (!title) {
    const error = new Error('Thiếu title');
    error.status = 400;
    throw error;
  }

  const store = await readStockWorkflowStore();
  const items = Array.isArray(store.items) ? [...store.items] : [];
  const duplicate = items.find((item) => (
    String(item?.equipment_id || '').trim() === equipmentId
    && normalizeStockWorkflowType(item?.type, 'shortage_request') === type
    && STOCK_WORKFLOW_OPEN_STATUSES.has(normalizeStockWorkflowStatus(item?.status, 'draft'))
  ));

  if (duplicate) {
    const error = new Error('Đã tồn tại workflow mở cùng equipment_id và type');
    error.status = 409;
    throw error;
  }

  const nowIso = new Date().toISOString();
  const workflow = {
    workflow_id: uuid(),
    equipment_id: equipmentId,
    type,
    recommended_action: type,
    title,
    description: String(payload?.description || '').trim(),
    status,
    priority: String(payload?.priority || 'medium').toLowerCase(),
    confidence_score: payload?.confidence_score != null ? Number(payload.confidence_score) : null,
    reason_codes: Array.isArray(payload?.reason_codes) ? payload.reason_codes.map((x) => String(x)) : [],
    data_quality_flag: String(payload?.data_quality_flag || 'normal').toLowerCase(),
    temporary_assessment: Boolean(payload?.temporary_assessment),
    source_ref: payload?.source_ref && typeof payload.source_ref === 'object' ? payload.source_ref : null,
    payload: payload?.payload && typeof payload.payload === 'object' ? payload.payload : {},
    created_by: actor ? { user_id: actor.user_id || null, full_name: actor.full_name || null } : null,
    approved_by: null,
    completed_by: null,
    created_at: nowIso,
    updated_at: nowIso,
    history: [{
      action: 'created',
      status,
      at: nowIso,
      by: actor ? { user_id: actor.user_id || null, full_name: actor.full_name || null } : null,
      note: payload?.note ? String(payload.note) : null
    }]
  };

  items.unshift(workflow);
  await writeStockWorkflowStore(items);
  return workflow;
}

async function listStockWorkflows(query = {}) {
  const store = await readStockWorkflowStore();
  const statusFilter = String(query?.status || '').trim().toLowerCase();
  const typeFilter = String(query?.type || '').trim().toLowerCase();
  const equipmentIdFilter = String(query?.equipment_id || '').trim();
  const limit = Math.max(1, Math.min(300, Number(query?.limit || 120)));

  let items = Array.isArray(store.items) ? [...store.items] : [];
  if (statusFilter) items = items.filter((item) => normalizeStockWorkflowStatus(item?.status, 'draft') === statusFilter);
  if (typeFilter) items = items.filter((item) => normalizeStockWorkflowType(item?.type, 'shortage_request') === typeFilter);
  if (equipmentIdFilter) items = items.filter((item) => String(item?.equipment_id || '').trim() === equipmentIdFilter);

  items.sort((a, b) => new Date(b?.updated_at || b?.created_at || 0) - new Date(a?.updated_at || a?.created_at || 0));
  const clipped = items.slice(0, limit);

  return {
    items: clipped,
    summary: buildStockWorkflowSummary(items)
  };
}

async function updateStockWorkflowStatus(workflowId, payload = {}, actor = null) {
  const normalizedWorkflowId = String(workflowId || '').trim();
  if (!normalizedWorkflowId) {
    const error = new Error('Thiếu workflow_id');
    error.status = 400;
    throw error;
  }

  const store = await readStockWorkflowStore();
  const items = Array.isArray(store.items) ? [...store.items] : [];
  const index = items.findIndex((item) => String(item?.workflow_id || '') === normalizedWorkflowId);
  if (index < 0) {
    const error = new Error('Không tìm thấy workflow tồn kho/thay thế');
    error.status = 404;
    throw error;
  }

  const current = items[index];
  const currentStatus = normalizeStockWorkflowStatus(current?.status, 'draft');
  const nextStatus = normalizeStockWorkflowStatus(payload?.status, currentStatus);

  if (nextStatus !== currentStatus) {
    const allowed = STOCK_WORKFLOW_TRANSITIONS[currentStatus] || new Set();
    if (!allowed.has(nextStatus)) {
      const error = new Error(`Không hợp lệ: ${currentStatus} -> ${nextStatus}`);
      error.status = 400;
      throw error;
    }
  }

  if (nextStatus === 'completed' && currentStatus !== 'completed') {
    validateStockWorkflowCompletion(current, payload);
  }

  const nowIso = new Date().toISOString();
  const history = Array.isArray(current?.history) ? [...current.history] : [];
  history.push({
    action: 'status_changed',
    from: currentStatus,
    to: nextStatus,
    at: nowIso,
    by: actor ? { user_id: actor.user_id || null, full_name: actor.full_name || null } : null,
    note: payload?.note ? String(payload.note) : null
  });

  let synchronization = null;
  if (nextStatus === 'completed' && currentStatus !== 'completed') {
    synchronization = await applyStockWorkflowCompletionSideEffects(current, payload, actor);
  }

  const mergedPayload = {
    ...(current?.payload && typeof current.payload === 'object' ? current.payload : {}),
    ...(payload?.payload && typeof payload.payload === 'object' ? payload.payload : {}),
    ...(payload?.received_quantity != null ? { received_quantity: Number(payload.received_quantity) } : {}),
    ...(payload?.actual_replacement_cost != null ? { actual_replacement_cost: Number(payload.actual_replacement_cost) } : {}),
    ...(payload?.actual_repair_cost != null ? { actual_repair_cost: Number(payload.actual_repair_cost) } : {}),
    ...(payload?.replacement_equipment_id ? { replacement_equipment_id: String(payload.replacement_equipment_id).trim() } : {})
  };

  items[index] = {
    ...current,
    status: nextStatus,
    resolution_note: payload?.note != null ? String(payload.note) : (current?.resolution_note || null),
    approved_by: nextStatus === 'approved'
      ? (actor ? { user_id: actor.user_id || null, full_name: actor.full_name || null } : current?.approved_by || null)
      : current?.approved_by || null,
    completed_by: nextStatus === 'completed'
      ? (actor ? { user_id: actor.user_id || null, full_name: actor.full_name || null } : current?.completed_by || null)
      : current?.completed_by || null,
    payload: mergedPayload,
    updated_at: nowIso,
    history
  };

  await writeStockWorkflowStore(items);

  return {
    ...items[index],
    synchronization,
    recompute_hint: nextStatus === 'completed'
      ? 'Đã cập nhật dữ liệu vận hành, cần gọi /ai/stock/recompute để làm mới phân tích AI'
      : null
  };
}

async function recomputeStockReplacementIntelligence(options = {}) {
  const dashboard = await equipmentForecastFromDatabase(options || {});
  const workflows = await listStockWorkflows({ limit: 300 });
  return {
    recomputed_at: new Date().toISOString(),
    stock_forecast: dashboard?.stock_forecast || {},
    replacement_recommendation: dashboard?.replacement_recommendation || {},
    summary: {
      workflow_open: workflows?.summary?.open || 0,
      workflow_total: workflows?.summary?.total || 0,
      high_risk_stock: dashboard?.stock_forecast?.summary?.high_risk_items || 0,
      urgent_replacement: dashboard?.replacement_recommendation?.summary?.urgent_replacement || 0
    }
  };
}

async function ensureAiHistoryTable() {
  if (aiHistoryTableReady) return;
  if (!aiHistoryTableInitPromise) {
    aiHistoryTableInitPromise = (async () => {
      const createIndexSafely = async (sql, indexName) => {
        try {
          await prisma.$executeRawUnsafe(sql);
        } catch (error) {
          const message = String(error?.message || '').toLowerCase();
          const duplicateNameError = message.includes('already exists') && message.includes(String(indexName).toLowerCase());
          const duplicateSqlState = message.includes('`23505`') || message.includes('`42p07`');
          if (duplicateNameError || duplicateSqlState) return;
          throw error;
        }
      };

      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS ai_equipment_prediction_runs (
          run_id TEXT PRIMARY KEY,
          equipment_id TEXT NOT NULL,
          equipment_name TEXT NOT NULL,
          serial_number TEXT,
          horizon INTEGER,
          ai_score INTEGER,
          maintenance_status TEXT,
          inventory_status TEXT,
          replacement_recommendation TEXT,
          prediction_source TEXT,
          suggested_order INTEGER,
          insight TEXT,
          run_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      // Compatible with legacy snapshots where prediction_source column may not exist.
      await prisma.$executeRawUnsafe('ALTER TABLE ai_equipment_prediction_runs ADD COLUMN IF NOT EXISTS prediction_source TEXT;');

      await createIndexSafely('CREATE INDEX IF NOT EXISTS idx_ai_pred_runs_run_at ON ai_equipment_prediction_runs (run_at DESC);', 'idx_ai_pred_runs_run_at');
      await createIndexSafely('CREATE INDEX IF NOT EXISTS idx_ai_pred_runs_equipment ON ai_equipment_prediction_runs (equipment_id);', 'idx_ai_pred_runs_equipment');
      await createIndexSafely('CREATE INDEX IF NOT EXISTS idx_ai_pred_runs_source ON ai_equipment_prediction_runs (prediction_source);', 'idx_ai_pred_runs_source');

      // Compatible with older DB snapshots where timestamp defaults were not set.
      await prisma.$executeRawUnsafe('ALTER TABLE ai_equipment_prediction_runs ALTER COLUMN run_at SET DEFAULT NOW();');
      await prisma.$executeRawUnsafe('ALTER TABLE ai_equipment_prediction_runs ALTER COLUMN created_at SET DEFAULT NOW();');
      await prisma.$executeRawUnsafe('ALTER TABLE ai_equipment_prediction_runs ALTER COLUMN updated_at SET DEFAULT NOW();');
      await prisma.$executeRawUnsafe('UPDATE ai_equipment_prediction_runs SET run_at = NOW() WHERE run_at IS NULL;');
      await prisma.$executeRawUnsafe('UPDATE ai_equipment_prediction_runs SET created_at = NOW() WHERE created_at IS NULL;');
      await prisma.$executeRawUnsafe('UPDATE ai_equipment_prediction_runs SET updated_at = NOW() WHERE updated_at IS NULL;');
      await prisma.$executeRawUnsafe('ALTER TABLE ai_equipment_prediction_runs ALTER COLUMN run_at SET NOT NULL;');
      await prisma.$executeRawUnsafe('ALTER TABLE ai_equipment_prediction_runs ALTER COLUMN created_at SET NOT NULL;');
      await prisma.$executeRawUnsafe('ALTER TABLE ai_equipment_prediction_runs ALTER COLUMN updated_at SET NOT NULL;');

      aiHistoryTableReady = true;
    })();
  }

  try {
    await aiHistoryTableInitPromise;
  } finally {
    aiHistoryTableInitPromise = null;
  }
}

async function callExternalAi(path, payload) {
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

async function callExternalAiGet(path) {
  if (!AI_SERVICE_BASE_URL) return null;

  try {
    const { data } = await axios.get(`${AI_SERVICE_BASE_URL}${path}`, {
      timeout: AI_SERVICE_TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' }
    });
    return data;
  } catch {
    return null;
  }
}

async function safeTrainingEquipmentUsageFindMany(args = {}) {
  try {
    return await prisma.trainingEquipmentUsage.findMany(args);
  } catch (error) {
    const message = String(error?.message || '').toLowerCase();
    const isMissingTable = error?.code === 'P2021' || message.includes('training_equipment_usage') || message.includes('does not exist');
    if (isMissingTable) {
      return [];
    }
    throw error;
  }
}

async function listFitnessRecords() {
  return prisma.fitnessRecord.findMany({ orderBy: { created_at: 'desc' } });
}

async function maintenanceForecast(payload) {
  const equipment = await prisma.equipment.findUnique({ where: { equipment_id: payload.equipment_id } });
  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị');
    error.status = 404;
    throw error;
  }

  const [usageLogs, maintenanceLogs, health] = await Promise.all([
    prisma.usageLog.findMany({ where: { equipment_id: payload.equipment_id }, orderBy: { start_time: 'asc' } }),
    prisma.maintenanceLog.findMany({ where: { equipment_id: payload.equipment_id }, orderBy: { maintenance_date: 'asc' } }),
    maintenanceHealthRealtime({ equipment_id: payload.equipment_id })
  ]);

  const parsedDates = maintenanceLogs
    .map((row) => new Date(row.maintenance_date))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => a - b);

  const totalUsageCount = usageLogs.reduce((sum, row) => sum + Number(row.quantity_used || 0), 0);
  const totalUsageHours = usageLogs.reduce((sum, row) => sum + Number(row.duration || 0), 0);
  const lastMaintenanceDate = parsedDates.length ? toYmd(parsedDates[parsedDates.length - 1]) : (equipment.last_maintenance || null);
  const nextMaintenanceDue = equipment.next_maintenance_due || null;
  const repairHistoryCount = maintenanceLogs.length;

  let average_interval_days = 45;
  if (parsedDates.length >= 2) {
    const intervals = [];
    for (let idx = 1; idx < parsedDates.length; idx += 1) {
      const diffDays = Math.max(1, Math.round((parsedDates[idx] - parsedDates[idx - 1]) / (1000 * 60 * 60 * 24)));
      intervals.push(diffDays);
    }
    average_interval_days = Math.max(15, Math.round(average(intervals)));
  }

  const lastMaintenance = parsedDates.length ? parsedDates[parsedDates.length - 1] : new Date();
  const predicted_date = toYmd(addDays(lastMaintenance, average_interval_days));
  const risk_level = health.status === 'CRITICAL' ? 'Cao' : health.status === 'WARNING' ? 'Trung bình' : 'Thấp';
  const explain = [
    ...(health.explain || []),
    `Chu kỳ bảo trì trung bình: ${average_interval_days} ngày.`,
    `Tần suất sử dụng: ${totalUsageCount} lượt, ${Number(totalUsageHours.toFixed(2))} giờ vận hành.`,
    `Lịch sử sửa chữa/bảo dưỡng: ${repairHistoryCount} lần.`,
    `Bảo dưỡng gần nhất: ${lastMaintenanceDate || '--'}; hạn tiếp theo: ${nextMaintenanceDue || '--'}.`,
    `Điểm tình trạng/hao mòn hiện tại: ${Number(equipment.condition_score || 0)}% condition score.`
  ];

  const insight = {
    equipment_id: equipment.equipment_id,
    equipment_name: equipment.name,
    predicted_date,
    average_interval_days,
    risk_level,
    health_score: health.healthScore,
    explain,
    rationale: explain.join(' '),
    ai_insight: health.status === 'CRITICAL'
      ? 'Rủi ro cao, cần ưu tiên bảo trì ngay.'
      : 'Theo dõi chu kỳ bảo trì và mức sử dụng để giảm rủi ro.'
  };

  const predictionData = {
    equipment_id: equipment.equipment_id,
    equipment_name: equipment.name,
    average_interval_days: insight.average_interval_days,
    predicted_date: insight.predicted_date,
    risk_level: insight.risk_level,
    rationale: insight.rationale || insight.ai_insight
  };

  const existing = await prisma.maintenancePrediction.findFirst({
    where: { equipment_id: equipment.equipment_id, status: 'pending' }
  });
  if (existing) {
    await prisma.maintenancePrediction.update({
      where: { prediction_id: existing.prediction_id },
      data: {
        predicted_date: predictionData.predicted_date,
        average_interval_days: predictionData.average_interval_days,
        risk_level: predictionData.risk_level,
        rationale: predictionData.rationale,
        equipment_name: predictionData.equipment_name
      }
    });
  } else {
    await prisma.maintenancePrediction.create({ data: predictionData });
  }

  return { ...insight, ...predictionData };
}

async function forecastUsage(payload) {
  if (!payload?.equipment_id) {
    const error = new Error('Thiếu equipment_id');
    error.status = 400;
    throw error;
  }

  const equipment = await prisma.equipment.findUnique({ where: { equipment_id: payload.equipment_id } });
  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị');
    error.status = 404;
    throw error;
  }

  const [usageLogs, realtime] = await Promise.all([
    prisma.usageLog.findMany({ where: { equipment_id: payload.equipment_id }, orderBy: { start_time: 'asc' } }),
    forecastDemandRealtime({
      equipment_id: payload.equipment_id,
      unit: equipment.unit,
      unit_size: Number(payload.unit_size || 0)
    })
  ]);

  const periodDays = Number(payload.period_days || 30);
  const history = usageLogs.map((row) => Number(row.quantity_used || 0));
  const avgDailyUsage = history.length ? Number((average(history) / 7).toFixed(2)) : 0;
  const predictedUsage = Number(
    (periodDays <= 30
      ? (realtime.forecast_30_days || []).slice(0, periodDays).reduce((sum, val) => sum + Number(val || 0), 0)
      : (realtime.forecast_90_days || []).slice(0, Math.min(90, periodDays)).reduce((sum, val) => sum + Number(val || 0), 0)
    ).toFixed(2)
  );

  return {
    equipment_id: equipment.equipment_id,
    period_days: periodDays,
    avg_daily_usage: avgDailyUsage,
    trend: realtime.forecast?.[2] > realtime.forecast?.[0] ? 1 : 0,
    trend_label: realtime.forecast?.[2] > realtime.forecast?.[0] ? 'increasing' : 'stable',
    predicted_usage: predictedUsage,
    forecast_30_days: realtime.forecast_30_days || [],
    forecast_90_days: realtime.forecast_90_days || [],
    confidence: 0.82,
    insight: 'Dự báo dựa trên lịch sử sử dụng, huấn luyện, thời tiết và quy mô đơn vị.',
    context_insights: realtime.reason || realtime.explain || [],
    explain: realtime.explain || []
  };
}

async function replacementRecommendation(payload) {
  const equipmentId = payload.equipment_id || payload.equipment?.equipment_id;
  const equipment = equipmentId
    ? await prisma.equipment.findUnique({ where: { equipment_id: equipmentId } })
    : null;
  const fallbackYearsUsed = equipment?.allocation_year
    ? Math.max(0, new Date().getFullYear() - Number(equipment.allocation_year))
    : 0;
  const yearsUsed = Number(payload.years_used ?? payload.yearsUsed ?? fallbackYearsUsed);

  const result = await replacementRealtime({
    equipment_id: equipmentId,
    lifespan: Number(payload.lifespan || payload.expected_lifespan_years || equipment?.expected_lifespan_years || 10),
    years_used: yearsUsed,
    maintenance_cost: Number(payload.maintenance_cost || payload.maintenance_cost_total || equipment?.repair_cost || 0),
    maintenance_cost_total: Number(payload.maintenance_cost_total || payload.maintenance_cost || equipment?.repair_cost || 0),
    replacement_cost: Number(payload.replacement_cost || equipment?.replacement_cost || 0)
  });

  return {
    ...result,
    equipment_name: equipment?.name || payload.equipment_name || null,
    confidence: result.recommendation === 'REPLACE' ? 0.9 : 0.78,
    health_score: Number(payload.health_score || equipment?.condition_score || 80),
    years_used: yearsUsed,
    lifespan: Number(payload.lifespan || payload.expected_lifespan_years || equipment?.expected_lifespan_years || 10),
    maintenance_cost_total: Number(result?.maintenance_cost_total || 0),
    replacement_cost: Number(result?.replacement_cost || 0),
    repair_ratio: Number(result?.repair_ratio || 0),
    is_repair_over_replacement: Boolean(result?.is_repair_over_replacement),
    reasoning: Array.isArray(result?.reasoning) ? result.reasoning : []
  };
}

async function aiExplain(payload) {
  const equipmentId = payload.equipment_id || payload.equipment?.equipment_id;
  const equipment = equipmentId
    ? await prisma.equipment.findUnique({ where: { equipment_id: equipmentId } })
    : null;

  const usageCount = Number(payload.usage_count || equipment?.usage_count || 0);
  const yearsUsed = Number(payload.years_used || payload.yearsUsed || 0);
  const lifespan = Number(payload.lifespan || payload.expected_lifespan_years || equipment?.expected_lifespan_years || 10);
  const weather = String(payload.weather || '').toLowerCase();

  const explain = [];
  if (usageCount > 0) explain.push(`Dùng ${usageCount} lần.`);
  if (yearsUsed > 0) explain.push(`Đã sử dụng ${yearsUsed}/${lifespan} năm.`);
  if (weather && ['rainy', 'storm', 'windy', 'mưa'].some((token) => weather.includes(token))) {
    explain.push('Thời tiết xấu làm tăng hao mòn thiết bị.');
  }
  if (Array.isArray(payload.factors) && payload.factors.length) {
    explain.push(...payload.factors.slice(0, 4));
  }
  if (!explain.length) {
    explain.push('AI đánh giá dựa trên lịch sử sử dụng, huấn luyện và tình trạng thiết bị.');
  }

  return {
    equipment_id: equipmentId || null,
    equipment_name: equipment?.name || payload.equipment_name || null,
    summary: payload?.prediction?.rationale || 'Giải thích AI theo dữ liệu thực tế của trang bị.',
    explanation: explain,
    factors: payload.factors || [
      'Mức sử dụng theo thời gian',
      'Tần suất huấn luyện',
      'Điều kiện thời tiết',
      'Tuổi thọ thiết bị'
    ],
    next_actions: [
      'Theo dõi xu hướng sử dụng hàng tuần',
      'Ưu tiên bảo trì khi health score dưới 60',
      'Xem xét thay thế nếu chi phí sửa vượt ngưỡng'
    ],
    explain
  };
}

// ---------------------------------------------------------------------------
// In-process AI (no external service)
// ---------------------------------------------------------------------------

function forecastUsageInProcess(payload) {
  const history = payload.usageHistory || payload.usage_history || [];
  const training = Boolean(payload.training);
  const unitSize = Number(payload.unitSize || payload.unit_size || 0);

  const avg = history.length ? history.reduce((s, n) => s + Number(n || 0), 0) / history.length : 0;
  let adjusted = avg * (training ? 1.2 : 1);
  if (unitSize >= 150) adjusted *= 1.3; else if (unitSize >= 100) adjusted *= 1.15;

  const trendLabel = history.length >= 2 && history[history.length - 1] > history[history.length - 2] ? 'increasing' : 'stable';
  const horizon = Math.max(5, Math.min(7, history.length || 5));
  const forecast = Array.from({ length: horizon }).map((_, idx) => {
    const val = trendLabel === 'increasing' ? adjusted * (1 + 0.05 * idx) : adjusted;
    return Number(val.toFixed(2));
  });

  return {
    forecast,
    trend: trendLabel
  };
}

function maintenancePredictInProcess(payload) {
  const usageCount = Number(payload.usage_count || payload.usageCount || 0);
  const maxUsage = Number(payload.max_usage_limit || payload.maxUsageLimit || 1);
  const lastMaintenanceDays = Number(payload.last_maintenance_days || payload.lastMaintenanceDays || 0);

  const usageRatio = usageCount / Math.max(1, maxUsage);
  let status = 'OK';
  if (usageRatio > 1) status = 'CRITICAL';
  else if (usageRatio > 0.8) status = 'WARNING';

  const usageScore = Math.min(100, usageRatio * 100);
  const maintenanceScore = Math.min(100, (lastMaintenanceDays / 180) * 100);
  const healthScore = Number((0.5 * (100 - usageScore) + 0.5 * (100 - maintenanceScore)).toFixed(2));

  return {
    healthScore,
    status,
    message: status === 'CRITICAL' ? 'Thiết bị cần bảo trì gấp' : status === 'WARNING' ? 'Theo dõi và lên lịch sớm' : 'Ổn định'
  };
}

function inventoryOptimizeInProcess(payload) {
  const current = Number(payload.current_stock || payload.currentStock || 0);
  const avgDaily = Number(payload.avg_daily_usage || payload.avgDailyUsage || 0.01);
  const leadTime = Number(payload.lead_time || payload.leadTime || 0);
  const daysLeft = current / avgDaily;
  const status = daysLeft < leadTime ? 'LOW' : 'ENOUGH';
  const suggestedOrder = Math.round(avgDaily * leadTime * 1.2);
  return { daysLeft: Number(daysLeft.toFixed(2)), status, suggestedOrder };
}

module.exports.forecastUsageInProcess = forecastUsageInProcess;
module.exports.maintenancePredictInProcess = maintenancePredictInProcess;
module.exports.inventoryOptimizeInProcess = inventoryOptimizeInProcess;

async function listPredictions(query = {}) {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.risk_level) where.risk_level = query.risk_level;
  if (query.equipment_id) where.equipment_id = query.equipment_id;
  return prisma.maintenancePrediction.findMany({
    where,
    orderBy: { created_at: 'desc' },
    include: { equipment: true }
  });
}

async function updatePredictionStatus(predictionId, status) {
  return prisma.maintenancePrediction.update({
    where: { prediction_id: predictionId },
    data: { status }
  });
}

async function deletePrediction(predictionId) {
  return prisma.maintenancePrediction.delete({
    where: { prediction_id: predictionId }
  });
}

async function predictionStats() {
  const [total, pending, resolved, dismissed] = await Promise.all([
    prisma.maintenancePrediction.count(),
    prisma.maintenancePrediction.count({ where: { status: 'pending' } }),
    prisma.maintenancePrediction.count({ where: { status: 'resolved' } }),
    prisma.maintenancePrediction.count({ where: { status: 'dismissed' } })
  ]);
  const byRisk = await prisma.maintenancePrediction.groupBy({
    by: ['risk_level'],
    _count: true
  });
  return { total, pending, resolved, dismissed, byRisk };
}

function buildTrainingByMonthForUnit(trainingByUnitMonth, unitId) {
  const result = {};
  Object.entries(trainingByUnitMonth).forEach(([key, value]) => {
    const [kUnitId, month] = key.split('::');
    if (kUnitId === unitId) {
      result[month] = value;
    }
  });
  return result;
}

function buildWeatherByMonth(weatherByMonth) {
  const result = {};
  Object.entries(weatherByMonth).forEach(([month, value]) => {
    const avgTemp = value.temperature_samples?.length
      ? value.temperature_samples.reduce((sum, n) => sum + n, 0) / value.temperature_samples.length
      : 0;
    result[month] = {
      rainy_days: value.rainy_days || 0,
      avg_temperature: Number(avgTemp.toFixed(2))
    };
  });
  return result;
}

async function createAutoMaintenanceSchedules(results = []) {
  const created = [];

  for (const row of results) {
    if (!row.maintenance_forecast?.should_schedule_maintenance) {
      continue;
    }

    const suggestedDate = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)).toISOString().slice(0, 10);
    const reason = row.maintenance_forecast?.trigger
      ? `AI tự động xếp lịch: số lần dùng=${row.maintenance_forecast.trigger.usage_count}, quãng đường=${row.maintenance_forecast.trigger.total_run_km}, điểm tình trạng=${row.maintenance_forecast.trigger.condition_score}`
      : 'AI tự động xếp lịch theo phân tích rủi ro';

    const createdResult = await equipmentService.createMaintenanceSchedule({
      equipment_id: row.equipment_id,
      scheduled_date: suggestedDate,
      maintenance_type: 'Định kỳ',
      priority: 'Trung bình',
      technician_id: row.recommended_technician_id || null,
      technician: row.recommended_technician || row.technician || '',
      recommended_technician_id: row.recommended_technician_id || null,
      recommended_technician: row.recommended_technician || row.technician || '',
      recommended_team: row.recommended_team || null,
      assignment_status: row.assignment_status || null,
      assignment_status_label: row.assignment_status_label || null,
      assignment_source: row.assignment_source || null,
      note: reason,
      status: 'pending',
      source: 'ai'
    }, null, { skipDuplicate: true, duplicateWindowDays: 3 });

    if (!createdResult?.skipped && createdResult?.schedule) {
      created.push(createdResult.schedule);
    }
  }

  return created;
}

async function equipmentForecastFromDatabase(options = {}) {
  const [equipment, usageLogs, inventories, stockTransactions, predictions, maintenanceRecords, trainingSessions, maintenanceSchedules] = await Promise.all([
    prisma.equipment.findMany({ orderBy: { created_at: 'desc' } }),
    prisma.usageLog.findMany({ orderBy: { start_time: 'asc' } }),
    prisma.inventory.findMany(),
    prisma.stockTransaction.findMany({ orderBy: { date: 'asc' } }),
    prisma.maintenancePrediction.findMany({ orderBy: { created_at: 'desc' } }),
    prisma.maintenanceRecord.findMany({ orderBy: { maintenance_date: 'desc' } }),
    prisma.trainingSession.findMany({
      where: { status: { in: ['completed', 'in-progress', 'scheduled'] } },
      include: {
        results: {
          select: {
            result_id: true,
            soldier_id: true,
            present: true
          }
        },
        equipment_usages: {
          include: {
            equipment: {
              select: { equipment_id: true, category: true, unit: true, name: true }
            }
          }
        }
      }
    }),
    prisma.maintenanceSchedule.findMany({ orderBy: { updated_at: 'desc' } })
  ]);

  const demandForecast = buildDemandForecast(usageLogs, equipment, {
    trainingSessions,
    inventories,
    demand_period: options?.demand_period,
    demand_group_by: options?.demand_group_by,
    equipment_category: options?.equipment_category
  });
  const maintenanceIntelligence = buildMaintenanceIntelligence(equipment, predictions, maintenanceRecords, maintenanceSchedules);
  const stockForecast = buildStockForecast(equipment, inventories, stockTransactions);
  const replacementRecommendation = buildReplacementIntelligence(equipment, maintenanceRecords);
  const autoScheduleResult = {
    created: 0,
    skipped: 0,
    items: [],
    created_items: [],
    skipped_items: [],
    summary: {
      total_candidates: Array.isArray(maintenanceIntelligence.auto_schedule_suggestions)
        ? maintenanceIntelligence.auto_schedule_suggestions.length
        : 0,
      created: 0,
      skipped: 0
    },
    dry_run: true,
    created_schedule_count: 0
  };

  const alerts = [
    ...(maintenanceIntelligence.maintenance_alerts || []).map((row) => ({
      type: row.type,
      level: row.level,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name,
      message: row.message
    })),
    ...(stockForecast.low_stock_alerts || []).map((row) => ({
      type: 'low_stock',
      level: row.level,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name,
      message: row.message
    }))
  ];

  return {
    generated_at: new Date().toISOString(),
    summary: {
      total_equipment: equipment.length,
      total_alerts: alerts.length,
      high_maintenance_risk: maintenanceIntelligence.risk_summary?.high || 0,
      low_stock_items: stockForecast.summary?.high_risk_items || 0,
      actionable_count: maintenanceIntelligence.risk_summary?.actionable_total || 0,
      auto_suggestion_count: autoScheduleResult.summary.total_candidates || 0,
      created_schedule_count: 0
    },
    alerts,
    auto_maintenance_schedule: autoScheduleResult,
    demand_forecast: demandForecast,
    maintenance_intelligence: maintenanceIntelligence,
    stock_forecast: stockForecast,
    replacement_recommendation: replacementRecommendation
  };
}

function parseCsvLine(line = '') {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    const next = line[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
      continue;
    }

    current += ch;
  }

  cells.push(current.trim());
  return cells;
}

async function equipmentForecastFromCsv(csvData, options = {}) {
  if (!csvData || !String(csvData).trim()) {
    const error = new Error('Thiếu dữ liệu CSV để phân tích');
    error.status = 400;
    throw error;
  }

  const lines = String(csvData)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    const error = new Error('Dữ liệu CSV không hợp lệ hoặc không có dòng dữ liệu');
    error.status = 400;
    throw error;
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const rows = lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx];
    });
    return obj;
  });

  const pick = (row, keys, fallback = null) => {
    const found = keys.find((k) => row[k] !== undefined && row[k] !== '');
    return found ? row[found] : fallback;
  };

  const equipmentRows = rows.map((row, idx) => ({
    equipment_id: String(pick(row, ['equipment_id', 'id', 'ma_tb'], `CSV-${idx + 1}`)),
    name: String(pick(row, ['name', 'equipment_name', 'ten_tb'], `Thiết bị ${idx + 1}`)),
    category: String(pick(row, ['category', 'nhom', 'loai'], 'Khác')),
    condition_score: Number(pick(row, ['condition_score', 'health_score', 'tinh_trang'], 75)) || 75,
    current_quantity: Number(pick(row, ['current_quantity', 'quantity', 'so_luong'], 0)) || 0,
    minimum_quantity: Number(pick(row, ['minimum_quantity', 'min_threshold', 'nguong_toi_thieu'], 0)) || 0,
    repair_cost: Number(pick(row, ['repair_cost', 'maintenance_cost'], 0)) || 0,
    replacement_cost: Number(pick(row, ['replacement_cost'], 0)) || 0,
    expected_lifespan_years: Number(pick(row, ['expected_lifespan_years', 'lifespan'], 10)) || 10,
    allocation_year: Number(pick(row, ['allocation_year', 'year'], new Date().getFullYear())) || new Date().getFullYear()
  }));

  const usageLogs = rows.map((row, idx) => ({
    equipment_id: String(pick(row, ['equipment_id', 'id', 'ma_tb'], `CSV-${idx + 1}`)),
    start_time: String(pick(row, ['date', 'start_time', 'usage_date'], new Date().toISOString().slice(0, 10))),
    quantity_used: Number(pick(row, ['usage_count', 'quantity_used', 'used', 'so_lan_dung'], 0)) || 0,
    unit_id: String(pick(row, ['unit_id', 'unit'], 'N/A'))
  }));

  const demandForecast = buildDemandForecast(usageLogs, equipmentRows, {
    demand_period: options?.demand_period,
    demand_group_by: options?.demand_group_by,
    equipment_category: options?.equipment_category
  });
  const maintenanceIntelligence = buildMaintenanceIntelligence(equipmentRows, []);
  const stockForecast = buildStockForecast(equipmentRows, [], []);
  const replacementRecommendation = buildReplacementIntelligence(equipmentRows);

  const alerts = [
    ...(maintenanceIntelligence.maintenance_alerts || []).map((row) => ({
      type: row.type,
      level: row.level,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name,
      message: row.message
    })),
    ...(stockForecast.low_stock_alerts || []).map((row) => ({
      type: 'low_stock',
      level: row.level,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name,
      message: row.message
    }))
  ];

  return {
    generated_at: new Date().toISOString(),
    summary: {
      total_equipment: equipmentRows.length,
      total_alerts: alerts.length,
      source: 'csv'
    },
    alerts,
    auto_maintenance_schedule: { created: 0, skipped: 0, items: [] },
    demand_forecast: demandForecast,
    maintenance_intelligence: maintenanceIntelligence,
    stock_forecast: stockForecast,
    replacement_recommendation: replacementRecommendation
  };
}

async function listAutoMaintenanceSchedules() {
  const [equipmentRows, predictions, openSchedules, maintenanceRecords] = await Promise.all([
    prisma.equipment.findMany({ orderBy: { created_at: 'desc' } }),
    prisma.maintenancePrediction.findMany({ orderBy: { created_at: 'desc' } }),
    prisma.maintenanceSchedule.findMany({
      where: {
        status: { in: ['pending', 'due', 'confirmed', 'in_progress', 'overdue'] }
      },
      select: {
        equipment_id: true,
        scheduled_date: true,
        status: true
      }
    }),
    prisma.maintenanceRecord.findMany({ orderBy: { maintenance_date: 'desc' } })
  ]);

  const intelligence = buildMaintenanceIntelligence(equipmentRows, predictions, maintenanceRecords, openSchedules);
  const suggestionCandidates = Array.isArray(intelligence?.auto_schedule_suggestions)
    ? intelligence.auto_schedule_suggestions
    : [];

  const equipmentById = new Map(equipmentRows.map((item) => [item.equipment_id, item]));
  const openScheduleByEquipment = openSchedules.reduce((acc, row) => {
    if (!row?.equipment_id) return acc;
    if (!acc[row.equipment_id]) acc[row.equipment_id] = [];
    acc[row.equipment_id].push(row);
    return acc;
  }, {});

  const now = new Date();
  const enrichedSuggestions = await Promise.all(suggestionCandidates.map(async (item) => {
      const equipment = equipmentById.get(item.equipment_id);
      if (!equipment) return null;

      const equipmentStatus = String(equipment.status || '').toLowerCase();
      if (equipmentStatus.includes('bảo dưỡng') || equipmentStatus.includes('dang bao duong')) {
        return null;
      }

      const existingOpen = openScheduleByEquipment[item.equipment_id] || [];
      if (existingOpen.length > 0) {
        return null;
      }

      const suggestedDate = new Date(item.suggested_date || now.toISOString().slice(0, 10));
      const daysUntilSuggested = Number.isNaN(suggestedDate.getTime())
        ? 0
        : Math.ceil((suggestedDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      const conditionScore = Number(equipment.condition_score || 0);
      const usageCount = Number(equipment.usage_count || 0);
      const usageThreshold = Number(equipment.usage_per_week || 1) * 4;
      const usagePressure = usageThreshold > 0 ? usageCount / usageThreshold : 0;

      const priorityRaw = String(item.priority || '').toLowerCase();
      const priorityWeight = priorityRaw === 'critical' ? 100 : priorityRaw === 'high' ? 70 : priorityRaw === 'medium' ? 45 : 20;
      const overdueBoost = item.days_left != null && Number(item.days_left) < 0 ? 35 : 0;
      const dueSoonBoost = item.days_left != null && Number(item.days_left) <= 7 ? 25 : 0;
      const conditionBoost = Math.max(0, (60 - conditionScore));
      const usageBoost = Math.max(0, Math.round((usagePressure - 1) * 20));
      const schedulingBoost = daysUntilSuggested <= 3 ? 15 : daysUntilSuggested <= 7 ? 8 : 0;

      const aiScore = priorityWeight + overdueBoost + dueSoonBoost + conditionBoost + usageBoost + schedulingBoost;

      const recommendation = await soldierService.recommendMaintenanceTechnician({
        unit: equipment.managing_unit || null,
        equipment_category: equipment.category || null,
        available_only: true
      }).catch(() => ({
        assignment_status: 'unassigned',
        assignment_status_label: 'Chưa phân công',
        assignment_source: 'ai_recommended',
        recommended_technician_id: null,
        recommended_technician: null,
        recommended_team: null
      }));

      const assignedTechnician = recommendation?.recommended_technician || equipment.manager || '';

      return {
        equipment_id: item.equipment_id,
        equipment_name: item.equipment_name || equipment.name,
        category: equipment.category,
        current_status: equipment.status,
        condition_score: conditionScore,
        usage_count: usageCount,
        usage_threshold: usageThreshold,
        suggested_date: item.suggested_date,
        maintenance_type: 'Định kỳ',
        priority: priorityRaw === 'critical' ? 'Cao' : priorityRaw === 'high' ? 'Cao' : priorityRaw === 'medium' ? 'Trung bình' : 'Thấp',
        recommended_technician_id: recommendation?.recommended_technician_id || null,
        recommended_technician: assignedTechnician,
        recommended_team: recommendation?.recommended_team || equipment.managing_unit || null,
        recommended_technician_score: recommendation?.score != null ? Number(recommendation.score) : null,
        recommended_technician_reason: recommendation?.reason || null,
        technician_availability_status: recommendation?.profile?.availability_status || null,
        technician_current_workload: recommendation?.profile?.current_workload != null
          ? Number(recommendation.profile.current_workload)
          : null,
        assignment_status: recommendation?.assignment_status || (assignedTechnician ? 'assigned' : 'unassigned'),
        assignment_status_label: recommendation?.assignment_status_label || (assignedTechnician ? 'Phân công thủ công' : 'Chưa phân công'),
        assignment_source: recommendation?.assignment_source || (assignedTechnician ? 'manual_assigned' : 'ai_recommended'),
        reason: item.reason,
        reason_factors: item.reason_factors || [],
        days_left: item.days_left ?? null,
        ai_score: aiScore,
        reliability_flags: {
          no_open_schedule: true,
          not_under_maintenance: true,
          data_quality: conditionScore > 0 ? 'normal' : 'partial'
        }
      };
    }))
    ;

  const normalizedSuggestions = enrichedSuggestions
    .filter(Boolean)
    .sort((a, b) => b.ai_score - a.ai_score)
    .slice(0, 30);

  return {
    generated_at: new Date().toISOString(),
    summary: {
      total_candidates: suggestionCandidates.length,
      total_after_filter: normalizedSuggestions.length,
      high_priority: normalizedSuggestions.filter((item) => item.priority === 'Cao').length,
      due_within_7_days: normalizedSuggestions.filter((item) => item.days_left != null && Number(item.days_left) <= 7).length
    },
    suggestions: normalizedSuggestions
  };
}

function toDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysBetween(fromDate, toDateValue) {
  const to = toDate(toDateValue);
  if (!to) return null;
  const diff = to.getTime() - fromDate.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

function monthKey(date) {
  return date.toISOString().slice(0, 7);
}

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
}

function toYmd(date) {
  return date.toISOString().slice(0, 10);
}

function normalizeRiskLevel(value) {
  const v = String(value || '').toLowerCase();
  if (v === 'high' || v === 'cao') return 'High';
  if (v === 'medium' || v === 'trung bình' || v === 'trung binh') return 'Medium';
  return 'Low';
}

function average(numbers = []) {
  if (!numbers.length) return 0;
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
}

function bmiStatusLabel(bmi) {
  if (bmi < 18.5) return 'Thiếu cân';
  if (bmi < 25) return 'Bình thường';
  if (bmi < 30) return 'Thừa cân';
  return 'Béo phì';
}

function formatDiff(value) {
  const n = Number(value || 0);
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}`;
}

function normalizePeriodType(value) {
  const v = String(value || '').toLowerCase();
  if (['week', 'month', '3m', '6m', '9m', '12m'].includes(v)) return v;
  return 'month';
}

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getPeriodBucket(inputDate, periodType = 'month') {
  const date = toDate(inputDate);
  if (!date) return null;
  const y = date.getFullYear();
  const m = date.getMonth() + 1;

  if (periodType === 'week') {
    return toYmd(startOfWeek(date));
  }
  if (periodType === 'month') {
    return `${y}-${String(m).padStart(2, '0')}`;
  }

  const span = Number(periodType.replace('m', '')) || 1;
  const chunkStartMonth = Math.floor((m - 1) / span) * span + 1;
  return `${y}-${String(chunkStartMonth).padStart(2, '0')}`;
}

function getRecentThresholdDate(periodType = 'month') {
  const now = new Date();
  const d = new Date(now);
  if (periodType === 'week') {
    d.setDate(now.getDate() - 90);
    return d;
  }

  const span = Number(periodType.replace('m', '')) || 1;
  const monthsBack = Math.max(6, span * 3);
  d.setMonth(now.getMonth() - monthsBack);
  return d;
}

function toHealthNumber(value, fallback = null) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return n;
}

function parseHealthMeta(record) {
  try {
    const meta = JSON.parse(record?.recommendation || '{}');
    return {
      period_type: meta.period_type || 'month',
      measured_date: meta.measured_date || null,
      systolic: toHealthNumber(meta.systolic),
      diastolic: toHealthNumber(meta.diastolic),
      resting_heart_rate: toHealthNumber(meta.resting_heart_rate),
      spo2: toHealthNumber(meta.spo2),
      health_index: toHealthNumber(meta.health_index)
    };
  } catch {
    return {
      period_type: 'month',
      measured_date: null,
      systolic: null,
      diastolic: null,
      resting_heart_rate: null,
      spo2: null,
      health_index: null
    };
  }
}

function extractEquipmentContext(equipment) {
  const text = `${equipment.name || ''} ${equipment.category || ''} ${equipment.equipment_type || ''}`.toLowerCase();
  return {
    text,
    currentQty: Number(equipment.current_quantity || 0),
    minQty: Number(equipment.minimum_quantity || 0),
    usagePerWeek: Number(equipment.usage_per_week || 0)
  };
}

function normalizeLookupText(value = '') {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function hasAnyKeyword(text = '', keywords = []) {
  return keywords.some((k) => text.includes(k));
}

function missionPriorityScore(contextText = '', mission = '') {
  const m = normalizeLookupText(mission);
  const ctx = normalizeLookupText(contextText);

  const isCombat = hasAnyKeyword(m, ['chien dau', 'combat', 'tac chien', 'hiep dong']);
  const isPatrol = hasAnyKeyword(m, ['tuan tra', 'bien gioi', 'bao ve bien', 'guard patrol']);
  const isDrill = hasAnyKeyword(m, ['huan luyen', 'training', 'dien tap', 'ban dan that']);
  const isRescue = hasAnyKeyword(m, ['cuu ho', 'cuu nan', 'rescue']);
  const isLogistics = hasAnyKeyword(m, ['hau can', 'logistics', 'van tai']);
  const isGarrisonGuard = hasAnyKeyword(m, ['canh gac', 'doanh trai', 'noi bo', 'base guard']);
  const isUrban = hasAnyKeyword(m, ['do thi', 'urban']);
  const isSignals = hasAnyKeyword(m, ['thong tin', 'lien lac', 'signal', 'communications']);

  if (isCombat) {
    if (hasAnyKeyword(ctx, ['vu khi', 'ao giap', 'mu', 'chien dau'])) return 32;
    return 18;
  }
  if (isPatrol) {
    if (hasAnyKeyword(ctx, ['lien lac', 'den', 'quan sat', 'vu khi'])) return 28;
    return 16;
  }
  if (isDrill) {
    if (hasAnyKeyword(ctx, ['huan luyen', 'trang bi ca nhan', 'thong tin', 'vu khi'])) return 24;
    return 14;
  }
  if (isRescue) {
    if (hasAnyKeyword(ctx, ['y te', 'bao ho', 'phuong tien', 'cuu ho'])) return 30;
    return 17;
  }
  if (isLogistics) {
    if (hasAnyKeyword(ctx, ['phuong tien', 'van tai', 'hau can'])) return 24;
    return 13;
  }
  if (isGarrisonGuard) {
    if (hasAnyKeyword(ctx, ['bao ho', 'lien lac', 'den', 'vu khi'])) return 21;
    return 12;
  }
  if (isUrban) {
    if (hasAnyKeyword(ctx, ['lien lac', 'ao giap', 'vu khi', 'chien dau'])) return 25;
    return 14;
  }
  if (isSignals) {
    if (hasAnyKeyword(ctx, ['lien lac', 'thong tin', 'radio'])) return 26;
    return 15;
  }
  return 9;
}

function branchPriorityScore(contextText = '', branch = '') {
  const b = String(branch || '').toLowerCase();
  if (!b) return 0;
  if (b.includes('bộ binh')) {
    if (contextText.includes('áo giáp') || contextText.includes('mũ') || contextText.includes('vũ khí')) return 18;
  }
  if (b.includes('thông tin')) {
    if (contextText.includes('liên lạc') || contextText.includes('radio')) return 20;
  }
  if (b.includes('thiết giáp') || b.includes('xe')) {
    if (contextText.includes('phương tiện')) return 20;
  }
  return 7;
}

function buildDemandForecast(usageLogs = [], equipment = [], options = {}) {
  const now = new Date();
  const last28Days = [];
  const quantityByDay = {};
  const categoryVolume = {};
  const unitVolume = {};
  const equipmentVolume = {};
  const trainingCategoryDemand = {};
  const trainingUnitDemand = {};
  const trainingEquipmentHours = {};
  const inferredCategoryKeys = new Set();
  const inferredUnitKeys = new Set();

  const trainingSessions = Array.isArray(options.trainingSessions) ? options.trainingSessions : [];
  const inventories = Array.isArray(options.inventories) ? options.inventories : [];
  const periodFilter = ['day', 'week', 'month'].includes(String(options.demand_period || '').toLowerCase())
    ? String(options.demand_period || '').toLowerCase()
    : 'week';
  const groupByFilter = ['category', 'unit'].includes(String(options.demand_group_by || '').toLowerCase())
    ? String(options.demand_group_by || '').toLowerCase()
    : 'category';
  const categoryFilter = String(options.equipment_category || '').trim();

  const equipmentById = equipment.reduce((acc, row) => {
    acc[row.equipment_id] = row;
    return acc;
  }, {});

  const inventoryByEquipment = inventories.reduce((acc, row) => {
    acc[row.equipment_id] = Number(row.current_quantity || 0);
    return acc;
  }, {});

  const inventoryByCategory = {};
  const inventoryByUnit = {};
  equipment.forEach((eq) => {
    const category = eq?.category || 'Khác';
    const unitId = eq?.unit || eq?.managing_unit || 'N/A';
    const eqQty = Number(
      inventoryByEquipment[eq.equipment_id] != null
        ? inventoryByEquipment[eq.equipment_id]
        : eq.current_quantity || 0
    );

    inventoryByCategory[category] = (inventoryByCategory[category] || 0) + eqQty;
    inventoryByUnit[unitId] = (inventoryByUnit[unitId] || 0) + eqQty;
  });

  for (let i = 27; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = dateKey(d);
    quantityByDay[key] = 0;
    last28Days.push(key);
  }

  usageLogs.forEach((log) => {
    const d = toDate(log.start_time);
    if (!d) return;
    const key = dateKey(d);
    const qty = Number(log.quantity_used || 0);
    if (quantityByDay[key] !== undefined) {
      quantityByDay[key] += qty;
    }

    const eq = equipmentById[log.equipment_id];
    const category = eq?.category || 'Khác';
    const unitId = log.unit_id || eq?.managing_unit || 'N/A';
    const equipmentName = eq?.name || 'Trang bị';
    categoryVolume[category] = (categoryVolume[category] || 0) + qty;
    unitVolume[unitId] = (unitVolume[unitId] || 0) + qty;
    equipmentVolume[equipmentName] = (equipmentVolume[equipmentName] || 0) + qty;
  });

  const usageLogSampleSize = usageLogs.filter((log) => {
    const qty = Number(log?.quantity_used || 0);
    return Number.isFinite(qty) && qty > 0;
  }).length;

  const categoryKeys = Object.keys(inventoryByCategory);
  const totalCategoryStock = categoryKeys.reduce((sum, key) => sum + Number(inventoryByCategory[key] || 0), 0);

  trainingSessions.forEach((session) => {
    const unitId = session?.unit || 'N/A';
    const usages = Array.isArray(session?.equipment_usages) ? session.equipment_usages : [];

    usages.forEach((usage) => {
      const eq = usage?.equipment || equipmentById[usage?.equipment_id] || null;
      const category = eq?.category || 'Khác';
      const equipmentName = eq?.name || 'Trang bị';
      const quantity = Math.max(0, Number(usage?.quantity || 0));
      const usageHours = Math.max(0, Number(usage?.usage_duration || 0) * Math.max(1, quantity));

      trainingCategoryDemand[category] = (trainingCategoryDemand[category] || 0) + quantity;
      trainingUnitDemand[unitId] = (trainingUnitDemand[unitId] || 0) + quantity;
      trainingEquipmentHours[equipmentName] = (trainingEquipmentHours[equipmentName] || 0) + usageHours;

      // Blend training demand into AI demand baseline.
      categoryVolume[category] = (categoryVolume[category] || 0) + Math.round(quantity * 1.25);
      unitVolume[unitId] = (unitVolume[unitId] || 0) + Math.round(quantity * 1.2);
      equipmentVolume[equipmentName] = (equipmentVolume[equipmentName] || 0) + quantity;
    });

    if (usages.length === 0) {
      const presentParticipants = Array.isArray(session?.results)
        ? session.results.filter((row) => row?.present !== false).length
        : 0;
      const participantCount = Math.max(1, Number(presentParticipants || 0));
      const durationHours = Math.max(1, Math.round(Number(session?.duration || 90) / 60));
      const inferredDemandUnits = Math.max(1, participantCount * durationHours);

      trainingUnitDemand[unitId] = (trainingUnitDemand[unitId] || 0) + inferredDemandUnits;
      unitVolume[unitId] = (unitVolume[unitId] || 0) + inferredDemandUnits;
      inferredUnitKeys.add(unitId);

      if (categoryKeys.length > 0) {
        categoryKeys.forEach((category) => {
          const weight = totalCategoryStock > 0
            ? Number(inventoryByCategory[category] || 0) / totalCategoryStock
            : (1 / categoryKeys.length);
          const alloc = Math.max(0, Math.round(inferredDemandUnits * weight));
          if (alloc <= 0) return;
          trainingCategoryDemand[category] = (trainingCategoryDemand[category] || 0) + alloc;
          categoryVolume[category] = (categoryVolume[category] || 0) + alloc;
          inferredCategoryKeys.add(category);
        });
      }
    }
  });

  const trainingSessionSampleSize = trainingSessions.length;

  const historyValues = last28Days.map((k) => quantityByDay[k] || 0);
  const historyTotal28d = historyValues.reduce((sum, n) => sum + n, 0);
  const baseline = average(historyValues.slice(-7)) || average(historyValues) || 0;
  const trendDelta = (average(historyValues.slice(-7)) - average(historyValues.slice(-14, -7)));

  const daily = [];
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + i + 1);
    const predicted = Math.max(0, Math.round(baseline + (trendDelta * (i + 1) * 0.2)));
    daily.push({ date: dateKey(d), predicted_usage: predicted });
  }

  const weekly = [];
  const weeklyBase = Math.max(0, baseline * 7);
  for (let i = 0; i < 8; i += 1) {
    const predicted = Math.max(0, Math.round(weeklyBase + trendDelta * (i + 1) * 1.5));
    weekly.push({ week_offset: i + 1, predicted_usage: predicted });
  }

  const monthly = [];
  const monthlyBase = Math.max(0, baseline * 30);
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + i + 1, 1);
    const predicted = Math.max(0, Math.round(monthlyBase + trendDelta * (i + 1) * 4));
    monthly.push({ month: monthKey(d), predicted_usage: predicted });
  }

  const byCategory = Object.entries(categoryVolume)
    .map(([category, total]) => ({
      category,
      historical_28d_usage: total,
      predicted_next_30d: Math.round((total / 28) * 30),
      available_stock: Number(inventoryByCategory[category] || 0),
      training_required_28d: Number(trainingCategoryDemand[category] || 0),
      shortage_estimate: Math.max(0, Math.round((total / 28) * 30) - Number(inventoryByCategory[category] || 0))
    }))
    .sort((a, b) => b.predicted_next_30d - a.predicted_next_30d);

  const byUnit = Object.entries(unitVolume)
    .map(([unit_id, total]) => ({
      unit_id,
      historical_28d_usage: total,
      predicted_next_30d: Math.round((total / 28) * 30),
      available_stock: Number(inventoryByUnit[unit_id] || 0),
      training_required_28d: Number(trainingUnitDemand[unit_id] || 0),
      shortage_estimate: Math.max(0, Math.round((total / 28) * 30) - Number(inventoryByUnit[unit_id] || 0))
    }))
    .sort((a, b) => b.predicted_next_30d - a.predicted_next_30d);

  const buildGroupForecast = (source, keyField, inventoryMap = {}, trainingMap = {}, inferredSet = new Set()) => {
    const scale = {
      day: 1 / 28,
      week: 7 / 28,
      month: 30 / 28
    };

    const trainingScale = {
      day: 1 / 28,
      week: 7 / 28,
      month: 30 / 28
    };

    const buildRows = (period) => Object.entries(source)
      .map(([key, total]) => {
        const predictedUsage = Math.max(0, Math.round(total * scale[period]));
        const trainingRequired = Math.max(0, Math.round(Number(trainingMap[key] || 0) * trainingScale[period]));
        const availableStock = Math.max(0, Math.round(Number(inventoryMap[key] || 0)));
        const shortage = Math.max(0, predictedUsage - availableStock);
        const demandTrend = predictedUsage >= trainingRequired ? 'Tăng/ổn định' : 'Giảm';
        const shortageRatio = predictedUsage > 0 ? shortage / predictedUsage : 0;
        const confidence = clamp(0.92 - (shortageRatio * 0.25), 0.55, 0.96);
        const dataQuality = trainingRequired > 0 || availableStock > 0 ? 'high' : 'medium';
        const dataQualityLevel = inferredSet.has(key)
          ? (usageLogSampleSize > 0 ? 'medium' : 'low')
          : dataQuality;
        const riskLevel = shortage >= Math.max(8, Math.round(predictedUsage * 0.3))
          ? 'P1'
          : shortage >= Math.max(3, Math.round(predictedUsage * 0.15))
            ? 'P2'
            : 'P3';

        return {
          [keyField]: key,
          target_key: key,
          adjusted_usage: predictedUsage,
          predicted_usage: predictedUsage,
          training_required: trainingRequired,
          available_stock: availableStock,
          shortage,
          trend: demandTrend,
          demand_trend: demandTrend,
          risk_level: riskLevel,
          confidence: Number(confidence.toFixed(2)),
          data_quality: dataQualityLevel,
          inferred_from_training: inferredSet.has(key)
        };
      })
      .sort((a, b) => b.predicted_usage - a.predicted_usage);

    return {
      day: buildRows('day'),
      week: buildRows('week'),
      month: buildRows('month')
    };
  };

  const futureSeries = daily.slice(0, 14).map((item) => ({
    date: item.date,
    predicted_usage: item.predicted_usage
  }));

  const pastSeries = last28Days.slice(-14).map((d) => ({
    date: d,
    usage: quantityByDay[d] || 0
  }));

  const topEquipment = Object.entries(equipmentVolume)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)[0];

  const topTrainingHours = Object.entries(trainingEquipmentHours)
    .map(([name, hours]) => ({ name, hours: Math.round(hours) }))
    .sort((a, b) => b.hours - a.hours)[0];

  const topShortage = [...byCategory]
    .sort((a, b) => Number(b.shortage_estimate || 0) - Number(a.shortage_estimate || 0))[0];

  const predictedNext7d = Math.round(daily.slice(0, 7).reduce((sum, item) => sum + Number(item.predicted_usage || 0), 0));
  const currentMonthEstimate = Math.round((historyTotal28d / 28) * 30);
  const nextMonthEstimate = monthly[0]?.predicted_usage || 0;
  const monthGrowth = currentMonthEstimate > 0
    ? Math.round(((nextMonthEstimate - currentMonthEstimate) / currentMonthEstimate) * 100)
    : 0;

  const smartAnalysis = [
    trendDelta > 0
      ? `Nhu cầu sử dụng đang tăng khoảng ${Math.abs(Math.round(trendDelta))} đơn vị/ngày so với tuần trước.`
      : `Nhu cầu sử dụng ổn định hoặc giảm nhẹ (${Math.round(trendDelta)} đơn vị/ngày).`,
    byCategory[0]
      ? `Nhóm tiêu thụ cao nhất hiện tại là ${byCategory[0].category} với dự báo ${byCategory[0].predicted_next_30d} đơn vị/30 ngày.`
      : 'Chưa đủ dữ liệu để xếp hạng nhu cầu theo nhóm trang bị.',
    byUnit[0]
      ? `Đơn vị có nhu cầu cao nhất là ${byUnit[0].unit_id}. Nên ưu tiên cấp phát và kiểm kê định kỳ.`
      : 'Chưa đủ dữ liệu để phân tích nhu cầu theo đơn vị.'
  ];

  const categoryForecast = buildGroupForecast(categoryVolume, 'category', inventoryByCategory, trainingCategoryDemand, inferredCategoryKeys);
  const unitForecast = buildGroupForecast(unitVolume, 'unit_id', inventoryByUnit, trainingUnitDemand, inferredUnitKeys);

  const demandRowsDetailed = {
    category: {
      day: (categoryForecast.day || []).map((row) => ({
        ...row,
        target_label: row.category || row.target_key,
        group: 'category',
        period: 'day',
        date_bucket: dateKey(now)
      })),
      week: (categoryForecast.week || []).map((row) => ({
        ...row,
        target_label: row.category || row.target_key,
        group: 'category',
        period: 'week',
        date_bucket: `${now.getFullYear()}-W${String(Math.ceil((now.getDate() + new Date(now.getFullYear(), now.getMonth(), 1).getDay()) / 7)).padStart(2, '0')}`
      })),
      month: (categoryForecast.month || []).map((row) => ({
        ...row,
        target_label: row.category || row.target_key,
        group: 'category',
        period: 'month',
        date_bucket: monthKey(now)
      }))
    },
    unit: {
      day: (unitForecast.day || []).map((row) => ({
        ...row,
        target_label: row.unit_id || row.target_key,
        group: 'unit',
        period: 'day',
        date_bucket: dateKey(now)
      })),
      week: (unitForecast.week || []).map((row) => ({
        ...row,
        target_label: row.unit_id || row.target_key,
        group: 'unit',
        period: 'week',
        date_bucket: `${now.getFullYear()}-W${String(Math.ceil((now.getDate() + new Date(now.getFullYear(), now.getMonth(), 1).getDay()) / 7)).padStart(2, '0')}`
      })),
      month: (unitForecast.month || []).map((row) => ({
        ...row,
        target_label: row.unit_id || row.target_key,
        group: 'unit',
        period: 'month',
        date_bucket: monthKey(now)
      }))
    }
  };

  const selectedDetailedRows = (demandRowsDetailed[groupByFilter]?.[periodFilter] || []).filter((row) => {
    if (groupByFilter !== 'category' || !categoryFilter) return true;
    return String(row?.category || '').trim() === categoryFilter;
  });
  const sampleSize = selectedDetailedRows.length;
  const dataQualityScore = sampleSize > 0
    ? Math.round((selectedDetailedRows.reduce((sum, row) => {
      const confidence = Number(row?.confidence ?? 0.75);
      return sum + Math.max(0, Math.min(1, confidence));
    }, 0) / sampleSize) * 100)
    : 0;

  return {
    daily,
    weekly,
    monthly,
    forecast_by: {
      category: categoryForecast,
      unit: unitForecast
    },
    trend_chart: {
      past: pastSeries,
      future: futureSeries,
      max_value: Math.max(
        1,
        ...pastSeries.map((item) => Number(item.usage || 0)),
        ...futureSeries.map((item) => Number(item.predicted_usage || 0))
      )
    },
    by_category: byCategory,
    by_unit: byUnit,
    highlights: {
      seven_day_example: topEquipment
        ? `7 ngày tới cần ${predictedNext7d} đơn vị ${topEquipment.name}`
        : `7 ngày tới cần ${predictedNext7d} đơn vị trang bị`,
      month_growth: `Tháng tới nhu cầu ${monthGrowth >= 0 ? 'tăng' : 'giảm'} ${Math.abs(monthGrowth)}% so với mức hiện tại`,
      top_unit: byUnit[0]
        ? `Đơn vị ${byUnit[0].unit_id} có nhu cầu cao nhất (${byUnit[0].predicted_next_30d} đơn vị/30 ngày)`
        : 'Chưa có dữ liệu đơn vị',
      training_peak: topTrainingHours
        ? `${topTrainingHours.name} có tổng giờ hoạt động huấn luyện cao nhất (${topTrainingHours.hours} giờ)`
        : 'Chưa có dữ liệu giờ hoạt động huấn luyện',
      shortage_focus: topShortage && Number(topShortage.shortage_estimate || 0) > 0
        ? `Nguy cơ thiếu hụt cao ở nhóm ${topShortage.category}: thiếu khoảng ${topShortage.shortage_estimate} đơn vị/30 ngày`
        : 'Tạm thời chưa phát hiện thiếu hụt lớn theo nhóm trang bị'
    },
    smart_analysis: smartAnalysis,
    demand_rows_detailed: demandRowsDetailed,
    demand_meta: {
      period: periodFilter,
      group_by: groupByFilter,
      category_filter: categoryFilter || null,
      computed_at: new Date().toISOString(),
      sample_size_usage_logs: usageLogSampleSize,
      sample_size_training_sessions: trainingSessionSampleSize,
      sample_size: sampleSize,
      data_quality_score: dataQualityScore
    }
  };
}

function inferRiskLevelFromEquipment(equipmentItem) {
  const condition = Number(equipmentItem?.condition_score || 80);
  if (condition < 45) return 'High';
  if (condition < 65) return 'Medium';
  return 'Low';
}

const DEFAULT_USAGE_MILESTONE_PROFILE = [
  { hours: 1000, label: 'Bảo dưỡng định kỳ', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
  { hours: 5000, label: 'Bảo dưỡng sâu', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
  { hours: 10000, label: 'Trung tu', classification: 'Cần đại tu', severity: 'high' },
  { hours: 15000, label: 'Đại tu nhỏ', classification: 'Cần đại tu', severity: 'high' },
  { hours: 20000, label: 'Đại tu lớn', classification: 'Cần đại tu', severity: 'high' },
  { hours: 30000, label: 'Đại tu lớn / thẩm định thay thế', classification: 'Cần thẩm định thay thế', severity: 'critical' }
];

const CATEGORY_USAGE_MILESTONE_PROFILE = {
  xe: [
    { hours: 1000, label: 'Bảo dưỡng định kỳ xe', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 5000, label: 'Bảo dưỡng sâu xe', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 10000, label: 'Trung tu xe', classification: 'Cần đại tu', severity: 'high' },
    { hours: 15000, label: 'Đại tu nhỏ xe', classification: 'Cần đại tu', severity: 'high' },
    { hours: 20000, label: 'Đại tu lớn xe', classification: 'Cần đại tu', severity: 'high' },
    { hours: 30000, label: 'Đại tu lớn xe / thẩm định thay thế', classification: 'Cần thẩm định thay thế', severity: 'critical' }
  ],
  phuong_tien: [
    { hours: 1000, label: 'Bảo dưỡng định kỳ phương tiện', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 5000, label: 'Bảo dưỡng sâu phương tiện', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 10000, label: 'Trung tu phương tiện', classification: 'Cần đại tu', severity: 'high' },
    { hours: 15000, label: 'Đại tu nhỏ phương tiện', classification: 'Cần đại tu', severity: 'high' },
    { hours: 20000, label: 'Đại tu lớn phương tiện', classification: 'Cần đại tu', severity: 'high' },
    { hours: 30000, label: 'Đại tu lớn phương tiện / thẩm định thay thế', classification: 'Cần thẩm định thay thế', severity: 'critical' }
  ],
  dong_co: [
    { hours: 1000, label: 'Bảo dưỡng định kỳ động cơ', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 4000, label: 'Bảo dưỡng sâu động cơ', classification: 'Sắp đến hạn bảo dưỡng', severity: 'high' },
    { hours: 8000, label: 'Trung tu động cơ', classification: 'Cần đại tu', severity: 'high' },
    { hours: 12000, label: 'Đại tu nhỏ động cơ', classification: 'Cần đại tu', severity: 'high' },
    { hours: 20000, label: 'Đại tu lớn động cơ / thẩm định thay thế', classification: 'Cần thẩm định thay thế', severity: 'critical' }
  ],
  radar: [
    { hours: 1000, label: 'Bảo dưỡng định kỳ radar', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 5000, label: 'Bảo dưỡng sâu radar', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 10000, label: 'Trung tu radar', classification: 'Cần đại tu', severity: 'high' },
    { hours: 15000, label: 'Đại tu nhỏ radar', classification: 'Cần đại tu', severity: 'high' },
    { hours: 20000, label: 'Đại tu lớn radar', classification: 'Cần đại tu', severity: 'high' },
    { hours: 30000, label: 'Đại tu lớn radar / thẩm định thay thế', classification: 'Cần thẩm định thay thế', severity: 'critical' }
  ],
  thong_tin: [
    { hours: 1000, label: 'Bảo dưỡng định kỳ thông tin liên lạc', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 5000, label: 'Bảo dưỡng sâu thông tin liên lạc', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 10000, label: 'Trung tu thông tin liên lạc', classification: 'Cần đại tu', severity: 'high' },
    { hours: 15000, label: 'Đại tu nhỏ thông tin liên lạc', classification: 'Cần đại tu', severity: 'high' },
    { hours: 20000, label: 'Đại tu lớn thông tin liên lạc', classification: 'Cần đại tu', severity: 'high' },
    { hours: 30000, label: 'Đại tu lớn thông tin liên lạc / thẩm định thay thế', classification: 'Cần thẩm định thay thế', severity: 'critical' }
  ],
  vu_khi: [
    { hours: 1000, label: 'Bảo dưỡng định kỳ vũ khí', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 5000, label: 'Bảo dưỡng sâu vũ khí', classification: 'Sắp đến hạn bảo dưỡng', severity: 'medium' },
    { hours: 10000, label: 'Trung tu vũ khí', classification: 'Cần đại tu', severity: 'high' },
    { hours: 15000, label: 'Đại tu nhỏ vũ khí', classification: 'Cần đại tu', severity: 'high' },
    { hours: 20000, label: 'Đại tu lớn vũ khí', classification: 'Cần đại tu', severity: 'high' },
    { hours: 30000, label: 'Đại tu lớn vũ khí / thẩm định thay thế', classification: 'Cần thẩm định thay thế', severity: 'critical' }
  ]
};

function normalizeCategoryKey(category) {
  const value = String(category || '').toLowerCase();
  if (!value) return 'default';
  if (value.includes('phuong tien') || value.includes('phương tiện')) return 'phuong_tien';
  if (value.includes('xe') || value.includes('vehicle')) return 'xe';
  if (value.includes('dong co') || value.includes('động cơ') || value.includes('engine')) return 'dong_co';
  if (value.includes('radar')) return 'radar';
  if (value.includes('thong tin') || value.includes('thông tin') || value.includes('communication')) return 'thong_tin';
  if (value.includes('vu khi') || value.includes('vũ khí') || value.includes('weapon')) return 'vu_khi';
  return 'default';
}

function getUsageMilestoneProfileForCategory(category) {
  const key = normalizeCategoryKey(category);
  return CATEGORY_USAGE_MILESTONE_PROFILE[key] || DEFAULT_USAGE_MILESTONE_PROFILE;
}

function normalizeMaintenanceTypeText(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function parseMaintenanceActions(actions) {
  const rows = Array.isArray(actions) ? actions : [];
  const completion = rows.find((entry) => String(entry?.action || '').toLowerCase() === 'schedule_completed') || null;
  return completion;
}

function asDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Number(value || 0)));
}

const REQUIRED_USAGE_MILESTONES = [1000, 5000, 10000, 15000, 20000, 30000];

function getReachedUsageMilestoneHours(usageHours) {
  const hours = Number(usageHours || 0);
  if (!Number.isFinite(hours) || hours <= 0) return null;
  const reached = REQUIRED_USAGE_MILESTONES.filter((milestone) => hours >= milestone);
  return reached.length ? reached[reached.length - 1] : null;
}

function buildMaintenanceActionableReasonCodes({ conditionScore, usageHours, daysLeft }) {
  const codes = [];
  const safeCondition = Number(conditionScore ?? 80);
  const safeDaysLeft = daysLeft == null ? null : Number(daysLeft);

  if (Number.isFinite(safeCondition) && safeCondition <= 60) {
    codes.push('LOW_HEALTH');
  }

  const reachedMilestone = getReachedUsageMilestoneHours(usageHours);
  if (reachedMilestone) {
    codes.push(`MILESTONE_${reachedMilestone}`);
  }

  if (safeDaysLeft != null && Number.isFinite(safeDaysLeft) && safeDaysLeft <= 0) {
    codes.push('DUE_TODAY');
  }

  return [...new Set(codes)];
}

function buildMaintenanceIntelligence(equipment = [], predictions = [], maintenanceRecords = [], maintenanceSchedules = []) {
  const now = new Date();
  const predictedByEquipment = predictions.reduce((acc, row) => {
    const status = String(row?.status || 'pending').toLowerCase();
    if (status === 'resolved' || status === 'dismissed') return acc;
    if (!row?.equipment_id) return acc;

    const current = acc[row.equipment_id] || null;
    const rowTime = toDate(row?.updated_at || row?.created_at || row?.predicted_date)?.getTime() || 0;
    const currentTime = toDate(current?.updated_at || current?.created_at || current?.predicted_date)?.getTime() || 0;
    if (!current || rowTime >= currentTime) {
      acc[row.equipment_id] = row;
    }
    return acc;
  }, {});

  const recordsByEquipment = maintenanceRecords.reduce((acc, row) => {
    if (!row?.equipment_id) return acc;
    if (!acc[row.equipment_id]) acc[row.equipment_id] = [];
    acc[row.equipment_id].push(row);
    return acc;
  }, {});

  const openScheduleStatuses = new Set(['pending', 'due', 'confirmed', 'in_progress', 'overdue']);
  const openSchedulesByEquipment = maintenanceSchedules.reduce((acc, row) => {
    const equipmentId = row?.equipment_id;
    const status = String(row?.status || '').toLowerCase();
    if (!equipmentId || !openScheduleStatuses.has(status)) return acc;
    if (!acc[equipmentId]) acc[equipmentId] = [];
    acc[equipmentId].push(row);
    return acc;
  }, {});

  const severityRank = { critical: 0, high: 1, medium: 2, watch: 3 };
  const triggerPriorityRank = {
    maintenance_due: 0,
    condition: 1,
    usage_hours_milestone: 2,
    post_maintenance_low_recovery: 3,
    over_usage: 4,
    risk_model: 5,
    recent_maintenance_frequency: 6,
    replacement_review: 7
  };

  const evaluateTriggers = (eq, pred) => {
    const triggers = [];
    const category = eq.category || 'Khác';
    const conditionScore = Number(eq.condition_score ?? 80);
    const wearLevel = Number(eq.wear_level ?? 0);
    const usageCount = Number(eq.usage_count || 0);
    const usageHours = Number(eq.usage_hours || 0);
    const usageThreshold = Math.max(1200, Number(eq.usage_per_week || 0) * 52 || 0);
    const normalizedRisk = normalizeRiskLevel(pred?.risk_level || inferRiskLevelFromEquipment(eq));
    const predictedDate = pred?.predicted_date || eq.next_maintenance_due || null;
    const daysLeft = predictedDate ? daysBetween(now, predictedDate) : null;
    const openSchedules = openSchedulesByEquipment[eq.equipment_id] || [];
    const nearestOpenSchedule = openSchedules
      .map((item) => ({
        ...item,
        schedule_days_left: item?.scheduled_date ? daysBetween(now, item.scheduled_date) : null
      }))
      .filter((item) => item.schedule_days_left != null)
      .sort((a, b) => Number(a.schedule_days_left) - Number(b.schedule_days_left))[0] || null;
    const effectiveDaysLeft = nearestOpenSchedule ? Number(nearestOpenSchedule.schedule_days_left) : daysLeft;

    const lifespan = Math.max(1, Number(eq.expected_lifespan_years || eq.lifespan || 10));
    const nowYear = now.getFullYear();
    const yearsUsed = eq.allocation_year ? Math.max(0, nowYear - Number(eq.allocation_year || nowYear)) : 0;
    const ageRatio = yearsUsed / lifespan;

    const eqRecords = (recordsByEquipment[eq.equipment_id] || [])
      .map((row) => {
        const completion = parseMaintenanceActions(row.actions);
        const completedAt = asDate(completion?.completed_at || row.maintenance_date || row.created_at);
        const maintenanceType = normalizeMaintenanceTypeText(completion?.maintenance_type || row?.status || '');
        const actualCost = Number(completion?.actual_cost ?? row?.cost ?? 0);
        const conditionAfter = completion?.condition_score_after != null ? Number(completion.condition_score_after) : null;
        return {
          completedAt,
          maintenanceType,
          actualCost,
          conditionAfter
        };
      })
      .filter((item) => item.completedAt)
      .sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());

    const recent180 = eqRecords.filter((item) => ((now.getTime() - item.completedAt.getTime()) / (1000 * 60 * 60 * 24)) <= 180);
    const recent90 = eqRecords.filter((item) => ((now.getTime() - item.completedAt.getTime()) / (1000 * 60 * 60 * 24)) <= 90);
    const repeatedFailures = recent180.length >= 3;
    const repeatedMajorRepair = recent180.filter((item) => item.maintenanceType.includes('sua chua') || item.maintenanceType.includes('khac phuc')).length >= 2;
    const totalRecentCost = recent180.reduce((sum, item) => sum + Number(item.actualCost || 0), 0);
    const replacementCost = Number(eq.replacement_cost || 0);
    const latestConditionAfter = eqRecords.length ? eqRecords[eqRecords.length - 1].conditionAfter : null;
    const latestRecord = eqRecords.length ? eqRecords[eqRecords.length - 1] : null;
    const latestCompletedDays = latestRecord?.completedAt
      ? Math.max(0, Math.round((now.getTime() - latestRecord.completedAt.getTime()) / (1000 * 60 * 60 * 24)))
      : null;

    if (effectiveDaysLeft != null) {
      if (effectiveDaysLeft <= 0) {
        triggers.push({
          type: 'maintenance_due',
          severity: 'critical',
          class_label: 'Sắp đến hạn bảo dưỡng',
          score: 98,
          days_left: effectiveDaysLeft,
          message: `${eq.name} đã quá hạn/đến hạn bảo dưỡng ${Math.abs(effectiveDaysLeft)} ngày`
        });
      } else if (effectiveDaysLeft <= 7) {
        triggers.push({
          type: 'maintenance_due',
          severity: 'high',
          class_label: 'Sắp đến hạn bảo dưỡng',
          score: 90,
          days_left: effectiveDaysLeft,
          message: `${eq.name} sắp đến hạn bảo dưỡng (${effectiveDaysLeft} ngày nữa)`
        });
      } else if (effectiveDaysLeft <= 21) {
        triggers.push({
          type: 'maintenance_due',
          severity: 'medium',
          class_label: 'Sắp đến hạn bảo dưỡng',
          score: 72,
          days_left: effectiveDaysLeft,
          message: `${eq.name} cần theo dõi vì còn ${effectiveDaysLeft} ngày đến hạn bảo dưỡng`
        });
      }
    }

    if (normalizedRisk === 'High') {
      triggers.push({
        type: 'risk_model',
        severity: conditionScore < 55 ? 'high' : 'medium',
        class_label: 'Cảnh báo hỏng hóc',
        score: conditionScore < 55 ? 92 : 74,
        days_left: daysLeft,
        message: `${eq.name} có tín hiệu rủi ro hỏng hóc cao từ mô hình AI`
      });
    } else if (normalizedRisk === 'Medium' && conditionScore < 60) {
      triggers.push({
        type: 'risk_model',
        severity: 'medium',
        class_label: 'Cảnh báo hỏng hóc',
        score: 68,
        days_left: daysLeft,
        message: `${eq.name} có rủi ro trung bình và condition score thấp`
      });
    }

    if (conditionScore <= 45) {
      triggers.push({
        type: 'condition',
        severity: 'critical',
        class_label: 'Cần đại tu',
        score: 97,
        days_left: daysLeft,
        message: `${eq.name} có điểm tình trạng ${conditionScore}%, cần đại tu gấp`
      });
    } else if (conditionScore <= 60 || wearLevel >= 85) {
      triggers.push({
        type: 'condition',
        severity: 'high',
        class_label: 'Cần đại tu',
        score: 86,
        days_left: daysLeft,
        message: `${eq.name} suy hao cao (condition ${conditionScore}%, wear ${wearLevel}%)`
      });
    } else if (conditionScore <= 65 || wearLevel >= 70) {
      triggers.push({
        type: 'condition',
        severity: 'medium',
        class_label: 'Cần đại tu',
        score: 70,
        days_left: daysLeft,
        message: `${eq.name} bắt đầu xuống cấp, cần theo dõi tăng cường`
      });
    }

    const usageMilestoneProfile = getUsageMilestoneProfileForCategory(category)
      .map((item) => ({ ...item, hours: Number(item.hours || 0) }))
      .filter((item) => item.hours > 0)
      .sort((a, b) => a.hours - b.hours);
    const reachedMilestone = usageMilestoneProfile.filter((milestone) => usageHours >= milestone.hours).pop() || null;
    const upcomingMilestone = usageMilestoneProfile.find((milestone) => usageHours < milestone.hours) || null;
    const crossedWindow = reachedMilestone
      ? Math.max(120, Math.round(reachedMilestone.hours * 0.12))
      : 0;
    const upcomingWindow = upcomingMilestone
      ? Math.max(10, Math.min(48, Math.round(upcomingMilestone.hours * 0.025)))
      : 0;
    const crossedDelta = reachedMilestone ? usageHours - reachedMilestone.hours : null;
    const upcomingDelta = upcomingMilestone ? upcomingMilestone.hours - usageHours : null;

    if (upcomingMilestone && upcomingDelta != null && upcomingDelta >= 0 && upcomingDelta <= upcomingWindow) {
      triggers.push({
        type: 'usage_hours_upcoming',
        severity: upcomingDelta <= Math.round(upcomingWindow * 0.4) ? 'high' : 'medium',
        class_label: upcomingMilestone.classification || 'Sắp đến hạn bảo dưỡng',
        score: upcomingDelta <= Math.round(upcomingWindow * 0.4) ? 84 : 68,
        days_left: daysLeft,
        message: `${eq.name} còn ${upcomingDelta} giờ để đến mốc ${upcomingMilestone.hours} giờ (${upcomingMilestone.label || 'mốc bảo dưỡng'})`
      });
    }

    if (reachedMilestone && crossedDelta != null && crossedDelta >= 0) {
      const milestoneSeverity = String(reachedMilestone.severity || 'medium');
      const severity = milestoneSeverity === 'critical'
        ? 'critical'
        : (crossedDelta <= Math.round(crossedWindow * 0.45) ? 'high' : 'medium');
      triggers.push({
        type: 'usage_hours_milestone',
        severity,
        class_label: reachedMilestone.classification || 'Sắp đến hạn bảo dưỡng',
        score: severity === 'critical' ? 93 : severity === 'high' ? 84 : 66,
        days_left: daysLeft,
        message: `${eq.name} vừa chạm mốc ${reachedMilestone.hours} giờ (${reachedMilestone.label || 'mốc bảo dưỡng'}) - hiện tại ${usageHours} giờ`
      });
    }

    if (usageCount >= usageThreshold) {
      triggers.push({
        type: 'over_usage',
        severity: usageCount >= usageThreshold * 1.15 ? 'high' : 'medium',
        class_label: 'Sắp đến hạn bảo dưỡng',
        score: usageCount >= usageThreshold * 1.15 ? 82 : 67,
        days_left: daysLeft,
        message: `${eq.name} đã vượt số lần sử dụng (${usageCount}/${usageThreshold})`
      });
    }

    const replacementPressure = replacementCost > 0 && totalRecentCost >= replacementCost * 0.6;
    if (replacementPressure || repeatedFailures || repeatedMajorRepair || ageRatio >= 0.9) {
      const hasCorroboratingRisk = repeatedFailures || repeatedMajorRepair || conditionScore <= 55 || wearLevel >= 80 || (daysLeft != null && daysLeft <= 21);
      const severity = (replacementPressure && hasCorroboratingRisk) ? 'high' : 'medium';
      triggers.push({
        type: 'replacement_review',
        severity,
        class_label: 'Cần thẩm định thay thế',
        score: severity === 'high' ? 88 : 69,
        days_left: daysLeft,
        message: `${eq.name} có dấu hiệu cần thẩm định thay thế (chi phí/lịch sử sửa chữa hoặc tuổi thọ cao)`
      });
    }

    if (latestConditionAfter != null && latestConditionAfter < 55) {
      triggers.push({
        type: 'post_maintenance_low_recovery',
        severity: 'high',
        class_label: 'Cần đại tu',
        score: 85,
        days_left: daysLeft,
        message: `${eq.name} phục hồi kém sau bảo dưỡng gần nhất (condition_score_after ${latestConditionAfter}%)`
      });
    }

    if (recent90.length >= 2) {
      triggers.push({
        type: 'recent_maintenance_frequency',
        severity: recent90.length >= 3 ? 'high' : 'medium',
        class_label: 'Cảnh báo hỏng hóc',
        score: recent90.length >= 3 ? 84 : 69,
        days_left: daysLeft,
        message: `${eq.name} có tần suất bảo dưỡng dày (${recent90.length} lần/90 ngày), cần đánh giá nguyên nhân gốc`
      });
    }

    let sortedTriggers = triggers.sort((a, b) => {
      const rankDiff = (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9);
      if (rankDiff !== 0) return rankDiff;
      const aDays = a.days_left == null ? 9999 : a.days_left;
      const bDays = b.days_left == null ? 9999 : b.days_left;
      if (aDays !== bDays) return aDays - bDays;
      const triggerRankDiff = (triggerPriorityRank[a.type] ?? 99) - (triggerPriorityRank[b.type] ?? 99);
      if (triggerRankDiff !== 0) return triggerRankDiff;
      return (b.score || 0) - (a.score || 0);
    });

    const postMaintenanceStable = latestCompletedDays != null
      && latestCompletedDays <= 7
      && (latestConditionAfter == null || latestConditionAfter >= 65)
      && (daysLeft == null || daysLeft > 21)
      && conditionScore >= 65;
    if (postMaintenanceStable) {
      sortedTriggers = sortedTriggers.filter((item) => {
        if (item.type === 'maintenance_due' && (item.days_left != null && item.days_left <= 0)) return true;
        return item.severity === 'critical';
      });
    }

    const primaryTrigger = sortedTriggers[0] || null;
    const secondaryTriggers = sortedTriggers.slice(1, 4);
    const primaryTriggerReason = primaryTrigger
      ? (() => {
        const second = secondaryTriggers[0] || null;
        if (!second) return `Trigger chính: ${primaryTrigger.type} vì mức ${primaryTrigger.severity}`;
        const rankWin = (severityRank[primaryTrigger.severity] ?? 9) < (severityRank[second.severity] ?? 9);
        if (rankWin) return `Trigger chính: ${primaryTrigger.type} thắng do severity cao hơn (${primaryTrigger.severity} > ${second.severity})`;
        const primaryDays = primaryTrigger.days_left == null ? 9999 : primaryTrigger.days_left;
        const secondDays = second.days_left == null ? 9999 : second.days_left;
        if (primaryDays !== secondDays) return `Trigger chính: ${primaryTrigger.type} thắng do mốc đến sớm hơn (${primaryDays} ngày)`;
        return `Trigger chính: ${primaryTrigger.type} thắng theo điểm ưu tiên ${primaryTrigger.score}`;
      })()
      : 'Không có trigger mạnh, giữ trạng thái stable';

    return {
      normalizedRisk,
      predictedDate,
      daysLeft,
      effectiveDaysLeft,
      usageCount,
      usageHours,
      usageThreshold,
      conditionScore,
      wearLevel,
      yearsUsed,
      lifespan,
      ageRatio,
      latestConditionAfter,
      latestCompletedDays,
      triggers: sortedTriggers,
      primaryTrigger,
      secondaryTriggers,
      primaryTriggerReason
    };
  };

  const trackingList = equipment
    .map((eq) => {
      const pred = predictedByEquipment[eq.equipment_id] || null;
      const riskLevel = pred?.risk_level || inferRiskLevelFromEquipment(eq);
      const evaluated = evaluateTriggers(eq, pred);

      const primarySeverity = evaluated.primaryTrigger?.severity || 'watch';
      const primaryType = evaluated.primaryTrigger?.type || null;
      const actionableReasonCodes = buildMaintenanceActionableReasonCodes({
        conditionScore: evaluated.conditionScore,
        usageHours: evaluated.usageHours,
        daysLeft: evaluated.effectiveDaysLeft
      });
      const isActionable = actionableReasonCodes.length > 0;
      const trackingStatus = evaluated.primaryTrigger
        ? (() => {
          if (isActionable) return 'alert';
          return 'watch';
        })()
        : 'stable';

      const degradationStatus = primarySeverity === 'critical'
        ? 'sap_hong'
        : primarySeverity === 'high' || primarySeverity === 'medium'
          ? 'dang_xuong_cap'
          : 'on_dinh';

      const explainReasons = evaluated.triggers.map((item) => item.message);

      return {
        equipment_id: eq.equipment_id,
        name: eq.name,
        unit: eq.unit || eq.managing_unit || 'Không xác định',
        category: eq.category,
        risk_level: riskLevel,
        risk_level_normalized: evaluated.normalizedRisk,
        predicted_date: evaluated.predictedDate,
        days_left: evaluated.effectiveDaysLeft,
        condition_score: evaluated.conditionScore,
        wear_level: evaluated.wearLevel,
        usage_per_week: Number(eq.usage_per_week || 0),
        usage_count: evaluated.usageCount,
        usage_hours: evaluated.usageHours,
        usage_threshold: evaluated.usageThreshold,
        over_usage_limit: evaluated.usageCount >= evaluated.usageThreshold,
        tracking_status: trackingStatus,
        primary_classification: evaluated.primaryTrigger?.class_label || 'Theo dõi định kỳ',
        primary_trigger_type: evaluated.primaryTrigger?.type || null,
        primary_trigger_severity: evaluated.primaryTrigger?.severity || null,
        primary_trigger_score: evaluated.primaryTrigger?.score || 0,
        primary_trigger_reason: evaluated.primaryTriggerReason,
        actionable: isActionable,
        actionable_reason_codes: actionableReasonCodes,
        secondary_triggers: evaluated.secondaryTriggers,
        trigger_candidates: evaluated.triggers,
        degradation_status: degradationStatus,
        explainability: {
          by_usage: evaluated.usageCount >= evaluated.usageThreshold,
          by_condition_score: evaluated.conditionScore <= 65,
          by_maintenance_due: evaluated.effectiveDaysLeft !== null && evaluated.effectiveDaysLeft <= 21,
          by_usage_hours_milestone: evaluated.triggers.some((item) => item.type === 'usage_hours_milestone'),
          by_repair_history: evaluated.triggers.some((item) => item.type === 'replacement_review'),
          risk_level_normalized: evaluated.normalizedRisk,
          reasons: explainReasons,
          summary: explainReasons.join('. ')
        }
      };
    })
    .sort((a, b) => {
      const aSeverity = severityRank[a.primary_trigger_severity] ?? 9;
      const bSeverity = severityRank[b.primary_trigger_severity] ?? 9;
      if (aSeverity !== bSeverity) return aSeverity - bSeverity;
      const aDays = a.days_left === null ? 9999 : a.days_left;
      const bDays = b.days_left === null ? 9999 : b.days_left;
      if (aDays !== bDays) return aDays - bDays;
      return (b.primary_trigger_score || 0) - (a.primary_trigger_score || 0);
    });

  const atRiskList = trackingList.filter((row) => row.tracking_status === 'alert');
  const watchList = trackingList.filter((row) => row.tracking_status === 'watch');

  const maintenanceAlerts = [];
  atRiskList.forEach((row) => {
    if (row.primary_trigger_type && row.actionable) {
      maintenanceAlerts.push({
        equipment_id: row.equipment_id,
        equipment_name: row.name,
        level: row.risk_level_normalized,
        alert_level: row.primary_trigger_severity,
        actionable: true,
        actionable_reason_codes: Array.isArray(row.actionable_reason_codes) ? row.actionable_reason_codes : [],
        tracking_status: row.tracking_status,
        classification: row.primary_classification,
        type: row.primary_trigger_type,
        source_trigger: row.primary_trigger_type,
        source_trigger_label: row.primary_classification,
        days_left: row.days_left,
        score: row.primary_trigger_score,
        reason: row.primary_trigger_reason,
        secondary_triggers: row.secondary_triggers || [],
        message: row.explainability?.reasons?.[0] || `${row.name} cần ưu tiên xử lý bảo dưỡng`
      });
    }
  });

  const autoScheduleSuggestions = atRiskList.slice(0, 15).map((row, idx) => {
    const suggestedDate = new Date(now);
    const offset = row.days_left !== null && row.days_left > 0
      ? Math.max(1, Math.min(14, row.days_left - 2))
      : Math.min(7, idx + 1);
    suggestedDate.setDate(now.getDate() + offset);
    return {
      equipment_id: row.equipment_id,
      equipment_name: row.name,
      suggested_date: toYmd(suggestedDate),
      reason: `${row.primary_classification}: ${row.explainability?.reasons?.[0] || `${row.risk_level} - tình trạng ${row.condition_score}%`}`,
      reason_factors: row.explainability?.reasons || [],
      priority: row.primary_trigger_severity === 'critical'
        ? 'critical'
        : row.primary_trigger_severity === 'high'
          ? 'high'
          : 'normal',
      actionable: true,
      actionable_reason_codes: Array.isArray(row.actionable_reason_codes) ? row.actionable_reason_codes : []
    };
  });

  const aboutToFail = atRiskList.filter((row) => row.degradation_status === 'sap_hong');
  const degrading = atRiskList.filter((row) => row.degradation_status === 'dang_xuong_cap');

  const riskSummary = {
    high: atRiskList.filter((i) => i.risk_level_normalized === 'High').length,
    medium: watchList.filter((i) => i.risk_level_normalized === 'Medium').length,
    low: trackingList.filter((i) => i.risk_level_normalized === 'Low').length
  };

  const riskByUnit = Object.values(trackingList.reduce((acc, row) => {
    const unitKey = row.unit || 'Không xác định';
    if (!acc[unitKey]) {
      acc[unitKey] = {
        unit: unitKey,
        total: 0,
        high: 0,
        medium: 0,
        low: 0
      };
    }
    acc[unitKey].total += 1;
    if (row.risk_level_normalized === 'High') acc[unitKey].high += 1;
    else if (row.risk_level_normalized === 'Medium') acc[unitKey].medium += 1;
    else acc[unitKey].low += 1;
    return acc;
  }, {})).sort((a, b) => {
    if (b.high !== a.high) return b.high - a.high;
    if (b.medium !== a.medium) return b.medium - a.medium;
    return b.total - a.total;
  }).slice(0, 8);

  const focusedRiskUnit = riskByUnit[0] || null;

  return {
    risk_summary: {
      ...riskSummary,
      tracking_total: trackingList.length,
      alert_total: atRiskList.length,
      actionable_total: atRiskList.length,
      watch_total: watchList.length,
      by_unit: riskByUnit,
      focused_unit: focusedRiskUnit
    },
    tracking_list: trackingList.slice(0, 80),
    watch_list: watchList.slice(0, 50),
    at_risk_list: atRiskList.slice(0, 30),
    maintenance_alerts: maintenanceAlerts.sort((a, b) => {
      const rank = { critical: 0, high: 1, medium: 2, watch: 3 };
      const severityDiff = (rank[a.alert_level] || 9) - (rank[b.alert_level] || 9);
      if (severityDiff !== 0) return severityDiff;
      return (b.score || 0) - (a.score || 0);
    }),
    degradation_lists: {
      about_to_fail: aboutToFail.slice(0, 30),
      degrading: degrading.slice(0, 30)
    },
    auto_schedule_suggestions: autoScheduleSuggestions,
    smart_analysis: [
      `Đang theo dõi ${trackingList.length} thiết bị, trong đó ${atRiskList.length} thiết bị đang ở trạng thái cảnh báo hành động.`,
      `${atRiskList.filter((i) => i.days_left !== null && i.days_left <= 7).length} thiết bị đến hạn trong 7 ngày tới cần ưu tiên lịch bảo dưỡng.`,
      `${trackingList.filter((item) => item.primary_trigger_type === 'usage_hours_milestone').length} thiết bị đã chạm mốc giờ vận hành bảo dưỡng.`,
      focusedRiskUnit
        ? `${focusedRiskUnit.unit} đang có cụm rủi ro cao nhất (${focusedRiskUnit.high} mức cao, ${focusedRiskUnit.total} thiết bị theo dõi).`
        : 'Chưa phát hiện cụm rủi ro tập trung theo đơn vị.',
      'Cơ chế cảnh báo đã tách riêng trạng thái theo dõi và hành động khẩn, ưu tiên theo trigger sớm và nghiêm trọng nhất.'
    ]
  };
}

async function syncAutoSchedulesFromSuggestions(suggestions = []) {
  const created = [];
  const createdItems = [];
  const skippedItems = [];
  let skipped = 0;

  for (const item of suggestions) {
    if (!item?.equipment_id) {
      skipped += 1;
      skippedItems.push({
        equipment_id: null,
        equipment_name: item?.equipment_name || 'Không xác định',
        suggested_date: item?.suggested_date || null,
        reason: 'Bỏ qua vì thiếu mã trang bị',
        detail: item?.reason || null
      });
      continue;
    }

    const createdResult = await equipmentService.createMaintenanceSchedule({
      equipment_id: item.equipment_id,
      scheduled_date: item.suggested_date,
      maintenance_type: 'Định kỳ',
      priority: item.priority || 'Trung bình',
      technician_id: item.recommended_technician_id || null,
      technician: item.recommended_technician || item.technician || '',
      recommended_technician_id: item.recommended_technician_id || null,
      recommended_technician: item.recommended_technician || item.technician || '',
      recommended_team: item.recommended_team || null,
      assignment_status: item.assignment_status || null,
      assignment_status_label: item.assignment_status_label || null,
      assignment_source: item.assignment_source || null,
      note: `AI tự động lập lịch: ${item.reason}`,
      source: 'ai',
      status: 'pending'
    }, null, { skipDuplicate: true, duplicateWindowDays: 3 });

    if (createdResult?.skipped) {
      skipped += 1;
      skippedItems.push({
        equipment_id: item.equipment_id,
        equipment_name: item.equipment_name || 'Trang bị',
        suggested_date: item.suggested_date,
        reason: createdResult.reason || 'Bỏ qua vì đã có lịch bảo dưỡng gần thời điểm đề xuất',
        detail: createdResult.duplicate_schedule?.scheduled_date ? `Lịch hiện tại: ${createdResult.duplicate_schedule.scheduled_date}` : null
      });
      continue;
    }

    const record = createdResult?.schedule;
    if (!record) {
      skipped += 1;
      skippedItems.push({
        equipment_id: item.equipment_id,
        equipment_name: item.equipment_name || 'Trang bị',
        suggested_date: item.suggested_date,
        reason: 'Bỏ qua vì không thể tạo lịch tự động',
        detail: null
      });
      continue;
    }

    created.push(record);
    createdItems.push({
      schedule_id: record.schedule_id,
      equipment_id: item.equipment_id,
      equipment_name: item.equipment_name || 'Trang bị',
      suggested_date: item.suggested_date,
      reason: item.reason,
      reason_factors: item.reason_factors || []
    });
  }

  return {
    created: created.length,
    skipped,
    items: created,
    created_items: createdItems,
    skipped_items: skippedItems,
    summary: {
      total_candidates: suggestions.length,
      created: created.length,
      skipped
    }
  };
}

function buildStockForecast(equipment = [], inventories = [], stockTransactions = []) {
  const now = new Date();
  const inventoryByEquipment = inventories.reduce((acc, row) => {
    acc[row.equipment_id] = row;
    return acc;
  }, {});

  const outByEquipment = {};
  stockTransactions.forEach((row) => {
    const txDate = toDate(row.date);
    if (!txDate) return;
    const days = Math.floor((now.getTime() - txDate.getTime()) / (1000 * 60 * 60 * 24));
    if (days > 90 || days < 0) return;
    const type = String(row.type || '').toLowerCase();
    const isOut = ['out', 'consume', 'issued', 'export'].includes(type);
    if (!isOut) return;
    outByEquipment[row.equipment_id] = (outByEquipment[row.equipment_id] || 0) + Number(row.quantity || 0);
  });

  const depletionRisks = equipment.map((eq) => {
    const inventory = inventoryByEquipment[eq.equipment_id];
    const currentQty = Number(inventory?.current_quantity ?? eq.current_quantity ?? 0);
    const minThreshold = Number(inventory?.min_threshold ?? eq.minimum_quantity ?? 0);
    const monthlyUsageFromTx = Number(outByEquipment[eq.equipment_id] || 0) / 3;
    const monthlyUsage = monthlyUsageFromTx > 0
      ? monthlyUsageFromTx
      : Number(eq.monthly_consumption_rate || (eq.usage_per_week || 0) * 4 || 0);
    const dailyUsage = monthlyUsage > 0 ? monthlyUsage / 30 : 0;
    const daysToDepletion = dailyUsage > 0 ? Math.floor(currentQty / dailyUsage) : null;
    const monthsToDepletion = daysToDepletion === null ? null : Number((daysToDepletion / 30).toFixed(2));
    const leadTime = Number(eq.lead_time_days || 30);
    const bufferDays = Math.max(7, Number(eq.stock_buffer_days || 14));
    const nextPeriodDays = Math.max(30, leadTime);
    const predictedNextPeriodUsage = Math.round(dailyUsage * nextPeriodDays);
    const shortageNextPeriod = Math.max(0, predictedNextPeriodUsage - currentQty);

    const rapidDecline = dailyUsage > 0 && (
      daysToDepletion != null && daysToDepletion <= (leadTime + bufferDays + 21)
    );

    let alertLevel = 'safe';
    if ((daysToDepletion != null && daysToDepletion <= leadTime) || shortageNextPeriod > 0) {
      alertLevel = 'emergency';
    } else if (daysToDepletion != null && daysToDepletion <= (leadTime + bufferDays)) {
      alertLevel = 'warning';
    } else if (currentQty > minThreshold && rapidDecline) {
      alertLevel = 'watch';
    }

    const dataQualityFlag = monthlyUsageFromTx > 0
      ? 'good'
      : (Number(eq.monthly_consumption_rate || 0) > 0 ? 'partial' : 'low');
    const confidenceScore = dataQualityFlag === 'good'
      ? 0.88
      : dataQualityFlag === 'partial'
        ? 0.74
        : 0.58;
    const temporaryAssessment = dataQualityFlag === 'low';

    const reasonCodes = [];
    if (daysToDepletion != null && daysToDepletion <= leadTime) reasonCodes.push('DEPLETION_WITHIN_LEAD_TIME');
    if (shortageNextPeriod > 0) reasonCodes.push('SHORTAGE_NEXT_PERIOD');
    if (daysToDepletion != null && daysToDepletion <= (leadTime + bufferDays)) reasonCodes.push('DEPLETION_WITHIN_BUFFER');
    if (alertLevel === 'watch') reasonCodes.push('RAPID_DECLINE_TREND');
    if (temporaryAssessment) reasonCodes.push('LOW_DATA_QUALITY');

    const riskLevel = alertLevel === 'emergency'
      ? 'High'
      : alertLevel === 'warning'
        ? 'Medium'
        : 'Low';

    return {
      equipment_id: eq.equipment_id,
      name: eq.name,
      category: eq.category,
      current_quantity: currentQty,
      min_threshold: minThreshold,
      monthly_usage: Number(monthlyUsage.toFixed(2)),
      lead_time_days: leadTime,
      buffer_days: bufferDays,
      days_to_depletion: daysToDepletion,
      months_to_depletion: monthsToDepletion,
      risk_level: riskLevel,
      alert_level: alertLevel,
      predicted_next_period_usage: predictedNextPeriodUsage,
      shortage_next_period: shortageNextPeriod,
      confidence_score: confidenceScore,
      reason_codes: reasonCodes,
      data_quality_flag: dataQualityFlag,
      temporary_assessment: temporaryAssessment,
      recommended_action: alertLevel === 'safe' ? 'none' : 'shortage_request',
      workflow_type: alertLevel === 'safe' ? null : 'shortage_request'
    };
  });

  const lowStockAlerts = depletionRisks
    .filter((item) => item.alert_level !== 'safe')
    .map((item) => ({
      equipment_id: item.equipment_id,
      equipment_name: item.name,
      current_quantity: item.current_quantity,
      months_to_depletion: item.months_to_depletion,
      level: item.risk_level,
      alert_level: item.alert_level,
      confidence_score: item.confidence_score,
      reason_codes: item.reason_codes,
      data_quality_flag: item.data_quality_flag,
      temporary_assessment: item.temporary_assessment,
      recommended_action: item.recommended_action,
      workflow_type: item.workflow_type,
      message: item.alert_level === 'emergency'
        ? `${item.name}: mức khẩn cấp, tồn ${item.current_quantity}, dự báo thiếu hụt kỳ tới ${item.shortage_next_period}.`
        : item.alert_level === 'warning'
          ? `${item.name}: mức cảnh báo, còn khoảng ${item.days_to_depletion ?? '--'} ngày trước khi cạn tồn.`
          : `${item.name}: mức theo dõi, xu hướng giảm nhanh cần giám sát sát sao.`
    }))
    .sort((a, b) => Number(a.months_to_depletion || 999) - Number(b.months_to_depletion || 999));

  const inventoryProjectionMonthly = Array.from({ length: 7 }).map((_, offset) => {
    const mDate = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const projectedTotal = depletionRisks.reduce((sum, item) => {
      const projected = Math.max(0, Number(item.current_quantity || 0) - (Number(item.monthly_usage || 0) * offset));
      return sum + projected;
    }, 0);

    return {
      month: monthKey(mDate),
      projected_quantity: Number(projectedTotal.toFixed(2))
    };
  });

  const reorderSuggestions = depletionRisks
    .filter((item) => item.alert_level === 'emergency' || item.alert_level === 'warning')
    .map((item) => {
      const targetCoverageDays = 60;
      const targetQty = Math.ceil((item.monthly_usage / 30) * targetCoverageDays);
      const safetyBuffer = Math.max(0, item.min_threshold);
      const recommendedOrder = Math.max(0, targetQty + safetyBuffer - item.current_quantity);
      const orderBeforeDays = item.days_to_depletion === null
        ? Math.max(1, Math.floor(item.lead_time_days * 0.8))
        : Math.max(1, item.days_to_depletion - item.lead_time_days);
      const orderBeforeDate = toYmd(addDays(now, orderBeforeDays));

      return {
        equipment_id: item.equipment_id,
        name: item.name,
        risk_level: item.risk_level,
        alert_level: item.alert_level,
        recommended_order_qty: recommendedOrder,
        suggested_order_before_days: orderBeforeDays,
        suggested_order_before_date: orderBeforeDate,
        rationale: `Tồn hiện tại ${item.current_quantity}, nhu cầu tháng ${item.monthly_usage}, lead time ${item.lead_time_days} ngày.`,
        recommendation_message: `${item.name}: cần nhập thêm ${recommendedOrder} đơn vị, nên nhập trước ngày ${orderBeforeDate}`,
        confidence_score: item.confidence_score,
        reason_codes: item.reason_codes,
        data_quality_flag: item.data_quality_flag,
        temporary_assessment: item.temporary_assessment,
        recommended_action: 'shortage_request',
        workflow_type: 'shortage_request'
      };
    })
    .sort((a, b) => b.recommended_order_qty - a.recommended_order_qty);

  const summary = {
    high_risk_items: depletionRisks.filter((i) => i.risk_level === 'High').length,
    medium_risk_items: depletionRisks.filter((i) => i.risk_level === 'Medium').length,
    low_risk_items: depletionRisks.filter((i) => i.risk_level === 'Low').length
  };

  return {
    summary,
    depletion_risks: depletionRisks.sort((a, b) => {
      const aDays = a.days_to_depletion === null ? 9999 : a.days_to_depletion;
      const bDays = b.days_to_depletion === null ? 9999 : b.days_to_depletion;
      return aDays - bDays;
    }),
    low_stock_alerts: lowStockAlerts,
    inventory_projection: {
      monthly_total: inventoryProjectionMonthly
    },
    reorder_suggestions: reorderSuggestions.slice(0, 30),
    reorder_recommendations: reorderSuggestions.slice(0, 30),
    smart_analysis: [
      `${summary.high_risk_items} mã trang bị có nguy cơ thiếu hụt trong thời gian lead time.`,
      `${reorderSuggestions.filter((s) => s.recommended_order_qty > 0).length} đề xuất nhập bổ sung đã được tạo tự động.`,
      `${lowStockAlerts.length} cảnh báo sắp hết đã được phát hiện theo dự báo tồn kho.`,
      'Nên đồng bộ kế hoạch mua sắm theo nhu cầu thực tế 90 ngày gần nhất để giảm tồn kho chết.'
    ]
  };
}

function buildReplacementIntelligence(equipment = [], maintenanceRecords = []) {
  const nowYear = new Date().getFullYear();

  const maintenanceByEquipment = maintenanceRecords.reduce((acc, record) => {
    const equipmentId = String(record?.equipment_id || '').trim();
    if (!equipmentId) return acc;

    const actions = Array.isArray(record?.actions) ? record.actions : [];
    const isSoftDeleted = actions.some((entry) => String(entry?.action || '').toLowerCase() === 'soft_deleted');
    if (isSoftDeleted) return acc;

    const completionAction = actions.find((entry) => String(entry?.action || '').toLowerCase() === 'schedule_completed') || null;
    const completedAtRaw = completionAction?.completed_at || record?.maintenance_date || record?.created_at;
    const completedAt = toDate(completedAtRaw);
    const actualCost = Number(completionAction?.actual_cost ?? record?.cost ?? 0) || 0;
    const conditionAfter = completionAction?.condition_score_after != null
      ? Number(completionAction.condition_score_after)
      : null;

    if (!acc[equipmentId]) acc[equipmentId] = [];
    acc[equipmentId].push({
      completedAt,
      completedAtRaw,
      actualCost,
      conditionAfter
    });

    return acc;
  }, {});

  Object.keys(maintenanceByEquipment).forEach((equipmentId) => {
    maintenanceByEquipment[equipmentId].sort((a, b) => {
      const ta = a.completedAt ? a.completedAt.getTime() : 0;
      const tb = b.completedAt ? b.completedAt.getTime() : 0;
      return ta - tb;
    });
  });

  const scored = equipment.map((eq) => {
    const allocationYear = Number(eq.allocation_year || nowYear);
    const age = Math.max(0, nowYear - allocationYear);
    const lifespan = Number(eq.expected_lifespan_years || eq.lifespan || 10);
    const wear = Number(eq.wear_level || (100 - Number(eq.condition_score || 80)));
    const historyRows = maintenanceByEquipment[eq.equipment_id] || [];
    const historyActualCostRows = historyRows
      .map((row) => Number(row.actualCost || 0))
      .filter((value) => Number.isFinite(value) && value > 0);
    const repairCostFromHistory = historyActualCostRows.reduce((sum, value) => sum + value, 0);
    const hasReliableHistoryCost = historyActualCostRows.length >= 2;
    const repairCost = hasReliableHistoryCost ? repairCostFromHistory : Number(eq.repair_cost || 0);
    const costDataSource = hasReliableHistoryCost ? 'actual_history' : 'repair_cost_fallback';
    const replacementCost = Number(eq.replacement_cost || 0);
    const repairRatio = replacementCost > 0 ? repairCost / replacementCost : 0;
    const overRepairCost = replacementCost > 0 && repairCost > replacementCost;
    const oldByAge = age >= lifespan;

    const recentMaintenance90d = historyRows.filter((row) => {
      if (!row.completedAt) return false;
      const diffDays = Math.floor((Date.now() - row.completedAt.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 90;
    }).length;

    let repeatedRepairsShortWindow = 0;
    for (let i = 1; i < historyRows.length; i += 1) {
      const prev = historyRows[i - 1];
      const cur = historyRows[i];
      if (!prev.completedAt || !cur.completedAt) continue;
      const diffDays = Math.round((cur.completedAt.getTime() - prev.completedAt.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 30) repeatedRepairsShortWindow += 1;
    }

    const conditionRows = historyRows
      .map((row) => Number(row.conditionAfter))
      .filter((value) => Number.isFinite(value));
    const avgConditionAfter = conditionRows.length
      ? Number((conditionRows.reduce((sum, value) => sum + value, 0) / conditionRows.length).toFixed(1))
      : null;
    const latestConditionAfter = conditionRows.length ? conditionRows[conditionRows.length - 1] : null;

    const lowRepairVsReplace = replacementCost > 0 && repairCost <= replacementCost * 0.35;
    const highReplacementBarrier = replacementCost > 0 && repairCost > 0 && replacementCost >= repairCost * 6;

    let replaceScore = 0;
    if (repairRatio >= 0.7) replaceScore += 35;
    else if (repairRatio >= 0.5) replaceScore += 22;

    if (avgConditionAfter != null && avgConditionAfter < 60) replaceScore += 18;
    if (latestConditionAfter != null && latestConditionAfter < 50) replaceScore += 22;
    else if (latestConditionAfter != null && latestConditionAfter < 65) replaceScore += 10;

    if (repeatedRepairsShortWindow >= 2) replaceScore += 20;
    else if (repeatedRepairsShortWindow === 1) replaceScore += 10;

    if (recentMaintenance90d >= 3) replaceScore += 12;
    if (oldByAge) replaceScore += 15;
    else if (age >= lifespan * 0.85) replaceScore += 8;
    if (wear >= 75) replaceScore += 10;

    if (lowRepairVsReplace && (latestConditionAfter == null || latestConditionAfter >= 70)) replaceScore -= 18;
    if (highReplacementBarrier && (latestConditionAfter == null || latestConditionAfter >= 60)) replaceScore -= 10;

    let recommendation = 'keep';
    if (replaceScore >= 45) recommendation = 'replace';
    else if (replaceScore >= 28) recommendation = 'review';

    const score = Math.max(0, Math.min(100, replaceScore));
    const replacementMessage = recommendation === 'replace'
      ? `${eq.name}: chi phí bảo dưỡng tích lũy và hiệu quả sau sửa không còn tối ưu, nên thay mới`
      : recommendation === 'review'
        ? `${eq.name}: cần đánh giá song song phương án bảo dưỡng tiếp và mua mới trong kỳ tới`
        : `${eq.name}: tiếp tục bảo dưỡng là phương án kinh tế hơn hiện tại`;

    const reasonParts = [];
    if (costDataSource === 'actual_history') reasonParts.push('Ưu tiên chi phí thực tế từ lịch sử bảo dưỡng');
    if (costDataSource === 'repair_cost_fallback') reasonParts.push('Chưa đủ lịch sử chi phí thực tế, đang dùng repair_cost làm tham chiếu');
    if (repairRatio >= 0.5) reasonParts.push('Chi phí bảo dưỡng tích lũy cao so với thay mới');
    if (repeatedRepairsShortWindow >= 1) reasonParts.push('Có sửa chữa lặp lại trong thời gian ngắn');
    if (latestConditionAfter != null && latestConditionAfter < 65) reasonParts.push('Sức khỏe sau bảo dưỡng còn thấp');
    if (recentMaintenance90d >= 3) reasonParts.push('Tần suất bảo dưỡng 90 ngày gần đây cao');
    if (lowRepairVsReplace) reasonParts.push('Chi phí bảo dưỡng vẫn thấp hơn nhiều so với thay mới');
    if (highReplacementBarrier) reasonParts.push('Chi phí mua mới đang rất cao');

    return {
      equipment_id: eq.equipment_id,
      name: eq.name,
      category: eq.category,
      age_years: age,
      expected_lifespan_years: lifespan,
      wear_level: wear,
      maintenance_cost_total: Number(repairCost.toFixed(2)),
      repair_cost: repairCost,
      replacement_cost: replacementCost,
      cost_data_source: costDataSource,
      cost_history_count: historyActualCostRows.length,
      is_temporary_assessment: !hasReliableHistoryCost,
      repair_ratio: Number(repairRatio.toFixed(2)),
      maintenance_count: historyRows.length,
      recent_maintenance_90d: recentMaintenance90d,
      repeated_repairs_short_window: repeatedRepairsShortWindow,
      avg_condition_after: avgConditionAfter,
      latest_condition_after: latestConditionAfter,
      is_old_by_age: oldByAge,
      is_repair_over_replacement: overRepairCost,
      recommendation,
      score: Number(score.toFixed(2)),
      reasoning: reasonParts,
      replacement_message: replacementMessage,
      rationale: recommendation === 'replace'
        ? (reasonParts[0] || 'Chi phí/hiệu quả bảo dưỡng không còn tối ưu, nên thay mới.')
        : recommendation === 'review'
          ? (reasonParts[0] || 'Cần đánh giá thêm dựa trên chi phí và hiệu quả sau bảo dưỡng.')
          : (reasonParts[0] || 'Thiết bị còn trong ngưỡng khai thác, bảo dưỡng tiếp là hợp lý.')
    };
  });

  const urgent = scored
    .filter((item) => item.recommendation === 'replace')
    .sort((a, b) => b.score - a.score);
  const watchlist = scored
    .filter((item) => item.recommendation === 'review')
    .sort((a, b) => b.score - a.score);

  const repairVsReplace = scored
    .map((item) => {
      const hasCostData = item.repair_cost > 0 && item.replacement_cost > 0;
      const dataQualityFlag = hasCostData
        ? (item.cost_data_source === 'actual_history' ? 'good' : 'partial')
        : 'low';
      const temporaryAssessment = !hasCostData;

      const replaceThreshold = 0.7;
      const reviewLowerThreshold = 0.5;
      const reviewUpperThreshold = 0.7;
      const ageThreshold = Math.ceil(Number(item.expected_lifespan_years || 10) * 0.95);
      const repeatedLowHealth = Number(item.repeated_repairs_short_window || 0) >= 1
        && Number(item.latest_condition_after ?? item.avg_condition_after ?? 100) < 55;
      const ageExceeded = Number(item.age_years || 0) >= ageThreshold;

      const isReplaceByRatio = hasCostData && Number(item.repair_ratio || 0) >= replaceThreshold;
      const isReviewByRatio = hasCostData
        && Number(item.repair_ratio || 0) >= reviewLowerThreshold
        && Number(item.repair_ratio || 0) < reviewUpperThreshold;

      let decision = 'repair';
      if (!hasCostData) {
        decision = repeatedLowHealth || ageExceeded ? 'review' : 'repair';
      } else if (isReplaceByRatio || repeatedLowHealth || ageExceeded) {
        decision = 'replace';
      } else if (isReviewByRatio || item.recent_maintenance_90d >= 2) {
        decision = 'review';
      }

      const reasonCodes = [];
      if (isReplaceByRatio) reasonCodes.push('REPAIR_OVER_REPLACEMENT_THRESHOLD');
      if (repeatedLowHealth) reasonCodes.push('LOW_HEALTH_AFTER_MAINTENANCE_REPEAT');
      if (ageExceeded) reasonCodes.push('AGE_EXCEEDED_THRESHOLD');
      if (isReviewByRatio) reasonCodes.push('RATIO_BORDERLINE_REVIEW');
      if (temporaryAssessment) reasonCodes.push('TEMPORARY_ASSESSMENT_MISSING_COST');

      const confidenceScore = temporaryAssessment
        ? 0.56
        : decision === 'replace'
          ? 0.9
          : decision === 'review'
            ? 0.76
            : 0.82;

      return {
        equipment_id: item.equipment_id,
        name: item.name,
        repair_cost: item.repair_cost,
        replacement_cost: item.replacement_cost,
        cost_gap: Number((item.repair_cost - item.replacement_cost).toFixed(2)),
        maintenance_count: item.maintenance_count,
        recent_maintenance_90d: item.recent_maintenance_90d,
        repeated_repairs_short_window: item.repeated_repairs_short_window,
        avg_condition_after: item.avg_condition_after,
        latest_condition_after: item.latest_condition_after,
        decision,
        is_replace_recommended: decision === 'replace',
        confidence_score: confidenceScore,
        reason_codes: reasonCodes,
        data_quality_flag: dataQualityFlag,
        temporary_assessment: temporaryAssessment,
        recommended_action: decision === 'replace'
          ? 'replacement_request'
          : decision === 'review'
            ? 'manual_review'
            : 'repair',
        workflow_type: decision === 'replace' ? 'replacement_request' : null,
        rationale: decision === 'replace'
          ? 'Chi phí bảo dưỡng tích lũy cao hoặc hiệu quả sau bảo dưỡng thấp, nên thay mới.'
          : decision === 'review'
            ? 'Có dấu hiệu kém hiệu quả, cần so sánh thêm giữa bảo dưỡng và thay mới.'
            : 'Bảo dưỡng tiếp vẫn kinh tế và phù hợp hơn phương án mua mới.',
        message: item.repair_cost > item.replacement_cost
          ? `${item.name}: sửa ${item.repair_cost} > mua mới ${item.replacement_cost} -> đề xuất thay`
          : decision === 'replace'
            ? `${item.name}: nên thay mới để tối ưu vòng đời`
            : decision === 'review'
              ? `${item.name}: cân nhắc sửa hoặc thay trong kỳ tới`
              : `${item.name}: ưu tiên sửa chữa`
      };
    });

  const replacementMessages = scored
    .filter((item) => item.recommendation !== 'keep')
    .slice(0, 20)
    .map((item) => item.replacement_message);

  const replaceByAgeCount = scored.filter((item) => item.is_old_by_age).length;
  const replaceByCostCount = scored.filter((item) => item.is_repair_over_replacement).length;

  return {
    summary: {
      urgent_replacement: urgent.length,
      watchlist: watchlist.length,
      healthy: scored.filter((item) => item.recommendation === 'keep').length,
      replace_by_age: replaceByAgeCount,
      replace_by_cost: replaceByCostCount
    },
    urgent,
    watchlist,
    replacement_messages: replacementMessages,
    repair_vs_replace: repairVsReplace,
    smart_analysis: [
      `${urgent.length} trang bị được khuyến nghị thay mới ngay.`,
      `${replaceByAgeCount} trang bị đã vượt tuổi thọ khai thác.`,
      `${replaceByCostCount} trang bị có chi phí sửa lớn hơn mua mới.`,
      `${watchlist.length} trang bị ở trạng thái cần đánh giá sửa chữa/thay mới trong kỳ tới.`,
      'Ưu tiên thay mới theo điểm rủi ro tổng hợp (tuổi đời + hao mòn + chi phí sửa chữa).'
    ]
  };
}

function buildNarrativeInsights({ usageLogs = [], trainingSchedules = [], demandForecast = {}, stockForecast = {}, maintenanceIntelligence = {}, replacementRecommendation = {} }) {
  const now = new Date();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const inWindow = (value, fromDays, toDays = 0) => {
    const d = toDate(value);
    if (!d) return false;
    const diffDays = Math.floor((now.getTime() - d.getTime()) / DAY_MS);
    return diffDays >= toDays && diffDays < fromDays;
  };

  const usageRecent30 = usageLogs
    .filter((row) => inWindow(row.start_time, 30, 0))
    .reduce((sum, row) => sum + Number(row.quantity_used || 0), 0);
  const usagePrev30 = usageLogs
    .filter((row) => inWindow(row.start_time, 60, 30))
    .reduce((sum, row) => sum + Number(row.quantity_used || 0), 0);

  const trainingRecent30 = trainingSchedules.filter((row) => inWindow(row.training_date, 30, 0)).length;
  const trainingPrev30 = trainingSchedules.filter((row) => inWindow(row.training_date, 60, 30)).length;

  const narratives = [];
  if (usageRecent30 > usagePrev30 && trainingRecent30 > trainingPrev30) {
    narratives.push(`Nhu cầu tăng do nhiều đợt huấn luyện: ${trainingRecent30} đợt gần đây (trước đó ${trainingPrev30}), mức sử dụng tăng từ ${usagePrev30} lên ${usageRecent30}.`);
  } else if (usageRecent30 > usagePrev30) {
    narratives.push(`Nhu cầu trang bị đang tăng trong 30 ngày gần đây (từ ${usagePrev30} lên ${usageRecent30}).`);
  }

  const equipmentRecent14 = {};
  const equipmentPrev14 = {};
  usageLogs.forEach((row) => {
    const key = row.equipment_id || 'unknown';
    const qty = Number(row.quantity_used || 0);
    if (inWindow(row.start_time, 14, 0)) {
      equipmentRecent14[key] = (equipmentRecent14[key] || 0) + qty;
    } else if (inWindow(row.start_time, 28, 14)) {
      equipmentPrev14[key] = (equipmentPrev14[key] || 0) + qty;
    }
  });

  const anomalies = Object.entries(equipmentRecent14)
    .map(([equipmentId, recent]) => {
      const prev = Number(equipmentPrev14[equipmentId] || 0);
      const ratio = prev > 0 ? recent / prev : recent > 0 ? 10 : 0;
      return {
        equipment_id: equipmentId,
        recent,
        prev,
        ratio
      };
    })
    .filter((item) => item.recent >= 20 && item.ratio >= 1.8)
    .sort((a, b) => b.ratio - a.ratio);

  if (anomalies[0]) {
    narratives.push(`Thiết bị ${anomalies[0].equipment_id} có tần suất sử dụng cao bất thường (x${anomalies[0].ratio.toFixed(2)} so với 14 ngày trước).`);
  }

  const topUnit = demandForecast.by_unit?.[0];
  if (topUnit) {
    narratives.push(`Đơn vị ${topUnit.unit_id} tiêu thụ nhiều nhất với dự báo ${topUnit.predicted_next_30d} đơn vị trong 30 ngày tới.`);
  }

  const lowStockTop = stockForecast.low_stock_alerts?.[0];
  if (lowStockTop) {
    narratives.push(`Cảnh báo tồn kho: ${lowStockTop.message}. Cần ưu tiên kế hoạch nhập hàng.`);
  }

  const dueMaintenance = maintenanceIntelligence.maintenance_alerts?.find((item) => item.type === 'maintenance_due');
  if (dueMaintenance) {
    narratives.push(`Bảo trì ưu tiên: ${dueMaintenance.message}.`);
  }

  const replacementTop = replacementRecommendation.replacement_messages?.[0];
  if (replacementTop) {
    narratives.push(`Đề xuất thay thế: ${replacementTop}.`);
  }

  if (!narratives.length) {
    narratives.push('Dữ liệu hiện tại ổn định, chưa phát hiện biến động bất thường về nhu cầu và bảo trì.');
  }

  return narratives.slice(0, 12);
}

async function intelligenceDashboard() {
  const [equipment, usageLogs, inventories, stockTransactions, predictions, trainingSchedules, maintenanceRecords, maintenanceSchedules] = await Promise.all([
    prisma.equipment.findMany({ orderBy: { created_at: 'desc' } }),
    prisma.usageLog.findMany({ orderBy: { start_time: 'asc' } }),
    prisma.inventory.findMany(),
    prisma.stockTransaction.findMany({ orderBy: { date: 'asc' } }),
    prisma.maintenancePrediction.findMany({ orderBy: { created_at: 'desc' } }),
    prisma.trainingSchedule.findMany({ orderBy: { training_date: 'desc' } }),
    prisma.maintenanceRecord.findMany({ orderBy: { maintenance_date: 'desc' } }),
    prisma.maintenanceSchedule.findMany({ orderBy: { updated_at: 'desc' } })
  ]);

  const demandForecast = buildDemandForecast(usageLogs, equipment);
  const maintenanceIntelligence = buildMaintenanceIntelligence(equipment, predictions, maintenanceRecords, maintenanceSchedules);
  const stockForecast = buildStockForecast(equipment, inventories, stockTransactions);
  const replacementRecommendation = buildReplacementIntelligence(equipment, maintenanceRecords);
  const autoScheduleResult = {
    created: 0,
    skipped: 0,
    items: [],
    created_items: [],
    skipped_items: [],
    summary: {
      total_candidates: Array.isArray(maintenanceIntelligence.auto_schedule_suggestions)
        ? maintenanceIntelligence.auto_schedule_suggestions.length
        : 0,
      created: 0,
      skipped: 0
    },
    dry_run: true,
    created_schedule_count: 0
  };

  const alerts = [
    ...(maintenanceIntelligence.maintenance_alerts || []).map((row) => ({
      type: row.type,
      level: row.level,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name,
      message: row.message
    })),
    ...(stockForecast.low_stock_alerts || []).map((row) => ({
      type: 'low_stock',
      level: row.level,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name,
      message: row.message
    }))
  ];

  const aiInsights = buildNarrativeInsights({
    usageLogs,
    trainingSchedules,
    demandForecast,
    stockForecast,
    maintenanceIntelligence,
    replacementRecommendation
  });

  return {
    generated_at: new Date().toISOString(),
    dashboard: {
      total_equipment: equipment.length,
      total_predictions: predictions.length,
      maintenance_due_soon: maintenanceIntelligence.maintenance_alerts?.filter((row) => row.type === 'maintenance_due').length || 0,
      high_maintenance_risk: maintenanceIntelligence.risk_summary?.high || 0,
      urgent_replacements: replacementRecommendation.summary?.urgent_replacement || 0,
      soon_out_of_stock: stockForecast.summary?.high_risk_items || 0,
      about_to_fail: maintenanceIntelligence.degradation_lists?.about_to_fail?.length || 0,
      overview: {
        total_equipment: equipment.length,
        avg_health_score: Math.round(equipment.reduce((sum, row) => sum + Number(row.condition_score || 0), 0) / Math.max(1, equipment.length))
      }
    },
    summary: {
      total_equipment: equipment.length,
      total_alerts: alerts.length,
      high_maintenance_risk: maintenanceIntelligence.risk_summary?.high || 0,
      low_stock_items: stockForecast.summary?.high_risk_items || 0,
      actionable_count: maintenanceIntelligence.risk_summary?.actionable_total || 0,
      auto_suggestion_count: autoScheduleResult.summary.total_candidates || 0,
      created_schedule_count: 0
    },
    alerts,
    auto_maintenance_schedule: autoScheduleResult,
    demand_forecast: demandForecast,
    maintenance_intelligence: maintenanceIntelligence,
    stock_forecast: stockForecast,
    replacement_recommendation: replacementRecommendation,
    ai_insight_narrative: aiInsights,
    ai_insights: aiInsights,
    health_score: {
      average: Math.round(equipment.reduce((sum, row) => sum + Number(row.condition_score || 0), 0) / Math.max(1, equipment.length)),
      distribution: {
        good: equipment.filter((item) => Number(item.condition_score || 0) >= 80).length,
        warning: equipment.filter((item) => Number(item.condition_score || 0) >= 50 && Number(item.condition_score || 0) < 80).length,
        critical: equipment.filter((item) => Number(item.condition_score || 0) < 50).length
      }
    }
  };
}

function normalizeWeatherFactor(weather = '') {
  const value = String(weather || '').toLowerCase();
  if (['rainy', 'storm', 'windy', 'mưa', 'bao'].some((token) => value.includes(token))) return 1.12;
  if (['cloudy', 'foggy', 'nhiều mây'].some((token) => value.includes(token))) return 1.06;
  return 1;
}

async function forecastDemandRealtime(payload = {}) {
  const equipmentId = payload.equipment_id || payload.equipmentId;
  const unit = payload.unit || payload.unit_id || payload.unitId;
  const horizonDays = Math.max(7, Number(payload.horizon_days || payload.period_days || 30));
  const fromDate = toYmd(addDays(new Date(), -60));

  const [equipmentRecord, usageLogs, recentSessions, sessionUsages, unitSize] = await Promise.all([
    equipmentId ? prisma.equipment.findUnique({ where: { equipment_id: equipmentId } }) : Promise.resolve(null),
    prisma.usageLog.findMany({
      where: {
        ...(equipmentId ? { equipment_id: equipmentId } : {}),
        ...(unit ? { unit_id: String(unit) } : {}),
        start_time: { gte: fromDate }
      },
      orderBy: { start_time: 'asc' }
    }),
    prisma.trainingSession.findMany({ where: { date: { gte: fromDate } }, orderBy: { date: 'asc' } }),
    safeTrainingEquipmentUsageFindMany({
      where: {
        ...(equipmentId ? { equipment_id: equipmentId } : {}),
        session: { date: { gte: fromDate } }
      },
      include: { session: true }
    }),
    unit
      ? prisma.soldier.count({ where: { unit: String(unit), status: 'active' } })
      : Promise.resolve(0)
  ]);

  const usageHistory = usageLogs.map((row) => Number(row.quantity_used || 0));
  const avgUsage = usageHistory.length ? average(usageHistory) : 0;
  const trainingCount = recentSessions.length;
  const trainingUsageQty = sessionUsages.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
  const weatherFactor = recentSessions.reduce((factor, session) => factor * normalizeWeatherFactor(session.weather), 1);
  const boundedWeatherFactor = Math.min(1.35, Math.max(1, weatherFactor / Math.max(1, trainingCount)));
  const trainingBoost = trainingCount > 0 ? Math.min(1.3, 1.2 + Math.min(0.1, trainingCount * 0.01)) : 1;
  const unitScale = unitSize >= 150 ? 1.3 : unitSize >= 100 ? 1.18 : unitSize >= 50 ? 1.08 : 1;
  const base = avgUsage * trainingBoost * boundedWeatherFactor * unitScale;

  const forecast = [1, 2, 3].map((step) => Math.round(base * (1 + 0.08 * step)));
  const forecast7Days = Array.from({ length: 7 }).map((_, idx) => Number((base * (1 + idx * 0.03)).toFixed(2)));
  const forecast30Days = Array.from({ length: 30 }).map((_, idx) => Number((base * (1 + idx * 0.01)).toFixed(2)));
  const forecast90Days = Array.from({ length: 90 }).map((_, idx) => Number((base * (1 + idx * 0.004)).toFixed(2)));

  const explain = [];
  explain.push(`Mức dùng trung bình hiện tại: ${avgUsage.toFixed(2)}.`);
  if (trainingCount > 0) explain.push(`Có ${trainingCount} buổi huấn luyện trong 60 ngày gần nhất, tăng nhu cầu ${Math.round((trainingBoost - 1) * 100)}%.`);
  if (boundedWeatherFactor > 1.01) explain.push('Thời tiết xấu làm tăng nhu cầu trang bị hỗ trợ.');
  if (unitScale > 1) explain.push(`Quy mô đơn vị ${unitSize || 'N/A'} làm hệ số nhu cầu tăng ${Math.round((unitScale - 1) * 100)}%.`);

  const trend = forecast7Days[forecast7Days.length - 1] > forecast7Days[0] ? 'TĂNG' : 'GIẢM';

  const usagePayload = usageLogs.map((row) => ({
    equipment_id: row.equipment_id,
    date: String(row.start_time || '').slice(0, 10),
    usage_count: Number(row.quantity_used || 0),
    unit_id: row.unit_id || unit || null
  }));

  const trainingPayload = recentSessions.map((session) => ({
    unit_id: session.unit || unit || null,
    date: String(session.date || '').slice(0, 10),
    expected_usage: Number(session.expected_participants || 0)
  }));

  const month = new Date().getMonth() + 1;
  const season = month >= 5 && month <= 10 ? 'rainy' : 'dry';
  const category = equipmentRecord?.category || payload.category || 'Khác';
  const externalPayload = {
    equipment: {
      equipment_id: equipmentId || 'N/A',
      equipment_name: equipmentRecord?.name || payload.equipment_name || payload.equipmentName || null,
      category,
      unit_id: unit || null,
      condition_score: Number(payload.health_score || equipmentRecord?.condition_score || 80),
      usage_per_week: Number(equipmentRecord?.usage_per_week || 0),
      total_run_km: Number(equipmentRecord?.total_run_km || 0),
      replacement_cost: Number(payload.replacement_cost || equipmentRecord?.replacement_cost || 0),
      repair_cost: Number(payload.maintenance_cost || payload.maintenance_cost_total || equipmentRecord?.repair_cost || 0)
    },
    usage_logs: usagePayload,
    training_schedule: trainingPayload,
    period_days: Number(payload.period_days || 90),
    context: {
      training: trainingCount > 0,
      weather: season,
      season,
      month,
      equipment_type: category,
      unit_size: unitSize || Number(payload.unit_size || 0) || null,
      horizon_days: horizonDays
    }
  };

  const external = await callExternalAi('/forecast/usage', externalPayload);
  if (external && Array.isArray(external.forecast_30_days) && external.forecast_30_days.length) {
    const ext7 = (external.forecast_7_days || external.forecast_30_days || []).slice(0, 7).map((v) => Number(v || 0));
    const ext30 = (external.forecast_30_days || []).slice(0, 30).map((v) => Number(v || 0));
    const ext90 = (external.forecast_90_days || []).slice(0, 90).map((v) => Number(v || 0));
    const extTrend = String(external.trend_label || external.trend || '').toLowerCase().includes('increase') ? 'TĂNG' : 'GIẢM';
    return {
      equipment_id: equipmentId || null,
      unit: unit || null,
      forecast: ext7,
      forecast_7_days: ext7,
      forecast_30_days: ext30,
      forecast_90_days: ext90,
      trend: extTrend,
      trend_label: extTrend.toLowerCase(),
      training_usage_quantity: trainingUsageQty,
      confidence: Number(external.confidence || 0.8),
      prediction_source: 'ai_service',
      key_factors: Array.isArray(external.key_factors) ? external.key_factors : [],
      reason: explain,
      explain
    };
  }

  return {
    equipment_id: equipmentId || null,
    unit: unit || null,
    forecast,
    forecast_7_days: forecast7Days,
    forecast_30_days: forecast30Days,
    forecast_90_days: forecast90Days,
    trend,
    trend_label: trend.toLowerCase(),
    training_usage_quantity: trainingUsageQty,
    confidence: 0.68,
    prediction_source: 'fallback_rule',
    key_factors: [
      { feature: 'training_session', impact: Number(trainingCount || 0) },
      { feature: 'unit_size', impact: Number(unitSize || 0) },
      { feature: 'seasonality', impact: Number(new Date().getMonth() + 1) }
    ],
    reason: explain,
    explain
  };
}

async function maintenanceHealthRealtime(payload = {}) {
  const equipmentId = payload.equipment_id || payload.equipmentId;
  const horizonDays = Math.max(7, Number(payload.horizon_days || payload.period_days || 30));
  if (!equipmentId) {
    const error = new Error('Thiếu equipment_id');
    error.status = 400;
    throw error;
  }

  const equipment = await prisma.equipment.findUnique({ where: { equipment_id: equipmentId } });
  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị');
    error.status = 404;
    throw error;
  }

  const fromDate = toYmd(addDays(new Date(), -60));
  const trainingUsage = await safeTrainingEquipmentUsageFindMany({
    where: { equipment_id: equipmentId, session: { date: { gte: fromDate } } },
    include: { session: true }
  });

  const lastMaintenanceDate = toDate(equipment.last_maintenance);
  const lastMaintenanceDays = lastMaintenanceDate
    ? Math.max(0, Math.floor((Date.now() - lastMaintenanceDate.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  const nowYear = new Date().getFullYear();
  const yearsUsed = payload.years_used != null
    ? Number(payload.years_used)
    : Math.max(0, nowYear - Number(equipment.allocation_year || nowYear));
  const lifespan = Number(payload.lifespan || equipment.expected_lifespan_years || equipment.lifespan || 10);
  const usageCount = Number(payload.usage_count || equipment.usage_count || 0);
  const usageLimit = Math.max(1, Number(payload.max_usage_limit || equipment.usage_per_week || 100) * 52);
  const trainingFrequency = trainingUsage.length;

  const ageComponent = Math.max(0, 100 - ((yearsUsed / Math.max(1, lifespan)) * 100));
  const usageComponent = Math.max(0, 100 - ((usageCount / usageLimit) * 100));
  const trainingComponent = Math.max(0, 100 - Math.min(100, trainingFrequency * 8));

  const horizonStress = Math.min(1.2, Math.max(1, 1 + ((horizonDays - 30) / 240)));
  const healthScore = Number((
    (0.4 * ageComponent + 0.3 * usageComponent + 0.3 * trainingComponent) / horizonStress
  ).toFixed(2));
  const status = healthScore < 50 ? 'CRITICAL' : healthScore < 80 ? 'WARNING' : 'OK';

  const explain = [
    `Tuổi thọ sử dụng: ${yearsUsed}/${lifespan} năm.`,
    `Số lần sử dụng: ${usageCount}/${usageLimit}.`,
    `Tần suất huấn luyện 60 ngày: ${trainingFrequency} buổi dùng thiết bị.`
  ];
  if (status === 'CRITICAL') explain.push('Thiết bị có rủi ro cao, cần bảo trì sớm.');

  const externalPayload = {
    equipment_id: equipmentId,
    usage_count: usageCount,
    max_usage_limit: usageLimit,
    temperature: Number(payload.temperature || 35),
    vibration: Number(payload.vibration || 20),
    last_maintenance_days: Number(payload.last_maintenance_days || lastMaintenanceDays)
  };
  const external = await callExternalAi('/maintenance/predictive', externalPayload);
  if (external && typeof external.health_score === 'number') {
    const failureProbability = Number(external.failure_probability || Math.max(0.02, (100 - Number(external.health_score || healthScore)) / 100));
    return {
      equipment_id: equipmentId,
      healthScore: Number(external.health_score),
      status: external.status || status,
      failure_probability: failureProbability,
      confidence: Number(external.confidence || 0.8),
      prediction_source: 'ai_service',
      maintenance_priority: external.maintenance_priority || (status === 'CRITICAL' ? 'Khẩn cấp' : status === 'WARNING' ? 'Cao' : 'Bình thường'),
      top_causes: Array.isArray(external.top_causes) ? external.top_causes : [],
      explain: [
        ...explain,
        external.prediction ? `Du doan AI service: ${external.prediction}.` : null,
        external.action ? `Hanh dong de xuat: ${external.action}.` : null
      ].filter(Boolean)
    };
  }

  return {
    equipment_id: equipmentId,
    healthScore,
    status,
    failure_probability: Number(Math.max(0.02, (100 - healthScore) / 100).toFixed(4)),
    confidence: 0.72,
    prediction_source: 'fallback_rule',
    maintenance_priority: status === 'CRITICAL' ? 'Khẩn cấp' : status === 'WARNING' ? 'Cao' : 'Bình thường',
    top_causes: explain.slice(0, 3),
    explain
  };
}

async function inventoryForecastRealtime(payload = {}) {
  const equipmentId = payload.equipment_id || payload.equipmentId;
  const horizonDays = Math.max(7, Number(payload.horizon_days || payload.period_days || 30));
  if (!equipmentId) {
    const error = new Error('Thiếu equipment_id');
    error.status = 400;
    throw error;
  }

  const [equipment, inventory, usageLogs, trainingUsage] = await Promise.all([
    prisma.equipment.findUnique({ where: { equipment_id: equipmentId } }),
    prisma.inventory.findUnique({ where: { equipment_id: equipmentId } }),
    prisma.usageLog.findMany({ where: { equipment_id: equipmentId }, orderBy: { start_time: 'desc' }, take: 30 }),
    safeTrainingEquipmentUsageFindMany({ where: { equipment_id: equipmentId }, include: { session: true }, take: 30 })
  ]);

  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị');
    error.status = 404;
    throw error;
  }

  const currentStock = Number(payload.current_stock || inventory?.current_quantity || equipment.current_quantity || 0);
  const leadTime = Number(payload.lead_time || equipment.lead_time_days || 30);
  const usageAvg = usageLogs.length
    ? average(usageLogs.map((row) => Number(row.quantity_used || 0)))
    : Number(equipment.monthly_consumption_rate || 0) / 30;
  const trainingBoostQty = trainingUsage.reduce((sum, row) => sum + Number(row.quantity || 0), 0) / Math.max(1, trainingUsage.length || 1);
  const effectiveDailyUsage = Number((usageAvg + trainingBoostQty * 0.3).toFixed(2));
  const projectedNeed = Math.ceil(effectiveDailyUsage * leadTime * 1.2);
  const daysLeft = effectiveDailyUsage > 0 ? Number((currentStock / effectiveDailyUsage).toFixed(2)) : null;
  const status = daysLeft !== null && daysLeft <= leadTime ? 'LOW' : 'ENOUGH';
  const demandPreview = await forecastDemandRealtime({
    equipment_id: equipmentId,
    unit: equipment.unit,
    unit_size: payload.unit_size || equipment.current_quantity || currentStock,
    period_days: horizonDays,
    horizon_days: horizonDays
  }).catch(() => null);
  const demandWindowTotal = horizonDays <= 7
    ? (Array.isArray(demandPreview?.forecast_7_days)
      ? demandPreview.forecast_7_days.slice(0, horizonDays).reduce((sum, value) => sum + Number(value || 0), 0)
      : projectedNeed)
    : horizonDays <= 30
      ? (Array.isArray(demandPreview?.forecast_30_days)
        ? demandPreview.forecast_30_days.slice(0, horizonDays).reduce((sum, value) => sum + Number(value || 0), 0)
        : projectedNeed)
      : (Array.isArray(demandPreview?.forecast_90_days)
        ? demandPreview.forecast_90_days.slice(0, Math.min(90, horizonDays)).reduce((sum, value) => sum + Number(value || 0), 0)
        : projectedNeed);
  const demand30 = demandWindowTotal > 0
    ? demandWindowTotal
    : projectedNeed;
  const blendedDailyUsage = Number((Math.max(effectiveDailyUsage, demand30 / Math.max(7, horizonDays))).toFixed(2));
  const safetyStock = Number((blendedDailyUsage * Math.max(3, leadTime * 0.4)).toFixed(2));
  const reorderPoint = Number(((blendedDailyUsage * leadTime) + safetyStock).toFixed(2));
  const stockoutRisk = Number(Math.min(0.99, Math.max(0.01, 1 - (Number(daysLeft || 0) / Math.max(1, leadTime)))).toFixed(4));
  const categoryText = normalizeLookupText(equipment.category || payload.category || '');
  const usageClass = stockoutRisk >= 0.75
    ? 'dung_nhanh'
    : (categoryText.includes('dan') || categoryText.includes('ten lua') || categoryText.includes('y te')
      ? 'vat_tu_thiet_yeu'
      : 'dung_cham');

  const external = await callExternalAi('/inventory/optimize', {
    current_stock: currentStock,
    avg_daily_usage: blendedDailyUsage,
    lead_time: leadTime
  });
  if (external && typeof external.suggested_order !== 'undefined') {
    return {
      equipment_id: equipmentId,
      current_stock: currentStock,
      lead_time: leadTime,
      avg_daily_usage: blendedDailyUsage,
      projected_need: Number(external.suggested_order) || projectedNeed,
      suggested_order: Number(external.suggested_order) || projectedNeed,
      days_left: external.days_left != null ? Number(external.days_left) : daysLeft,
      status: external.status || status,
      prediction_source: 'ai_service',
      safety_stock: Number(external.safety_stock || safetyStock),
      reorder_point: Number(external.reorder_point || reorderPoint),
      stockout_risk: Number(external.stockout_risk || stockoutRisk),
      usage_class: external.priority_class || usageClass,
      explain: [
        `Nhu cầu dùng/ngày: ${blendedDailyUsage}.`,
        `Lead time nhập kho: ${leadTime} ngày.`,
        'So lieu du bao lay tu AI service va du phong boi fallback noi bo.'
      ]
    };
  }

  return {
    equipment_id: equipmentId,
    current_stock: currentStock,
    lead_time: leadTime,
    avg_daily_usage: blendedDailyUsage,
    projected_need: Math.ceil(demand30),
    suggested_order: Math.ceil(Math.max(projectedNeed, demand30)),
    days_left: daysLeft,
    status,
    prediction_source: 'fallback_rule',
    safety_stock: safetyStock,
    reorder_point: reorderPoint,
    stockout_risk: stockoutRisk,
    usage_class: usageClass,
    explain: [
      `Nhu cầu dùng/ngày: ${blendedDailyUsage}.`,
      `Lead time nhập kho: ${leadTime} ngày.`,
      `Tác động huấn luyện đã được cộng vào dự báo tồn kho.`
    ]
  };
}

async function replacementRealtime(payload = {}) {
  const equipmentId = payload.equipment_id || payload.equipmentId;
  const horizonDays = Math.max(7, Number(payload.horizon_days || payload.period_days || 30));
  const [equipment, maintenanceLogs, maintenanceRecords] = await Promise.all([
    equipmentId
      ? prisma.equipment.findUnique({ where: { equipment_id: equipmentId } })
      : Promise.resolve(null),
    equipmentId
      ? prisma.maintenanceLog.findMany({ where: { equipment_id: equipmentId }, orderBy: { maintenance_date: 'desc' }, take: 24 })
      : Promise.resolve([]),
    equipmentId
      ? prisma.maintenanceRecord.findMany({ where: { equipment_id: equipmentId }, orderBy: { maintenance_date: 'desc' }, take: 36 })
      : Promise.resolve([])
  ]);

  const lifespan = Number(payload.lifespan || equipment?.expected_lifespan_years || equipment?.lifespan || 10);
  const yearsUsed = Number(
    payload.years_used
    || (equipment?.allocation_year ? (new Date().getFullYear() - Number(equipment.allocation_year)) : 0)
  );
  const maintenanceCostRows = maintenanceRecords.reduce((acc, row) => {
    const actions = Array.isArray(row?.actions) ? row.actions : [];
    const deleted = actions.some((entry) => String(entry?.action || '').toLowerCase() === 'soft_deleted');
    if (deleted) return acc;
    const completionAction = actions.find((entry) => String(entry?.action || '').toLowerCase() === 'schedule_completed') || null;
    const actualCost = Number(completionAction?.actual_cost ?? row?.cost ?? 0);
    const completedAt = toDate(completionAction?.completed_at || row?.maintenance_date || row?.created_at);
    const conditionAfter = completionAction?.condition_score_after != null
      ? Number(completionAction.condition_score_after)
      : null;
    if (Number.isFinite(actualCost) && actualCost >= 0) {
      acc.push({ actualCost, completedAt, conditionAfter });
    }
    return acc;
  }, []);

  maintenanceCostRows.sort((a, b) => {
    const ta = a.completedAt ? a.completedAt.getTime() : 0;
    const tb = b.completedAt ? b.completedAt.getTime() : 0;
    return ta - tb;
  });

  const historyCostCount = maintenanceCostRows.length;
  const maintenanceCostFromHistory = maintenanceCostRows.reduce((sum, row) => sum + Number(row.actualCost || 0), 0);
  const fallbackRepairCost = Number(equipment?.repair_cost || 0);
  const payloadMaintenanceCost = Number(payload.maintenance_cost_total ?? payload.maintenance_cost);
  const hasPayloadMaintenanceCost = Number.isFinite(payloadMaintenanceCost) && payloadMaintenanceCost >= 0;
  const hasReliableHistoryCost = historyCostCount >= 2;
  const maintenanceCost = hasPayloadMaintenanceCost
    ? payloadMaintenanceCost
    : hasReliableHistoryCost
      ? maintenanceCostFromHistory
      : fallbackRepairCost;
  const costDataSource = hasPayloadMaintenanceCost
    ? 'payload_override'
    : hasReliableHistoryCost
      ? 'actual_history'
      : 'repair_cost_fallback';

  const replacementCost = Number(payload.replacement_cost || equipment?.replacement_cost || 0);
  const horizonFactor = Math.max(0.7, Math.min(2, horizonDays / 30));
  const failureFrequency = Number(payload.failure_frequency || maintenanceLogs.length || 0) * Math.sqrt(horizonFactor);
  const repeatedMaintenance = Number(payload.repeated_maintenance || Math.max(0, maintenanceRecords.length - 1));
  const downtimeDays = Number(payload.downtime_days || Math.min(45, maintenanceLogs.length * 2));

  const repeatedRepairsShortWindow = maintenanceCostRows.reduce((count, row, index) => {
    if (index === 0) return count;
    const prev = maintenanceCostRows[index - 1];
    if (!prev?.completedAt || !row?.completedAt) return count;
    const diffDays = Math.round((row.completedAt.getTime() - prev.completedAt.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 45 ? count + 1 : count;
  }, 0);
  const recentConditionRows = maintenanceCostRows
    .map((row) => Number(row.conditionAfter))
    .filter((value) => Number.isFinite(value));
  const latestConditionAfter = recentConditionRows.length ? recentConditionRows[recentConditionRows.length - 1] : null;
  const positiveCostRows = maintenanceCostRows
    .map((row) => Number(row.actualCost || 0))
    .filter((value) => Number.isFinite(value) && value > 0);
  const latestRepairCost = positiveCostRows.length ? positiveCostRows[positiveCostRows.length - 1] : 0;
  const averageRepairCost = positiveCostRows.length
    ? positiveCostRows.reduce((sum, value) => sum + value, 0) / positiveCostRows.length
    : 0;

  const clamp01 = (value) => Math.max(0, Math.min(1, Number(value || 0)));
  const healthScore = Number(payload.health_score || equipment?.condition_score || 80);

  const repairRatio = replacementCost > 0 ? maintenanceCost / replacementCost : 0;
  const isRepairOverReplacement = replacementCost > 0 && maintenanceCost > replacementCost;
  const isTemporaryAssessment = !hasReliableHistoryCost;

  const replaceSignals = [
    repairRatio >= 0.65,
    isRepairOverReplacement,
    repeatedRepairsShortWindow >= 1,
    failureFrequency >= 4,
    latestConditionAfter != null && latestConditionAfter < 60,
    downtimeDays >= 12,
    yearsUsed >= lifespan * 0.85
  ].filter(Boolean).length;

  const keepSignals = [
    repairRatio > 0 && repairRatio <= 0.35,
    latestConditionAfter == null || latestConditionAfter >= 70,
    repeatedRepairsShortWindow === 0,
    failureFrequency <= 2,
    yearsUsed < lifespan * 0.7
  ].filter(Boolean).length;

  const recommendation = replaceSignals >= 3
    ? 'REPLACE'
    : replaceSignals >= 2 || keepSignals <= 2
      ? 'REVIEW'
      : 'KEEP';

  const recommendationLabel = recommendation === 'REPLACE'
    ? 'Đề xuất thay mới'
    : recommendation === 'REVIEW'
      ? 'Cần đánh giá thêm'
      : 'Tiếp tục bảo dưỡng';

  const postRepairEffectivenessScore = latestConditionAfter != null
    ? clamp01(latestConditionAfter / 100)
    : clamp01(healthScore / 100);
  const repeatFailureRiskScore = clamp01(
    (failureFrequency * 0.12)
    + (repeatedRepairsShortWindow * 0.18)
    + (repeatedMaintenance * 0.08)
  );
  const downtimeRiskScore = clamp01(downtimeDays / 20);
  const lifecycleRiskScore = clamp01(
    (lifespan > 0 ? (yearsUsed / lifespan) * 0.65 : 0)
    + ((100 - healthScore) / 100) * 0.35
  );
  const costPressureScore = clamp01(repairRatio / 1.2);
  const finalRecommendationScore = clamp01(
    (costPressureScore * 0.35)
    + (repeatFailureRiskScore * 0.2)
    + (downtimeRiskScore * 0.15)
    + (lifecycleRiskScore * 0.2)
    + ((1 - postRepairEffectivenessScore) * 0.1)
  );
  const isDataComplete = replacementCost > 0 && lifespan > 0 && (hasPayloadMaintenanceCost || hasReliableHistoryCost);

  const reasoning = [];
  if (costDataSource === 'actual_history') {
    reasoning.push(`Đánh giá dựa trên ${historyCostCount} lần bảo dưỡng thực tế (actual_cost).`);
  } else if (costDataSource === 'repair_cost_fallback') {
    reasoning.push('Chưa đủ lịch sử chi phí thực tế, đang dùng repair_cost làm fallback tạm thời.');
  } else {
    reasoning.push('Đang dùng maintenance_cost_total từ payload đầu vào.');
  }
  if (repairRatio >= 0.55) reasoning.push('Tổng chi phí bảo dưỡng đang cao so với chi phí thay mới.');
  if (repeatedRepairsShortWindow >= 1) reasoning.push('Có sửa chữa lặp lại trong thời gian ngắn, rủi ro tái lỗi tăng.');
  if (latestConditionAfter != null && latestConditionAfter < 60) reasoning.push('Điểm condition_score_after sau sửa vẫn thấp.');
  if (repairRatio <= 0.35 && (latestConditionAfter == null || latestConditionAfter >= 70)) {
    reasoning.push('Chi phí bảo dưỡng còn thấp so với thay mới và hiệu quả sau sửa vẫn tốt.');
  }
  if (isTemporaryAssessment) {
    reasoning.push('Kết luận hiện tại mang tính tạm thời, cần bổ sung thêm actual_cost để tăng độ chắc chắn.');
  }

  const reason = recommendation === 'REPLACE'
    ? 'Nghiêng về thay mới do chi phí tích lũy/rủi ro vận hành cao.'
    : recommendation === 'REVIEW'
      ? 'Cần so sánh thêm giữa tiếp tục sửa và thay mới trong kỳ tới.'
      : 'Tiếp tục bảo dưỡng là phương án kinh tế hơn ở thời điểm hiện tại.';

  const external = await callExternalAi('/replacement/recommendation', {
    equipment_id: equipmentId || undefined,
    equipment_name: equipment?.name || payload.equipment_name || undefined,
    health_score: Number(payload.health_score || equipment?.condition_score || 80),
    lifespan,
    years_used: yearsUsed,
    maintenance_cost_total: maintenanceCost,
    replacement_cost: replacementCost,
    failure_frequency: failureFrequency,
    downtime_days: downtimeDays,
    repeated_maintenance: repeatedMaintenance
  });
  if (external && external.recommendation) {
    const externalRepairRatio = replacementCost > 0
      ? Number((maintenanceCost / replacementCost).toFixed(4))
      : 0;
    const externalRecommendation = String(external.recommendation || recommendation).toUpperCase();
    const normalizedAction = ['REPLACE', 'REVIEW', 'KEEP'].includes(externalRecommendation)
      ? externalRecommendation
      : recommendation;
    const normalizedLabel = normalizedAction === 'REPLACE'
      ? 'Đề xuất thay mới'
      : normalizedAction === 'REVIEW'
        ? 'Cần đánh giá thêm'
        : 'Tiếp tục bảo dưỡng';
    return {
      equipment_id: equipmentId || null,
      recommendation: normalizedAction,
      recommended_action: normalizedAction,
      recommendation_label: normalizedLabel,
      reason: String(external.reason || reason),
      confidence: Number(external.confidence || 0.8),
      prediction_source: 'ai_service',
      top_causes: Array.isArray(external.top_causes) ? external.top_causes : [],
      maintenance_cost_total: Number(maintenanceCost.toFixed(2)),
      latest_repair_cost: Number(latestRepairCost.toFixed(2)),
      average_repair_cost: Number(averageRepairCost.toFixed(2)),
      replacement_cost: Number(replacementCost.toFixed(2)),
      repair_ratio: Number(external.repair_ratio ?? externalRepairRatio),
      repair_to_replace_ratio: Number(external.repair_ratio ?? externalRepairRatio),
      post_repair_effectiveness_score: Number(postRepairEffectivenessScore.toFixed(4)),
      repeat_failure_risk_score: Number(repeatFailureRiskScore.toFixed(4)),
      downtime_risk_score: Number(downtimeRiskScore.toFixed(4)),
      lifecycle_risk_score: Number(lifecycleRiskScore.toFixed(4)),
      final_recommendation_score: Number(finalRecommendationScore.toFixed(4)),
      is_repair_over_replacement: replacementCost > 0 ? maintenanceCost > replacementCost : false,
      reasoning: Array.isArray(external.reasoning) && external.reasoning.length
        ? external.reasoning
        : reasoning,
      key_factors: Array.isArray(external.reasoning) && external.reasoning.length
        ? external.reasoning
        : reasoning,
      cost_data_source: costDataSource,
      cost_history_count: historyCostCount,
      is_temporary_assessment: isTemporaryAssessment,
      is_data_complete: isDataComplete,
      explain: [
        `Chi phí sửa: ${maintenanceCost}.`,
        `Chi phí thay mới: ${replacementCost}.`,
        `Số năm sử dụng: ${yearsUsed}/${lifespan}.`,
        'Ket qua uu tien tu AI service.'
      ]
    };
  }

  return {
    equipment_id: equipmentId || null,
    recommendation,
    recommended_action: recommendation,
    recommendation_label: recommendationLabel,
    reason,
    confidence: recommendation === 'REPLACE' ? 0.88 : 0.74,
    prediction_source: 'fallback_rule',
    maintenance_cost_total: Number(maintenanceCost.toFixed(2)),
    latest_repair_cost: Number(latestRepairCost.toFixed(2)),
    average_repair_cost: Number(averageRepairCost.toFixed(2)),
    replacement_cost: Number(replacementCost.toFixed(2)),
    repair_ratio: Number(repairRatio.toFixed(4)),
    repair_to_replace_ratio: Number(repairRatio.toFixed(4)),
    post_repair_effectiveness_score: Number(postRepairEffectivenessScore.toFixed(4)),
    repeat_failure_risk_score: Number(repeatFailureRiskScore.toFixed(4)),
    downtime_risk_score: Number(downtimeRiskScore.toFixed(4)),
    lifecycle_risk_score: Number(lifecycleRiskScore.toFixed(4)),
    final_recommendation_score: Number(finalRecommendationScore.toFixed(4)),
    is_repair_over_replacement: isRepairOverReplacement,
    reasoning,
    key_factors: reasoning,
    cost_data_source: costDataSource,
    cost_history_count: historyCostCount,
    is_temporary_assessment: isTemporaryAssessment,
    is_data_complete: isDataComplete,
    top_causes: [
      `Số năm sử dụng: ${yearsUsed}/${lifespan}`,
      `Tần suất hỏng: ${failureFrequency}`,
      `Bảo trì lặp lại: ${repeatedMaintenance}`
    ],
    explain: [
      `Chi phí sửa: ${maintenanceCost}.`,
      `Chi phí thay mới: ${replacementCost}.`,
      `Số năm sử dụng: ${yearsUsed}/${lifespan}.`
    ]
  };
}

async function createBmiRecord(payload = {}, options = {}) {
  const actor = options?.actor || null;
  const soldierId = String(payload.soldier_id || '').trim();
  const heightCm = Number(payload.height_cm || payload.height || 0);
  const weightKg = Number(payload.weight_kg || payload.weight || 0);
  const periodType = normalizePeriodType(payload.period_type || payload.periodType);
  const measuredDate = payload.date ? new Date(payload.date) : new Date();
  const systolic = toHealthNumber(payload.systolic || payload.blood_pressure_systolic || payload.bloodPressureSystolic);
  const diastolic = toHealthNumber(payload.diastolic || payload.blood_pressure_diastolic || payload.bloodPressureDiastolic);
  const restingHeartRate = toHealthNumber(payload.resting_heart_rate || payload.heart_rate || payload.restingHeartRate);
  const spo2 = toHealthNumber(payload.spo2 || payload.oxygen_saturation || payload.oxygenSaturation);

  if (!soldierId) {
    const error = new Error('Thiếu soldier_id');
    error.status = 400;
    throw error;
  }
  if (!heightCm || !weightKg) {
    const error = new Error('Thiếu chiều cao hoặc cân nặng');
    error.status = 400;
    throw error;
  }

  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: soldierId } });
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân');
    error.status = 404;
    throw error;
  }

  const bmi = Number((payload.bmi ? Number(payload.bmi) : computeBmi(heightCm, weightKg)).toFixed(2));
  const status = bmiStatusLabel(bmi);
  const periodBucket = getPeriodBucket(measuredDate, periodType);
  const normalizedSystolic = systolic ?? 120;
  const normalizedDiastolic = diastolic ?? 80;
  const normalizedHeart = restingHeartRate ?? 78;
  const normalizedSpo2 = spo2 ?? 97;
  const healthIndexRaw =
    100
    - Math.abs(normalizedSystolic - 120) * 0.4
    - Math.abs(normalizedDiastolic - 80) * 0.45
    - Math.abs(normalizedHeart - 75) * 0.25
    - Math.max(0, 95 - normalizedSpo2) * 4
    - Math.max(0, bmi - 25) * 1.2
    - Math.max(0, 18.5 - bmi) * 1.2;
  const healthIndex = Math.max(0, Math.min(100, Number(healthIndexRaw.toFixed(2))));

  const recentRows = await prisma.fitnessRecord.findMany({
    where: { soldier_id: soldierId },
    orderBy: { created_at: 'desc' },
    take: 36
  });

  const existingForBucket = recentRows.find((row) => {
    const meta = parseHealthMeta(row);
    const parsedPeriod = normalizePeriodType(meta.period_type || periodType);
    const measured = toDate(meta.measured_date || row.created_at);
    const existingBucket = getPeriodBucket(measured || row.created_at, parsedPeriod);
    return parsedPeriod === periodType && existingBucket === periodBucket;
  });

  const recordMeta = {
    period_type: periodType,
    period_bucket: periodBucket,
    measured_date: toYmd(measuredDate),
    systolic,
    diastolic,
    resting_heart_rate: restingHeartRate,
    spo2,
    health_index: healthIndex,
    entered_by_user_id: actor?.user_id || null,
    entered_by_name: actor?.full_name || null,
    entered_at: new Date().toISOString(),
    previous_record_id: existingForBucket?.record_id || null,
    record_version: existingForBucket ? 2 : 1
  };

  let savedRecord = null;
  if (existingForBucket) {
    savedRecord = await prisma.fitnessRecord.update({
      where: { record_id: existingForBucket.record_id },
      data: {
        height_cm: Math.round(heightCm),
        weight_kg: Math.round(weightKg),
        bmi,
        level: status,
        recommendation: JSON.stringify(recordMeta)
      }
    });
  } else {
    savedRecord = await prisma.fitnessRecord.create({
      data: {
        record_id: uuid(),
        soldier_id: soldierId,
        height_cm: Math.round(heightCm),
        weight_kg: Math.round(weightKg),
        bmi,
        level: status,
        recommendation: JSON.stringify(recordMeta)
      }
    });
  }

  await prisma.soldier.update({
    where: { soldier_id: soldierId },
    data: {
      height_cm: Math.round(heightCm),
      weight_kg: Math.round(weightKg)
    }
  });

  const threshold = getRecentThresholdDate(periodType);
  const relatedRecords = await prisma.fitnessRecord.findMany({
    where: {
      created_at: { gte: threshold }
    },
    include: {
      soldier: {
        select: {
          soldier_id: true,
          branch: true,
          unit: true
        }
      }
    }
  });

  const branchValues = relatedRecords
    .filter((row) => row.soldier?.branch && row.soldier.branch === soldier.branch && row.bmi !== null)
    .map((row) => Number(row.bmi));
  const unitValues = relatedRecords
    .filter((row) => row.soldier?.unit && row.soldier.unit === soldier.unit && row.bmi !== null)
    .map((row) => Number(row.bmi));

  const branchAvg = Number(average(branchValues).toFixed(2));
  const unitAvg = Number(average(unitValues).toFixed(2));

  const followupRequired = (
    bmi < 18.5
    || bmi >= 27
    || (normalizedSystolic >= 140 || normalizedDiastolic >= 90)
    || healthIndex < 70
  );

  let suggestedAction = null;
  if (followupRequired) {
    suggestedAction = await createAiWorkflowAction({
      category: 'bmi',
      action_type: 'followup',
      dedupe_key: `bmi:${soldierId}:${periodType}:${periodBucket}`,
      title: `Theo dõi sức khỏe quân nhân ${soldier.full_name || soldierId}`,
      description: `BMI ${bmi} (${status}), HA ${normalizedSystolic}/${normalizedDiastolic}, health index ${healthIndex}.`,
      priority: (healthIndex < 60 || normalizedSystolic >= 150 || normalizedDiastolic >= 95) ? 'high' : 'medium',
      confidence: Number((Math.max(0.65, Math.min(0.94, (100 - healthIndex) / 100 + 0.45))).toFixed(2)),
      risk_level: (healthIndex < 60 || normalizedSystolic >= 150 || normalizedDiastolic >= 95) ? 'high' : 'medium',
      source_ref: { soldier_id: soldierId, period_type: periodType, period_bucket: periodBucket, record_id: savedRecord.record_id },
      payload: {
        soldier_id: soldierId,
        bmi,
        status,
        systolic: normalizedSystolic,
        diastolic: normalizedDiastolic,
        resting_heart_rate: normalizedHeart,
        spo2: normalizedSpo2,
        health_index: healthIndex
      }
    }, actor).catch(() => null);
  }

  const latestRows = await prisma.fitnessRecord.findMany({
    where: { soldier_id: soldierId },
    orderBy: { created_at: 'desc' },
    take: 6
  });
  const timelineHistory = latestRows.map((row, index) => {
    const meta = parseHealthMeta(row);
    return {
      record_id: row.record_id,
      bmi: row.bmi,
      status: row.level,
      measured_date: meta.measured_date || toYmd(row.created_at),
      period_type: meta.period_type || 'month',
      period_bucket: getPeriodBucket(meta.measured_date || row.created_at, meta.period_type || 'month'),
      entered_by_name: meta.entered_by_name || null,
      entered_by_user_id: meta.entered_by_user_id || null,
      entered_at: meta.entered_at || row.updated_at,
      is_latest: index === 0
    };
  });

  return {
    user_id: soldierId,
    record_id: savedRecord?.record_id,
    saved_mode: existingForBucket ? 'updated_existing_period' : 'created_new',
    bmi,
    status,
    period_type: periodType,
    compare_branch_avg: formatDiff(bmi - branchAvg),
    compare_unit_avg: formatDiff(bmi - unitAvg),
    branch_avg: Number(branchAvg.toFixed(2)),
    unit_avg: Number(unitAvg.toFixed(2)),
    standard_range: '18.5 - 24.9',
    branch: soldier.branch,
    unit: soldier.unit,
    measured_date: toYmd(measuredDate)
    ,
    systolic,
    diastolic,
    resting_heart_rate: restingHeartRate,
    spo2,
    health_index: healthIndex,
    latest_record: timelineHistory[0] || null,
    previous_record: timelineHistory[1] || null,
    history: timelineHistory,
    suggested_action: suggestedAction
  };
}

async function bmiTimelineAnalytics(query = {}) {
  const soldierId = String(query.soldier_id || '').trim();
  const periodType = normalizePeriodType(query.period_type || query.periodType);
  if (!soldierId) {
    const error = new Error('Thiếu soldier_id');
    error.status = 400;
    throw error;
  }

  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: soldierId } });
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân');
    error.status = 404;
    throw error;
  }

  const threshold = getRecentThresholdDate(periodType);
  const records = await prisma.fitnessRecord.findMany({
    where: { created_at: { gte: threshold } },
    orderBy: { created_at: 'asc' },
    include: {
      soldier: {
        select: {
          soldier_id: true,
          branch: true,
          unit: true
        }
      }
    }
  });

  const bucketMap = new Map();
  records.forEach((row) => {
    if (row.bmi === null) return;
    const bucket = getPeriodBucket(row.created_at, periodType);
    if (!bucket) return;
    const healthMeta = parseHealthMeta(row);

    if (!bucketMap.has(bucket)) {
      bucketMap.set(bucket, {
        personal: [],
        branch: [],
        unit: [],
        systolic_personal: [],
        diastolic_personal: [],
        resting_heart_rate_personal: [],
        spo2_personal: [],
        health_index_personal: []
      });
    }

    const target = bucketMap.get(bucket);
    const value = Number(row.bmi);
    if (row.soldier?.soldier_id === soldierId) {
      target.personal.push(value);
      if (healthMeta.systolic != null) target.systolic_personal.push(healthMeta.systolic);
      if (healthMeta.diastolic != null) target.diastolic_personal.push(healthMeta.diastolic);
      if (healthMeta.resting_heart_rate != null) target.resting_heart_rate_personal.push(healthMeta.resting_heart_rate);
      if (healthMeta.spo2 != null) target.spo2_personal.push(healthMeta.spo2);
      if (healthMeta.health_index != null) target.health_index_personal.push(healthMeta.health_index);
    }
    if (row.soldier?.branch && row.soldier.branch === soldier.branch) target.branch.push(value);
    if (row.soldier?.unit && row.soldier.unit === soldier.unit) target.unit.push(value);
  });

  const series = Array.from(bucketMap.entries())
    .map(([bucket, values]) => ({
      time: bucket,
      bmi_personal: Number(average(values.personal).toFixed(2)),
      bmi_branch_avg: Number(average(values.branch).toFixed(2)),
      bmi_unit_avg: Number(average(values.unit).toFixed(2)),
      systolic_personal: Number(average(values.systolic_personal).toFixed(2)),
      diastolic_personal: Number(average(values.diastolic_personal).toFixed(2)),
      resting_heart_rate_personal: Number(average(values.resting_heart_rate_personal).toFixed(2)),
      spo2_personal: Number(average(values.spo2_personal).toFixed(2)),
      health_index_personal: Number(average(values.health_index_personal).toFixed(2))
    }))
    .filter((row) => !Number.isNaN(row.bmi_personal) && row.bmi_personal > 0)
    .sort((a, b) => (a.time > b.time ? 1 : -1));

  const alerts = [];
  for (let i = 1; i < series.length; i += 1) {
    const prev = series[i - 1];
    const cur = series[i];
    const delta = Number((cur.bmi_personal - prev.bmi_personal).toFixed(2));
    if (delta >= 1.2) {
      alerts.push({
        level: 'Đỏ',
        type: 'rapid_increase',
        message: `BMI tăng nhanh ${delta} điểm tại kỳ ${cur.time}`
      });
    }
  }

  const latest = series[series.length - 1] || null;
  if (latest && latest.bmi_personal < 18.5) {
    alerts.push({
      level: 'Vàng',
      type: 'under_standard',
      message: `BMI hiện tại ${latest.bmi_personal} dưới chuẩn tối thiểu 18.5`
    });
  }

  if (latest && Number.isFinite(latest.health_index_personal) && latest.health_index_personal < 70) {
    alerts.push({
      level: 'Vàng',
      type: 'health_decline',
      message: `Chỉ số sức khỏe luyện tập giảm còn ${latest.health_index_personal}`
    });
  }

  if (latest && Number.isFinite(latest.systolic_personal) && Number.isFinite(latest.diastolic_personal)) {
    if (latest.systolic_personal >= 140 || latest.diastolic_personal >= 90) {
      alerts.push({
        level: 'Đỏ',
        type: 'blood_pressure_risk',
        message: `Huyết áp cao (${latest.systolic_personal}/${latest.diastolic_personal} mmHg)`
      });
    }
  }

  const sufficientData = series.length >= 2;
  const prev = series.length >= 2 ? series[series.length - 2] : null;
  const bmiDelta = latest && prev ? Number((latest.bmi_personal - prev.bmi_personal).toFixed(2)) : null;
  const trendLabel = !sufficientData
    ? 'Chưa đủ dữ liệu phân tích'
    : (bmiDelta > 0.8 ? 'BMI tăng nhanh' : bmiDelta < -0.8 ? 'BMI giảm nhanh' : 'BMI tương đối ổn định');

  let riskLevel = 'good';
  if (latest) {
    const bpHigh = Number(latest.systolic_personal || 0) >= 140 || Number(latest.diastolic_personal || 0) >= 90;
    const bmiRisk = latest.bmi_personal < 18.5 || latest.bmi_personal >= 27;
    const healthRisk = Number(latest.health_index_personal || 100) < 70;
    if (bpHigh || healthRisk || bmiRisk) riskLevel = 'watch';
    if ((bpHigh && healthRisk) || Number(latest.health_index_personal || 100) < 60) riskLevel = 'risk';
  }

  const recommendations = [];
  if (!sufficientData) {
    recommendations.push('Thu thập tối thiểu 2 kỳ dữ liệu để phân tích xu hướng chính xác.');
  } else {
    if (riskLevel === 'risk') recommendations.push('Lập cảnh báo mức cao và theo dõi y tế trong 7 ngày.');
    if (latest && latest.bmi_personal < 18.5) recommendations.push('Tăng khẩu phần và bài tập sức bền nhẹ, tái đo sau 2 tuần.');
    if (latest && latest.bmi_personal >= 27) recommendations.push('Điều chỉnh cường độ huấn luyện và tư vấn dinh dưỡng kiểm soát cân nặng.');
    if (latest && Number(latest.systolic_personal || 0) >= 140) recommendations.push('Theo dõi huyết áp trước/sau huấn luyện, ưu tiên nghỉ chủ động.');
    if (latest && Number(latest.health_index_personal || 100) < 70) recommendations.push('Kích hoạt chế độ theo dõi sức khỏe luyện tập cho quân nhân này.');
  }

  return {
    soldier_id: soldierId,
    period_type: periodType,
    lines: [
      { key: 'bmi_personal', label: 'BMI cá nhân', color: '#2563eb', group: 'bmi' },
      { key: 'bmi_branch_avg', label: 'TB binh chủng', color: '#D4A017', group: 'bmi' },
      { key: 'bmi_unit_avg', label: 'TB đơn vị', color: '#4CAF50', group: 'bmi' },
      { key: 'systolic_personal', label: 'HA tâm thu', color: '#dc2626', group: 'health' },
      { key: 'diastolic_personal', label: 'HA tâm trương', color: '#f97316', group: 'health' },
      { key: 'resting_heart_rate_personal', label: 'Nhịp tim nghỉ', color: '#a855f7', group: 'health' },
      { key: 'spo2_personal', label: 'SpO2', color: '#0ea5e9', group: 'health' },
      { key: 'health_index_personal', label: 'Chỉ số sức khỏe', color: '#16a34a', group: 'health' }
    ],
    timeline: series,
    latest: latest
      ? {
          bmi: latest.bmi_personal,
          status: bmiStatusLabel(latest.bmi_personal),
          compare_branch_avg: formatDiff(latest.bmi_personal - latest.bmi_branch_avg),
          compare_unit_avg: formatDiff(latest.bmi_personal - latest.bmi_unit_avg),
          systolic: latest.systolic_personal,
          diastolic: latest.diastolic_personal,
          resting_heart_rate: latest.resting_heart_rate_personal,
          spo2: latest.spo2_personal,
          health_index: latest.health_index_personal
        }
      : null,
    alerts,
    analysis: {
      sufficient_data: sufficientData,
      trend_label: trendLabel,
      bmi_delta: bmiDelta,
      risk_level: riskLevel,
      current_assessment: riskLevel === 'risk' ? 'Nguy cơ' : riskLevel === 'watch' ? 'Cần theo dõi' : 'Tốt',
      recommendation_actions: recommendations
    }
  };
}

async function recommendEquipmentAllocation(payload = {}) {
  const mission = payload.mission || payload.task || 'Nhiệm vụ tổng hợp';
  const soldiersInput = Array.isArray(payload.soldiers) ? payload.soldiers : [];
  const defaultBranch = payload.branch || '';

  const [equipment, soldiers, usageHistory] = await Promise.all([
    prisma.equipment.findMany({ orderBy: { updated_at: 'desc' } }),
    soldiersInput.length
      ? prisma.soldier.findMany({ where: { soldier_id: { in: soldiersInput.map((s) => String(s.soldier_id || s.id || s)) } } })
      : prisma.soldier.findMany({ take: 20, orderBy: { updated_at: 'desc' } }),
    prisma.equipmentUsageHistory.findMany({ orderBy: { used_at: 'desc' }, take: 2000 })
  ]);

  const usageBySoldier = usageHistory.reduce((acc, row) => {
    const soldierId = String(row.used_by || '').trim();
    if (!soldierId) return acc;
    acc[soldierId] = (acc[soldierId] || 0) + Number(row.quantity_used || 1);
    return acc;
  }, {});

  const recommendations = soldiers.map((soldier) => {
    const branch = soldier.branch || defaultBranch;
    const ranked = equipment
      .map((eq) => {
        const context = extractEquipmentContext(eq);
        const inventoryBias = context.currentQty > context.minQty ? 12 : -20;
        const usageBias = usageBySoldier[soldier.soldier_id] ? Math.min(15, usageBySoldier[soldier.soldier_id] / 3) : 0;
        const score =
          missionPriorityScore(context.text, mission)
          + branchPriorityScore(context.text, branch)
          + inventoryBias
          + usageBias
          + Math.min(10, context.usagePerWeek / 3);

        return {
          equipment: eq,
          score
        };
      })
      .filter((row) => Number(row.equipment.current_quantity || 0) > 0)
      .sort((a, b) => b.score - a.score);

    // Avoid duplicate recommendations when many SKUs share the same display name.
    const deduped = [];
    const seenNames = new Set();
    for (const row of ranked) {
      const normalizedName = String(row.equipment.name || row.equipment.equipment_id || '')
        .trim()
        .toLowerCase();
      if (!normalizedName || seenNames.has(normalizedName)) continue;
      seenNames.add(normalizedName);
      deduped.push(row);
      if (deduped.length >= 2) break;
    }

    const names = deduped.map((row) => row.equipment.name).filter(Boolean);
    const topScore = deduped[0]?.score || 0;
    const reason = topScore >= 45
      ? 'Tần suất sử dụng cao + phù hợp nhiệm vụ và binh chủng'
      : 'Ưu tiên theo tồn kho và đặc thù nhiệm vụ';
    const confidence = topScore >= 52 ? 'Cao' : topScore >= 35 ? 'Trung bình' : 'Thấp';
    const confidenceScore = Number((Math.max(0.45, Math.min(0.95, topScore / 70))).toFixed(2));
    const recommendedItems = deduped.map((row) => ({
      equipment_id: row.equipment.equipment_id,
      name: row.equipment.name,
      score: Number(row.score.toFixed(2)),
      current_quantity: Number(row.equipment.current_quantity || 0)
    }));
    const shortageRisk = recommendedItems.some((item) => Number(item.current_quantity || 0) <= 2);
    const priority = topScore >= 55 ? 'high' : topScore >= 38 ? 'medium' : 'low';
    const rationaleItems = [
      `Nhiệm vụ: ${mission}`,
      branch ? `Binh chủng: ${branch}` : null,
      `Điểm ưu tiên: ${Number(topScore.toFixed(2))}`,
      shortageRisk ? 'Có nguy cơ thiếu tồn kho cho 1 số thiết bị đề xuất.' : 'Tồn kho hiện tại đủ để cấp phát ngắn hạn.'
    ].filter(Boolean);
    const sourceRef = {
      mission,
      soldier_id: soldier.soldier_id,
      recommended_item_ids: recommendedItems.map((item) => item.equipment_id)
    };

    return {
      soldier_id: soldier.soldier_id,
      user_id: soldier.soldier_id,
      soldier_name: soldier.full_name,
      branch: soldier.branch || defaultBranch || null,
      mission,
      recommended_equipment: names,
      recommended_items: recommendedItems,
      confidence,
      confidence_score: confidenceScore,
      priority,
      shortage_risk: shortageRisk,
      reason: names.length ? reason : 'Không đủ trang bị phù hợp trong tồn kho hiện tại',
      rationale_items: rationaleItems,
      source_ref: sourceRef
    };
  });

  return {
    mission,
    generated_at: new Date().toISOString(),
    total: recommendations.length,
    recommendations
  };
}

async function analyzeEquipmentUsage() {
  const [usageHistory, maintenanceLogs] = await Promise.all([
    prisma.equipmentUsageHistory.findMany({ orderBy: { used_at: 'desc' }, take: 4000 }),
    prisma.maintenanceLog.findMany({ orderBy: { maintenance_date: 'desc' } })
  ]);

  const maintenanceByEquipment = maintenanceLogs.reduce((acc, row) => {
    acc[row.equipment_id] = (acc[row.equipment_id] || 0) + 1;
    return acc;
  }, {});

  const bySoldier = {};
  usageHistory.forEach((row) => {
    const soldierId = String(row.used_by || '').trim();
    if (!soldierId) return;
    const hours = Number(row.duration_hours || 0);
    const quantity = Number(row.quantity_used || 1);
    const equipmentIncidents = Number(maintenanceByEquipment[row.equipment_id] || 0);

    if (!bySoldier[soldierId]) {
      bySoldier[soldierId] = {
        soldier_id: soldierId,
        usage_hours: 0,
        usage_count: 0,
        damage_proxy: 0
      };
    }

    bySoldier[soldierId].usage_hours += hours;
    bySoldier[soldierId].usage_count += quantity;
    bySoldier[soldierId].damage_proxy += equipmentIncidents * Math.max(1, quantity / 2);
  });

  const rows = Object.values(bySoldier).map((row) => {
    const efficiency = row.usage_count > 0 ? Number((row.usage_hours / row.usage_count).toFixed(2)) : 0;
    const breakRisk = row.usage_count > 0 ? Number((row.damage_proxy / row.usage_count).toFixed(2)) : 0;
    return {
      ...row,
      efficiency_score: efficiency,
      break_risk_score: breakRisk
    };
  });

  const soldierIds = rows.map((row) => String(row.soldier_id || '')).filter(Boolean);
  const soldierRows = soldierIds.length
    ? await prisma.soldier.findMany({
        where: { soldier_id: { in: soldierIds } },
        select: { soldier_id: true, full_name: true, unit: true }
      })
    : [];
  const soldierMap = new Map(soldierRows.map((item) => [item.soldier_id, item]));

  // Keep only IDs that exist in personnel center to avoid "random" identifiers.
  const normalizedRows = rows
    .filter((row) => soldierMap.has(String(row.soldier_id || '')))
    .map((row) => {
      const soldier = soldierMap.get(String(row.soldier_id || ''));
      return {
        ...row,
        soldier_id: soldier.soldier_id,
        soldier_name: soldier.full_name,
        unit: soldier.unit || null
      };
    });

  const efficientRanking = normalizedRows
    .slice()
    .sort((a, b) => b.efficiency_score - a.efficiency_score)
    .slice(0, 10);

  const breakFastRanking = normalizedRows
    .slice()
    .sort((a, b) => b.break_risk_score - a.break_risk_score)
    .slice(0, 10);

  const efficientActions = efficientRanking.slice(0, 5).map((row) => ({
    type: 'replicate_efficiency',
    soldier_id: row.soldier_id,
    soldier_name: row.soldier_name,
    priority: 'medium',
    message: `Khai thác kinh nghiệm sử dụng hiệu quả của ${row.soldier_name || row.soldier_id}.`
  }));

  const riskActions = breakFastRanking.slice(0, 5).map((row) => ({
    type: 'maintenance_followup',
    soldier_id: row.soldier_id,
    soldier_name: row.soldier_name,
    priority: row.break_risk_score >= 2 ? 'high' : 'medium',
    message: `Kiểm tra thao tác và lịch bảo trì trang bị do ${row.soldier_name || row.soldier_id} đang dùng.`
  }));

  return {
    total_users: normalizedRows.length,
    ranking_efficient_users: efficientRanking,
    ranking_break_fast_users: breakFastRanking,
    insights: {
      top_efficient_count: efficientRanking.length,
      top_break_risk_count: breakFastRanking.length,
      avg_efficiency_score: Number(average(normalizedRows.map((row) => Number(row.efficiency_score || 0))).toFixed(2)),
      avg_break_risk_score: Number(average(normalizedRows.map((row) => Number(row.break_risk_score || 0))).toFixed(2))
    },
    action_candidates: {
      efficient_followups: efficientActions,
      break_risk_followups: riskActions
    }
  };
}

async function optimizeEquipmentResources() {
  const [equipment, usageLogs] = await Promise.all([
    prisma.equipment.findMany({ orderBy: { updated_at: 'desc' } }),
    prisma.usageLog.findMany({ orderBy: { start_time: 'desc' }, take: 5000 })
  ]);

  const recent90 = toYmd(addDays(new Date(), -90));
  const usageByEquipment = usageLogs.reduce((acc, row) => {
    if (row.start_time < recent90) return acc;
    acc[row.equipment_id] = (acc[row.equipment_id] || 0) + Number(row.quantity_used || 0);
    return acc;
  }, {});

  const longStock = [];
  const overAllocation = [];

  equipment.forEach((eq) => {
    const used90 = Number(usageByEquipment[eq.equipment_id] || 0);
    const qty = Number(eq.current_quantity || 0);
    const minQty = Number(eq.minimum_quantity || 0);
    const allocationYear = Number(eq.allocation_year || new Date().getFullYear());
    const ageYears = Math.max(0, new Date().getFullYear() - allocationYear);

    if (qty >= Math.max(3, minQty * 2) && used90 <= 2 && ageYears >= 1) {
      longStock.push({
        equipment_id: eq.equipment_id,
        name: eq.name,
        current_quantity: qty,
        usage_last_90_days: used90,
        note: 'Tồn kho lâu, tần suất dùng thấp'
      });
    }

    if (qty > Math.max(5, minQty * 2.5) && used90 <= minQty) {
      overAllocation.push({
        equipment_id: eq.equipment_id,
        name: eq.name,
        current_quantity: qty,
        minimum_quantity: minQty,
        usage_last_90_days: used90,
        note: 'Có dấu hiệu cấp phát dư so với nhu cầu'
      });
    }
  });

  return {
    long_stock_items: longStock,
    over_allocation_items: overAllocation,
    summary: {
      long_stock_count: longStock.length,
      over_allocation_count: overAllocation.length
    },
    action_candidates: {
      maintenance_review: longStock.slice(0, 8).map((item) => ({
        action_type: 'maintenance_review',
        equipment_id: item.equipment_id,
        equipment_name: item.name,
        priority: 'medium',
        message: `Rà soát bảo trì và điều chuyển cho ${item.name} do tồn kho lâu.`
      })),
      redistribution: overAllocation.slice(0, 8).map((item) => ({
        action_type: 'redistribution',
        equipment_id: item.equipment_id,
        equipment_name: item.name,
        priority: 'high',
        message: `Đề xuất điều phối lại ${item.name} để giảm cấp phát dư.`
      }))
    },
    overview_cards: [
      {
        key: 'long_stock',
        label: 'Tồn kho lâu',
        value: longStock.length,
        tone: longStock.length > 0 ? 'warn' : 'ok'
      },
      {
        key: 'over_allocation',
        label: 'Cấp phát dư',
        value: overAllocation.length,
        tone: overAllocation.length > 0 ? 'risk' : 'ok'
      }
    ]
  };
}

function mapAlertLevel(ratio) {
  if (ratio >= 0.3) return 'Đỏ';
  if (ratio >= 0.15) return 'Vàng';
  return 'Xanh';
}

async function commandAiDashboard() {
  const [soldiers, fitnessRecords, trainingSchedules, equipmentIntel, resourceOptimization] = await Promise.all([
    prisma.soldier.findMany({ where: { status: 'active' } }),
    prisma.fitnessRecord.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        soldier: {
          select: {
            soldier_id: true,
            unit: true,
            branch: true
          }
        }
      }
    }),
    prisma.trainingSchedule.findMany({ orderBy: { training_date: 'desc' }, take: 3000 }),
    intelligenceDashboard(),
    optimizeEquipmentResources()
  ]);

  const latestBySoldier = new Map();
  fitnessRecords.forEach((row) => {
    if (!row.soldier_id || latestBySoldier.has(row.soldier_id)) return;
    latestBySoldier.set(row.soldier_id, row);
  });

  const unitStats = {};
  latestBySoldier.forEach((row) => {
    const unitName = row.soldier?.unit || 'N/A';
    if (!unitStats[unitName]) {
      unitStats[unitName] = { total: 0, under: 0 };
    }
    unitStats[unitName].total += 1;
    if (Number(row.bmi || 0) < 18.5) unitStats[unitName].under += 1;
  });

  const bmiAlerts = Object.entries(unitStats)
    .map(([unit, stat]) => {
      const ratio = stat.total > 0 ? stat.under / stat.total : 0;
      return {
        unit,
        warning: `${Math.round(ratio * 100)}% quân nhân BMI dưới chuẩn`,
        level: mapAlertLevel(ratio),
        ratio
      };
    })
    .filter((row) => row.level !== 'Xanh')
    .sort((a, b) => b.ratio - a.ratio);

  const trainingByUnit = trainingSchedules.reduce((acc, row) => {
    const unit = row.unit_id || 'N/A';
    if (!acc[unit]) acc[unit] = { total: 0, poor: 0 };
    acc[unit].total += 1;
    if (Number(row.result_score || 0) > 0 && Number(row.result_score || 0) < 60) {
      acc[unit].poor += 1;
    }
    return acc;
  }, {});

  const trainingAlerts = Object.entries(trainingByUnit)
    .map(([unit, stat]) => {
      const ratio = stat.total > 0 ? stat.poor / stat.total : 0;
      return {
        unit,
        warning: `${Math.round(ratio * 100)}% kết quả huấn luyện dưới chuẩn`,
        level: mapAlertLevel(ratio),
        ratio
      };
    })
    .filter((row) => row.level !== 'Xanh')
    .sort((a, b) => b.ratio - a.ratio);

  const equipmentHighRisk = Number(equipmentIntel?.summary?.high_maintenance_risk || 0);
  const equipmentTotal = Math.max(1, Number(equipmentIntel?.summary?.total_equipment || 1));
  const equipmentRatio = equipmentHighRisk / equipmentTotal;
  const equipmentAlert = {
    unit: 'Toàn lực lượng',
    warning: `${Math.round(equipmentRatio * 100)}% trang bị rủi ro bảo trì cao`,
    level: mapAlertLevel(equipmentRatio),
    ratio: equipmentRatio
  };

  const anomalyAlerts = [
    ...bmiAlerts.map((item) => ({ area: 'Sức khỏe BMI', ...item })),
    ...trainingAlerts.map((item) => ({ area: 'Huấn luyện', ...item })),
    ...(equipmentAlert.level !== 'Xanh' ? [{ area: 'Trang bị', ...equipmentAlert }] : [])
  ].sort((a, b) => (a.level === 'Đỏ' ? -1 : 1));

  const aiSuggestions = [];
  if (bmiAlerts.length) aiSuggestions.push('Tăng huấn luyện thể lực và điều chỉnh khẩu phần ăn cho đơn vị có BMI thấp.');
  if (trainingAlerts.length) aiSuggestions.push('Rà soát giáo án cho các đơn vị có tỷ lệ huấn luyện kém trên 15%.');
  if (equipmentAlert.level !== 'Xanh') aiSuggestions.push('Ưu tiên bảo trì nhóm trang bị rủi ro cao và điều phối tồn kho.');
  if (resourceOptimization.long_stock_items.length) aiSuggestions.push('Điều chuyển trang bị tồn kho lâu sang đơn vị có nhu cầu cao.');

  return {
    generated_at: new Date().toISOString(),
    overview: {
      soldiers: soldiers.length,
      bmi_records: fitnessRecords.length,
      equipment_high_risk: equipmentHighRisk,
      anomalies: anomalyAlerts.length
    },
    anomalies: anomalyAlerts,
    ai_suggestions: aiSuggestions,
    equipment_summary: {
      total_alerts: equipmentIntel?.summary?.total_alerts || 0,
      high_maintenance_risk: equipmentHighRisk,
      long_stock_count: resourceOptimization.summary.long_stock_count,
      over_allocation_count: resourceOptimization.summary.over_allocation_count
    },
    traffic_light_legend: {
      red: 'Nguy hiểm',
      yellow: 'Cảnh báo',
      green: 'Bình thường'
    }
  };
}

async function createPredictionRunHistory(payload = {}) {
  await ensureAiHistoryTable();

  const equipmentId = String(payload.equipment_id || '').trim();
  const equipmentName = String(payload.equipment_name || '').trim();
  if (!equipmentId || !equipmentName) {
    const error = new Error('Thiếu equipment_id hoặc equipment_name');
    error.status = 400;
    throw error;
  }

  const run = {
    run_id: uuid(),
    equipment_id: equipmentId,
    equipment_name: equipmentName,
    serial_number: payload.serial_number ? String(payload.serial_number) : '',
    horizon: payload.horizon != null ? Number(payload.horizon) : 0,
    ai_score: payload.ai_score != null ? Number(payload.ai_score) : 0,
    maintenance_status: payload.maintenance_status ? String(payload.maintenance_status) : 'UNKNOWN',
    inventory_status: payload.inventory_status ? String(payload.inventory_status) : 'UNKNOWN',
    replacement_recommendation: payload.replacement_recommendation ? String(payload.replacement_recommendation) : 'KEEP',
    prediction_source: payload.prediction_source ? String(payload.prediction_source) : 'unknown',
    suggested_order: payload.suggested_order != null ? Number(payload.suggested_order) : 0,
    insight: payload.insight ? String(payload.insight) : ''
  };

  const now = new Date();

  await prisma.$executeRaw`
    INSERT INTO ai_equipment_prediction_runs
      (run_id, equipment_id, equipment_name, serial_number, horizon, ai_score, maintenance_status, inventory_status, replacement_recommendation, prediction_source, suggested_order, insight, run_at, created_at, updated_at)
    VALUES
      (${run.run_id}, ${run.equipment_id}, ${run.equipment_name}, ${run.serial_number}, ${run.horizon}, ${run.ai_score}, ${run.maintenance_status}, ${run.inventory_status}, ${run.replacement_recommendation}, ${run.prediction_source}, ${run.suggested_order}, ${run.insight}, ${now}, ${now}, ${now})
  `;

  return { ...run, run_at: now.toISOString() };
}

async function listPredictionRunHistory(query = {}) {
  await ensureAiHistoryTable();

  const page = Math.max(1, Number(query.page || 1));
  const pageSize = Math.max(1, Math.min(200, Number(query.page_size || 10)));
  const offset = (page - 1) * pageSize;

  const equipmentId = query.equipment_id ? String(query.equipment_id) : null;
  const predictionSource = query.prediction_source ? String(query.prediction_source) : null;
  const fromDate = query.from_date ? new Date(`${query.from_date}T00:00:00.000Z`) : null;
  const toDate = query.to_date ? new Date(`${query.to_date}T23:59:59.999Z`) : null;
  const normalizedFromDate = fromDate && Number.isFinite(fromDate.getTime()) ? fromDate : null;
  const normalizedToDate = toDate && Number.isFinite(toDate.getTime()) ? toDate : null;

  const items = await prisma.$queryRaw(Prisma.sql`
    SELECT
      run_id,
      equipment_id,
      equipment_name,
      serial_number,
      horizon,
      ai_score,
      maintenance_status,
      inventory_status,
      replacement_recommendation,
      prediction_source,
      suggested_order,
      insight,
      run_at
    FROM ai_equipment_prediction_runs
    WHERE (${equipmentId}::text IS NULL OR equipment_id = ${equipmentId})
      AND (${predictionSource}::text IS NULL OR prediction_source = ${predictionSource})
      AND (${normalizedFromDate}::timestamptz IS NULL OR run_at >= ${normalizedFromDate})
      AND (${normalizedToDate}::timestamptz IS NULL OR run_at <= ${normalizedToDate})
    ORDER BY run_at DESC
    LIMIT ${pageSize}
    OFFSET ${offset}
  `);

  const countRows = await prisma.$queryRaw(Prisma.sql`
    SELECT COUNT(*)::int AS total
    FROM ai_equipment_prediction_runs
    WHERE (${equipmentId}::text IS NULL OR equipment_id = ${equipmentId})
      AND (${predictionSource}::text IS NULL OR prediction_source = ${predictionSource})
      AND (${normalizedFromDate}::timestamptz IS NULL OR run_at >= ${normalizedFromDate})
      AND (${normalizedToDate}::timestamptz IS NULL OR run_at <= ${normalizedToDate})
  `);
  const total = Number(countRows?.[0]?.total || 0);

  return {
    items,
    pagination: {
      page,
      page_size: pageSize,
      total,
      total_pages: Math.max(1, Math.ceil(total / pageSize))
    }
  };
}

async function clearPredictionRunHistory() {
  await ensureAiHistoryTable();
  await prisma.$executeRaw`DELETE FROM ai_equipment_prediction_runs`;
  return { deleted: true };
}

async function equipmentModelDashboard() {
  const [statusResp, evalResp, usageFi, predictiveFi, replacementFi, historyResp] = await Promise.all([
    callExternalAiGet('/model/status'),
    callExternalAiGet('/model/evaluate'),
    callExternalAiGet('/model/feature-importance?model=usage'),
    callExternalAiGet('/model/feature-importance?model=predictive'),
    callExternalAiGet('/model/feature-importance?model=replacement'),
    listPredictionRunHistory({ page: 1, page_size: 50 })
  ]);

  const status = statusResp || {};
  const latestSummary = status.latest_summary || {};
  const files = status.files || {};
  const loaded = status.loaded || {};
  const evaluate = evalResp || {};
  const usageMetrics = evaluate.usage_metrics || {};
  const maintenanceMetrics = evaluate.maintenance_metrics || {};

  return {
    model_status: {
      usage: Boolean(loaded.usage),
      maintenance: Boolean(loaded.maintenance || loaded.predictive),
      replacement: Boolean(loaded.replacement),
      inventory: Boolean(loaded.usage),
      last_trained_at: status.latest_trained_at || files.usage_model?.updated_at || null,
      version: status.latest_version || 'n/a',
      training_rows: {
        usage: Number(latestSummary.usage_training_rows || usageMetrics.rows || 0),
        maintenance: Number(latestSummary.maintenance_training_rows || maintenanceMetrics.rows || 0)
      }
    },
    metrics: {
      usage: usageMetrics,
      maintenance: maintenanceMetrics
    },
    feature_importance: {
      usage: usageFi?.top_features || usageFi?.feature_importance || [],
      maintenance: predictiveFi?.top_features || predictiveFi?.feature_importance || [],
      replacement: replacementFi?.top_features || replacementFi?.feature_importance || []
    },
    model_files: files,
    prediction_runs: {
      total: Number(historyResp?.pagination?.total || 0),
      recent: (historyResp?.items || []).slice(0, 10)
    }
  };
}

module.exports = {
  listFitnessRecords,
  createBmiRecord,
  bmiTimelineAnalytics,
  forecastUsageInProcess,
  maintenancePredictInProcess,
  inventoryOptimizeInProcess,
  maintenanceForecast,
  recommendEquipmentAllocation,
  analyzeEquipmentUsage,
  optimizeEquipmentResources,
  commandAiDashboard,
  forecastUsage,
  replacementRecommendation,
  aiExplain,
  listPredictions,
  updatePredictionStatus,
  deletePrediction,
  predictionStats,
  forecastDemandRealtime,
  maintenanceHealthRealtime,
  inventoryForecastRealtime,
  replacementRealtime,
  equipmentForecastFromDatabase,
  equipmentForecastFromCsv,
  listAutoMaintenanceSchedules,
  intelligenceDashboard,
  createPredictionRunHistory,
  listPredictionRunHistory,
  clearPredictionRunHistory,
  equipmentModelDashboard
  ,
  listAiWorkflowActions,
  createAiWorkflowAction,
  upsertDemandCoordinationActions,
  updateAiWorkflowAction,
  createStockWorkflow,
  listStockWorkflows,
  updateStockWorkflowStatus,
  recomputeStockReplacementIntelligence,
  createAiDecisionEvent,
  listAiDecisionEvents,
  listAiDecisionTimeline,
  __testables: {
    REQUIRED_USAGE_MILESTONES,
    getReachedUsageMilestoneHours,
    buildMaintenanceActionableReasonCodes,
    buildMaintenanceIntelligence,
    normalizeAiDecision,
    buildWorkflowActionFromDecisionEvent,
    buildDemandForecast,
    buildStockForecast,
    buildReplacementIntelligence,
    normalizeStockWorkflowStatus,
    normalizeStockWorkflowType,
    validateStockWorkflowCompletion,
    STOCK_WORKFLOW_TRANSITIONS
  }
};
