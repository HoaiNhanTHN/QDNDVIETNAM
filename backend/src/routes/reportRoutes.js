const express = require('express');
const reportController = require('../controllers/reportController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const commanderOnly = roleGuard([ROLES.ADMIN, ROLES.COMMANDER]);

router.use(authGuard);
router.get('/dashboard', reportController.dashboard);
router.get('/soldiers', commanderOnly, reportController.soldierReport);
router.get('/equipment', commanderOnly, reportController.equipmentReport);
router.get('/training', commanderOnly, reportController.trainingReport);
router.get('/maintenance', commanderOnly, reportController.maintenanceReport);
router.get('/compliance', commanderOnly, reportController.complianceReport);
router.get('/compliance/export', commanderOnly, reportController.complianceReportCsv);

module.exports = router;
