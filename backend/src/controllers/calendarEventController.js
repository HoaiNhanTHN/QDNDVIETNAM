const calendarEventService = require('../services/calendarEventService');

async function list(req, res, next) {
  try {
    const records = await calendarEventService.listEvents(req.user || null);
    res.json(records);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const actor = req.user || {};
    const record = await calendarEventService.createEvent(req.body, actor);
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const actor = req.user || {};
    const { id } = req.params;
    const record = await calendarEventService.updateEvent(id, req.body, actor);
    res.json(record);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const actor = req.user || {};
    const { id } = req.params;
    await calendarEventService.deleteEvent(id, actor);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

async function workflow(req, res, next) {
  try {
    const { id } = req.params;
    const data = await calendarEventService.getEventWorkflow(id, req.user || null);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function updateSetup(req, res, next) {
  try {
    const { id } = req.params;
    const data = await calendarEventService.updateEventSetup(id, req.body || {}, req.user || null);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function submitInteraction(req, res, next) {
  try {
    const { id } = req.params;
    const result = await calendarEventService.submitEventInteraction(id, req.body || {}, req.user || null);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function processInteraction(req, res, next) {
  try {
    const { id, interactionId } = req.params;
    const result = await calendarEventService.processEventInteraction(id, interactionId, req.body || {}, req.user || null);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove, workflow, updateSetup, submitInteraction, processInteraction };
