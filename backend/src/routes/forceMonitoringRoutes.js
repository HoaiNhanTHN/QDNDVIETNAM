const express = require('express');
const authGuard = require('../middleware/authGuard');
const authStreamGuard = require('../middleware/authStreamGuard');
const ctrl = require('../controllers/forceMonitoringController');

const router = express.Router();

router.get('/stream', authStreamGuard, ctrl.stream);

router.use(authGuard);

router.get('/summary', ctrl.summary);
router.get('/alerts', ctrl.alerts);
router.get('/unit-status', ctrl.unitStatus);
router.get('/ai-insights', ctrl.aiInsights);
router.get('/missions', ctrl.missions);
router.get('/snapshot', ctrl.snapshot);

module.exports = router;
