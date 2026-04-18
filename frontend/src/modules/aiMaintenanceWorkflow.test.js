import test from 'node:test';
import assert from 'node:assert/strict';
import {
  summarizeScheduleCreation,
  isNavigationOnlyCtaLabel,
  buildDecisionTimelineRows,
  getWorkflowStatusLabel,
  getBusinessReasonText,
  getNextMaintenanceLifecycleAction
} from './aiMaintenanceWorkflow.js';

test('summarizeScheduleCreation detects created and skipped schedule responses', () => {
  const created = summarizeScheduleCreation({ data: { schedule_id: 'abc' } });
  assert.equal(created.type, 'created');
  assert.match(created.message, /Đã tạo lịch bảo dưỡng/);

  const skipped = summarizeScheduleCreation({ reason: 'Bỏ qua do lịch trùng trong 3 ngày' });
  assert.equal(skipped.type, 'skipped');
  assert.equal(skipped.message, 'Bỏ qua do lịch trùng trong 3 ngày');
});

test('isNavigationOnlyCtaLabel distinguishes navigation and execution labels', () => {
  assert.equal(isNavigationOnlyCtaLabel('Mở màn hình tạo lịch bảo dưỡng'), true);
  assert.equal(isNavigationOnlyCtaLabel('Tạo lịch bảo dưỡng'), false);
});

test('buildDecisionTimelineRows sorts timeline by time and maps status labels', () => {
  const rows = buildDecisionTimelineRows({
    decisionEvents: [
      {
        event_id: 'e-1',
        equipment_id: 'EQ-1',
        equipment_name: 'Xe 01',
        action_status: 'reviewing',
        reason: 'Chốt thay mới',
        occurred_at: '2026-01-03T10:00:00.000Z'
      }
    ],
    workflowActions: [
      {
        action_id: 'w-1',
        source_ref: { equipment_id: 'EQ-1' },
        title: 'Xe 01 - replacement_assessment',
        status: 'applied',
        description: 'Đã trình hội đồng',
        updated_at: '2026-01-02T10:00:00.000Z'
      }
    ],
    maintenanceSchedules: [
      {
        schedule_id: 's-1',
        equipment_id: 'EQ-1',
        status: 'completed',
        source: 'ai-auto',
        updated_at: '2026-01-01T10:00:00.000Z'
      }
    ],
    predictionRuns: []
  });

  assert.equal(rows.length, 3);
  assert.equal(rows[0].source, 'decision_event');
  assert.equal(rows[1].source, 'workflow_action');
  assert.equal(rows[2].source, 'maintenance_schedule');
  assert.equal(rows[0].statusLabel, 'Đang thẩm định');
  assert.equal(rows[1].statusLabel, 'Đã áp dụng');
  assert.equal(rows[2].statusLabel, 'Đã đóng');
  assert.equal(getWorkflowStatusLabel('new'), 'Mới tạo');
  assert.equal(getWorkflowStatusLabel('reviewing'), 'Đang thẩm định');
  assert.equal(getWorkflowStatusLabel('applied'), 'Đã áp dụng');
  assert.equal(getWorkflowStatusLabel('closed'), 'Đã đóng');
});

test('META reason should never be shown raw', () => {
  const text = getBusinessReasonText('META:{"assignment_status_label":"AI đề cử","note":"Cần ưu tiên"}', 'Fallback');
  assert.equal(text, 'AI đề cử');
  assert.equal(text.includes('META:'), false);
});

test('maintenance lifecycle follows strict step-by-step flow', () => {
  assert.deepEqual(getNextMaintenanceLifecycleAction('pending'), { nextStatus: 'confirmed', label: 'Xác nhận bảo dưỡng' });
  assert.deepEqual(getNextMaintenanceLifecycleAction('due'), { nextStatus: 'confirmed', label: 'Xác nhận bảo dưỡng' });
  assert.deepEqual(getNextMaintenanceLifecycleAction('overdue'), { nextStatus: 'confirmed', label: 'Xác nhận bảo dưỡng' });
  assert.deepEqual(getNextMaintenanceLifecycleAction('confirmed'), { nextStatus: 'in_progress', label: 'Bắt đầu bảo dưỡng' });
  assert.deepEqual(getNextMaintenanceLifecycleAction('in_progress'), { nextStatus: 'completed', label: 'Hoàn thành bảo dưỡng' });
});

test('duplicate schedule reports skipped reason clearly', () => {
  const summary = summarizeScheduleCreation({ data: { reason: 'Bỏ qua do lịch trùng trong cửa sổ 3 ngày' } });
  assert.equal(summary.type, 'skipped');
  assert.match(summary.message, /trùng/i);
});
