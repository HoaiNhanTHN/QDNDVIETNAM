const test = require('node:test');
const assert = require('node:assert/strict');

const auditService = require('../src/services/auditService');
auditService.recordAudit = async () => {};

const payrollAdjustmentService = require('../src/services/payrollAdjustmentService');

function createInMemoryTx() {
  const rows = [];
  return {
    rows,
    payrollAdjustment: {
      async updateMany({ where, data }) {
        let count = 0;
        rows.forEach((row) => {
          const sourceMatched = !where.source_type || row.source_type === where.source_type;
          const recordMatched = !where.source_record_id || row.source_record_id === where.source_record_id;
          const statusMatched = !where.status?.in || where.status.in.includes(row.status);
          if (sourceMatched && recordMatched && statusMatched) {
            Object.assign(row, data);
            count += 1;
          }
        });
        return { count };
      },
      async findMany({ where }) {
        return rows
          .filter((row) => (!where.source_type || row.source_type === where.source_type)
            && (!where.source_record_id || row.source_record_id === where.source_record_id))
          .map((row) => ({ ...row }));
      },
      async upsert({ where, update, create }) {
        const key = where.payroll_adjustments_source_period_unique;
        const found = rows.find((row) =>
          row.soldier_id === key.soldier_id
          && row.period === key.period
          && row.source_type === key.source_type
          && row.source_record_id === key.source_record_id
        );
        if (found) {
          Object.assign(found, update);
          return { ...found };
        }
        rows.push({ ...create });
        return { ...create };
      }
    }
  };
}

test('normalizeImpactConfig supports one-time and recurring with calc type', async () => {
  const oneTime = payrollAdjustmentService.normalizeImpactConfig({
    payroll_impact_enabled: true,
    payroll_impact_calc_type: 'fixed_amount',
    payroll_impact_scope: 'one-time',
    payroll_impact_value: 500000,
    payroll_impact_start_period: '2026-04'
  }, 'reward');

  assert.equal(oneTime.calcType, 'fixed_amount');
  assert.equal(oneTime.scope, 'one-time');
  assert.equal(oneTime.startPeriod, '2026-04');
  assert.equal(oneTime.endPeriod, '2026-04');

  const recurring = payrollAdjustmentService.normalizeImpactConfig({
    payroll_impact_enabled: true,
    payroll_impact_calc_type: 'percent_base',
    payroll_impact_scope: 'recurring',
    payroll_impact_value: 8,
    payroll_impact_start_period: '2026-04',
    payroll_impact_end_period: '2026-06'
  }, 'discipline');

  assert.equal(recurring.calcType, 'percent_base');
  assert.equal(recurring.scope, 'recurring');
  assert.equal(recurring.endPeriod, '2026-06');
});

test('upsertSourceAdjustments creates no duplicate rows for same source and period', async () => {
  const tx = createInMemoryTx();

  const source = {
    reward_id: 'R-001',
    soldier_id: 'S-001',
    status: 'approved',
    decision_number: 'KT-001',
    reward_type: 'Giấy khen',
    reason: 'Hoàn thành tốt nhiệm vụ',
    payroll_impact_enabled: true,
    payroll_impact_type: 'bonus',
    payroll_impact_calc_type: 'fixed_amount',
    payroll_impact_scope: 'one-time',
    payroll_impact_apply_statuses: ['approved', 'executed'],
    payroll_impact_value: 400000,
    payroll_impact_start_period: '2026-04'
  };

  await payrollAdjustmentService.upsertSourceAdjustments({ sourceType: 'reward', sourceRecord: source, actor: { user_id: 'U1' }, tx });
  await payrollAdjustmentService.upsertSourceAdjustments({ sourceType: 'reward', sourceRecord: source, actor: { user_id: 'U1' }, tx });

  assert.equal(tx.rows.length, 1);
  assert.equal(tx.rows[0].period, '2026-04');
});

test('upsertSourceAdjustments cancels adjustments when source status not allowed', async () => {
  const tx = createInMemoryTx();
  tx.rows.push({
    adjustment_id: 'A-001',
    soldier_id: 'S-001',
    period: '2026-04',
    source_type: 'discipline',
    source_record_id: 'D-001',
    status: 'active'
  });

  await payrollAdjustmentService.upsertSourceAdjustments({
    sourceType: 'discipline',
    sourceRecord: {
      disciplinary_id: 'D-001',
      soldier_id: 'S-001',
      status: 'pending',
      payroll_impact_enabled: true,
      payroll_impact_type: 'deduction',
      payroll_impact_calc_type: 'fixed_amount',
      payroll_impact_scope: 'one-time',
      payroll_impact_apply_statuses: ['approved', 'executed'],
      payroll_impact_value: 200000,
      payroll_impact_start_period: '2026-04'
    },
    actor: { user_id: 'U1' },
    tx
  });

  assert.equal(tx.rows[0].status, 'canceled');
});
