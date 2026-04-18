// Polling fallback manager: starts polling when realtime is not connected
const tasks = new Map(); // key -> {fn, interval}
const timers = new Map(); // key -> timerId
let status = 'disconnected';

function applyStatus(newStatus) {
  status = newStatus || status;
  for (const [key, task] of tasks.entries()) {
    const hasTimer = timers.has(key);
    if (status === 'connected') {
      if (hasTimer) {
        clearInterval(timers.get(key));
        timers.delete(key);
      }
    } else {
      if (!hasTimer) {
        const id = setInterval(task.fn, task.interval);
        timers.set(key, id);
      }
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('realtime:status', (e) => {
    const s = e?.detail?.status || 'disconnected';
    applyStatus(s);
  });
}

function start(key, fn, intervalMs) {
  if (!key || typeof fn !== 'function' || !intervalMs) return;
  tasks.set(key, { fn, interval: Number(intervalMs) });
  if (status !== 'connected' && !timers.has(key)) {
    const id = setInterval(fn, intervalMs);
    timers.set(key, id);
  }
}

function stop(key) {
  tasks.delete(key);
  if (timers.has(key)) {
    clearInterval(timers.get(key));
    timers.delete(key);
  }
}

export default { start, stop };
