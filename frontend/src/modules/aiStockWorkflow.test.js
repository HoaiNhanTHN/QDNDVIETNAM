import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStockAlertRows,
  buildReplacementUrgentRows,
  buildStockWorkflowOpenIndex,
  hasDuplicateOpenStockWorkflow,
  buildSingleStockWorkflowPayload,
  validateStockStatusModalPayload
} from './aiStockWorkflow.js';

test('buildStockAlertRows loại bỏ safe và sắp xếp đúng ưu tiên', () => {
  const rows = buildStockAlertRows({
    depletion_risks: [
      { equipment_id: 'EQ-1', alert_level: 'watch', days_to_depletion: 2 },
      { equipment_id: 'EQ-2', alert_level: 'safe', days_to_depletion: 1 },
      { equipment_id: 'EQ-3', alert_level: 'emergency', days_to_depletion: 9 },
      { equipment_id: 'EQ-4', alert_level: 'warning', days_to_depletion: 1 },
      { equipment_id: 'EQ-5', alert_level: 'warning', days_to_depletion: 5 }
    ]
  });

  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map((x) => x.equipment_id), ['EQ-3', 'EQ-4', 'EQ-5', 'EQ-1']);
  assert.equal(rows.some((x) => String(x.alert_level).toLowerCase() === 'safe'), false);
});

test('buildReplacementUrgentRows lọc theo replace + confidence + không tạm thời', () => {
  const rows = buildReplacementUrgentRows([
    { equipment_id: 'A', decision: 'replace', confidence_score: 0.8, temporary_assessment: false },
    { equipment_id: 'B', decision: 'replace', confidence_score: 0.7, temporary_assessment: false },
    { equipment_id: 'C', decision: 'replace', confidence_score: 0.95, temporary_assessment: true },
    { equipment_id: 'D', decision: 'review', confidence_score: 0.99, temporary_assessment: false }
  ]);

  assert.deepEqual(rows.map((x) => x.equipment_id), ['A']);
});

test('duplicate workflow check đúng theo equipment_id + type + open status', () => {
  const openIndex = buildStockWorkflowOpenIndex([
    { workflow_id: '1', equipment_id: 'EQ-1', type: 'shortage_request', status: 'draft' },
    { workflow_id: '2', equipment_id: 'EQ-1', type: 'replacement_request', status: 'closed' },
    { workflow_id: '3', equipment_id: 'EQ-2', type: 'replacement_request', status: 'in_progress' }
  ]);

  assert.equal(hasDuplicateOpenStockWorkflow(openIndex, 'EQ-1', 'shortage_request'), true);
  assert.equal(hasDuplicateOpenStockWorkflow(openIndex, 'EQ-1', 'replacement_request'), false);
  assert.equal(hasDuplicateOpenStockWorkflow(openIndex, 'EQ-2', 'replacement_request'), true);
});

test('buildSingleStockWorkflowPayload chọn đúng trang bị cho single action', () => {
  const row = {
    equipment_id: 'EQ-ROW-01',
    name: 'Xe tac chien 01',
    current_quantity: 3,
    estimated_shortage: 12,
    recommended_order_qty: 15,
    confidence_score: 0.81,
    reason_codes: ['SHORTAGE_NEXT_PERIOD']
  };

  const shortagePayload = buildSingleStockWorkflowPayload(row, 'shortage', { source: 'database', stockSourceLabel: 'CSDL' });
  const replacePayload = buildSingleStockWorkflowPayload(row, 'replace', { source: 'database', stockSourceLabel: 'CSDL' });

  assert.equal(shortagePayload.equipment_id, 'EQ-ROW-01');
  assert.equal(shortagePayload.type, 'shortage_request');
  assert.equal(replacePayload.equipment_id, 'EQ-ROW-01');
  assert.equal(replacePayload.type, 'replacement_request');
});

test('validateStockStatusModalPayload kiểm tra payload completed đúng nghiệp vụ', () => {
  const shortageErrors = validateStockStatusModalPayload({
    workflow: { type: 'shortage_request' },
    nextStatus: 'completed',
    note: '',
    received_quantity: 0
  });
  assert.equal(Boolean(shortageErrors.note), true);
  assert.equal(Boolean(shortageErrors.received_quantity), true);

  const replacementErrors = validateStockStatusModalPayload({
    workflow: { type: 'replacement_request' },
    nextStatus: 'completed',
    note: 'Da nghiem thu',
    actual_replacement_cost: 0
  });
  assert.equal(Boolean(replacementErrors.actual_replacement_cost), true);

  const valid = validateStockStatusModalPayload({
    workflow: { type: 'shortage_request' },
    nextStatus: 'completed',
    note: 'Nhap kho bo sung',
    received_quantity: 5
  });
  assert.equal(Object.keys(valid).length, 0);
});
