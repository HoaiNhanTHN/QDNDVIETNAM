const test = require('node:test');
const assert = require('node:assert/strict');

const aiController = require('../src/controllers/aiController');
const aiService = require('../src/services/aiService');
const equipmentService = require('../src/services/equipmentService');

function createRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.payload = data;
      return this;
    }
  };
}

test('GET intelligence dashboard does not create maintenance schedules', async () => {
  const originalDashboard = aiService.intelligenceDashboard;
  const originalCreateSchedule = equipmentService.createMaintenanceSchedule;

  let createCalls = 0;
  aiService.intelligenceDashboard = async () => ({
    generated_at: new Date().toISOString(),
    auto_maintenance_schedule: {
      actionable_count: 3,
      auto_suggestion_count: 3,
      created_schedule_count: 0
    }
  });
  equipmentService.createMaintenanceSchedule = async () => {
    createCalls += 1;
    return { schedule: { schedule_id: 'S-1' } };
  };

  try {
    const res = createRes();
    await aiController.intelligenceDashboard({}, res, (error) => {
      if (error) throw error;
    });

    assert.equal(res.statusCode, 200);
    assert.equal(createCalls, 0);
    assert.equal(res.payload?.auto_maintenance_schedule?.created_schedule_count, 0);
  } finally {
    aiService.intelligenceDashboard = originalDashboard;
    equipmentService.createMaintenanceSchedule = originalCreateSchedule;
  }
});

test('POST create auto maintenance schedules creates and dedupes as expected', async () => {
  const originalList = aiService.listAutoMaintenanceSchedules;
  const originalCreateSchedule = equipmentService.createMaintenanceSchedule;

  const calls = [];
  aiService.listAutoMaintenanceSchedules = async () => ({
    suggestions: [
      {
        equipment_id: 'EQ-1',
        equipment_name: 'One',
        suggested_date: '2026-04-08',
        maintenance_type: 'Định kỳ',
        priority: 'high',
        reason: 'due'
      },
      {
        equipment_id: 'EQ-2',
        equipment_name: 'Two',
        suggested_date: '2026-04-09',
        maintenance_type: 'Định kỳ',
        priority: 'high',
        reason: 'due'
      },
      {
        equipment_id: 'EQ-3',
        equipment_name: 'Three',
        suggested_date: '2026-04-10',
        maintenance_type: 'Định kỳ',
        priority: 'normal',
        reason: 'milestone'
      }
    ]
  });

  equipmentService.createMaintenanceSchedule = async (data, user, options) => {
    calls.push({ data, user, options });
    if (data.equipment_id === 'EQ-2') {
      return { skipped: true, reason: 'duplicate schedule' };
    }
    return {
      schedule: {
        schedule_id: `S-${data.equipment_id}`,
        equipment_id: data.equipment_id,
        scheduled_date: data.scheduled_date
      }
    };
  };

  try {
    const req = {
      body: {
        max_items: 3,
        overrides: [
          {
            equipment_id: 'EQ-1',
            technician: 'Tech Override One',
            recommended_technician: 'Tech Override One',
            recommended_technician_id: 'T-001'
          }
        ]
      },
      user: { id: 'tester' }
    };
    const res = createRes();

    await aiController.createAutoMaintenanceSchedules(req, res, (error) => {
      if (error) throw error;
    });

    assert.equal(res.statusCode, 201);
    assert.equal(calls.length, 3);
    assert.equal(res.payload?.data?.selected_count, 3);
    assert.equal(res.payload?.data?.created_count, 2);
    assert.equal(res.payload?.data?.skipped_count, 1);
    assert.deepEqual(calls[0].options, { skipDuplicate: true, duplicateWindowDays: 3 });
    assert.equal(calls[0].data.technician, 'Tech Override One');
    assert.equal(calls[0].data.recommended_technician, 'Tech Override One');
    assert.equal(calls[0].data.recommended_technician_id, 'T-001');
  } finally {
    aiService.listAutoMaintenanceSchedules = originalList;
    equipmentService.createMaintenanceSchedule = originalCreateSchedule;
  }
});

test('POST demand coordination batch returns created/updated/skipped counts', async () => {
  const originalUpsert = aiService.upsertDemandCoordinationActions;

  aiService.upsertDemandCoordinationActions = async () => ({
    created_count: 1,
    updated_count: 1,
    skipped_count: 1,
    items: [
      { status: 'created', target_key: 'A', reason: 'Đã tạo mới workflow action' },
      { status: 'updated', target_key: 'B', reason: 'Đã cập nhật action đang mở theo dedupe_key' },
      { status: 'skipped', target_key: 'C', reason: 'Thiếu target_key để tạo điều phối' }
    ]
  });

  try {
    const req = {
      body: {
        source: 'database',
        period: 'week',
        group: 'category',
        date_bucket: '2026-W15',
        items: [{ target_key: 'A' }, { target_key: 'B' }, {}]
      },
      user: { user_id: 'tester' }
    };
    const res = createRes();

    await aiController.upsertDemandCoordinationActions(req, res, (error) => {
      if (error) throw error;
    });

    assert.equal(res.statusCode, 201);
    assert.equal(res.payload?.created_count, 1);
    assert.equal(res.payload?.updated_count, 1);
    assert.equal(res.payload?.skipped_count, 1);
    assert.equal(Array.isArray(res.payload?.items), true);
    assert.equal(res.payload?.items?.length, 3);
  } finally {
    aiService.upsertDemandCoordinationActions = originalUpsert;
  }
});

test('stock workflow API chain: create single workflows -> lifecycle -> recompute', async () => {
  const originalCreate = aiService.createStockWorkflow;
  const originalUpdate = aiService.updateStockWorkflowStatus;
  const originalRecompute = aiService.recomputeStockReplacementIntelligence;

  aiService.createStockWorkflow = async (payload) => ({
    workflow_id: payload?.type === 'replacement_request' ? 'WF-2' : 'WF-1',
    equipment_id: payload?.equipment_id,
    type: payload?.type,
    status: 'draft'
  });
  aiService.updateStockWorkflowStatus = async (id, payload) => ({
    workflow_id: id,
    status: payload?.status || 'pending_approval',
    synchronization: payload?.status === 'completed' ? { synchronized: true, sync_type: 'inventory_restocked' } : null
  });
  aiService.recomputeStockReplacementIntelligence = async () => ({
    recomputed_at: new Date().toISOString(),
    summary: { workflow_open: 1, workflow_total: 3 }
  });

  try {
    const createdResponse = createRes();
    await aiController.createStockWorkflow({ body: { equipment_id: 'EQ-1', type: 'shortage_request', title: 'Phiếu' }, user: null }, createdResponse, (error) => {
      if (error) throw error;
    });
    assert.equal(createdResponse.statusCode, 201);
    assert.equal(createdResponse.payload?.status, 'draft');

    const createdReplacementResponse = createRes();
    await aiController.createStockWorkflow({ body: { equipment_id: 'EQ-2', type: 'replacement_request', title: 'Phiếu thay thế' }, user: null }, createdReplacementResponse, (error) => {
      if (error) throw error;
    });
    assert.equal(createdReplacementResponse.statusCode, 201);
    assert.equal(createdReplacementResponse.payload?.workflow_id, 'WF-2');

    const transition1 = createRes();
    await aiController.updateStockWorkflowStatus({ params: { id: 'WF-1' }, body: { status: 'pending_approval', note: 'Trình duyệt' }, user: null }, transition1, (error) => {
      if (error) throw error;
    });
    assert.equal(transition1.payload?.status, 'pending_approval');

    const transition2 = createRes();
    await aiController.updateStockWorkflowStatus({ params: { id: 'WF-1' }, body: { status: 'approved', note: 'Duyệt' }, user: null }, transition2, (error) => {
      if (error) throw error;
    });
    assert.equal(transition2.payload?.status, 'approved');

    const transition3 = createRes();
    await aiController.updateStockWorkflowStatus({ params: { id: 'WF-1' }, body: { status: 'in_progress', note: 'Bắt đầu xử lý' }, user: null }, transition3, (error) => {
      if (error) throw error;
    });
    assert.equal(transition3.payload?.status, 'in_progress');

    const updatedResponse = createRes();
    await aiController.updateStockWorkflowStatus({ params: { id: 'WF-1' }, body: { status: 'completed', note: 'Hoàn tất', received_quantity: 10 }, user: null }, updatedResponse, (error) => {
      if (error) throw error;
    });
    assert.equal(updatedResponse.statusCode, 200);
    assert.equal(updatedResponse.payload?.status, 'completed');
    assert.equal(updatedResponse.payload?.synchronization?.synchronized, true);

    const recomputedResponse = createRes();
    await aiController.recomputeStockReplacement({ body: { demand_period: 'week' } }, recomputedResponse, (error) => {
      if (error) throw error;
    });
    assert.equal(recomputedResponse.statusCode, 200);
    assert.equal(recomputedResponse.payload?.summary?.workflow_total, 3);
  } finally {
    aiService.createStockWorkflow = originalCreate;
    aiService.updateStockWorkflowStatus = originalUpdate;
    aiService.recomputeStockReplacementIntelligence = originalRecompute;
  }
});
