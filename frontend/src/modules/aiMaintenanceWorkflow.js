export const WORKFLOW_STATUS_LABELS = {
  new: 'Mới tạo',
  reviewing: 'Đang thẩm định',
  applied: 'Đã áp dụng',
  closed: 'Đã đóng'
};

export function normalizeWorkflowStatus(status, fallback = 'new') {
  const key = String(status || '').trim().toLowerCase();
  if (key === 'pending') return 'new';
  if (key === 'resolved' || key === 'dismissed') return 'closed';
  if (Object.prototype.hasOwnProperty.call(WORKFLOW_STATUS_LABELS, key)) return key;
  return fallback;
}

export function getWorkflowStatusLabel(status) {
  const key = normalizeWorkflowStatus(status, 'new');
  return WORKFLOW_STATUS_LABELS[key] || WORKFLOW_STATUS_LABELS.new;
}

export function isNavigationOnlyCtaLabel(label) {
  const text = String(label || '').trim().toLowerCase();
  if (!text) return false;
  return text.startsWith('mở ') || text.startsWith('mo ');
}

export function summarizeScheduleCreation(result = {}) {
  const source = result?.data || result || {};
  const reason = String(source?.reason || '').trim();
  if (reason) {
    return {
      type: 'skipped',
      message: reason,
      skippedReason: reason
    };
  }
  return {
    type: 'created',
    message: 'Đã tạo lịch bảo dưỡng thành công.',
    skippedReason: ''
  };
}

export function parseMetaReason(reason = '') {
  const raw = String(reason || '').trim();
  if (!raw || !raw.startsWith('META:')) return null;

  try {
    const parsed = JSON.parse(raw.slice(5));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function getBusinessReasonText(reason = '', fallback = '') {
  const parsedMeta = parseMetaReason(reason);
  if (parsedMeta) {
    const assignment = String(parsedMeta.assignment_status_label || '').trim();
    const note = String(parsedMeta.note || '').trim();
    const content = String(parsedMeta.content || '').trim();
    const resultLabel = String(parsedMeta.result_label || '').trim();
    const maintenanceType = String(parsedMeta.maintenance_type || '').trim();
    const composed = [assignment, note, content, resultLabel, maintenanceType].find((item) => item);
    return composed || String(fallback || '').trim() || 'Đã cập nhật theo nghiệp vụ bảo dưỡng.';
  }

  const raw = String(reason || '').trim();
  if (raw.startsWith('META:')) {
    return String(fallback || '').trim() || 'Đã cập nhật theo nghiệp vụ bảo dưỡng.';
  }
  return raw || String(fallback || '').trim();
}

export function getNextMaintenanceLifecycleAction(status) {
  const normalized = String(status || '').trim().toLowerCase();
  if (['pending', 'due', 'overdue'].includes(normalized)) {
    return { nextStatus: 'confirmed', label: 'Xác nhận bảo dưỡng' };
  }
  if (normalized === 'confirmed') {
    return { nextStatus: 'in_progress', label: 'Bắt đầu bảo dưỡng' };
  }
  if (normalized === 'in_progress') {
    return { nextStatus: 'completed', label: 'Hoàn thành bảo dưỡng' };
  }
  return null;
}

function toDateValue(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return 0;
  return d.getTime();
}

export function buildDecisionTimelineRows({
  predictionRuns = [],
  workflowActions = [],
  maintenanceSchedules = [],
  decisionEvents = []
} = {}) {
  const rows = [
    ...decisionEvents.map((item) => ({
      eventId: `decision-${item.event_id || Math.random().toString(36).slice(2)}`,
      equipmentId: item.equipment_id,
      equipmentName: item.equipment_name || item.payload?.equipment_name || item.equipment_id,
      source: 'decision_event',
      status: normalizeWorkflowStatus(item.action_status, 'new'),
      summary: item.reason || 'Chốt quyết định sửa/thay',
      time: item.occurred_at || item.updated_at || item.created_at
    })),
    ...predictionRuns.map((item) => ({
      eventId: `run-${item.run_id || Math.random().toString(36).slice(2)}`,
      equipmentId: item.equipment_id,
      equipmentName: item.equipment_name || item.equipment_id,
      source: 'prediction_run',
      status: 'applied',
      summary: item.insight || 'AI chạy dự đoán',
      time: item.run_at || item.created_at
    })),
    ...workflowActions
      .map((item) => ({
        eventId: `workflow-${item.action_id || Math.random().toString(36).slice(2)}`,
        equipmentId: item?.source_ref?.equipment_id || item?.payload?.equipment_id || null,
        equipmentName: String(item?.title || '').split(' - ')[0] || null,
        source: 'workflow_action',
        status: normalizeWorkflowStatus(item.status, 'new'),
        summary: item.description || item.title || 'Hành động workflow AI',
        time: item.updated_at || item.created_at
      }))
      .filter((item) => item.equipmentId),
    ...maintenanceSchedules.map((item) => ({
      eventId: `schedule-${item.schedule_id || Math.random().toString(36).slice(2)}`,
      equipmentId: item.equipment_id,
      equipmentName: item?.equipment?.name || item.equipment_name || item.equipment_id,
      source: 'maintenance_schedule',
      status: normalizeWorkflowStatus(
        item.status === 'completed'
          ? 'closed'
          : (item.status === 'in_progress' || item.status === 'confirmed')
            ? 'applied'
            : 'new',
        'new'
      ),
      summary: `Lịch bảo dưỡng ${item.status || 'pending'} (${item.source || 'manual'})`,
      time: item.updated_at || item.created_at || item.scheduled_date
    }))
  ]
    .filter((item) => item.equipmentId)
    .sort((a, b) => toDateValue(b.time) - toDateValue(a.time));

  return rows.map((item) => ({
    ...item,
    statusLabel: getWorkflowStatusLabel(item.status)
  }));
}
