const { v4: uuid } = require('uuid');
const prisma = require('../config/db');
const { assessEquipmentHealth } = require('../utils/analytics');
const { recordAudit } = require('./auditService');
const soldierService = require('./soldierService');

// ============================================
// CATEGORY → TYPE CODE MAPPING
// ============================================
const CATEGORY_CODE_MAP = {
  'Vũ khí cá nhân': 'VKCN',
  'Vũ khí cộng đồng': 'VKCD',
  'Phương tiện': 'PTVT',
  'Thông tin liên lạc': 'TTLL',
  'Trang bị cá nhân': 'TBCN',
  'Khác': 'KHAC'
};

// ============================================
// UNIT → CODE MAPPING
// ============================================
const UNIT_CODE_MAP = {
  'Bộ Tư lệnh': 'BTL01',
  'Sư đoàn 1': 'SD001',
  'Sư đoàn 2': 'SD002',
  'Sư đoàn 3': 'SD003',
  'Trung đoàn 1': 'TD001',
  'Trung đoàn 2': 'TD002',
  'Trung đoàn 3': 'TD003',
  'Tiểu đoàn 1': 'TLD01',
  'Tiểu đoàn 2': 'TLD02',
  'Tiểu đoàn 3': 'TLD03',
  'Đại đội 1': 'DD001',
  'Đại đội 2': 'DD002',
  'Đại đội 3': 'DD003',
  'Trung đội 1': 'TRD01',
  'Trung đội 2': 'TRD02',
  'Phòng Hậu cần': 'PHC01',
  'Phòng Kỹ thuật': 'PKT01',
  'Phòng Tham mưu': 'PTM01',
  'Kho Trung tâm': 'KTT01'
};

const MOVEMENT_WORKFLOW_KEY = 'equipment.movement_workflow_records';
const MOVEMENT_WORKFLOW_STATUSES = [
  'pending_approval',
  'approved',
  'handed_over',
  'in_transit',
  'received',
  'completed',
  'cancelled'
];

const MOVEMENT_STATUS_LABEL_MAP = {
  pending_approval: 'Chờ phê duyệt',
  approved: 'Đã phê duyệt',
  handed_over: 'Đã xuất / đã bàn giao',
  in_transit: 'Đang vận chuyển',
  received: 'Đã nhận tại nơi đến',
  completed: 'Hoàn tất',
  cancelled: 'Hủy'
};

const MOVEMENT_NEXT_STATUS_MAP = {
  pending_approval: ['approved', 'cancelled'],
  approved: ['handed_over', 'cancelled'],
  handed_over: ['in_transit', 'cancelled'],
  in_transit: ['received', 'cancelled'],
  received: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

const SAMPLE_EQUIPMENT_TYPES = ['Tiêu chuẩn', 'Cơ khí', 'Điện tử', 'Đặc chủng'];
const SAMPLE_MODELS = ['MK-I', 'MK-II', 'S1', 'S2', 'Pro'];
const SAMPLE_UNITS = ['Kho Trung tâm', 'Kho Kỹ thuật', 'Kho Huấn luyện'];
const SAMPLE_MANUFACTURERS = ['Z111', 'Nhà máy X52', 'Nhà máy A31', 'VietDefense'];

function toNullableNumber(value, fallback = null) {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  const n = Number(value);
  return Number.isNaN(n) ? fallback : n;
}

function clampNumber(value, { min = null, max = null, fallback = null } = {}) {
  const parsed = toNullableNumber(value, fallback);
  if (parsed == null) return parsed;
  if (min != null && parsed < min) return min;
  if (max != null && parsed > max) return max;
  return parsed;
}

function normalizeCriticalityLevel(value, fallback = 'Trung bình') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (['cao', 'high', 'critical', 'rất cao', 'rat cao'].includes(normalized)) return 'Cao';
  if (['thấp', 'thap', 'low'].includes(normalized)) return 'Thấp';
  return 'Trung bình';
}

function calcBreakdownTotal(materialCost, laborCost, otherCost) {
  const values = [materialCost, laborCost, otherCost];
  const hasAny = values.some((value) => value != null && Number.isFinite(Number(value)));
  if (!hasAny) return null;
  return Number(materialCost || 0) + Number(laborCost || 0) + Number(otherCost || 0);
}

const MAINTENANCE_SCHEDULE_STATUS = {
  pending: 'Chờ thực hiện',
  due: 'Đến hạn / Chờ thực hiện',
  confirmed: 'Đã tiếp nhận bảo dưỡng (đã khóa)',
  in_progress: 'Đang xử lý kỹ thuật',
  completed: 'Hoàn tất',
  cancelled: 'Bỏ qua / Hủy',
  overdue: 'Quá hạn'
};

const VALID_SCHEDULE_STATUS = new Set(['pending', 'due', 'confirmed', 'in_progress', 'completed', 'cancelled', 'overdue']);
const ACTIVE_MAINTENANCE_SCHEDULE_STATUSES = ['confirmed', 'in_progress'];
const VALID_PRIORITY = new Set(['cao', 'trung bình', 'trung binh', 'thấp', 'thap', 'critical', 'high', 'medium', 'normal', 'low']);
const VALID_SOURCE = new Set(['manual', 'ai', 'ai-auto', 'ai_auto', 'ai-auto-batch', 'system']);
const VALID_MAINTENANCE_TYPE = new Set(['định kỳ', 'dinh ky', 'khẩn cấp', 'khan cap', 'sửa chữa', 'sua chua', 'kiểm tra chuyên sâu', 'kiem tra chuyen sau', 'đề xuất ai', 'de xuat ai']);
const SCHEDULE_REASON_PREFIX = 'META:';
const DEFAULT_MAINTENANCE_INTERVAL_DAYS = 45;

const MAINTENANCE_INTERVAL_BY_TYPE = {
  'Định kỳ': 45,
  'Khẩn cấp': 20,
  'Sửa chữa': 30,
  'Kiểm tra chuyên sâu': 35,
  'Đề xuất AI': 40
};

function normalizeMaintenanceScheduleStatus(raw, fallback = 'pending') {
  const normalized = String(raw || '').trim().toLowerCase();
  if (['pending', 'cho', 'chờ', 'chờ thực hiện', 'cho thuc hien'].includes(normalized)) return 'pending';
  if (['due', 'đến hạn', 'den han', 'cho xu ly', 'chờ xử lý', 'chờ thực hiện hôm nay'].includes(normalized)) return 'due';
  if (['confirmed', 'đã xác nhận', 'da xac nhan', 'xac nhan bao duong', 'xác nhận bảo dưỡng', 'đã xác nhận bảo dưỡng'].includes(normalized)) return 'confirmed';
  if (['in_progress', 'in-progress', 'đang thực hiện', 'dang thuc hien'].includes(normalized)) return 'in_progress';
  if (['completed', 'done', 'hoàn tất', 'da hoan tat', 'đã hoàn tất'].includes(normalized)) return 'completed';
  if (['cancelled', 'canceled', 'dismissed', 'bỏ qua', 'hủy', 'huy'].includes(normalized)) return 'cancelled';
  if (['overdue', 'quá hạn', 'qua han'].includes(normalized)) return 'overdue';
  return fallback;
}

function normalizePriority(value, fallback = 'Trung bình') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (['cao', 'critical', 'high'].includes(normalized)) return 'Cao';
  if (['thấp', 'thap', 'low'].includes(normalized)) return 'Thấp';
  return 'Trung bình';
}

function normalizeMaintenanceType(value, fallback = 'Định kỳ') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (['khẩn cấp', 'khan cap'].includes(normalized)) return 'Khẩn cấp';
  if (['sửa chữa', 'sua chua'].includes(normalized)) return 'Sửa chữa';
  if (['kiểm tra chuyên sâu', 'kiem tra chuyen sau'].includes(normalized)) return 'Kiểm tra chuyên sâu';
  if (['đề xuất ai', 'de xuat ai'].includes(normalized)) return 'Đề xuất AI';
  return 'Định kỳ';
}

function normalizeSource(value, fallback = 'manual') {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (!VALID_SOURCE.has(normalized)) return fallback;
  if (normalized === 'ai_auto' || normalized === 'ai-auto-batch') return 'ai-auto';
  return normalized;
}

function isValidYmd(value) {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parsed = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === text;
}

function parseYmdDate(value) {
  if (!isValidYmd(value)) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

function normalizeEquipmentOperationalStatus(raw) {
  return String(raw || '').trim().toLowerCase();
}

function isEquipmentUnderMaintenance(rawStatus) {
  const key = normalizeEquipmentOperationalStatus(rawStatus);
  return ['bảo dưỡng', 'bao duong', 'đang bảo dưỡng', 'dang bao duong'].includes(key);
}

function parseBooleanLike(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'n', 'off'].includes(normalized)) return false;
  return fallback;
}

function toYmd(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function daysUntilFromToday(dateText) {
  if (!dateText) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(dateText);
  if (Number.isNaN(target.getTime())) return null;
  const value = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((value.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function getScheduleStatusLabel(status) {
  const key = normalizeMaintenanceScheduleStatus(status);
  return MAINTENANCE_SCHEDULE_STATUS[key] || MAINTENANCE_SCHEDULE_STATUS.pending;
}

function stringifyScheduleMeta(meta = {}) {
  return `${SCHEDULE_REASON_PREFIX}${JSON.stringify(meta)}`;
}

function parseScheduleMetaFromReason(reason = '') {
  const raw = String(reason || '').trim();
  if (raw.startsWith(SCHEDULE_REASON_PREFIX)) {
    try {
      return JSON.parse(raw.slice(SCHEDULE_REASON_PREFIX.length));
    } catch (_error) {
      return {};
    }
  }
  return {};
}

function ensureScheduleMeta(payload = {}, existingMeta = {}) {
  const materialCost = toNullableNumber(payload.cost_material, existingMeta.cost_material ?? null);
  const laborCost = toNullableNumber(payload.cost_labor, existingMeta.cost_labor ?? null);
  const otherCost = toNullableNumber(payload.cost_other, existingMeta.cost_other ?? null);
  const breakdownTotal = calcBreakdownTotal(materialCost, laborCost, otherCost);
  const fallbackActualCost = breakdownTotal;
  const explicitActualCost = toNullableNumber(payload.actual_cost ?? payload.cost, existingMeta.actual_cost ?? fallbackActualCost);
  const actualCost = explicitActualCost != null ? explicitActualCost : fallbackActualCost;
  const actualCostSource = String(payload.actual_cost_source || existingMeta.actual_cost_source || '').trim()
    || (explicitActualCost != null && breakdownTotal != null && Math.abs(explicitActualCost - breakdownTotal) > 0.5
      ? 'manual_override'
      : breakdownTotal != null
        ? 'breakdown_auto'
        : 'manual_entry');
  const actualCostOverride = payload.actual_cost_override !== undefined
    ? parseBooleanLike(payload.actual_cost_override, false)
    : Boolean(explicitActualCost != null && breakdownTotal != null && Math.abs(explicitActualCost - breakdownTotal) > 0.5);

  const merged = {
    maintenance_type: normalizeMaintenanceType(payload.maintenance_type || payload.maintenanceType || existingMeta.maintenance_type),
    priority: normalizePriority(payload.priority || existingMeta.priority),
    technician_id: String(payload.technician_id || existingMeta.technician_id || '').trim(),
    technician: String(payload.technician || existingMeta.technician || '').trim(),
    recommended_technician_id: String(payload.recommended_technician_id || existingMeta.recommended_technician_id || '').trim(),
    recommended_technician: String(payload.recommended_technician || existingMeta.recommended_technician || '').trim(),
    recommended_team: String(payload.recommended_team || existingMeta.recommended_team || '').trim(),
    assignment_status: String(payload.assignment_status || existingMeta.assignment_status || '').trim(),
    assignment_status_label: String(payload.assignment_status_label || existingMeta.assignment_status_label || '').trim(),
    assignment_source: String(payload.assignment_source || existingMeta.assignment_source || '').trim(),
    maintenance_department: String(payload.maintenance_department || existingMeta.maintenance_department || '').trim(),
    performed_by_unit: String(payload.performed_by_unit || existingMeta.performed_by_unit || '').trim(),
    completed_by: String(payload.completed_by || existingMeta.completed_by || '').trim(),
    result_label: String(payload.result_label || existingMeta.result_label || '').trim(),
    status_after: String(payload.status_after || existingMeta.status_after || '').trim(),
    content: String(payload.content || existingMeta.content || '').trim(),
    note: String(payload.note || existingMeta.note || '').trim(),
    estimated_cost: toNullableNumber(payload.estimated_cost, existingMeta.estimated_cost ?? null),
    cost_material: materialCost,
    cost_labor: laborCost,
    cost_other: otherCost,
    cost_breakdown_total: toNullableNumber(payload.cost_breakdown_total, existingMeta.cost_breakdown_total ?? breakdownTotal),
    actual_cost: actualCost,
    actual_cost_source: actualCostSource,
    actual_cost_override: actualCostOverride,
    cost_override_note: String(payload.cost_override_note || existingMeta.cost_override_note || '').trim() || null,
    condition_score_after: toNullableNumber(payload.condition_score_after, existingMeta.condition_score_after ?? null),
    source: normalizeSource(payload.source || existingMeta.source, 'manual'),
    next_due_date: payload.next_due_date || existingMeta.next_due_date || null,
    started_at: payload.started_at || existingMeta.started_at || null,
    completed_date: payload.completed_date || existingMeta.completed_date || null,
    updated_at: toYmd(new Date())
  };
  return merged;
}

function buildScheduleReason(payload = {}) {
  const meta = ensureScheduleMeta(payload, parseScheduleMetaFromReason(payload.reason || ''));
  return stringifyScheduleMeta(meta);
}

function appendScheduleTimeline(reason, label, payload = {}) {
  const current = parseScheduleReasonMeta(reason || '');
  const next = ensureScheduleMeta(payload, current);
  if (label === 'Bắt đầu bảo dưỡng' && payload.started_at) {
    next.started_at = payload.started_at;
  }
  if (label === 'Hoàn tất bảo dưỡng' && payload.completed_date) {
    next.completed_date = payload.completed_date;
  }
  return stringifyScheduleMeta(next);
}

function parseScheduleReasonMeta(reason = '') {
  const jsonMeta = parseScheduleMetaFromReason(reason);
  if (jsonMeta && Object.keys(jsonMeta).length) {
    return {
      technician_id: String(jsonMeta.technician_id || '').trim(),
      technician: String(jsonMeta.technician || '').trim(),
      recommended_technician_id: String(jsonMeta.recommended_technician_id || '').trim(),
      recommended_technician: String(jsonMeta.recommended_technician || '').trim(),
      recommended_team: String(jsonMeta.recommended_team || '').trim(),
      assignment_status: String(jsonMeta.assignment_status || '').trim(),
      assignment_status_label: String(jsonMeta.assignment_status_label || '').trim(),
      assignment_source: String(jsonMeta.assignment_source || '').trim(),
      maintenance_type: normalizeMaintenanceType(jsonMeta.maintenance_type || jsonMeta.maintenanceType),
      priority: normalizePriority(jsonMeta.priority),
      maintenance_department: String(jsonMeta.maintenance_department || '').trim(),
      performed_by_unit: String(jsonMeta.performed_by_unit || '').trim(),
      completed_by: String(jsonMeta.completed_by || '').trim(),
      result_label: String(jsonMeta.result_label || '').trim(),
      status_after: String(jsonMeta.status_after || '').trim(),
      content: String(jsonMeta.content || '').trim(),
      note: String(jsonMeta.note || '').trim(),
      estimated_cost: toNullableNumber(jsonMeta.estimated_cost, null),
      actual_cost: toNullableNumber(jsonMeta.actual_cost, null),
      cost_material: toNullableNumber(jsonMeta.cost_material, null),
      cost_labor: toNullableNumber(jsonMeta.cost_labor, null),
      cost_other: toNullableNumber(jsonMeta.cost_other, null),
      cost_breakdown_total: toNullableNumber(jsonMeta.cost_breakdown_total, null),
      actual_cost_source: String(jsonMeta.actual_cost_source || '').trim() || null,
      actual_cost_override: parseBooleanLike(jsonMeta.actual_cost_override, false),
      cost_override_note: String(jsonMeta.cost_override_note || '').trim() || null,
      condition_score_after: toNullableNumber(jsonMeta.condition_score_after, null),
      source: normalizeSource(jsonMeta.source, 'manual'),
      next_due_date: jsonMeta.next_due_date || null,
      started_at: jsonMeta.started_at || null,
      completed_date: jsonMeta.completed_date || null
    };
  }

  const text = String(reason || '');
  const technicianMatch = text.match(/Phụ trách:\s*([^|]+)/i);
  const typeMatch = text.match(/Loại:\s*([^|]+)/i);
  const priorityMatch = text.match(/Ưu tiên:\s*([^|]+)/i);
  const noteMatch = text.match(/Ghi chú:\s*([^|]+)/i);
  const nextDueMatch = text.match(/Hạn tiếp theo:\s*([^|]+)/i);
  return {
    technician_id: '',
    technician: technicianMatch ? technicianMatch[1].trim() : '',
    recommended_technician_id: '',
    recommended_technician: '',
    recommended_team: '',
    assignment_status: '',
    assignment_status_label: '',
    assignment_source: '',
    maintenance_type: normalizeMaintenanceType(typeMatch ? typeMatch[1].trim() : 'Định kỳ'),
    priority: normalizePriority(priorityMatch ? priorityMatch[1].trim() : 'Trung bình'),
    maintenance_department: '',
    performed_by_unit: '',
    completed_by: '',
    result_label: '',
    status_after: '',
    content: '',
    note: noteMatch ? noteMatch[1].trim() : '',
    estimated_cost: null,
    actual_cost: null,
    cost_material: null,
    cost_labor: null,
    cost_other: null,
    cost_breakdown_total: null,
    actual_cost_source: null,
    actual_cost_override: false,
    cost_override_note: null,
    condition_score_after: null,
    source: 'manual',
    next_due_date: nextDueMatch ? nextDueMatch[1].trim() : null,
    started_at: null,
    completed_date: null
  };
}

async function resolveTechnicianAssignment(payload = {}, equipment = null) {
  const directTechnicianName = String(payload.technician || '').trim();
  const directTechnicianId = String(payload.technician_id || '').trim();

  if (directTechnicianName || directTechnicianId) {
    const team = String(payload.maintenance_department || payload.recommended_team || '').trim();
    return {
      technician_id: directTechnicianId,
      technician: directTechnicianName,
      recommended_technician_id: String(payload.recommended_technician_id || directTechnicianId || '').trim(),
      recommended_technician: String(payload.recommended_technician || directTechnicianName || '').trim(),
      recommended_team: String(payload.recommended_team || team || '').trim(),
      maintenance_department: team,
      assignment_status: String(payload.assignment_status || 'assigned').trim(),
      assignment_status_label: String(payload.assignment_status_label || 'Phân công thủ công').trim(),
      assignment_source: String(payload.assignment_source || 'manual_assigned').trim()
    };
  }

  const shouldRecommend = ['ai', 'ai-auto', 'ai_auto', 'ai-auto-batch', 'system', 'manual'].includes(String(payload.source || '').trim().toLowerCase());
  if (!shouldRecommend) {
    return {
      technician_id: '',
      technician: '',
      recommended_technician_id: '',
      recommended_technician: '',
      recommended_team: '',
      maintenance_department: String(payload.maintenance_department || '').trim(),
      assignment_status: 'unassigned',
      assignment_status_label: 'Chưa phân công',
      assignment_source: 'manual'
    };
  }

  try {
    const recommendation = await soldierService.recommendMaintenanceTechnician({
      unit: payload.performed_by_unit || equipment?.managing_unit || null,
      equipment_category: equipment?.category || payload.maintenance_type || null,
      available_only: true,
      scheduled_date: payload.scheduled_date || payload.completed_date || payload.date || null
    });

    const recommendedName = String(recommendation?.recommended_technician || '').trim();
    const reasonText = String(recommendation?.reason || '').trim();
    const isUnassigned = !recommendedName;
    const resolvedLabel = isUnassigned
      ? (reasonText || 'Chưa phân công')
      : String(recommendation?.assignment_status_label || 'AI đề cử').trim();

    return {
      technician_id: String(recommendation?.recommended_technician_id || '').trim(),
      technician: recommendedName,
      recommended_technician_id: String(recommendation?.recommended_technician_id || '').trim(),
      recommended_technician: recommendedName,
      recommended_team: String(recommendation?.recommended_team || '').trim(),
      maintenance_department: String(payload.maintenance_department || recommendation?.recommended_team || '').trim(),
      assignment_status: String(recommendation?.assignment_status || 'unassigned').trim(),
      assignment_status_label: resolvedLabel,
      assignment_source: String(recommendation?.assignment_source || 'ai_recommended').trim()
    };
  } catch (_error) {
    return {
      technician_id: '',
      technician: '',
      recommended_technician_id: '',
      recommended_technician: '',
      recommended_team: '',
      maintenance_department: String(payload.maintenance_department || '').trim(),
      assignment_status: 'unassigned',
      assignment_status_label: 'Chưa phân công',
      assignment_source: 'ai_recommended'
    };
  }
}

function resolveNextMaintenanceIntervalDays({ maintenanceType, equipment, requestedIntervalDays } = {}) {
  const requested = Number(requestedIntervalDays);
  if (Number.isFinite(requested) && requested > 0) return Math.round(requested);

  const byType = MAINTENANCE_INTERVAL_BY_TYPE[normalizeMaintenanceType(maintenanceType)] || DEFAULT_MAINTENANCE_INTERVAL_DAYS;
  if (!equipment?.category) return byType;

  const category = String(equipment.category || '').toLowerCase();
  if (category.includes('xe') || category.includes('tàu') || category.includes('tau')) {
    return Math.max(20, byType - 5);
  }
  if (category.includes('súng') || category.includes('sung')) {
    return byType;
  }
  return byType;
}

function calcNextDueDate({ completedDate, requestedNextDueDate, maintenanceType, equipment, requestedIntervalDays } = {}) {
  if (requestedNextDueDate && isValidYmd(String(requestedNextDueDate))) return String(requestedNextDueDate);
  const base = new Date(completedDate || new Date());
  if (Number.isNaN(base.getTime())) return null;
  const interval = resolveNextMaintenanceIntervalDays({ maintenanceType, equipment, requestedIntervalDays });
  base.setDate(base.getDate() + Math.max(1, Number(interval || DEFAULT_MAINTENANCE_INTERVAL_DAYS)));
  return toYmd(base);
}

function buildMaintenanceDutyNote(schedule, equipment, meta) {
  const detailParts = [
    'Nhiệm vụ bảo dưỡng trang bị theo lịch đã phân công',
    `Mã lịch bảo dưỡng: ${schedule.schedule_id}`,
    `Trang bị: ${equipment.name || '--'} (${equipment.serial_number || equipment.equipment_id || '--'})`,
    `Loại bảo dưỡng: ${meta.maintenance_type || 'Định kỳ'}`,
    `Mức ưu tiên: ${meta.priority || 'Trung bình'}`,
    `Đơn vị quản lý: ${equipment.managing_unit || '--'}`,
    `Vị trí trang bị: ${equipment.location || '--'}`,
    `Bộ phận kỹ thuật: ${meta.maintenance_department || meta.recommended_team || '--'}`,
    `Nguồn tạo lịch: ${meta.source || 'manual'}`
  ];

  const note = String(meta.note || '').trim();
  if (note) {
    detailParts.push(`Ghi chú: ${note}`);
  }

  return detailParts.join(' | ');
}

async function createMaintenanceDutyTaskForTechnician({ schedule, equipment, meta, actor }) {
  const technicianId = String(meta?.technician_id || meta?.recommended_technician_id || '').trim();
  if (!technicianId || !schedule?.schedule_id || !schedule?.scheduled_date) return null;

  const marker = `Mã lịch bảo dưỡng: ${schedule.schedule_id}`;
  const existing = await prisma.dutySchedule.findFirst({
    where: {
      soldier_id: technicianId,
      date: schedule.scheduled_date,
      type: 'BAO_DUONG_TRANG_BI',
      note: { contains: marker }
    },
    select: { duty_id: true }
  });
  if (existing) return existing;

  const soldier = await prisma.soldier.findUnique({
    where: { soldier_id: technicianId },
    select: {
      soldier_id: true,
      full_name: true,
      rank: true,
      unit: true,
      position: true
    }
  });
  if (!soldier) return null;

  const createdDuty = await prisma.dutySchedule.create({
    data: {
      soldier_id: soldier.soldier_id,
      soldier_name: soldier.full_name || '',
      rank: soldier.rank || '',
      unit: soldier.unit || equipment?.managing_unit || '',
      position: 'Kỹ thuật viên bảo dưỡng',
      date: schedule.scheduled_date,
      type: 'BAO_DUONG_TRANG_BI',
      shift: '24h',
      note: buildMaintenanceDutyNote(schedule, equipment || {}, meta || {})
    }
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.maintenance_schedule.create_duty_task',
      target: createdDuty.duty_id,
      detail: `Tạo nhiệm vụ lịch trực cho kỹ thuật viên ${soldier.full_name || soldier.soldier_id} từ lịch bảo dưỡng ${schedule.schedule_id}`
    });
  }

  return createdDuty;
}

async function findDuplicateSchedule(equipmentId, scheduledDate, excludeScheduleId = null, duplicateWindowDays = 3) {
  const date = new Date(scheduledDate);
  if (Number.isNaN(date.getTime())) return null;

  const start = new Date(date);
  start.setDate(start.getDate() - Math.max(0, Number(duplicateWindowDays || 0)));
  const end = new Date(date);
  end.setDate(end.getDate() + Math.max(0, Number(duplicateWindowDays || 0)));

  const where = {
    equipment_id: equipmentId,
    status: { in: ['pending', 'due', 'confirmed', 'in_progress', 'overdue'] },
    scheduled_date: {
      gte: toYmd(start),
      lte: toYmd(end)
    }
  };

  if (excludeScheduleId) {
    where.NOT = { schedule_id: excludeScheduleId };
  }

  return prisma.maintenanceSchedule.findFirst({
    where,
    orderBy: { scheduled_date: 'asc' }
  });
}

async function createMaintenanceNotificationIfMissing({
  notificationKey,
  title,
  message,
  dueDate,
  status = 'pending'
}) {
  if (!notificationKey || !title || !message) return null;
  const existing = await prisma.notification.findFirst({
    where: {
      target_type: 'equipment',
      target_ref: notificationKey,
      title,
      message
    }
  });
  if (existing) return existing;

  return prisma.notification.create({
    data: {
      notification_id: uuid(),
      type: 'bao_duong',
      title,
      message,
      target_type: 'equipment',
      target_ref: notificationKey,
      due_date: dueDate || null,
      channel: 'in-app',
      status
    }
  });
}

async function notifyScheduleByDueLevel(schedule, equipment) {
  const daysLeft = daysUntilFromToday(schedule?.scheduled_date);
  if (daysLeft == null) return null;

  let level = 'normal';
  if (daysLeft < 0) level = 'overdue';
  else if (daysLeft === 0) level = 'today';
  else if (daysLeft <= 2) level = 'upcoming';

  if (level === 'normal') return null;

  const eqName = equipment?.name || 'Trang bị';
  const eqSerial = equipment?.serial_number || equipment?.equipment_id || schedule?.equipment_id || 'N/A';
  const parsedMeta = parseScheduleReasonMeta(schedule?.reason || '');
  const priority = parsedMeta.priority || 'Trung bình';
  const key = `maintenance_schedule:${schedule.schedule_id}:${level}:${schedule.scheduled_date}`;

  const title = level === 'overdue'
    ? `Quá hạn bảo dưỡng: ${eqName}`
    : level === 'today'
      ? `Đến lịch bảo dưỡng hôm nay: ${eqName}`
      : `Sắp đến hạn bảo dưỡng: ${eqName}`;

  const message = level === 'overdue'
    ? `Lịch bảo dưỡng của ${eqName} (${eqSerial}) ngày ${schedule?.scheduled_date || '--'} đã quá hạn ${Math.abs(daysLeft)} ngày. Ưu tiên: ${priority}.`
    : level === 'today'
      ? `Đến hạn bảo dưỡng hôm nay cho ${eqName} (${eqSerial}) vào ngày ${schedule?.scheduled_date || '--'}. Ưu tiên: ${priority}.`
      : `${eqName} (${eqSerial}) sẽ đến hạn bảo dưỡng ngày ${schedule?.scheduled_date || '--'} (còn ${daysLeft} ngày). Ưu tiên: ${priority}.`;

  return createMaintenanceNotificationIfMissing({
    notificationKey: key,
    title,
    message,
    dueDate: schedule.scheduled_date,
    status: 'pending'
  });
}

function resolveLifecycleStatusByDate(currentStatus, scheduledDate) {
  const normalized = normalizeMaintenanceScheduleStatus(currentStatus, 'pending');
  if (['confirmed', 'in_progress', 'completed', 'cancelled'].includes(normalized)) return normalized;

  const daysLeft = daysUntilFromToday(scheduledDate);
  if (daysLeft == null) return normalized;
  if (daysLeft < 0) return 'overdue';
  if (daysLeft === 0) return 'due';
  return 'pending';
}

function validateMaintenanceSchedulePayload(payload = {}, { isUpdate = false } = {}) {
  const errors = [];
  const status = payload.status != null ? String(payload.status).trim().toLowerCase() : null;
  const source = payload.source != null ? String(payload.source).trim().toLowerCase() : null;
  const type = payload.maintenance_type != null ? String(payload.maintenance_type).trim().toLowerCase() : null;
  const priority = payload.priority != null ? String(payload.priority).trim().toLowerCase() : null;

  if (!isUpdate) {
    if (!payload.equipment_id || String(payload.equipment_id).trim() === '') {
      errors.push('equipment_id là bắt buộc');
    }
    if (!payload.scheduled_date || String(payload.scheduled_date).trim() === '') {
      errors.push('scheduled_date là bắt buộc');
    }
  }

  if (payload.scheduled_date != null && !isValidYmd(String(payload.scheduled_date).trim())) {
    errors.push('scheduled_date phải có định dạng YYYY-MM-DD hợp lệ');
  }

  if (payload.next_due_date != null && String(payload.next_due_date).trim() !== '' && !isValidYmd(String(payload.next_due_date).trim())) {
    errors.push('next_due_date phải có định dạng YYYY-MM-DD hợp lệ');
  }

  if (payload.started_at != null && String(payload.started_at).trim() !== '' && !isValidYmd(String(payload.started_at).trim())) {
    errors.push('started_at phải có định dạng YYYY-MM-DD hợp lệ');
  }

  if (payload.completed_date != null && String(payload.completed_date).trim() !== '' && !isValidYmd(String(payload.completed_date).trim())) {
    errors.push('completed_date phải có định dạng YYYY-MM-DD hợp lệ');
  }

  if (status && !VALID_SCHEDULE_STATUS.has(status)) {
    errors.push('status không hợp lệ');
  }

  if (source && !VALID_SOURCE.has(source)) {
    errors.push('source không hợp lệ');
  }

  if (type && !VALID_MAINTENANCE_TYPE.has(type)) {
    errors.push('maintenance_type không hợp lệ');
  }

  if (priority && !VALID_PRIORITY.has(priority)) {
    errors.push('priority không hợp lệ');
  }

  if (payload.next_interval_days != null) {
    const num = Number(payload.next_interval_days);
    if (!Number.isFinite(num) || num <= 0 || num > 3650) {
      errors.push('next_interval_days phải là số dương trong khoảng 1-3650');
    }
  }

  ['estimated_cost', 'actual_cost', 'cost', 'cost_material', 'cost_labor', 'cost_other'].forEach((fieldName) => {
    if (payload[fieldName] == null || payload[fieldName] === '') return;
    const num = Number(payload[fieldName]);
    if (!Number.isFinite(num) || num < 0) {
      errors.push(`${fieldName} phải là số không âm`);
    }
  });

  if (payload.condition_score_after != null && payload.condition_score_after !== '') {
    const score = Number(payload.condition_score_after);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      errors.push('condition_score_after phải trong khoảng 0-100');
    }
  }

  if (errors.length) {
    const error = new Error(errors.join('; '));
    error.status = 400;
    throw error;
  }
}

async function syncOverdueMaintenanceSchedules() {
  const today = toYmd(new Date());
  await prisma.maintenanceSchedule.updateMany({
    where: {
      status: { in: ['pending', 'due'] },
      scheduled_date: { lt: today }
    },
    data: { status: 'overdue' }
  });

  await prisma.maintenanceSchedule.updateMany({
    where: {
      status: { in: ['pending', 'overdue'] },
      scheduled_date: today
    },
    data: { status: 'due' }
  });

  await prisma.maintenanceSchedule.updateMany({
    where: {
      status: 'due',
      scheduled_date: { gt: today }
    },
    data: { status: 'pending' }
  });
}

async function listMaintenanceSchedules(filters = {}) {
  await syncOverdueMaintenanceSchedules();

  const where = {};
  if (filters.status) {
    const normalizedStatus = normalizeMaintenanceScheduleStatus(filters.status, null);
    if (!normalizedStatus) {
      const error = new Error('Bộ lọc status không hợp lệ');
      error.status = 400;
      throw error;
    }
    where.status = normalizedStatus;
  }
  if (filters.source) {
    const normalizedSource = normalizeSource(filters.source, null);
    if (!normalizedSource) {
      const error = new Error('Bộ lọc source không hợp lệ');
      error.status = 400;
      throw error;
    }
    where.source = normalizedSource;
  }
  if (filters.equipment_id) where.equipment_id = String(filters.equipment_id);
  if (filters.from_date || filters.to_date) {
    where.scheduled_date = {};
    if (filters.from_date) {
      const fromDate = String(filters.from_date).trim();
      if (!isValidYmd(fromDate)) {
        const error = new Error('from_date phải có định dạng YYYY-MM-DD hợp lệ');
        error.status = 400;
        throw error;
      }
      where.scheduled_date.gte = fromDate;
    }
    if (filters.to_date) {
      const toDate = String(filters.to_date).trim();
      if (!isValidYmd(toDate)) {
        const error = new Error('to_date phải có định dạng YYYY-MM-DD hợp lệ');
        error.status = 400;
        throw error;
      }
      where.scheduled_date.lte = toDate;
    }
  }

  const rows = await prisma.maintenanceSchedule.findMany({
    where,
    orderBy: [{ scheduled_date: 'asc' }, { created_at: 'desc' }],
    include: {
      equipment: {
        select: {
          equipment_id: true,
          serial_number: true,
          name: true,
          category: true,
          condition_score: true,
          next_maintenance_due: true,
          status: true
        }
      }
    }
  });

  await Promise.all(rows.map((row) => notifyScheduleByDueLevel(row, row.equipment)));

  return rows.map((row) => ({
    ...row,
    meta: parseScheduleReasonMeta(row.reason || ''),
    status_label: getScheduleStatusLabel(row.status),
    days_left: daysUntilFromToday(row.scheduled_date)
  }));
}

async function createMaintenanceSchedule(payload = {}, actor = null, options = {}) {
  validateMaintenanceSchedulePayload(payload, { isUpdate: false });

  const equipmentId = String(payload.equipment_id || '').trim();
  const scheduledDate = String(payload.scheduled_date || '').trim();

  const equipment = await prisma.equipment.findUnique({ where: { equipment_id: equipmentId } });
  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị để tạo lịch bảo dưỡng');
    error.status = 404;
    throw error;
  }

  if (isEquipmentUnderMaintenance(equipment.status)) {
    const error = new Error('Trang bị đang trong trạng thái bảo dưỡng, không thể tạo lịch mới');
    error.status = 409;
    throw error;
  }

  const duplicate = await findDuplicateSchedule(
    equipmentId,
    scheduledDate,
    null,
    Number(options.duplicateWindowDays || payload.duplicate_window_days || 3)
  );

  if (duplicate) {
    const detail = `Đã có lịch ${duplicate.scheduled_date} (${getScheduleStatusLabel(duplicate.status)}).`;
    if (options.skipDuplicate) {
      return { skipped: true, reason: `Lịch bảo dưỡng bị trùng gần thời gian dự kiến. ${detail}`, duplicate_schedule: duplicate };
    }
    const error = new Error(`Không thể tạo lịch trùng. ${detail}`);
    error.status = 409;
    throw error;
  }

  const status = normalizeMaintenanceScheduleStatus(payload.status, 'pending');
  const lifecycleStatus = resolveLifecycleStatusByDate(status, scheduledDate);
  const assignment = await resolveTechnicianAssignment(payload, equipment);
  const reason = buildScheduleReason({
    ...payload,
    ...assignment,
    technician: assignment.technician || payload.technician || '',
    technician_id: assignment.technician_id || payload.technician_id || '',
    recommended_technician: assignment.recommended_technician || '',
    recommended_technician_id: assignment.recommended_technician_id || '',
    recommended_team: assignment.recommended_team || '',
    assignment_status: assignment.assignment_status || 'unassigned',
    assignment_status_label: assignment.assignment_status_label || 'Chưa phân công',
    assignment_source: assignment.assignment_source || 'ai_recommended',
    maintenance_department: assignment.maintenance_department || payload.maintenance_department || '',
    maintenance_type: normalizeMaintenanceType(payload.maintenance_type),
    priority: normalizePriority(payload.priority),
    source: normalizeSource(payload.source, 'manual')
  });
  const record = await prisma.maintenanceSchedule.create({
    data: {
      schedule_id: uuid(),
      equipment_id: equipmentId,
      scheduled_date: scheduledDate,
      reason,
      status: lifecycleStatus,
      source: normalizeSource(payload.source, 'manual')
    },
    include: {
      equipment: {
        select: {
          equipment_id: true,
          serial_number: true,
          name: true,
          category: true,
          condition_score: true,
          status: true
        }
      }
    }
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.maintenance_schedule.create',
      target: record.schedule_id,
      detail: `Tạo lịch bảo dưỡng cho ${equipment.name} (${equipment.serial_number || equipment.equipment_id}) vào ngày ${scheduledDate}`
    });
  }

  await notifyScheduleByDueLevel(record, record.equipment);

  const parsedMeta = parseScheduleReasonMeta(record.reason || '');
  try {
    await createMaintenanceDutyTaskForTechnician({
      schedule: record,
      equipment,
      meta: parsedMeta,
      actor
    });
  } catch (error) {
    console.error('[equipmentService] Failed to create maintenance duty task:', error?.message || error);
  }

  return {
    skipped: false,
    schedule: {
      ...record,
      meta: parsedMeta,
      status_label: getScheduleStatusLabel(record.status),
      days_left: daysUntilFromToday(record.scheduled_date)
    }
  };
}

async function updateMaintenanceScheduleStatus(scheduleId, payload = {}, actor = null) {
  validateMaintenanceSchedulePayload(payload, { isUpdate: true });

  const normalizedId = String(scheduleId || '').trim();
  if (!normalizedId) {
    const error = new Error('Thiếu schedule_id');
    error.status = 400;
    throw error;
  }

  const current = await prisma.maintenanceSchedule.findUnique({
    where: { schedule_id: normalizedId },
    include: {
      equipment: {
        select: {
          equipment_id: true,
          serial_number: true,
          name: true,
          status: true,
          next_maintenance_due: true,
          manager: true,
          condition_score: true,
          wear_level: true,
          expected_lifespan_years: true,
          lifespan: true,
          allocation_year: true
        }
      }
    }
  });
  if (!current) {
    const error = new Error('Không tìm thấy lịch bảo dưỡng');
    error.status = 404;
    throw error;
  }

  const prevStatus = normalizeMaintenanceScheduleStatus(current.status, 'pending');
  const nextStatus = normalizeMaintenanceScheduleStatus(payload.status, prevStatus);

  if (nextStatus === prevStatus && !payload.note && !payload.technician) {
    return {
      ...current,
      status_label: getScheduleStatusLabel(current.status),
      days_left: daysUntilFromToday(current.scheduled_date)
    };
  }

  if (nextStatus === 'confirmed' && !['pending', 'due', 'overdue'].includes(prevStatus)) {
    const error = new Error('Chỉ có thể xác nhận bảo dưỡng từ lịch chờ hoặc quá hạn');
    error.status = 409;
    throw error;
  }

  if (nextStatus === 'in_progress' && prevStatus !== 'confirmed') {
    const error = new Error('Chỉ có thể bắt đầu bảo dưỡng từ lịch đã xác nhận');
    error.status = 409;
    throw error;
  }

  if (nextStatus === 'completed' && prevStatus !== 'in_progress') {
    const error = new Error('Chỉ có thể hoàn tất từ lịch đang bảo dưỡng');
    error.status = 409;
    throw error;
  }

  if (nextStatus === 'cancelled' && ['completed', 'cancelled'].includes(prevStatus)) {
    const error = new Error('Lịch đã hoàn tất/hủy trước đó, không thể hủy lại');
    error.status = 409;
    throw error;
  }

  const nowYmd = toYmd(new Date());
  const startedAt = payload.started_at ? String(payload.started_at) : nowYmd;
  const completedDate = payload.completed_date ? String(payload.completed_date) : nowYmd;
  const parsedMeta = parseScheduleReasonMeta(current.reason || '');
  const nextDueDate = calcNextDueDate({
    completedDate,
    requestedNextDueDate: payload.next_due_date,
    maintenanceType: payload.maintenance_type || parsedMeta.maintenance_type,
    equipment: current.equipment,
    requestedIntervalDays: payload.next_interval_days
  });
  const effectiveTechnician = String(payload.technician || parsedMeta.technician || current.equipment?.manager || '').trim() || null;
  const effectiveTechnicianId = String(payload.technician_id || parsedMeta.technician_id || '').trim() || null;
  const assignmentStatus = String(payload.assignment_status || parsedMeta.assignment_status || (effectiveTechnician ? 'assigned' : 'unassigned')).trim();
  const assignmentStatusLabel = String(payload.assignment_status_label || parsedMeta.assignment_status_label || (assignmentStatus === 'assigned' ? 'Phân công thủ công' : 'Chưa phân công')).trim();
  const assignmentSource = String(payload.assignment_source || parsedMeta.assignment_source || (assignmentStatus === 'assigned' ? 'manual_assigned' : 'ai_recommended')).trim();
  const recommendedTechnicianId = String(payload.recommended_technician_id || parsedMeta.recommended_technician_id || effectiveTechnicianId || '').trim();
  const recommendedTechnician = String(payload.recommended_technician || parsedMeta.recommended_technician || effectiveTechnician || '').trim();
  const recommendedTeam = String(payload.recommended_team || parsedMeta.recommended_team || payload.maintenance_department || parsedMeta.maintenance_department || '').trim();

  const reasonByTransition = nextStatus === 'in_progress'
    ? appendScheduleTimeline(current.reason, 'Bắt đầu bảo dưỡng', {
      started_at: startedAt,
      technician: effectiveTechnician,
      note: payload.note
    })
    : nextStatus === 'confirmed'
      ? appendScheduleTimeline(current.reason, 'Xác nhận bảo dưỡng', {
        technician: effectiveTechnician,
        note: payload.note
      })
    : nextStatus === 'completed'
      ? appendScheduleTimeline(current.reason, 'Hoàn tất bảo dưỡng', {
        completed_date: completedDate,
        technician: effectiveTechnician,
        note: payload.note
      })
      : payload.note
        ? `${current.reason || ''}${current.reason ? ' | ' : ''}Cập nhật: ${payload.note}`
        : current.reason;

  const materialCostInput = toNullableNumber(payload.cost_material, parsedMeta.cost_material ?? null);
  const laborCostInput = toNullableNumber(payload.cost_labor, parsedMeta.cost_labor ?? null);
  const otherCostInput = toNullableNumber(payload.cost_other, parsedMeta.cost_other ?? null);
  const breakdownTotalInput = calcBreakdownTotal(materialCostInput, laborCostInput, otherCostInput);
  const explicitActualCostInput = toNullableNumber(payload.actual_cost ?? payload.cost, parsedMeta.actual_cost ?? null);
  const resolvedActualCostInput = explicitActualCostInput != null ? explicitActualCostInput : breakdownTotalInput;
  const estimatedCostInput = toNullableNumber(payload.estimated_cost, parsedMeta.estimated_cost ?? null);
  const overrideActualCost = Boolean(explicitActualCostInput != null && breakdownTotalInput != null && Math.abs(explicitActualCostInput - breakdownTotalInput) > 0.5);

  if (nextStatus === 'completed' && resolvedActualCostInput == null) {
    const error = new Error('actual_cost là bắt buộc khi hoàn tất bảo dưỡng');
    error.status = 400;
    throw error;
  }

  const effectiveEstimatedCost = estimatedCostInput != null ? estimatedCostInput : (current.equipment?.repair_cost ?? null);

  const normalizedReason = buildScheduleReason({
    reason: reasonByTransition,
    maintenance_type: payload.maintenance_type || parsedMeta.maintenance_type,
    priority: payload.priority || parsedMeta.priority,
    technician_id: effectiveTechnicianId,
    technician: effectiveTechnician,
    recommended_technician_id: recommendedTechnicianId,
    recommended_technician: recommendedTechnician,
    recommended_team: recommendedTeam,
    assignment_status: assignmentStatus,
    assignment_status_label: assignmentStatusLabel,
    assignment_source: assignmentSource,
    note: payload.note || parsedMeta.note,
    source: payload.source || current.source || parsedMeta.source,
    maintenance_department: payload.maintenance_department || parsedMeta.maintenance_department || recommendedTeam,
    estimated_cost: effectiveEstimatedCost,
    cost_material: materialCostInput,
    cost_labor: laborCostInput,
    cost_other: otherCostInput,
    cost_breakdown_total: breakdownTotalInput,
    actual_cost: resolvedActualCostInput,
    actual_cost_source: explicitActualCostInput != null
      ? (overrideActualCost ? 'manual_override' : 'manual_entry')
      : (breakdownTotalInput != null ? 'breakdown_auto' : (parsedMeta.actual_cost_source || 'manual_entry')),
    actual_cost_override: overrideActualCost,
    cost_override_note: overrideActualCost
      ? (String(payload.cost_override_note || '').trim() || 'Chi phí thực tế được chỉnh tay khác tổng breakdown')
      : null,
    condition_score_after: payload.condition_score_after != null ? payload.condition_score_after : parsedMeta.condition_score_after,
    next_due_date: nextDueDate,
    started_at: ['confirmed', 'in_progress'].includes(nextStatus) ? startedAt : parsedMeta.started_at,
    completed_date: nextStatus === 'completed' ? completedDate : parsedMeta.completed_date
  });

  const updated = await prisma.$transaction(async (tx) => {
    const schedule = await tx.maintenanceSchedule.update({
      where: { schedule_id: normalizedId },
      data: {
        status: nextStatus,
        reason: normalizedReason,
        source: normalizeSource(payload.source || current.source, 'manual')
      },
      include: {
        equipment: {
          select: {
            equipment_id: true,
            serial_number: true,
            name: true,
            status: true,
            next_maintenance_due: true,
            manager: true,
            condition_score: true,
            wear_level: true,
            expected_lifespan_years: true,
            lifespan: true,
            allocation_year: true
          }
        }
      }
    });

    if (['confirmed', 'in_progress'].includes(nextStatus)) {
      await tx.equipment.update({
        where: { equipment_id: current.equipment_id },
        data: { status: 'Đang bảo dưỡng' }
      });

      await tx.maintenanceLog.create({
        data: {
          equipment_id: current.equipment_id,
          maintenance_date: startedAt,
          maintenance_type: parsedMeta.maintenance_type || (nextStatus === 'confirmed' ? 'Tiếp nhận bảo dưỡng' : 'Bắt đầu bảo dưỡng'),
          description: payload.note || (nextStatus === 'confirmed'
            ? 'Xác nhận tiếp nhận bảo dưỡng và khóa trang bị theo lịch'
            : 'Xác nhận bắt đầu bảo dưỡng theo lịch'),
          cost: 0,
          status_before: current.equipment?.status || 'Sẵn sàng',
          status_after: 'Đang bảo dưỡng',
          usage_count_at_time: 0
        }
      });
    }

    if (nextStatus === 'completed') {
      const incomingActions = Array.isArray(payload.actions) ? payload.actions : [];
      const materialCost = materialCostInput;
      const laborCost = laborCostInput;
      const otherCost = otherCostInput;
      const calculatedActualCost = breakdownTotalInput;
      const actualCost = resolvedActualCostInput;
      const estimatedCost = effectiveEstimatedCost;
      const actualCostSource = explicitActualCostInput != null
        ? (overrideActualCost ? 'manual_override' : 'manual_entry')
        : (calculatedActualCost != null ? 'breakdown_auto' : (parsedMeta.actual_cost_source || 'manual_entry'));
      const maintenanceType = normalizeMaintenanceType(payload.maintenance_type || parsedMeta.maintenance_type);
      const normalizeText = (value) => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const inferredConditionScore = (() => {
        const currentCondition = Number(current.equipment?.condition_score ?? 70);
        if (!Number.isFinite(currentCondition)) return null;

        const maintenanceText = normalizeText(maintenanceType);
        let baseGain = 8;
        if (maintenanceText.includes('dai tu') || maintenanceText.includes('overhaul')) baseGain = 22;
        else if (maintenanceText.includes('sua chua') || maintenanceText.includes('khac phuc')) baseGain = 14;

        const wearPenalty = Math.min(6, Math.max(0, Number(current.equipment?.wear_level || 0) / 18));
        const currentYear = new Date().getFullYear();
        const lifespan = Math.max(1, Number(current.equipment?.expected_lifespan_years || current.equipment?.lifespan || 10));
        const yearsUsed = current.equipment?.allocation_year
          ? Math.max(0, currentYear - Number(current.equipment.allocation_year || currentYear))
          : 0;
        const ageRatio = yearsUsed / lifespan;
        const agePenalty = ageRatio >= 0.9 ? 6 : ageRatio >= 0.75 ? 4 : ageRatio >= 0.6 ? 2 : 0;
        const rawScore = currentCondition + baseGain - wearPenalty - agePenalty;
        return Math.round(Math.max(35, Math.min(98, rawScore)));
      })();
      const snapshotConditionScore = payload.condition_score_after != null
        ? toNullableNumber(payload.condition_score_after, null)
        : inferredConditionScore;
      const snapshotWearLevel = snapshotConditionScore != null
        ? Math.max(0, Math.min(100, Math.round(100 - snapshotConditionScore)))
        : null;
      const performedByUnit = String(payload.performed_by_unit || parsedMeta.performed_by_unit || actor?.unit || '').trim() || null;
      const maintenanceDepartment = String(payload.maintenance_department || parsedMeta.maintenance_department || '').trim() || null;
      const statusAfter = String(payload.status_after || parsedMeta.status_after || 'Sẵn sàng').trim() || 'Sẵn sàng';
      const resultLabel = String(payload.result_label || parsedMeta.result_label || 'Đã hoàn tất').trim() || 'Đã hoàn tất';
      const completionContent = String(payload.content || parsedMeta.content || '').trim() || 'Hoàn tất bảo dưỡng theo lịch';

      await tx.equipment.update({
        where: { equipment_id: current.equipment_id },
        data: {
          last_maintenance: completedDate,
          next_maintenance_due: nextDueDate,
          condition_score: snapshotConditionScore != null ? snapshotConditionScore : undefined,
          status: 'Sẵn sàng'
        }
      });

      const completionAction = {
        action: 'schedule_completed',
        completed_by: payload.completed_by || actor?.full_name || actor?.user_id || null,
        technician_id: effectiveTechnicianId,
        technician: effectiveTechnician,
        recommended_technician_id: recommendedTechnicianId,
        recommended_technician: recommendedTechnician,
        recommended_team: recommendedTeam,
        assignment_status: assignmentStatus,
        assignment_status_label: assignmentStatusLabel,
        assignment_source: assignmentSource,
        maintenance_department: maintenanceDepartment,
        performed_by_unit: performedByUnit,
        completed_at: completedDate,
        maintenance_type: maintenanceType,
        result_label: resultLabel,
        status_after: statusAfter,
        content: completionContent,
        estimated_cost: estimatedCost,
        actual_cost: actualCost,
        cost_material: materialCost,
        cost_labor: laborCost,
        cost_other: otherCost,
        cost_breakdown_total: calculatedActualCost,
        actual_cost_source: actualCostSource,
        actual_cost_override: overrideActualCost,
        cost_override_note: overrideActualCost
          ? (String(payload.cost_override_note || '').trim() || 'Chi phí thực tế được chỉnh tay khác tổng breakdown')
          : null,
        condition_score_after: snapshotConditionScore,
        source: normalizeSource(payload.source || current.source || parsedMeta.source, 'manual')
      };

      await tx.maintenanceRecord.create({
        data: {
          record_id: uuid(),
          equipment_id: current.equipment_id,
          maintenance_date: completedDate,
          technician: effectiveTechnician || current.equipment?.manager || actor?.full_name || null,
          content: completionContent,
          cost: actualCost,
          note: payload.note || null,
          actions: [...incomingActions, completionAction],
          next_due_date: nextDueDate,
          status: resultLabel
        }
      });

      await tx.maintenanceLog.create({
        data: {
          equipment_id: current.equipment_id,
          maintenance_date: completedDate,
          maintenance_type: maintenanceType || 'Hoàn tất bảo dưỡng',
          description: completionContent,
          cost: actualCost,
          status_before: 'Đang bảo dưỡng',
          status_after: statusAfter,
          usage_count_at_time: 0
        }
      });

      await tx.maintenancePrediction.updateMany({
        where: {
          equipment_id: current.equipment_id,
          status: 'pending'
        },
        data: { status: 'resolved' }
      });

      await tx.notification.deleteMany({
        where: {
          target_type: 'equipment',
          target_ref: { startsWith: `maintenance_schedule:${normalizedId}` }
        }
      });
    }

    if (nextStatus === 'cancelled') {
      if (isEquipmentUnderMaintenance(current.equipment?.status)) {
        await tx.equipment.update({
          where: { equipment_id: current.equipment_id },
          data: { status: 'Sẵn sàng' }
        });
      }
    }

    return schedule;
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.maintenance_schedule.update_status',
      target: normalizedId,
      detail: `Cập nhật trạng thái lịch bảo dưỡng ${current.equipment?.name || current.equipment_id}: ${getScheduleStatusLabel(current.status)} -> ${getScheduleStatusLabel(nextStatus)}`
    });
  }

  const eqName = updated.equipment?.name || 'Trang bị';
  const eqSerial = updated.equipment?.serial_number || updated.equipment?.equipment_id || current.equipment_id;
  if (nextStatus === 'confirmed') {
    await createMaintenanceNotificationIfMissing({
      notificationKey: `maintenance_schedule:${normalizedId}:confirmed:${toYmd(new Date())}`,
      title: `Đã xác nhận bảo dưỡng: ${eqName}`,
      message: `${eqName} (${eqSerial}) đã được tiếp nhận bảo dưỡng và chuyển sang trạng thái khóa sử dụng.`,
      dueDate: updated.scheduled_date,
      status: 'pending'
    });
  }

  if (nextStatus === 'in_progress') {
    await createMaintenanceNotificationIfMissing({
      notificationKey: `maintenance_schedule:${normalizedId}:in_progress:${startedAt}`,
      title: `Bắt đầu bảo dưỡng: ${eqName}`,
      message: `Đã bắt đầu bảo dưỡng ${eqName} (${eqSerial}) từ lịch ngày ${updated.scheduled_date}.`,
      dueDate: updated.scheduled_date,
      status: 'pending'
    });
  }

  const updatedStatus = String(updated?.status || '').toLowerCase();
  if (['pending', 'due', 'overdue', 'confirmed', 'in_progress'].includes(updatedStatus)) {
    await notifyScheduleByDueLevel(updated, updated.equipment);
  }

  return {
    ...updated,
    meta: parseScheduleReasonMeta(updated.reason || ''),
    status_label: getScheduleStatusLabel(updated.status),
    days_left: daysUntilFromToday(updated.scheduled_date)
  };
}

async function resolveManagerPayload(payload = {}, options = {}) {
  const requestedManagerId = String(payload.manager_id || '').trim();
  const legacyManagerName = String(payload.manager_name || payload.manager || '').trim();
  const requireEligible = options.requireEligible !== undefined ? Boolean(options.requireEligible) : true;
  const allowAnyActive = options.allowAnyActiveSoldier !== undefined ? Boolean(options.allowAnyActiveSoldier) : false;
  const scopeCategory = String(options.category ?? payload.category ?? '').trim();
  const scopeEquipmentId = String(options.equipment_id ?? payload.equipment_id ?? '').trim();
  const scopeManagingUnit = String(options.managing_unit ?? payload.managing_unit ?? payload.unit ?? '').trim();

  if (!requestedManagerId) {
    return {
      manager_id: null,
      manager_name: legacyManagerName || null,
      manager: legacyManagerName || null,
      manager_info: null
    };
  }

  const candidate = await soldierService.getEquipmentManagerCandidateById(requestedManagerId, {
    active_only: true,
    require_confirmed: false,
    include_role_hint: true,
    allow_any_active_soldier: allowAnyActive,
    category: scopeCategory,
    equipment_id: scopeEquipmentId,
    managing_unit: scopeManagingUnit
  });

  if (!candidate || (requireEligible && !candidate?.soldier_id)) {
    const error = new Error('Người quản lý không hợp lệ hoặc không còn đủ điều kiện quản lý trang bị');
    error.status = 400;
    throw error;
  }

  return {
    manager_id: candidate.soldier_id,
    manager_name: candidate.full_name || legacyManagerName || null,
    manager: candidate.full_name || legacyManagerName || null,
    manager_info: candidate
  };
}

function normalizeEquipmentManagerView(row = {}, managerInfo = null) {
  const info = managerInfo || null;
  const resolvedName = info?.full_name || row.manager_name || row.manager || null;
  const resolvedDisplay = info
    ? `${info.rank ? `${info.rank} ` : ''}${info.full_name}`.trim()
    : resolvedName;
  return {
    ...row,
    manager_id: row.manager_id || null,
    manager_name: resolvedName,
    manager: resolvedName,
    manager_display: resolvedDisplay,
    manager_info: info
      ? {
        soldier_id: info.soldier_id,
        service_number: info.service_number || null,
        full_name: info.full_name,
        rank: info.rank || null,
        unit: info.unit || null,
        position: info.position || null,
        branch: info.branch || null,
        status: info.status || null,
        linked_user_id: info.linked_user_id || null,
        linked_user_role: info.linked_user_role || null,
        eligibility_reasons: Array.isArray(info.eligibility_reasons) ? info.eligibility_reasons : []
      }
      : null
  };
}

async function enrichEquipmentManagers(rows = []) {
  const list = Array.isArray(rows) ? rows : [];
  const ids = [...new Set(list.map((row) => String(row?.manager_id || '').trim()).filter(Boolean))];
  if (!ids.length) return list.map((row) => normalizeEquipmentManagerView(row, null));

  const managers = await prisma.soldier.findMany({
    where: { soldier_id: { in: ids } },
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

  const byId = new Map(managers.map((item) => [item.soldier_id, item]));
  return list.map((row) => normalizeEquipmentManagerView(row, byId.get(String(row?.manager_id || '').trim()) || null));
}

async function mapEquipmentData(payload = {}, options = {}) {
  const managerResolved = await resolveManagerPayload(payload, {
    requireEligible: options.requireEligible,
    allowAnyActiveSoldier: options.allowAnyActiveSoldier,
    category: payload.category,
    equipment_id: options.equipment_id || payload.equipment_id,
    managing_unit: payload.managing_unit || payload.unit
  });

  return {
    serial_number: payload.serial_number,
    name: payload.name,
    category: payload.category,
    model: payload.model || null,
    unit: payload.unit || null,
    lifespan: toNullableNumber(payload.lifespan ?? payload.expected_lifespan_years, null),
    equipment_type: payload.equipment_type || null,
    group: payload.group || 'Tác chiến',
    status: payload.status || 'Sẵn sàng',
    condition_score: clampNumber(payload.condition_score, { min: 0, max: 100, fallback: 80 }),
    location: payload.location || 'Kho Trung tâm',
    import_date: payload.import_date || null,
    expected_lifespan_years: toNullableNumber(payload.expected_lifespan_years ?? payload.lifespan, null),
    purchase_date: payload.purchase_date || null,
    purchase_cost: toNullableNumber(payload.purchase_cost, null),
    warranty_until: payload.warranty_until || null,
    commissioning_date: payload.commissioning_date || null,
    last_maintenance: payload.last_maintenance || new Date().toISOString().slice(0, 10),
    next_maintenance_due: payload.next_maintenance_due || null,
    usage_per_week: clampNumber(payload.usage_per_week, { min: 0, fallback: 10 }),
    usage_hours: clampNumber(payload.usage_hours, { min: 0, fallback: 0 }),
    usage_count: clampNumber(payload.usage_count, { min: 0, fallback: 0 }),
    total_run_km: clampNumber(payload.total_run_km, { min: 0, fallback: 0 }),
    current_quantity: clampNumber(payload.current_quantity, { min: 0, fallback: 1 }),
    minimum_quantity: clampNumber(payload.minimum_quantity, { min: 0, fallback: 1 }),
    monthly_consumption_rate: clampNumber(payload.monthly_consumption_rate, { min: 0, fallback: 0 }),
    lead_time_days: clampNumber(payload.lead_time_days, { min: 0, fallback: 30 }),
    wear_level: clampNumber(payload.wear_level, { min: 0, max: 100, fallback: 0 }),
    repair_cost: clampNumber(payload.repair_cost, { min: 0, fallback: 0 }),
    replacement_cost: clampNumber(payload.replacement_cost, { min: 0, fallback: 0 }),
    maintenance_interval_days: clampNumber(payload.maintenance_interval_days, { min: 1, fallback: DEFAULT_MAINTENANCE_INTERVAL_DAYS }),
    maintenance_interval_hours: clampNumber(payload.maintenance_interval_hours, { min: 0, fallback: null }),
    maintenance_interval_usage_count: clampNumber(payload.maintenance_interval_usage_count, { min: 0, fallback: null }),
    criticality_level: normalizeCriticalityLevel(payload.criticality_level, 'Trung bình'),
    ai_alert_level: payload.ai_alert_level || 'Thấp',
    image: payload.image || null,
    managing_unit: payload.managing_unit || null,
    manufacturer: payload.manufacturer || null,
    manager_id: managerResolved.manager_id,
    manager_name: managerResolved.manager_name,
    manager: managerResolved.manager,
    notes: payload.notes || null,
    allocation_year: toNullableNumber(payload.allocation_year, new Date().getFullYear())
  };
}

async function syncInventoryFromEquipment(equipmentId, payload = {}) {
  const currentQuantity = toNullableNumber(payload.current_quantity, 0);
  const minThreshold = toNullableNumber(payload.minimum_quantity, 0);

  await prisma.inventory.upsert({
    where: { equipment_id: equipmentId },
    update: {
      current_quantity: currentQuantity,
      min_threshold: minThreshold,
      max_capacity: toNullableNumber(payload.max_capacity, null)
    },
    create: {
      equipment_id: equipmentId,
      current_quantity: currentQuantity,
      min_threshold: minThreshold,
      max_capacity: toNullableNumber(payload.max_capacity, null)
    }
  });
}

async function listEquipment(filters = {}) {
  const query = {};
  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.category) {
    query.category = filters.category;
  }
  if (filters.managing_unit) {
    query.managing_unit = filters.managing_unit;
  }

  const availableForUse = parseBooleanLike(filters.available_for_use, false) || parseBooleanLike(filters.exclude_maintenance, false);
  if (availableForUse) {
    query.NOT = [
      { status: { in: ['Bảo dưỡng', 'Đang bảo dưỡng'] } }
    ];
    query.maintenanceSchedules = {
      none: {
        status: { in: ACTIVE_MAINTENANCE_SCHEDULE_STATUSES }
      }
    };
  }

  const equipment = await prisma.equipment.findMany({
    where: query,
    orderBy: { created_at: 'desc' }
  });
  const normalized = await enrichEquipmentManagers(equipment);
  return normalized;
}

/**
 * Generate serial number based on format: TYPE-UNIT-YEAR-SEQUENCE
 * e.g., VKCN-BTL01-2026-000001
 */
async function generateSerialNumber(category, managingUnit, allocationYear) {
  const typeCode = CATEGORY_CODE_MAP[category] || 'KHAC';
  const unitCode = UNIT_CODE_MAP[managingUnit] || 'KTT01';
  const year = allocationYear || new Date().getFullYear();

  // Find the max sequence for this combination
  const prefix = `${typeCode}-${unitCode}-${year}-`;
  const existing = await prisma.equipment.findMany({
    where: {
      serial_number: { startsWith: prefix }
    },
    select: { serial_number: true },
    orderBy: { serial_number: 'desc' },
    take: 1
  });

  let nextSeq = 1;
  if (existing.length > 0) {
    const lastSerial = existing[0].serial_number;
    const lastSeqStr = lastSerial.split('-').pop();
    const lastSeq = parseInt(lastSeqStr, 10);
    if (!isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  const seqStr = String(nextSeq).padStart(6, '0');
  return `${typeCode}-${unitCode}-${year}-${seqStr}`;
}

async function createEquipment(payload, actor) {
  // Auto-generate serial number if not provided
  let serialNumber = payload.serial_number;
  if (!serialNumber || serialNumber === 'auto') {
    serialNumber = await generateSerialNumber(
      payload.category,
      payload.managing_unit,
      payload.allocation_year
    );
  }

  const mappedData = await mapEquipmentData({ ...payload, serial_number: serialNumber }, {
    requireEligible: true,
    allowAnyActiveSoldier: false,
    equipment_id: null
  });

  const equipment = await prisma.equipment.create({
    data: {
      equipment_id: uuid(),
      ...mappedData
    }
  });

  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'equipment.create',
    target: equipment.equipment_id,
    detail: `Thêm trang bị ${equipment.name} (${equipment.serial_number})`
  });

  await syncInventoryFromEquipment(equipment.equipment_id, payload);

  const [hydrated] = await enrichEquipmentManagers([equipment]);
  return hydrated;
}

async function updateEquipment(equipmentId, payload, actor) {
  try {
    const existing = await prisma.equipment.findUnique({ where: { equipment_id: equipmentId } });
    if (!existing) {
      const notFound = new Error('Không tìm thấy trang bị');
      notFound.status = 404;
      throw notFound;
    }

    const mergedPayload = {
      ...existing,
      ...payload
    };

    const mappedData = await mapEquipmentData(mergedPayload, {
      requireEligible: true,
      allowAnyActiveSoldier: false,
      equipment_id: equipmentId
    });

    const equipment = await prisma.equipment.update({
      where: { equipment_id: equipmentId },
      data: mappedData
    });
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.update',
      target: equipmentId,
      detail: 'Cập nhật trang bị'
    });

    await syncInventoryFromEquipment(equipmentId, mergedPayload);

    const [hydrated] = await enrichEquipmentManagers([equipment]);
    return hydrated;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy trang bị');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function recordMaintenance(equipmentId, payload, actor) {
  const equipment = await prisma.equipment.findUnique({ where: { equipment_id: equipmentId } });
  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị');
    error.status = 404;
    throw error;
  }

  const record = await prisma.maintenanceRecord.create({
    data: {
      record_id: uuid(),
      equipment_id: equipmentId,
      maintenance_date: payload.maintenance_date,
      technician: payload.technician || actor.full_name,
      content: payload.content || payload.note || '',
      cost: toNullableNumber(payload.cost, 0),
      note: payload.note || '',
      actions: payload.actions || [],
      next_due_date: payload.next_due_date || null,
      status: payload.status || 'Đã hoàn tất'
    }
  });

  await prisma.equipment.update({
    where: { equipment_id: equipmentId },
    data: {
      last_maintenance: payload.maintenance_date,
      next_maintenance_due: payload.next_due_date || null,
      status: payload.status === 'Đang thực hiện' ? 'Bảo dưỡng' : equipment.status
    }
  });

  await prisma.maintenanceLog.create({
    data: {
      equipment_id: equipmentId,
      maintenance_date: payload.maintenance_date,
      maintenance_type: payload.maintenance_type || 'định kỳ',
      description: payload.content || payload.note || '',
      cost: toNullableNumber(payload.cost, 0),
      status_before: equipment.status,
      status_after: payload.status === 'Đang thực hiện' ? 'Bảo dưỡng' : (payload.status || equipment.status),
      usage_count_at_time: toNullableNumber(equipment.usage_count, 0)
    }
  });

  await recordAudit({
    actorId: actor.user_id,
    actorRole: actor.role,
    action: 'equipment.maintenance',
    target: equipmentId,
    detail: 'Ghi nhận bảo dưỡng trang bị'
  });

  return record;
}

async function getMaintenanceHistory(equipmentId) {
  const [logs, records, schedules] = await Promise.all([
    prisma.maintenanceLog.findMany({
      where: { equipment_id: equipmentId },
      orderBy: { maintenance_date: 'desc' }
    }),
    prisma.maintenanceRecord.findMany({
      where: { equipment_id: equipmentId },
      orderBy: { maintenance_date: 'desc' }
    }),
    prisma.maintenanceSchedule.findMany({
      where: {
        equipment_id: equipmentId,
        status: { in: ['completed', 'cancelled'] }
      },
      orderBy: { scheduled_date: 'desc' }
    })
  ]);

  const scheduleTimeline = schedules.map((item) => ({
    history_id: `schedule:${item.schedule_id}`,
    equipment_id: item.equipment_id,
    date: item.scheduled_date,
    source_type: 'schedule',
    status: item.status,
    status_label: getScheduleStatusLabel(item.status),
    title: item.status === 'completed' ? 'Lịch bảo dưỡng đã hoàn tất' : 'Lịch bảo dưỡng đã hủy',
    note: parseScheduleReasonMeta(item.reason || '').note || null,
    meta: parseScheduleReasonMeta(item.reason || '')
  }));

  const recordTimeline = records.map((item) => {
    const actions = Array.isArray(item.actions) ? item.actions : [];
    const completionAction = actions.find((entry) => String(entry?.action || '').toLowerCase() === 'schedule_completed') || null;
    const estimatedCost = completionAction?.estimated_cost != null ? toNullableNumber(completionAction?.estimated_cost, null) : null;
    const materialCost = completionAction?.cost_material != null ? toNullableNumber(completionAction?.cost_material, null) : null;
    const laborCost = completionAction?.cost_labor != null ? toNullableNumber(completionAction?.cost_labor, null) : null;
    const otherCost = completionAction?.cost_other != null ? toNullableNumber(completionAction?.cost_other, null) : null;
    const actualCost = completionAction?.actual_cost != null ? toNullableNumber(completionAction?.actual_cost, null) : toNullableNumber(item.cost, null);

    return {
      history_id: `record:${item.record_id}`,
      equipment_id: item.equipment_id,
      date: item.maintenance_date,
      source_type: 'record',
      status: item.status || 'Đã hoàn tất',
      status_label: item.status || 'Đã hoàn tất',
      title: item.content || 'Biên bản bảo dưỡng',
      note: item.note || null,
      meta: {
        technician: item.technician || null,
        cost: actualCost,
        actual_cost: actualCost,
          wear_level: snapshotWearLevel != null ? snapshotWearLevel : undefined,
        estimated_cost: estimatedCost,
        cost_material: materialCost,
        cost_labor: laborCost,
        cost_other: otherCost,
        cost_breakdown_total: completionAction?.cost_breakdown_total != null
          ? toNullableNumber(completionAction?.cost_breakdown_total, null)
          : calcBreakdownTotal(materialCost, laborCost, otherCost),
        actual_cost_source: completionAction?.actual_cost_source || null,
        actual_cost_override: parseBooleanLike(completionAction?.actual_cost_override, false),
        next_due_date: item.next_due_date || null,
        actions
      }
    };
  });

  const logTimeline = logs.map((item) => ({
    history_id: `log:${item.log_id}`,
    equipment_id: item.equipment_id,
    date: item.maintenance_date,
    source_type: 'log',
    status: item.status_after || 'N/A',
    status_label: item.status_after || 'N/A',
    title: item.maintenance_type || 'Nhật ký bảo dưỡng',
    note: item.description || null,
    meta: {
      cost: item.cost,
      status_before: item.status_before,
      status_after: item.status_after,
      usage_count_at_time: item.usage_count_at_time
    }
  }));

  const merged = [...scheduleTimeline, ...recordTimeline, ...logTimeline]
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  return merged;
}

async function listMaintenanceHistory(filters = {}) {
  const whereSchedule = {
    status: { in: ['completed', 'cancelled'] }
  };
  const whereRecord = {};
  const whereLog = {};

  if (filters.equipment_id) {
    whereSchedule.equipment_id = String(filters.equipment_id);
    whereRecord.equipment_id = String(filters.equipment_id);
    whereLog.equipment_id = String(filters.equipment_id);
  }

  if (filters.from_date || filters.to_date) {
    const fromDate = filters.from_date ? String(filters.from_date).trim() : null;
    const toDate = filters.to_date ? String(filters.to_date).trim() : null;

    if (fromDate && !isValidYmd(fromDate)) {
      const error = new Error('from_date phải có định dạng YYYY-MM-DD hợp lệ');
      error.status = 400;
      throw error;
    }
    if (toDate && !isValidYmd(toDate)) {
      const error = new Error('to_date phải có định dạng YYYY-MM-DD hợp lệ');
      error.status = 400;
      throw error;
    }

    if (fromDate || toDate) {
      whereSchedule.scheduled_date = {};
      whereRecord.maintenance_date = {};
      whereLog.maintenance_date = {};
      if (fromDate) {
        whereSchedule.scheduled_date.gte = fromDate;
        whereRecord.maintenance_date.gte = fromDate;
        whereLog.maintenance_date.gte = fromDate;
      }
      if (toDate) {
        whereSchedule.scheduled_date.lte = toDate;
        whereRecord.maintenance_date.lte = toDate;
        whereLog.maintenance_date.lte = toDate;
      }
    }
  }

  const [schedules, records, logs] = await Promise.all([
    prisma.maintenanceSchedule.findMany({
      where: whereSchedule,
      orderBy: { scheduled_date: 'desc' },
      include: {
        equipment: {
          select: {
            equipment_id: true,
            serial_number: true,
            name: true,
            category: true,
            status: true
          }
        }
      }
    }),
    prisma.maintenanceRecord.findMany({
      where: whereRecord,
      orderBy: { maintenance_date: 'desc' },
      include: {
        equipment: {
          select: {
            equipment_id: true,
            serial_number: true,
            name: true,
            category: true,
            status: true
          }
        }
      }
    }),
    prisma.maintenanceLog.findMany({
      where: whereLog,
      orderBy: { maintenance_date: 'desc' },
      include: {
        equipment: {
          select: {
            equipment_id: true,
            serial_number: true,
            name: true,
            category: true,
            status: true
          }
        }
      }
    })
  ]);

  const items = [
    ...schedules.map((item) => ({
      history_id: `schedule:${item.schedule_id}`,
      date: item.scheduled_date,
      source_type: 'schedule',
      equipment: item.equipment,
      schedule_id: item.schedule_id,
      status: item.status,
      status_label: getScheduleStatusLabel(item.status),
      meta: parseScheduleReasonMeta(item.reason || '')
    })),
    ...records.map((item) => ({
      history_id: `record:${item.record_id}`,
      date: item.maintenance_date,
      source_type: 'record',
      equipment: item.equipment,
      record_id: item.record_id,
      status: item.status || 'Đã hoàn tất',
      status_label: item.status || 'Đã hoàn tất',
      meta: {
        technician: item.technician || null,
        cost: item.cost,
        note: item.note || null,
        next_due_date: item.next_due_date || null,
        actions: Array.isArray(item.actions) ? item.actions : [],
        content: item.content || null
      }
    })),
    ...logs.map((item) => ({
      history_id: `log:${item.log_id}`,
      date: item.maintenance_date,
      source_type: 'log',
      equipment: item.equipment,
      log_id: item.log_id,
      status: item.status_after || 'N/A',
      status_label: item.status_after || 'N/A',
      meta: {
        maintenance_type: item.maintenance_type || null,
        description: item.description || null,
        status_before: item.status_before,
        status_after: item.status_after,
        cost: item.cost,
        usage_count_at_time: item.usage_count_at_time
      }
    }))
  ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  return items;
}

function parseTrainingUsageMarker(purpose = '') {
  const raw = String(purpose || '').trim();
  if (!raw.startsWith('training-session:')) {
    return {
      isTrainingUsage: false,
      sessionId: null,
      equipmentId: null,
      raw
    };
  }
  const parts = raw.split(':');
  return {
    isTrainingUsage: true,
    sessionId: parts.length >= 3 ? String(parts[1] || '').trim() : null,
    equipmentId: parts.length >= 3 ? String(parts[2] || '').trim() : null,
    raw
  };
}

function normalizeMovementStatus(value, fallback = 'pending_approval') {
  const key = String(value || '').trim().toLowerCase();
  if (MOVEMENT_WORKFLOW_STATUSES.includes(key)) return key;
  return fallback;
}

function getMovementStatusLabel(status) {
  const key = normalizeMovementStatus(status, 'pending_approval');
  return MOVEMENT_STATUS_LABEL_MAP[key] || MOVEMENT_STATUS_LABEL_MAP.pending_approval;
}

function getMaintenanceSourceLabel(source) {
  const key = String(source || '').trim().toLowerCase();
  if (key === 'ai' || key === 'ai-auto' || key === 'ai_auto') return 'Đề xuất AI';
  if (key === 'system') return 'Hệ thống';
  return 'Thủ công';
}

async function readMovementWorkflowStore() {
  const row = await prisma.systemConfig.findUnique({ where: { key: MOVEMENT_WORKFLOW_KEY } });
  const value = row?.value;
  if (!value || typeof value !== 'object') {
    return { items: [], updated_at: null };
  }
  return {
    items: Array.isArray(value.items) ? value.items : [],
    updated_at: value.updated_at || null
  };
}

async function writeMovementWorkflowStore(items = []) {
  const payload = {
    items,
    updated_at: new Date().toISOString()
  };

  await prisma.systemConfig.upsert({
    where: { key: MOVEMENT_WORKFLOW_KEY },
    create: {
      key: MOVEMENT_WORKFLOW_KEY,
      value: payload,
      description: 'Workflow dieu chuyen trang bi'
    },
    update: {
      value: payload,
      description: 'Workflow dieu chuyen trang bi'
    }
  });
}

function hydrateMovementRecord(item = {}) {
  const status = normalizeMovementStatus(item.status, 'pending_approval');
  return {
    movement_id: String(item.movement_id || '').trim() || uuid(),
    equipment_id: String(item.equipment_id || '').trim(),
    equipment_name: String(item.equipment_name || '').trim() || 'Trang bị',
    serial_number: String(item.serial_number || '').trim() || '--',
    category: String(item.category || '').trim() || '--',
    quantity: Math.max(1, Number(item.quantity || 1)),
    from_unit: String(item.from_unit || '').trim() || null,
    from_location: String(item.from_location || '').trim() || null,
    to_unit: String(item.to_unit || '').trim() || null,
    to_location: String(item.to_location || '').trim() || null,
    requested_by: String(item.requested_by || '').trim() || null,
    approved_by: String(item.approved_by || '').trim() || null,
    handover_by: String(item.handover_by || '').trim() || null,
    received_by: String(item.received_by || '').trim() || null,
    requested_at: item.requested_at || null,
    approved_at: item.approved_at || null,
    shipped_at: item.shipped_at || null,
    received_at: item.received_at || null,
    completed_at: item.completed_at || null,
    movement_reason: String(item.movement_reason || '').trim() || null,
    status,
    status_label: getMovementStatusLabel(status),
    note: String(item.note || '').trim() || null,
    created_at: item.created_at || null,
    updated_at: item.updated_at || null
  };
}

async function createMovementOrder(payload = {}, actor = null) {
  const equipmentId = String(payload.equipment_id || '').trim();
  if (!equipmentId) {
    const error = new Error('Thiếu equipment_id để tạo phiếu điều chuyển');
    error.status = 400;
    throw error;
  }

  const equipment = await prisma.equipment.findUnique({
    where: { equipment_id: equipmentId },
    select: {
      equipment_id: true,
      name: true,
      serial_number: true,
      category: true,
      managing_unit: true,
      location: true
    }
  });

  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị để điều chuyển');
    error.status = 404;
    throw error;
  }

  const activeSchedule = await prisma.maintenanceSchedule.findFirst({
    where: {
      equipment_id: equipmentId,
      status: { in: ACTIVE_MAINTENANCE_SCHEDULE_STATUSES }
    },
    select: { schedule_id: true }
  });

  if (activeSchedule) {
    const error = new Error('Trang bị đang trong quy trình bảo dưỡng, không thể tạo phiếu điều chuyển');
    error.status = 409;
    throw error;
  }

  const toUnit = String(payload.to_unit || '').trim();
  const toLocation = String(payload.to_location || '').trim();
  if (!toUnit && !toLocation) {
    const error = new Error('Cần nhập ít nhất đơn vị đến hoặc vị trí đến');
    error.status = 400;
    throw error;
  }

  const nowIso = new Date().toISOString();
  const movement = hydrateMovementRecord({
    movement_id: uuid(),
    equipment_id: equipment.equipment_id,
    equipment_name: equipment.name,
    serial_number: equipment.serial_number,
    category: equipment.category,
    quantity: Math.max(1, Number(payload.quantity || 1)),
    from_unit: String(payload.from_unit || equipment.managing_unit || '').trim() || null,
    from_location: String(payload.from_location || equipment.location || '').trim() || null,
    to_unit: toUnit || null,
    to_location: toLocation || null,
    requested_by: String(payload.requested_by || actor?.full_name || actor?.user_id || '').trim() || null,
    approved_by: null,
    handover_by: null,
    received_by: null,
    requested_at: payload.requested_at || nowIso,
    approved_at: null,
    shipped_at: null,
    received_at: null,
    completed_at: null,
    movement_reason: String(payload.movement_reason || payload.reason || '').trim() || 'Điều chuyển theo yêu cầu đơn vị',
    status: normalizeMovementStatus(payload.status, 'pending_approval'),
    note: String(payload.note || '').trim() || null,
    created_at: nowIso,
    updated_at: nowIso
  });

  const store = await readMovementWorkflowStore();
  const items = Array.isArray(store.items) ? [...store.items] : [];
  items.unshift(movement);
  await writeMovementWorkflowStore(items);

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.movement.create',
      target: movement.movement_id,
      detail: `Tạo phiếu điều chuyển ${movement.equipment_name}`
    });
  }

  return movement;
}

async function updateMovementOrderStatus(movementId, payload = {}, actor = null) {
  const id = String(movementId || '').trim();
  if (!id) {
    const error = new Error('Thiếu movement_id');
    error.status = 400;
    throw error;
  }

  const nextStatus = normalizeMovementStatus(payload.status, 'pending_approval');
  const store = await readMovementWorkflowStore();
  const items = Array.isArray(store.items) ? [...store.items] : [];
  const index = items.findIndex((item) => String(item?.movement_id || '') === id);
  if (index < 0) {
    const error = new Error('Không tìm thấy phiếu điều chuyển');
    error.status = 404;
    throw error;
  }

  const current = hydrateMovementRecord(items[index]);
  const allowedNext = MOVEMENT_NEXT_STATUS_MAP[current.status] || [];
  if (current.status !== nextStatus && !allowedNext.includes(nextStatus)) {
    const error = new Error(`Không thể chuyển trạng thái từ "${current.status_label}" sang "${getMovementStatusLabel(nextStatus)}"`);
    error.status = 400;
    throw error;
  }

  const nowIso = new Date().toISOString();
  const updated = { ...current, status: nextStatus, status_label: getMovementStatusLabel(nextStatus), updated_at: nowIso };

  if (nextStatus === 'approved') {
    updated.approved_by = String(payload.approved_by || actor?.full_name || actor?.user_id || updated.approved_by || '').trim() || null;
    updated.approved_at = payload.approved_at || nowIso;
  }
  if (nextStatus === 'handed_over') {
    updated.handover_by = String(payload.handover_by || actor?.full_name || actor?.user_id || updated.handover_by || '').trim() || null;
    updated.shipped_at = payload.shipped_at || nowIso;
  }
  if (nextStatus === 'in_transit' && !updated.shipped_at) {
    updated.shipped_at = nowIso;
  }
  if (nextStatus === 'received') {
    updated.received_by = String(payload.received_by || actor?.full_name || actor?.user_id || updated.received_by || '').trim() || null;
    updated.received_at = payload.received_at || nowIso;
  }
  if (nextStatus === 'completed') {
    const equipment = await prisma.equipment.findUnique({
      where: { equipment_id: updated.equipment_id },
      select: { equipment_id: true, status: true }
    });
    const activeSchedule = await prisma.maintenanceSchedule.findFirst({
      where: {
        equipment_id: updated.equipment_id,
        status: { in: ACTIVE_MAINTENANCE_SCHEDULE_STATUSES }
      },
      select: { schedule_id: true }
    });
    if (isEquipmentUnderMaintenance(equipment?.status) || activeSchedule) {
      const error = new Error('Trang bị đang bảo dưỡng, không thể hoàn tất điều chuyển');
      error.status = 409;
      throw error;
    }

    if (!updated.received_at) updated.received_at = nowIso;
    if (!updated.received_by) {
      updated.received_by = String(payload.received_by || actor?.full_name || actor?.user_id || '').trim() || null;
    }
    if (!updated.handover_by) {
      updated.handover_by = String(payload.handover_by || actor?.full_name || actor?.user_id || '').trim() || null;
    }
    updated.completed_at = payload.completed_at || nowIso;

    await prisma.equipment.update({
      where: { equipment_id: updated.equipment_id },
      data: {
        managing_unit: updated.to_unit || undefined,
        location: updated.to_location || undefined
      }
    });

    await prisma.stockTransaction.create({
      data: {
        equipment_id: updated.equipment_id,
        type: 'Xuất',
        quantity: Number(updated.quantity || 1),
        date: String(updated.shipped_at || nowIso).slice(0, 10),
        reason: `[Điều chuyển ${updated.movement_id}] ${updated.movement_reason || 'Điều chuyển trang bị'}`,
        unit_id: updated.from_unit || null
      }
    });

    await prisma.stockTransaction.create({
      data: {
        equipment_id: updated.equipment_id,
        type: 'Nhập',
        quantity: Number(updated.quantity || 1),
        date: String(updated.received_at || nowIso).slice(0, 10),
        reason: `[Điều chuyển ${updated.movement_id}] ${updated.movement_reason || 'Điều chuyển trang bị'}`,
        unit_id: updated.to_unit || null
      }
    });
  }

  if (nextStatus === 'cancelled' && payload.note) {
    updated.note = String(payload.note || '').trim() || updated.note;
  }

  if (payload.note !== undefined) {
    updated.note = String(payload.note || '').trim() || null;
  }
  if (payload.movement_reason !== undefined) {
    updated.movement_reason = String(payload.movement_reason || '').trim() || updated.movement_reason;
  }
  if (payload.to_unit !== undefined) {
    updated.to_unit = String(payload.to_unit || '').trim() || updated.to_unit;
  }
  if (payload.to_location !== undefined) {
    updated.to_location = String(payload.to_location || '').trim() || updated.to_location;
  }

  items[index] = hydrateMovementRecord(updated);
  await writeMovementWorkflowStore(items);

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.movement.status.update',
      target: updated.movement_id,
      detail: `Cập nhật trạng thái điều chuyển ${updated.movement_id} -> ${updated.status_label}`
    });
  }

  return hydrateMovementRecord(updated);
}

async function deleteMovementOrder(movementId, actor = null) {
  const id = String(movementId || '').trim();
  if (!id) {
    const error = new Error('Thiếu movement_id');
    error.status = 400;
    throw error;
  }

  const store = await readMovementWorkflowStore();
  const items = Array.isArray(store.items) ? [...store.items] : [];
  const index = items.findIndex((item) => String(item?.movement_id || '') === id);
  if (index < 0) {
    const error = new Error('Không tìm thấy phiếu điều chuyển để xóa');
    error.status = 404;
    throw error;
  }

  const target = hydrateMovementRecord(items[index]);
  items.splice(index, 1);
  await writeMovementWorkflowStore(items);

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.movement.delete',
      target: target.movement_id,
      detail: `Xóa phiếu điều chuyển ${target.movement_id}`
    });
  }

  return {
    movement_id: target.movement_id,
    history_id: `movement:${target.movement_id}`,
    message: 'Đã xóa phiếu điều chuyển'
  };
}

function mapTrainingTypeLabel(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw) return 'Huấn luyện tổng hợp';
  if (raw.includes('weapon') || raw.includes('vũ khí') || raw.includes('vu khi')) return 'Huấn luyện vũ khí';
  if (raw.includes('physical') || raw.includes('thể lực') || raw.includes('the luc')) return 'Huấn luyện thể lực';
  if (raw.includes('medical') || raw.includes('quân y') || raw.includes('quan y')) return 'Huấn luyện quân y';
  if (raw.includes('communication') || raw.includes('thông tin') || raw.includes('thong tin')) return 'Huấn luyện thông tin liên lạc';
  if (raw.includes('special') || raw.includes('đặc biệt') || raw.includes('dac biet')) return 'Huấn luyện chuyên biệt';
  if (raw.includes('tactical') || raw.includes('chiến thuật') || raw.includes('chien thuat')) return 'Huấn luyện chiến thuật';
  return 'Huấn luyện tổng hợp';
}

function buildUsageConditionStatusLabel(conditionAfter, wearDelta) {
  const condition = toNullableNumber(conditionAfter, null);
  const wear = toNullableNumber(wearDelta, null);
  if (wear != null && wear > 0) return 'Có hao mòn';
  if (condition != null && condition < 60) return 'Cần kiểm tra';
  return 'Tốt';
}

function buildDateRangeWhere({ from_date, to_date }, fieldName) {
  const where = {};
  const fromDate = from_date ? String(from_date).trim() : null;
  const toDate = to_date ? String(to_date).trim() : null;

  if (fromDate && !isValidYmd(fromDate)) {
    const error = new Error('from_date phải có định dạng YYYY-MM-DD hợp lệ');
    error.status = 400;
    throw error;
  }
  if (toDate && !isValidYmd(toDate)) {
    const error = new Error('to_date phải có định dạng YYYY-MM-DD hợp lệ');
    error.status = 400;
    throw error;
  }

  if (fromDate || toDate) {
    where[fieldName] = {};
    if (fromDate) where[fieldName].gte = fromDate;
    if (toDate) where[fieldName].lte = toDate;
  }

  return where;
}

async function listMaintenanceHistoryRecords(filters = {}) {
  const COMPLETED_STATUS_SET = ['đã hoàn tất', 'da hoan tat', 'completed', 'complete', 'hoàn tất'];
  const whereRecord = {
    ...buildDateRangeWhere(filters, 'maintenance_date'),
    OR: [
      { status: { in: ['Đã hoàn tất', 'completed', 'Completed', 'HOAN_TAT'] } },
      { status: null }
    ]
  };

  if (filters.equipment_id) whereRecord.equipment_id = String(filters.equipment_id);

  const records = await prisma.maintenanceRecord.findMany({
    where: whereRecord,
    orderBy: [{ maintenance_date: 'desc' }, { created_at: 'desc' }],
    include: {
      equipment: {
        select: {
          equipment_id: true,
          serial_number: true,
          name: true,
          category: true,
          managing_unit: true,
          location: true,
          manager: true,
          condition_score: true
        }
      }
    }
  });

  const schedules = await prisma.maintenanceSchedule.findMany({
    where: {
      equipment_id: records.length ? { in: [...new Set(records.map((row) => row.equipment_id))] } : undefined,
      status: 'completed'
    },
    select: {
      schedule_id: true,
      equipment_id: true,
      scheduled_date: true,
      reason: true,
      source: true,
      created_at: true
    }
  });

  const scheduleByCompleteKey = new Map();
  schedules.forEach((row) => {
    const meta = parseScheduleReasonMeta(row.reason || '');
    const completedDate = meta.completed_date || row.scheduled_date;
    const key = `${row.equipment_id}|${completedDate}`;
    if (!scheduleByCompleteKey.has(key)) {
      scheduleByCompleteKey.set(key, {
        schedule_id: row.schedule_id,
        source: normalizeSource(meta.source || row.source, 'manual'),
        completed_by: meta.technician || null,
        created_at: row.created_at,
        meta
      });
    }
  });

  const equipmentIds = [...new Set(records.map((row) => row.equipment_id))];
  const logs = equipmentIds.length
    ? await prisma.maintenanceLog.findMany({
      where: {
        equipment_id: { in: equipmentIds },
        ...buildDateRangeWhere(filters, 'maintenance_date')
      },
      orderBy: [{ maintenance_date: 'desc' }, { created_at: 'desc' }]
    })
    : [];

  const logByKey = new Map();
  logs.forEach((log) => {
    const key = `${log.equipment_id}|${log.maintenance_date}`;
    if (!logByKey.has(key)) logByKey.set(key, log);
  });

  const q = String(filters.q || '').trim().toLowerCase();
  const unitFilter = String(filters.unit || '').trim();
  const typeFilter = String(filters.maintenance_type || '').trim().toLowerCase();
  const resultFilter = String(filters.result || '').trim().toLowerCase();

  const items = records
    .map((record) => {
      const log = logByKey.get(`${record.equipment_id}|${record.maintenance_date}`) || null;
      const scheduleMeta = scheduleByCompleteKey.get(`${record.equipment_id}|${record.maintenance_date}`) || null;
      const actionEntries = Array.isArray(record.actions) ? record.actions : [];
      const completionAction = actionEntries.find((entry) => String(entry?.action || '').toLowerCase() === 'schedule_completed') || null;
      const deletedAction = actionEntries.find((entry) => String(entry?.action || '').toLowerCase() === 'soft_deleted') || null;
      const completedAt = completionAction?.completed_at || record.maintenance_date || scheduleMeta?.meta?.completed_date || toYmd(record.created_at);
      const completedAtFallback = !record.maintenance_date && !completionAction?.completed_at;
      const startedAt = completionAction?.started_at || scheduleMeta?.meta?.started_at || null;
      const maintenanceType = log?.maintenance_type || 'Định kỳ';
      const technician = record.technician || record.equipment?.manager || null;
      const technicianId = completionAction?.technician_id || scheduleMeta?.meta?.technician_id || null;
      const recommendedTechnician = completionAction?.recommended_technician || scheduleMeta?.meta?.recommended_technician || technician || null;
      const recommendedTechnicianId = completionAction?.recommended_technician_id || scheduleMeta?.meta?.recommended_technician_id || technicianId || null;
      const recommendedTeam = completionAction?.recommended_team || scheduleMeta?.meta?.recommended_team || null;
      const assignmentStatus = completionAction?.assignment_status || scheduleMeta?.meta?.assignment_status || (technician ? 'assigned' : 'unassigned');
      const assignmentStatusLabel = completionAction?.assignment_status_label || scheduleMeta?.meta?.assignment_status_label || (assignmentStatus === 'assigned' ? 'Phân công thủ công' : 'Chưa phân công');
      const assignmentSource = completionAction?.assignment_source || scheduleMeta?.meta?.assignment_source || (assignmentStatus === 'assigned' ? 'manual_assigned' : 'ai_recommended');
      const resultLabel = String(completionAction?.result_label || record.status || '').trim() || 'Đã hoàn tất';
      const detailText = [record.content, record.note, log?.description].filter(Boolean).join(' | ');
      const source = completionAction?.source || scheduleMeta?.source || 'manual';
      const performedByUnit = completionAction?.performed_by_unit || recommendedTeam || record.equipment?.managing_unit || null;
      const completedBy = completionAction?.completed_by || scheduleMeta?.completed_by || technician || null;
      const statusAfter = completionAction?.status_after || log?.status_after || 'Sẵn sàng';
      const conditionAfter = completionAction?.condition_score_after != null
        ? toNullableNumber(completionAction?.condition_score_after, null)
        : (record.equipment?.condition_score ?? null);
      const estimatedCost = completionAction?.estimated_cost != null
        ? toNullableNumber(completionAction?.estimated_cost, null)
        : toNullableNumber(scheduleMeta?.meta?.estimated_cost, null);
      const materialCost = completionAction?.cost_material != null
        ? toNullableNumber(completionAction?.cost_material, null)
        : toNullableNumber(scheduleMeta?.meta?.cost_material, null);
      const laborCost = completionAction?.cost_labor != null
        ? toNullableNumber(completionAction?.cost_labor, null)
        : toNullableNumber(scheduleMeta?.meta?.cost_labor, null);
      const otherCost = completionAction?.cost_other != null
        ? toNullableNumber(completionAction?.cost_other, null)
        : toNullableNumber(scheduleMeta?.meta?.cost_other, null);
      const breakdownTotal = completionAction?.cost_breakdown_total != null
        ? toNullableNumber(completionAction?.cost_breakdown_total, null)
        : calcBreakdownTotal(materialCost, laborCost, otherCost);
      const actualCost = completionAction?.actual_cost != null
        ? toNullableNumber(completionAction?.actual_cost, null)
        : (record.cost != null ? toNullableNumber(record.cost, null) : toNullableNumber(scheduleMeta?.meta?.actual_cost, null));
      const actualCostSource = String(completionAction?.actual_cost_source || scheduleMeta?.meta?.actual_cost_source || '').trim() || null;
      const actualCostOverride = completionAction?.actual_cost_override !== undefined
        ? parseBooleanLike(completionAction?.actual_cost_override, false)
        : parseBooleanLike(scheduleMeta?.meta?.actual_cost_override, false);
      const costOverrideNote = String(completionAction?.cost_override_note || scheduleMeta?.meta?.cost_override_note || '').trim() || null;

      const normalizedResult = String(resultLabel).trim().toLowerCase();
      const resolvedResultLabel = COMPLETED_STATUS_SET.includes(normalizedResult)
        ? 'Đã hoàn tất'
        : normalizedResult.includes('theo dõi')
          ? 'Theo dõi thêm'
          : normalizedResult.includes('xử lý')
            ? 'Cần xử lý tiếp'
            : 'Đã hoàn tất';

      return {
        history_id: `maintenance:${record.record_id}`,
        is_deleted: Boolean(deletedAction),
        deleted_at: deletedAction?.deleted_at || null,
        deleted_by: deletedAction?.deleted_by || null,
        deleted_reason: deletedAction?.delete_reason || null,
        source,
        created_at: record.created_at,
        started_at: startedAt,
        completed_by: completedBy,
        completed_date: completedAt,
        completed_at_note: completedAtFallback ? 'Bản ghi cũ thiếu ngày hoàn tất, dùng ngày tạo bản ghi làm tham chiếu' : null,
        maintenance_date: completedAt,
        performed_by_unit: performedByUnit,
        completed_at: completedAt,
        equipment_id: record.equipment?.equipment_id || record.equipment_id,
        serial_number: record.equipment?.serial_number || '--',
        equipment_name: record.equipment?.name || 'Trang bị',
        category: record.equipment?.category || '--',
        managing_unit: record.equipment?.managing_unit || null,
        location: record.equipment?.location || null,
        record_id: record.record_id,
        equipment: {
          equipment_id: record.equipment?.equipment_id || record.equipment_id,
          name: record.equipment?.name || 'Trang bị',
          serial_number: record.equipment?.serial_number || '--',
          category: record.equipment?.category || '--',
          managing_unit: record.equipment?.managing_unit || null,
          location: record.equipment?.location || null
        },
        maintenance_type: completionAction?.maintenance_type || maintenanceType,
        technician_id: technicianId,
        technician,
        recommended_technician_id: recommendedTechnicianId,
        recommended_technician: recommendedTechnician,
        recommended_team: recommendedTeam,
        assignment_status: assignmentStatus,
        assignment_status_label: assignmentStatusLabel,
        assignment_source: assignmentSource,
        content: completionAction?.content || record.content || null,
        note: record.note || null,
        cost: actualCost,
        actual_cost: actualCost,
        estimated_cost: estimatedCost,
        cost_material: materialCost,
        cost_labor: laborCost,
        cost_other: otherCost,
        cost_breakdown_total: breakdownTotal,
        actual_cost_source: actualCostSource,
        actual_cost_override: actualCostOverride,
        cost_override_note: costOverrideNote,
        maintenance_department: completionAction?.maintenance_department || null,
        status: record.status || 'Đã hoàn tất',
        result: resolvedResultLabel,
        result_label: resolvedResultLabel,
        condition_score_after: conditionAfter,
        health_after: conditionAfter,
        status_after: statusAfter,
        status_before: log?.status_before || null,
        next_due_date: record.next_due_date || null,
        actions: Array.isArray(record.actions) ? record.actions : [],
        detail_text: detailText || null
      };
    })
    .filter((item) => {
      if (!parseBooleanLike(filters.include_deleted, false) && item.is_deleted) return false;
      if (unitFilter && String(item.performed_by_unit || item.equipment?.managing_unit || '') !== unitFilter) return false;
      if (typeFilter && !String(item.maintenance_type || '').toLowerCase().includes(typeFilter)) return false;
      if (resultFilter && !String(item.result_label || item.result || '').toLowerCase().includes(resultFilter)) return false;
      if (!q) return true;
      const haystack = [
        item.equipment?.name,
        item.equipment?.serial_number,
        item.equipment?.equipment_id,
        item.maintenance_type,
        item.technician,
        item.content,
        item.note,
        item.result_label,
        item.performed_by_unit,
        item.equipment?.managing_unit
      ].map((v) => String(v || '').toLowerCase()).join(' ');
      return haystack.includes(q);
    });

  return items;
}

async function getMaintenanceHistoryRecordDetail(historyId) {
  const raw = String(historyId || '').trim();
  if (!raw) {
    const error = new Error('Thiếu history_id bản ghi bảo dưỡng');
    error.status = 400;
    throw error;
  }

  const normalizedId = raw.startsWith('maintenance:') ? raw : `maintenance:${raw}`;
  const items = await listMaintenanceHistoryRecords({ include_deleted: 'true' });
  const target = items.find((item) => item.history_id === normalizedId || item.record_id === raw);
  if (!target) {
    const error = new Error('Không tìm thấy chi tiết lịch sử bảo dưỡng');
    error.status = 404;
    throw error;
  }

  return {
    history_id: target.history_id,
    record_id: target.record_id,
    source: target.source || 'manual',
    source_label: getMaintenanceSourceLabel(target.source),
    equipment: {
      equipment_id: target.equipment_id || target.equipment?.equipment_id || null,
      name: target.equipment_name || target.equipment?.name || 'Trang bị',
      serial_number: target.serial_number || target.equipment?.serial_number || '--',
      category: target.category || target.equipment?.category || '--',
      managing_unit: target.managing_unit || target.equipment?.managing_unit || '--',
      location: target.location || target.equipment?.location || '--'
    },
    maintenance: {
      maintenance_type: target.maintenance_type || '--',
      technician: target.technician || '--',
      performed_by_unit: target.performed_by_unit || '--',
      completed_by: target.completed_by || '--',
      started_at: target.started_at || null,
      completed_at: target.completed_at || target.completed_date || null,
      content: target.content || '--',
      note: target.note || '--'
    },
    result: {
      result_label: target.result_label || target.result || '--',
      status_after: target.status_after || '--',
      condition_score_after: target.condition_score_after,
      next_due_date: target.next_due_date || null
    },
    cost: {
      estimated_cost: target.estimated_cost,
      cost_material: target.cost_material,
      cost_labor: target.cost_labor,
      cost_other: target.cost_other,
      actual_cost: target.actual_cost,
      actual_cost_source: target.actual_cost_source || null
    },
    note: target.note || '--'
  };
}

async function softDeleteMaintenanceHistoryRecord(historyId, payload = {}, actor = null) {
  const raw = String(historyId || '').trim();
  if (!raw) {
    const error = new Error('Thiếu history_id');
    error.status = 400;
    throw error;
  }

  const recordId = raw.startsWith('maintenance:') ? raw.slice('maintenance:'.length) : raw;
  if (!recordId) {
    const error = new Error('history_id không hợp lệ');
    error.status = 400;
    throw error;
  }

  const record = await prisma.maintenanceRecord.findUnique({ where: { record_id: recordId } });
  if (!record) {
    const error = new Error('Không tìm thấy bản ghi lịch sử bảo dưỡng');
    error.status = 404;
    throw error;
  }

  const actions = Array.isArray(record.actions) ? [...record.actions] : [];
  const alreadyDeleted = actions.some((entry) => String(entry?.action || '').toLowerCase() === 'soft_deleted');
  if (alreadyDeleted) {
    return {
      record_id: record.record_id,
      history_id: `maintenance:${record.record_id}`,
      is_deleted: true,
      message: 'Bản ghi đã được xóa mềm trước đó'
    };
  }

  actions.push({
    action: 'soft_deleted',
    deleted_at: toYmd(new Date()),
    deleted_by: actor?.full_name || actor?.user_id || 'system',
    delete_reason: String(payload.reason || '').trim() || 'Xóa lịch sử bởi người dùng'
  });

  await prisma.maintenanceRecord.update({
    where: { record_id: recordId },
    data: {
      actions,
      status: 'Đã xóa mềm'
    }
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.maintenance_history.soft_delete',
      target: recordId,
      detail: `Xóa mềm bản ghi lịch sử bảo dưỡng ${recordId}`
    });
  }

  return {
    record_id: record.record_id,
    history_id: `maintenance:${record.record_id}`,
    is_deleted: true,
    message: 'Đã xóa mềm bản ghi lịch sử bảo dưỡng'
  };
}

async function deleteUsageHistoryRecord(historyId, actor = null) {
  const raw = String(historyId || '').trim();
  if (!raw) {
    const error = new Error('Thiếu history_id');
    error.status = 400;
    throw error;
  }

  const usageId = raw.startsWith('usage:') ? raw.slice('usage:'.length) : raw;
  if (!usageId) {
    const error = new Error('history_id không hợp lệ');
    error.status = 400;
    throw error;
  }

  const usageLog = await prisma.usageLog.findUnique({ where: { usage_id: usageId } });
  if (!usageLog) {
    const error = new Error('Không tìm thấy bản ghi lịch sử sử dụng');
    error.status = 404;
    throw error;
  }

  const equipment = await prisma.equipment.findUnique({
    where: { equipment_id: usageLog.equipment_id },
    select: { usage_count: true, usage_hours: true }
  });

  await prisma.usageLog.delete({ where: { usage_id: usageLog.usage_id } });

  await prisma.equipmentUsageHistory.deleteMany({
    where: {
      equipment_id: usageLog.equipment_id,
      purpose: usageLog.purpose || undefined,
      used_at: usageLog.start_time || undefined
    }
  });

  if (equipment) {
    const nextUsageCount = Math.max(0, Number(equipment.usage_count || 0) - Number(usageLog.quantity_used || 0));
    const nextUsageHours = Math.max(0, Number(equipment.usage_hours || 0) - Math.round(Number(usageLog.duration || 0)));
    await prisma.equipment.update({
      where: { equipment_id: usageLog.equipment_id },
      data: {
        usage_count: nextUsageCount,
        usage_hours: nextUsageHours
      }
    });
  }

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.usage_history.delete',
      target: usageLog.usage_id,
      detail: `Xóa bản ghi lịch sử sử dụng ${usageLog.usage_id}`
    });
  }

  return {
    usage_id: usageLog.usage_id,
    history_id: `usage:${usageLog.usage_id}`,
    message: 'Đã xóa bản ghi lịch sử sử dụng'
  };
}

async function listUsageHistoryRecords(filters = {}) {
  const whereUsage = {
    ...buildDateRangeWhere(filters, 'start_time'),
    purpose: {
      startsWith: 'training-session:'
    }
  };
  if (filters.equipment_id) whereUsage.equipment_id = String(filters.equipment_id);

  const logs = await prisma.usageLog.findMany({
    where: whereUsage,
    orderBy: [{ start_time: 'desc' }, { created_at: 'desc' }],
    include: {
      equipment: {
        select: {
          equipment_id: true,
          serial_number: true,
          name: true,
          category: true,
          managing_unit: true,
          manager: true
        }
      }
    }
  });

  const usageMarkers = logs.map((row) => parseTrainingUsageMarker(row.purpose));
  const sessionIds = [...new Set(usageMarkers
    .map((marker) => marker.sessionId)
    .filter(Boolean))];

  const sessions = sessionIds.length
    ? await prisma.trainingSession.findMany({
      where: { session_id: { in: sessionIds } },
      select: {
        session_id: true,
        title: true,
        date: true,
        unit: true,
        location: true,
        instructor: true,
        training_type: true,
        description: true,
        note: true
      }
    })
    : [];

  const instructorIds = [...new Set(sessions.map((row) => String(row.instructor || '').trim()).filter(Boolean))];
  const instructors = instructorIds.length
    ? await prisma.soldier.findMany({
      where: {
        OR: [
          { soldier_id: { in: instructorIds } },
          { service_number: { in: instructorIds } }
        ]
      },
      select: {
        soldier_id: true,
        service_number: true,
        full_name: true,
        rank: true,
        unit: true
      }
    })
    : [];

  const instructorById = new Map();
  instructors.forEach((row) => {
    instructorById.set(String(row.soldier_id), row);
    if (row.service_number) instructorById.set(String(row.service_number), row);
  });

  const sessionMap = new Map(sessions.map((row) => [row.session_id, row]));
  const q = String(filters.q || '').trim().toLowerCase();
  const unitFilter = String(filters.unit || '').trim();
  const categoryFilter = String(filters.category || '').trim();
  const sessionFilter = String(filters.training_session_id || filters.session_id || '').trim();
  const responsibleFilter = String(filters.responsible_person || '').trim().toLowerCase();
  const fromDate = String(filters.from_date || '').trim();
  const toDate = String(filters.to_date || '').trim();

  const items = logs
    .map((row, index) => {
      const marker = usageMarkers[index] || parseTrainingUsageMarker(row.purpose);
      const sessionId = marker.sessionId;
      const session = sessionId ? sessionMap.get(sessionId) : null;
      const instructorRef = session?.instructor ? instructorById.get(String(session.instructor).trim()) : null;
      const responsiblePerson = instructorRef?.full_name || session?.instructor || row.user_id || null;
      const usedAt = row.start_time;
      const usageDate = String(usedAt || '').slice(0, 10);
      const conditionAfter = toNullableNumber(row.equipment?.condition_score, null);
      const conditionBefore = conditionAfter;
      const wearDelta = null;
      const sessionName = session?.title || 'Buổi huấn luyện';
      const trainingTopic = String(session?.description || '').trim() || mapTrainingTypeLabel(session?.training_type);
      const purposeLabel = String(session?.description || '').trim()
        || `Sử dụng trong buổi huấn luyện: ${sessionName}`;
      const noteLabel = String(session?.note || '').trim() || null;
      const unitName = session?.unit || row.unit_id || row.equipment?.managing_unit || null;
      const durationHours = Number(row.duration || 0);
      const quantityUsed = Number(row.quantity_used || 0);
      const conditionStatus = buildUsageConditionStatusLabel(conditionAfter, wearDelta);

      return {
        history_id: `usage:${row.usage_id}`,
        usage_id: row.usage_id,
        used_at: usedAt,
        usage_date: usageDate,
        equipment_id: row.equipment?.equipment_id || row.equipment_id,
        equipment_name: row.equipment?.name || 'Trang bị',
        serial_number: row.equipment?.serial_number || '--',
        category: row.equipment?.category || '--',
        training_session_id: session?.session_id || null,
        training_session_name: sessionName,
        training_topic: trainingTopic,
        unit_name: unitName,
        responsible_person: responsiblePerson,
        quantity_used: quantityUsed,
        duration_hours: durationHours,
        purpose: purposeLabel,
        location: row.location || session?.location || null,
        condition_before: conditionBefore,
        condition_after: conditionAfter,
        wear_delta: wearDelta,
        note: noteLabel,
        condition_status_label: conditionStatus,
        equipment: {
          equipment_id: row.equipment?.equipment_id || row.equipment_id,
          name: row.equipment?.name || 'Trang bị',
          serial_number: row.equipment?.serial_number || '--',
          category: row.equipment?.category || '--',
          managing_unit: row.equipment?.managing_unit || null
        },
        session: session
          ? {
            session_id: session.session_id,
            title: session.title,
            date: session.date,
            unit: session.unit,
            location: session.location,
            instructor: responsiblePerson,
            training_type: mapTrainingTypeLabel(session.training_type)
          }
          : null,
        used_by: responsiblePerson,
        used_by_unit: unitName,
        usage_type: 'training',
        result: conditionStatus,
        usage_source: 'training_session'
      };
    })
    .filter((item) => {
      const usedDate = String(item.usage_date || '').slice(0, 10);
      if (fromDate && usedDate && usedDate < fromDate) return false;
      if (toDate && usedDate && usedDate > toDate) return false;
      if (unitFilter && String(item.unit_name || item.equipment?.managing_unit || '') !== unitFilter) return false;
      if (categoryFilter && String(item.category || '') !== categoryFilter) return false;
      if (sessionFilter && String(item.training_session_id || '') !== sessionFilter) return false;
      if (responsibleFilter && !String(item.responsible_person || '').toLowerCase().includes(responsibleFilter)) return false;
      if (!q) return true;
      const haystack = [
        item.equipment_name,
        item.serial_number,
        item.equipment_id,
        item.training_session_name,
        item.training_topic,
        item.unit_name,
        item.responsible_person,
        item.purpose,
        item.note,
        item.location,
        item.category,
        'huấn luyện'
      ].map((v) => String(v || '').toLowerCase()).join(' ');
      return haystack.includes(q);
    });

  return items;
}

async function getUsageHistoryRecordDetail(historyId) {
  const raw = String(historyId || '').trim();
  if (!raw) {
    const error = new Error('Thiếu history_id bản ghi sử dụng');
    error.status = 400;
    throw error;
  }

  const normalizedId = raw.startsWith('usage:') ? raw : `usage:${raw}`;
  const items = await listUsageHistoryRecords({});
  const target = items.find((item) => item.history_id === normalizedId || item.usage_id === raw);
  if (!target) {
    const error = new Error('Không tìm thấy chi tiết lịch sử sử dụng');
    error.status = 404;
    throw error;
  }

  return {
    history_id: target.history_id,
    record_id: target.usage_id,
    equipment: {
      equipment_id: target.equipment_id || target.equipment?.equipment_id || null,
      name: target.equipment_name || target.equipment?.name || 'Trang bị',
      serial_number: target.serial_number || target.equipment?.serial_number || '--',
      category: target.category || target.equipment?.category || '--'
    },
    training: {
      session_id: target.training_session_id || target.session?.session_id || null,
      session_name: target.training_session_name || target.session?.title || '--',
      topic: target.training_topic || '--',
      unit_name: target.unit_name || target.used_by_unit || '--',
      responsible_person: target.responsible_person || target.used_by || '--'
    },
    usage: {
      quantity_used: target.quantity_used ?? 0,
      used_at: target.used_at || target.usage_date || null,
      duration_hours: target.duration_hours ?? 0,
      location: target.location || '--',
      purpose: target.purpose || '--'
    },
    condition: {
      condition_before: target.condition_before,
      condition_after: target.condition_after,
      wear_delta: target.wear_delta,
      condition_status_label: target.condition_status_label || target.result || '--'
    },
    note: target.note || '--'
  };
}

async function listMovementHistoryRecords(filters = {}) {
  const store = await readMovementWorkflowStore();
  const movementRecords = (Array.isArray(store.items) ? store.items : []).map((item) => hydrateMovementRecord(item));
  const q = String(filters.q || '').trim().toLowerCase();
  const statusFilter = normalizeMovementStatus(filters.status || filters.movement_type || '', '');
  const unitFilter = String(filters.unit || '').trim();
  const fromUnitFilter = String(filters.from_unit || '').trim();
  const toUnitFilter = String(filters.to_unit || '').trim();
  const categoryFilter = String(filters.category || '').trim();
  const fromDate = String(filters.from_date || '').trim();
  const toDate = String(filters.to_date || '').trim();
  const includeNonCompleted = parseBooleanLike(filters.include_all_status, false);

  const items = movementRecords
    .map((row) => ({
      history_id: `movement:${row.movement_id}`,
      movement_id: row.movement_id,
      equipment_id: row.equipment_id,
      equipment_name: row.equipment_name,
      serial_number: row.serial_number,
      category: row.category,
      quantity: Number(row.quantity || 1),
      from_unit: row.from_unit,
      from_location: row.from_location,
      to_unit: row.to_unit,
      to_location: row.to_location,
      requested_by: row.requested_by,
      approved_by: row.approved_by,
      handover_by: row.handover_by,
      received_by: row.received_by,
      requested_at: row.requested_at,
      approved_at: row.approved_at,
      shipped_at: row.shipped_at,
      received_at: row.received_at,
      completed_at: row.completed_at,
      movement_reason: row.movement_reason,
      status: row.status,
      status_label: row.status_label,
      note: row.note,
      moved_at: row.completed_at || row.received_at || row.shipped_at || row.requested_at,
      equipment: {
        equipment_id: row.equipment_id,
        name: row.equipment_name,
        serial_number: row.serial_number,
        category: row.category,
        managing_unit: row.to_unit || row.from_unit || null
      },
      from_display: [row.from_unit, row.from_location].filter(Boolean).join(' / ') || '--',
      to_display: [row.to_unit, row.to_location].filter(Boolean).join(' / ') || '--',
      handover_receive_display: [row.handover_by, row.received_by].filter(Boolean).join(' / ') || '--',
      reason: row.movement_reason || '--',
      result: row.status_label || '--',
      source_type: 'movement_order'
    }))
    .filter((item) => {
      if (!includeNonCompleted && item.status !== 'completed') return false;
      const effectiveDate = String(item.completed_at || item.received_at || item.shipped_at || item.requested_at || '').slice(0, 10);
      if (fromDate && effectiveDate && effectiveDate < fromDate) return false;
      if (toDate && effectiveDate && effectiveDate > toDate) return false;
      if (statusFilter && String(item.status || '') !== statusFilter) return false;
      if (unitFilter && String(item.from_unit || item.to_unit || '') !== unitFilter) return false;
      if (fromUnitFilter && String(item.from_unit || '') !== fromUnitFilter) return false;
      if (toUnitFilter && String(item.to_unit || '') !== toUnitFilter) return false;
      if (categoryFilter && String(item.category || '') !== categoryFilter) return false;
      if (filters.equipment_id && String(item.equipment_id || '') !== String(filters.equipment_id)) return false;
      if (!q) return true;
      const haystack = [
        item.equipment_name,
        item.serial_number,
        item.equipment_id,
        item.from_unit,
        item.to_unit,
        item.from_location,
        item.to_location,
        item.handover_by,
        item.received_by,
        item.requested_by,
        item.approved_by,
        item.reason,
        item.note,
        item.status_label
      ].map((v) => String(v || '').toLowerCase()).join(' ');
      return haystack.includes(q);
    })
    .sort((a, b) => String(b.moved_at || '').localeCompare(String(a.moved_at || '')));

  return items;
}

async function summarizeEquipment() {
  const [equipment, records] = await Promise.all([
    prisma.equipment.findMany(),
    prisma.maintenanceRecord.findMany()
  ]);
  const summary = equipment.map((item) => {
    const related = records.filter((record) => record.equipment_id === item.equipment_id);
    const health = assessEquipmentHealth(item, related);
    return {
      ...item,
      health_score: health.score,
      health_alert: health.alert,
      health_recommendation: health.recommendation
    };
  });
  return summary;
}

async function deleteEquipment(equipmentId, actor) {
  try {
    // Delete related maintenance records first
    await prisma.maintenanceRecord.deleteMany({ where: { equipment_id: equipmentId } });
    await prisma.maintenanceLog.deleteMany({ where: { equipment_id: equipmentId } });
    await prisma.usageLog.deleteMany({ where: { equipment_id: equipmentId } });
    await prisma.stockTransaction.deleteMany({ where: { equipment_id: equipmentId } });
    await prisma.inventory.deleteMany({ where: { equipment_id: equipmentId } });
    await prisma.maintenanceSchedule.deleteMany({ where: { equipment_id: equipmentId } });
    const equipment = await prisma.equipment.delete({ where: { equipment_id: equipmentId } });
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.delete',
      target: equipmentId,
      detail: `Xóa trang bị ${equipment.name}`
    });
    return equipment;
  } catch (error) {
    if (error.code === 'P2025') {
      const notFound = new Error('Không tìm thấy trang bị');
      notFound.status = 404;
      throw notFound;
    }
    throw error;
  }
}

async function deleteAllEquipment(actor) {
  const deleted = await prisma.$transaction(async (tx) => {
    await tx.maintenanceRecord.deleteMany({});
    await tx.maintenanceLog.deleteMany({});
    await tx.usageLog.deleteMany({});
    await tx.equipmentUsageHistory.deleteMany({});
    await tx.stockTransaction.deleteMany({});
    await tx.inventory.deleteMany({});
    await tx.maintenanceSchedule.deleteMany({});
    await tx.maintenancePrediction.deleteMany({});
    await tx.trainingEquipmentUsage.deleteMany({});
    const removed = await tx.equipment.deleteMany({});
    return removed.count || 0;
  });

  if (actor?.user_id) {
    await recordAudit({
      actorId: actor.user_id,
      actorRole: actor.role,
      action: 'equipment.delete_all',
      target: 'equipment:*',
      detail: `Xóa toàn bộ dữ liệu trang bị (${deleted} bản ghi)`
    });
  }

  return {
    deleted_count: deleted
  };
}

async function getEquipmentById(equipmentId) {
  const equipment = await prisma.equipment.findUnique({
    where: { equipment_id: equipmentId },
    include: {
      maintenanceRecords: { orderBy: { maintenance_date: 'desc' } },
      usageHistory: { orderBy: { used_at: 'desc' }, take: 100 },
      usageLogs: { orderBy: { start_time: 'desc' }, take: 100 },
      maintenanceLogs: { orderBy: { maintenance_date: 'desc' }, take: 100 },
      inventory: true,
      stockTransactions: { orderBy: { date: 'desc' }, take: 100 }
    }
  });
  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị');
    error.status = 404;
    throw error;
  }
  const [hydrated] = await enrichEquipmentManagers([equipment]);
  return hydrated;
}

async function listEligibleEquipmentManagers(filters = {}) {
  return soldierService.listEquipmentManagerCandidates({
    equipment_id: filters.equipment_id,
    category: filters.category,
    managing_unit: filters.managing_unit || filters.unit,
    unit: filters.unit,
    q: filters.q,
    include_profile_fallback: filters.include_profile_fallback
  });
}

async function seedSampleEquipmentBulk(payload = {}, actor = null) {
  const requested = Number(payload?.count);
  const count = Number.isFinite(requested) ? Math.max(1, Math.min(15, Math.floor(requested))) : 15;

  const categories = Object.keys(CATEGORY_CODE_MAP);
  const managersResult = await listEligibleEquipmentManagers({ include_profile_fallback: true });
  const managers = Array.isArray(managersResult?.items) ? managersResult.items : [];
  let managerCursor = 0;

  const created = [];
  for (let i = 0; i < count; i += 1) {
    const now = new Date();
    const purchaseDate = new Date(now.getFullYear() - (1 + (i % 4)), (i * 2) % 12, 5 + (i % 20));
    const importDate = new Date(purchaseDate);
    importDate.setDate(importDate.getDate() + 10 + (i % 12));
    const commissioningDate = new Date(importDate);
    commissioningDate.setDate(commissioningDate.getDate() + 5 + (i % 7));
    const warrantyUntil = new Date(purchaseDate);
    warrantyUntil.setFullYear(warrantyUntil.getFullYear() + 2);
    const nextMaintenanceDue = new Date(now);
    nextMaintenanceDue.setDate(nextMaintenanceDue.getDate() + 20 + (i % 25));

    const category = categories[i % categories.length] || 'Khác';
    const managingUnit = SAMPLE_UNITS[i % SAMPLE_UNITS.length];
    const manager = managers.length ? managers[managerCursor % managers.length] : null;
    if (managers.length) managerCursor += 1;

    const equipmentPayload = {
      serial_number: 'auto',
      name: `Trang bị mẫu ${String(i + 1).padStart(2, '0')} - ${category}`,
      category,
      model: SAMPLE_MODELS[i % SAMPLE_MODELS.length],
      unit: 'cái',
      group: 'XI. Hậu cần – Kỹ thuật',
      equipment_type: SAMPLE_EQUIPMENT_TYPES[i % SAMPLE_EQUIPMENT_TYPES.length],
      status: 'Sẵn sàng',
      condition_score: 75 + (i % 20),
      criticality_level: i % 4 === 0 ? 'Cao' : 'Trung bình',
      managing_unit: managingUnit,
      manufacturer: SAMPLE_MANUFACTURERS[i % SAMPLE_MANUFACTURERS.length],
      location: managingUnit,
      manager_id: manager?.soldier_id || manager?.manager_id || null,
      manager_name: manager?.full_name || null,
      allocation_year: now.getFullYear() - (i % 3),
      import_date: toYmd(importDate),
      purchase_date: toYmd(purchaseDate),
      purchase_cost: 8000000 + (i * 1500000),
      warranty_until: toYmd(warrantyUntil),
      commissioning_date: toYmd(commissioningDate),
      expected_lifespan_years: 8 + (i % 5),
      lifespan: 8 + (i % 5),
      usage_hours: 80 + (i * 12),
      usage_per_week: 8 + (i % 10),
      usage_count: 12 + i,
      total_run_km: i % 2 === 0 ? 120 + (i * 15) : 0,
      current_quantity: 2 + (i % 6),
      minimum_quantity: 1 + (i % 3),
      monthly_consumption_rate: 1 + (i % 4),
      lead_time_days: 10 + (i % 20),
      maintenance_interval_days: 45,
      maintenance_interval_hours: 150,
      maintenance_interval_usage_count: 30,
      wear_level: 5 + (i % 30),
      repair_cost: 500000 + (i * 120000),
      replacement_cost: 12000000 + (i * 1800000),
      last_maintenance: toYmd(now),
      next_maintenance_due: toYmd(nextMaintenanceDue),
      ai_alert_level: i % 5 === 0 ? 'Trung bình' : 'Thấp',
      notes: 'Dữ liệu mẫu hàng loạt phục vụ kiểm thử kho trang bị.'
    };

    const record = await createEquipment(equipmentPayload, actor || {});
    created.push(record);
  }

  return {
    requested: Number.isFinite(requested) ? Math.floor(requested) : 15,
    created: created.length,
    max_allowed: 15,
    items: created
  };
}

async function addUsageHistory(equipmentId, payload, actor) {
  const equipment = await prisma.equipment.findUnique({ where: { equipment_id: equipmentId } });
  if (!equipment) {
    const error = new Error('Không tìm thấy trang bị');
    error.status = 404;
    throw error;
  }

  const activeSchedule = await prisma.maintenanceSchedule.findFirst({
    where: {
      equipment_id: equipmentId,
      status: { in: ACTIVE_MAINTENANCE_SCHEDULE_STATUSES }
    },
    select: { schedule_id: true }
  });

  if (isEquipmentUnderMaintenance(equipment.status) || activeSchedule) {
    const error = new Error('Trang bị đang bảo dưỡng, không thể cấp phát/sử dụng cho đến khi hoàn tất');
    error.status = 409;
    throw error;
  }

  const startTime = payload.start_time || payload.used_at || new Date().toISOString().slice(0, 10);
  const endTime = payload.end_time || null;
  const computedDuration = endTime
    ? (new Date(endTime).getTime() - new Date(startTime).getTime()) / (1000 * 60 * 60)
    : toNullableNumber(payload.duration_hours ?? payload.duration, 0);

  const usage = await prisma.usageLog.create({
    data: {
      equipment_id: equipmentId,
      user_id: payload.user_id || payload.used_by || actor?.user_id || null,
      unit_id: payload.unit_id || payload.used_by_unit || actor?.unit || null,
      start_time: startTime,
      end_time: endTime,
      duration: toNullableNumber(computedDuration, 0),
      quantity_used: toNullableNumber(payload.quantity_used, 1),
      purpose: payload.purpose || null,
      location: payload.location || null
    }
  });

  await prisma.equipmentUsageHistory.create({
    data: {
      equipment_id: equipmentId,
      used_by: payload.used_by || actor?.full_name || null,
      used_by_unit: payload.used_by_unit || actor?.unit || null,
      used_at: startTime,
      duration_hours: toNullableNumber(computedDuration, 0),
      quantity_used: toNullableNumber(payload.quantity_used, 1),
      purpose: payload.purpose || null
    }
  });

  await prisma.equipment.update({
    where: { equipment_id: equipmentId },
    data: {
      usage_hours: (equipment.usage_hours || 0) + Number(usage.duration || 0),
      usage_count: (equipment.usage_count || 0) + 1
    }
  });

  return usage;
}

async function getUsageHistory(equipmentId) {
  return prisma.usageLog.findMany({
    where: { equipment_id: equipmentId },
    orderBy: { start_time: 'desc' }
  });
}

async function getInventoryByEquipment(equipmentId) {
  return prisma.inventory.findUnique({ where: { equipment_id: equipmentId } });
}

async function listStockTransactions(equipmentId) {
  return prisma.stockTransaction.findMany({
    where: { equipment_id: equipmentId },
    orderBy: { date: 'desc' }
  });
}

async function addStockTransaction(equipmentId, payload, actor) {
  const qty = toNullableNumber(payload.quantity, 0);
  if (!qty || qty <= 0) {
    const error = new Error('Số lượng giao dịch phải lớn hơn 0');
    error.status = 400;
    throw error;
  }

  const type = String(payload.type || '').toLowerCase();
  if (!['nhập', 'xuất', 'import', 'export'].includes(type)) {
    const error = new Error('Loại giao dịch chỉ hỗ trợ nhập/xuất');
    error.status = 400;
    throw error;
  }

  const inventory = await prisma.inventory.findUnique({ where: { equipment_id: equipmentId } });
  if (!inventory) {
    const error = new Error('Không tìm thấy tồn kho của trang bị');
    error.status = 404;
    throw error;
  }

  const isImport = type === 'nhập' || type === 'import';

  if (!isImport) {
    const equipment = await prisma.equipment.findUnique({
      where: { equipment_id: equipmentId },
      select: { equipment_id: true, status: true }
    });

    const activeSchedule = await prisma.maintenanceSchedule.findFirst({
      where: {
        equipment_id: equipmentId,
        status: { in: ACTIVE_MAINTENANCE_SCHEDULE_STATUSES }
      },
      select: { schedule_id: true }
    });

    if (isEquipmentUnderMaintenance(equipment?.status) || activeSchedule) {
      const error = new Error('Trang bị đang bảo dưỡng, không thể xuất kho/cấp phát cho đến khi hoàn tất');
      error.status = 409;
      throw error;
    }
  }

  const nextQuantity = isImport
    ? inventory.current_quantity + qty
    : Math.max(0, inventory.current_quantity - qty);

  const [transaction] = await prisma.$transaction([
    prisma.stockTransaction.create({
      data: {
        equipment_id: equipmentId,
        type: isImport ? 'nhập' : 'xuất',
        quantity: qty,
        date: payload.date || new Date().toISOString().slice(0, 10),
        reason: payload.reason || null,
        unit_id: payload.unit_id || actor?.unit || null
      }
    }),
    prisma.inventory.update({
      where: { equipment_id: equipmentId },
      data: { current_quantity: nextQuantity }
    }),
    prisma.equipment.update({
      where: { equipment_id: equipmentId },
      data: { current_quantity: nextQuantity }
    })
  ]);

  return transaction;
}

function escapeCsv(value) {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

async function exportEquipmentCsv() {
  const rows = await prisma.equipment.findMany({ orderBy: { created_at: 'desc' } });
  const headers = [
    'equipment_id',
    'serial_number',
    'name',
    'category',
    'model',
    'unit',
    'lifespan',
    'equipment_type',
    'status',
    'condition_score',
    'import_date',
    'expected_lifespan_years',
    'usage_hours',
    'usage_per_week',
    'usage_count',
    'total_run_km',
    'current_quantity',
    'minimum_quantity',
    'monthly_consumption_rate',
    'lead_time_days',
    'wear_level',
    'repair_cost',
    'replacement_cost',
    'last_maintenance',
    'next_maintenance_due',
    'managing_unit',
    'location',
    'manufacturer',
    'manager_id',
    'manager_name',
    'manager',
    'allocation_year',
    'purchase_date',
    'purchase_cost',
    'warranty_until',
    'commissioning_date',
    'maintenance_interval_days',
    'maintenance_interval_hours',
    'maintenance_interval_usage_count',
    'criticality_level',
    'ai_alert_level',
    'notes'
  ];

  const lines = [headers.join(',')];
  rows.forEach((item) => {
    lines.push(headers.map((key) => escapeCsv(item[key])).join(','));
  });

  return `\uFEFF${lines.join('\n')}`;
}

module.exports = {
  listEquipment,
  createEquipment,
  updateEquipment,
  recordMaintenance,
  listMaintenanceSchedules,
  listMaintenanceHistory,
  listMaintenanceHistoryRecords,
  getMaintenanceHistoryRecordDetail,
  softDeleteMaintenanceHistoryRecord,
  deleteUsageHistoryRecord,
  createMovementOrder,
  updateMovementOrderStatus,
  deleteMovementOrder,
  listUsageHistoryRecords,
  getUsageHistoryRecordDetail,
  listMovementHistoryRecords,
  createMaintenanceSchedule,
  updateMaintenanceScheduleStatus,
  syncOverdueMaintenanceSchedules,
  notifyScheduleByDueLevel,
  getMaintenanceHistory,
  summarizeEquipment,
  generateSerialNumber,
  deleteEquipment,
  deleteAllEquipment,
  getEquipmentById,
  listEligibleEquipmentManagers,
  seedSampleEquipmentBulk,
  addUsageHistory,
  getUsageHistory,
  getInventoryByEquipment,
  listStockTransactions,
  addStockTransaction,
  exportEquipmentCsv,
  CATEGORY_CODE_MAP,
  UNIT_CODE_MAP
};

