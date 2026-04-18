const personnelRequestService = require('../services/personnelRequestService');

async function list(req, res, next) {
  try {
    const { status } = req.query;
    const records = await personnelRequestService.listRequests({ status });
    res.json(records);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const actor = req.user || {};
    const record = await personnelRequestService.createRequest(req.body, actor);
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const actor = req.user || {};
    const { id } = req.params;
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'Thiếu trạng thái' });
    }
    const record = await personnelRequestService.updateRequestStatus(id, status, actor);
    res.json(record);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const actor = req.user || {};
    const { id } = req.params;
    await personnelRequestService.deleteRequest(id, actor);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, updateStatus, remove };
