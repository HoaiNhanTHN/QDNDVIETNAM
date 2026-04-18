const { v4: uuid } = require('uuid');
const prisma = require('../config/db');
const { recordAudit } = require('./auditService');

const ALLOWED_DIRECTION = new Set(['bonus', 'deduction']);
const ALLOWED_STATUS = new Set(['active', 'canceled', 'reversed']);
const ALLOWED_CALC_TYPE = new Set(['fixed_amount', 'percent_base']);
const ALLOWED_SCOPE = new Set(['one-time', 'recurring']);
const PERIOD_PATTERN = /^\d{4}-\d{2}$/;

function createHttpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isMissingPayrollAdjustmentsTable(error) {
  if (!error) return false;
  if (error.code === 'P2021') return true;
  const msg = String(error.message || '').toLowerCase();
  return msg.includes('payroll_adjustments') && msg.includes('does not exist');
}

async function ensurePayrollAdjustmentsSchema(tx = prisma) {
  await tx.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "payroll_adjustments" (
      "adjustment_id" UUID PRIMARY KEY,
      "soldier_id" TEXT NOT NULL,
      "period" TEXT NOT NULL,
      "source_type" TEXT NOT NULL,
      "source_id" TEXT NOT NULL,
      "source_record_id" TEXT NOT NULL,
      "decision_number" TEXT,
      "decision_date" TIMESTAMPTZ,
      "title" TEXT NOT NULL,
      "description" TEXT,
      "direction" TEXT NOT NULL,
      "calc_type" TEXT NOT NULL DEFAULT 'fixed_amount',
      "value" DOUBLE PRECISION,
      "amount" INTEGER NOT NULL,
      "amount_resolved" INTEGER,
      "status" TEXT NOT NULL DEFAULT 'active',
      "effective_from" TIMESTAMPTZ,
      "effective_to" TIMESTAMPTZ,
      "metadata" JSONB,
      "created_by" TEXT,
      "updated_by" TEXT,
      "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await tx.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "payroll_adjustments_source_period_unique"
    ON "payroll_adjustments" ("soldier_id", "period", "source_type", "source_record_id");
  `);
  await tx.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "payroll_adjustments_period_idx"
    ON "payroll_adjustments" ("period");
  `);
  await tx.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "payroll_adjustments_soldier_period_status_idx"
    ON "payroll_adjustments" ("soldier_id", "period", "status");
  `);
}

function normalizePeriod(value) {
  const raw = String(value || '').trim();
  if (PERIOD_PATTERN.test(raw)) return raw;
  if (!raw) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 7);
}

function comparePeriod(a, b) {
  const [ay, am] = String(a || '').split('-').map(Number);
  const [by, bm] = String(b || '').split('-').map(Number);
  if (!Number.isFinite(ay) || !Number.isFinite(am) || !Number.isFinite(by) || !Number.isFinite(bm)) {
    return 0;
  }
  if (ay !== by) return ay - by;
  return am - bm;
}

function nextPeriod(period) {
  const [year, month] = String(period).split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return period;
  if (month === 12) return `${year + 1}-01`;
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function buildPeriodRange(startPeriod, endPeriod) {
  if (!startPeriod) return [];
  const from = normalizePeriod(startPeriod);
  const to = normalizePeriod(endPeriod) || from;
  if (!from || !to) return [];
  if (comparePeriod(from, to) > 0) {
    throw createHttpError('Kỳ kết thúc tác động đãi ngộ không hợp lệ', 400);
  }
  const result = [];
  let current = from;
  while (comparePeriod(current, to) <= 0) {
    result.push(current);
    if (result.length > 120) {
      throw createHttpError('Khoảng kỳ tác động đãi ngộ vượt quá giới hạn 120 tháng', 400);
    }
    current = nextPeriod(current);
  }
  return result;
}

function parsePositiveAmount(value) {
  if (value === undefined || value === null || value === '') return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw createHttpError('Giá trị tác động đãi ngộ phải là số không âm', 400);
  }
  return Math.round(parsed);
}

function parseDirection(value, fallbackDirection = 'bonus') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallbackDirection;
  if (ALLOWED_DIRECTION.has(normalized)) return normalized;
  throw createHttpError('payroll_impact_type không hợp lệ. Giá trị hợp lệ: bonus, deduction', 400);
}

function parseCalcType(value, fallbackCalcType = 'fixed_amount') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallbackCalcType;
  if (ALLOWED_CALC_TYPE.has(normalized)) return normalized;
  throw createHttpError('calc_type không hợp lệ. Giá trị hợp lệ: fixed_amount, percent_base', 400);
}

function parseScope(value, fallbackScope = 'one-time') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallbackScope;
  if (ALLOWED_SCOPE.has(normalized)) return normalized;
  throw createHttpError('scope không hợp lệ. Giá trị hợp lệ: one-time, recurring', 400);
}

function parseApplyStatuses(value) {
  const list = Array.isArray(value)
    ? value
    : String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  const normalized = list
    .map((item) => String(item || '').trim().toLowerCase())
    .filter(Boolean);
  if (!normalized.length) return ['approved', 'executed'];
  return Array.from(new Set(normalized));
}

function parseValue(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw createHttpError('Giá trị tác động phải là số không âm', 400);
  }
  return parsed;
}

function parseBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value > 0;
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'y';
}

function normalizeImpactConfig(record = {}, sourceType = 'reward') {
  const fallbackDirection = sourceType === 'discipline' ? 'deduction' : 'bonus';
  const enabled = parseBoolean(record.payroll_impact_enabled);
  const calcType = parseCalcType(record.payroll_impact_calc_type, 'fixed_amount');
  const scope = parseScope(record.payroll_impact_scope, 'one-time');
  const value = parseValue(record.payroll_impact_value);
  const amount = parsePositiveAmount(record.payroll_impact_amount);
  const direction = parseDirection(record.payroll_impact_type, fallbackDirection);
  const applyStatuses = parseApplyStatuses(record.payroll_impact_apply_statuses);
  const decisionPeriod = normalizePeriod(record.decision_date);
  const startPeriod = normalizePeriod(record.payroll_impact_start_period) || normalizePeriod(record.effective_from) || decisionPeriod;
  const endPeriod = scope === 'one-time'
    ? startPeriod
    : (normalizePeriod(record.payroll_impact_end_period) || normalizePeriod(record.effective_to) || startPeriod);
  const finalValue = value === null && calcType === 'fixed_amount' ? amount : value;
  return {
    enabled,
    amount,
    value: finalValue,
    calcType,
    scope,
    direction,
    applyStatuses,
    startPeriod,
    endPeriod
  };
}

function buildSourceTitle(sourceType, record) {
  if (sourceType === 'discipline') {
    return String(record.disciplinary_action || record.violation_type || 'Kỷ luật').trim();
  }
  return String(record.reward_type || 'Khen thưởng').trim();
}

async function upsertSourceAdjustments({
  sourceType,
  sourceRecord,
  actor,
  tx = prisma
}) {
  const recordId = sourceType === 'discipline' ? sourceRecord?.disciplinary_id : sourceRecord?.reward_id;
  const soldierId = String(sourceRecord?.soldier_id || '').trim();
  if (!recordId || !soldierId) return [];

  const impact = normalizeImpactConfig(sourceRecord, sourceType);
  try {
    await ensurePayrollAdjustmentsSchema(tx);
  } catch {
    // Continue and let regular query errors surface if schema cannot be auto-created.
  }
  const sourceStatus = String(sourceRecord?.status || 'pending').toLowerCase();
  const shouldActivate =
    impact.enabled
    && (impact.value !== null || impact.amount > 0)
    && impact.applyStatuses.includes(sourceStatus)
    && sourceStatus !== 'revoked';

  if (!shouldActivate) {
    await tx.payrollAdjustment.updateMany({
      where: { source_type: sourceType, source_record_id: recordId, status: { in: ['active', 'canceled'] } },
      data: {
        status: 'canceled',
        updated_by: actor?.user_id || null,
        metadata: {
          source_status: sourceStatus,
          canceled_reason: !impact.enabled
            ? 'impact_disabled'
            : (!impact.applyStatuses.includes(sourceStatus)
                ? 'source_status_not_allowed'
                : (impact.amount <= 0 && impact.value === null ? 'impact_amount_zero' : 'source_revoked'))
        }
      }
    });
    await recordAudit({
      actorId: actor?.user_id,
      actorRole: actor?.role,
      action: 'payroll.adjustment.cancel.by_source',
      target: recordId,
      detail: `Hủy adjustment do trạng thái nguồn không hợp lệ: ${sourceStatus}`,
      metadata: { sourceType, recordId, sourceStatus }
    });
    return [];
  }

  const periods = buildPeriodRange(impact.startPeriod, impact.endPeriod);
  const activeSet = new Set(periods);
  const existing = await tx.payrollAdjustment.findMany({
    where: {
      source_type: sourceType,
      source_record_id: recordId
    },
    select: {
      adjustment_id: true,
      period: true,
      status: true
    }
  });

  const title = buildSourceTitle(sourceType, sourceRecord);
  const description = String(sourceRecord?.reason || sourceRecord?.notes || '').trim() || null;
  const decisionNumber = String(sourceRecord?.decision_number || '').trim() || null;

  for (const period of periods) {
    try {
      await tx.payrollAdjustment.upsert({
      where: {
        payroll_adjustments_source_period_unique: {
          soldier_id: soldierId,
          period,
          source_type: sourceType,
          source_record_id: recordId
        }
      },
      update: {
        source_id: recordId,
        decision_number: decisionNumber,
        decision_date: sourceRecord?.decision_date || null,
        title,
        description,
        direction: impact.direction,
        calc_type: impact.calcType,
        value: impact.value,
        amount: impact.amount,
        amount_resolved: impact.calcType === 'fixed_amount' ? Math.round(Number(impact.value || impact.amount || 0)) : null,
        status: 'active',
        effective_from: sourceRecord?.effective_from || null,
        effective_to: sourceRecord?.effective_to || null,
        updated_by: actor?.user_id || null,
        metadata: {
          source_status: sourceStatus,
          period_range: { start: periods[0], end: periods[periods.length - 1] }
        }
      },
      create: {
        adjustment_id: uuid(),
        soldier_id: soldierId,
        period,
        source_type: sourceType,
        source_record_id: recordId,
        decision_number: decisionNumber,
        decision_date: sourceRecord?.decision_date || null,
        title,
        description,
        direction: impact.direction,
        calc_type: impact.calcType,
        value: impact.value,
        amount: impact.amount,
        amount_resolved: impact.calcType === 'fixed_amount' ? Math.round(Number(impact.value || impact.amount || 0)) : null,
        status: 'active',
        effective_from: sourceRecord?.effective_from || null,
        effective_to: sourceRecord?.effective_to || null,
        source_id: recordId,
        created_by: actor?.user_id || null,
        updated_by: actor?.user_id || null,
        metadata: {
          source_status: sourceStatus,
          period_range: { start: periods[0], end: periods[periods.length - 1] },
          scope: impact.scope,
          apply_statuses: impact.applyStatuses
        }
      }
      });
    } catch (err) {
      // Handle race condition where another transaction created the same unique row
      if (err && err.code === 'P2002') {
        try {
          await tx.payrollAdjustment.updateMany({
            where: {
              soldier_id: soldierId,
              period,
              source_type: sourceType,
              source_record_id: recordId
            },
            data: {
              source_id: recordId,
              decision_number: decisionNumber,
              decision_date: sourceRecord?.decision_date || null,
              title,
              description,
              direction: impact.direction,
              calc_type: impact.calcType,
              value: impact.value,
              amount: impact.amount,
              amount_resolved: impact.calcType === 'fixed_amount' ? Math.round(Number(impact.value || impact.amount || 0)) : null,
              status: 'active',
              effective_from: sourceRecord?.effective_from || null,
              effective_to: sourceRecord?.effective_to || null,
              updated_by: actor?.user_id || null,
              metadata: {
                source_status: sourceStatus,
                period_range: { start: periods[0], end: periods[periods.length - 1] }
              }
            }
          });
        } catch (inner) {
          // fallback: rethrow original if update fails
          throw err;
        }
      } else {
        throw err;
      }
    }
  }

  const stalePeriodIds = existing
    .filter((item) => !activeSet.has(item.period) && item.status === 'active')
    .map((item) => item.adjustment_id);

  if (stalePeriodIds.length) {
    await tx.payrollAdjustment.updateMany({
      where: { adjustment_id: { in: stalePeriodIds } },
      data: {
        status: 'canceled',
        updated_by: actor?.user_id || null,
        metadata: {
          source_status: sourceStatus,
          canceled_reason: 'period_range_changed'
        }
      }
    });
  }

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.adjustment.upsert.by_source',
    target: recordId,
    detail: `Đồng bộ adjustment từ ${sourceType}`,
    metadata: { sourceType, recordId, periods, calcType: impact.calcType, scope: impact.scope }
  });

  // emit realtime event
  try {
    const realtime = require('../realtime');
    const event = realtime.buildEvent({
      event_type: `${sourceType}.adjustment.upserted`,
      entity: 'payroll_adjustment',
      entity_id: recordId,
      changed_fields: ['periods', 'amount', 'status'],
      actor_id: actor?.user_id || null,
      scope: soldierId,
      payload: { periods }
    });
    realtime.emit(event);
  } catch (e) {
    // ignore realtime emit failures
  }

  return periods;
}

async function reverseSourceAdjustments({ sourceType, sourceRecordId, actor, reason = 'source_deleted', tx = prisma }) {
  const recordId = String(sourceRecordId || '').trim();
  if (!recordId) return 0;

  const result = await tx.payrollAdjustment.updateMany({
    where: {
      source_type: sourceType,
      source_record_id: recordId,
      status: { in: ['active', 'canceled'] }
    },
    data: {
      status: 'reversed',
      updated_by: actor?.user_id || null,
      metadata: {
        reversed_reason: reason
      }
    }
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.adjustment.reverse.by_source',
    target: recordId,
    detail: `Đảo trạng thái adjustment theo nguồn ${sourceType}`,
    metadata: { sourceType, recordId, reason, affected: result.count }
  });

  return result.count;
}

async function createManualAdjustment(payload = {}, actor = null) {
  const soldierId = String(payload.soldier_id || '').trim();
  const period = normalizePeriod(payload.period);
  if (!soldierId || !period) {
    throw createHttpError('Thiếu soldier_id hoặc period', 400);
  }

  const direction = parseDirection(payload.direction, 'bonus');
  const calcType = parseCalcType(payload.calc_type, 'fixed_amount');
  const value = parseValue(payload.value);
  const amount = parsePositiveAmount(payload.amount);
  const amountResolved = calcType === 'fixed_amount'
    ? Math.round(Number(value ?? amount ?? 0))
    : null;

  const created = await prisma.payrollAdjustment.create({
    data: {
      adjustment_id: uuid(),
      soldier_id: soldierId,
      period,
      source_type: 'manual',
      source_id: String(payload.source_id || '').trim() || `manual-${Date.now()}`,
      source_record_id: String(payload.source_record_id || '').trim() || 'manual',
      decision_number: String(payload.decision_number || '').trim() || null,
      decision_date: payload.decision_date ? new Date(payload.decision_date) : null,
      title: String(payload.title || '').trim() || 'Điều chỉnh thủ công',
      description: String(payload.description || '').trim() || null,
      direction,
      calc_type: calcType,
      value,
      amount,
      amount_resolved: amountResolved,
      status: 'active',
      effective_from: payload.effective_from ? new Date(payload.effective_from) : null,
      effective_to: payload.effective_to ? new Date(payload.effective_to) : null,
      metadata: payload.metadata || {},
      created_by: actor?.user_id || null,
      updated_by: actor?.user_id || null
    }
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.adjustment.manual.create',
    target: created.adjustment_id,
    detail: 'Tạo adjustment thủ công',
    metadata: { soldierId, period, calcType, direction }
  });

  return created;
}

async function updateManualAdjustment(adjustmentId, payload = {}, actor = null) {
  const existing = await prisma.payrollAdjustment.findUnique({ where: { adjustment_id: adjustmentId } });
  if (!existing) {
    throw createHttpError('Không tìm thấy adjustment', 404);
  }
  if (existing.source_type !== 'manual') {
    throw createHttpError('Chỉ cho phép cập nhật adjustment thủ công', 400);
  }

  const nextCalcType = Object.prototype.hasOwnProperty.call(payload, 'calc_type')
    ? parseCalcType(payload.calc_type, existing.calc_type || 'fixed_amount')
    : (existing.calc_type || 'fixed_amount');
  const nextValue = Object.prototype.hasOwnProperty.call(payload, 'value')
    ? parseValue(payload.value)
    : existing.value;
  const nextAmount = Object.prototype.hasOwnProperty.call(payload, 'amount')
    ? parsePositiveAmount(payload.amount)
    : existing.amount;

  const data = {
    updated_by: actor?.user_id || null
  };

  if (Object.prototype.hasOwnProperty.call(payload, 'title')) data.title = String(payload.title || '').trim() || existing.title;
  if (Object.prototype.hasOwnProperty.call(payload, 'description')) data.description = String(payload.description || '').trim() || null;
  if (Object.prototype.hasOwnProperty.call(payload, 'direction')) data.direction = parseDirection(payload.direction, existing.direction || 'bonus');
  if (Object.prototype.hasOwnProperty.call(payload, 'calc_type')) data.calc_type = nextCalcType;
  if (Object.prototype.hasOwnProperty.call(payload, 'value')) data.value = nextValue;
  if (Object.prototype.hasOwnProperty.call(payload, 'amount')) data.amount = nextAmount;
  if (Object.prototype.hasOwnProperty.call(payload, 'status')) data.status = String(payload.status || '').trim().toLowerCase();

  data.amount_resolved = nextCalcType === 'fixed_amount'
    ? Math.round(Number(nextValue ?? nextAmount ?? 0))
    : null;

  const updated = await prisma.payrollAdjustment.update({ where: { adjustment_id: adjustmentId }, data });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.adjustment.manual.update',
    target: adjustmentId,
    detail: 'Cập nhật adjustment thủ công',
    metadata: { adjustmentId }
  });

  return updated;
}

async function removeManualAdjustment(adjustmentId, actor = null) {
  const existing = await prisma.payrollAdjustment.findUnique({ where: { adjustment_id: adjustmentId } });
  if (!existing) {
    throw createHttpError('Không tìm thấy adjustment', 404);
  }
  if (existing.source_type !== 'manual') {
    throw createHttpError('Chỉ cho phép xóa mềm adjustment thủ công', 400);
  }

  const updated = await prisma.payrollAdjustment.update({
    where: { adjustment_id: adjustmentId },
    data: {
      status: 'reversed',
      updated_by: actor?.user_id || null,
      metadata: {
        ...(existing.metadata || {}),
        reversed_reason: 'manual_delete'
      }
    }
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.adjustment.manual.delete',
    target: adjustmentId,
    detail: 'Xóa mềm adjustment thủ công',
    metadata: { adjustmentId }
  });

  return updated;
}

async function listActiveAdjustmentsBySoldier({ period, soldierIds = [], tx = prisma }) {
  const targetPeriod = normalizePeriod(period);
  if (!targetPeriod) return new Map();
  const normalizedIds = Array.from(new Set((soldierIds || []).map((id) => String(id || '').trim()).filter(Boolean)));
  if (!normalizedIds.length) return new Map();

  let adjustments = [];
  try {
    adjustments = await tx.payrollAdjustment.findMany({
      where: {
        period: targetPeriod,
        soldier_id: { in: normalizedIds },
        status: 'active'
      },
      orderBy: [{ soldier_id: 'asc' }, { created_at: 'asc' }]
    });
  } catch (error) {
    if (!isMissingPayrollAdjustmentsTable(error)) throw error;
    try {
      await ensurePayrollAdjustmentsSchema(tx);
      adjustments = await tx.payrollAdjustment.findMany({
        where: {
          period: targetPeriod,
          soldier_id: { in: normalizedIds },
          status: 'active'
        },
        orderBy: [{ soldier_id: 'asc' }, { created_at: 'asc' }]
      });
    } catch {
      adjustments = [];
    }
  }

  const result = new Map();
  for (const soldierId of normalizedIds) {
    result.set(soldierId, []);
  }
  adjustments.forEach((item) => {
    if (!result.has(item.soldier_id)) {
      result.set(item.soldier_id, []);
    }
    result.get(item.soldier_id).push(item);
  });
  return result;
}

async function listAdjustments({ period, soldierId, status, sourceType }) {
  const where = {};
  const normalizedPeriod = normalizePeriod(period);
  if (normalizedPeriod) where.period = normalizedPeriod;
  if (soldierId) where.soldier_id = String(soldierId).trim();

  const normalizedStatus = String(status || '').trim().toLowerCase();
  if (normalizedStatus) {
    if (!ALLOWED_STATUS.has(normalizedStatus)) {
      throw createHttpError('Trạng thái adjustment không hợp lệ', 400);
    }
    where.status = normalizedStatus;
  }

  const normalizedSourceType = String(sourceType || '').trim().toLowerCase();
  if (normalizedSourceType) {
    if (!['reward', 'discipline', 'manual'].includes(normalizedSourceType)) {
      throw createHttpError('sourceType không hợp lệ', 400);
    }
    where.source_type = normalizedSourceType;
  }

  const items = await prisma.payrollAdjustment.findMany({
    where,
    orderBy: [{ period: 'desc' }, { created_at: 'desc' }]
  });

  return {
    total: items.length,
    items
  };
}

async function updateAdjustmentStatus(adjustmentId, status, actor, metadata = {}) {
  const normalizedStatus = String(status || '').trim().toLowerCase();
  if (!ALLOWED_STATUS.has(normalizedStatus)) {
    throw createHttpError('Trạng thái adjustment không hợp lệ', 400);
  }

  const updated = await prisma.payrollAdjustment.update({
    where: { adjustment_id: adjustmentId },
    data: {
      status: normalizedStatus,
      updated_by: actor?.user_id || null,
      metadata: {
        ...(metadata || {}),
        status_updated_by: actor?.user_id || null,
        status_updated_at: new Date().toISOString()
      }
    }
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.adjustment.status',
    target: adjustmentId,
    detail: `Cập nhật trạng thái adjustment sang ${normalizedStatus}`,
    metadata: { adjustmentId, status: normalizedStatus }
  });

  return updated;
}

async function recomputeAdjustmentsFromSources({ period, soldierId, actor }) {
  const normalizedPeriod = normalizePeriod(period);
  const soldierFilter = String(soldierId || '').trim();

  const rewardWhere = {
    payroll_impact_enabled: true,
    ...(soldierFilter ? { soldier_id: soldierFilter } : {})
  };
  const disciplineWhere = {
    payroll_impact_enabled: true,
    ...(soldierFilter ? { soldier_id: soldierFilter } : {})
  };

  const [rewardRecords, disciplinaryRecords] = await Promise.all([
    prisma.rewardRecord.findMany({ where: rewardWhere }),
    prisma.disciplinaryRecord.findMany({ where: disciplineWhere })
  ]);

  let processed = 0;
  await prisma.$transaction(async (tx) => {
    for (const reward of rewardRecords) {
      const impact = normalizeImpactConfig(reward, 'reward');
      if (normalizedPeriod && !buildPeriodRange(impact.startPeriod, impact.endPeriod).includes(normalizedPeriod)) {
        continue;
      }
      await upsertSourceAdjustments({ sourceType: 'reward', sourceRecord: reward, actor, tx });
      processed += 1;
    }
    for (const discipline of disciplinaryRecords) {
      const impact = normalizeImpactConfig(discipline, 'discipline');
      if (normalizedPeriod && !buildPeriodRange(impact.startPeriod, impact.endPeriod).includes(normalizedPeriod)) {
        continue;
      }
      await upsertSourceAdjustments({ sourceType: 'discipline', sourceRecord: discipline, actor, tx });
      processed += 1;
    }
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.adjustment.recompute',
    detail: 'Đồng bộ lại adjustment từ hồ sơ khen thưởng/kỷ luật',
    metadata: { period: normalizedPeriod || null, soldierId: soldierFilter || null, processed }
  });

  return {
    period: normalizedPeriod || null,
    soldierId: soldierFilter || null,
    processed
  };
}

module.exports = {
  normalizePeriod,
  normalizeImpactConfig,
  upsertSourceAdjustments,
  reverseSourceAdjustments,
  listActiveAdjustmentsBySoldier,
  createManualAdjustment,
  updateManualAdjustment,
  removeManualAdjustment,
  listAdjustments,
  updateAdjustmentStatus,
  recomputeAdjustmentsFromSources
};
