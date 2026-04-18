const test = require('node:test');
const assert = require('node:assert/strict');

const payrollService = require('../src/services/payrollService');

test('resolve adjustment amount for fixed_amount', async () => {
  const resolved = payrollService._resolveAdjustmentAmount(
    { calc_type: 'fixed_amount', value: 350000 },
    7000000
  );
  assert.equal(resolved, 350000);
});

test('resolve adjustment amount for percent_base', async () => {
  const resolved = payrollService._resolveAdjustmentAmount(
    { calc_type: 'percent_base', value: 10 },
    8000000
  );
  assert.equal(resolved, 800000);
});
