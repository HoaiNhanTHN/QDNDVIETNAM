require('dotenv').config();
const prisma = require('./config/db');
const app = require('./app');
const http = require('http');
const realtime = require('./realtime');
const { startTrainingAiScheduler, stopTrainingAiScheduler } = require('./services/trainingAiScheduler');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();
    // Prisma middleware: emit realtime events after write operations
    try {
      prisma.$use(async (params, next) => {
        const writeActions = new Set(['create', 'update', 'delete', 'upsert', 'createMany', 'updateMany', 'deleteMany']);
        const result = await next(params);
        try {
          if (!params.model) return result;
          if (!writeActions.has(params.action)) return result;

          const realtimeModule = require('./realtime');
          if (!realtimeModule || typeof realtimeModule.emit !== 'function') return result;

          // derive entity and action
          const model = params.model; // e.g., RewardRecord
          const actionMap = { create: 'created', update: 'updated', delete: 'deleted', upsert: 'upserted', createMany: 'created', updateMany: 'updated', deleteMany: 'deleted' };
          const mappedAction = actionMap[params.action] || params.action;

          // domain.entity mapping helper
          const toDomain = (m) => {
            // common manual mappings
            const map = {
              RewardRecord: 'soldier.reward.record',
              DisciplinaryRecord: 'soldier.discipline.record',
              PayrollRecord: 'payroll.record',
              PayrollAdjustment: 'payroll.adjustment',
              CalendarEvent: 'calendar.event',
              DutySchedule: 'duty.schedule',
              Equipment: 'equipment.item',
              EquipmentMovement: 'equipment.movement',
              EquipmentMaintenanceSchedule: 'equipment.maintenance.schedule',
              EquipmentInventory: 'equipment.inventory',
              TrainingAssignment: 'training.assignment',
              TrainingProgram: 'training.program',
              TrainingSession: 'training.session',
              TrainingResult: 'training.result',
              PersonnelRequest: 'personnel.request',
              SupportNotification: 'support.notification',
              AiPrediction: 'ai.prediction',
              AiWorkflowAction: 'ai.workflow.action',
              ReportDataset: 'report.dataset',
              User: 'system.user',
              Soldier: 'soldier.profile'
            };
            return map[m] || m.replace(/([A-Z])/g, '.$1').toLowerCase().replace(/^\./, '');
          };

          const domain = toDomain(model);

          // determine entity id
          let entity_id = null;
          const pickId = (obj) => {
            if (!obj || typeof obj !== 'object') return null;
            const keys = Object.keys(obj);
            for (const k of keys) {
              if (k.endsWith('_id') || k.endsWith('Id') || k === 'id' || k.endsWith('_id')) return obj[k];
            }
            // fallback common fields
            if (obj[model.toLowerCase() + '_id']) return obj[model.toLowerCase() + '_id'];
            return null;
          };
          entity_id = pickId(result) || pickId(params.args && params.args.where) || pickId(params.args && params.args.data) || null;

          // derive scope
          let scope = null;
          if (result && (result.unit_id || result.unit || result.managing_unit || result.target_unit)) {
            const rawScope = result.unit_id || result.unit || result.managing_unit || result.target_unit;
            scope = `unit:${String(rawScope)}`;
          } else if (params.args && params.args.data && (params.args.data.unit_id || params.args.data.unit)) {
            const rawScope = params.args.data.unit_id || params.args.data.unit;
            scope = `unit:${String(rawScope)}`;
          } else if (result && result.soldier_id) {
            scope = `user:${String(result.soldier_id)}`;
          }

          // changed fields for updates
          const changed_fields = params.args && params.args.data ? Object.keys(params.args.data) : [];

          const ev = realtimeModule.buildEvent({
            event_type: `${domain}.${mappedAction}`,
            entity: domain.split('.').slice(-1)[0],
            entity_id: entity_id || null,
            changed_fields,
            actor_id: (params.args && params.args.data && (params.args.data.updated_by || params.args.data.created_by)) || null,
            scope: scope || null,
            payload: { result }
          });

          // emit non-blocking
          try { realtimeModule.emit(ev); } catch (e) {}
        } catch (e) {
          // swallow middleware emit errors to avoid breaking DB ops
        }
        return result;
      });
    } catch (e) {
      console.warn('Prisma realtime middleware failed to register', e?.message || e);
    }
    const server = http.createServer(app);
    server.listen(PORT, () => {
      console.log(`Defense Management API đang chạy tại cổng ${PORT}`);
      const schedulerStatus = startTrainingAiScheduler();
      if (schedulerStatus.enabled) {
        console.log(`[training-ai-scheduler] Enabled (intervalMs=${schedulerStatus.intervalMs})`);
      } else {
        console.log(`[training-ai-scheduler] Disabled (${schedulerStatus.message})`);
      }
    });

    // init realtime gateway
    try {
      realtime.init(server);
      console.log('Realtime gateway initialized at /realtime');
    } catch (e) {
      console.warn('Realtime gateway failed to initialize', e?.message || e);
    }
  } catch (error) {
    console.error('Không thể kết nối PostgreSQL', error);
    process.exit(1);
  }
}

startServer();

process.on('SIGINT', async () => {
  stopTrainingAiScheduler();
  await prisma.$disconnect();
  process.exit(0);
});
