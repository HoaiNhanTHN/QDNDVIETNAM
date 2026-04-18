const express = require('express');
const authRoutes = require('./authRoutes');
const systemRoutes = require('./systemRoutes');
const soldierRoutes = require('./soldierRoutes');
const equipmentRoutes = require('./equipmentRoutes');
const trainingRoutes = require('./trainingRoutes');
const aiRoutes = require('./aiRoutes');
const reportRoutes = require('./reportRoutes');
const supportRoutes = require('./supportRoutes');
const payrollRoutes = require('./payrollRoutes');
const personnelRequestRoutes = require('./personnelRequestRoutes');
const calendarEventRoutes = require('./calendarEventRoutes');
const dutyScheduleRoutes = require('./dutyScheduleRoutes');
const forceMonitoringRoutes = require('./forceMonitoringRoutes');
const newsRoutes = require('./newsRoutes');
const videoRoutes = require('./videoRoutes');
const contactRoutes = require('./contactRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/system', systemRoutes);
router.use('/soldiers', soldierRoutes);
router.use('/equipment', equipmentRoutes);
router.use('/training', trainingRoutes);
router.use('/ai', aiRoutes);
router.use('/reports', reportRoutes);
router.use('/support', supportRoutes);
router.use('/payrolls', payrollRoutes);
router.use('/personnel-requests', personnelRequestRoutes);
router.use('/calendar-events', calendarEventRoutes);
router.use('/duty-schedules', dutyScheduleRoutes);
router.use('/force-monitoring', forceMonitoringRoutes);
router.use('/news', newsRoutes);
router.use('/videos', videoRoutes);
router.use('/contact', contactRoutes);

module.exports = router;
