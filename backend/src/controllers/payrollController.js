const payrollService = require('../services/payrollService');

async function listPayrolls(req, res, next) {
  try {
    const data = await payrollService.listPayrolls({
      period: req.query.period,
      actor: req.user,
      autoSync: req.query.autoSync !== 'false'
    });
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function syncPayrolls(req, res, next) {
  try {
    const result = await payrollService.syncPayrolls({
      period: req.body.period || req.query.period,
      actor: req.user,
      config: req.body.config || {}
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function syncPayrollForSoldier(req, res, next) {
  try {
    const result = await payrollService.syncPayrollForSoldier({
      period: req.body.period || req.query.period,
      soldierId: req.body.soldierId || req.params.soldierId || req.query.soldierId,
      actor: req.user,
      config: req.body.config || {}
    });
    res.json(result);
  } catch (error) {
    // Ghi log chi tiết lỗi để debug
    console.error('SYNC PAYROLL ERROR:', {
      message: error.message,
      stack: error.stack,
      soldierId: req.body.soldierId || req.params.soldierId || req.query.soldierId,
      period: req.body.period || req.query.period,
      config: req.body.config || {},
      user: req.user
    });
    next(error);
  }
}

async function approvePeriod(req, res, next) {
  try {
    const result = await payrollService.approvePeriod({ period: req.body.period || req.query.period, actor: req.user });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function sendPayslip(req, res, next) {
  try {
    const overrideEmail = req.body?.email || null;
    const record = await payrollService.sendPayslip(req.params.payrollId, req.user, overrideEmail);
    res.json(record);
  } catch (error) {
    next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const record = await payrollService.updateStatus(req.params.payrollId, req.body.status, req.user);
    res.json(record);
  } catch (error) {
    next(error);
  }
}

async function getAttendance(req, res, next) {
  try {
    const data = await payrollService.getAttendance({
      soldierId: req.params.soldierId,
      period: req.query.period
    });
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function saveTimeline(req, res, next) {
  try {
    const { soldierId, period, calendar } = req.body;
    if (!soldierId || !period || !Array.isArray(calendar)) {
      return res.status(400).json({ message: 'Thiếu soldierId, period hoặc calendar' });
    }
    const result = await payrollService.saveTimeline({ soldierId, period, calendar, actor: req.user });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function listAdjustments(req, res, next) {
  try {
    const data = await payrollService.listPayrollAdjustments({
      period: req.query.period,
      soldierId: req.query.soldierId,
      status: req.query.status,
      sourceType: req.query.sourceType
    });
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function createAdjustment(req, res, next) {
  try {
    const result = await payrollService.createPayrollAdjustment({
      payload: req.body || {},
      actor: req.user
    });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function updateAdjustment(req, res, next) {
  try {
    const result = await payrollService.updatePayrollAdjustment({
      adjustmentId: req.params.adjustmentId,
      payload: req.body || {},
      actor: req.user
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function deleteAdjustment(req, res, next) {
  try {
    const result = await payrollService.deletePayrollAdjustment({
      adjustmentId: req.params.adjustmentId,
      actor: req.user
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function updateAdjustmentStatus(req, res, next) {
  try {
    const result = await payrollService.setPayrollAdjustmentStatus({
      adjustmentId: req.params.adjustmentId,
      status: req.body?.status,
      actor: req.user,
      metadata: req.body?.metadata || {}
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function recomputeAdjustments(req, res, next) {
  try {
    const result = await payrollService.recomputePayrollAdjustments({
      period: req.body.period || req.query.period,
      soldierId: req.body.soldierId || req.query.soldierId,
      actor: req.user
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listPayrolls,
  syncPayrolls,
  syncPayrollForSoldier,
  approvePeriod,
  sendPayslip,
  updateStatus,
  getAttendance,
  saveTimeline,
  listAdjustments,
  createAdjustment,
  updateAdjustment,
  deleteAdjustment,
  updateAdjustmentStatus,
  recomputeAdjustments
};
