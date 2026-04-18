const { v4: uuid } = require('uuid');
const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { ROLES, ROLE_PERMISSIONS } = require('../constants/roles');
const { recordAudit } = require('./auditService');
const { sendBirthdayGreetingEmail } = require('./emailService');
const {
  normalizeImpactConfig,
  upsertSourceAdjustments,
  reverseSourceAdjustments
} = require('./payrollAdjustmentService');

function generateServiceNumber() {
  return `QN-${Math.floor(100000 + Math.random() * 900000)}`;
}

function normalizeServiceNumber(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function deriveSoldierLoginEmail(serviceNumber) {
  return `${normalizeServiceNumber(serviceNumber).toLowerCase()}@qn.local`;
}

function buildPasswordDatePart(dateOfBirth) {
  const source = String(dateOfBirth || '').trim();
  if (!source) {
    return '01011990';
  }

  // yyyy-mm-dd / yyyy/mm/dd
  const ymd = source.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) {
    const [, y, m, d] = ymd;
    return `${String(d).padStart(2, '0')}${String(m).padStart(2, '0')}${y}`;
  }

  const digits = source.replace(/\D/g, '');
  if (digits.length === 8) {
    // Assume yyyyMMdd when starts with 19/20, otherwise ddMMyyyy
    if (digits.startsWith('19') || digits.startsWith('20')) {
      return `${digits.slice(6, 8)}${digits.slice(4, 6)}${digits.slice(0, 4)}`;
    }
    return digits;
  }

  return '01011990';
}

function deriveServiceNumberFromEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  const suffix = '@qn.local';
  if (!value.endsWith(suffix)) {
    return null;
  }
  return normalizeServiceNumber(value.slice(0, -suffix.length));
}

function randomInt(min, max) {
  const lower = Math.ceil(min);
  const upper = Math.floor(max);
  return Math.floor(Math.random() * (upper - lower + 1)) + lower;
}

function pickRandom(items = []) {
  if (!Array.isArray(items) || !items.length) return '';
  return items[randomInt(0, items.length - 1)];
}

function randomDateYmd(startYear = 1988, endYear = 2004) {
  const year = randomInt(startYear, endYear);
  const month = randomInt(1, 12);
  const day = randomInt(1, 28);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function createUniqueValue(generator, usedSet) {
  for (let i = 0; i < 1000; i += 1) {
    const value = String(generator());
    if (!usedSet.has(value)) {
      usedSet.add(value);
      return value;
    }
  }
  return String(generator());
}

function toNullableInt(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

function normalizeDateInput(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const asString = String(value).trim();
  if (!asString) return null;
  const parsed = new Date(asString);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  const ymd = asString.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) {
    const [, y, m, d] = ymd;
    const fromYmd = new Date(Number(y), Number(m) - 1, Number(d));
    if (!Number.isNaN(fromYmd.getTime())) return fromYmd;
  }
  return null;
}

function isBirthdayToday(dateOfBirth, now = new Date()) {
  const dob = normalizeDateInput(dateOfBirth);
  if (!dob) return false;
  return dob.getMonth() === now.getMonth() && dob.getDate() === now.getDate();
}

const MAINTENANCE_PROFILE_PAYLOAD_FIELDS = [
  'maintenance_is_technician',
  'maintenance_specialties',
  'maintenance_equipment_categories',
  'maintenance_level',
  'maintenance_workshop_unit',
  'maintenance_availability',
  'maintenance_current_workload',
  'maintenance_is_team_lead',
  'maintenance_notes'
];

const EQUIPMENT_MANAGER_PROFILE_PAYLOAD_FIELDS = [
  'warehouse_is_manager',
  'warehouse_unit'
];

const EQUIPMENT_ASSIGNMENT_TYPE = 'equipment_manager';
const EQUIPMENT_ASSIGNMENT_SCOPE = new Set(['category', 'equipment', 'unit']);
const EQUIPMENT_ASSIGNMENT_STATUS = new Set(['pending', 'active', 'revoked', 'expired']);

const DEFAULT_UNIT_TREE = [
  {
    code: 'QK1',
    name: 'Quân khu 1',
    level: 1,
    children: [
      {
        code: 'QK1-QD1',
        name: 'Quân đoàn 12',
        level: 2,
        children: [
          {
            code: 'QK1-QD1-SD1',
            name: 'Sư đoàn bộ binh 312',
            level: 3,
            children: [
              {
                code: 'QK1-QD1-SD1-TR1',
                name: 'Trung đoàn bộ binh 141',
                level: 4,
                children: [
                  {
                    code: 'QK1-QD1-SD1-TR1-TD1',
                    name: 'Tiểu đoàn bộ binh 1',
                    level: 5,
                    children: [
                      {
                        code: 'QK1-QD1-SD1-TR1-TD1-DC1',
                        name: 'Đại đội bộ binh 1',
                        level: 6,
                        children: [
                          {
                            code: 'QK1-QD1-SD1-TR1-TD1-DC1-TRO1',
                            name: 'Trung đội bộ binh 1',
                            level: 7,
                            children: [
                              { code: 'QK1-QD1-SD1-TR1-TD1-DC1-TRO1-TI1', name: 'Tiểu đội bộ binh 1', level: 8 }
                            ]
                          }
                        ]
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  },
  {
    code: 'QK2',
    name: 'Quân khu 2',
    level: 1,
    children: [
      {
        code: 'QK2-QD2',
        name: 'Lữ đoàn Công binh 293',
        level: 2,
        children: [
          {
            code: 'QK2-QD2-SD2',
            name: 'Tiểu đoàn Công binh 2',
            level: 3,
            children: [
              {
                code: 'QK2-QD2-SD2-TR2',
                name: 'Đại đội Công binh 2',
                level: 4,
                children: [
                  {
                    code: 'QK2-QD2-SD2-TR2-TD2',
                    name: 'Trung đội Công binh 2',
                    level: 5,
                    children: [
                      {
                        code: 'QK2-QD2-SD2-TR2-TD2-DC2',
                        name: 'Tiểu đội Công binh 2',
                        level: 6,
                        children: [
                          {
                            code: 'QK2-QD2-SD2-TR2-TD2-DC2-TRO2',
                            name: 'Tổ kỹ thuật cơ động 2',
                            level: 7,
                            children: [
                              { code: 'QK2-QD2-SD2-TR2-TD2-DC2-TRO2-TI2', name: 'Tổ kỹ thuật dự bị 2', level: 8 }
                            ]
                          }
                        ]
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];

async function ensureDefaultUnitsSeeded() {
  const count = await prisma.unit.count();
  if (count > 0) return;

  const nodes = [];
  const walk = (items = [], parentCode = null) => {
    items.forEach((item) => {
      nodes.push({
        unit_id: uuid(),
        code: item.code,
        name: item.name,
        level: item.level,
        parentCode,
        status: 'active'
      });
      walk(item.children || [], item.code);
    });
  };
  walk(DEFAULT_UNIT_TREE);

  const byCode = new Map(nodes.map((item) => [item.code, item]));
  for (const item of nodes) {
    await prisma.unit.create({
      data: {
        unit_id: item.unit_id,
        code: item.code,
        name: item.name,
        level: item.level,
        status: item.status,
        parent_unit_id: item.parentCode ? byCode.get(item.parentCode)?.unit_id || null : null
      }
    });
  }
}

function normalizeAssignmentStatus(value, fallback = 'pending') {
  const normalized = String(value || '').trim().toLowerCase();
  if (EQUIPMENT_ASSIGNMENT_STATUS.has(normalized)) return normalized;
  return fallback;
}

function normalizeScopeType(value, fallback = 'category') {
  const normalized = String(value || '').trim().toLowerCase();
  if (EQUIPMENT_ASSIGNMENT_SCOPE.has(normalized)) return normalized;
  return fallback;
}

function normalizeScopeValue(value) {
  return String(value || '').trim();
}

function parseIsoDate(value, fallback = null) {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed;
}

function isAssignmentEffective(assignment, now = new Date()) {
  const normalizedStatus = String(assignment?.status || '').trim().toLowerCase();
  if (normalizedStatus !== 'active') return false;
  const from = assignment?.effective_from ? new Date(assignment.effective_from) : null;
  const to = assignment?.effective_to ? new Date(assignment.effective_to) : null;
  if (from && !Number.isNaN(from.getTime()) && now < from) return false;
  if (to && !Number.isNaN(to.getTime()) && now > to) return false;
  return true;
}

function normalizeStringArray(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item || '').trim())
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function toBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'y', 'co', 'có'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'n', 'khong', 'không'].includes(normalized)) return false;
  return fallback;
}

function normalizeAvailabilityStatus(value, fallback = 'available') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (['available', 'san sang', 'sẵn sàng', 'ready'].includes(normalized)) return 'available';
  if (['busy', 'ban', 'bận'].includes(normalized)) return 'busy';
  if (['off', 'nghi', 'nghỉ', 'leave'].includes(normalized)) return 'off';
  return fallback;
}

function normalizeMaintenanceLevel(value, fallback = 'intermediate') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (['senior', 'cao cap', 'cao cấp'].includes(normalized)) return 'senior';
  if (['junior', 'co ban', 'cơ bản'].includes(normalized)) return 'junior';
  return 'intermediate';
}

function pickFirstNonEmpty(...values) {
  for (const value of values) {
    if (value === undefined || value === null) continue;
    const normalized = String(value).trim();
    if (normalized) return normalized;
  }
  return '';
}

function inferTechnicianFromRole(soldier = {}) {
  const text = [soldier.position, soldier.branch, ...(Array.isArray(soldier.skills) ? soldier.skills : [])]
    .map((item) => String(item || '').toLowerCase())
    .join(' ');
  return ['ky thuat', 'kỹ thuật', 'bao duong', 'bảo dưỡng', 'co khi', 'cơ khí', 'dien', 'điện', 'sua chua', 'sửa chữa']
    .some((token) => text.includes(token));
}

function inferEquipmentManagerFromRole(soldier = {}) {
  const text = [
    soldier.position,
    soldier.branch,
    soldier.unit,
    ...(Array.isArray(soldier.skills) ? soldier.skills : [])
  ]
    .map((item) => String(item || '').toLowerCase())
    .join(' ');
  return [
    'quan ly',
    'quản lý',
    'quan ly kho',
    'quản lý kho',
    'trang bi',
    'trang bị',
    'hau can',
    'hậu cần',
    'ky thuat',
    'kỹ thuật'
  ].some((token) => text.includes(token));
}

function buildMaintenanceTechnicianProfile(soldier = {}) {
  const recommendation = (soldier.ai_recommendation && typeof soldier.ai_recommendation === 'object')
    ? soldier.ai_recommendation
    : {};
  const rawProfile = (recommendation.maintenance_profile && typeof recommendation.maintenance_profile === 'object')
    ? recommendation.maintenance_profile
    : {};

  const profile = {
    is_maintenance_technician: toBoolean(rawProfile.is_maintenance_technician, false),
    technical_specialties: normalizeStringArray(rawProfile.technical_specialties),
    equipment_categories_supported: normalizeStringArray(rawProfile.equipment_categories_supported),
    maintenance_level: normalizeMaintenanceLevel(rawProfile.maintenance_level, 'intermediate'),
    assigned_workshop_unit: pickFirstNonEmpty(rawProfile.assigned_workshop_unit, ''),
    availability_status: normalizeAvailabilityStatus(rawProfile.availability_status, 'available'),
    current_workload: Number.isFinite(Number(rawProfile.current_workload)) ? Math.max(0, Number(rawProfile.current_workload)) : 0,
    is_team_lead: toBoolean(rawProfile.is_team_lead, false),
    notes: String(rawProfile.notes || '').trim()
  };

  if (!profile.technical_specialties.length) {
    profile.technical_specialties = normalizeStringArray(soldier.skills).slice(0, 12);
  }
  if (!profile.equipment_categories_supported.length) {
    profile.equipment_categories_supported = normalizeStringArray(soldier.certifications).slice(0, 12);
  }

  return {
    soldier_id: soldier.soldier_id,
    service_number: soldier.service_number,
    full_name: soldier.full_name,
    rank: soldier.rank,
    unit: soldier.unit,
    position: soldier.position,
    branch: soldier.branch,
    status: soldier.status,
    profile
  };
}

function upsertMaintenanceTechnicianRecommendation(payload = {}, existingRecommendation = null) {
  const hasMaintenancePayload = MAINTENANCE_PROFILE_PAYLOAD_FIELDS.some((field) => Object.prototype.hasOwnProperty.call(payload, field));
  const hasDirectRecommendationPayload = Object.prototype.hasOwnProperty.call(payload, 'ai_recommendation');

  if (!hasMaintenancePayload && !hasDirectRecommendationPayload) {
    return null;
  }

  const baseRecommendation = (
    payload.ai_recommendation && typeof payload.ai_recommendation === 'object'
      ? payload.ai_recommendation
      : (existingRecommendation && typeof existingRecommendation === 'object' ? existingRecommendation : {})
  );

  const existingProfile = (baseRecommendation.maintenance_profile && typeof baseRecommendation.maintenance_profile === 'object')
    ? baseRecommendation.maintenance_profile
    : {};

  const nextProfile = {
    is_maintenance_technician: Object.prototype.hasOwnProperty.call(payload, 'maintenance_is_technician')
      ? toBoolean(payload.maintenance_is_technician, false)
      : toBoolean(existingProfile.is_maintenance_technician, false),
    technical_specialties: Object.prototype.hasOwnProperty.call(payload, 'maintenance_specialties')
      ? normalizeStringArray(payload.maintenance_specialties)
      : normalizeStringArray(existingProfile.technical_specialties),
    equipment_categories_supported: Object.prototype.hasOwnProperty.call(payload, 'maintenance_equipment_categories')
      ? normalizeStringArray(payload.maintenance_equipment_categories)
      : normalizeStringArray(existingProfile.equipment_categories_supported),
    maintenance_level: Object.prototype.hasOwnProperty.call(payload, 'maintenance_level')
      ? normalizeMaintenanceLevel(payload.maintenance_level, 'intermediate')
      : normalizeMaintenanceLevel(existingProfile.maintenance_level, 'intermediate'),
    assigned_workshop_unit: Object.prototype.hasOwnProperty.call(payload, 'maintenance_workshop_unit')
      ? String(payload.maintenance_workshop_unit || '').trim()
      : String(existingProfile.assigned_workshop_unit || '').trim(),
    availability_status: Object.prototype.hasOwnProperty.call(payload, 'maintenance_availability')
      ? normalizeAvailabilityStatus(payload.maintenance_availability, 'available')
      : normalizeAvailabilityStatus(existingProfile.availability_status, 'available'),
    current_workload: Object.prototype.hasOwnProperty.call(payload, 'maintenance_current_workload')
      ? Math.max(0, Number(payload.maintenance_current_workload) || 0)
      : Math.max(0, Number(existingProfile.current_workload) || 0),
    is_team_lead: Object.prototype.hasOwnProperty.call(payload, 'maintenance_is_team_lead')
      ? toBoolean(payload.maintenance_is_team_lead, false)
      : toBoolean(existingProfile.is_team_lead, false),
    notes: Object.prototype.hasOwnProperty.call(payload, 'maintenance_notes')
      ? String(payload.maintenance_notes || '').trim()
      : String(existingProfile.notes || '').trim(),
    updated_at: new Date().toISOString()
  };

  return {
    ...baseRecommendation,
    maintenance_profile: nextProfile
  };
}

function upsertEquipmentManagerRecommendation(payload = {}, existingRecommendation = null) {
  const hasManagerPayload = EQUIPMENT_MANAGER_PROFILE_PAYLOAD_FIELDS
    .some((field) => Object.prototype.hasOwnProperty.call(payload, field));
  const hasDirectRecommendationPayload = Object.prototype.hasOwnProperty.call(payload, 'ai_recommendation');

  if (!hasManagerPayload && !hasDirectRecommendationPayload) {
    return null;
  }

  const baseRecommendation = (
    payload.ai_recommendation && typeof payload.ai_recommendation === 'object'
      ? payload.ai_recommendation
      : (existingRecommendation && typeof existingRecommendation === 'object' ? existingRecommendation : {})
  );

  const existingProfile = (baseRecommendation.equipment_manager_profile && typeof baseRecommendation.equipment_manager_profile === 'object')
    ? baseRecommendation.equipment_manager_profile
    : {};

  const isEquipmentManager = Object.prototype.hasOwnProperty.call(payload, 'warehouse_is_manager')
    ? toBoolean(payload.warehouse_is_manager, false)
    : toBoolean(existingProfile.is_equipment_manager, false);

  const selectedWarehouses = Object.prototype.hasOwnProperty.call(payload, 'warehouse_unit')
    ? normalizeStringArray(payload.warehouse_unit)
    : normalizeStringArray(existingProfile.assigned_warehouses || existingProfile.assigned_units);

  const assignedWarehouses = isEquipmentManager ? selectedWarehouses.slice(0, 10) : [];
  const primaryWarehouse = assignedWarehouses[0] || '';

  const nextProfile = {
    ...existingProfile,
    is_equipment_manager: isEquipmentManager,
    is_confirmed: Object.prototype.hasOwnProperty.call(payload, 'warehouse_is_manager')
      ? isEquipmentManager
      : toBoolean(existingProfile.is_confirmed, false),
    assigned_warehouses: assignedWarehouses,
    assigned_units: assignedWarehouses,
    primary_warehouse: primaryWarehouse,
    updated_at: new Date().toISOString()
  };

  return {
    ...baseRecommendation,
    equipment_manager_profile: nextProfile
  };
}

async function listSoldiers(filters = {}) {
  const query = {};
  if (filters.unit) {
    query.unit = filters.unit;
  }
  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.rank) {
    query.rank = filters.rank;
  }
  const soldiers = await prisma.soldier.findMany({
    where: query,
    orderBy: { created_at: 'desc' }
  });
  return soldiers;
}

async function listUnitHierarchy(filters = {}) {
  await ensureDefaultUnitsSeeded();
  const onlyActive = filters.active_only === undefined ? true : toBoolean(filters.active_only, true);
  const where = onlyActive ? { status: 'active' } : {};
  const rows = await prisma.unit.findMany({
    where,
    select: {
      unit_id: true,
      name: true,
      code: true,
      parent_unit_id: true,
      level: true,
      status: true,
      note: true
    },
    orderBy: [{ level: 'asc' }, { name: 'asc' }]
  });

  const byParent = new Map();
  rows.forEach((row) => {
    const parentId = row.parent_unit_id || 'ROOT';
    if (!byParent.has(parentId)) byParent.set(parentId, []);
    byParent.get(parentId).push(row);
  });

  const toNode = (row) => ({
    unit_id: row.unit_id,
    name: row.name,
    code: row.code,
    level: row.level,
    status: row.status,
    note: row.note,
    children: (byParent.get(row.unit_id) || []).map(toNode)
  });

  const rootItems = (byParent.get('ROOT') || []).map(toNode);
  return {
    total: rows.length,
    items: rootItems,
    flat_items: rows
  };
}

async function listUnitsLookup(filters = {}) {
  await ensureDefaultUnitsSeeded();
  const onlyActive = filters.active_only === undefined ? true : toBoolean(filters.active_only, true);
  const where = {};
  if (onlyActive) where.status = 'active';
  if (filters.parent_unit_id) where.parent_unit_id = String(filters.parent_unit_id).trim();
  if (filters.level !== undefined && filters.level !== null && filters.level !== '') {
    const level = Number(filters.level);
    if (Number.isFinite(level) && level > 0) where.level = Math.round(level);
  }

  const rows = await prisma.unit.findMany({
    where,
    select: {
      unit_id: true,
      name: true,
      code: true,
      parent_unit_id: true,
      level: true,
      status: true
    },
    orderBy: [{ level: 'asc' }, { name: 'asc' }]
  });

  return {
    total: rows.length,
    items: rows
  };
}

function scoreMaintenanceTechnician(candidate = {}, context = {}) {
  const profile = candidate.profile || {};
  let score = 0;

  const unitNeed = String(context.unit || '').trim().toLowerCase();
  const equipmentCategory = String(context.equipment_category || '').trim().toLowerCase();

  if (profile.availability_status === 'off') score -= 45;
  else if (profile.availability_status === 'busy') score += 5;
  else score += 22;

  if (unitNeed && String(profile.assigned_workshop_unit || candidate.unit || '').toLowerCase().includes(unitNeed)) {
    score += 28;
  }

  const categories = normalizeStringArray(profile.equipment_categories_supported).map((item) => item.toLowerCase());
  if (equipmentCategory && categories.some((item) => item.includes(equipmentCategory) || equipmentCategory.includes(item))) {
    score += 30;
  }

  const workload = Number(profile.current_workload || 0);
  if (workload <= 1) score += 18;
  else if (workload <= 3) score += 10;
  else if (workload <= 6) score += 3;
  else score -= 12;

  if (profile.maintenance_level === 'senior') score += 12;
  else if (profile.maintenance_level === 'intermediate') score += 6;

  if (profile.is_team_lead) score += 4;
  if (normalizeStringArray(profile.technical_specialties).length) score += 4;

  if (context.has_conflict === true) score -= 55;
  else if (context.has_conflict === false) score += 24;

  return score;
}

function normalizeYmd(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

async function detectTechnicianScheduleConflict(candidate = {}, context = {}) {
  const soldierId = String(candidate?.soldier_id || '').trim();
  const targetDate = normalizeYmd(context.scheduled_date || context.date);
  if (!soldierId || !targetDate) {
    return {
      hasConflict: false,
      conflictReasons: []
    };
  }

  const activeScheduleStatuses = ['pending', 'due', 'confirmed', 'in_progress', 'overdue'];
  const soldierUnit = String(candidate?.unit || '').trim();

  const [trainingAssignments, trainingSessions, dutyRows, maintenanceRows] = await Promise.all([
    prisma.trainingAssignment.findMany({
      where: { soldier_id: soldierId },
      select: { program_id: true }
    }),
    prisma.trainingSession.findMany({
      where: {
        date: targetDate,
        status: { not: 'cancelled' }
      },
      select: {
        session_id: true,
        title: true,
        unit: true,
        program_id: true
      }
    }),
    prisma.dutySchedule.findMany({
      where: {
        soldier_id: soldierId,
        date: targetDate
      },
      select: {
        duty_id: true,
        shift: true,
        type: true
      }
    }),
    prisma.maintenanceSchedule.findMany({
      where: {
        scheduled_date: targetDate,
        status: { in: activeScheduleStatuses },
        OR: [
          { technician_id: soldierId },
          { recommended_technician_id: soldierId },
          ...(candidate?.full_name ? [{ technician: { contains: String(candidate.full_name), mode: 'insensitive' } }] : [])
        ]
      },
      select: {
        schedule_id: true,
        equipment_id: true,
        status: true
      }
    })
  ]);

  const assignmentPrograms = new Set(trainingAssignments.map((item) => String(item?.program_id || '').trim()).filter(Boolean));
  const matchedTraining = trainingSessions.filter((session) => {
    const byProgram = assignmentPrograms.has(String(session?.program_id || '').trim());
    const byUnit = soldierUnit && String(session?.unit || '').trim() === soldierUnit;
    return byProgram || byUnit;
  });

  const reasons = [];
  if (matchedTraining.length > 0) reasons.push('Trùng lịch huấn luyện');
  if (dutyRows.length > 0) reasons.push('Trùng lịch trực');
  if (maintenanceRows.length > 0) reasons.push('Trùng lịch bảo dưỡng đã phân công');

  return {
    hasConflict: reasons.length > 0,
    conflictReasons: reasons,
    detail: {
      training_count: matchedTraining.length,
      duty_count: dutyRows.length,
      maintenance_count: maintenanceRows.length
    }
  };
}

async function listMaintenanceTechnicians(filters = {}) {
  const statusFilter = String(filters.status || 'active').trim();
  const where = {};
  if (statusFilter) where.status = statusFilter;
  if (filters.unit) where.unit = String(filters.unit).trim();

  const soldiers = await prisma.soldier.findMany({
    where,
    orderBy: [{ updated_at: 'desc' }]
  });

  const availableOnly = toBoolean(filters.available_only, false);
  const categoryNeed = String(filters.equipment_category || '').trim().toLowerCase();

  const technicianRows = soldiers
    .map((soldier) => buildMaintenanceTechnicianProfile(soldier))
    .filter((item) => item.profile.is_maintenance_technician)
    .filter((item) => (availableOnly ? item.profile.availability_status === 'available' : true))
    .filter((item) => {
      if (!categoryNeed) return true;
      return normalizeStringArray(item.profile.equipment_categories_supported)
        .map((value) => value.toLowerCase())
        .some((value) => value.includes(categoryNeed) || categoryNeed.includes(value));
    });

  const candidatesWithConflicts = await Promise.all(technicianRows.map(async (item) => {
    const conflict = await detectTechnicianScheduleConflict(item, {
      scheduled_date: filters.scheduled_date,
      date: filters.date
    });
    const score = scoreMaintenanceTechnician(item, {
      unit: filters.unit,
      equipment_category: filters.equipment_category,
      has_conflict: conflict.hasConflict
    });

    return {
      ...item,
      score,
      has_schedule_conflict: conflict.hasConflict,
      conflict_reasons: conflict.conflictReasons,
      conflict_detail: conflict.detail
    };
  }));

  const excludeConflict = toBoolean(filters.exclude_conflict, false);
  const candidates = (excludeConflict
    ? candidatesWithConflicts.filter((item) => item.has_schedule_conflict !== true)
    : candidatesWithConflicts)
    .sort((a, b) => b.score - a.score);

  return {
    total: candidates.length,
    items: candidates
  };
}

async function recommendMaintenanceTechnician(context = {}) {
  const unit = String(context.unit || context.managing_unit || '').trim();
  const equipmentCategory = String(context.equipment_category || context.category || '').trim();
  const availableOnly = context.available_only !== undefined
    ? toBoolean(context.available_only, true)
    : true;

  const listResult = await listMaintenanceTechnicians({
    status: 'active',
    unit,
    equipment_category: equipmentCategory,
    available_only: availableOnly,
    scheduled_date: context.scheduled_date,
    date: context.date,
    exclude_conflict: false
  });

  const top = listResult.items.find((item) => item.has_schedule_conflict !== true) || null;
  if (!top) {
    const hasBusyByConflict = listResult.items.some((item) => item.has_schedule_conflict === true);
    return {
      assignment_status: 'unassigned',
      assignment_status_label: 'Chưa phân công',
      assignment_source: 'ai_recommended',
      recommended_technician_id: null,
      recommended_technician: null,
      recommended_team: null,
      score: 0,
      reason: hasBusyByConflict
        ? 'Không thể gán kỹ thuật viên: Trùng lịch huấn luyện/trực'
        : 'Không có kỹ thuật viên phù hợp với tình trạng hiện tại'
    };
  }

  return {
    assignment_status: 'recommended',
    assignment_status_label: 'AI đề cử',
    assignment_source: 'ai_recommended',
    recommended_technician_id: top.soldier_id,
    recommended_technician: top.full_name,
    recommended_team: top.profile.assigned_workshop_unit || top.unit || null,
    score: top.score,
    profile: top.profile,
    has_schedule_conflict: false,
    conflict_reasons: [],
    reason: 'Gợi ý dựa trên năng lực kỹ thuật, đơn vị, tải công việc và không trùng lịch'
  };
}

function buildEquipmentManagerProfile(soldier = {}) {
  const recommendation = (soldier.ai_recommendation && typeof soldier.ai_recommendation === 'object')
    ? soldier.ai_recommendation
    : {};
  const rawProfile = (recommendation.equipment_manager_profile && typeof recommendation.equipment_manager_profile === 'object')
    ? recommendation.equipment_manager_profile
    : {};

  const isEquipmentManager = toBoolean(
    rawProfile.is_equipment_manager,
    inferEquipmentManagerFromRole(soldier)
  );

  const isConfirmed = toBoolean(rawProfile.is_confirmed, false);

  return {
    is_equipment_manager: isEquipmentManager,
    is_confirmed: isConfirmed,
    assigned_units: normalizeStringArray(rawProfile.assigned_units),
    managed_categories: normalizeStringArray(rawProfile.managed_categories),
    notes: String(rawProfile.notes || '').trim()
  };
}

async function createEquipmentManagerAssignment(soldierId, payload = {}, actor = null) {
  const normalizedSoldierId = String(soldierId || '').trim();
  if (!normalizedSoldierId) {
    const error = new Error('Thiếu soldier_id');
    error.status = 400;
    throw error;
  }

  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: normalizedSoldierId } });
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân để gán nhiệm vụ');
    error.status = 404;
    throw error;
  }

  const scopeType = normalizeScopeType(payload.scope_type, 'category');
  const scopeValue = normalizeScopeValue(payload.scope_value);
  if (!scopeValue) {
    const error = new Error('scope_value là bắt buộc');
    error.status = 400;
    throw error;
  }

  const status = normalizeAssignmentStatus(payload.status, 'pending');
  const isActivate = status === 'active';

  const assignment = await prisma.equipmentManagerAssignment.create({
    data: {
      soldier_id: normalizedSoldierId,
      assignment_type: EQUIPMENT_ASSIGNMENT_TYPE,
      scope_type: scopeType,
      scope_value: scopeValue,
      managing_unit: String(payload.managing_unit || soldier.unit || '').trim() || null,
      status,
      approved_by: isActivate ? actor?.user_id || null : null,
      approved_at: isActivate ? new Date() : null,
      effective_from: parseIsoDate(payload.effective_from, isActivate ? new Date() : null),
      effective_to: parseIsoDate(payload.effective_to, null),
      note: String(payload.note || '').trim() || null
    },
    include: {
      soldier: {
        select: {
          soldier_id: true,
          service_number: true,
          full_name: true,
          rank: true,
          unit: true,
          position: true,
          status: true
        }
      }
    }
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.equipment_manager_assignment.create',
      target: assignment.assignment_id,
      detail: `Tạo phân nhiệm vụ quản lý trang bị cho ${assignment.soldier?.full_name || normalizedSoldierId}`
    });
  }

  return assignment;
}

async function listEquipmentManagerAssignmentsBySoldier(soldierId, filters = {}) {
  const normalizedSoldierId = String(soldierId || '').trim();
  if (!normalizedSoldierId) {
    const error = new Error('Thiếu soldier_id');
    error.status = 400;
    throw error;
  }

  const where = {
    soldier_id: normalizedSoldierId,
    assignment_type: EQUIPMENT_ASSIGNMENT_TYPE
  };
  if (filters.status) where.status = normalizeAssignmentStatus(filters.status, 'pending');
  if (filters.scope_type) where.scope_type = normalizeScopeType(filters.scope_type, 'category');

  return prisma.equipmentManagerAssignment.findMany({
    where,
    include: {
      approver: {
        select: {
          user_id: true,
          full_name: true,
          role: true
        }
      }
    },
    orderBy: [{ updated_at: 'desc' }, { created_at: 'desc' }]
  });
}

async function updateEquipmentManagerAssignment(assignmentId, payload = {}, actor = null) {
  const id = String(assignmentId || '').trim();
  if (!id) {
    const error = new Error('Thiếu assignment_id');
    error.status = 400;
    throw error;
  }

  const current = await prisma.equipmentManagerAssignment.findUnique({ where: { assignment_id: id } });
  if (!current) {
    const error = new Error('Không tìm thấy phân nhiệm vụ');
    error.status = 404;
    throw error;
  }

  const nextStatus = payload.status ? normalizeAssignmentStatus(payload.status, current.status) : current.status;
  const data = {
    scope_type: payload.scope_type ? normalizeScopeType(payload.scope_type, current.scope_type) : current.scope_type,
    scope_value: payload.scope_value !== undefined ? normalizeScopeValue(payload.scope_value) : current.scope_value,
    managing_unit: payload.managing_unit !== undefined ? (String(payload.managing_unit || '').trim() || null) : current.managing_unit,
    status: nextStatus,
    effective_from: payload.effective_from !== undefined ? parseIsoDate(payload.effective_from, null) : current.effective_from,
    effective_to: payload.effective_to !== undefined ? parseIsoDate(payload.effective_to, null) : current.effective_to,
    note: payload.note !== undefined ? (String(payload.note || '').trim() || null) : current.note
  };

  if (nextStatus === 'active') {
    data.approved_by = actor?.user_id || current.approved_by || null;
    data.approved_at = current.approved_at || new Date();
    if (!data.effective_from) data.effective_from = new Date();
  }
  if (nextStatus === 'revoked' || nextStatus === 'expired') {
    data.effective_to = data.effective_to || new Date();
  }

  if (!data.scope_value) {
    const error = new Error('scope_value không được để trống');
    error.status = 400;
    throw error;
  }

  const updated = await prisma.equipmentManagerAssignment.update({
    where: { assignment_id: id },
    data,
    include: {
      soldier: {
        select: {
          soldier_id: true,
          full_name: true,
          service_number: true,
          rank: true,
          unit: true,
          status: true
        }
      },
      approver: {
        select: {
          user_id: true,
          full_name: true,
          role: true
        }
      }
    }
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.equipment_manager_assignment.update',
      target: id,
      detail: `Cập nhật phân nhiệm vụ ${id} -> ${updated.status}`
    });
  }

  return updated;
}

async function listEquipmentManagersForScope(filters = {}) {
  const now = new Date();
  const category = String(filters.category || '').trim().toLowerCase();
  const equipmentId = String(filters.equipment_id || '').trim();
  const equipmentIdLower = equipmentId.toLowerCase();
  const managingUnit = String(filters.managing_unit || filters.unit || '').trim().toLowerCase();
  const query = String(filters.q || '').trim().toLowerCase();
  const includeProfileFallback = toBoolean(filters.include_profile_fallback, true);

  const assignments = await prisma.equipmentManagerAssignment.findMany({
    where: {
      assignment_type: EQUIPMENT_ASSIGNMENT_TYPE,
      status: 'active',
      soldier: {
        status: 'active'
      }
    },
    include: {
      soldier: {
        select: {
          soldier_id: true,
          service_number: true,
          full_name: true,
          rank: true,
          unit: true,
          position: true,
          branch: true,
          status: true
        }
      }
    },
    orderBy: [{ updated_at: 'desc' }, { created_at: 'desc' }]
  });

  const matched = assignments
    .filter((item) => isAssignmentEffective(item, now))
    .map((item) => {
      const scopeType = normalizeScopeType(item.scope_type, 'category');
      const scopeValue = String(item.scope_value || '').trim();
      const scopeValueLower = scopeValue.toLowerCase();
      let matchedBy = null;
      let priority = 99;

      if (equipmentId && scopeType === 'equipment' && scopeValueLower === equipmentIdLower) {
        matchedBy = 'equipment';
        priority = 1;
      } else if (category && scopeType === 'category' && scopeValueLower === category) {
        matchedBy = 'category';
        priority = 2;
      } else if (managingUnit && scopeType === 'unit' && scopeValueLower === managingUnit) {
        matchedBy = 'unit';
        priority = 3;
      } else if (!equipmentId && !category && !managingUnit) {
        matchedBy = scopeType;
        priority = scopeType === 'equipment' ? 1 : scopeType === 'category' ? 2 : 3;
      }

      if (!matchedBy) return null;

      const soldier = item.soldier || {};
      const displayName = `${soldier.rank ? `${soldier.rank} ` : ''}${soldier.full_name || ''}`.trim();
      const eligibleReasons = [`Nhiệm vụ active theo scope ${scopeType}:${scopeValue}`];
      return {
        assignment_id: item.assignment_id,
        matched_by: matchedBy,
        priority,
        soldier_id: soldier.soldier_id,
        manager_id: soldier.soldier_id,
        service_number: soldier.service_number,
        full_name: soldier.full_name,
        display_name: displayName,
        rank: soldier.rank,
        unit: soldier.unit,
        position: soldier.position,
        branch: soldier.branch,
        status: soldier.status,
        scope_type: scopeType,
        scope_value: scopeValue,
        managing_unit: item.managing_unit,
        effective_from: item.effective_from,
        effective_to: item.effective_to,
        eligibility_reasons: eligibleReasons
      };
    })
    .filter(Boolean)
    .filter((item) => {
      if (!query) return true;
      const haystack = [
        item.full_name,
        item.display_name,
        item.service_number,
        item.unit,
        item.position,
        item.rank,
        item.scope_value
      ].map((v) => String(v || '').toLowerCase()).join(' ');
      return haystack.includes(query);
    })
    .sort((a, b) => a.priority - b.priority || String(a.full_name || '').localeCompare(String(b.full_name || '')));

  const dedup = new Map();
  matched.forEach((item) => {
    const key = String(item.soldier_id || '');
    if (!key) return;
    if (!dedup.has(key) || item.priority < dedup.get(key).priority) {
      dedup.set(key, item);
    }
  });

  let items = Array.from(dedup.values()).sort((a, b) => a.priority - b.priority || String(a.full_name || '').localeCompare(String(b.full_name || '')));

  if (!items.length && includeProfileFallback) {
    const fallbackSoldiers = await prisma.soldier.findMany({
      where: {
        status: 'active'
      },
      orderBy: [{ updated_at: 'desc' }]
    });

    items = fallbackSoldiers
      .map((soldier) => ({ soldier, profile: buildEquipmentManagerProfile(soldier) }))
      .filter(({ profile }) => profile.is_equipment_manager)
      .filter(({ profile }) => profile.is_confirmed || profile.assigned_units.length > 0)
      .filter(({ soldier, profile }) => {
        if (!managingUnit) return true;
        const soldierUnit = String(soldier.unit || '').trim().toLowerCase();
        const assignedUnits = profile.assigned_units.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean);
        return soldierUnit.includes(managingUnit) || assignedUnits.some((unit) => unit.includes(managingUnit) || managingUnit.includes(unit));
      })
      .filter(({ profile }) => {
        if (!category) return true;
        const managedCategories = profile.managed_categories.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean);
        if (!managedCategories.length) return true;
        return managedCategories.some((item) => item.includes(category) || category.includes(item));
      })
      .map(({ soldier, profile }) => ({
        assignment_id: null,
        matched_by: 'profile',
        priority: 4,
        soldier_id: soldier.soldier_id,
        manager_id: soldier.soldier_id,
        service_number: soldier.service_number,
        full_name: soldier.full_name,
        display_name: `${soldier.rank ? `${soldier.rank} ` : ''}${soldier.full_name || ''}`.trim(),
        rank: soldier.rank,
        unit: soldier.unit,
        position: soldier.position,
        branch: soldier.branch,
        status: soldier.status,
        scope_type: 'profile',
        scope_value: profile.assigned_units[0] || soldier.unit || '',
        managing_unit: profile.assigned_units[0] || soldier.unit || '',
        effective_from: null,
        effective_to: null,
        eligibility_reasons: [
          profile.is_confirmed
            ? 'Hồ sơ quản lý kho đã xác nhận'
            : 'Hồ sơ quản lý kho từ gợi ý AI/đơn vị'
        ]
      }))
      .filter((item) => {
        if (!query) return true;
        const haystack = [
          item.full_name,
          item.display_name,
          item.service_number,
          item.unit,
          item.position,
          item.rank,
          item.scope_value
        ].map((v) => String(v || '').toLowerCase()).join(' ');
        return haystack.includes(query);
      })
      .sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || '')));
  }

  return {
    total: items.length,
    priority_order: ['equipment', 'category', 'unit'],
    items
  };
}

async function getEquipmentManagerAssignmentOverview(filters = {}) {
  const assignments = await prisma.equipmentManagerAssignment.findMany({
    where: {
      assignment_type: EQUIPMENT_ASSIGNMENT_TYPE,
      status: 'active'
    },
    include: {
      soldier: {
        select: {
          soldier_id: true,
          full_name: true,
          rank: true,
          unit: true,
          status: true
        }
      }
    }
  });

  const now = new Date();
  const activeAssignments = assignments.filter((item) => item.soldier?.status === 'active' && isAssignmentEffective(item, now));

  const byUnit = new Map();
  const byCategory = new Map();
  activeAssignments.forEach((item) => {
    const unit = String(item.managing_unit || item.soldier?.unit || 'Chưa xác định');
    const scopeType = normalizeScopeType(item.scope_type, 'category');
    const scopeValue = String(item.scope_value || 'Không rõ');
    if (!byUnit.has(unit)) byUnit.set(unit, { unit, active_assignments: 0, categories: new Set(), soldiers: new Set() });
    const unitRow = byUnit.get(unit);
    unitRow.active_assignments += 1;
    unitRow.soldiers.add(item.soldier_id);
    if (scopeType === 'category') unitRow.categories.add(scopeValue);

    if (scopeType === 'category') {
      if (!byCategory.has(scopeValue)) byCategory.set(scopeValue, { category: scopeValue, assignments: 0, units: new Set(), soldiers: new Set() });
      const catRow = byCategory.get(scopeValue);
      catRow.assignments += 1;
      catRow.units.add(unit);
      catRow.soldiers.add(item.soldier_id);
    }
  });

  const unitStats = Array.from(byUnit.values()).map((row) => ({
    unit: row.unit,
    active_assignments: row.active_assignments,
    covered_categories: Array.from(row.categories),
    unique_soldiers: row.soldiers.size,
    shortage_level: row.active_assignments <= 1 ? 'high' : row.active_assignments <= 3 ? 'medium' : 'low'
  }));

  const categoryStats = Array.from(byCategory.values()).map((row) => ({
    category: row.category,
    assignments: row.assignments,
    units: row.units.size,
    soldiers: row.soldiers.size,
    shortage_level: row.assignments === 0 ? 'high' : row.assignments === 1 ? 'medium' : 'low'
  }));

  const shortageUnits = unitStats.filter((row) => row.shortage_level !== 'low').sort((a, b) => a.active_assignments - b.active_assignments);
  const recommendations = shortageUnits.slice(0, 5).map((row) => ({
    unit: row.unit,
    reason: `Đơn vị chỉ có ${row.active_assignments} nhiệm vụ active, cần bổ sung quân nhân quản lý trang bị`,
    action: 'Xem xét điều chuyển hoặc bổ sung phân nhiệm vụ equipment_manager'
  }));

  return {
    summary: {
      total_active_assignments: activeAssignments.length,
      total_units_with_assignment: unitStats.length,
      total_categories_covered: categoryStats.length,
      units_at_risk: shortageUnits.length
    },
    unit_stats: unitStats,
    category_stats: categoryStats,
    shortage_units: shortageUnits,
    recommendations
  };
}

async function listEquipmentManagerCandidates(filters = {}) {
  return listEquipmentManagersForScope(filters);
}

async function getEquipmentManagerCandidateById(managerId, options = {}) {
  const id = String(managerId || '').trim();
  if (!id) return null;

  const list = await listEquipmentManagersForScope({
    category: options.category,
    equipment_id: options.equipment_id,
    managing_unit: options.managing_unit
  });
  const matched = (list.items || []).find((item) => String(item.soldier_id) === id);
  if (matched) return matched;

  if (toBoolean(options.allow_any_active_soldier, false)) {
    const fallback = await prisma.soldier.findUnique({
      where: { soldier_id: id },
      select: {
        soldier_id: true,
        service_number: true,
        full_name: true,
        rank: true,
        unit: true,
        position: true,
        branch: true,
        status: true
      }
    });
    if (fallback && String(fallback.status || '').toLowerCase() === 'active') {
      return {
        soldier_id: fallback.soldier_id,
        manager_id: fallback.soldier_id,
        service_number: fallback.service_number,
        full_name: fallback.full_name,
        display_name: `${fallback.rank ? `${fallback.rank} ` : ''}${fallback.full_name}`.trim(),
        rank: fallback.rank,
        unit: fallback.unit,
        position: fallback.position,
        branch: fallback.branch,
        status: fallback.status,
        matched_by: 'fallback',
        priority: 99,
        eligibility_reasons: ['Khớp bản ghi quân nhân active (fallback lịch sử)']
      };
    }
  }

  return null;
}

async function createSoldier(payload, actor) {
  const serviceNumber = normalizeServiceNumber(payload.service_number || generateServiceNumber());
  const passwordDatePart = buildPasswordDatePart(payload.date_of_birth);
  const defaultPassword = `QN@${passwordDatePart}`;
  const loginEmail = deriveSoldierLoginEmail(serviceNumber);
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  let autoCreatedAccount = false;
  const maintenanceRecommendation = upsertMaintenanceTechnicianRecommendation(payload, null);
  const mergedRecommendation = upsertEquipmentManagerRecommendation(payload, maintenanceRecommendation);

  const soldier = await prisma.$transaction(async (tx) => {
    const createdSoldier = await tx.soldier.create({
      data: {
        soldier_id: uuid(),
        service_number: serviceNumber,
        full_name: payload.full_name,
        date_of_birth: payload.date_of_birth,
        gender: payload.gender || 'Nam',
        id_number: payload.id_number || '',
        marital_status: payload.marital_status || '',
        children_count: payload.children_count || '',
        ethnicity: payload.ethnicity || '',
        religion: payload.religion || '',
        nationality: payload.nationality || 'Việt Nam',
        rank: payload.rank,
        unit: payload.unit,
        position: payload.position,
        branch: payload.branch || 'Lục quân',
        enlistment_date: payload.enlistment_date || '',
        discharge_date: payload.discharge_date || '',
        enlistment_status: payload.enlistment_status || '',
        height_cm: toNullableInt(payload.height_cm),
        weight_kg: toNullableInt(payload.weight_kg),
        blood_type: payload.blood_type || '',
        readiness_level: payload.readiness_level || 'B',
        health_classification: payload.health_classification || '',
        health_vision_left: payload.health_vision_left || '',
        health_vision_right: payload.health_vision_right || '',
        health_hearing: payload.health_hearing || '',
        health_dental: payload.health_dental || '',
        health_chronic: payload.health_chronic || '',
        health_allergy: payload.health_allergy || '',
        health_surgical_history: payload.health_surgical_history || '',
        status: payload.status || 'active',
        contact_phone: payload.contact_phone || '',
        work_email: payload.work_email || '',
        emergency_contact: payload.emergency_contact || '',
        street_number: payload.street_number || '',
        ward: payload.ward || '',
        province: payload.province || '',
        address: payload.address || '',
        social_security_number: payload.social_security_number || '',
        tax_code: payload.tax_code || '',
        related_documents: payload.related_documents || '',
        soldier_photo: payload.soldier_photo || '',
        starting_salary: payload.starting_salary || '',
        current_salary: payload.current_salary || '',
        bank_account: payload.bank_account || '',
        bank_name: payload.bank_name || '',
        family_info: payload.family_info || null,
        ...(mergedRecommendation ? { ai_recommendation: mergedRecommendation } : {})
      }
    });

    const existingUser = await tx.user.findUnique({ where: { email: loginEmail } });
    if (!existingUser) {
      await tx.user.create({
        data: {
          user_id: uuid(),
          full_name: payload.full_name,
          email: loginEmail,
          password_hash: passwordHash,
          role: ROLES.OPERATOR,
          unit: payload.unit || 'Bộ Tư lệnh mô phỏng',
          permissions: ROLE_PERMISSIONS[ROLES.OPERATOR]
        }
      });
      autoCreatedAccount = true;
    }

    return createdSoldier;
  });

  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'soldier.create',
    target: soldier.soldier_id,
    detail: `Tạo hồ sơ quân nhân ${soldier.full_name}`
  });

  return {
    ...soldier,
    account_info: {
      login: serviceNumber,
      login_email: loginEmail,
      default_password: defaultPassword,
      auto_created: autoCreatedAccount
    }
  };
}

async function seedSampleSoldiersBulk(payload = {}, actor = null) {
  const requestedCount = Number(payload?.count);
  const count = Math.max(1, Math.min(15, Number.isFinite(requestedCount) ? Math.floor(requestedCount) : 15));

  const familyNames = ['Nguyen', 'Tran', 'Le', 'Pham', 'Hoang', 'Vu', 'Phan', 'Dang', 'Bui', 'Do'];
  const middleNames = ['Van', 'Duc', 'Quang', 'Minh', 'Huu', 'Tuan', 'Gia', 'Anh', 'Thanh', 'Xuan'];
  const givenNames = ['An', 'Binh', 'Cuong', 'Dung', 'Giang', 'Hai', 'Kien', 'Long', 'Nam', 'Phong', 'Quan', 'Son', 'Thang', 'Trung', 'Viet'];
  const ranks = ['Binh nhì', 'Binh nhất', 'Hạ sĩ', 'Trung sĩ', 'Thượng sĩ', 'Thiếu úy', 'Trung úy'];
  const units = ['Đại đội Bộ binh 1', 'Đại đội Bộ binh 2', 'Đại đội Công binh 1', 'Đại đội Thông tin 1', 'Tiểu đoàn Huấn luyện', 'Tiểu đoàn Cơ giới'];
  const positions = ['Chiến sĩ', 'Tiểu đội trưởng', 'Trung đội phó', 'Nhân viên thông tin', 'Kỹ thuật viên', 'Lái xe quân sự'];
  const provinces = ['01 - Hà Nội', '48 - Đà Nẵng', '40 - Nghệ An', '38 - Thanh Hóa', '49 - Quảng Nam', '52 - Bình Định', '92 - Cần Thơ', '89 - An Giang'];
  const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'O+', 'O-'];
  const readiness = ['A', 'B', 'C'];
  const maritalStatus = ['Độc thân', 'Đã kết hôn'];
  const hearingOptions = ['Bình thường', 'Giảm nhẹ', 'Giảm trung bình', 'Giảm nặng'];
  const dentalOptions = ['Tốt', 'Trung bình', 'Kém', 'Cần điều trị'];
  const bankOptions = ['Vietcombank (VCB)', 'VietinBank (CTG)', 'BIDV', 'Agribank', 'Techcombank (TCB)', 'MB Bank', 'ACB', 'Sacombank (STB)'];
  const familyHometownOptions = ['01 - Hà Nội', '31 - Hải Phòng', '38 - Thanh Hóa', '40 - Nghệ An', '48 - Đà Nẵng', '79 - TP. Hồ Chí Minh', '92 - Cần Thơ'];
  const familyOccupationOptions = ['Nông dân', 'Công nhân', 'Cán bộ/Công chức', 'Giáo viên', 'Bác sĩ/Y tá', 'Bộ đội/Công an', 'Kinh doanh/Buôn bán', 'Kỹ sư', 'Lái xe', 'Nội trợ', 'Hưu trí'];

  const now = new Date();
  const yearCode = String(now.getFullYear()).slice(-2);
  const usedService = new Set();
  const usedId = new Set();
  const usedPhone = new Set();

  const existing = await prisma.soldier.findMany({
    select: { service_number: true, id_number: true, contact_phone: true },
    orderBy: { created_at: 'desc' },
    take: 500
  });
  existing.forEach((item) => {
    if (item?.service_number) usedService.add(String(item.service_number));
    if (item?.id_number) usedId.add(String(item.id_number));
    if (item?.contact_phone) usedPhone.add(String(item.contact_phone));
  });

  const unitRows = await prisma.unit.findMany({
    select: { unit_id: true, name: true, parent_unit_id: true },
    where: { status: 'active' }
  }).catch(() => []);
  const unitById = new Map(unitRows.map((row) => [row.unit_id, row]));
  const leafUnits = unitRows.filter((row) => !unitRows.some((child) => child.parent_unit_id === row.unit_id));

  const buildOrganizationUnitPayload = (leafUnit) => {
    if (!leafUnit) return null;
    const chain = [];
    const visited = new Set();
    let current = leafUnit;
    while (current && !visited.has(current.unit_id)) {
      visited.add(current.unit_id);
      chain.push(current);
      current = current.parent_unit_id ? unitById.get(current.parent_unit_id) : null;
    }
    const ordered = chain.reverse();
    const payloadByLevel = {};
    for (let idx = 0; idx < Math.min(8, ordered.length); idx += 1) {
      payloadByLevel[`org_level_${idx + 1}_id`] = ordered[idx].unit_id;
    }
    return {
      ...payloadByLevel,
      path_names: ordered.map((item) => item.name)
    };
  };

  const createdItems = [];

  for (let i = 0; i < count; i += 1) {
    const fullName = `${pickRandom(familyNames)} ${pickRandom(middleNames)} ${pickRandom(givenNames)} ${String(randomInt(11, 98))}`;
    const dateOfBirth = randomDateYmd(1988, 2004);
    const enlistmentDate = randomDateYmd(2010, 2025);
    const province = pickRandom(provinces);
    const selectedLeafUnit = leafUnits.length ? pickRandom(leafUnits) : null;
    const orgUnitPayload = buildOrganizationUnitPayload(selectedLeafUnit);
    const resolvedUnitName = selectedLeafUnit?.name || pickRandom(units);
    const maritalStatusValue = pickRandom(maritalStatus);

    const serviceNumber = createUniqueValue(() => `QN-${yearCode}${String(randomInt(10000000, 99999999))}`, usedService);
    const idNumber = createUniqueValue(() => String(randomInt(100000000000, 999999999999)), usedId);
    const contactPhone = createUniqueValue(() => `09${String(randomInt(10000000, 99999999))}`, usedPhone);
    const loginEmail = deriveSoldierLoginEmail(serviceNumber);

    const passwordDatePart = buildPasswordDatePart(dateOfBirth);
    const passwordHash = await bcrypt.hash(`QN@${passwordDatePart}`, 10);

    const created = await prisma.$transaction(async (tx) => {
      const soldier = await tx.soldier.create({
        data: {
          soldier_id: uuid(),
          service_number: serviceNumber,
          full_name: fullName,
          date_of_birth: dateOfBirth,
          gender: Math.random() > 0.12 ? 'Nam' : 'Nữ',
          id_number: idNumber,
          marital_status: maritalStatusValue,
          children_count: String(randomInt(0, 2)),
          ethnicity: 'Kinh',
          religion: Math.random() > 0.8 ? 'Không' : '',
          nationality: 'Việt Nam',
          rank: pickRandom(ranks),
          unit: resolvedUnitName,
          position: pickRandom(positions),
          branch: 'Lục quân',
          enlistment_date: enlistmentDate,
          discharge_date: '',
          enlistment_status: 'Đang tại ngũ',
          height_cm: randomInt(160, 182),
          weight_kg: randomInt(54, 82),
          blood_type: pickRandom(bloodTypes),
          readiness_level: pickRandom(readiness),
          health_classification: 'Loại 1',
          health_vision_left: `${randomInt(8, 10)}/10`,
          health_vision_right: `${randomInt(8, 10)}/10`,
          health_hearing: pickRandom(hearingOptions),
          health_dental: pickRandom(dentalOptions),
          health_chronic: Math.random() > 0.84 ? 'Viêm dạ dày nhẹ' : '',
          health_allergy: Math.random() > 0.86 ? 'Dị ứng hải sản' : '',
          health_surgical_history: Math.random() > 0.9 ? 'Phẫu thuật ruột thừa năm 2016' : '',
          status: 'active',
          skills: [pickRandom(['Bắn súng', 'Điều lệnh', 'Kỹ thuật cơ khí', 'Thông tin liên lạc', 'Lái xe'])],
          certifications: [],
          training_history: [],
          contact_phone: contactPhone,
          work_email: `${serviceNumber.toLowerCase()}@unit.local`,
          emergency_contact: `Người nhà ${pickRandom(familyNames)} ${pickRandom(givenNames)} - 09${String(randomInt(10000000, 99999999))}`,
          street_number: `${randomInt(1, 220)} Đường nội bộ`,
          ward: `Phường ${randomInt(1, 15)}`,
          province,
          address: `Quận ${randomInt(1, 12)}`,
          social_security_number: `XH${String(randomInt(100000000, 999999999))}`,
          tax_code: `TX${String(randomInt(100000000, 999999999))}`,
          related_documents: `HS-${String(randomInt(1000, 9999))}`,
          soldier_photo: '',
          starting_salary: String(randomInt(5500000, 7500000)),
          current_salary: String(randomInt(8000000, 14500000)),
          bank_account: String(randomInt(1000000000, 9999999999)),
          bank_name: pickRandom(bankOptions),
          family_info: {
            father: {
              name: `${pickRandom(familyNames)} ${pickRandom(middleNames)} ${pickRandom(givenNames)}`,
              birth_year: String(randomInt(1955, 1972)),
              hometown: pickRandom(familyHometownOptions),
              occupation: pickRandom(familyOccupationOptions)
            },
            mother: {
              name: `${pickRandom(familyNames)} ${pickRandom(middleNames)} ${pickRandom(givenNames)}`,
              birth_year: String(randomInt(1958, 1975)),
              hometown: pickRandom(familyHometownOptions),
              occupation: pickRandom(familyOccupationOptions)
            },
            spouse: maritalStatusValue === 'Đã kết hôn'
              ? {
                  name: `${pickRandom(familyNames)} ${pickRandom(middleNames)} ${pickRandom(givenNames)}`,
                  birth_year: String(randomInt(1990, 2002)),
                  hometown: pickRandom(familyHometownOptions),
                  occupation: pickRandom(familyOccupationOptions)
                }
              : { name: '', birth_year: '', hometown: '', occupation: '' },
            siblings_count: String(randomInt(0, 3)),
            siblings: [],
            children: []
          },
          ai_recommendation: orgUnitPayload
            ? { organization_unit: orgUnitPayload }
            : undefined
        }
      });

      const existingUser = await tx.user.findUnique({ where: { email: loginEmail } });
      if (!existingUser) {
        await tx.user.create({
          data: {
            user_id: uuid(),
            full_name: fullName,
            email: loginEmail,
            password_hash: passwordHash,
            role: ROLES.OPERATOR,
            unit: soldier.unit || 'Bo Tu lenh mo phong',
            permissions: ROLE_PERMISSIONS[ROLES.OPERATOR]
          }
        });
      }

      return soldier;
    });

    createdItems.push({
      soldier_id: created.soldier_id,
      service_number: created.service_number,
      full_name: created.full_name,
      unit: created.unit,
      rank: created.rank
    });
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.seed.bulk',
      target: `bulk_${Date.now()}`,
      detail: `Nap mau hang loat ${createdItems.length} quan nhan`
    });
  }

  return {
    requested: Number.isFinite(requestedCount) ? Math.floor(requestedCount) : 15,
    created: createdItems.length,
    max_per_batch: 15,
    items: createdItems
  };
}

const SOLDIER_UPDATABLE_FIELDS = [
  'service_number', 'full_name', 'date_of_birth', 'gender', 'id_number',
  'marital_status', 'children_count', 'ethnicity', 'religion', 'nationality',
  'rank', 'unit', 'position', 'branch', 'enlistment_date', 'discharge_date',
  'enlistment_status', 'height_cm', 'weight_kg', 'blood_type', 'readiness_level',
  'health_classification', 'health_vision_left', 'health_vision_right',
  'health_hearing', 'health_dental', 'health_chronic', 'health_allergy', 'health_surgical_history',
  'status', 'skills', 'certifications', 'training_history',
  'contact_phone', 'work_email', 'emergency_contact',
  'street_number', 'ward', 'province', 'address',
  'social_security_number', 'tax_code', 'related_documents', 'soldier_photo',
  'starting_salary', 'current_salary', 'bank_account', 'bank_name',
  'family_info', 'ai_recommendation'
];

async function updateSoldier(soldierId, payload, actor) {
  try {
    const currentSoldier = await prisma.soldier.findUnique({
      where: { soldier_id: soldierId },
      select: { ai_recommendation: true }
    });
    if (!currentSoldier) {
      const notFound = new Error('Không tìm thấy quân nhân');
      notFound.status = 404;
      throw notFound;
    }

    const maintenanceRecommendation = upsertMaintenanceTechnicianRecommendation(payload, currentSoldier.ai_recommendation);
    const mergedRecommendation = upsertEquipmentManagerRecommendation(
      payload,
      maintenanceRecommendation || currentSoldier.ai_recommendation
    );
    if (mergedRecommendation) {
      payload.ai_recommendation = mergedRecommendation;
    }

    // Only keep fields that actually exist on the Soldier model
    const data = {};
    for (const key of SOLDIER_UPDATABLE_FIELDS) {
      if (key in payload) {
        let value = payload[key];
        // Convert numeric fields from string if needed
        if ((key === 'height_cm' || key === 'weight_kg') && value !== null && value !== '') {
          value = parseInt(value, 10) || null;
        }
        data[key] = value === '' ? null : value;
      }
    }
    const soldier = await prisma.soldier.update({ where: { soldier_id: soldierId }, data });
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.update',
      target: soldierId,
      detail: 'Cập nhật hồ sơ quân nhân'
    });
    return soldier;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy quân nhân');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function removeSoldier(soldierId, actor) {
  let removedAccounts = 0;
  try {
    await prisma.$transaction(async (tx) => {
      const soldier = await tx.soldier.findUnique({
        where: { soldier_id: soldierId },
        select: { soldier_id: true, service_number: true, work_email: true }
      });

      if (!soldier) {
        const notFound = new Error('Không tìm thấy quân nhân');
        notFound.status = 404;
        throw notFound;
      }

      const candidateEmails = Array.from(
        new Set([
          deriveSoldierLoginEmail(soldier.service_number),
          String(soldier.work_email || '').trim().toLowerCase()
        ].filter(Boolean))
      );

      const linkedUsers = candidateEmails.length
        ? await tx.user.findMany({
            where: {
              email: {
                in: candidateEmails
              }
            },
            select: { user_id: true }
          })
        : [];

      const linkedUserIds = linkedUsers.map((user) => user.user_id);
      removedAccounts = linkedUserIds.length;

      if (linkedUserIds.length) {
        await tx.refreshToken.deleteMany({
          where: {
            user_id: {
              in: linkedUserIds
            }
          }
        });

        await tx.sessionLog.deleteMany({
          where: {
            user_id: {
              in: linkedUserIds
            }
          }
        });

        await tx.user.deleteMany({
          where: {
            user_id: {
              in: linkedUserIds
            }
          }
        });
      }

      await tx.trainingSchedule.deleteMany({ where: { soldier_id: soldierId } });
      await tx.trainingAssignment.deleteMany({ where: { soldier_id: soldierId } });
      await tx.fitnessRecord.deleteMany({ where: { soldier_id: soldierId } });
      await tx.soldier.delete({ where: { soldier_id: soldierId } });
    });
  } catch (error) {
    if (error.code === 'P2025' || error.status === 404) {
      const notFound = new Error('Không tìm thấy quân nhân');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'soldier.delete',
    target: soldierId,
    detail: `Xóa hồ sơ quân nhân, lịch huấn luyện liên quan và ${removedAccounts} tài khoản đăng nhập`
  });
}

async function addCertification(soldierId, certificationPayload, actor) {
  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: soldierId } });
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân');
    error.status = 404;
    throw error;
  }
  const certifications = Array.isArray(soldier.certifications) ? soldier.certifications : [];
  const updated = [
    ...certifications,
    {
      certification_id: uuid(),
      title: certificationPayload.title,
      issuer: certificationPayload.issuer || 'Trung tâm huấn luyện',
      issued_at: certificationPayload.issued_at,
      expires_at: certificationPayload.expires_at || null,
      status: certificationPayload.status || 'valid'
    }
  ];
  await prisma.soldier.update({ where: { soldier_id: soldierId }, data: { certifications: updated } });
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'soldier.certification.add',
    target: soldierId,
    detail: `Cập nhật chứng chỉ ${certificationPayload.title}`
  });
  return updated;
}

async function removeCertification(soldierId, certificationId, actor) {
  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: soldierId } });
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân');
    error.status = 404;
    throw error;
  }
  const certifications = Array.isArray(soldier.certifications) ? soldier.certifications : [];
  const updated = certifications.filter(c => c.certification_id !== certificationId);
  await prisma.soldier.update({ where: { soldier_id: soldierId }, data: { certifications: updated } });
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'soldier.certification.remove',
    target: soldierId,
    detail: `Xóa chứng chỉ`
  });
  return updated;
}

async function addTrainingHistory(soldierId, historyPayload, actor) {
  const soldier = await prisma.soldier.findUnique({ where: { soldier_id: soldierId } });
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân');
    error.status = 404;
    throw error;
  }
  const history = Array.isArray(soldier.training_history) ? soldier.training_history : [];
  const updated = [
    ...history,
    {
      history_id: uuid(),
      training_type: historyPayload.training_type,
      training_date: historyPayload.training_date,
      result_score: historyPayload.result_score || null,
      evaluator: historyPayload.evaluator || actor.full_name,
      remarks: historyPayload.remarks || ''
    }
  ];
  await prisma.soldier.update({ where: { soldier_id: soldierId }, data: { training_history: updated } });
  return updated;
}

async function getSoldierDetail(soldierId) {
  let soldier = await prisma.soldier.findUnique({ where: { soldier_id: soldierId } });
  if (!soldier && soldierId) {
    soldier = await prisma.soldier.findFirst({
      where: {
        service_number: {
          equals: String(soldierId),
          mode: 'insensitive'
        }
      }
    });
  }
  if (!soldier) {
    const error = new Error('Không tìm thấy quân nhân');
    error.status = 404;
    throw error;
  }
  const schedules = await prisma.trainingSchedule.findMany({ where: { soldier_id: soldier.soldier_id }, orderBy: { training_date: 'asc' } });
  return { ...soldier, training_schedule: schedules };
}

async function getMySoldierDetail(userId) {
  const user = await prisma.user.findUnique({ where: { user_id: userId } });
  if (!user) {
    const error = new Error('Không tìm thấy người dùng');
    error.status = 404;
    throw error;
  }

  const serviceNumberFromEmail = deriveServiceNumberFromEmail(user.email);
  const loginLocalPart = String(user.email || '').split('@')[0] || '';
  const normalizedLocalPart = normalizeServiceNumber(loginLocalPart);
  let soldier = null;

  if (serviceNumberFromEmail) {
    soldier = await prisma.soldier.findUnique({ where: { service_number: serviceNumberFromEmail } });
  }

  if (!soldier && normalizedLocalPart) {
    soldier = await prisma.soldier.findFirst({
      where: {
        OR: [
          { service_number: { equals: normalizedLocalPart, mode: 'insensitive' } },
          { service_number: { contains: normalizedLocalPart, mode: 'insensitive' } }
        ]
      },
      orderBy: { updated_at: 'desc' }
    });
  }

  if (!soldier && user.email) {
    soldier = await prisma.soldier.findFirst({
      where: { work_email: { equals: user.email, mode: 'insensitive' } },
      orderBy: { updated_at: 'desc' }
    });
  }

  if (!soldier && user.full_name) {
    soldier = await prisma.soldier.findFirst({
      where: {
        full_name: { equals: user.full_name, mode: 'insensitive' },
        ...(user.unit ? { unit: { equals: user.unit, mode: 'insensitive' } } : {})
      },
      orderBy: { created_at: 'desc' }
    });
  }

  if (!soldier && user.full_name) {
    soldier = await prisma.soldier.findFirst({
      where: {
        full_name: { contains: user.full_name, mode: 'insensitive' }
      },
      orderBy: { updated_at: 'desc' }
    });
  }

  if (!soldier && user.unit) {
    soldier = await prisma.soldier.findFirst({
      where: {
        unit: { equals: user.unit, mode: 'insensitive' }
      },
      orderBy: { updated_at: 'desc' }
    });
  }

  if (!soldier) {
    soldier = await prisma.soldier.findFirst({ orderBy: { updated_at: 'desc' } });
  }

  if (!soldier) {
    return {
      soldier_id: `virtual-${user.user_id}`,
      service_number: serviceNumberFromEmail || normalizedLocalPart || user.user_id.slice(0, 8).toUpperCase(),
      full_name: user.full_name,
      unit: user.unit || '',
      rank: '',
      position: '',
      status: 'active',
      work_email: user.email || '',
      contact_phone: '',
      training_schedule: [],
      is_virtual_profile: true
    };
  }

  const schedules = await prisma.trainingSchedule.findMany({
    where: { soldier_id: soldier.soldier_id },
    orderBy: { training_date: 'asc' }
  });

  return { ...soldier, training_schedule: schedules, is_virtual_profile: false };
}

async function updateMySoldierDetail(userId, payload = {}, actor = null) {
  const detail = await getMySoldierDetail(userId);
  if (!detail || detail.is_virtual_profile || !detail.soldier_id || String(detail.soldier_id).startsWith('virtual-')) {
    const error = new Error('Không thể cập nhật hồ sơ quân nhân ảo. Vui lòng liên hệ quản trị viên để tạo hồ sơ chính thức.');
    error.status = 400;
    throw error;
  }

  const editableFields = [
    'full_name',
    'contact_phone',
    'work_email',
    'unit',
    'position',
    'address',
    'soldier_photo'
  ];

  const updates = {};
  for (const field of editableFields) {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      const value = payload[field];
      updates[field] = value === '' ? null : value;
    }
  }

  if (!Object.keys(updates).length) {
    return detail;
  }

  const updated = await prisma.soldier.update({
    where: { soldier_id: detail.soldier_id },
    data: updates
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.self.update',
      target: detail.soldier_id,
      detail: 'Quân nhân tự cập nhật hồ sơ cá nhân'
    });
  }

  const schedules = await prisma.trainingSchedule.findMany({
    where: { soldier_id: updated.soldier_id },
    orderBy: { training_date: 'asc' }
  });

  return { ...updated, training_schedule: schedules, is_virtual_profile: false };
}

async function searchSoldiers(keyword = '') {
  if (!keyword) {
    return prisma.soldier.findMany({ orderBy: { created_at: 'desc' }, take: 20 });
  }
  return prisma.soldier.findMany({
    where: {
      OR: [
        { full_name: { contains: keyword, mode: 'insensitive' } },
        { service_number: { contains: keyword, mode: 'insensitive' } },
        { id_number: { contains: keyword, mode: 'insensitive' } }
      ]
    },
    take: 20
  });
}

async function assignSchedule(soldierId, schedulePayload, actor) {
  const schedule = await prisma.trainingSchedule.create({
    data: {
      schedule_id: uuid(),
      soldier_id,
      program_id: schedulePayload.program_id || null,
      training_date: schedulePayload.training_date,
      training_type: schedulePayload.training_type,
      location: schedulePayload.location || 'Trung tâm huấn luyện số 1',
      status: schedulePayload.status || 'Đã lên lịch',
      result_score: schedulePayload.result_score || null
    }
  });
  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'soldier.schedule.assign',
    target: soldierId,
    detail: 'Gán lịch huấn luyện'
  });
  return schedule;
}

async function removeSchedule(scheduleId, actor) {
  try {
    const schedule = await prisma.trainingSchedule.delete({ where: { schedule_id: scheduleId } });
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.schedule.remove',
      target: scheduleId,
      detail: 'Xóa lịch huấn luyện'
    });
    return schedule;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy lịch huấn luyện');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function sendBirthdayGreeting(soldierId, payload = {}, actor) {
  const id = String(soldierId || '').trim();
  if (!id) {
    const err = new Error('Thiếu mã quân nhân.');
    err.status = 400;
    throw err;
  }

  const soldier = await prisma.soldier.findUnique({
    where: { soldier_id: id },
    select: {
      soldier_id: true,
      full_name: true,
      service_number: true,
      rank: true,
      unit: true,
      work_email: true,
      date_of_birth: true
    }
  });

  if (!soldier) {
    const err = new Error('Không tìm thấy quân nhân.');
    err.status = 404;
    throw err;
  }

  const birthdayToday = isBirthdayToday(soldier.date_of_birth);
  const forceSend = ['true', '1', 'yes', 'on'].includes(String(payload.force_send || '').trim().toLowerCase());
  if (!birthdayToday && !forceSend) {
    const err = new Error('Hôm nay chưa đến sinh nhật quân nhân. Bật gửi mẫu để gửi thử.');
    err.status = 409;
    err.code = 'BIRTHDAY_NOT_TODAY';
    throw err;
  }

  const customMessage = String(payload.custom_message || '').trim();
  const recipientEmail = String(payload.email || soldier.work_email || '').trim();
  const emailResult = await sendBirthdayGreetingEmail({
    soldier,
    recipientEmail,
    customMessage
  });

  await recordAudit({
    actorId: actor?.user_id,
    actorRole: actor?.role,
    action: 'soldier.birthday.send',
    target: soldier.soldier_id,
    detail: `Gửi lời chúc sinh nhật tới ${recipientEmail}`,
    metadata: {
      message_id: emailResult?.messageId || null,
      provider: emailResult?.provider || null,
      birthday_today: birthdayToday
    }
  });

  return {
    ok: true,
    birthday_today: birthdayToday,
    forced: !birthdayToday && forceSend,
    soldier_id: soldier.soldier_id,
    soldier_name: soldier.full_name,
    service_number: soldier.service_number,
    recipient_email: recipientEmail,
    provider: emailResult?.provider || null,
    message_id: emailResult?.messageId || null,
    sent_at: new Date().toISOString()
  };
}

function createHttpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function assertSoldierExists(soldierId) {
  const soldier = await prisma.soldier.findUnique({
    where: { soldier_id: soldierId },
    select: {
      soldier_id: true,
      full_name: true,
      service_number: true,
      unit: true,
      rank: true,
      status: true
    }
  });
  if (!soldier) {
    throw createHttpError('Không tìm thấy quân nhân', 404);
  }
  return soldier;
}

function parseDecisionDate(value, fieldLabel = 'decision_date') {
  const raw = String(value || '').trim();
  if (!raw) {
    throw createHttpError(`Thiếu trường bắt buộc: ${fieldLabel}`, 400);
  }
  if (!/^\d{4}-\d{2}-\d{2}(?:[T\s].*)?$/.test(raw)) {
    throw createHttpError(`Ngày không hợp lệ cho trường ${fieldLabel}. Định dạng hợp lệ: YYYY-MM-DD`, 400);
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw createHttpError(`Ngày không hợp lệ cho trường ${fieldLabel}`, 400);
  }
  return parsed;
}

const RECORD_ALLOWED_STATUS = new Set(['pending', 'approved', 'executed', 'revoked']);

const RECORD_FIELD_MAX_LENGTH = {
  decision_number: 120,
  issued_by: 180,
  reward_type: 140,
  violation_type: 140,
  disciplinary_action: 180,
  payroll_impact_type: 40,
  reason: 1000,
  level: 80,
  notes: 2000
};

const PAYROLL_IMPACT_TYPES = new Set(['bonus', 'deduction']);
const PAYROLL_IMPACT_CALC_TYPES = new Set(['fixed_amount', 'percent_base']);
const PAYROLL_IMPACT_SCOPES = new Set(['one-time', 'recurring']);
const RECORD_TARGET_TYPES = new Set(['individual', 'unit']);
const PERIOD_PATTERN = /^\d{4}-\d{2}$/;

function ensureStringLength(fieldName, value, maxLength, { required = false } = {}) {
  const normalized = String(value || '').trim();
  if (required && !normalized) {
    throw createHttpError(`Thiếu trường bắt buộc: ${fieldName}`, 400);
  }
  if (!required && !normalized) {
    return '';
  }
  if (normalized.length > maxLength) {
    throw createHttpError(`${fieldName} vượt quá ${maxLength} ký tự`, 400);
  }
  return normalized;
}

function normalizeRecordStatus(value, fallback = 'pending', { strict = false } = {}) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (RECORD_ALLOWED_STATUS.has(normalized)) return normalized;
  if (strict) {
    throw createHttpError('status không hợp lệ. Giá trị hợp lệ: pending, approved, executed, revoked', 400);
  }
  return fallback;
}

function parseOptionalDate(value, fieldLabel) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}(?:[T\s].*)?$/.test(raw)) {
    throw createHttpError(`Ngày không hợp lệ cho trường ${fieldLabel}. Định dạng hợp lệ: YYYY-MM-DD`, 400);
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw createHttpError(`Ngày không hợp lệ cho trường ${fieldLabel}`, 400);
  }
  return parsed;
}

function normalizeAttachments(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return value;
  try {
    const parsed = JSON.parse(String(value));
    if (Array.isArray(parsed) || (parsed && typeof parsed === 'object')) {
      return parsed;
    }
  } catch {
    // no-op
  }
  throw createHttpError('attachments phải là JSON hợp lệ', 400);
}

function parseImpactEnabled(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value > 0;
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'y';
}

function parseImpactType(value, fallback) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (!PAYROLL_IMPACT_TYPES.has(normalized)) {
    throw createHttpError('payroll_impact_type không hợp lệ. Giá trị hợp lệ: bonus, deduction', 400);
  }
  return normalized;
}

function parseImpactAmount(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw createHttpError('payroll_impact_amount phải là số không âm', 400);
  }
  return Math.round(parsed);
}

function parseImpactValue(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw createHttpError('payroll_impact_value phải là số không âm', 400);
  }
  return parsed;
}

function parseImpactCalcType(value, fallback = 'fixed_amount') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (!PAYROLL_IMPACT_CALC_TYPES.has(normalized)) {
    throw createHttpError('payroll_impact_calc_type không hợp lệ. Giá trị hợp lệ: fixed_amount, percent_base', 400);
  }
  return normalized;
}

function parseImpactScope(value, fallback = 'one-time') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (!PAYROLL_IMPACT_SCOPES.has(normalized)) {
    throw createHttpError('payroll_impact_scope không hợp lệ. Giá trị hợp lệ: one-time, recurring', 400);
  }
  return normalized;
}

function parseImpactApplyStatuses(value) {
  if (value === undefined) return ['approved', 'executed'];
  const list = Array.isArray(value)
    ? value
    : String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  const normalized = list
    .map((item) => String(item || '').trim().toLowerCase())
    .filter((item) => RECORD_ALLOWED_STATUS.has(item));
  if (!normalized.length) {
    throw createHttpError('payroll_impact_apply_statuses phải chứa tối thiểu một trạng thái hợp lệ', 400);
  }
  return Array.from(new Set(normalized));
}

function parseImpactPeriod(value, fieldName) {
  const normalized = String(value || '').trim();
  if (!normalized) return null;
  if (!PERIOD_PATTERN.test(normalized)) {
    throw createHttpError(`${fieldName} phải theo định dạng YYYY-MM`, 400);
  }
  return normalized;
}

function validateImpactPeriodRange(startPeriod, endPeriod) {
  if (!startPeriod || !endPeriod) return;
  if (startPeriod > endPeriod) {
    throw createHttpError('payroll_impact_start_period không được lớn hơn payroll_impact_end_period', 400);
  }
}

function validateEffectiveRange(fromDate, toDate) {
  if (fromDate && toDate && fromDate > toDate) {
    throw createHttpError('effective_from không được lớn hơn effective_to', 400);
  }
}

function buildRecordDateWhere(filters = {}) {
  const decisionFrom = String(filters.decision_from || '').trim();
  const decisionTo = String(filters.decision_to || '').trim();
  const dateWhere = {};
  if (decisionFrom) {
    const fromDate = new Date(decisionFrom);
    if (!Number.isNaN(fromDate.getTime())) {
      dateWhere.gte = fromDate;
    }
  }
  if (decisionTo) {
    const toDate = new Date(decisionTo);
    if (!Number.isNaN(toDate.getTime())) {
      toDate.setHours(23, 59, 59, 999);
      dateWhere.lte = toDate;
    }
  }
  return Object.keys(dateWhere).length ? dateWhere : null;
}

function parseListPaginationAndSort(filters = {}, allowedSortBy = ['decision_date', 'created_at']) {
  const pageRaw = Number(filters.page);
  const pageSizeRaw = Number(filters.pageSize);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;
  const pageSize = Number.isFinite(pageSizeRaw) && pageSizeRaw > 0
    ? Math.min(100, Math.floor(pageSizeRaw))
    : 20;

  const sortByCandidate = String(filters.sortBy || '').trim();
  const sortBy = allowedSortBy.includes(sortByCandidate) ? sortByCandidate : 'decision_date';
  const sortOrder = String(filters.sortOrder || 'desc').trim().toLowerCase() === 'asc' ? 'asc' : 'desc';
  return {
    page,
    pageSize,
    sortBy,
    sortOrder,
    skip: (page - 1) * pageSize,
    take: pageSize
  };
}

function stringifyCsvCell(value) {
  const text = String(value === undefined || value === null ? '' : value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsv(columns = [], rows = []) {
  const header = columns.map((col) => stringifyCsvCell(col.label)).join(',');
  const lines = rows.map((row) => columns.map((col) => stringifyCsvCell(row[col.key])).join(','));
  return [header, ...lines].join('\n');
}

function normalizeTargetType(value, fallback = 'individual') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (!RECORD_TARGET_TYPES.has(normalized)) {
    throw createHttpError('target_type không hợp lệ. Giá trị hợp lệ: individual, unit', 400);
  }
  return normalized;
}

function normalizeTargetUnit(value, { required = false } = {}) {
  const normalized = String(value || '').trim();
  if (required && !normalized) {
    throw createHttpError('Thiếu trường bắt buộc: target_unit', 400);
  }
  return normalized;
}

function isMissingTargetingSchemaError(error) {
  if (!error) return false;
  if (error.code === 'P2022') return true;
  const message = String(error.message || '').toLowerCase();
  return message.includes('target_type')
    || message.includes('target_unit')
    || message.includes('target_soldier_id')
    || message.includes('source_scope_id')
    || message.includes('unknown argument')
    || message.includes('column') && message.includes('does not exist');
}

function isLegacyTargetFilterUnsupported(filters = {}) {
  const targetType = String(filters.target_type || '').trim().toLowerCase();
  const targetUnit = String(filters.target_unit || '').trim();
  return targetType === 'unit' || Boolean(targetUnit);
}

function isMissingPayrollImpactSchemaError(error) {
  if (!error) return false;
  if (error.code === 'P2022' || error.code === 'P2021') return true;
  const message = String(error.message || '').toLowerCase();
  return message.includes('payroll_impact_')
    || (message.includes('column') && message.includes('does not exist') && message.includes('payroll'))
    || message.includes('unknown argument') && message.includes('payroll_impact_');
}

function isMissingPayrollAdjustmentSchemaError(error) {
  if (!error) return false;
  if (error.code === 'P2022' || error.code === 'P2021') return true;
  const message = String(error.message || '').toLowerCase();
  return message.includes('payroll_adjustments')
    || (message.includes('relation') && message.includes('does not exist') && message.includes('payroll'))
    || message.includes('source_type')
    || message.includes('source_record_id');
}

function isMissingTableError(error, tableName = '') {
  if (!error) return false;
  if (error.code !== 'P2021') return false;
  const message = String(error.message || '').toLowerCase();
  const normalizedTable = String(tableName || '').trim().toLowerCase();
  if (!normalizedTable) {
    return message.includes('does not exist');
  }
  return message.includes(normalizedTable) || message.includes(`public.${normalizedTable}`);
}

function isMissingRewardTableError(error) {
  return isMissingTableError(error, 'reward_records');
}

function isMissingDisciplineTableError(error) {
  return isMissingTableError(error, 'disciplinary_records');
}

let ensureRewardDisciplineSchemaPromise = null;
async function ensureRewardDisciplineSchema() {
  if (ensureRewardDisciplineSchemaPromise) {
    return ensureRewardDisciplineSchemaPromise;
  }

  ensureRewardDisciplineSchemaPromise = (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS reward_records (
        reward_id UUID PRIMARY KEY,
        soldier_id TEXT NOT NULL,
        target_type TEXT NOT NULL DEFAULT 'individual',
        target_soldier_id TEXT NOT NULL DEFAULT '',
        target_unit TEXT NOT NULL DEFAULT '',
        source_scope_id TEXT NULL,
        decision_number TEXT NOT NULL,
        decision_date TIMESTAMPTZ NOT NULL,
        issued_by TEXT NULL,
        attachments JSONB NULL,
        effective_from TIMESTAMPTZ NULL,
        effective_to TIMESTAMPTZ NULL,
        reward_type TEXT NOT NULL,
        reason TEXT NOT NULL,
        level TEXT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        notes TEXT NULL,
        payroll_impact_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        payroll_impact_type TEXT NULL,
        payroll_impact_calc_type TEXT NULL DEFAULT 'fixed_amount',
        payroll_impact_scope TEXT NULL DEFAULT 'one-time',
        payroll_impact_apply_statuses TEXT[] NOT NULL DEFAULT ARRAY['approved','executed']::TEXT[],
        payroll_impact_value DOUBLE PRECISION NULL,
        payroll_impact_amount INTEGER NULL,
        payroll_impact_start_period TEXT NULL,
        payroll_impact_end_period TEXT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT reward_records_soldier_fk
          FOREIGN KEY (soldier_id) REFERENCES soldiers(soldier_id) ON DELETE CASCADE
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS disciplinary_records (
        disciplinary_id UUID PRIMARY KEY,
        soldier_id TEXT NOT NULL,
        target_type TEXT NOT NULL DEFAULT 'individual',
        target_soldier_id TEXT NOT NULL DEFAULT '',
        target_unit TEXT NOT NULL DEFAULT '',
        source_scope_id TEXT NULL,
        decision_number TEXT NOT NULL,
        decision_date TIMESTAMPTZ NOT NULL,
        issued_by TEXT NULL,
        attachments JSONB NULL,
        effective_from TIMESTAMPTZ NULL,
        effective_to TIMESTAMPTZ NULL,
        violation_type TEXT NOT NULL,
        reason TEXT NOT NULL,
        disciplinary_action TEXT NOT NULL,
        level TEXT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        notes TEXT NULL,
        payroll_impact_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        payroll_impact_type TEXT NULL,
        payroll_impact_calc_type TEXT NULL DEFAULT 'fixed_amount',
        payroll_impact_scope TEXT NULL DEFAULT 'one-time',
        payroll_impact_apply_statuses TEXT[] NOT NULL DEFAULT ARRAY['approved','executed']::TEXT[],
        payroll_impact_value DOUBLE PRECISION NULL,
        payroll_impact_amount INTEGER NULL,
        payroll_impact_start_period TEXT NULL,
        payroll_impact_end_period TEXT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT disciplinary_records_soldier_fk
          FOREIGN KEY (soldier_id) REFERENCES soldiers(soldier_id) ON DELETE CASCADE
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS reward_records_soldier_decision_unique
      ON reward_records (soldier_id, decision_number, decision_date);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS reward_records_target_decision_unique
      ON reward_records (target_type, target_soldier_id, target_unit, decision_number, decision_date);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS reward_records_status_idx ON reward_records (status);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS reward_records_decision_date_idx ON reward_records (decision_date);
    `);

    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS disciplinary_records_soldier_decision_unique
      ON disciplinary_records (soldier_id, decision_number, decision_date);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS disciplinary_records_target_decision_unique
      ON disciplinary_records (target_type, target_soldier_id, target_unit, decision_number, decision_date);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS disciplinary_records_status_idx ON disciplinary_records (status);
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS disciplinary_records_decision_date_idx ON disciplinary_records (decision_date);
    `);
  })();

  try {
    await ensureRewardDisciplineSchemaPromise;
  } finally {
    ensureRewardDisciplineSchemaPromise = null;
  }
}

function stripTargetingFields(data = {}) {
  const next = { ...data };
  delete next.target_type;
  delete next.target_soldier_id;
  delete next.target_unit;
  delete next.source_scope_id;
  return next;
}

function stripPayrollImpactFields(data = {}) {
  const next = { ...data };
  delete next.payroll_impact_enabled;
  delete next.payroll_impact_type;
  delete next.payroll_impact_calc_type;
  delete next.payroll_impact_scope;
  delete next.payroll_impact_apply_statuses;
  delete next.payroll_impact_value;
  delete next.payroll_impact_amount;
  delete next.payroll_impact_start_period;
  delete next.payroll_impact_end_period;
  return next;
}

async function safeUpsertSourceAdjustments(params = {}) {
  try {
    await upsertSourceAdjustments(params);
  } catch (error) {
    if (isMissingPayrollAdjustmentSchemaError(error) || isMissingPayrollImpactSchemaError(error)) {
      return;
    }
    throw error;
  }
}

async function safeReverseSourceAdjustments(params = {}) {
  try {
    await reverseSourceAdjustments(params);
  } catch (error) {
    if (isMissingPayrollAdjustmentSchemaError(error)) {
      return;
    }
    throw error;
  }
}

async function createRewardRecordCompat(tx, { soldier, targetInfo, normalized, forceLegacyTargeting = false }) {
  const fullData = {
    reward_id: uuid(),
    soldier_id: soldier.soldier_id,
    target_type: targetInfo.targetType,
    target_soldier_id: targetInfo.targetType === 'individual' ? soldier.soldier_id : '',
    target_unit: targetInfo.targetType === 'unit' ? targetInfo.targetUnit : '',
    source_scope_id: targetInfo.sourceScopeId,
    ...normalized
  };

  const createWithData = (data) => tx.rewardRecord.create({ data });

  const dataNoTarget = stripTargetingFields(fullData);
  const dataNoTargetNoPayroll = stripPayrollImpactFields(dataNoTarget);
  const dataFullNoPayroll = stripPayrollImpactFields(fullData);

  if (forceLegacyTargeting) {
    try {
      return await createWithData(dataNoTarget);
    } catch (errLegacy) {
      if (isMissingPayrollImpactSchemaError(errLegacy)) {
        return createWithData(dataNoTargetNoPayroll);
      }
      throw errLegacy;
    }
  }

  try {
    return await createWithData(fullData);
  } catch (error) {
    if (error?.code === 'P2002') throw error;
    if (isMissingTargetingSchemaError(error)) {
      try {
        return await createWithData(dataNoTarget);
      } catch (errNoTarget) {
        if (isMissingPayrollImpactSchemaError(errNoTarget)) {
          return createWithData(dataNoTargetNoPayroll);
        }
        throw errNoTarget;
      }
    }
    if (isMissingPayrollImpactSchemaError(error)) {
      return createWithData(dataFullNoPayroll);
    }
    throw error;
  }
}

async function createDisciplinaryRecordCompat(tx, { soldier, targetInfo, normalized, forceLegacyTargeting = false }) {
  const fullData = {
    disciplinary_id: uuid(),
    soldier_id: soldier.soldier_id,
    target_type: targetInfo.targetType,
    target_soldier_id: targetInfo.targetType === 'individual' ? soldier.soldier_id : '',
    target_unit: targetInfo.targetType === 'unit' ? targetInfo.targetUnit : '',
    source_scope_id: targetInfo.sourceScopeId,
    ...normalized
  };

  const createWithData = (data) => tx.disciplinaryRecord.create({ data });

  const dataNoTarget = stripTargetingFields(fullData);
  const dataNoTargetNoPayroll = stripPayrollImpactFields(dataNoTarget);
  const dataFullNoPayroll = stripPayrollImpactFields(fullData);

  if (forceLegacyTargeting) {
    try {
      return await createWithData(dataNoTarget);
    } catch (errLegacy) {
      if (isMissingPayrollImpactSchemaError(errLegacy)) {
        return createWithData(dataNoTargetNoPayroll);
      }
      throw errLegacy;
    }
  }

  try {
    return await createWithData(fullData);
  } catch (error) {
    if (error?.code === 'P2002') throw error;
    if (isMissingTargetingSchemaError(error)) {
      try {
        return await createWithData(dataNoTarget);
      } catch (errNoTarget) {
        if (isMissingPayrollImpactSchemaError(errNoTarget)) {
          return createWithData(dataNoTargetNoPayroll);
        }
        throw errNoTarget;
      }
    }
    if (isMissingPayrollImpactSchemaError(error)) {
      return createWithData(dataFullNoPayroll);
    }
    throw error;
  }
}

function sanitizeLegacyTargetingWhere(where = {}) {
  const next = { ...where };
  delete next.target_type;
  delete next.target_unit;
  delete next.target_soldier_id;
  delete next.source_scope_id;
  if (Array.isArray(next.OR)) {
    next.OR = next.OR.filter((clause) => {
      if (!clause || typeof clause !== 'object') return false;
      if (Object.prototype.hasOwnProperty.call(clause, 'soldier')) return false;
      if (Object.prototype.hasOwnProperty.call(clause, 'target_unit')) return false;
      if (Object.prototype.hasOwnProperty.call(clause, 'target_type')) return false;
      return true;
    });
    if (!next.OR.length) delete next.OR;
  }
  return next;
}

async function listSoldiersByUnit(targetUnit) {
  const unitName = normalizeTargetUnit(targetUnit, { required: true });
  const items = await prisma.soldier.findMany({
    where: {
      unit: { equals: unitName, mode: 'insensitive' },
      status: { in: ['active', 'training', 'reserve'] }
    },
    select: {
      soldier_id: true,
      service_number: true,
      full_name: true,
      unit: true,
      rank: true,
      status: true
    },
    orderBy: [{ rank: 'asc' }, { full_name: 'asc' }]
  });

  if (!items.length) {
    throw createHttpError('Không có quân nhân hợp lệ trong đơn vị đã chọn', 400);
  }

  return items;
}

async function resolveRecordTargets(payload = {}, fallbackSoldierId = '') {
  const targetType = normalizeTargetType(payload.target_type, 'individual');

  if (targetType === 'individual') {
    const soldierId = String(payload.target_soldier_id || payload.soldier_id || fallbackSoldierId || '').trim();
    if (!soldierId) {
      throw createHttpError('Thiếu trường bắt buộc: target_soldier_id', 400);
    }
    const soldier = await assertSoldierExists(soldierId);
    return {
      targetType,
      targetUnit: '',
      targetSoldierId: soldierId,
      soldiers: [soldier],
      sourceScopeId: null
    };
  }

  const unitName = normalizeTargetUnit(payload.target_unit, { required: true });
  const soldiers = await listSoldiersByUnit(unitName);
  return {
    targetType,
    targetUnit: unitName,
    targetSoldierId: '',
    soldiers,
    sourceScopeId: uuid()
  };
}

function buildTargetPreviewPayload(targetInfo) {
  const soldiers = Array.isArray(targetInfo?.soldiers) ? targetInfo.soldiers : [];
  return {
    target_type: targetInfo?.targetType || 'individual',
    target_unit: targetInfo?.targetUnit || '',
    target_soldier_id: targetInfo?.targetSoldierId || '',
    impacted_count: soldiers.length,
    impacted_soldiers: soldiers.map((item) => ({
      soldier_id: item.soldier_id,
      service_number: item.service_number,
      full_name: item.full_name,
      rank: item.rank,
      unit: item.unit,
      status: item.status
    }))
  };
}

async function getRewardDisciplineLookups() {
  return {
    target_types: [
      { value: 'individual', label: 'Cá nhân' },
      { value: 'unit', label: 'Đơn vị' }
    ],
    reward_types: ['Giấy khen đơn vị', 'Bằng khen Bộ tư lệnh', 'Huân chương chiến công', 'Thưởng đột xuất'],
    reward_levels: ['Tiểu đội', 'Trung đội', 'Đại đội', 'Tiểu đoàn', 'Trung đoàn', 'Sư đoàn', 'Quân khu'],
    discipline_types: ['Vi phạm giờ giấc', 'Vi phạm quy trình trực', 'Báo cáo chậm', 'Vi phạm nội vụ'],
    discipline_actions: ['Khiển trách', 'Cảnh cáo', 'Phê bình trước đơn vị', 'Hạ mức thi đua'],
    levels: ['Tiểu đội', 'Trung đội', 'Đại đội', 'Tiểu đoàn', 'Trung đoàn', 'Sư đoàn', 'Quân khu'],
    statuses: ['pending', 'approved', 'executed', 'revoked'],
    issued_by: ['Bộ tư lệnh', 'Chỉ huy quân khu', 'Chỉ huy sư đoàn', 'Chỉ huy trung đoàn', 'Hội đồng thi đua', 'Hội đồng kỷ luật'],
    payroll: {
      impact_types: ['bonus', 'deduction'],
      calc_types: ['fixed_amount', 'percent_base'],
      scopes: ['one-time', 'recurring']
    },
    todo: 'TODO: replace static lookup payload with master-data service endpoint'
  };
}

async function previewRewardDisciplineTargets(filters = {}) {
  const targetType = normalizeTargetType(filters.target_type, 'individual');
  if (targetType === 'individual') {
    const soldierId = String(filters.target_soldier_id || filters.soldier_id || '').trim();
    if (!soldierId) {
      return {
        target_type: 'individual',
        target_unit: '',
        target_soldier_id: '',
        impacted_count: 0,
        impacted_soldiers: []
      };
    }
    const soldier = await assertSoldierExists(soldierId);
    return buildTargetPreviewPayload({
      targetType,
      targetUnit: normalizeTargetUnit(filters.target_unit || soldier.unit || ''),
      targetSoldierId: soldierId,
      soldiers: [soldier]
    });
  }

  const targetUnit = normalizeTargetUnit(filters.target_unit, { required: true });
  const soldiers = await listSoldiersByUnit(targetUnit);
  const keyword = String(filters.keyword || '').trim().toLowerCase();
  const filtered = keyword
    ? soldiers.filter((item) => `${item.service_number} ${item.full_name} ${item.rank} ${item.unit}`.toLowerCase().includes(keyword))
    : soldiers;
  return buildTargetPreviewPayload({
    targetType,
    targetUnit,
    targetSoldierId: '',
    soldiers: filtered
  });
}

function normalizeRewardCreatePayload(payload = {}) {
  const effectiveFrom = parseOptionalDate(payload.effective_from, 'effective_from');
  const effectiveTo = parseOptionalDate(payload.effective_to, 'effective_to');
  validateEffectiveRange(effectiveFrom, effectiveTo);
  const payrollImpactEnabled = parseImpactEnabled(payload.payroll_impact_enabled);
  const payrollImpactScope = parseImpactScope(payload.payroll_impact_scope, 'one-time');
  const payrollImpactCalcType = parseImpactCalcType(payload.payroll_impact_calc_type, 'fixed_amount');
  const payrollImpactValue = parseImpactValue(payload.payroll_impact_value);
  const payrollImpactAmount = parseImpactAmount(payload.payroll_impact_amount);
  const payrollImpactStartPeriod = parseImpactPeriod(payload.payroll_impact_start_period, 'payroll_impact_start_period');
  const payrollImpactEndPeriod = payrollImpactScope === 'one-time'
    ? payrollImpactStartPeriod
    : parseImpactPeriod(payload.payroll_impact_end_period, 'payroll_impact_end_period');
  validateImpactPeriodRange(payrollImpactStartPeriod, payrollImpactEndPeriod);
  if (payrollImpactCalcType === 'percent_base' && payrollImpactValue !== null && payrollImpactValue > 100) {
    throw createHttpError('payroll_impact_value cho percent_base không được vượt quá 100', 400);
  }
  return {
    decision_number: ensureStringLength('decision_number', payload.decision_number, RECORD_FIELD_MAX_LENGTH.decision_number, { required: true }),
    decision_date: parseDecisionDate(payload.decision_date),
    issued_by: ensureStringLength('issued_by', payload.issued_by, RECORD_FIELD_MAX_LENGTH.issued_by) || null,
    attachments: normalizeAttachments(payload.attachments),
    effective_from: effectiveFrom,
    effective_to: effectiveTo,
    reward_type: ensureStringLength('reward_type', payload.reward_type, RECORD_FIELD_MAX_LENGTH.reward_type, { required: true }),
    reason: ensureStringLength('reason', payload.reason, RECORD_FIELD_MAX_LENGTH.reason, { required: true }),
    level: ensureStringLength('level', payload.level, RECORD_FIELD_MAX_LENGTH.level) || null,
    status: normalizeRecordStatus(payload.status, 'pending', { strict: true }),
    notes: ensureStringLength('notes', payload.notes, RECORD_FIELD_MAX_LENGTH.notes) || null,
    payroll_impact_enabled: payrollImpactEnabled,
    payroll_impact_type: parseImpactType(payload.payroll_impact_type, 'bonus'),
    payroll_impact_calc_type: payrollImpactCalcType,
    payroll_impact_scope: payrollImpactScope,
    payroll_impact_apply_statuses: parseImpactApplyStatuses(payload.payroll_impact_apply_statuses),
    payroll_impact_value: payrollImpactValue,
    payroll_impact_amount: payrollImpactAmount,
    payroll_impact_start_period: payrollImpactStartPeriod,
    payroll_impact_end_period: payrollImpactEndPeriod
  };
}

function normalizeDisciplinaryCreatePayload(payload = {}) {
  const effectiveFrom = parseOptionalDate(payload.effective_from, 'effective_from');
  const effectiveTo = parseOptionalDate(payload.effective_to, 'effective_to');
  validateEffectiveRange(effectiveFrom, effectiveTo);
  const payrollImpactEnabled = parseImpactEnabled(payload.payroll_impact_enabled);
  const payrollImpactScope = parseImpactScope(payload.payroll_impact_scope, 'one-time');
  const payrollImpactCalcType = parseImpactCalcType(payload.payroll_impact_calc_type, 'fixed_amount');
  const payrollImpactValue = parseImpactValue(payload.payroll_impact_value);
  const payrollImpactAmount = parseImpactAmount(payload.payroll_impact_amount);
  const payrollImpactStartPeriod = parseImpactPeriod(payload.payroll_impact_start_period, 'payroll_impact_start_period');
  const payrollImpactEndPeriod = payrollImpactScope === 'one-time'
    ? payrollImpactStartPeriod
    : parseImpactPeriod(payload.payroll_impact_end_period, 'payroll_impact_end_period');
  validateImpactPeriodRange(payrollImpactStartPeriod, payrollImpactEndPeriod);
  if (payrollImpactCalcType === 'percent_base' && payrollImpactValue !== null && payrollImpactValue > 100) {
    throw createHttpError('payroll_impact_value cho percent_base không được vượt quá 100', 400);
  }
  return {
    decision_number: ensureStringLength('decision_number', payload.decision_number, RECORD_FIELD_MAX_LENGTH.decision_number, { required: true }),
    decision_date: parseDecisionDate(payload.decision_date),
    issued_by: ensureStringLength('issued_by', payload.issued_by, RECORD_FIELD_MAX_LENGTH.issued_by) || null,
    attachments: normalizeAttachments(payload.attachments),
    effective_from: effectiveFrom,
    effective_to: effectiveTo,
    violation_type: ensureStringLength('violation_type', payload.violation_type, RECORD_FIELD_MAX_LENGTH.violation_type, { required: true }),
    reason: ensureStringLength('reason', payload.reason, RECORD_FIELD_MAX_LENGTH.reason, { required: true }),
    disciplinary_action: ensureStringLength('disciplinary_action', payload.disciplinary_action, RECORD_FIELD_MAX_LENGTH.disciplinary_action, { required: true }),
    level: ensureStringLength('level', payload.level, RECORD_FIELD_MAX_LENGTH.level) || null,
    status: normalizeRecordStatus(payload.status, 'pending', { strict: true }),
    notes: ensureStringLength('notes', payload.notes, RECORD_FIELD_MAX_LENGTH.notes) || null,
    payroll_impact_enabled: payrollImpactEnabled,
    payroll_impact_type: parseImpactType(payload.payroll_impact_type, 'deduction'),
    payroll_impact_calc_type: payrollImpactCalcType,
    payroll_impact_scope: payrollImpactScope,
    payroll_impact_apply_statuses: parseImpactApplyStatuses(payload.payroll_impact_apply_statuses),
    payroll_impact_value: payrollImpactValue,
    payroll_impact_amount: payrollImpactAmount,
    payroll_impact_start_period: payrollImpactStartPeriod,
    payroll_impact_end_period: payrollImpactEndPeriod
  };
}

async function listRewardRecords(soldierId, filters = {}, _retry = false) {
  await assertSoldierExists(soldierId);
  const where = { soldier_id: soldierId };

  const status = String(filters.status || '').trim().toLowerCase();
  if (status && status !== 'all') {
    where.status = normalizeRecordStatus(status, status, { strict: true });
  }

  const rewardType = String(filters.reward_type || '').trim();
  if (rewardType) {
    where.reward_type = { contains: rewardType, mode: 'insensitive' };
  }

  const keyword = String(filters.keyword || '').trim();
  if (keyword) {
    where.OR = [
      { decision_number: { contains: keyword, mode: 'insensitive' } },
      { reward_type: { contains: keyword, mode: 'insensitive' } },
      { reason: { contains: keyword, mode: 'insensitive' } },
      { issued_by: { contains: keyword, mode: 'insensitive' } }
    ];
  }

  const dateWhere = buildRecordDateWhere(filters);
  if (dateWhere) {
    where.decision_date = dateWhere;
  }

  const pagination = parseListPaginationAndSort(
    filters,
    ['decision_date', 'created_at', 'updated_at', 'decision_number', 'status', 'reward_type']
  );

  let items = [];
  let total = 0;
  try {
    [items, total] = await prisma.$transaction([
      prisma.rewardRecord.findMany({
        where,
        orderBy: [{ [pagination.sortBy]: pagination.sortOrder }, { created_at: 'desc' }],
        skip: pagination.skip,
        take: pagination.take
      }),
      prisma.rewardRecord.count({ where })
    ]);
  } catch (error) {
    if (!_retry && isMissingRewardTableError(error)) {
      await ensureRewardDisciplineSchema();
      return listRewardRecords(soldierId, filters, true);
    }
    throw error;
  }

  return {
    items,
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
    sortBy: pagination.sortBy,
    sortOrder: pagination.sortOrder,
    totalPages: Math.max(1, Math.ceil(total / pagination.pageSize))
  };
}

async function listRewardRecordsByTarget(filters = {}, _retry = false) {
  const where = {};

  const status = String(filters.status || '').trim().toLowerCase();
  if (status && status !== 'all') {
    where.status = normalizeRecordStatus(status, status, { strict: true });
  }

  const targetType = String(filters.target_type || '').trim().toLowerCase();
  if (targetType && targetType !== 'all') {
    where.target_type = normalizeTargetType(targetType, 'individual');
  }

  const targetUnit = String(filters.target_unit || '').trim();
  if (targetUnit) {
    where.target_unit = { contains: targetUnit, mode: 'insensitive' };
  }

  const soldierId = String(filters.soldier_id || filters.target_soldier_id || '').trim();
  if (soldierId) {
    where.soldier_id = soldierId;
  }

  const rewardType = String(filters.reward_type || '').trim();
  if (rewardType) {
    where.reward_type = { contains: rewardType, mode: 'insensitive' };
  }

  const keyword = String(filters.keyword || '').trim();
  if (keyword) {
    where.OR = [
      { decision_number: { contains: keyword, mode: 'insensitive' } },
      { reward_type: { contains: keyword, mode: 'insensitive' } },
      { reason: { contains: keyword, mode: 'insensitive' } },
      { issued_by: { contains: keyword, mode: 'insensitive' } },
      { target_unit: { contains: keyword, mode: 'insensitive' } },
      { soldier: { full_name: { contains: keyword, mode: 'insensitive' } } },
      { soldier: { service_number: { contains: keyword, mode: 'insensitive' } } }
    ];
  }

  const dateWhere = buildRecordDateWhere(filters);
  if (dateWhere) {
    where.decision_date = dateWhere;
  }

  const pagination = parseListPaginationAndSort(
    filters,
    ['decision_date', 'created_at', 'updated_at', 'decision_number', 'status', 'reward_type', 'target_type', 'target_unit']
  );

  try {
    const [items, total] = await prisma.$transaction([
      prisma.rewardRecord.findMany({
        where,
        include: {
          soldier: {
            select: {
              soldier_id: true,
              service_number: true,
              full_name: true,
              rank: true,
              unit: true
            }
          }
        },
        orderBy: [{ [pagination.sortBy]: pagination.sortOrder }, { created_at: 'desc' }],
        skip: pagination.skip,
        take: pagination.take
      }),
      prisma.rewardRecord.count({ where })
    ]);

    return {
      items,
      total,
      page: pagination.page,
      pageSize: pagination.pageSize,
      sortBy: pagination.sortBy,
      sortOrder: pagination.sortOrder,
      totalPages: Math.max(1, Math.ceil(total / pagination.pageSize))
    };
  } catch (error) {
    if (!_retry && isMissingRewardTableError(error)) {
      await ensureRewardDisciplineSchema();
      return listRewardRecordsByTarget(filters, true);
    }

    if (!isMissingTargetingSchemaError(error)) {
      throw error;
    }

    if (isLegacyTargetFilterUnsupported(filters)) {
      return {
        items: [],
        total: 0,
        page: pagination.page,
        pageSize: pagination.pageSize,
        sortBy: pagination.sortBy,
        sortOrder: pagination.sortOrder,
        totalPages: 1
      };
    }

    const legacyWhere = sanitizeLegacyTargetingWhere(where);

    const legacySortBy = ['target_type', 'target_unit'].includes(pagination.sortBy) ? 'decision_date' : pagination.sortBy;

    let legacyItems = [];
    let legacyTotal = 0;
    try {
      const result = await prisma.$transaction([
        prisma.rewardRecord.findMany({
          where: legacyWhere,
          include: {
            soldier: {
              select: {
                soldier_id: true,
                service_number: true,
                full_name: true,
                rank: true,
                unit: true
              }
            }
          },
          orderBy: [{ [legacySortBy]: pagination.sortOrder }, { created_at: 'desc' }],
          skip: pagination.skip,
          take: pagination.take
        }),
        prisma.rewardRecord.count({ where: legacyWhere })
      ]);
      legacyItems = result[0];
      legacyTotal = result[1];
    } catch {
      const result = await prisma.$transaction([
        prisma.rewardRecord.findMany({
          where: legacyWhere,
          orderBy: [{ [legacySortBy]: pagination.sortOrder }, { created_at: 'desc' }],
          skip: pagination.skip,
          take: pagination.take
        }),
        prisma.rewardRecord.count({ where: legacyWhere })
      ]);
      legacyItems = result[0];
      legacyTotal = result[1];
    }

    return {
      items: legacyItems.map((item) => ({
        ...item,
        target_type: 'individual',
        target_soldier_id: item.soldier_id,
        target_unit: '',
        source_scope_id: null
      })),
      total: legacyTotal,
      page: pagination.page,
      pageSize: pagination.pageSize,
      sortBy: pagination.sortBy,
      sortOrder: pagination.sortOrder,
      totalPages: Math.max(1, Math.ceil(legacyTotal / pagination.pageSize))
    };
  }
}

async function createRewardRecordByTarget(payload = {}, actor = null, _retry = false) {
  const normalized = normalizeRewardCreatePayload(payload);
  const targetInfo = await resolveRecordTargets(payload, payload.soldier_id);
  const createdRecords = [];
  let forceLegacyTargeting = false;

  try {
    await prisma.$transaction(async (tx) => {
      for (const soldier of targetInfo.soldiers) {
        const created = await createRewardRecordCompat(tx, {
          soldier,
          targetInfo,
          normalized,
          forceLegacyTargeting
        });
        if (!Object.prototype.hasOwnProperty.call(created || {}, 'target_type')) {
          forceLegacyTargeting = true;
        }
        createdRecords.push(created);
      }
    });
  } catch (error) {
    if (error?.code === 'P2002') {
      throw createHttpError('Trùng quyết định cho đối tượng áp dụng đã chọn ở cùng ngày', 400);
    }
    if (!_retry && isMissingRewardTableError(error)) {
      await ensureRewardDisciplineSchema();
      return createRewardRecordByTarget(payload, actor, true);
    }
    if (isMissingTargetingSchemaError(error)) {
      throw createHttpError('Cơ sở dữ liệu chưa cập nhật trường mục tiêu khen thưởng. Vui lòng chạy migration mới nhất.', 503);
    }
    throw error;
  }

  for (const record of createdRecords) {
    await safeUpsertSourceAdjustments({ sourceType: 'reward', sourceRecord: record, actor });
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.reward.create.targeted',
      target: targetInfo.targetType === 'unit' ? targetInfo.targetUnit : targetInfo.targetSoldierId,
      detail: `Tạo ${createdRecords.length} hồ sơ khen thưởng theo đối tượng ${targetInfo.targetType}`,
      metadata: {
        target_type: targetInfo.targetType,
        target_unit: targetInfo.targetUnit,
        impacted_count: createdRecords.length
      }
    });
  }

  // emit realtime event (one aggregated event)
  try {
    const realtime = require('../realtime');
    const event = realtime.buildEvent({
      event_type: 'reward.created',
      entity: 'reward',
      entity_id: createdRecords.length === 1 ? createdRecords[0].reward_id : null,
      changed_fields: ['created'],
      actor_id: actor?.user_id || null,
      scope: targetInfo.targetType === 'unit' ? targetInfo.targetUnit : targetInfo.targetSoldierId,
      payload: { created_count: createdRecords.length, items: createdRecords.map(r => ({ reward_id: r.reward_id, soldier_id: r.soldier_id })) }
    });
    realtime.emit(event);
  } catch (e) {
    // ignore
  }

  return {
    created_count: createdRecords.length,
    target_preview: buildTargetPreviewPayload(targetInfo),
    items: createdRecords
  };
}

async function createRewardRecord(soldierId, payload = {}, actor = null, _retry = false) {
  const soldier = await assertSoldierExists(soldierId);
  const normalized = normalizeRewardCreatePayload(payload);

  let created;
  try {
    created = await prisma.$transaction(async (tx) => createRewardRecordCompat(tx, {
      soldier,
      targetInfo: {
        targetType: 'individual',
        targetUnit: String(soldier.unit || '').trim(),
        targetSoldierId: soldierId,
        sourceScopeId: null
      },
      normalized
    }));
  } catch (error) {
    if (error?.code === 'P2002') {
      throw createHttpError('Trùng quyết định khen thưởng cho quân nhân ở cùng ngày', 400);
    }
    if (!_retry && isMissingRewardTableError(error)) {
      await ensureRewardDisciplineSchema();
      return createRewardRecord(soldierId, payload, actor, true);
    }
    throw error;
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.reward.create',
      target: created.reward_id,
      detail: `Thêm khen thưởng cho ${soldier.full_name} (${soldier.service_number})`
    });
  }

  await safeUpsertSourceAdjustments({
    sourceType: 'reward',
    sourceRecord: created,
    actor
  });

  return created;
}

async function updateRewardRecord(soldierId, rewardId, payload = {}, actor = null, _retry = false) {
  await assertSoldierExists(soldierId);
  const existing = await prisma.rewardRecord.findUnique({ where: { reward_id: rewardId } });
  if (!existing || String(existing.soldier_id) !== String(soldierId)) {
    throw createHttpError('Không tìm thấy hồ sơ khen thưởng', 404);
  }

  const data = {};
  if (Object.prototype.hasOwnProperty.call(payload, 'decision_number')) {
    const value = ensureStringLength('decision_number', payload.decision_number, RECORD_FIELD_MAX_LENGTH.decision_number, { required: true });
    data.decision_number = value;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'decision_date')) {
    data.decision_date = parseDecisionDate(payload.decision_date);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'issued_by')) {
    data.issued_by = ensureStringLength('issued_by', payload.issued_by, RECORD_FIELD_MAX_LENGTH.issued_by) || null;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'attachments')) {
    data.attachments = normalizeAttachments(payload.attachments);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'effective_from')) {
    data.effective_from = parseOptionalDate(payload.effective_from, 'effective_from');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'effective_to')) {
    data.effective_to = parseOptionalDate(payload.effective_to, 'effective_to');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'reward_type')) {
    const value = ensureStringLength('reward_type', payload.reward_type, RECORD_FIELD_MAX_LENGTH.reward_type, { required: true });
    data.reward_type = value;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'reason')) {
    const value = ensureStringLength('reason', payload.reason, RECORD_FIELD_MAX_LENGTH.reason, { required: true });
    data.reason = value;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'level')) {
    data.level = ensureStringLength('level', payload.level, RECORD_FIELD_MAX_LENGTH.level) || null;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'status')) {
    data.status = normalizeRecordStatus(payload.status, 'pending', { strict: true });
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'notes')) {
    data.notes = ensureStringLength('notes', payload.notes, RECORD_FIELD_MAX_LENGTH.notes) || null;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_enabled')) {
    data.payroll_impact_enabled = parseImpactEnabled(payload.payroll_impact_enabled);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_type')) {
    data.payroll_impact_type = parseImpactType(payload.payroll_impact_type, 'bonus');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_calc_type')) {
    data.payroll_impact_calc_type = parseImpactCalcType(payload.payroll_impact_calc_type, 'fixed_amount');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_scope')) {
    data.payroll_impact_scope = parseImpactScope(payload.payroll_impact_scope, 'one-time');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_apply_statuses')) {
    data.payroll_impact_apply_statuses = parseImpactApplyStatuses(payload.payroll_impact_apply_statuses);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_value')) {
    data.payroll_impact_value = parseImpactValue(payload.payroll_impact_value);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_amount')) {
    data.payroll_impact_amount = parseImpactAmount(payload.payroll_impact_amount);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_start_period')) {
    data.payroll_impact_start_period = parseImpactPeriod(payload.payroll_impact_start_period, 'payroll_impact_start_period');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_end_period')) {
    data.payroll_impact_end_period = parseImpactPeriod(payload.payroll_impact_end_period, 'payroll_impact_end_period');
  }

  if (!Object.keys(data).length) {
    throw createHttpError('Không có trường hợp lệ để cập nhật', 400);
  }

  validateEffectiveRange(
    Object.prototype.hasOwnProperty.call(data, 'effective_from') ? data.effective_from : existing.effective_from,
    Object.prototype.hasOwnProperty.call(data, 'effective_to') ? data.effective_to : existing.effective_to
  );
  validateImpactPeriodRange(
    Object.prototype.hasOwnProperty.call(data, 'payroll_impact_start_period') ? data.payroll_impact_start_period : existing.payroll_impact_start_period,
    (Object.prototype.hasOwnProperty.call(data, 'payroll_impact_scope')
      ? data.payroll_impact_scope
      : existing.payroll_impact_scope) === 'one-time'
      ? (Object.prototype.hasOwnProperty.call(data, 'payroll_impact_start_period') ? data.payroll_impact_start_period : existing.payroll_impact_start_period)
      : (Object.prototype.hasOwnProperty.call(data, 'payroll_impact_end_period') ? data.payroll_impact_end_period : existing.payroll_impact_end_period)
  );

  let updated;
  try {
    updated = await prisma.rewardRecord.update({ where: { reward_id: rewardId }, data });
  } catch (error) {
    if (error?.code === 'P2002') {
      throw createHttpError('Trùng quyết định khen thưởng cho quân nhân ở cùng ngày', 400);
    }
    if (!_retry && isMissingRewardTableError(error)) {
      await ensureRewardDisciplineSchema();
      return updateRewardRecord(soldierId, rewardId, payload, actor, true);
    }
    throw error;
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.reward.update',
      target: rewardId,
      detail: 'Cập nhật hồ sơ khen thưởng'
    });
  }

  await safeUpsertSourceAdjustments({
    sourceType: 'reward',
    sourceRecord: updated,
    actor
  });

  return updated;
}

async function removeRewardRecord(soldierId, rewardId, actor = null, _retry = false) {
  await assertSoldierExists(soldierId);
  let existing;
  try {
    existing = await prisma.rewardRecord.findUnique({ where: { reward_id: rewardId } });
  } catch (error) {
    if (!_retry && isMissingRewardTableError(error)) {
      await ensureRewardDisciplineSchema();
      return removeRewardRecord(soldierId, rewardId, actor, true);
    }
    throw error;
  }
  if (!existing || String(existing.soldier_id) !== String(soldierId)) {
    throw createHttpError('Không tìm thấy hồ sơ khen thưởng', 404);
  }

  try {
    await prisma.rewardRecord.delete({ where: { reward_id: rewardId } });
  } catch (error) {
    if (!_retry && isMissingRewardTableError(error)) {
      await ensureRewardDisciplineSchema();
      return removeRewardRecord(soldierId, rewardId, actor, true);
    }
    throw error;
  }

  await safeReverseSourceAdjustments({
    sourceType: 'reward',
    sourceRecordId: rewardId,
    actor,
    reason: 'source_deleted'
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.reward.delete',
      target: rewardId,
      detail: 'Xóa hồ sơ khen thưởng'
    });
  }
}

async function listDisciplinaryRecords(soldierId, filters = {}, _retry = false) {
  await assertSoldierExists(soldierId);
  const where = { soldier_id: soldierId };

  const status = String(filters.status || '').trim().toLowerCase();
  if (status && status !== 'all') {
    where.status = normalizeRecordStatus(status, status, { strict: true });
  }

  const violationType = String(filters.violation_type || '').trim();
  if (violationType) {
    where.violation_type = { contains: violationType, mode: 'insensitive' };
  }

  const keyword = String(filters.keyword || '').trim();
  if (keyword) {
    where.OR = [
      { decision_number: { contains: keyword, mode: 'insensitive' } },
      { violation_type: { contains: keyword, mode: 'insensitive' } },
      { disciplinary_action: { contains: keyword, mode: 'insensitive' } },
      { reason: { contains: keyword, mode: 'insensitive' } },
      { issued_by: { contains: keyword, mode: 'insensitive' } }
    ];
  }

  const dateWhere = buildRecordDateWhere(filters);
  if (dateWhere) {
    where.decision_date = dateWhere;
  }

  const pagination = parseListPaginationAndSort(
    filters,
    ['decision_date', 'created_at', 'updated_at', 'decision_number', 'status', 'violation_type', 'disciplinary_action']
  );

  let items = [];
  let total = 0;
  try {
    [items, total] = await prisma.$transaction([
      prisma.disciplinaryRecord.findMany({
        where,
        orderBy: [{ [pagination.sortBy]: pagination.sortOrder }, { created_at: 'desc' }],
        skip: pagination.skip,
        take: pagination.take
      }),
      prisma.disciplinaryRecord.count({ where })
    ]);
  } catch (error) {
    if (!_retry && isMissingDisciplineTableError(error)) {
      await ensureRewardDisciplineSchema();
      return listDisciplinaryRecords(soldierId, filters, true);
    }
    throw error;
  }

  return {
    items,
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
    sortBy: pagination.sortBy,
    sortOrder: pagination.sortOrder,
    totalPages: Math.max(1, Math.ceil(total / pagination.pageSize))
  };
}

async function listDisciplinaryRecordsByTarget(filters = {}, _retry = false) {
  const where = {};

  const status = String(filters.status || '').trim().toLowerCase();
  if (status && status !== 'all') {
    where.status = normalizeRecordStatus(status, status, { strict: true });
  }

  const targetType = String(filters.target_type || '').trim().toLowerCase();
  if (targetType && targetType !== 'all') {
    where.target_type = normalizeTargetType(targetType, 'individual');
  }

  const targetUnit = String(filters.target_unit || '').trim();
  if (targetUnit) {
    where.target_unit = { contains: targetUnit, mode: 'insensitive' };
  }

  const soldierId = String(filters.soldier_id || filters.target_soldier_id || '').trim();
  if (soldierId) {
    where.soldier_id = soldierId;
  }

  const violationType = String(filters.violation_type || '').trim();
  if (violationType) {
    where.violation_type = { contains: violationType, mode: 'insensitive' };
  }

  const keyword = String(filters.keyword || '').trim();
  if (keyword) {
    where.OR = [
      { decision_number: { contains: keyword, mode: 'insensitive' } },
      { violation_type: { contains: keyword, mode: 'insensitive' } },
      { disciplinary_action: { contains: keyword, mode: 'insensitive' } },
      { reason: { contains: keyword, mode: 'insensitive' } },
      { issued_by: { contains: keyword, mode: 'insensitive' } },
      { target_unit: { contains: keyword, mode: 'insensitive' } },
      { soldier: { full_name: { contains: keyword, mode: 'insensitive' } } },
      { soldier: { service_number: { contains: keyword, mode: 'insensitive' } } }
    ];
  }

  const dateWhere = buildRecordDateWhere(filters);
  if (dateWhere) {
    where.decision_date = dateWhere;
  }

  const pagination = parseListPaginationAndSort(
    filters,
    ['decision_date', 'created_at', 'updated_at', 'decision_number', 'status', 'violation_type', 'disciplinary_action', 'target_type', 'target_unit']
  );

  try {
    const [items, total] = await prisma.$transaction([
      prisma.disciplinaryRecord.findMany({
        where,
        include: {
          soldier: {
            select: {
              soldier_id: true,
              service_number: true,
              full_name: true,
              rank: true,
              unit: true
            }
          }
        },
        orderBy: [{ [pagination.sortBy]: pagination.sortOrder }, { created_at: 'desc' }],
        skip: pagination.skip,
        take: pagination.take
      }),
      prisma.disciplinaryRecord.count({ where })
    ]);

    return {
      items,
      total,
      page: pagination.page,
      pageSize: pagination.pageSize,
      sortBy: pagination.sortBy,
      sortOrder: pagination.sortOrder,
      totalPages: Math.max(1, Math.ceil(total / pagination.pageSize))
    };
  } catch (error) {
    if (!_retry && isMissingDisciplineTableError(error)) {
      await ensureRewardDisciplineSchema();
      return listDisciplinaryRecordsByTarget(filters, true);
    }
    if (!isMissingTargetingSchemaError(error)) {
      throw error;
    }

    if (isLegacyTargetFilterUnsupported(filters)) {
      return {
        items: [],
        total: 0,
        page: pagination.page,
        pageSize: pagination.pageSize,
        sortBy: pagination.sortBy,
        sortOrder: pagination.sortOrder,
        totalPages: 1
      };
    }

    const legacyWhere = sanitizeLegacyTargetingWhere(where);

    const legacySortBy = ['target_type', 'target_unit'].includes(pagination.sortBy) ? 'decision_date' : pagination.sortBy;

    let legacyItems = [];
    let legacyTotal = 0;
    try {
      const result = await prisma.$transaction([
        prisma.disciplinaryRecord.findMany({
          where: legacyWhere,
          include: {
            soldier: {
              select: {
                soldier_id: true,
                service_number: true,
                full_name: true,
                rank: true,
                unit: true
              }
            }
          },
          orderBy: [{ [legacySortBy]: pagination.sortOrder }, { created_at: 'desc' }],
          skip: pagination.skip,
          take: pagination.take
        }),
        prisma.disciplinaryRecord.count({ where: legacyWhere })
      ]);
      legacyItems = result[0];
      legacyTotal = result[1];
    } catch {
      const result = await prisma.$transaction([
        prisma.disciplinaryRecord.findMany({
          where: legacyWhere,
          orderBy: [{ [legacySortBy]: pagination.sortOrder }, { created_at: 'desc' }],
          skip: pagination.skip,
          take: pagination.take
        }),
        prisma.disciplinaryRecord.count({ where: legacyWhere })
      ]);
      legacyItems = result[0];
      legacyTotal = result[1];
    }

    return {
      items: legacyItems.map((item) => ({
        ...item,
        target_type: 'individual',
        target_soldier_id: item.soldier_id,
        target_unit: '',
        source_scope_id: null
      })),
      total: legacyTotal,
      page: pagination.page,
      pageSize: pagination.pageSize,
      sortBy: pagination.sortBy,
      sortOrder: pagination.sortOrder,
      totalPages: Math.max(1, Math.ceil(legacyTotal / pagination.pageSize))
    };
  }
}

async function createDisciplinaryRecordByTarget(payload = {}, actor = null, _retry = false) {
  const normalized = normalizeDisciplinaryCreatePayload(payload);
  const targetInfo = await resolveRecordTargets(payload, payload.soldier_id);
  const createdRecords = [];
  let forceLegacyTargeting = false;

  try {
    await prisma.$transaction(async (tx) => {
      for (const soldier of targetInfo.soldiers) {
        const created = await createDisciplinaryRecordCompat(tx, {
          soldier,
          targetInfo,
          normalized,
          forceLegacyTargeting
        });
        if (!Object.prototype.hasOwnProperty.call(created || {}, 'target_type')) {
          forceLegacyTargeting = true;
        }
        createdRecords.push(created);
      }
    });
  } catch (error) {
    if (error?.code === 'P2002') {
      throw createHttpError('Trùng quyết định cho đối tượng áp dụng đã chọn ở cùng ngày', 400);
    }
    if (!_retry && isMissingDisciplineTableError(error)) {
      await ensureRewardDisciplineSchema();
      return createDisciplinaryRecordByTarget(payload, actor, true);
    }
    if (isMissingTargetingSchemaError(error)) {
      throw createHttpError('Cơ sở dữ liệu chưa cập nhật trường mục tiêu kỷ luật. Vui lòng chạy migration mới nhất.', 503);
    }
    throw error;
  }

  for (const record of createdRecords) {
    await safeUpsertSourceAdjustments({ sourceType: 'discipline', sourceRecord: record, actor });
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.discipline.create.targeted',
      target: targetInfo.targetType === 'unit' ? targetInfo.targetUnit : targetInfo.targetSoldierId,
      detail: `Tạo ${createdRecords.length} hồ sơ kỷ luật theo đối tượng ${targetInfo.targetType}`,
      metadata: {
        target_type: targetInfo.targetType,
        target_unit: targetInfo.targetUnit,
        impacted_count: createdRecords.length
      }
    });
  }

  return {
    created_count: createdRecords.length,
    target_preview: buildTargetPreviewPayload(targetInfo),
    items: createdRecords
  };
}

async function createDisciplinaryRecord(soldierId, payload = {}, actor = null, _retry = false) {
  const soldier = await assertSoldierExists(soldierId);
  const normalized = normalizeDisciplinaryCreatePayload(payload);

  let created;
  try {
    created = await prisma.$transaction(async (tx) => createDisciplinaryRecordCompat(tx, {
      soldier,
      targetInfo: {
        targetType: 'individual',
        targetUnit: String(soldier.unit || '').trim(),
        targetSoldierId: soldierId,
        sourceScopeId: null
      },
      normalized
    }));
  } catch (error) {
    if (error?.code === 'P2002') {
      throw createHttpError('Trùng quyết định kỷ luật cho quân nhân ở cùng ngày', 400);
    }
    if (!_retry && isMissingDisciplineTableError(error)) {
      await ensureRewardDisciplineSchema();
      return createDisciplinaryRecord(soldierId, payload, actor, true);
    }
    throw error;
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.discipline.create',
      target: created.disciplinary_id,
      detail: `Thêm kỷ luật cho ${soldier.full_name} (${soldier.service_number})`
    });
  }

  await safeUpsertSourceAdjustments({
    sourceType: 'discipline',
    sourceRecord: created,
    actor
  });

  return created;
}

async function updateDisciplinaryRecord(soldierId, disciplinaryId, payload = {}, actor = null, _retry = false) {
  await assertSoldierExists(soldierId);
  const existing = await prisma.disciplinaryRecord.findUnique({ where: { disciplinary_id: disciplinaryId } });
  if (!existing || String(existing.soldier_id) !== String(soldierId)) {
    throw createHttpError('Không tìm thấy hồ sơ kỷ luật', 404);
  }

  const data = {};
  if (Object.prototype.hasOwnProperty.call(payload, 'decision_number')) {
    const value = ensureStringLength('decision_number', payload.decision_number, RECORD_FIELD_MAX_LENGTH.decision_number, { required: true });
    data.decision_number = value;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'decision_date')) {
    data.decision_date = parseDecisionDate(payload.decision_date);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'issued_by')) {
    data.issued_by = ensureStringLength('issued_by', payload.issued_by, RECORD_FIELD_MAX_LENGTH.issued_by) || null;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'attachments')) {
    data.attachments = normalizeAttachments(payload.attachments);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'effective_from')) {
    data.effective_from = parseOptionalDate(payload.effective_from, 'effective_from');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'effective_to')) {
    data.effective_to = parseOptionalDate(payload.effective_to, 'effective_to');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'violation_type')) {
    const value = ensureStringLength('violation_type', payload.violation_type, RECORD_FIELD_MAX_LENGTH.violation_type, { required: true });
    data.violation_type = value;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'reason')) {
    const value = ensureStringLength('reason', payload.reason, RECORD_FIELD_MAX_LENGTH.reason, { required: true });
    data.reason = value;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'disciplinary_action')) {
    const value = ensureStringLength('disciplinary_action', payload.disciplinary_action, RECORD_FIELD_MAX_LENGTH.disciplinary_action, { required: true });
    data.disciplinary_action = value;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'level')) {
    data.level = ensureStringLength('level', payload.level, RECORD_FIELD_MAX_LENGTH.level) || null;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'status')) {
    data.status = normalizeRecordStatus(payload.status, 'pending', { strict: true });
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'notes')) {
    data.notes = ensureStringLength('notes', payload.notes, RECORD_FIELD_MAX_LENGTH.notes) || null;
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_enabled')) {
    data.payroll_impact_enabled = parseImpactEnabled(payload.payroll_impact_enabled);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_type')) {
    data.payroll_impact_type = parseImpactType(payload.payroll_impact_type, 'deduction');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_calc_type')) {
    data.payroll_impact_calc_type = parseImpactCalcType(payload.payroll_impact_calc_type, 'fixed_amount');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_scope')) {
    data.payroll_impact_scope = parseImpactScope(payload.payroll_impact_scope, 'one-time');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_apply_statuses')) {
    data.payroll_impact_apply_statuses = parseImpactApplyStatuses(payload.payroll_impact_apply_statuses);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_value')) {
    data.payroll_impact_value = parseImpactValue(payload.payroll_impact_value);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_amount')) {
    data.payroll_impact_amount = parseImpactAmount(payload.payroll_impact_amount);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_start_period')) {
    data.payroll_impact_start_period = parseImpactPeriod(payload.payroll_impact_start_period, 'payroll_impact_start_period');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'payroll_impact_end_period')) {
    data.payroll_impact_end_period = parseImpactPeriod(payload.payroll_impact_end_period, 'payroll_impact_end_period');
  }

  if (!Object.keys(data).length) {
    throw createHttpError('Không có trường hợp lệ để cập nhật', 400);
  }

  validateEffectiveRange(
    Object.prototype.hasOwnProperty.call(data, 'effective_from') ? data.effective_from : existing.effective_from,
    Object.prototype.hasOwnProperty.call(data, 'effective_to') ? data.effective_to : existing.effective_to
  );
  validateImpactPeriodRange(
    Object.prototype.hasOwnProperty.call(data, 'payroll_impact_start_period') ? data.payroll_impact_start_period : existing.payroll_impact_start_period,
    (Object.prototype.hasOwnProperty.call(data, 'payroll_impact_scope')
      ? data.payroll_impact_scope
      : existing.payroll_impact_scope) === 'one-time'
      ? (Object.prototype.hasOwnProperty.call(data, 'payroll_impact_start_period') ? data.payroll_impact_start_period : existing.payroll_impact_start_period)
      : (Object.prototype.hasOwnProperty.call(data, 'payroll_impact_end_period') ? data.payroll_impact_end_period : existing.payroll_impact_end_period)
  );

  let updated;
  try {
    updated = await prisma.disciplinaryRecord.update({
      where: { disciplinary_id: disciplinaryId },
      data
    });
  } catch (error) {
    if (error?.code === 'P2002') {
      throw createHttpError('Trùng quyết định kỷ luật cho quân nhân ở cùng ngày', 400);
    }
    if (!_retry && isMissingDisciplineTableError(error)) {
      await ensureRewardDisciplineSchema();
      return updateDisciplinaryRecord(soldierId, disciplinaryId, payload, actor, true);
    }
    throw error;
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.discipline.update',
      target: disciplinaryId,
      detail: 'Cập nhật hồ sơ kỷ luật'
    });
  }

  await safeUpsertSourceAdjustments({
    sourceType: 'discipline',
    sourceRecord: updated,
    actor
  });

  return updated;
}

async function removeDisciplinaryRecord(soldierId, disciplinaryId, actor = null, _retry = false) {
  await assertSoldierExists(soldierId);
  let existing;
  try {
    existing = await prisma.disciplinaryRecord.findUnique({ where: { disciplinary_id: disciplinaryId } });
  } catch (error) {
    if (!_retry && isMissingDisciplineTableError(error)) {
      await ensureRewardDisciplineSchema();
      return removeDisciplinaryRecord(soldierId, disciplinaryId, actor, true);
    }
    throw error;
  }
  if (!existing || String(existing.soldier_id) !== String(soldierId)) {
    throw createHttpError('Không tìm thấy hồ sơ kỷ luật', 404);
  }

  try {
    await prisma.disciplinaryRecord.delete({ where: { disciplinary_id: disciplinaryId } });
  } catch (error) {
    if (!_retry && isMissingDisciplineTableError(error)) {
      await ensureRewardDisciplineSchema();
      return removeDisciplinaryRecord(soldierId, disciplinaryId, actor, true);
    }
    throw error;
  }

  await safeReverseSourceAdjustments({
    sourceType: 'discipline',
    sourceRecordId: disciplinaryId,
    actor,
    reason: 'source_deleted'
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.discipline.delete',
      target: disciplinaryId,
      detail: 'Xóa hồ sơ kỷ luật'
    });
  }
}

async function exportRewardRecordsCsv(soldierId, filters = {}, actor = null) {
  const result = await listRewardRecords(soldierId, { ...filters, page: 1, pageSize: 100000 });
  const columns = [
    { key: 'decision_number', label: 'So quyet dinh' },
    { key: 'decision_date', label: 'Ngay quyet dinh' },
    { key: 'target_type', label: 'Doi tuong ap dung' },
    { key: 'target_soldier_id', label: 'Ma quan nhan muc tieu' },
    { key: 'target_unit', label: 'Don vi muc tieu' },
    { key: 'issued_by', label: 'Nguoi ban hanh' },
    { key: 'effective_from', label: 'Hieu luc tu' },
    { key: 'effective_to', label: 'Hieu luc den' },
    { key: 'reward_type', label: 'Loai khen thuong' },
    { key: 'reason', label: 'Ly do' },
    { key: 'level', label: 'Cap' },
    { key: 'status', label: 'Trang thai' },
    { key: 'notes', label: 'Ghi chu' }
  ];

  const rows = (result.items || []).map((item) => ({
    ...item,
    decision_date: item.decision_date ? new Date(item.decision_date).toISOString().slice(0, 10) : '',
    effective_from: item.effective_from ? new Date(item.effective_from).toISOString().slice(0, 10) : '',
    effective_to: item.effective_to ? new Date(item.effective_to).toISOString().slice(0, 10) : ''
  }));

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.reward.export',
      target: soldierId,
      detail: `Xuất CSV khen thưởng (${rows.length} bản ghi)`
    });
  }

  return toCsv(columns, rows);
}

async function exportDisciplinaryRecordsCsv(soldierId, filters = {}, actor = null) {
  const result = await listDisciplinaryRecords(soldierId, { ...filters, page: 1, pageSize: 100000 });
  const columns = [
    { key: 'decision_number', label: 'So quyet dinh' },
    { key: 'decision_date', label: 'Ngay quyet dinh' },
    { key: 'target_type', label: 'Doi tuong ap dung' },
    { key: 'target_soldier_id', label: 'Ma quan nhan muc tieu' },
    { key: 'target_unit', label: 'Don vi muc tieu' },
    { key: 'issued_by', label: 'Nguoi ban hanh' },
    { key: 'effective_from', label: 'Hieu luc tu' },
    { key: 'effective_to', label: 'Hieu luc den' },
    { key: 'violation_type', label: 'Loai vi pham' },
    { key: 'disciplinary_action', label: 'Hinh thuc xu ly' },
    { key: 'reason', label: 'Ly do' },
    { key: 'level', label: 'Cap' },
    { key: 'status', label: 'Trang thai' },
    { key: 'notes', label: 'Ghi chu' }
  ];

  const rows = (result.items || []).map((item) => ({
    ...item,
    decision_date: item.decision_date ? new Date(item.decision_date).toISOString().slice(0, 10) : '',
    effective_from: item.effective_from ? new Date(item.effective_from).toISOString().slice(0, 10) : '',
    effective_to: item.effective_to ? new Date(item.effective_to).toISOString().slice(0, 10) : ''
  }));

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'soldier.discipline.export',
      target: soldierId,
      detail: `Xuất CSV kỷ luật (${rows.length} bản ghi)`
    });
  }

  return toCsv(columns, rows);
}

module.exports = {
  listSoldiers,
  listUnitHierarchy,
  listUnitsLookup,
  listMaintenanceTechnicians,
  createEquipmentManagerAssignment,
  listEquipmentManagerAssignmentsBySoldier,
  updateEquipmentManagerAssignment,
  listEquipmentManagersForScope,
  getEquipmentManagerAssignmentOverview,
  listEquipmentManagerCandidates,
  getEquipmentManagerCandidateById,
  recommendMaintenanceTechnician,
  seedSampleSoldiersBulk,
  createSoldier,
  updateSoldier,
  removeSoldier,
  addCertification,
  removeCertification,
  addTrainingHistory,
  getSoldierDetail,
  getMySoldierDetail,
  updateMySoldierDetail,
  sendBirthdayGreeting,
  searchSoldiers,
  assignSchedule,
  removeSchedule,
  getRewardDisciplineLookups,
  previewRewardDisciplineTargets,
  listRewardRecords,
  listRewardRecordsByTarget,
  createRewardRecord,
  createRewardRecordByTarget,
  updateRewardRecord,
  removeRewardRecord,
  exportRewardRecordsCsv,
  listDisciplinaryRecords,
  listDisciplinaryRecordsByTarget,
  createDisciplinaryRecord,
  createDisciplinaryRecordByTarget,
  updateDisciplinaryRecord,
  removeDisciplinaryRecord,
  exportDisciplinaryRecordsCsv
};
