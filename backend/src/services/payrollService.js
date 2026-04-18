const { v4: uuid } = require('uuid');
const prisma = require('../config/db');
const { recordAudit } = require('./auditService');
const { sendPayslipEmail } = require('./emailService');
const { getSystemSettings } = require('./systemSettingsService');
const {
  listActiveAdjustmentsBySoldier,
  listAdjustments,
  createManualAdjustment,
  updateManualAdjustment,
  removeManualAdjustment,
  updateAdjustmentStatus,
  recomputeAdjustmentsFromSources
} = require('./payrollAdjustmentService');

// ============================================
// CẤU HÌNH LƯƠNG QUÂN ĐỘI
// ============================================

// Lương cơ sở hiện hành (đồng) — theo Nghị định Chính phủ
const LUONG_CO_SO = 2340000;

// Hệ số lương theo cấp bậc quân hàm
const HE_SO_QUAN_HAM = {
  'Binh nhì': 1.80,
  'Binh nhất': 2.20,
  'Hạ sĩ': 2.60,
  'Trung sĩ': 3.00,
  'Thượng sĩ': 3.40,
  'Thiếu úy': 4.20,
  'Trung úy': 4.60,
  'Thượng úy': 5.00,
  'Đại úy': 5.40,
  'Thiếu tá': 6.00,
  'Trung tá': 6.60,
  'Thượng tá': 7.20,
  'Đại tá': 8.00,
  'Thiếu tướng': 9.00,
  'Trung tướng': 9.80,
  'Thượng tướng': 10.40,
  'Đại tướng': 11.00
};

// Phụ cấp chức vụ (đồng/tháng)
function resolvePositionAllowance(position = '') {
  if (!position) return 400000;
  if (/tư lệnh|chỉ huy trưởng/i.test(position)) return 3500000;
  if (/phó tư lệnh|phó chỉ huy/i.test(position)) return 2800000;
  if (/trưởng phòng|tiểu đoàn trưởng/i.test(position)) return 2000000;
  if (/đại đội trưởng/i.test(position)) return 1500000;
  if (/trung đội trưởng/i.test(position)) return 1000000;
  if (/trưởng/i.test(position)) return 2000000;
  if (/phó/i.test(position)) return 1200000;
  if (/sĩ quan/i.test(position)) return 900000;
  return 500000;
}

// Tỷ lệ phụ cấp thâm niên: 0.5% lương cơ bản / năm phục vụ (tối đa 30%)
const THAM_NIEN_RATE = 0.005; // 0.5% mỗi năm
const THAM_NIEN_MAX = 0.30; // tối đa 30%

// Mức phụ cấp trực SSCĐ mỗi buổi (đồng)
const PHU_CAP_TRUC_SSCD = 150000;

// Phụ cấp theo từng loại nhiệm vụ đã hoàn thành (đồng/lượt)
const PHU_CAP_THEO_LOAI_NHIEM_VU = {
  TRUC_BAN: PHU_CAP_TRUC_SSCD,
  TRUC_DOAN: 180000,
  CONG_TAC: 220000,
  HUAN_LUYEN: 90000,
  NHIEM_VU_DAC_BIET: 350000
};

// Phụ cấp nhiệm vụ đặc biệt theo mức sẵn sàng chiến đấu
const PHU_CAP_NHIEM_VU = {
  A: 1500000,
  B: 1000000,
  C: 700000,
  D: 500000
};

// Tỷ lệ khấu trừ
const TY_LE_BHXH = 0.08; // 8%
const TY_LE_BHYT = 0.015; // 1.5%

const DEFAULT_PAYROLL_CONFIG = {
  luong_co_so: LUONG_CO_SO,
  ty_le_bhxh: TY_LE_BHXH,
  ty_le_bhyt: TY_LE_BHYT,
  phu_cap_theo_loai_nhiem_vu: PHU_CAP_THEO_LOAI_NHIEM_VU
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function normalizePeriod(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)) {
    return value;
  }
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 7);
  }
  return date.toISOString().slice(0, 7);
}

function calculateServiceDays(enlistmentDate, period) {
  if (!enlistmentDate) return 0;
  const referenceDate = new Date(`${period}-01T00:00:00Z`);
  const enlistDate = new Date(enlistmentDate);
  if (Number.isNaN(referenceDate.getTime()) || Number.isNaN(enlistDate.getTime())) {
    return 0;
  }
  const diff = Math.max(referenceDate.getTime() - enlistDate.getTime(), 0);
  return Math.round(diff / DAY_IN_MS);
}

function calculateServiceYears(enlistmentDate, period) {
  const days = calculateServiceDays(enlistmentDate, period);
  return days / 365.25;
}

function normalizeRatePercent(value, fallbackRate) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return fallbackRate;
  return parsed > 1 ? parsed / 100 : parsed;
}

function normalizeAmount(value, fallbackValue) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return fallbackValue;
  return Math.round(parsed);
}

function resolvePayrollConfig(input = {}) {
  const mergedTaskAllowance = {
    ...DEFAULT_PAYROLL_CONFIG.phu_cap_theo_loai_nhiem_vu,
    ...(input.phu_cap_theo_loai_nhiem_vu || {})
  };

  return {
    luong_co_so: normalizeAmount(input.luong_co_so, DEFAULT_PAYROLL_CONFIG.luong_co_so),
    ty_le_bhxh: normalizeRatePercent(input.ty_le_bhxh, DEFAULT_PAYROLL_CONFIG.ty_le_bhxh),
    ty_le_bhyt: normalizeRatePercent(input.ty_le_bhyt, DEFAULT_PAYROLL_CONFIG.ty_le_bhyt),
    phu_cap_theo_loai_nhiem_vu: Object.fromEntries(
      Object.entries(mergedTaskAllowance).map(([key, value]) => [key, normalizeAmount(value, 0)])
    )
  };
}

function resolveAdjustmentAmount(adjustment, baseSalary) {
  const calcType = String(adjustment?.calc_type || 'fixed_amount').toLowerCase();
  const rawValue = Number(
    adjustment?.value ?? adjustment?.amount_resolved ?? adjustment?.amount ?? 0
  );
  if (!Number.isFinite(rawValue) || rawValue < 0) return 0;
  if (calcType === 'percent_base') {
    return Math.round((Math.max(0, Math.min(rawValue, 100)) / 100) * Math.max(0, Number(baseSalary || 0)));
  }
  return Math.round(rawValue);
}

async function persistResolvedAdjustmentAmounts(adjustments = [], baseSalary = 0) {
  const updates = (Array.isArray(adjustments) ? adjustments : [])
    .filter((item) => item?.adjustment_id)
    .map((item) => {
      const resolved = resolveAdjustmentAmount(item, baseSalary);
      if (Number(item.amount_resolved) === resolved && Number(item.amount) === resolved) {
        return null;
      }
      return prisma.payrollAdjustment.update({
        where: { adjustment_id: item.adjustment_id },
        data: {
          amount_resolved: resolved,
          amount: resolved
        }
      });
    })
    .filter(Boolean);
  if (updates.length) {
    await Promise.all(updates);
  }
}

function buildPayrollLine(soldier, period, dutySummary = null, payrollConfig = DEFAULT_PAYROLL_CONFIG, adjustments = []) {
  const readinessLevel = (soldier.readiness_level || 'C').toUpperCase();

  // 1. Hệ số quân hàm → Lương theo hệ số
  const heSo = HE_SO_QUAN_HAM[soldier.rank] || 3.00;
  const luongHeSo = Math.round(heSo * payrollConfig.luong_co_so);

  // 2. Phụ cấp chức vụ
  const positionAllowance = resolvePositionAllowance(soldier.position);

  // 3. Phụ cấp thâm niên
  const serviceYears = calculateServiceYears(soldier.enlistment_date, period);
  const thamNienRate = Math.min(serviceYears * THAM_NIEN_RATE, THAM_NIEN_MAX);
  const thamNienAllowance = Math.round(luongHeSo * thamNienRate);

  // 4. Phụ cấp theo nhiệm vụ hoàn thành
  const completedByType = dutySummary?.completedByType || {};
  const completedDutyDays = Number(dutySummary?.completedDutyDays || 0);

  const taskAllowanceBreakdown = Object.entries(payrollConfig.phu_cap_theo_loai_nhiem_vu)
    .map(([type, rate]) => {
      const count = Number(completedByType[type] || 0);
      return {
        type,
        count,
        rate,
        total: count * rate
      };
    })
    .filter((item) => item.count > 0);

  const taskAllowance = taskAllowanceBreakdown.reduce((sum, item) => sum + item.total, 0);

  const trucDays = (completedByType.TRUC_BAN || 0) + (completedByType.TRUC_DOAN || 0);

  // 5. Phụ cấp nhiệm vụ đặc biệt (theo mức SSCĐ)
  const nhiemVuAllowance = PHU_CAP_NHIEM_VU[readinessLevel] || PHU_CAP_NHIEM_VU.C;

  const normalizedAdjustments = Array.isArray(adjustments) ? adjustments : [];
  const adjustmentBonus = normalizedAdjustments
    .filter((item) => String(item.direction || '').toLowerCase() === 'bonus')
    .reduce((sum, item) => sum + Number((item.amount_resolved ?? item.amount) || 0), 0);
  const adjustmentDeduction = normalizedAdjustments
    .filter((item) => String(item.direction || '').toLowerCase() === 'deduction')
    .reduce((sum, item) => sum + Number((item.amount_resolved ?? item.amount) || 0), 0);

  // 6. Tổng thu nhập
  const totalSalary = luongHeSo + positionAllowance + thamNienAllowance + taskAllowance + nhiemVuAllowance + adjustmentBonus;

  // 7. Khấu trừ
  const bhxh = Math.round(luongHeSo * payrollConfig.ty_le_bhxh);
  const bhyt = Math.round(luongHeSo * payrollConfig.ty_le_bhyt);
  const deductions = bhxh + bhyt + adjustmentDeduction;

  // 8. Thực lĩnh
  const netSalary = totalSalary - deductions;

  return {
    period,
    soldier_id: soldier.soldier_id,
    soldier_name: soldier.full_name,
    service_number: soldier.service_number,
    rank: soldier.rank,
    unit: soldier.unit,
    position: soldier.position || 'Chưa cập nhật',
    branch: soldier.branch || 'Chưa cập nhật',
    readiness_level: readinessLevel,
    // Lương theo hệ số (base_salary in DB stores this)
    base_salary: luongHeSo,
    position_allowance: positionAllowance,
    // readiness_bonus field in DB — reused for nhiệm vụ allowance
    readiness_bonus: nhiemVuAllowance,
    // days_worked → số nhiệm vụ hoàn thành được tính lương
    days_worked: completedDutyDays,
    // overtime_hours → reused for phụ cấp thâm niên (stored as amount)
    overtime_hours: thamNienAllowance,
    service_days: calculateServiceDays(soldier.enlistment_date, period),
    deductions,
    total_salary: totalSalary,
    net_salary: netSalary,
    // Extra metadata for frontend
    _meta: {
      he_so: heSo,
      luong_co_so: payrollConfig.luong_co_so,
      phu_cap_truc_per_day: PHU_CAP_TRUC_SSCD,
      truc_days: trucDays,
      truc_allowance: taskAllowance,
      completed_duty_days: completedDutyDays,
      task_allowance_breakdown: taskAllowanceBreakdown,
      completed_by_type: completedByType,
      tham_nien_years: parseFloat(serviceYears.toFixed(1)),
      tham_nien_rate: parseFloat((thamNienRate * 100).toFixed(1)),
      tham_nien_allowance: thamNienAllowance,
      nhiem_vu_allowance: nhiemVuAllowance,
      ty_le_bhxh: payrollConfig.ty_le_bhxh,
      ty_le_bhyt: payrollConfig.ty_le_bhyt,
      config: payrollConfig,
      bhxh,
      bhyt,
      payroll_adjustment_bonus: adjustmentBonus,
      payroll_adjustment_deduction: adjustmentDeduction,
      payroll_adjustments: normalizedAdjustments.map((item) => ({
        adjustment_id: item.adjustment_id,
        source_type: item.source_type,
        source_record_id: item.source_record_id,
        source_id: item.source_id,
        title: item.title,
        description: item.description,
        direction: item.direction,
        calc_type: item.calc_type || 'fixed_amount',
        value: item.value,
        amount: item.amount_resolved ?? item.amount,
        period: item.period,
        status: item.status
      }))
    }
  };
}

function summarize(records) {
  const paidCount = records.filter((record) => record.status === 'paid').length;
  const sentCount = records.filter((record) => Boolean(record.sent_at)).length;
  const approvedCount = records.filter((record) => Boolean(record.approved_at)).length;
  const totalGross = records.reduce((sum, record) => sum + record.total_salary, 0);
  const totalNet = records.reduce((sum, record) => sum + record.net_salary, 0);
  const lastSyncedAt = records.reduce((latest, record) => {
    if (!latest || record.updated_at > latest) {
      return record.updated_at;
    }
    return latest;
  }, null);

  return {
    totalSoldiers: records.length,
    paidCount,
    pendingCount: records.length - paidCount,
    sentCount,
    approvedCount,
    totalGross,
    totalNet,
    lastSyncedAt: lastSyncedAt ? lastSyncedAt.toISOString() : null
  };
}

async function syncPayrolls({ period, actor, config }) {
  const targetPeriod = normalizePeriod(period);
  const resolvedConfig = resolvePayrollConfig(config || {});
  const soldiers = await prisma.soldier.findMany({ where: { status: { not: 'discharged' } } });
  const existingRecords = await prisma.payrollRecord.findMany({ where: { period: targetPeriod } });
  const existingMap = new Map(existingRecords.map((record) => [record.soldier_id, record]));
  const adjustmentMap = await listActiveAdjustmentsBySoldier({
    period: targetPeriod,
    soldierIds: soldiers.map((item) => item.soldier_id)
  });
  const syncStamp = new Date().toISOString();
  let inserted = 0;
  let updated = 0;

  // Fields that exist in buildPayrollLine but NOT in the PayrollRecord Prisma model
  const NON_SCHEMA_FIELDS = ['soldier_id', 'period', 'branch', '_meta'];
  const stripNonSchema = (obj) => {
    const cleaned = { ...obj };
    NON_SCHEMA_FIELDS.forEach(f => delete cleaned[f]);
    return cleaned;
  };

  // Query schedules and completed results separately, then correlate by duty_id.
  // This is resilient even when relation include data is stale or partially inconsistent.
  const [allDutySchedules, completedResults] = await Promise.all([
    prisma.dutySchedule.findMany({
      where: { date: { startsWith: targetPeriod } },
      select: {
        duty_id: true,
        soldier_id: true,
        date: true,
        type: true
      }
    }),
    prisma.dutyResult.findMany({
      where: { date: { startsWith: targetPeriod }, status: 'HOAN_THANH' },
      select: {
        duty_id: true,
        soldier_id: true,
        date: true
      }
    })
  ]);

  const scheduleByDutyId = new Map(allDutySchedules.map((item) => [item.duty_id, item]));
  const scheduleBySoldierDate = new Map(
    allDutySchedules.map((item) => [`${item.soldier_id}::${item.date}`, item])
  );

  const dutySummaryMap = new Map();
  for (const result of completedResults) {
    const matchedSchedule = scheduleByDutyId.get(result.duty_id)
      || scheduleBySoldierDate.get(`${result.soldier_id}::${result.date}`);
    if (!matchedSchedule) continue;

    const current = dutySummaryMap.get(matchedSchedule.soldier_id) || { completedDutyDays: 0, completedByType: {} };
    current.completedDutyDays += 1;
    const typeKey = matchedSchedule.type || 'UNKNOWN';
    current.completedByType[typeKey] = (current.completedByType[typeKey] || 0) + 1;
    dutySummaryMap.set(matchedSchedule.soldier_id, current);
  }

  for (const soldier of soldiers) {
    // Pass completed duty summary for salary calculation by task type
    const dutySummary = dutySummaryMap.get(soldier.soldier_id) || { completedDutyDays: 0, completedByType: {} };
    const adjustments = (adjustmentMap.get(soldier.soldier_id) || []).map((item) => ({
      ...item,
      amount_resolved: resolveAdjustmentAmount(item, Math.round((HE_SO_QUAN_HAM[soldier.rank] || 3.0) * resolvedConfig.luong_co_so))
    }));
    await persistResolvedAdjustmentAmounts(adjustments, Math.round((HE_SO_QUAN_HAM[soldier.rank] || 3.0) * resolvedConfig.luong_co_so));
    const payload = buildPayrollLine(soldier, targetPeriod, dutySummary, resolvedConfig, adjustments);
    const metadata = {
      ...(existingMap.get(soldier.soldier_id)?.metadata || {}),
      last_synced_by: actor?.full_name || actor?.user_id || 'system',
      last_synced_at: syncStamp,
      payroll_config: resolvedConfig,
      // Store military salary details in metadata for frontend
      salary_detail: payload._meta
    };

    if (existingMap.has(soldier.soldier_id)) {
      // For update: strip relation/non-schema fields to avoid Prisma errors
      await prisma.payrollRecord.update({
        where: { payroll_id: existingMap.get(soldier.soldier_id).payroll_id },
        data: { ...stripNonSchema(payload), metadata }
      });
      updated += 1;
    } else {
      // For create: use soldier relation connect, strip non-schema fields
      const { branch: _b, soldier_id: sid, _meta: _m, ...createPayload } = payload;
      await prisma.payrollRecord.create({
        data: {
          payroll_id: uuid(),
          ...createPayload,
          metadata,
          soldier: { connect: { soldier_id: sid } }
        }
      });
      inserted += 1;
    }
  }

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.sync',
    detail: `Đồng bộ bảng lương kỳ ${targetPeriod}`,
    metadata: { period: targetPeriod, total: soldiers.length, payrollConfig: resolvedConfig }
  });

  return { period: targetPeriod, inserted, updated, total: soldiers.length };
}

async function syncPayrollForSoldier({ period, soldierId, actor, config }) {
  const targetPeriod = normalizePeriod(period);
  const normalizedSoldierId = String(soldierId || '').trim();
  if (!normalizedSoldierId) {
    const error = new Error('Thiếu mã quân nhân để tính lương');
    error.status = 400;
    throw error;
  }

  const resolvedConfig = resolvePayrollConfig(config || {});
  const soldier = await prisma.soldier.findUnique({
    where: { soldier_id: normalizedSoldierId }
  });

  if (!soldier) {
    const notFound = new Error('Không tìm thấy quân nhân');
    notFound.status = 404;
    throw notFound;
  }

  if (String(soldier.status || '').toLowerCase() === 'discharged') {
    const blocked = new Error('Quân nhân đã xuất ngũ, không thể tính lương');
    blocked.status = 400;
    throw blocked;
  }

  const existingRecord = await prisma.payrollRecord.findUnique({
    where: {
      payroll_records_soldier_period_key: {
        soldier_id: normalizedSoldierId,
        period: targetPeriod
      }
    }
  });

  const syncStamp = new Date().toISOString();
  const adjustmentMap = await listActiveAdjustmentsBySoldier({
    period: targetPeriod,
    soldierIds: [normalizedSoldierId]
  });

  const NON_SCHEMA_FIELDS = ['soldier_id', 'period', 'branch', '_meta'];
  const stripNonSchema = (obj) => {
    const cleaned = { ...obj };
    NON_SCHEMA_FIELDS.forEach((f) => delete cleaned[f]);
    return cleaned;
  };

  const [allDutySchedules, completedResults] = await Promise.all([
    prisma.dutySchedule.findMany({
      where: { date: { startsWith: targetPeriod }, soldier_id: normalizedSoldierId },
      select: {
        duty_id: true,
        soldier_id: true,
        date: true,
        type: true
      }
    }),
    prisma.dutyResult.findMany({
      where: { date: { startsWith: targetPeriod }, soldier_id: normalizedSoldierId, status: 'HOAN_THANH' },
      select: {
        duty_id: true,
        soldier_id: true,
        date: true
      }
    })
  ]);

  const scheduleByDutyId = new Map(allDutySchedules.map((item) => [item.duty_id, item]));
  const scheduleBySoldierDate = new Map(
    allDutySchedules.map((item) => [`${item.soldier_id}::${item.date}`, item])
  );

  const dutySummary = { completedDutyDays: 0, completedByType: {} };
  for (const result of completedResults) {
    const matchedSchedule = scheduleByDutyId.get(result.duty_id)
      || scheduleBySoldierDate.get(`${result.soldier_id}::${result.date}`);
    if (!matchedSchedule) continue;
    dutySummary.completedDutyDays += 1;
    const typeKey = matchedSchedule.type || 'UNKNOWN';
    dutySummary.completedByType[typeKey] = (dutySummary.completedByType[typeKey] || 0) + 1;
  }

  const adjustments = (adjustmentMap.get(normalizedSoldierId) || []).map((item) => ({
    ...item,
    amount_resolved: resolveAdjustmentAmount(item, Math.round((HE_SO_QUAN_HAM[soldier.rank] || 3.0) * resolvedConfig.luong_co_so))
  }));
  await persistResolvedAdjustmentAmounts(adjustments, Math.round((HE_SO_QUAN_HAM[soldier.rank] || 3.0) * resolvedConfig.luong_co_so));

  const payload = buildPayrollLine(
    soldier,
    targetPeriod,
    dutySummary,
    resolvedConfig,
    adjustments
  );
  const metadata = {
    ...(existingRecord?.metadata || {}),
    last_synced_by: actor?.full_name || actor?.user_id || 'system',
    last_synced_at: syncStamp,
    payroll_config: resolvedConfig,
    salary_detail: payload._meta
  };

  let action = 'updated';
  if (existingRecord) {
    await prisma.payrollRecord.update({
      where: { payroll_id: existingRecord.payroll_id },
      data: { ...stripNonSchema(payload), metadata }
    });
  } else {
    action = 'inserted';
    const { branch: _b, soldier_id: sid, _meta: _m, ...createPayload } = payload;
    await prisma.payrollRecord.create({
      data: {
        payroll_id: uuid(),
        ...createPayload,
        metadata,
        soldier: { connect: { soldier_id: sid } }
      }
    });
  }

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.sync.soldier',
    target: normalizedSoldierId,
    detail: `Tính lương quân nhân ${soldier.full_name} kỳ ${targetPeriod}`,
    metadata: { period: targetPeriod, soldierId: normalizedSoldierId, action, payrollConfig: resolvedConfig }
  });

  return { period: targetPeriod, soldierId: normalizedSoldierId, action };
}

async function listPayrolls({ period, actor, autoSync = true }) {
  const targetPeriod = normalizePeriod(period);
  let records = await prisma.payrollRecord.findMany({
    where: { period: targetPeriod },
    orderBy: { soldier_name: 'asc' },
    include: { soldier: { select: { work_email: true, branch: true } } }
  });

  // Auto-sync: run when NO records exist OR when there are new soldiers
  // without payroll records for this period
  if (autoSync) {
    const activeSoldierCount = await prisma.soldier.count({
      where: { status: { not: 'discharged' } }
    });
    if (!records.length || records.length < activeSoldierCount) {
      await syncPayrolls({ period: targetPeriod, actor });
      records = await prisma.payrollRecord.findMany({
        where: { period: targetPeriod },
        orderBy: { soldier_name: 'asc' },
        include: { soldier: { select: { work_email: true, branch: true } } }
      });
    }
  }

  const normalizedRecords = records.map((record) => {
    const meta = record.metadata?.salary_detail || {};
    const cfg = meta.config || record.metadata?.payroll_config || DEFAULT_PAYROLL_CONFIG;
    return {
      ...record,
      full_name: record.soldier_name,
      work_email: record.soldier?.work_email || null,
      branch: record.soldier?.branch || 'Chưa cập nhật',
      // Military salary breakdown for frontend
      he_so: meta.he_so || 3.00,
      luong_co_so: meta.luong_co_so || LUONG_CO_SO,
      truc_days: meta.truc_days || record.days_worked || 0,
      truc_allowance: meta.truc_allowance || (record.days_worked * PHU_CAP_TRUC_SSCD) || 0,
      completed_duty_days: meta.completed_duty_days || record.days_worked || 0,
      completed_by_type: meta.completed_by_type || {},
      task_allowance_breakdown: meta.task_allowance_breakdown || [],
      payroll_adjustments: meta.payroll_adjustments || [],
      payroll_adjustment_bonus: meta.payroll_adjustment_bonus || 0,
      payroll_adjustment_deduction: meta.payroll_adjustment_deduction || 0,
      tham_nien_years: meta.tham_nien_years || 0,
      tham_nien_rate: meta.tham_nien_rate || 0,
      tham_nien_allowance: meta.tham_nien_allowance || record.overtime_hours || 0,
      nhiem_vu_allowance: meta.nhiem_vu_allowance || record.readiness_bonus || 0,
      bhxh: meta.bhxh || Math.round(record.base_salary * (cfg.ty_le_bhxh || TY_LE_BHXH)),
      bhyt: meta.bhyt || Math.round(record.base_salary * (cfg.ty_le_bhyt || TY_LE_BHYT)),
      payroll_config: cfg
    };
  });

  return {
    period: targetPeriod,
    summary: summarize(records),
    records: normalizedRecords
  };
}

async function sendPayslip(payrollId, actor, overrideEmail) {
  try {
    const systemSettings = await getSystemSettings();
    if (systemSettings?.notifications?.emailNotifications === false) {
      const blocked = new Error('Gui email phieu dai ngo dang tat trong Cai dat he thong.');
      blocked.status = 409;
      blocked.code = 'EMAIL_NOTIFICATIONS_DISABLED';
      throw blocked;
    }

    // 1. Fetch payroll record + soldier relation to get email
    const existing = await prisma.payrollRecord.findUnique({
      where: { payroll_id: payrollId },
      include: { soldier: { select: { work_email: true, full_name: true, service_number: true, rank: true, unit: true, position: true } } }
    });
    if (!existing) {
      const notFound = new Error('Không tìm thấy phiếu đãi ngộ');
      notFound.status = 404;
      throw notFound;
    }

    // 2. Determine recipient email
    const recipientEmail = overrideEmail || existing.soldier?.work_email || null;
    if (!recipientEmail) {
      const noEmail = new Error(
        `Quân nhân ${existing.soldier_name || ''} chưa có email. Vui lòng cập nhật email trước khi gửi phiếu.`
      );
      noEmail.status = 400;
      throw noEmail;
    }

    // 3. Build record data for template
    const salaryMeta = existing.metadata?.salary_detail || {};
    const recordData = {
      payroll_id: existing.payroll_id,
      soldier_name: existing.soldier_name,
      full_name: existing.soldier?.full_name || existing.soldier_name,
      service_number: existing.soldier?.service_number || existing.soldier_id?.slice(-6),
      rank: existing.soldier?.rank || existing.rank || '---',
      unit: existing.soldier?.unit || existing.unit || '---',
      position: existing.soldier?.position || existing.position || '---',
      base_salary: existing.base_salary,
      position_allowance: existing.position_allowance,
      readiness_bonus: existing.readiness_bonus,
      total_salary: existing.total_salary,
      deductions: existing.deductions,
      net_salary: existing.net_salary,
      days_worked: existing.days_worked,
      overtime_hours: existing.overtime_hours,
      service_days: existing.service_days,
      bhxh: salaryMeta.bhxh,
      bhyt: salaryMeta.bhyt,
      tham_nien_allowance: salaryMeta.tham_nien_allowance,
      truc_allowance: salaryMeta.truc_allowance
    };

    // 4. Send real email
    const emailResult = await sendPayslipEmail({
      record: recordData,
      recipientEmail,
      period: existing.period
    });

    // 5. Update DB: mark as sent
    const now = new Date();
    const metadata = {
      ...(existing.metadata || {}),
      last_sent_by: actor?.full_name || actor?.user_id || 'system',
      last_sent_at: now.toISOString(),
      email_sent_to: recipientEmail,
      email_message_id: emailResult.messageId
    };
    const record = await prisma.payrollRecord.update({
      where: { payroll_id: payrollId },
      data: { sent_at: now, metadata }
    });

    // 6. Audit log
    await recordAudit({
      actorId: actor?.user_id,
      actorRole: actor?.role,
      action: 'payroll.send',
      target: payrollId,
      detail: `Gửi phiếu đãi ngộ cho ${record.soldier_name} đến ${recipientEmail}`,
      metadata: { period: record.period, recipientEmail, messageId: emailResult.messageId }
    });

    return { ...record, emailSentTo: recipientEmail, emailMessageId: emailResult.messageId };
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy phiếu đãi ngộ');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function approvePeriod({ period, actor }) {
  const targetPeriod = normalizePeriod(period);
  const now = new Date();
  // Only approve records that are in "pending" status (chờ duyệt)
  const result = await prisma.payrollRecord.updateMany({
    where: { period: targetPeriod, status: 'pending' },
    data: { status: 'approved', approved_at: now }
  });
  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.approve',
    detail: `Duyệt bảng lương kỳ ${targetPeriod}`,
    metadata: { period: targetPeriod, affected: result.count }
  });
  return { period: targetPeriod, affected: result.count };
}

const VALID_STATUSES = new Set(['not_calculated', 'pending', 'approved', 'sent', 'paid', 'on-hold']);

async function updateStatus(payrollId, status, actor) {
  if (!VALID_STATUSES.has(status)) {
    const error = new Error('Trạng thái bảng lương không hợp lệ');
    error.status = 400;
    throw error;
  }
  try {
    const now = new Date();
    const data = { status };
    if (status === 'approved') data.approved_at = now;
    if (status === 'sent') data.sent_at = now;
    if (status === 'paid') data.approved_at = data.approved_at || now;
    const record = await prisma.payrollRecord.update({
      where: { payroll_id: payrollId },
      data
    });
    await recordAudit({
      actorId: actor?.user_id,
      actorRole: actor?.role,
      action: 'payroll.status.update',
      target: payrollId,
      detail: `Cập nhật trạng thái phiếu đãi ngộ sang ${status}`
    });
    return record;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy phiếu đãi ngộ');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

// ─── Map duty type to attendance category ───
const DUTY_TYPE_MAP = {
  'TRUC_DOAN': 'ready',
  'TRUC_BAN': 'ready',
  'NHIEM_VU_DAC_BIET': 'mission',
  'HUAN_LUYEN': 'training',
  'CONG_TAC': 'mission',
  // Legacy / training-schedule compat
  'Trực SSCĐ': 'ready',
  'trực sscđ': 'ready',
  'ready': 'ready',
  'sscđ': 'ready',
  'trực': 'ready',
  'Huấn luyện': 'training',
  'huấn luyện': 'training',
  'training': 'training',
  'Công tác': 'mission',
  'công tác': 'mission',
  'mission': 'mission',
  'Nghỉ phép': 'leave',
  'nghỉ phép': 'leave',
  'leave': 'leave'
};
const TYPE_LABEL = { ready: 'Trực SSCĐ', training: 'Huấn luyện', mission: 'Công tác', leave: 'Nghỉ phép', transfer: 'Điều động' };

async function getAttendance({ soldierId, period }) {
  const targetPeriod = normalizePeriod(period);
  const [year, month] = targetPeriod.split('-').map(Number);
  const totalDays = new Date(year, month, 0).getDate();

  const from = `${targetPeriod}-01`;
  const to = `${targetPeriod}-${String(totalDays).padStart(2, '0')}`;

  // Query real duty schedules (not training schedules) for this soldier in this month
  const schedules = await prisma.dutySchedule.findMany({
    where: {
      soldier_id: soldierId,
      date: { gte: from, lte: to }
    },
    include: { result: true },
    orderBy: { date: 'asc' }
  });

  // Build map: day -> duty schedule record
  const scheduleMap = new Map();
  for (const s of schedules) {
    const dateStr = s.date.slice(0, 10);
    const day = Number(dateStr.split('-')[2]);
    scheduleMap.set(day, s);
  }

  // Generate calendar for each day
  const calendar = Array.from({ length: totalDays }, (_, idx) => {
    const day = idx + 1;
    const schedule = scheduleMap.get(day);
    if (schedule) {
      const key = DUTY_TYPE_MAP[schedule.type] || DUTY_TYPE_MAP[(schedule.type || '').toLowerCase()] || 'ready';
      return {
        day,
        key,
        label: TYPE_LABEL[key] || schedule.type,
        real: true,
        duty_id: schedule.duty_id,
        type: schedule.type,
        shift: schedule.shift,
        status: schedule.result?.status || 'SCHEDULED'
      };
    }
    // No duty data for this day — placeholder
    return { day, key: null, label: null, real: false };
  });

  // Stats: count real scheduled days by type
  const stats = { ready: 0, training: 0, mission: 0, leave: 0 };
  calendar.forEach((d) => { if (d.real && d.key) stats[d.key] = (stats[d.key] || 0) + 1; });

  return {
    soldierId,
    period: targetPeriod,
    totalDays,
    scheduledDays: schedules.length,
    stats,
    calendar
  };
}

// ─── Save timeline edits to duty_schedules ───
// Receives: { soldierId, period, calendar: [{ day, key, label }] }
// Maps key → duty type, creates/updates/deletes duty_schedules accordingly
const TIMELINE_TO_DUTY_TYPE = {
  ready: 'TRUC_BAN',
  training: 'HUAN_LUYEN',
  mission: 'CONG_TAC',
  leave: 'NGHI_PHEP',
  transfer: 'DIEU_DONG'
};

async function saveTimeline({ soldierId, period, calendar, actor }) {
  const targetPeriod = normalizePeriod(period);
  const [year, month] = targetPeriod.split('-').map(Number);
  const totalDays = new Date(year, month, 0).getDate();
  const from = `${targetPeriod}-01`;
  const to = `${targetPeriod}-${String(totalDays).padStart(2, '0')}`;

  // Fetch soldier info for creating schedule records
  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: soldierId } });
  if (!soldier) throw new Error('Không tìm thấy quân nhân');

  // Fetch existing duty schedules for this soldier in this period
  const existing = await prisma.dutySchedule.findMany({
    where: { soldier_id: soldierId, date: { gte: from, lte: to } }
  });
  const existingMap = new Map();
  for (const e of existing) {
    const day = Number(e.date.split('-')[2]);
    existingMap.set(day, e);
  }

  let created = 0, updated = 0, deleted = 0;

  for (const entry of calendar) {
    const day = entry.day;
    if (day < 1 || day > totalDays) continue;
    const dateStr = `${targetPeriod}-${String(day).padStart(2, '0')}`;
    const existingRecord = existingMap.get(day);
    const dutyType = TIMELINE_TO_DUTY_TYPE[entry.key] || null;

    if (!dutyType || !entry.key) {
      // If key is null or unrecognized, delete existing record if any
      if (existingRecord) {
        await prisma.dutyResult.deleteMany({ where: { duty_id: existingRecord.duty_id } });
        await prisma.dutySchedule.delete({ where: { duty_id: existingRecord.duty_id } });
        deleted++;
      }
      continue;
    }

    if (existingRecord) {
      // Update type if changed
      if (existingRecord.type !== dutyType) {
        await prisma.dutySchedule.update({
          where: { duty_id: existingRecord.duty_id },
          data: { type: dutyType }
        });
        updated++;
      }
    } else {
      // Create new duty schedule
      await prisma.dutySchedule.create({
        data: {
          soldier_id: soldierId,
          soldier_name: soldier.full_name,
          rank: soldier.rank || '',
          unit: soldier.unit || '',
          position: soldier.position || '',
          date: dateStr,
          type: dutyType,
          shift: 'Sáng',
          note: 'Từ lịch trực payroll'
        }
      });
      created++;
    }
    existingMap.delete(day);
  }

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'payroll.timeline.save',
    detail: `Lưu lịch trực tháng ${targetPeriod} cho ${soldier.full_name}`,
    metadata: { period: targetPeriod, soldierId, created, updated, deleted }
  });

  return { period: targetPeriod, soldierId, created, updated, deleted };
}

async function listPayrollAdjustments({ period, soldierId, status, sourceType }) {
  return listAdjustments({ period, soldierId, status, sourceType });
}

async function createPayrollAdjustment({ payload, actor }) {
  return createManualAdjustment(payload, actor);
}

async function updatePayrollAdjustment({ adjustmentId, payload, actor }) {
  return updateManualAdjustment(adjustmentId, payload, actor);
}

async function deletePayrollAdjustment({ adjustmentId, actor }) {
  return removeManualAdjustment(adjustmentId, actor);
}

async function setPayrollAdjustmentStatus({ adjustmentId, status, actor, metadata = {} }) {
  return updateAdjustmentStatus(adjustmentId, status, actor, metadata);
}

async function recomputePayrollAdjustments({ period, soldierId, actor }) {
  return recomputeAdjustmentsFromSources({ period, soldierId, actor });
}

module.exports = {
  listPayrolls,
  syncPayrolls,
  syncPayrollForSoldier,
  sendPayslip,
  approvePeriod,
  updateStatus,
  getAttendance,
  saveTimeline,
  listPayrollAdjustments,
  createPayrollAdjustment,
  updatePayrollAdjustment,
  deletePayrollAdjustment,
  setPayrollAdjustmentStatus,
  recomputePayrollAdjustments,
  _resolveAdjustmentAmount: resolveAdjustmentAmount
};
