const { AsyncLocalStorage } = require('async_hooks');

const traceStore = new AsyncLocalStorage();

function runWithTrace(context, callback) {
  return traceStore.run(context, callback);
}

function getTraceContext() {
  return traceStore.getStore();
}

module.exports = {
  runWithTrace,
  getTraceContext
};
