const test = require('node:test');
const assert = require('node:assert/strict');

const soldierController = require('../src/controllers/soldierController');
const soldierService = require('../src/services/soldierService');
const roleGuard = require('../src/middleware/roleGuard');
const { ROLES } = require('../src/constants/roles');

function createMockRes() {
  return {
    statusCode: 200,
    jsonBody: null,
    sentBody: null,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.jsonBody = payload;
      return this;
    },
    send(payload) {
      this.sentBody = payload;
      return this;
    },
    setHeader(key, value) {
      this.headers[key] = value;
    }
  };
}

test('listRewardRecords returns paginated payload', async () => {
  const original = soldierService.listRewardRecords;
  soldierService.listRewardRecords = async () => ({
    items: [{ reward_id: 'r1' }],
    total: 1,
    page: 1,
    pageSize: 10,
    totalPages: 1
  });

  const req = { params: { soldierId: 'S1' }, query: { page: '1' } };
  const res = createMockRes();
  let nextErr = null;

  await soldierController.listRewardRecords(req, res, (err) => { nextErr = err; });

  assert.equal(nextErr, null);
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.total, 1);
  assert.equal(Array.isArray(res.jsonBody.items), true);

  soldierService.listRewardRecords = original;
});

test('listDisciplinaryRecords forwards pagination/sort/filter query', async () => {
  const original = soldierService.listDisciplinaryRecords;
  let capturedFilters = null;
  soldierService.listDisciplinaryRecords = async (_soldierId, filters) => {
    capturedFilters = filters;
    return {
      items: [{ disciplinary_id: 'd1' }],
      total: 1,
      page: 2,
      pageSize: 5,
      totalPages: 1
    };
  };

  const req = {
    params: { soldierId: 'S1' },
    query: {
      page: '2',
      pageSize: '5',
      sortBy: 'decision_date',
      sortOrder: 'asc',
      keyword: 'KL-DEMO',
      status: 'approved'
    }
  };
  const res = createMockRes();

  await soldierController.listDisciplinaryRecords(req, res, () => {});

  assert.equal(capturedFilters.page, '2');
  assert.equal(capturedFilters.pageSize, '5');
  assert.equal(capturedFilters.sortBy, 'decision_date');
  assert.equal(capturedFilters.sortOrder, 'asc');
  assert.equal(capturedFilters.keyword, 'KL-DEMO');
  assert.equal(capturedFilters.status, 'approved');
  assert.equal(res.jsonBody.page, 2);

  soldierService.listDisciplinaryRecords = original;
});

test('create/update/delete reward endpoints delegate to service', async () => {
  const originalCreate = soldierService.createRewardRecord;
  const originalUpdate = soldierService.updateRewardRecord;
  const originalDelete = soldierService.removeRewardRecord;

  soldierService.createRewardRecord = async () => ({ reward_id: 'R2' });
  soldierService.updateRewardRecord = async () => ({ reward_id: 'R2', status: 'approved' });
  soldierService.removeRewardRecord = async () => undefined;

  const user = { user_id: 'U1', role: ROLES.ADMIN };

  const createRes = createMockRes();
  await soldierController.createRewardRecord(
    { params: { soldierId: 'S1' }, body: { decision_number: 'QD-01' }, user },
    createRes,
    () => {}
  );
  assert.equal(createRes.statusCode, 201);
  assert.equal(createRes.jsonBody.reward_id, 'R2');

  const updateRes = createMockRes();
  await soldierController.updateRewardRecord(
    { params: { soldierId: 'S1', recordId: 'R2' }, body: { status: 'approved' }, user },
    updateRes,
    () => {}
  );
  assert.equal(updateRes.statusCode, 200);
  assert.equal(updateRes.jsonBody.status, 'approved');

  const deleteRes = createMockRes();
  await soldierController.deleteRewardRecord(
    { params: { soldierId: 'S1', recordId: 'R2' }, user },
    deleteRes,
    () => {}
  );
  assert.equal(deleteRes.statusCode, 204);

  soldierService.createRewardRecord = originalCreate;
  soldierService.updateRewardRecord = originalUpdate;
  soldierService.removeRewardRecord = originalDelete;
});

test('create reward forwards validation error to next', async () => {
  const original = soldierService.createRewardRecord;
  const validationError = new Error('status không hợp lệ');
  validationError.status = 400;
  soldierService.createRewardRecord = async () => {
    throw validationError;
  };

  let nextErr = null;
  await soldierController.createRewardRecord(
    { params: { soldierId: 'S1' }, body: { status: 'invalid' }, user: { user_id: 'U1' } },
    createMockRes(),
    (err) => { nextErr = err; }
  );

  assert.equal(nextErr, validationError);
  assert.equal(nextErr.status, 400);

  soldierService.createRewardRecord = original;
});

test('export discipline CSV sets attachment headers and BOM response', async () => {
  const original = soldierService.exportDisciplinaryRecordsCsv;
  soldierService.exportDisciplinaryRecordsCsv = async () => 'A,B\n1,2';

  const req = { params: { soldierId: 'S1' }, query: {} };
  const res = createMockRes();
  let nextErr = null;
  await soldierController.exportDisciplinaryRecordsCsv(req, res, (err) => { nextErr = err; });

  assert.equal(nextErr, null);
  assert.equal(res.statusCode, 200);
  assert.equal(String(res.headers['Content-Type']).includes('text/csv'), true);
  assert.equal(String(res.sentBody).startsWith('\uFEFFA,B'), true);

  soldierService.exportDisciplinaryRecordsCsv = original;
});

test('roleGuard enforces access control for commander-only endpoints', async () => {
  const guard = roleGuard([ROLES.ADMIN, ROLES.COMMANDER]);

  const noAuthRes = createMockRes();
  let noAuthNextCalled = false;
  guard({ user: null }, noAuthRes, () => { noAuthNextCalled = true; });
  assert.equal(noAuthRes.statusCode, 401);
  assert.equal(noAuthNextCalled, false);

  const forbiddenRes = createMockRes();
  let forbiddenNextCalled = false;
  guard({ user: { role: ROLES.OPERATOR } }, forbiddenRes, () => { forbiddenNextCalled = true; });
  assert.equal(forbiddenRes.statusCode, 403);
  assert.equal(forbiddenNextCalled, false);

  const allowedRes = createMockRes();
  let allowedNextCalled = false;
  guard({ user: { role: ROLES.COMMANDER } }, allowedRes, () => { allowedNextCalled = true; });
  assert.equal(allowedNextCalled, true);
});

test('target preview and targeted create reward delegate to service', async () => {
  const originalPreview = soldierService.previewRewardDisciplineTargets;
  const originalCreate = soldierService.createRewardRecordByTarget;

  soldierService.previewRewardDisciplineTargets = async () => ({ impacted_count: 3, impacted_soldiers: [{ soldier_id: 'S-1' }] });
  soldierService.createRewardRecordByTarget = async () => ({ created_count: 3, items: [{ reward_id: 'R-10' }] });

  const previewRes = createMockRes();
  await soldierController.previewRewardTargets(
    { query: { target_type: 'unit', target_unit: 'Đại đội Bộ binh 1' } },
    previewRes,
    () => {}
  );
  assert.equal(previewRes.statusCode, 200);
  assert.equal(previewRes.jsonBody.impacted_count, 3);

  const createRes = createMockRes();
  await soldierController.createRewardRecordByTarget(
    { body: { target_type: 'unit', target_unit: 'Đại đội Bộ binh 1' }, user: { user_id: 'U1', role: ROLES.ADMIN } },
    createRes,
    () => {}
  );
  assert.equal(createRes.statusCode, 201);
  assert.equal(createRes.jsonBody.created_count, 3);

  soldierService.previewRewardDisciplineTargets = originalPreview;
  soldierService.createRewardRecordByTarget = originalCreate;
});

test('targeted discipline list delegates with filters', async () => {
  const original = soldierService.listDisciplinaryRecordsByTarget;
  let captured = null;
  soldierService.listDisciplinaryRecordsByTarget = async (filters) => {
    captured = filters;
    return { items: [], total: 0, page: 1, pageSize: 20, totalPages: 1 };
  };

  const res = createMockRes();
  await soldierController.listDisciplinaryRecordsByTarget(
    { query: { target_type: 'unit', target_unit: 'Đại đội Bộ binh 2', status: 'approved' } },
    res,
    () => {}
  );

  assert.equal(captured.target_type, 'unit');
  assert.equal(captured.target_unit, 'Đại đội Bộ binh 2');
  assert.equal(captured.status, 'approved');
  assert.equal(res.statusCode, 200);

  soldierService.listDisciplinaryRecordsByTarget = original;
});
