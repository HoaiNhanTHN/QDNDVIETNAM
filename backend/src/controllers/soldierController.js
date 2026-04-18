const soldierService = require('../services/soldierService');
const { logEvent } = require('../utils/logger');

function buildSafeListPayload(query = {}) {
  const pageRaw = Number(query?.page);
  const pageSizeRaw = Number(query?.pageSize);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;
  const pageSize = Number.isFinite(pageSizeRaw) && pageSizeRaw > 0 ? Math.min(100, Math.floor(pageSizeRaw)) : 20;
  const sortBy = String(query?.sortBy || 'decision_date');
  const sortOrder = String(query?.sortOrder || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';

  return {
    items: [],
    total: 0,
    page,
    pageSize,
    sortBy,
    sortOrder,
    totalPages: 1
  };
}

async function listSoldiers(req, res, next) {
  try {
    const data = await soldierService.listSoldiers(req.query);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function listMaintenanceTechnicians(req, res, next) {
  try {
    const data = await soldierService.listMaintenanceTechnicians(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function getUnitHierarchy(req, res, next) {
  try {
    const data = await soldierService.listUnitHierarchy(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function getUnitsLookup(req, res, next) {
  try {
    const data = await soldierService.listUnitsLookup(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function recommendMaintenanceTechnician(req, res, next) {
  try {
    const data = await soldierService.recommendMaintenanceTechnician(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function createEquipmentManagerAssignment(req, res, next) {
  try {
    const created = await soldierService.createEquipmentManagerAssignment(req.params.soldierId, req.body || {}, req.user);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

async function listEquipmentManagerAssignments(req, res, next) {
  try {
    const data = await soldierService.listEquipmentManagerAssignmentsBySoldier(req.params.soldierId, req.query || {});
    res.json({ total: data.length, items: data });
  } catch (error) {
    next(error);
  }
}

async function updateEquipmentManagerAssignment(req, res, next) {
  try {
    const updated = await soldierService.updateEquipmentManagerAssignment(req.params.assignmentId, req.body || {}, req.user);
    res.json(updated);
  } catch (error) {
    next(error);
  }
}

async function listEquipmentManagersForScope(req, res, next) {
  try {
    const result = await soldierService.listEquipmentManagersForScope(req.query || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function getEquipmentManagerOverview(req, res, next) {
  try {
    const result = await soldierService.getEquipmentManagerAssignmentOverview(req.query || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function createSoldier(req, res, next) {
  try {
    const soldier = await soldierService.createSoldier(req.body, req.user);
    res.status(201).json(soldier);
  } catch (error) {
    next(error);
  }
}

async function seedSampleSoldiersBulk(req, res, next) {
  try {
    const result = await soldierService.seedSampleSoldiersBulk(req.body || {}, req.user);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function updateSoldier(req, res, next) {
  try {
    const soldier = await soldierService.updateSoldier(req.params.soldierId, req.body, req.user);
    res.json(soldier);
  } catch (error) {
    next(error);
  }
}

async function deleteSoldier(req, res, next) {
  try {
    await soldierService.removeSoldier(req.params.soldierId, req.user);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

async function getSoldierDetail(req, res, next) {
  try {
    const detail = await soldierService.getSoldierDetail(req.params.soldierId);
    res.json(detail);
  } catch (error) {
    next(error);
  }
}

async function getMySoldierDetail(req, res, next) {
  try {
    const detail = await soldierService.getMySoldierDetail(req.user.user_id);
    res.json(detail);
  } catch (error) {
    next(error);
  }
}

async function updateMySoldierDetail(req, res, next) {
  try {
    const detail = await soldierService.updateMySoldierDetail(req.user.user_id, req.body || {}, req.user);
    res.json(detail);
  } catch (error) {
    next(error);
  }
}

async function sendBirthdayGreeting(req, res, next) {
  try {
    const result = await soldierService.sendBirthdayGreeting(req.params.soldierId, req.body || {}, req.user);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function assignTraining(req, res, next) {
  try {
    const schedule = await soldierService.assignSchedule(req.params.soldierId, req.body, req.user);
    res.status(201).json(schedule);
  } catch (error) {
    next(error);
  }
}

async function addCertification(req, res, next) {
  try {
    const certifications = await soldierService.addCertification(req.params.soldierId, req.body, req.user);
    res.json(certifications);
  } catch (error) {
    next(error);
  }
}

async function addTrainingHistory(req, res, next) {
  try {
    const records = await soldierService.addTrainingHistory(req.params.soldierId, req.body, req.user);
    res.json(records);
  } catch (error) {
    next(error);
  }
}

async function search(req, res, next) {
  try {
    const result = await soldierService.searchSoldiers(req.query.q || '');
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function removeCertification(req, res, next) {
  try {
    const certifications = await soldierService.removeCertification(req.params.soldierId, req.params.certificationId, req.user);
    res.json(certifications);
  } catch (error) {
    next(error);
  }
}

async function removeSchedule(req, res, next) {
  try {
    await soldierService.removeSchedule(req.params.scheduleId, req.user);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

async function getRewardDisciplineLookups(req, res, next) {
  try {
    const result = await soldierService.getRewardDisciplineLookups();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function previewRewardTargets(req, res, next) {
  try {
    const preview = await soldierService.previewRewardDisciplineTargets(req.query || {});
    res.json(preview);
  } catch (error) {
    next(error);
  }
}

async function previewDisciplineTargets(req, res, next) {
  try {
    const preview = await soldierService.previewRewardDisciplineTargets(req.query || {});
    res.json(preview);
  } catch (error) {
    next(error);
  }
}

async function listRewardRecordsByTarget(req, res, next) {
  try {
    const records = await soldierService.listRewardRecordsByTarget(req.query || {});
    res.json(records);
  } catch (error) {
    if (error?.status && error.status < 500) {
      next(error);
      return;
    }

    logEvent('REWARD_RECORDS_FALLBACK', {
      requestId: req.context?.requestId,
      path: req.originalUrl,
      message: error?.message || 'Unknown error'
    });

    res.status(200).json({
      ...buildSafeListPayload(req.query || {}),
      warning: 'Dữ liệu khen thưởng tạm thời chưa đồng bộ, vui lòng kiểm tra migration backend.'
    });
  }
}

async function createRewardRecordByTarget(req, res, next) {
  try {
    // Basic validation to provide clear error messages early
    const payload = req.body || {};
    const targetType = String(payload.target_type || 'individual').trim().toLowerCase();
    if (targetType === 'individual') {
      const soldierId = String(payload.target_soldier_id || payload.soldier_id || '').trim();
      if (!soldierId) {
        const err = new Error('Thiếu trường bắt buộc: target_soldier_id');
        err.status = 400;
        throw err;
      }
    } else {
      const unit = String(payload.target_unit || '').trim();
      if (!unit) {
        const err = new Error('Thiếu trường bắt buộc: target_unit');
        err.status = 400;
        throw err;
      }
    }
    const created = await soldierService.createRewardRecordByTarget(payload, req.user);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

async function listDisciplinaryRecordsByTarget(req, res, next) {
  try {
    const records = await soldierService.listDisciplinaryRecordsByTarget(req.query || {});
    res.json(records);
  } catch (error) {
    if (error?.status && error.status < 500) {
      next(error);
      return;
    }

    logEvent('DISCIPLINE_RECORDS_FALLBACK', {
      requestId: req.context?.requestId,
      path: req.originalUrl,
      message: error?.message || 'Unknown error'
    });

    res.status(200).json({
      ...buildSafeListPayload(req.query || {}),
      warning: 'Dữ liệu kỷ luật tạm thời chưa đồng bộ, vui lòng kiểm tra migration backend.'
    });
  }
}

async function createDisciplinaryRecordByTarget(req, res, next) {
  try {
    const created = await soldierService.createDisciplinaryRecordByTarget(req.body || {}, req.user);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

async function listRewardRecords(req, res, next) {
  try {
    const records = await soldierService.listRewardRecords(req.params.soldierId, req.query || {});
    res.json(records);
  } catch (error) {
    next(error);
  }
}

async function exportRewardRecordsCsv(req, res, next) {
  try {
    const csv = await soldierService.exportRewardRecordsCsv(req.params.soldierId, req.query || {}, req.user);
    const fileName = `reward-records-${req.params.soldierId}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
}

async function createRewardRecord(req, res, next) {
  try {
    const created = await soldierService.createRewardRecord(req.params.soldierId, req.body || {}, req.user);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

async function updateRewardRecord(req, res, next) {
  try {
    const updated = await soldierService.updateRewardRecord(
      req.params.soldierId,
      req.params.recordId,
      req.body || {},
      req.user
    );
    res.json(updated);
  } catch (error) {
    next(error);
  }
}

async function deleteRewardRecord(req, res, next) {
  try {
    await soldierService.removeRewardRecord(req.params.soldierId, req.params.recordId, req.user);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

async function listDisciplinaryRecords(req, res, next) {
  try {
    const records = await soldierService.listDisciplinaryRecords(req.params.soldierId, req.query || {});
    res.json(records);
  } catch (error) {
    next(error);
  }
}

async function exportDisciplinaryRecordsCsv(req, res, next) {
  try {
    const csv = await soldierService.exportDisciplinaryRecordsCsv(req.params.soldierId, req.query || {}, req.user);
    const fileName = `disciplinary-records-${req.params.soldierId}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
}

async function createDisciplinaryRecord(req, res, next) {
  try {
    const created = await soldierService.createDisciplinaryRecord(req.params.soldierId, req.body || {}, req.user);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

async function updateDisciplinaryRecord(req, res, next) {
  try {
    const updated = await soldierService.updateDisciplinaryRecord(
      req.params.soldierId,
      req.params.recordId,
      req.body || {},
      req.user
    );
    res.json(updated);
  } catch (error) {
    next(error);
  }
}

async function deleteDisciplinaryRecord(req, res, next) {
  try {
    await soldierService.removeDisciplinaryRecord(req.params.soldierId, req.params.recordId, req.user);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listSoldiers,
  getUnitHierarchy,
  getUnitsLookup,
  listMaintenanceTechnicians,
  recommendMaintenanceTechnician,
  seedSampleSoldiersBulk,
  createEquipmentManagerAssignment,
  listEquipmentManagerAssignments,
  updateEquipmentManagerAssignment,
  listEquipmentManagersForScope,
  getEquipmentManagerOverview,
  createSoldier,
  updateSoldier,
  deleteSoldier,
  getSoldierDetail,
  getMySoldierDetail,
  updateMySoldierDetail,
  sendBirthdayGreeting,
  assignTraining,
  addCertification,
  addTrainingHistory,
  search,
  removeCertification,
  removeSchedule,
  getRewardDisciplineLookups,
  previewRewardTargets,
  previewDisciplineTargets,
  listRewardRecordsByTarget,
  createRewardRecordByTarget,
  listDisciplinaryRecordsByTarget,
  createDisciplinaryRecordByTarget,
  listRewardRecords,
  exportRewardRecordsCsv,
  createRewardRecord,
  updateRewardRecord,
  deleteRewardRecord,
  listDisciplinaryRecords,
  exportDisciplinaryRecordsCsv,
  createDisciplinaryRecord,
  updateDisciplinaryRecord,
  deleteDisciplinaryRecord
};
