const reportService = require('../services/reportService');

async function dashboard(req, res, next) {
  try {
    const data = await reportService.dashboardOverview();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function soldierReport(req, res, next) {
  try {
    const data = await reportService.soldierReport();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function equipmentReport(req, res, next) {
  try {
    const data = await reportService.equipmentReport();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function trainingReport(req, res, next) {
  try {
    const data = await reportService.trainingReport();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function maintenanceReport(req, res, next) {
  try {
    const data = await reportService.maintenanceReport();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function complianceReport(req, res, next) {
  try {
    const data = await reportService.complianceReport(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function complianceReportCsv(req, res, next) {
  try {
    const csv = await reportService.complianceReportCsv(req.query || {});
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="compliance-report.csv"');
    res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  dashboard,
  soldierReport,
  equipmentReport,
  trainingReport,
  maintenanceReport,
  complianceReport,
  complianceReportCsv
};
