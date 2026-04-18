const express = require('express');
const payrollController = require('../controllers/payrollController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const managerOnly = roleGuard([ROLES.ADMIN, ROLES.COMMANDER]);

router.use(authGuard);
router.get('/', payrollController.listPayrolls);
router.post('/sync', managerOnly, payrollController.syncPayrolls);
router.post('/sync/soldier', managerOnly, payrollController.syncPayrollForSoldier);
router.post('/approve', managerOnly, payrollController.approvePeriod);
router.post('/:payrollId/send', managerOnly, payrollController.sendPayslip);
router.patch('/:payrollId/status', managerOnly, payrollController.updateStatus);
router.get('/adjustments', managerOnly, payrollController.listAdjustments);
router.post('/adjustments', managerOnly, payrollController.createAdjustment);
router.put('/adjustments/:adjustmentId', managerOnly, payrollController.updateAdjustment);
router.delete('/adjustments/:adjustmentId', managerOnly, payrollController.deleteAdjustment);
router.patch('/adjustments/:adjustmentId/status', managerOnly, payrollController.updateAdjustmentStatus);
router.post('/adjustments/recompute', managerOnly, payrollController.recomputeAdjustments);
router.get('/attendance/:soldierId', payrollController.getAttendance);
router.post('/timeline/save', managerOnly, payrollController.saveTimeline);

module.exports = router;
