const trainingService = require('../services/trainingService');

// ── Programs ──
async function listPrograms(req, res, next) {
  try { res.json(await trainingService.listPrograms()); } catch (e) { next(e); }
}
async function createProgram(req, res, next) {
  try { res.status(201).json(await trainingService.createProgram(req.body, req.user)); } catch (e) { next(e); }
}
async function updateProgram(req, res, next) {
  try { res.json(await trainingService.updateProgram(req.params.programId, req.body, req.user)); } catch (e) { next(e); }
}
async function deleteProgram(req, res, next) {
  try { res.json(await trainingService.deleteProgram(req.params.programId, req.user)); } catch (e) { next(e); }
}

// ── Assignments ──
async function assignProgram(req, res, next) {
  try { res.status(201).json(await trainingService.assignProgram(req.body, req.user)); } catch (e) { next(e); }
}
async function updateAssignment(req, res, next) {
  try { res.json(await trainingService.updateAssignment(req.params.assignmentId, req.body)); } catch (e) { next(e); }
}
async function deleteAssignment(req, res, next) {
  try { res.json(await trainingService.deleteAssignment(req.params.assignmentId, req.user)); } catch (e) { next(e); }
}
async function listAssignments(req, res, next) {
  try { res.json(await trainingService.listAssignments(req.query)); } catch (e) { next(e); }
}
async function listSchedule(req, res, next) {
  try { res.json(await trainingService.listSchedule(req.query)); } catch (e) { next(e); }
}

// ── Sessions ──
async function listSessions(req, res, next) {
  try { res.json(await trainingService.listSessions(req.query)); } catch (e) { next(e); }
}
async function getSessionDetail(req, res, next) {
  try { res.json(await trainingService.getSessionDetail(req.params.sessionId)); } catch (e) { next(e); }
}
async function createSession(req, res, next) {
  try { res.status(201).json(await trainingService.createSession(req.body, req.user)); } catch (e) { next(e); }
}
async function updateSession(req, res, next) {
  try { res.json(await trainingService.updateSession(req.params.sessionId, req.body, req.user)); } catch (e) { next(e); }
}
async function deleteSession(req, res, next) {
  try { res.json(await trainingService.deleteSession(req.params.sessionId, req.user)); } catch (e) { next(e); }
}
async function resyncCompletedSessionUsage(req, res, next) {
  try { res.json(await trainingService.resyncCompletedTrainingUsage(req.user)); } catch (e) { next(e); }
}

// ── Results ──
async function listResults(req, res, next) {
  try { res.json(await trainingService.listResults(req.query)); } catch (e) { next(e); }
}
async function upsertResult(req, res, next) {
  try { res.json(await trainingService.upsertResult(req.body, req.user)); } catch (e) { next(e); }
}
async function bulkUpsertResults(req, res, next) {
  try { res.json(await trainingService.bulkUpsertResults(req.body.results || [], req.user)); } catch (e) { next(e); }
}
async function deleteResult(req, res, next) {
  try { res.json(await trainingService.deleteResult(req.params.resultId)); } catch (e) { next(e); }
}

// ── Evaluations ──
async function getEvaluationHistory(req, res, next) {
  try { res.json(await trainingService.getEvaluationHistory(req.query)); } catch (e) { next(e); }
}
async function aggregateEvaluations(req, res, next) {
  try {
    const period = req.body.period || new Date().toISOString().slice(0, 7);
    res.json(await trainingService.aggregateAllEvaluations(period));
  } catch (e) { next(e); }
}

async function excludeEvaluation(req, res, next) {
  try {
    const toScalar = (value) => {
      if (Array.isArray(value)) return value[0];
      return value;
    };

    const rawSoldierId = toScalar(req.params?.soldierId)
      || toScalar(req.body?.soldier_id)
      || toScalar(req.query?.soldier_id);
    const rawPeriod = toScalar(req.query?.period)
      || toScalar(req.body?.period)
      || toScalar(req.params?.period);

    let soldierId = decodeURIComponent(String(rawSoldierId || '').trim());
    let period = String(rawPeriod || '').trim();

    if (!period && typeof req.originalUrl === 'string' && req.originalUrl.includes('?')) {
      const queryPart = req.originalUrl.split('?')[1] || '';
      const qs = new URLSearchParams(queryPart);
      period = String(qs.get('period') || '').trim();
    }

    res.json(await trainingService.excludeEvaluationFromPeriod({ soldier_id: soldierId, period }, req.user));
  } catch (e) { next(e); }
}

// ── AI ──
async function getAIAnalysis(req, res, next) {
  try { res.json(await trainingService.getAIAnalysis(req.query)); } catch (e) { next(e); }
}

async function analyzeAIPayloads(req, res, next) {
  try { res.json(await trainingService.analyzeAIPayloads(req.body || {})); } catch (e) { next(e); }
}

async function trainTrainingAiModels(req, res, next) {
  try { res.json(await trainingService.trainTrainingAiModels(req.body || {})); } catch (e) { next(e); }
}

async function evaluateTrainingAiModels(req, res, next) {
  try { res.json(await trainingService.evaluateTrainingAiModels(req.body || {})); } catch (e) { next(e); }
}

async function getTrainingAiModelDashboard(req, res, next) {
  try { res.json(await trainingService.getTrainingAiModelDashboard()); } catch (e) { next(e); }
}

async function getTrainingAiAbComparison(req, res, next) {
  try { res.json(await trainingService.getTrainingAiAbComparison(req.query || {})); } catch (e) { next(e); }
}

async function explainTrainingPrediction(req, res, next) {
  try { res.json(await trainingService.explainTrainingPrediction(req.body || {})); } catch (e) { next(e); }
}

async function getAIAnalysisFromCsv(req, res, next) {
  try { res.json(await trainingService.getAIAnalysisFromCsv(req.body || {})); } catch (e) { next(e); }
}

async function listAISimulationHistory(req, res, next) {
  try {
    const query = { ...(req.query || {}) };
    const unit = String(query.unit || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ');
    if (!unit || unit === 'tat ca don vi' || unit === 'all' || unit === '__all__' || unit === '*' || unit === 'tat-ca-don-vi') {
      delete query.unit;
    }
    res.json(await trainingService.listAISimulationHistory(query, req.user));
  } catch (e) { next(e); }
}

async function saveAISimulationHistory(req, res, next) {
  try { res.status(201).json(await trainingService.saveAISimulationHistory(req.body || {}, req.user)); } catch (e) { next(e); }
}

async function deleteAISimulationHistory(req, res, next) {
  try { res.json(await trainingService.deleteAISimulationHistory(req.query || {}, req.user)); } catch (e) { next(e); }
}

async function listAiWorkflowHistory(req, res, next) {
  try { res.json(await trainingService.listAiWorkflowHistory(req.query || {})); } catch (e) { next(e); }
}

async function updateAiWorkflowItem(req, res, next) {
  try { res.json(await trainingService.updateAiWorkflowItem(req.body || {}, req.user)); } catch (e) { next(e); }
}

async function exportAIAnalysisCsv(req, res, next) {
  try {
    const csv = await trainingService.exportAIAnalysisCsv(req.query || {});
    const period = req.query?.period || new Date().toISOString().slice(0, 7);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="phan-tich-ai-huan-luyen-${period}.csv"`);
    res.send(`\uFEFF${csv}`);
  } catch (e) { next(e); }
}

// ── Dashboard ──
async function getDashboardStats(req, res, next) {
  try { res.json(await trainingService.getDashboardStats()); } catch (e) { next(e); }
}

// ── Soldier Progress ──
async function getSoldierProgress(req, res, next) {
  try {
    res.json(await trainingService.getSoldierProgress(req.params.soldierId, req.query.period_from, req.query.period_to));
  } catch (e) { next(e); }
}

module.exports = {
  listPrograms, createProgram, updateProgram, deleteProgram,
  assignProgram, updateAssignment, deleteAssignment, listAssignments, listSchedule,
  listSessions, getSessionDetail, createSession, updateSession, deleteSession,
  resyncCompletedSessionUsage,
  listResults, upsertResult, bulkUpsertResults, deleteResult,
  getEvaluationHistory, aggregateEvaluations, excludeEvaluation,
  getAIAnalysis, getAIAnalysisFromCsv, analyzeAIPayloads,
  trainTrainingAiModels, evaluateTrainingAiModels, getTrainingAiModelDashboard,
  getTrainingAiAbComparison, explainTrainingPrediction,
  listAISimulationHistory, saveAISimulationHistory, deleteAISimulationHistory,
  listAiWorkflowHistory, updateAiWorkflowItem,
  exportAIAnalysisCsv, getDashboardStats, getSoldierProgress
};
