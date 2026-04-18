const equipmentService = require('../services/equipmentService');

async function listEquipment(req, res, next) {
  try {
    const data = await equipmentService.listEquipment(req.query);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function getEquipment(req, res, next) {
  try {
    const data = await equipmentService.getEquipmentById(req.params.equipmentId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function createEquipment(req, res, next) {
  try {
    const equipment = await equipmentService.createEquipment(req.body, req.user);
    res.status(201).json(equipment);
  } catch (error) {
    next(error);
  }
}

async function updateEquipment(req, res, next) {
  try {
    const equipment = await equipmentService.updateEquipment(req.params.equipmentId, req.body, req.user);
    res.json(equipment);
  } catch (error) {
    next(error);
  }
}

async function deleteEquipment(req, res, next) {
  try {
    await equipmentService.deleteEquipment(req.params.equipmentId, req.user);
    res.json({ message: 'Đã xóa trang bị thành công' });
  } catch (error) {
    next(error);
  }
}

async function deleteAllEquipment(req, res, next) {
  try {
    const result = await equipmentService.deleteAllEquipment(req.user);
    res.json({
      message: 'Đã xóa toàn bộ trang bị trong kho',
      ...result
    });
  } catch (error) {
    next(error);
  }
}

async function seedBulkSampleEquipment(req, res, next) {
  try {
    const result = await equipmentService.seedSampleEquipmentBulk(req.body || {}, req.user || null);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function maintenanceHistory(req, res, next) {
  try {
    const data = await equipmentService.getMaintenanceHistory(req.params.equipmentId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function recordMaintenance(req, res, next) {
  try {
    const record = await equipmentService.recordMaintenance(req.params.equipmentId, req.body, req.user);
    res.status(201).json(record);
  } catch (error) {
    next(error);
  }
}

async function getMaintenanceSchedules(req, res, next) {
  try {
    const data = await equipmentService.listMaintenanceSchedules(req.query || {});
    res.json({
      message: 'Lấy danh sách lịch bảo dưỡng thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function getMaintenanceHistoryList(req, res, next) {
  try {
    const data = await equipmentService.listMaintenanceHistoryRecords(req.query || {});
    res.json({
      message: 'Lấy lịch sử bảo dưỡng thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function getMaintenanceHistoryRecords(req, res, next) {
  try {
    const data = await equipmentService.listMaintenanceHistoryRecords(req.query || {});
    res.json({
      message: 'Lấy lịch sử bảo dưỡng thực tế thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function getMaintenanceHistoryRecordDetail(req, res, next) {
  try {
    const data = await equipmentService.getMaintenanceHistoryRecordDetail(req.params.historyId);
    res.json({
      message: 'Lấy chi tiết lịch sử bảo dưỡng thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function getUsageHistoryRecords(req, res, next) {
  try {
    const data = await equipmentService.listUsageHistoryRecords(req.query || {});
    res.json({
      message: 'Lấy lịch sử sử dụng thực tế thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function getTrainingUsageHistoryRecords(req, res, next) {
  try {
    const data = await equipmentService.listUsageHistoryRecords(req.query || {});
    res.json({
      message: 'Lấy lịch sử sử dụng từ module huấn luyện thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function getUsageHistoryRecordDetail(req, res, next) {
  try {
    const data = await equipmentService.getUsageHistoryRecordDetail(req.params.historyId);
    res.json({
      message: 'Lấy chi tiết lịch sử sử dụng thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function getMovementHistoryRecords(req, res, next) {
  try {
    const data = await equipmentService.listMovementHistoryRecords(req.query || {});
    res.json({
      message: 'Lấy lịch sử di chuyển thực tế thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function createMovementOrder(req, res, next) {
  try {
    const data = await equipmentService.createMovementOrder(req.body || {}, req.user || null);
    res.status(201).json({
      message: 'Tạo phiếu điều chuyển thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function updateMovementOrderStatus(req, res, next) {
  try {
    const data = await equipmentService.updateMovementOrderStatus(req.params.movementId, req.body || {}, req.user || null);
    res.json({
      message: 'Cập nhật trạng thái điều chuyển thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function deleteMovementOrder(req, res, next) {
  try {
    const data = await equipmentService.deleteMovementOrder(req.params.movementId, req.user || null);
    res.json({
      message: 'Xóa phiếu điều chuyển thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function softDeleteMaintenanceHistoryRecord(req, res, next) {
  try {
    const data = await equipmentService.softDeleteMaintenanceHistoryRecord(req.params.historyId, req.body || {}, req.user || null);
    res.json({
      message: 'Xóa mềm lịch sử bảo dưỡng thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function deleteUsageHistoryRecord(req, res, next) {
  try {
    const data = await equipmentService.deleteUsageHistoryRecord(req.params.historyId, req.user || null);
    res.json({
      message: 'Xóa lịch sử sử dụng thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function createMaintenanceScheduleItem(req, res, next) {
  try {
    const result = await equipmentService.createMaintenanceSchedule(req.body || {}, req.user || null);
    if (result?.skipped) {
      return res.status(200).json({
        message: result.reason || 'Bỏ qua tạo lịch do trùng',
        data: result
      });
    }
    return res.status(201).json({
      message: 'Tạo lịch bảo dưỡng thành công',
      data: result?.schedule || null
    });
  } catch (error) {
    next(error);
  }
}

async function updateMaintenanceScheduleItemStatus(req, res, next) {
  try {
    const data = await equipmentService.updateMaintenanceScheduleStatus(req.params.id, req.body || {}, req.user || null);
    res.json({
      message: 'Cập nhật trạng thái lịch bảo dưỡng thành công',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function addUsageHistory(req, res, next) {
  try {
    const data = await equipmentService.addUsageHistory(req.params.equipmentId, req.body, req.user);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

async function usageHistory(req, res, next) {
  try {
    const data = await equipmentService.getUsageHistory(req.params.equipmentId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function getInventory(req, res, next) {
  try {
    const data = await equipmentService.getInventoryByEquipment(req.params.equipmentId);
    res.json(data || null);
  } catch (error) {
    next(error);
  }
}

async function listStockTransactions(req, res, next) {
  try {
    const data = await equipmentService.listStockTransactions(req.params.equipmentId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function addStockTransaction(req, res, next) {
  try {
    const data = await equipmentService.addStockTransaction(req.params.equipmentId, req.body, req.user);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

async function summarize(req, res, next) {
  try {
    const summary = await equipmentService.summarizeEquipment();
    res.json(summary);
  } catch (error) {
    next(error);
  }
}

async function generateSerial(req, res, next) {
  try {
    const { category, managing_unit, allocation_year } = req.body;
    if (!category) {
      return res.status(400).json({ error: 'Cần cung cấp loại trang bị (category)' });
    }
    const serial = await equipmentService.generateSerialNumber(category, managing_unit, allocation_year);
    res.json({ serial_number: serial });
  } catch (error) {
    next(error);
  }
}

async function getLookups(req, res, next) {
  try {
    res.json({
      category_codes: equipmentService.CATEGORY_CODE_MAP,
      unit_codes: equipmentService.UNIT_CODE_MAP
    });
  } catch (error) {
    next(error);
  }
}

async function getEligibleManagers(req, res, next) {
  try {
    const data = await equipmentService.listEligibleEquipmentManagers(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function exportCsv(req, res, next) {
  try {
    const csv = await equipmentService.exportEquipmentCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="equipment-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listEquipment,
  getEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  deleteAllEquipment,
  seedBulkSampleEquipment,
  maintenanceHistory,
  recordMaintenance,
  getMaintenanceSchedules,
  getMaintenanceHistoryList,
  getMaintenanceHistoryRecords,
  getMaintenanceHistoryRecordDetail,
  softDeleteMaintenanceHistoryRecord,
  deleteUsageHistoryRecord,
  getUsageHistoryRecords,
  getTrainingUsageHistoryRecords,
  getUsageHistoryRecordDetail,
  getMovementHistoryRecords,
  createMovementOrder,
  updateMovementOrderStatus,
  deleteMovementOrder,
  createMaintenanceScheduleItem,
  updateMaintenanceScheduleItemStatus,
  addUsageHistory,
  usageHistory,
  getInventory,
  listStockTransactions,
  addStockTransaction,
  summarize,
  generateSerial,
  getEligibleManagers,
  getLookups,
  exportCsv
};
