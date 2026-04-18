const test = require('node:test');
const assert = require('node:assert/strict');

const aiService = require('../src/services/aiService');

const {
  buildMaintenanceActionableReasonCodes,
  buildMaintenanceIntelligence
} = aiService.__testables;

test('buildMaintenanceActionableReasonCodes only returns actionable maintenance reasons', () => {
  const milestoneOnly = buildMaintenanceActionableReasonCodes({
    conditionScore: 62,
    usageHours: 15000,
    daysLeft: 5
  });
  assert.deepEqual(milestoneOnly, ['MILESTONE_15000']);

  const lowHealthAndDue = buildMaintenanceActionableReasonCodes({
    conditionScore: 55,
    usageHours: 400,
    daysLeft: 0
  });
  assert.deepEqual(lowHealthAndDue, ['LOW_HEALTH', 'DUE_TODAY']);
});

test('buildMaintenanceIntelligence marks only strict actionable items as alert queue', () => {
  const now = new Date();
  const today = new Date(now);
  const in30Days = new Date(now);
  in30Days.setDate(in30Days.getDate() + 30);

  const equipment = [
    {
      equipment_id: 'EQ-A',
      name: 'A',
      category: 'Xe',
      condition_score: 58,
      wear_level: 60,
      usage_hours: 400,
      usage_count: 10,
      usage_per_week: 1
    },
    {
      equipment_id: 'EQ-B',
      name: 'B',
      category: 'Xe',
      condition_score: 80,
      wear_level: 35,
      usage_hours: 10000,
      usage_count: 5,
      usage_per_week: 1
    },
    {
      equipment_id: 'EQ-C',
      name: 'C',
      category: 'Xe',
      condition_score: 78,
      wear_level: 40,
      usage_hours: 300,
      usage_count: 3,
      usage_per_week: 1,
      next_maintenance_due: today.toISOString()
    },
    {
      equipment_id: 'EQ-D',
      name: 'D',
      category: 'Xe',
      condition_score: 82,
      wear_level: 20,
      usage_hours: 300,
      usage_count: 2,
      usage_per_week: 1,
      next_maintenance_due: in30Days.toISOString()
    },
    {
      equipment_id: 'EQ-E',
      name: 'E',
      category: 'Xe',
      condition_score: 75,
      wear_level: 35,
      usage_hours: 300,
      usage_count: 4,
      usage_per_week: 1,
      replacement_cost: 100
    },
    {
      equipment_id: 'EQ-F',
      name: 'F',
      category: 'Xe',
      condition_score: 92,
      wear_level: 8,
      usage_hours: 120,
      usage_count: 1,
      usage_per_week: 1
    }
  ];

  const predictions = [
    { equipment_id: 'EQ-C', predicted_date: today.toISOString(), risk_level: 'Low', status: 'active' },
    { equipment_id: 'EQ-D', predicted_date: in30Days.toISOString(), risk_level: 'Low', status: 'active' }
  ];

  const maintenanceRecords = [
    {
      equipment_id: 'EQ-E',
      maintenance_date: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      actions: [{ action: 'schedule_completed', maintenance_type: 'sửa chữa', actual_cost: 80 }]
    },
    {
      equipment_id: 'EQ-E',
      maintenance_date: new Date(now.getTime() - 40 * 24 * 60 * 60 * 1000).toISOString(),
      actions: [{ action: 'schedule_completed', maintenance_type: 'sửa chữa', actual_cost: 80 }]
    },
    {
      equipment_id: 'EQ-E',
      maintenance_date: new Date(now.getTime() - 70 * 24 * 60 * 60 * 1000).toISOString(),
      actions: [{ action: 'schedule_completed', maintenance_type: 'sửa chữa', actual_cost: 80 }]
    }
  ];

  const intel = buildMaintenanceIntelligence(equipment, predictions, maintenanceRecords, []);
  const actionableIds = new Set((intel.at_risk_list || []).map((item) => item.equipment_id));

  assert.equal(actionableIds.has('EQ-A'), true, 'LOW_HEALTH must be actionable');
  assert.equal(actionableIds.has('EQ-B'), true, 'MILESTONE must be actionable');
  assert.equal(actionableIds.has('EQ-C'), true, 'DUE_TODAY must be actionable');
  assert.equal(actionableIds.has('EQ-D'), false, 'non-actionable watch item must not be in at_risk_list');
  assert.equal(actionableIds.has('EQ-E'), false, 'replacement-review-only item must not be in maintenance actionable list');
  assert.equal(actionableIds.has('EQ-F'), false, 'healthy newly-added equipment must not be in maintenance actionable list');

  const replacementOnlyRow = (intel.tracking_list || []).find((item) => item.equipment_id === 'EQ-E');
  assert.ok(replacementOnlyRow, 'replacement-only row should exist in tracking list');
  assert.equal(replacementOnlyRow.actionable, false);
  assert.equal(replacementOnlyRow.tracking_status, 'watch');

  const maintenanceAlertIds = new Set((intel.maintenance_alerts || []).map((item) => item.equipment_id));
  assert.equal(maintenanceAlertIds.has('EQ-A'), true);
  assert.equal(maintenanceAlertIds.has('EQ-B'), true);
  assert.equal(maintenanceAlertIds.has('EQ-C'), true);
  assert.equal(maintenanceAlertIds.has('EQ-E'), false);
  assert.equal(maintenanceAlertIds.has('EQ-F'), false);
}
);

test('milestone window behavior: 999h can be early watch and 1009h must be actionable milestone', () => {
  const equipment = [
    {
      equipment_id: 'EQ-999',
      name: 'Near Milestone',
      category: 'Xe',
      condition_score: 88,
      wear_level: 22,
      usage_hours: 999,
      usage_count: 10,
      usage_per_week: 1
    },
    {
      equipment_id: 'EQ-1009',
      name: 'Crossed Milestone',
      category: 'Xe',
      condition_score: 86,
      wear_level: 24,
      usage_hours: 1009,
      usage_count: 11,
      usage_per_week: 1
    }
  ];

  const intel = buildMaintenanceIntelligence(equipment, [], [], []);
  const row999 = (intel.tracking_list || []).find((item) => item.equipment_id === 'EQ-999');
  const row1009 = (intel.tracking_list || []).find((item) => item.equipment_id === 'EQ-1009');

  assert.ok(row999, 'row 999h must exist');
  assert.ok(row1009, 'row 1009h must exist');

  assert.equal(row999.actionable, false, '999h should be early watch, not actionable yet');
  assert.equal(
    (row999.trigger_candidates || []).some((item) => item.type === 'usage_hours_upcoming'),
    true,
    '999h should have upcoming milestone warning trigger'
  );

  assert.equal(row1009.actionable, true, '1009h should be actionable after crossing 1000h milestone');
  assert.equal(
    (row1009.actionable_reason_codes || []).includes('MILESTONE_1000'),
    true,
    '1009h should include milestone reason code'
  );
});
