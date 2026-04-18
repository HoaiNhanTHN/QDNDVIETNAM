const svc = require('../services/dutyScheduleService');

exports.list = async (req, res, next) => {
  try {
    const { month, date, unit, type, soldier_id } = req.query;
    const data = await svc.listDutySchedules({ month, date, unit, type, soldier_id });
    res.json(data);
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const record = await svc.createDutySchedule(req.body, req.user);
    res.status(201).json(record);
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const record = await svc.updateDutySchedule(req.params.id, req.body, req.user);
    res.json(record);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await svc.removeDutySchedule(req.params.id, req.user);
    res.status(204).end();
  } catch (err) { next(err); }
};

exports.updateResult = async (req, res, next) => {
  try {
    const result = await svc.updateDutyResult(req.params.id, req.body, req.user);
    res.json(result);
  } catch (err) { next(err); }
};

exports.stats = async (req, res, next) => {
  try {
    const { period } = req.query;
    const data = await svc.getDutyStatsForPayroll(req.params.soldierId, period || '');
    res.json(data);
  } catch (err) { next(err); }
};

exports.monitoring = async (req, res, next) => {
  try {
    const { date, unit, type } = req.query;
    const data = await svc.getMonitoringSummary(date || new Date().toISOString().split('T')[0], { unit, type });
    res.json(data);
  } catch (err) { next(err); }
};
