const test = require('node:test');
const assert = require('node:assert/strict');
const aiService = require('./aiService');

const { normalizeAiDecision, buildWorkflowActionFromDecisionEvent } = aiService.__testables;
const { buildDemandForecast } = aiService.__testables;
const { buildStockForecast, buildReplacementIntelligence } = aiService.__testables;
const { validateStockWorkflowCompletion, STOCK_WORKFLOW_TRANSITIONS } = aiService.__testables;

test('normalizeAiDecision keeps supported values and falls back to review', () => {
  assert.equal(normalizeAiDecision('replace'), 'replace');
  assert.equal(normalizeAiDecision('REPAIR'), 'repair');
  assert.equal(normalizeAiDecision('unknown'), 'review');
});

test('buildWorkflowActionFromDecisionEvent creates workflow payload for replace decisions', () => {
  const payload = buildWorkflowActionFromDecisionEvent({
    event_id: 'ev-1',
    equipment_id: 'EQ-1',
    equipment_name: 'Xe 01',
    decision: 'replace',
    confidence: 0.91,
    reason: 'Chi phí sửa cao',
    action_status: 'reviewing',
    payload: { risk_level: 'Cao' },
    source: 'ai_decision_board'
  });

  assert.ok(payload);
  assert.equal(payload.action_type, 'replacement_assessment');
  assert.equal(payload.status, 'reviewing');
  assert.equal(payload.source_ref.equipment_id, 'EQ-1');
});

test('buildWorkflowActionFromDecisionEvent returns null for non-replace decisions', () => {
  const payload = buildWorkflowActionFromDecisionEvent({
    equipment_id: 'EQ-2',
    decision: 'repair'
  });
  assert.equal(payload, null);
});

test('buildDemandForecast marks inferred_from_training when session has no equipment_usages', () => {
  const usageLogs = [];
  const equipment = [
    { equipment_id: 'EQ-1', name: 'Xe tải', category: 'Phương tiện', unit: 'U1', current_quantity: 10 },
    { equipment_id: 'EQ-2', name: 'Máy bộ đàm', category: 'Thông tin liên lạc', unit: 'U1', current_quantity: 8 }
  ];
  const trainingSessions = [
    {
      session_id: 'S1',
      unit: 'U1',
      duration: 120,
      equipment_usages: [],
      results: [{ present: true }, { present: true }, { present: false }]
    }
  ];

  const result = buildDemandForecast(usageLogs, equipment, {
    trainingSessions,
    demand_period: 'week',
    demand_group_by: 'category'
  });

  const rows = result?.demand_rows_detailed?.category?.week || [];
  assert.ok(rows.length > 0);
  assert.equal(rows.some((row) => row.inferred_from_training === true), true);
  assert.equal(result?.demand_meta?.sample_size_usage_logs, 0);
  assert.equal(result?.demand_meta?.sample_size_training_sessions, 1);
});

test('buildDemandForecast uses direct usage logs as non-inferred source', () => {
  const usageLogs = [
    { equipment_id: 'EQ-1', unit_id: 'U1', start_time: '2026-04-01', quantity_used: 3 },
    { equipment_id: 'EQ-1', unit_id: 'U1', start_time: '2026-04-02', quantity_used: 2 }
  ];
  const equipment = [
    { equipment_id: 'EQ-1', name: 'Thiết bị A', category: 'Phương tiện', unit: 'U1', current_quantity: 10 }
  ];

  const result = buildDemandForecast(usageLogs, equipment, {
    demand_period: 'week',
    demand_group_by: 'category'
  });

  const rows = result?.demand_rows_detailed?.category?.week || [];
  assert.ok(rows.length > 0);
  assert.equal(rows.every((row) => row.inferred_from_training === false), true);
  assert.equal(result?.demand_meta?.sample_size_usage_logs, 2);
});

test('upsertDemandCoordinationActions is idempotent for same dedupe key', async () => {
  const targetKey = `DEDUPE-UT-${Date.now()}`;
  const payload = {
    source: 'database',
    period: 'week',
    group: 'category',
    date_bucket: '2026-W15',
    items: [{
      target_key: targetKey,
      target_label: targetKey,
      predicted_usage: 12,
      available_stock: 8,
      shortage: 4,
      confidence: 0.84,
      risk_level: 'P1',
      note: 'Unit test dedupe'
    }]
  };

  const r1 = await aiService.upsertDemandCoordinationActions(payload, null);
  const r2 = await aiService.upsertDemandCoordinationActions(payload, null);
  const r3 = await aiService.upsertDemandCoordinationActions(payload, null);

  assert.equal(r1.created_count, 1);
  assert.equal(r2.updated_count, 1);
  assert.equal(r3.updated_count, 1);

  const all = await aiService.listAiWorkflowActions({ category: 'demand_coordination', limit: 200 });
  const openMatches = (all.items || []).filter((row) => String(row?.dedupe_key || '').includes(targetKey) && String(row?.status || '').toLowerCase() !== 'closed');
  assert.equal(openMatches.length, 1);
});

test('buildStockForecast stratifies alert levels and suppresses safe alerts', () => {
  const equipment = [
    { equipment_id: 'EQ-A', name: 'A', category: 'Xe', current_quantity: 10, minimum_quantity: 2, lead_time_days: 30, monthly_consumption_rate: 60 },
    { equipment_id: 'EQ-B', name: 'B', category: 'Xe', current_quantity: 50, minimum_quantity: 5, lead_time_days: 30, monthly_consumption_rate: 20 },
    { equipment_id: 'EQ-C', name: 'C', category: 'Xe', current_quantity: 200, minimum_quantity: 10, lead_time_days: 30, monthly_consumption_rate: 8 }
  ];

  const result = buildStockForecast(equipment, [], []);
  const rows = result?.depletion_risks || [];
  const rowA = rows.find((x) => x.equipment_id === 'EQ-A');
  const rowB = rows.find((x) => x.equipment_id === 'EQ-B');
  const rowC = rows.find((x) => x.equipment_id === 'EQ-C');

  assert.equal(rowA?.alert_level, 'emergency');
  assert.notEqual(rowB?.alert_level, 'emergency');
  assert.equal(rowC?.alert_level, 'safe');
  assert.equal((result?.low_stock_alerts || []).some((x) => x.equipment_id === 'EQ-C'), false);
});

test('buildReplacementIntelligence uses replace/review/repair with temporary fallback', () => {
  const nowYear = new Date().getFullYear();
  const equipment = [
    {
      equipment_id: 'EQ-R1',
      name: 'R1',
      category: 'Xe',
      allocation_year: nowYear - 11,
      expected_lifespan_years: 10,
      repair_cost: 90,
      replacement_cost: 100,
      condition_score: 45
    },
    {
      equipment_id: 'EQ-R2',
      name: 'R2',
      category: 'Xe',
      allocation_year: nowYear - 7,
      expected_lifespan_years: 10,
      repair_cost: 55,
      replacement_cost: 100,
      condition_score: 60
    },
    {
      equipment_id: 'EQ-R3',
      name: 'R3',
      category: 'Xe',
      allocation_year: nowYear - 2,
      expected_lifespan_years: 10,
      repair_cost: 10,
      replacement_cost: 100,
      condition_score: 88
    },
    {
      equipment_id: 'EQ-R4',
      name: 'R4',
      category: 'Xe',
      allocation_year: nowYear - 3,
      expected_lifespan_years: 10,
      repair_cost: 0,
      replacement_cost: 0,
      condition_score: 75
    }
  ];

  const result = buildReplacementIntelligence(equipment, []);
  const rows = result?.repair_vs_replace || [];
  const r1 = rows.find((x) => x.equipment_id === 'EQ-R1');
  const r2 = rows.find((x) => x.equipment_id === 'EQ-R2');
  const r3 = rows.find((x) => x.equipment_id === 'EQ-R3');
  const r4 = rows.find((x) => x.equipment_id === 'EQ-R4');

  assert.equal(r1?.decision, 'replace');
  assert.equal(r2?.decision, 'review');
  assert.equal(r3?.decision, 'repair');
  assert.equal(r4?.temporary_assessment, true);
  assert.notEqual(r4?.decision, 'replace');
});

test('createStockWorkflow blocks duplicate open workflow for equipment + type', async () => {
  const uniqueEquipmentId = `EQ-STOCK-UT-${Date.now()}`;

  const first = await aiService.createStockWorkflow({
    equipment_id: uniqueEquipmentId,
    type: 'shortage_request',
    title: 'UT - Phiếu nhập kho',
    description: 'Unit test'
  }, null);

  assert.ok(first?.workflow_id);

  await assert.rejects(
    aiService.createStockWorkflow({
      equipment_id: uniqueEquipmentId,
      type: 'shortage_request',
      title: 'UT - Phiếu nhập kho lần 2'
    }, null),
    (error) => Number(error?.status) === 409
  );
});

test('validateStockWorkflowCompletion enforces required payload by workflow type', async () => {
  assert.throws(
    () => validateStockWorkflowCompletion({ type: 'shortage_request' }, { received_quantity: 0 }),
    (error) => Number(error?.status) === 400
  );

  assert.throws(
    () => validateStockWorkflowCompletion({ type: 'replacement_request' }, { actual_replacement_cost: 0 }),
    (error) => Number(error?.status) === 400
  );

  assert.doesNotThrow(() => validateStockWorkflowCompletion({ type: 'shortage_request' }, { received_quantity: 3 }));
  assert.doesNotThrow(() => validateStockWorkflowCompletion({ type: 'replacement_request' }, { actual_replacement_cost: 1000 }));
});

test('stock workflow transitions follow strict lifecycle order', () => {
  assert.equal(STOCK_WORKFLOW_TRANSITIONS.draft.has('pending_approval'), true);
  assert.equal(STOCK_WORKFLOW_TRANSITIONS.pending_approval.has('approved'), true);
  assert.equal(STOCK_WORKFLOW_TRANSITIONS.approved.has('in_progress'), true);
  assert.equal(STOCK_WORKFLOW_TRANSITIONS.in_progress.has('completed'), true);
  assert.equal(STOCK_WORKFLOW_TRANSITIONS.completed.has('closed'), true);

  assert.equal(STOCK_WORKFLOW_TRANSITIONS.draft.has('approved'), false);
  assert.equal(STOCK_WORKFLOW_TRANSITIONS.pending_approval.has('completed'), false);
  assert.equal(STOCK_WORKFLOW_TRANSITIONS.approved.has('completed'), false);
});
