const express = require('express');
const trainingController = require('../controllers/trainingController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const commanderOnly = roleGuard([ROLES.ADMIN, ROLES.COMMANDER]);

router.use(authGuard);

// Programs
router.get('/programs', trainingController.listPrograms);
router.post('/programs', commanderOnly, trainingController.createProgram);
router.patch('/programs/:programId', commanderOnly, trainingController.updateProgram);
router.delete('/programs/:programId', commanderOnly, trainingController.deleteProgram);

// Assignments
router.get('/assignments', trainingController.listAssignments);
router.post('/assignments', commanderOnly, trainingController.assignProgram);
router.patch('/assignments/:assignmentId', commanderOnly, trainingController.updateAssignment);
router.delete('/assignments/:assignmentId', commanderOnly, trainingController.deleteAssignment);

// Old schedule (legacy)
router.get('/schedule', trainingController.listSchedule);

// Sessions (new)
router.get('/sessions', trainingController.listSessions);
router.get('/sessions/:sessionId', trainingController.getSessionDetail);
router.post('/sessions', commanderOnly, trainingController.createSession);
router.patch('/sessions/:sessionId', commanderOnly, trainingController.updateSession);
router.delete('/sessions/:sessionId', commanderOnly, trainingController.deleteSession);
router.post('/sessions/resync-usage', commanderOnly, trainingController.resyncCompletedSessionUsage);

// Results (scoring)
router.get('/results', trainingController.listResults);
router.post('/results', commanderOnly, trainingController.upsertResult);
router.post('/results/bulk', commanderOnly, trainingController.bulkUpsertResults);
router.delete('/results/:resultId', commanderOnly, trainingController.deleteResult);

// Evaluations
router.get('/evaluations', trainingController.getEvaluationHistory);
router.post('/evaluations/aggregate', commanderOnly, trainingController.aggregateEvaluations);
router.delete('/evaluations/:soldierId', commanderOnly, trainingController.excludeEvaluation);
router.delete('/evaluations/:soldierId/exclude', commanderOnly, trainingController.excludeEvaluation);
router.post('/evaluations/exclude', commanderOnly, trainingController.excludeEvaluation);

// AI Analysis
router.get('/ai-analysis', trainingController.getAIAnalysis);
router.post('/ai-analysis/from-csv', trainingController.getAIAnalysisFromCsv);
router.post('/ai-analysis/analyze', trainingController.analyzeAIPayloads);
router.post('/ai-analysis/train-model', commanderOnly, trainingController.trainTrainingAiModels);
router.post('/ai-analysis/evaluate-model', commanderOnly, trainingController.evaluateTrainingAiModels);
router.get('/ai-analysis/model-dashboard', trainingController.getTrainingAiModelDashboard);
router.get('/ai-analysis/ab-compare', trainingController.getTrainingAiAbComparison);
router.post('/ai-analysis/explain', trainingController.explainTrainingPrediction);

// Backward-compatible aliases to avoid 404 when frontend/base path differs.
router.post('/train-model', commanderOnly, trainingController.trainTrainingAiModels);
router.post('/evaluate-model', commanderOnly, trainingController.evaluateTrainingAiModels);
router.get('/model-dashboard', trainingController.getTrainingAiModelDashboard);
router.get('/ab-compare', trainingController.getTrainingAiAbComparison);
router.post('/explain', trainingController.explainTrainingPrediction);

router.get('/ai-analysis/simulation-history', trainingController.listAISimulationHistory);
router.post('/ai-analysis/simulation-history', trainingController.saveAISimulationHistory);
router.delete('/ai-analysis/simulation-history', trainingController.deleteAISimulationHistory);
router.get('/ai-analysis/workflow', trainingController.listAiWorkflowHistory);
router.patch('/ai-analysis/workflow', commanderOnly, trainingController.updateAiWorkflowItem);
router.get('/ai-analysis/export-csv', trainingController.exportAIAnalysisCsv);

// Dashboard stats
router.get('/dashboard', trainingController.getDashboardStats);

// Soldier progress
router.get('/soldiers/:soldierId/progress', trainingController.getSoldierProgress);

module.exports = router;
