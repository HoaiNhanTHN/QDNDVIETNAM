const test = require('node:test');
const assert = require('node:assert/strict');

const payrollController = require('../src/controllers/payrollController');
const payrollService = require('../src/services/payrollService');

function createMockRes() {
  return {
    statusCode: 200,
    jsonBody: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.jsonBody = payload;
      return this;
    }
  };
}

test('listAdjustments forwards query filters to payroll service', async () => {
  const original = payrollService.listPayrollAdjustments;
  let captured = null;
  payrollService.listPayrollAdjustments = async (params) => {
    captured = params;
    return { total: 1, items: [{ adjustment_id: 'A1' }] };
  };

  const req = {
    query: {
      period: '2026-04',
      soldierId: 'S1',
      status: 'active',
      sourceType: 'reward'
    }
  };
  const res = createMockRes();

  await payrollController.listAdjustments(req, res, () => {});

  assert.equal(captured.period, '2026-04');
  assert.equal(captured.soldierId, 'S1');
  assert.equal(captured.status, 'active');
  assert.equal(captured.sourceType, 'reward');
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.total, 1);

  payrollService.listPayrollAdjustments = original;
});

test('updateAdjustmentStatus delegates payload to service', async () => {
  const original = payrollService.setPayrollAdjustmentStatus;
  let captured = null;
  payrollService.setPayrollAdjustmentStatus = async (params) => {
    captured = params;
    return { adjustment_id: 'A1', status: 'canceled' };
  };

  const req = {
    params: { adjustmentId: 'A1' },
    body: { status: 'canceled', metadata: { reason: 'manual' } },
    user: { user_id: 'U1', role: 'admin' }
  };
  const res = createMockRes();

  await payrollController.updateAdjustmentStatus(req, res, () => {});

  assert.equal(captured.adjustmentId, 'A1');
  assert.equal(captured.status, 'canceled');
  assert.equal(captured.actor.user_id, 'U1');
  assert.equal(captured.metadata.reason, 'manual');
  assert.equal(res.jsonBody.status, 'canceled');

  payrollService.setPayrollAdjustmentStatus = original;
});

test('recomputeAdjustments supports body or query sources', async () => {
  const original = payrollService.recomputePayrollAdjustments;
  let captured = null;
  payrollService.recomputePayrollAdjustments = async (params) => {
    captured = params;
    return { processed: 2, period: '2026-04', soldierId: 'S1' };
  };

  const req = {
    body: { period: '2026-04', soldierId: 'S1' },
    query: {},
    user: { user_id: 'U1' }
  };
  const res = createMockRes();

  await payrollController.recomputeAdjustments(req, res, () => {});

  assert.equal(captured.period, '2026-04');
  assert.equal(captured.soldierId, 'S1');
  assert.equal(captured.actor.user_id, 'U1');
  assert.equal(res.jsonBody.processed, 2);

  payrollService.recomputePayrollAdjustments = original;
});
