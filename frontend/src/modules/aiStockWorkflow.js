const STOCK_ALERT_PRIORITY = {
  emergency: 0,
  warning: 1,
  watch: 2
};

const OPEN_STOCK_STATUSES = new Set(['draft', 'pending_approval', 'approved', 'in_progress']);

export function buildStockAlertRows(stockForecast = {}) {
  const rows = Array.isArray(stockForecast?.depletion_risks) ? stockForecast.depletion_risks : [];

  return rows
    .filter((row) => {
      const level = String(row?.alert_level || '').toLowerCase();
      return level === 'emergency' || level === 'warning' || level === 'watch';
    })
    .sort((a, b) => {
      const aLevel = String(a?.alert_level || '').toLowerCase();
      const bLevel = String(b?.alert_level || '').toLowerCase();
      const byPriority = (STOCK_ALERT_PRIORITY[aLevel] ?? 99) - (STOCK_ALERT_PRIORITY[bLevel] ?? 99);
      if (byPriority !== 0) return byPriority;

      const aDays = Number(a?.days_to_depletion ?? Number.POSITIVE_INFINITY);
      const bDays = Number(b?.days_to_depletion ?? Number.POSITIVE_INFINITY);
      return aDays - bDays;
    });
}

export function buildReplacementUrgentRows(rows = []) {
  const list = Array.isArray(rows) ? rows : [];
  return list.filter((row) => {
    const decision = String(row?.decision || '').toLowerCase();
    const confidence = Number(row?.confidence_score ?? row?.confidence ?? 0);
    const isTemporary = row?.temporary_assessment === true;
    return decision === 'replace' && confidence >= 0.75 && !isTemporary;
  });
}

export function buildStockWorkflowOpenIndex(workflows = []) {
  const list = Array.isArray(workflows) ? workflows : [];
  return list.reduce((acc, item) => {
    const status = String(item?.status || '').toLowerCase();
    if (!OPEN_STOCK_STATUSES.has(status)) return acc;

    const equipmentId = String(item?.equipment_id || '').trim();
    const type = String(item?.type || '').trim();
    if (!equipmentId || !type) return acc;

    const key = `${equipmentId}::${type}`;
    if (!acc[key]) {
      acc[key] = item;
    }
    return acc;
  }, {});
}

export function hasDuplicateOpenStockWorkflow(openIndex = {}, equipmentId, type) {
  const key = `${String(equipmentId || '').trim()}::${String(type || '').trim()}`;
  return Boolean(openIndex?.[key]);
}

export function buildSingleStockWorkflowPayload(row = {}, mode = 'shortage', options = {}) {
  const type = mode === 'shortage' ? 'shortage_request' : 'replacement_request';
  const name = row?.name || 'Trang bị';
  const sourceLabel = String(options?.stockSourceLabel || '').trim();
  const source = options?.source === 'database' ? 'database' : 'csv';

  if (mode === 'shortage') {
    return {
      equipment_id: row?.equipment_id,
      type,
      title: `Phiếu đề nghị nhập kho - ${name}`,
      description: `Thiếu hụt dự báo ${Number(row?.estimated_shortage || row?.shortage || row?.shortage_next_period || 0)}, tồn hiện tại ${Number(row?.current_quantity || 0)}${sourceLabel ? ` (${sourceLabel})` : ''}.`,
      priority: String(row?.alert_level || '').toLowerCase() === 'emergency' ? 'high' : 'medium',
      confidence_score: Number(row?.confidence_score || 0.72),
      reason_codes: Array.isArray(row?.reason_codes) ? row.reason_codes : [],
      data_quality_flag: row?.data_quality_flag || 'normal',
      temporary_assessment: Boolean(row?.temporary_assessment),
      source_ref: {
        source,
        module: 'ai_maintenance_stock',
        recommended_action: row?.recommended_action || 'shortage_request'
      },
      payload: {
        current_quantity: Number(row?.current_quantity || 0),
        shortage: Number(row?.estimated_shortage || row?.shortage || row?.shortage_next_period || 0),
        recommended_order_qty: Number(row?.recommended_order_qty || 0)
      }
    };
  }

  return {
    equipment_id: row?.equipment_id,
    type,
    title: `Phiếu đề nghị thay thế - ${name}`,
    description: `Đề xuất thay thế với chi phí sửa ${row?.repair_cost ?? '--'} và chi phí mua mới ${row?.replacement_cost ?? '--'}${sourceLabel ? ` (${sourceLabel})` : ''}.`,
    priority: 'high',
    confidence_score: Number(row?.confidence_score || row?.confidence || 0.78),
    reason_codes: Array.isArray(row?.reason_codes) ? row.reason_codes : [],
    data_quality_flag: row?.data_quality_flag || 'normal',
    temporary_assessment: Boolean(row?.temporary_assessment),
    source_ref: {
      source,
      module: 'ai_maintenance_stock',
      recommended_action: row?.recommended_action || 'replacement_request'
    },
    payload: {
      repair_cost: row?.repair_cost ?? null,
      replacement_cost: row?.replacement_cost ?? null,
      decision: row?.decision || 'replace'
    }
  };
}

export function validateStockStatusModalPayload(form = {}) {
  const errors = {};
  if (!String(form?.note || '').trim()) {
    errors.note = 'Ghi chú là bắt buộc.';
  }

  if (String(form?.nextStatus || '').toLowerCase() === 'completed') {
    if (form?.workflow?.type === 'shortage_request') {
      const qty = Number(form?.received_quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        errors.received_quantity = 'Số lượng nhập kho phải lớn hơn 0.';
      }
    }

    if (form?.workflow?.type === 'replacement_request') {
      const cost = Number(form?.actual_replacement_cost);
      if (!Number.isFinite(cost) || cost <= 0) {
        errors.actual_replacement_cost = 'Chi phí thay thế thực tế phải lớn hơn 0.';
      }
    }
  }

  return errors;
}
