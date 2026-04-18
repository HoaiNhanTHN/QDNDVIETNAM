const prisma = require('../config/db');

function getStartDateByPeriod(period = 'month') {
  const now = new Date();
  const start = new Date(now);
  if (period === 'month') {
    start.setMonth(now.getMonth() - 1);
    return start;
  }
  if (period === 'quarter') {
    start.setMonth(now.getMonth() - 3);
    return start;
  }
  if (period === 'year') {
    start.setFullYear(now.getFullYear() - 1);
    return start;
  }
  return null;
}

function countBy(list = [], selector) {
  return list.reduce((acc, item) => {
    const key = String(selector(item) || 'Khac').trim() || 'Khac';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function toTopEntries(map = {}, limit = 5) {
  return Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function csvEscape(value) {
  const text = String(value === undefined || value === null ? '' : value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsv(columns, rows) {
  const header = columns.map((item) => csvEscape(item.label)).join(',');
  const body = rows.map((row) => columns.map((item) => csvEscape(row[item.key])).join(','));
  return [header, ...body].join('\n');
}

async function dashboardOverview() {
  const [soldierCount, equipmentCount, upcomingTrainings, maintenanceRecords] = await Promise.all([
    prisma.soldier.count(),
    prisma.equipment.count(),
    prisma.trainingSchedule.count({ where: { status: 'Đã lên lịch' } }),
    prisma.maintenanceRecord.findMany()
  ]);

  const maintenanceDue = maintenanceRecords.filter((record) => {
    if (!record.next_due_date) return false;
    return record.next_due_date <= new Date().toISOString().slice(0, 10);
  }).length;

  return { soldierCount, equipmentCount, upcomingTrainings, maintenanceDue };
}

async function soldierReport() {
  const soldiers = await prisma.soldier.findMany();
  const byUnit = soldiers.reduce((acc, item) => {
    acc[item.unit] = (acc[item.unit] || 0) + 1;
    return acc;
  }, {});
  const readiness = soldiers.reduce((acc, item) => {
    acc[item.readiness_level] = (acc[item.readiness_level] || 0) + 1;
    return acc;
  }, {});
  return { byUnit, readiness, total: soldiers.length };
}

async function equipmentReport() {
  const equipment = await prisma.equipment.findMany();
  const byStatus = equipment.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  const byCategory = equipment.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  return { byStatus, byCategory, total: equipment.length };
}

async function trainingReport() {
  const [assignments, schedules, sessions, results, fitness] = await Promise.all([
    prisma.trainingAssignment.findMany(),
    prisma.trainingSchedule.findMany(),
    prisma.trainingSession.findMany({
      select: {
        session_id: true,
        title: true,
        date: true,
        training_type: true,
        unit: true,
        location: true,
        status: true
      },
      orderBy: [{ date: 'desc' }, { created_at: 'desc' }]
    }),
    prisma.trainingResult.findMany({
      select: {
        result_id: true,
        session_id: true,
        total_score: true,
        classification: true,
        present: true
      }
    }),
    prisma.fitnessRecord.findMany()
  ]);
  const assignmentStatus = assignments.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  const calendarFromSchedules = schedules.map((item) => ({
    soldier_id: item.soldier_id,
    training_type: item.training_type,
    training_date: item.training_date,
    status: item.status
  }));
  const calendarFromSessions = sessions.map((item) => ({
    session_id: item.session_id,
    title: item.title,
    training_type: item.training_type,
    training_date: item.date,
    date: item.date,
    unit: item.unit,
    location: item.location,
    status: item.status
  }));
  const calendar = calendarFromSchedules.length ? calendarFromSchedules : calendarFromSessions;

  const sessionStatus = sessions.reduce((acc, item) => {
    const key = String(item?.status || 'scheduled');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const resultScoreRows = results
    .map((item) => Number(item?.total_score))
    .filter((value) => Number.isFinite(value));

  const avgScoreFromResults = resultScoreRows.length
    ? Number((resultScoreRows.reduce((sum, value) => sum + value, 0) / resultScoreRows.length).toFixed(1))
    : null;

  const avgScore = fitness.length
    ? Number(
        (
          fitness.reduce((sum, item) => sum + (item.training_score || 0), 0) /
          Math.max(1, fitness.filter((item) => item.training_score).length)
        ).toFixed(1)
      )
    : avgScoreFromResults;

  return {
    assignmentStatus,
    sessionStatus,
    calendar,
    avgScore,
    totalSessions: sessions.length,
    totalResults: results.length
  };
}

async function maintenanceReport() {
  const records = await prisma.maintenanceRecord.findMany();
  const byStatus = records.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  const upcoming = records
    .filter((record) => record.next_due_date)
    .map((record) => ({
      equipment_id: record.equipment_id,
      next_due_date: record.next_due_date,
      status: record.status
    }));
  return { byStatus, upcoming };
}

async function complianceReport(filters = {}) {
  const period = String(filters.period || 'month').trim().toLowerCase();
  const unit = String(filters.unit || '').trim();
  const status = String(filters.status || 'all').trim().toLowerCase();
  const startDate = getStartDateByPeriod(period);

  const rewardWhere = {};
  const disciplineWhere = {};

  if (startDate) {
    rewardWhere.decision_date = { gte: startDate };
    disciplineWhere.decision_date = { gte: startDate };
  }
  if (status && status !== 'all') {
    rewardWhere.status = status;
    disciplineWhere.status = status;
  }

  const [rewards, discipline] = await Promise.all([
    prisma.rewardRecord.findMany({
      where: rewardWhere,
      include: {
        soldier: {
          select: {
            soldier_id: true,
            full_name: true,
            unit: true
          }
        }
      }
    }),
    prisma.disciplinaryRecord.findMany({
      where: disciplineWhere,
      include: {
        soldier: {
          select: {
            soldier_id: true,
            full_name: true,
            unit: true
          }
        }
      }
    })
  ]);

  const normalizedRewards = unit
    ? rewards.filter((item) => String(item?.soldier?.unit || '').trim() === unit)
    : rewards;
  const normalizedDiscipline = unit
    ? discipline.filter((item) => String(item?.soldier?.unit || '').trim() === unit)
    : discipline;

  const rewardByStatus = countBy(normalizedRewards, (item) => item.status || 'pending');
  const disciplineByStatus = countBy(normalizedDiscipline, (item) => item.status || 'pending');
  const rewardByUnit = countBy(normalizedRewards, (item) => item?.soldier?.unit || 'Chua ro');
  const disciplineByUnit = countBy(normalizedDiscipline, (item) => item?.soldier?.unit || 'Chua ro');
  const topRewardTypes = toTopEntries(countBy(normalizedRewards, (item) => item.reward_type), 7);
  const topViolationTypes = toTopEntries(countBy(normalizedDiscipline, (item) => item.violation_type), 7);

  return {
    period,
    unit: unit || 'all',
    status,
    totals: {
      reward: normalizedRewards.length,
      discipline: normalizedDiscipline.length,
      combined: normalizedRewards.length + normalizedDiscipline.length
    },
    rewardByStatus,
    disciplineByStatus,
    rewardByUnit,
    disciplineByUnit,
    topRewardTypes,
    topViolationTypes
  };
}

async function complianceReportCsv(filters = {}) {
  const report = await complianceReport(filters);
  const rows = [
    { metric: 'Tong khen thuong', value: report.totals.reward },
    { metric: 'Tong ky luat', value: report.totals.discipline },
    { metric: 'Tong cong', value: report.totals.combined },
    ...Object.entries(report.rewardByStatus).map(([key, value]) => ({ metric: `Khen thuong theo trang thai: ${key}`, value })),
    ...Object.entries(report.disciplineByStatus).map(([key, value]) => ({ metric: `Ky luat theo trang thai: ${key}`, value })),
    ...report.topRewardTypes.map((entry) => ({ metric: `Top loai khen thuong: ${entry.name}`, value: entry.count })),
    ...report.topViolationTypes.map((entry) => ({ metric: `Top loai vi pham: ${entry.name}`, value: entry.count }))
  ];

  return toCsv(
    [
      { key: 'metric', label: 'Chi so' },
      { key: 'value', label: 'Gia tri' }
    ],
    rows
  );
}

module.exports = {
  dashboardOverview,
  soldierReport,
  equipmentReport,
  trainingReport,
  maintenanceReport,
  complianceReport,
  complianceReportCsv
};
