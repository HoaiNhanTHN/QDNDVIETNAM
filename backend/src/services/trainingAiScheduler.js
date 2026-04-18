const trainingService = require('./trainingService');

let schedulerHandle = null;

function currentPeriod() {
  return new Date().toISOString().slice(0, 7);
}

async function runTrainingAiCycle() {
  try {
    const period = currentPeriod();
    await trainingService.trainTrainingAiModels({ period });
    await trainingService.evaluateTrainingAiModels({ period });
    // eslint-disable-next-line no-console
    console.log(`[training-ai-scheduler] Completed cycle for period ${period}`);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[training-ai-scheduler] Cycle failed:', error?.message || error);
  }
}

function parseIntervalMs(rawValue) {
  const value = Number(rawValue);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.max(60_000, value * 60_000);
}

function startTrainingAiScheduler() {
  const enabled = String(process.env.TRAINING_AI_AUTO_ENABLED || 'false').toLowerCase() === 'true';
  if (!enabled) {
    return { enabled: false, message: 'TRAINING_AI_AUTO_ENABLED=false' };
  }

  const intervalMs = parseIntervalMs(process.env.TRAINING_AI_AUTO_INTERVAL_MINUTES || 10080); // default: weekly
  if (!intervalMs) {
    return { enabled: false, message: 'Invalid TRAINING_AI_AUTO_INTERVAL_MINUTES' };
  }

  if (schedulerHandle) {
    clearInterval(schedulerHandle);
    schedulerHandle = null;
  }

  runTrainingAiCycle().catch(() => null);
  schedulerHandle = setInterval(() => {
    runTrainingAiCycle().catch(() => null);
  }, intervalMs);

  return { enabled: true, intervalMs };
}

function stopTrainingAiScheduler() {
  if (schedulerHandle) {
    clearInterval(schedulerHandle);
    schedulerHandle = null;
  }
}

module.exports = {
  startTrainingAiScheduler,
  stopTrainingAiScheduler
};
