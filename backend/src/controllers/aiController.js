const aiService = require('../services/aiService');
const equipmentService = require('../services/equipmentService');

async function listFitness(req, res, next) {
  try {
    const data = await aiService.listFitnessRecords();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function createBmiRecord(req, res, next) {
  try {
    const result = await aiService.createBmiRecord(req.body || {}, { actor: req.user || null });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function listWorkflowActions(req, res, next) {
  try {
    const result = await aiService.listAiWorkflowActions(req.query || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function createWorkflowAction(req, res, next) {
  try {
    const result = await aiService.createAiWorkflowAction(req.body || {}, req.user || null);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function upsertDemandCoordinationActions(req, res, next) {
  try {
    const result = await aiService.upsertDemandCoordinationActions(req.body || {}, req.user || null);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function updateWorkflowAction(req, res, next) {
  try {
    const result = await aiService.updateAiWorkflowAction(req.params.id, req.body || {}, req.user || null);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function createStockWorkflow(req, res, next) {
  try {
    const result = await aiService.createStockWorkflow(req.body || {}, req.user || null);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function listStockWorkflows(req, res, next) {
  try {
    const result = await aiService.listStockWorkflows(req.query || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function updateStockWorkflowStatus(req, res, next) {
  try {
    const result = await aiService.updateStockWorkflowStatus(req.params.id, req.body || {}, req.user || null);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function recomputeStockReplacement(req, res, next) {
  try {
    const result = await aiService.recomputeStockReplacementIntelligence(req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function listDecisionEvents(req, res, next) {
  try {
    const result = await aiService.listAiDecisionEvents(req.query || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function createDecisionEvent(req, res, next) {
  try {
    const result = await aiService.createAiDecisionEvent(req.body || {}, req.user || null);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function decisionTimeline(req, res, next) {
  try {
    const result = await aiService.listAiDecisionTimeline(req.query || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function bmiTimeline(req, res, next) {
  try {
    const result = await aiService.bmiTimelineAnalytics(req.query || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function maintenancePredict(req, res, next) {
  try {
    const result = await aiService.maintenanceForecast(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function forecastUsage(req, res, next) {
  try {
    const result = await aiService.forecastUsage(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function recommendEquipmentAllocation(req, res, next) {
  try {
    const result = await aiService.recommendEquipmentAllocation(req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function equipmentUsageAnalysis(req, res, next) {
  try {
    const result = await aiService.analyzeEquipmentUsage();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function equipmentResourceOptimization(req, res, next) {
  try {
    const result = await aiService.optimizeEquipmentResources();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function replacementRecommendation(req, res, next) {
  try {
    const result = await aiService.replacementRecommendation(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function aiExplain(req, res, next) {
  try {
    const result = await aiService.aiExplain(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function listPredictions(req, res, next) {
  try {
    const data = await aiService.listPredictions(req.query);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function updatePredictionStatus(req, res, next) {
  try {
    const result = await aiService.updatePredictionStatus(req.params.id, req.body.status);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function deletePrediction(req, res, next) {
  try {
    await aiService.deletePrediction(req.params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function predictionStats(req, res, next) {
  try {
    const data = await aiService.predictionStats();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function overview(req, res, next) {
  try {
    const data = await aiService.intelligenceDashboard();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function equipmentForecastDashboard(req, res, next) {
  try {
    const data = await aiService.equipmentForecastFromDatabase();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function equipmentForecastAnalyze(req, res, next) {
  try {
    const source = req.body?.source || 'database';
    const options = {
      demand_period: req.body?.demand_period,
      demand_group_by: req.body?.demand_group_by,
      equipment_category: req.body?.equipment_category
    };
    let data;
    if (source === 'csv') {
      data = await aiService.equipmentForecastFromCsv(req.body?.csv_data || '', options);
    } else {
      data = await aiService.equipmentForecastFromDatabase(options);
    }
    res.json({ source, ...data });
  } catch (error) {
    next(error);
  }
}

async function autoMaintenanceSchedules(req, res, next) {
  try {
    const data = await aiService.listAutoMaintenanceSchedules();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function createAutoMaintenanceSchedules(req, res, next) {
  try {
    const suggestionPayload = await aiService.listAutoMaintenanceSchedules();
    const suggestions = Array.isArray(suggestionPayload?.suggestions) ? suggestionPayload.suggestions : [];
    const maxItems = Number(req.body?.max_items || 20);
    const selected = suggestions.slice(0, Number.isFinite(maxItems) && maxItems > 0 ? maxItems : 20);
    const overrideRows = Array.isArray(req.body?.overrides)
      ? req.body.overrides
      : (req.body?.overrides && typeof req.body.overrides === 'object'
        ? Object.entries(req.body.overrides).map(([equipment_id, value]) => ({ equipment_id, ...(value || {}) }))
        : []);
    const overridesByEquipment = overrideRows.reduce((acc, row) => {
      const equipmentId = String(row?.equipment_id || '').trim();
      if (!equipmentId) return acc;
      acc[equipmentId] = {
        technician_id: String(row?.technician_id || '').trim(),
        technician: String(row?.technician || '').trim(),
        recommended_technician_id: String(row?.recommended_technician_id || '').trim(),
        recommended_technician: String(row?.recommended_technician || '').trim(),
        recommended_team: String(row?.recommended_team || '').trim()
      };
      return acc;
    }, {});

    const created = [];
    const skipped = [];

    for (const item of selected) {
      const override = overridesByEquipment[item.equipment_id] || {};
      const effectiveTechnician = override.technician || item.recommended_technician || null;
      const effectiveRecommendedTechnician = override.recommended_technician || effectiveTechnician || null;
      const scheduleData = {
        equipment_id: item.equipment_id,
        scheduled_date: item.suggested_date,
        maintenance_type: item.maintenance_type,
        priority: item.priority,
        technician_id: override.technician_id || item.recommended_technician_id || null,
        technician: effectiveTechnician,
        recommended_technician_id: override.recommended_technician_id || item.recommended_technician_id || null,
        recommended_technician: effectiveRecommendedTechnician,
        recommended_team: override.recommended_team || item.recommended_team || null,
        assignment_status: item.assignment_status || null,
        assignment_status_label: item.assignment_status_label || null,
        assignment_source: override.technician || override.recommended_technician ? 'manual_override' : (item.assignment_source || null),
        note: item.reason,
        source: 'ai-auto'
      };

      const result = await equipmentService.createMaintenanceSchedule(
        scheduleData,
        req.user || null,
        { skipDuplicate: true, duplicateWindowDays: 3 }
      );

      if (result?.skipped) {
        skipped.push({
          equipment_id: item.equipment_id,
          equipment_name: item.equipment_name,
          scheduled_date: item.suggested_date,
          reason: result.reason || 'Bỏ qua do lịch trùng'
        });
      } else {
        created.push(result?.schedule || null);
      }
    }

    res.status(201).json({
      message: `Đã xử lý ${selected.length} gợi ý tạo lịch tự động`,
      data: {
        selected_count: selected.length,
        created_count: created.length,
        skipped_count: skipped.length,
        created,
        skipped
      }
    });
  } catch (error) {
    next(error);
  }
}

async function intelligenceDashboard(req, res, next) {
  try {
    const data = await aiService.intelligenceDashboard();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function commandDashboard(req, res, next) {
  try {
    const data = await aiService.commandAiDashboard();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function equipmentModelDashboard(req, res, next) {
  try {
    const data = await aiService.equipmentModelDashboard();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

// Lightweight AI endpoints (rule-based, in-process)
async function aiForecast(req, res, next) {
  try {
    const result = await aiService.forecastDemandRealtime(req.body || req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function aiInventory(req, res, next) {
  try {
    const result = await aiService.inventoryForecastRealtime(req.body || req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function aiReplacement(req, res, next) {
  try {
    const result = await aiService.replacementRealtime(req.body || req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function aiMaintenance(req, res, next) {
  try {
    const result = await aiService.maintenanceForecast(req.body || req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function createPredictionRunHistory(req, res, next) {
  try {
    const data = await aiService.createPredictionRunHistory(req.body || {});
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

async function listPredictionRunHistory(req, res, next) {
  try {
    const data = await aiService.listPredictionRunHistory(req.query || {});
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function clearPredictionRunHistory(req, res, next) {
  try {
    const data = await aiService.clearPredictionRunHistory();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listFitness,
  createBmiRecord,
  bmiTimeline,
  listWorkflowActions,
  createWorkflowAction,
  upsertDemandCoordinationActions,
  updateWorkflowAction,
  createStockWorkflow,
  listStockWorkflows,
  updateStockWorkflowStatus,
  recomputeStockReplacement,
  listDecisionEvents,
  createDecisionEvent,
  decisionTimeline,
  maintenancePredict,
  recommendEquipmentAllocation,
  equipmentUsageAnalysis,
  equipmentResourceOptimization,
  listPredictions,
  updatePredictionStatus,
  deletePrediction,
  predictionStats,
  overview,
  equipmentForecastDashboard,
  equipmentForecastAnalyze,
  autoMaintenanceSchedules,
  createAutoMaintenanceSchedules,
  intelligenceDashboard,
  commandDashboard,
  equipmentModelDashboard,
  aiForecast,
  aiMaintenance,
  aiInventory,
  aiReplacement,
  createPredictionRunHistory,
  listPredictionRunHistory,
  clearPredictionRunHistory,
  forecastUsage,
  replacementRecommendation,
  aiExplain
};
