const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const MISSION_TYPES = new Set(['CONG_TAC', 'NHIEM_VU_DAC_BIET']);
const PERSONNEL_STATE_KEYS = {
  CO_MAT: 'co_mat',
  VANG_MAT: 'vang_mat',
  NGHI_PHEP: 'nghi_phep',
  DI_HOC: 'di_hoc',
  DI_VIEN: 'di_vien',
  DIEU_TRI_QUAN_Y: 'dieu_tri_quan_y',
  LAM_NHIEM_VU: 'lam_nhiem_vu',
  TRANH_THU: 'tranh_thu'
};

const PERSONNEL_STATE_LABELS = {
  [PERSONNEL_STATE_KEYS.CO_MAT]: 'Có mặt',
  [PERSONNEL_STATE_KEYS.VANG_MAT]: 'Vắng mặt',
  [PERSONNEL_STATE_KEYS.NGHI_PHEP]: 'Nghỉ phép',
  [PERSONNEL_STATE_KEYS.DI_HOC]: 'Đi học',
  [PERSONNEL_STATE_KEYS.DI_VIEN]: 'Đi viện',
  [PERSONNEL_STATE_KEYS.DIEU_TRI_QUAN_Y]: 'Điều trị quân y',
  [PERSONNEL_STATE_KEYS.LAM_NHIEM_VU]: 'Làm nhiệm vụ',
  [PERSONNEL_STATE_KEYS.TRANH_THU]: 'Tranh thủ'
};

const AVAILABLE_STATE_SET = new Set([
  PERSONNEL_STATE_KEYS.CO_MAT,
  PERSONNEL_STATE_KEYS.LAM_NHIEM_VU
]);

const DUTY_TYPE_STATE_MAP = {
  HUAN_LUYEN: PERSONNEL_STATE_KEYS.DI_HOC,
  TRANH_THU: PERSONNEL_STATE_KEYS.TRANH_THU,
  CONG_TAC: PERSONNEL_STATE_KEYS.LAM_NHIEM_VU,
  NHIEM_VU_DAC_BIET: PERSONNEL_STATE_KEYS.LAM_NHIEM_VU
};

const STATE_PRIORITY = {
  [PERSONNEL_STATE_KEYS.DIEU_TRI_QUAN_Y]: 80,
  [PERSONNEL_STATE_KEYS.DI_VIEN]: 75,
  [PERSONNEL_STATE_KEYS.NGHI_PHEP]: 70,
  [PERSONNEL_STATE_KEYS.DI_HOC]: 65,
  [PERSONNEL_STATE_KEYS.TRANH_THU]: 60,
  [PERSONNEL_STATE_KEYS.VANG_MAT]: 55,
  [PERSONNEL_STATE_KEYS.LAM_NHIEM_VU]: 45,
  [PERSONNEL_STATE_KEYS.CO_MAT]: 40
};

function toDateOnly(value) {
  if (!value) return new Date().toISOString().split('T')[0];
  return String(value).slice(0, 10);
}

function toMonthOnly(value) {
  return toDateOnly(value).slice(0, 7);
}

function toSeverity(readiness) {
  if (readiness < 65) return 'danger';
  if (readiness < 80) return 'warning';
  return 'success';
}

function toUnitStatus(readiness) {
  if (readiness < 65) return 'Critical';
  if (readiness < 80) return 'Warning';
  return 'Good';
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

function inferStateFromText(rawText) {
  const text = normalizeText(rawText);
  if (!text) return null;
  if (text.includes('quân y') || text.includes('dieu tri') || text.includes('điều trị')) return PERSONNEL_STATE_KEYS.DIEU_TRI_QUAN_Y;
  if (text.includes('đi viện') || text.includes('benh vien') || text.includes('bệnh viện')) return PERSONNEL_STATE_KEYS.DI_VIEN;
  if (text.includes('nghỉ') || text.includes('nghi phep') || text.includes('leave')) return PERSONNEL_STATE_KEYS.NGHI_PHEP;
  if (text.includes('đi học') || text.includes('hoc tap') || text.includes('học tập')) return PERSONNEL_STATE_KEYS.DI_HOC;
  if (text.includes('tranh thủ') || text.includes('tranh thu')) return PERSONNEL_STATE_KEYS.TRANH_THU;
  if (text.includes('nhiệm vụ') || text.includes('nhiem vu') || text.includes('công tác') || text.includes('cong tac')) return PERSONNEL_STATE_KEYS.LAM_NHIEM_VU;
  if (text.includes('vắng') || text.includes('vang') || text.includes('absent')) return PERSONNEL_STATE_KEYS.VANG_MAT;
  if (text.includes('active') || text.includes('đang') || text.includes('training') || text.includes('reserve')) return PERSONNEL_STATE_KEYS.CO_MAT;
  return null;
}

function buildInitialPersonnelState() {
  return {
    [PERSONNEL_STATE_KEYS.CO_MAT]: 0,
    [PERSONNEL_STATE_KEYS.VANG_MAT]: 0,
    [PERSONNEL_STATE_KEYS.NGHI_PHEP]: 0,
    [PERSONNEL_STATE_KEYS.DI_HOC]: 0,
    [PERSONNEL_STATE_KEYS.DI_VIEN]: 0,
    [PERSONNEL_STATE_KEYS.DIEU_TRI_QUAN_Y]: 0,
    [PERSONNEL_STATE_KEYS.LAM_NHIEM_VU]: 0,
    [PERSONNEL_STATE_KEYS.TRANH_THU]: 0
  };
}

function scoreHealthClass(value) {
  const normalized = String(value || '').trim();
  const map = { '1': 100, '2': 92, '3': 82, '4': 66, '5': 48, '6': 34 };
  if (map[normalized] != null) return map[normalized];
  return null;
}

function scoreReadinessLevel(value) {
  const normalized = String(value || '').trim().toUpperCase();
  if (normalized === 'A') return 95;
  if (normalized === 'B') return 78;
  if (normalized === 'C') return 60;
  return 72;
}

function average(values, fallback = 0) {
  const normalized = (values || []).filter((item) => Number.isFinite(item));
  if (!normalized.length) return fallback;
  return normalized.reduce((sum, item) => sum + item, 0) / normalized.length;
}

function toStateLabelMap(stateCounts) {
  return Object.fromEntries(
    Object.entries(stateCounts).map(([key, value]) => [PERSONNEL_STATE_LABELS[key] || key, value || 0])
  );
}

function deduceSoldierState({ soldier, duty, dutyResult }) {
  const dutyType = String(duty?.type || '').toUpperCase();
  const resultStatus = String(dutyResult?.status || '').toUpperCase();

  if (resultStatus === 'NGHI_PHEP') return PERSONNEL_STATE_KEYS.NGHI_PHEP;
  if (resultStatus === 'DOI_CA') return PERSONNEL_STATE_KEYS.CO_MAT;

  const freeText = `${duty?.note || ''} ${dutyResult?.note || ''} ${soldier?.status || ''}`;
  const inferred = inferStateFromText(freeText);

  // Result status must take precedence to avoid classifying a "VANG" soldier as "DI_HOC" by duty type.
  if (resultStatus === 'VANG') {
    return inferred || PERSONNEL_STATE_KEYS.VANG_MAT;
  }

  if (DUTY_TYPE_STATE_MAP[dutyType]) {
    return DUTY_TYPE_STATE_MAP[dutyType];
  }

  if (resultStatus === 'HOAN_THANH' || resultStatus === 'SCHEDULED' || resultStatus === 'DOI_CA') {
    return MISSION_TYPES.has(dutyType) ? PERSONNEL_STATE_KEYS.LAM_NHIEM_VU : PERSONNEL_STATE_KEYS.CO_MAT;
  }

  if (inferred) return inferred;

  return PERSONNEL_STATE_KEYS.CO_MAT;
}

function deduceSoldierStateFromDuties({ soldier, duties }) {
  const rows = Array.isArray(duties) ? duties : [];
  if (!rows.length) {
    return inferStateFromText(soldier?.status) || PERSONNEL_STATE_KEYS.CO_MAT;
  }

  // If a soldier has multiple assignments in one day, pick the most restrictive state.
  return rows.reduce((selected, duty) => {
    const currentState = deduceSoldierState({ soldier, duty, dutyResult: duty?.result });
    if (!selected) return currentState;
    return (STATE_PRIORITY[currentState] || 0) > (STATE_PRIORITY[selected] || 0)
      ? currentState
      : selected;
  }, null) || PERSONNEL_STATE_KEYS.CO_MAT;
}

async function queryBase(date, unit) {
  const whereSoldier = unit ? { unit } : {};
  const soldiers = await prisma.soldier.findMany({
    where: whereSoldier,
    select: {
      soldier_id: true,
      full_name: true,
      unit: true,
      health_classification: true,
      status: true,
      readiness_level: true
    }
  });

  const dutyWhere = {
    date,
    ...(unit ? { unit } : {})
  };

  const duties = await prisma.dutySchedule.findMany({
    where: dutyWhere,
    include: { result: true }
  });

  return { soldiers, duties };
}

async function getSummary({ date, unit, readinessThreshold = 75 }) {
  const targetDate = toDateOnly(date);
  const month = toMonthOnly(targetDate);
  const monthStart = `${month}-01`;
  const { soldiers, duties } = await queryBase(targetDate, unit);

  const soldierIds = soldiers.map((item) => item.soldier_id);
  const unitNames = Array.from(new Set(soldiers.map((item) => item.unit).filter(Boolean)));

  const trainingFromDate = monthStart;

  const [fitnessRows, recentTrainingResults, unitEquipment] = await Promise.all([
    soldierIds.length
      ? prisma.fitnessRecord.findMany({
          where: { soldier_id: { in: soldierIds } },
          orderBy: { created_at: 'desc' },
          select: { soldier_id: true, bmi: true, level: true, readiness_tag: true }
        })
      : [],
    soldierIds.length
      ? prisma.trainingResult.findMany({
          where: {
            soldier_id: { in: soldierIds },
            session: { date: { gte: trainingFromDate, lte: targetDate } }
          },
          select: {
            soldier_id: true,
            total_score: true,
            present: true,
            session: { select: { training_type: true, date: true } }
          }
        })
      : [],
    unitNames.length
      ? prisma.equipment.findMany({
          where: { unit: { in: unitNames } },
          select: {
            equipment_id: true,
            unit: true,
            status: true,
            condition_score: true,
            next_maintenance_due: true
          }
        })
      : []
  ]);

  const totalPersonnel = soldiers.length;
  const stateCounts = buildInitialPersonnelState();
  const dutyBySoldier = new Map();
  duties.forEach((duty) => {
    if (!dutyBySoldier.has(duty.soldier_id)) dutyBySoldier.set(duty.soldier_id, []);
    dutyBySoldier.get(duty.soldier_id).push(duty);
  });

  const fitnessBySoldier = new Map();
  fitnessRows.forEach((row) => {
    if (!row.soldier_id || fitnessBySoldier.has(row.soldier_id)) return;
    fitnessBySoldier.set(row.soldier_id, row);
  });

  const trainingBySoldier = recentTrainingResults.reduce((acc, row) => {
    if (!acc[row.soldier_id]) {
      acc[row.soldier_id] = {
        scores: [],
        presentCount: 0,
        absentCount: 0,
        tacticalCount: 0,
        technicalCount: 0,
        sessions: 0
      };
    }
    const entry = acc[row.soldier_id];
    entry.sessions += 1;
    if (Number.isFinite(Number(row.total_score))) entry.scores.push(Number(row.total_score));
    if (row.present === false) entry.absentCount += 1;
    else entry.presentCount += 1;
    const type = normalizeText(row.session?.training_type);
    if (type.includes('tactical') || type.includes('chien thuat')) entry.tacticalCount += 1;
    if (type.includes('technical') || type.includes('ky thuat') || type.includes('weapons')) entry.technicalCount += 1;
    return acc;
  }, {});

  const equipmentByUnit = unitEquipment.reduce((acc, item) => {
    const key = item.unit || 'N/A';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const soldierReadinessRows = [];

  soldiers.forEach((soldier) => {
    const relatedDuties = dutyBySoldier.get(soldier.soldier_id) || [];
    const state = deduceSoldierStateFromDuties({ soldier, duties: relatedDuties });
    stateCounts[state] = (stateCounts[state] || 0) + 1;

    const healthClassScore = scoreHealthClass(soldier.health_classification);
    const fitness = fitnessBySoldier.get(soldier.soldier_id);
    const bmi = Number(fitness?.bmi);
    const bmiScore = Number.isFinite(bmi)
      ? (bmi >= 18.5 && bmi <= 24.9 ? 92 : bmi >= 17.0 && bmi <= 27.0 ? 76 : 58)
      : null;
    const healthScore = average([healthClassScore, bmiScore, scoreReadinessLevel(fitness?.readiness_tag)], scoreReadinessLevel(soldier.readiness_level));

    const training = trainingBySoldier[soldier.soldier_id] || null;
    const hasIndividualTrainingData = Boolean(training && training.sessions > 0);
    const trainingScore = hasIndividualTrainingData
      ? average([
          average(training.scores, 0),
          training.sessions > 0 ? (training.presentCount / training.sessions) * 100 : 0,
          scoreReadinessLevel(soldier.readiness_level)
        ], 68)
      : null;

    const missionScore = state === PERSONNEL_STATE_KEYS.LAM_NHIEM_VU
      ? 90
      : state === PERSONNEL_STATE_KEYS.CO_MAT
        ? 82
        : 56;

    const unitEquipments = equipmentByUnit[soldier.unit || 'N/A'] || [];
    const equipmentReadiness = unitEquipments.length
      ? average(unitEquipments.map((item) => {
          const condition = Number.isFinite(Number(item.condition_score)) ? Number(item.condition_score) : 72;
          const overduePenalty = item.next_maintenance_due && item.next_maintenance_due < targetDate ? 18 : 0;
          return Math.max(20, condition - overduePenalty);
        }), 72)
      : 70;

    const finalScore = Math.round(
      hasIndividualTrainingData
        ? ((0.35 * (state === PERSONNEL_STATE_KEYS.CO_MAT || state === PERSONNEL_STATE_KEYS.LAM_NHIEM_VU ? 100 : 45))
          + (0.2 * healthScore)
          + (0.2 * trainingScore)
          + (0.15 * missionScore)
          + (0.1 * equipmentReadiness))
        : ((0.4 * (state === PERSONNEL_STATE_KEYS.CO_MAT || state === PERSONNEL_STATE_KEYS.LAM_NHIEM_VU ? 100 : 45))
          + (0.25 * healthScore)
          + (0.2 * missionScore)
          + (0.15 * equipmentReadiness))
    );

    const reasons = [];
    if (healthScore < 70) reasons.push('Sức khỏe chưa đạt ngưỡng SSCĐ');
    if (hasIndividualTrainingData && trainingScore < 70) reasons.push('Kết quả huấn luyện còn thấp');
    if (equipmentReadiness < 65) reasons.push('Trang bị kỹ thuật của đơn vị ảnh hưởng nhiệm vụ');
    if (state !== PERSONNEL_STATE_KEYS.CO_MAT && state !== PERSONNEL_STATE_KEYS.LAM_NHIEM_VU) {
      reasons.push(`Trạng thái quân số: ${PERSONNEL_STATE_LABELS[state]}`);
    }

    soldierReadinessRows.push({
      soldier_id: soldier.soldier_id,
      full_name: soldier.full_name,
      unit: soldier.unit,
      state,
      finalScore,
      healthScore: Math.round(healthScore),
      trainingScore: Number.isFinite(trainingScore) ? Math.round(trainingScore) : null,
      equipmentReadiness: Math.round(equipmentReadiness),
      reasons
    });
  });

  const availableSet = new Set(
    soldierReadinessRows
      .filter((item) => AVAILABLE_STATE_SET.has(item.state))
      .map((item) => item.soldier_id)
  );

  const byUnit = soldierReadinessRows.reduce((acc, item) => {
    const unitKey = item.unit || 'Đơn vị chưa xác định';
    if (!acc[unitKey]) {
      acc[unitKey] = {
        unitName: unitKey,
        totalPersonnel: 0,
        available: 0,
        missing: 0,
        onLeave: 0,
        totalHealthScore: 0,
        totalTrainingScore: 0,
        trainingSampleCount: 0,
        totalEquipmentScore: 0,
        attentionCount: 0,
        qualityForceIndex: 0,
        combatReadiness: 0,
        readiness: 0,
        status: 'Good'
      };
    }
    const row = acc[unitKey];
    row.totalPersonnel += 1;
    if (AVAILABLE_STATE_SET.has(item.state)) row.available += 1;
    if (item.state === PERSONNEL_STATE_KEYS.NGHI_PHEP) row.onLeave += 1;
    row.totalHealthScore += item.healthScore || 0;
    if (Number.isFinite(item.trainingScore)) {
      row.totalTrainingScore += item.trainingScore;
      row.trainingSampleCount += 1;
    }
    row.totalEquipmentScore += item.equipmentReadiness || 0;
    if ((item.finalScore || 0) < 70 || (item.reasons || []).length > 0) {
      row.attentionCount += 1;
    }
    return acc;
  }, {});

  const unitBreakdown = Object.values(byUnit)
    .map((row) => {
      const total = row.totalPersonnel || 0;
      const readiness = total > 0 ? Math.round((row.available / total) * 100) : 0;
      const healthAvg = total > 0 ? Math.round(row.totalHealthScore / total) : 0;
      const trainingAvg = row.trainingSampleCount > 0
        ? Math.round(row.totalTrainingScore / row.trainingSampleCount)
        : null;
      const equipmentAvg = total > 0 ? Math.round(row.totalEquipmentScore / total) : 0;
      const qualityForceIndex = Math.round(
        trainingAvg == null
          ? ((0.6 * healthAvg) + (0.4 * equipmentAvg))
          : ((0.4 * healthAvg) + (0.4 * trainingAvg) + (0.2 * equipmentAvg))
      );
      const combatReadiness = Math.round((0.5 * readiness) + (0.5 * qualityForceIndex));
      return {
        ...row,
        missing: Math.max(0, total - row.available),
        trainingDataCount: row.trainingSampleCount,
        qualityForceIndex,
        combatReadiness,
        readiness,
        status: toUnitStatus(readiness)
      };
    })
    .sort((a, b) => a.readiness - b.readiness);

  const available = availableSet.size;
  const missing = Math.max(0, totalPersonnel - available);
  const onLeave = stateCounts[PERSONNEL_STATE_KEYS.NGHI_PHEP] || 0;

  const personnelReadiness = totalPersonnel > 0 ? Math.round((available / totalPersonnel) * 100) : 0;
  const healthReadiness = Math.round(average(soldierReadinessRows.map((item) => item.healthScore), 0));
  const trainingScores = soldierReadinessRows
    .map((item) => item.trainingScore)
    .filter((score) => Number.isFinite(score));
  const hasTrainingData = trainingScores.length > 0;
  const trainingReadiness = hasTrainingData
    ? Math.round(average(trainingScores, 0))
    : null;
  const equipmentReadiness = Math.round(average(soldierReadinessRows.map((item) => item.equipmentReadiness), 0));
  const missionReadiness = Math.round(average(soldierReadinessRows.map((item) => (item.state === PERSONNEL_STATE_KEYS.LAM_NHIEM_VU || item.state === PERSONNEL_STATE_KEYS.CO_MAT) ? 90 : 55), 0));

  const readiness = Math.round(
    hasTrainingData
      ? ((0.35 * personnelReadiness)
        + (0.2 * healthReadiness)
        + (0.2 * trainingReadiness)
        + (0.15 * missionReadiness)
        + (0.1 * equipmentReadiness))
      : ((0.4 * personnelReadiness)
        + (0.25 * healthReadiness)
        + (0.2 * missionReadiness)
        + (0.15 * equipmentReadiness))
  );

  const unitsAtRisk = unitBreakdown.filter((row) => row.readiness < readinessThreshold).length;

  const activeMissions = duties.filter((duty) => {
    if (!MISSION_TYPES.has(duty.type)) return false;
    const status = duty.result?.status || 'SCHEDULED';
    return status !== 'VANG' && status !== 'NGHI_PHEP';
  }).length;

  const personnelNeedingAttention = soldierReadinessRows
    .filter((item) => item.finalScore < 70 || item.reasons.length > 0)
    .sort((a, b) => a.finalScore - b.finalScore)
    .slice(0, 12)
    .map((item) => ({
      soldierId: item.soldier_id,
      fullName: item.full_name,
      unit: item.unit,
      score: item.finalScore,
      reasons: item.reasons.slice(0, 3),
      actions: {
        viewProfile: `/admin/soldiers/soldiers?search=${encodeURIComponent(item.full_name)}`,
        handleByTraining: '/admin/training/results',
        handleByDuty: '/admin/soldiers/calendar?tab=duty'
      }
    }));

  const lowEquipmentByUnit = Object.entries(equipmentByUnit)
    .map(([unitName, rows]) => {
      const avgCondition = Math.round(average(rows.map((row) => Number.isFinite(Number(row.condition_score)) ? Number(row.condition_score) : 72), 72));
      const overdue = rows.filter((row) => row.next_maintenance_due && row.next_maintenance_due < targetDate).length;
      return { unitName, avgCondition, overdue, total: rows.length };
    })
    .filter((row) => row.avgCondition < 65 || row.overdue > 0)
    .sort((a, b) => a.avgCondition - b.avgCondition);

  return {
    date: targetDate,
    totalPersonnel,
    available,
    missing,
    onLeave,
    readiness,
    combatReadiness: readiness,
    personnelReadiness,
    healthReadiness,
    trainingReadiness,
    hasTrainingData,
    trainingDataCount: trainingScores.length,
    equipmentReadiness,
    missionReadiness,
    qualityForceIndex: Math.round(
      hasTrainingData
        ? ((0.4 * healthReadiness) + (0.4 * trainingReadiness) + (0.2 * equipmentReadiness))
        : ((0.6 * healthReadiness) + (0.4 * equipmentReadiness))
    ),
    unitsAtRisk,
    activeMissions,
    absenceBreakdown: toStateLabelMap(stateCounts),
    unitBreakdown,
    personnelNeedingAttention,
    equipmentImpact: {
      affectedUnits: lowEquipmentByUnit.length,
      overdueEquipment: lowEquipmentByUnit.reduce((sum, item) => sum + item.overdue, 0),
      lowConditionUnits: lowEquipmentByUnit.slice(0, 5)
    }
  };
}

async function getUnitStatus({ date, unit, precomputedSummary = null }) {
  const targetDate = toDateOnly(date);
  const summary = precomputedSummary || await getSummary({ date: targetDate, unit });
  const rows = Array.isArray(summary?.unitBreakdown) ? summary.unitBreakdown : [];

  return {
    date: targetDate,
    items: rows
  };
}

async function getAlerts({ date, unit, readinessThreshold = 75, precomputedSummary = null }) {
  const targetDate = toDateOnly(date);
  const summary = precomputedSummary || await getSummary({ date: targetDate, unit, readinessThreshold });
  const unitStatus = await getUnitStatus({ date: targetDate, unit, precomputedSummary: summary });
  const { duties } = await queryBase(targetDate, unit);

  const alerts = [];

  unitStatus.items.forEach((row) => {
    if (row.readiness < readinessThreshold) {
      alerts.push({
        severity: toSeverity(row.readiness),
        category: 'unit-readiness',
        title: `Đơn vị ${row.unitName} dưới ngưỡng sẵn sàng`,
        reason: `Mức sẵn sàng hiện tại ${row.readiness}% (ngưỡng ${readinessThreshold}%).`,
        action: 'Điều phối quân số tăng cường từ đơn vị dự phòng.',
        linkTarget: `/admin/soldiers/soldiers?unit=${encodeURIComponent(row.unitName)}`
      });
    }
  });

  const dutyByUnit = duties.reduce((acc, duty) => {
    if (!acc[duty.unit]) {
      acc[duty.unit] = { assigned: 0, absent: 0 };
    }
    const status = duty.result?.status || 'SCHEDULED';
    if (status === 'VANG') acc[duty.unit].absent += 1;
    else acc[duty.unit].assigned += 1;
    return acc;
  }, {});

  Object.entries(dutyByUnit).forEach(([unitName, data]) => {
    if (data.absent >= 2) {
      alerts.push({
        severity: 'danger',
        category: 'duty-shortage',
        title: `Thiếu quân trực tại ${unitName}`,
        reason: `Có ${data.absent} quân nhân vắng trong lịch trực hôm nay.`,
        action: 'Điều chỉnh lịch trực tại module Lịch tác chiến.',
        linkTarget: '/admin/soldiers/calendar?tab=duty'
      });
    }
  });

  const month = toMonthOnly(targetDate);
  const fromDate = `${month}-01`;

  const trainingStats = await prisma.trainingResult.groupBy({
    by: ['soldier_id'],
    _count: { result_id: true },
    where: {
      session: {
        date: { gte: fromDate, lte: targetDate }
      }
    }
  });
  const trainedSet = new Set(trainingStats.map((r) => r.soldier_id));
  const hasRecentTrainingData = trainingStats.length > 0;
  const activeSoldiers = await prisma.soldier.findMany({
    where: {
      ...(unit ? { unit } : {}),
      status: { in: ['active', 'training', 'reserve'] }
    },
    select: { soldier_id: true, unit: true }
  });

  const missingTrainingByUnit = activeSoldiers.reduce((acc, soldier) => {
    if (trainedSet.has(soldier.soldier_id)) return acc;
    const key = soldier.unit || 'Đơn vị chưa xác định';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  Object.entries(missingTrainingByUnit).forEach(([unitName, count]) => {
    if (hasRecentTrainingData && count > 0) {
      alerts.push({
        severity: count >= 5 ? 'danger' : 'warning',
        category: 'training-gap',
        title: `Thiếu điều kiện huấn luyện tại ${unitName}`,
        reason: `${count} quân nhân chưa có kết quả huấn luyện trong tháng hiện tại.`,
        action: 'Mở kế hoạch bổ sung ở module Huấn luyện.',
        linkTarget: '/admin/training/results'
      });
    }
  });

  const overdueEquipment = await prisma.equipment.findMany({
    where: {
      ...(unit ? { unit } : {}),
      OR: [
        { next_maintenance_due: { lt: targetDate } },
        { condition_score: { not: null, lt: 60 } }
      ]
    },
    select: {
      equipment_id: true,
      name: true,
      unit: true,
      next_maintenance_due: true,
      condition_score: true
    },
    take: 10
  });

  overdueEquipment.forEach((item) => {
    alerts.push({
      severity: item.condition_score != null && item.condition_score < 45 ? 'danger' : 'warning',
      category: 'equipment-overdue',
      title: `Trang bị ${item.name} cần bảo dưỡng`,
      reason: `Đơn vị ${item.unit || 'N/A'} - hạn bảo dưỡng ${item.next_maintenance_due || 'không xác định'}.`,
      action: 'Mở module Trang bị để lập kế hoạch bảo dưỡng.',
      linkTarget: '/admin/equipment/maintenance'
    });
  });

  (summary.personnelNeedingAttention || []).slice(0, 5).forEach((soldier) => {
    alerts.push({
      severity: soldier.score < 60 ? 'danger' : 'warning',
      category: 'personnel-mission-fitness',
      title: `Quân nhân cần chú ý: ${soldier.fullName}`,
      reason: `Điểm SSCĐ cá nhân ${soldier.score}/100 - ${soldier.reasons?.join('; ') || 'Cần đánh giá bổ sung.'}`,
      action: 'Rà soát hồ sơ, bổ sung huấn luyện hoặc điều chỉnh nhiệm vụ phù hợp.',
      linkTarget: `/admin/soldiers/soldiers?search=${encodeURIComponent(soldier.fullName)}`
    });
  });

  if ((summary.combatReadiness || 0) < readinessThreshold) {
    alerts.push({
      severity: 'danger',
      category: 'force-readiness-threshold',
      title: 'Toàn lực lượng dưới ngưỡng SSCĐ',
      reason: `Chỉ số SSCĐ tổng hợp hiện tại ${summary.combatReadiness || 0}% (ngưỡng ${readinessThreshold}%).`,
      action: 'Kích hoạt phương án củng cố quân số, huấn luyện và trạng thái kỹ thuật trang bị.',
      linkTarget: '/admin/soldiers/attendance'
    });
  }

  return {
    date: targetDate,
    items: alerts.slice(0, 30)
  };
}

async function getAiInsights({ date, unit, precomputedSummary = null }) {
  const targetDate = toDateOnly(date);
  const summary = precomputedSummary || await getSummary({ date: targetDate, unit });
  const month = toMonthOnly(targetDate);
  const historyStart = new Date(`${targetDate}T00:00:00.000Z`);
  historyStart.setDate(historyStart.getDate() - 6);
  const fromDate = historyStart.toISOString().slice(0, 10);

  const dutyResults = await prisma.dutyResult.findMany({
    where: {
      date: { gte: fromDate, lte: targetDate },
      ...(unit ? { schedule: { unit } } : {})
    },
    include: {
      schedule: {
        select: { unit: true, type: true }
      }
    }
  });

  const recentByUnit = dutyResults.reduce((acc, row) => {
    const unitName = row.schedule?.unit || 'Đơn vị chưa xác định';
    if (!acc[unitName]) acc[unitName] = { total: 0, absent: 0 };
    acc[unitName].total += 1;
    if (row.status === 'VANG') acc[unitName].absent += 1;
    return acc;
  }, {});

  const monthlyUnitStatus = await getUnitStatus({ date: targetDate, unit, precomputedSummary: summary });
  const lowReadinessUnits = monthlyUnitStatus.items.filter((item) => item.readiness < 80);
  const highReadinessUnits = monthlyUnitStatus.items.filter((item) => item.readiness >= 90);

  const insights = [];

  Object.entries(recentByUnit)
    .map(([unitName, data]) => {
      const absentRate = data.total > 0 ? Math.round((data.absent / data.total) * 100) : 0;
      const shortage = Math.max(0, Math.round((absentRate / 100) * 7));
      return { unitName, absentRate, shortage };
    })
    .filter((row) => row.absentRate >= 20)
    .sort((a, b) => b.absentRate - a.absentRate)
    .slice(0, 4)
    .forEach((row) => {
      insights.push({
        type: 'shortage-prediction',
        title: `Dự báo thiếu quân số trong 3-7 ngày: ${row.unitName}`,
        prediction: `Thiếu khoảng ${row.shortage} quân nhân trực chiến nếu xu hướng vắng mặt giữ nguyên.`,
        confidence: Math.min(96, 68 + row.absentRate),
        reason: `Tỷ lệ vắng mặt 7 ngày gần nhất: ${row.absentRate}%`,
        suggestedAction: 'Bổ sung quân số dự phòng và điều chỉnh lịch trực ưu tiên.',
        linkTarget: `/admin/soldiers/soldiers?unit=${encodeURIComponent(row.unitName)}`
      });
    });

  lowReadinessUnits.slice(0, 3).forEach((unitItem, index) => {
    const donor = highReadinessUnits[index % Math.max(1, highReadinessUnits.length)];
    insights.push({
      type: 'reallocation',
      title: `Khuyến nghị điều phối nhân lực: ${unitItem.unitName}`,
      prediction: `Đơn vị có khả năng giảm xuống ${Math.max(45, unitItem.readiness - 6)}% nếu không tăng cường.`,
      confidence: 72,
      reason: `Mức sẵn sàng hiện tại ${unitItem.readiness}% dưới vùng an toàn 80%.`,
      suggestedAction: donor
        ? `Điều chuyển 2-3 quân nhân từ ${donor.unitName} sang ${unitItem.unitName}.`
        : `Ưu tiên quân nhân dự bị cho ${unitItem.unitName}.`,
      linkTarget: '/admin/soldiers/soldiers'
    });
  });

  if ((summary.equipmentImpact?.overdueEquipment || 0) > 0) {
    insights.push({
      type: 'equipment-impact-on-readiness',
      title: 'Tác động trang bị kỹ thuật đến SSCĐ',
      prediction: `${summary.equipmentImpact.overdueEquipment} trang bị quá hạn bảo dưỡng đang làm giảm khả năng thực hiện nhiệm vụ của một số đơn vị.`,
      confidence: 81,
      reason: `Có ${summary.equipmentImpact.affectedUnits || 0} đơn vị bị ảnh hưởng bởi trạng thái VKTB.`,
      suggestedAction: 'Ưu tiên bảo dưỡng theo mức độ ảnh hưởng nhiệm vụ, cân đối thay thế tạm thời.',
      linkTarget: '/admin/equipment/maintenance'
    });
  }

  return {
    date: targetDate,
    items: insights.slice(0, 10)
  };
}

async function getMissions({ date, unit }) {
  const targetDate = toDateOnly(date);
  const duties = await prisma.dutySchedule.findMany({
    where: {
      date: targetDate,
      ...(unit ? { unit } : {})
    },
    include: { result: true }
  });

  const grouped = duties.reduce((acc, duty) => {
    const typeName = duty.type || 'NHIEM_VU';
    const key = `${duty.unit || 'N/A'}-${typeName}-${duty.shift || 'Ca'}`;
    if (!acc[key]) {
      acc[key] = {
        missionId: key,
        missionName: `${duty.unit || 'Đơn vị'} - ${typeName}`,
        missionType: typeName,
        unit: duty.unit || 'N/A',
        shift: duty.shift || 'Cả ngày',
        assignedPersonnel: 0,
        completed: 0,
        missingAssignments: 0,
        completion: 0,
        status: 'Ổn định',
        alert: null
      };
    }
    const row = acc[key];
    row.assignedPersonnel += 1;
    const status = duty.result?.status || 'SCHEDULED';
    if (status === 'HOAN_THANH') row.completed += 1;
    if (status === 'VANG' || status === 'NGHI_PHEP') row.missingAssignments += 1;
    return acc;
  }, {});

  const items = Object.values(grouped).map((row) => {
    row.completion = row.assignedPersonnel > 0
      ? Math.round((row.completed / row.assignedPersonnel) * 100)
      : 0;
    if (row.missingAssignments >= 2) {
      row.status = 'Thiếu người';
      row.alert = `Thiếu ${row.missingAssignments} vị trí trực/điều động.`;
    } else if (row.completion < 60) {
      row.status = 'Theo dõi';
      row.alert = 'Tiến độ thực hiện nhiệm vụ thấp.';
    }
    return row;
  }).sort((a, b) => b.missingAssignments - a.missingAssignments || a.completion - b.completion);

  return {
    date: targetDate,
    items
  };
}

async function getSnapshot(filters = {}) {
  const summary = await getSummary(filters);
  const [alerts, unitStatus, aiInsights, missions] = await Promise.all([
    getAlerts({ ...filters, precomputedSummary: summary }),
    getUnitStatus({ ...filters, precomputedSummary: summary }),
    getAiInsights({ ...filters, precomputedSummary: summary }),
    getMissions(filters)
  ]);

  return {
    timestamp: new Date().toISOString(),
    summary,
    alerts: alerts?.items || [],
    unitStatus: unitStatus?.items || [],
    aiInsights: aiInsights?.items || [],
    missions: missions?.items || []
  };
}

module.exports = {
  getSummary,
  getAlerts,
  getUnitStatus,
  getAiInsights,
  getMissions,
  getSnapshot
};
