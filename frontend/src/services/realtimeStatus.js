// Small helper to reflect realtime connection status on document.body
if (typeof window !== 'undefined') {
  const setStatus = (s) => {
    try {
      document.body.setAttribute('data-realtime-status', s || 'disconnected');
    } catch (e) {}
  };

  window.addEventListener('realtime:status', (e) => {
    const s = e?.detail?.status || 'disconnected';
    setStatus(s);
  });

  // initial state
  setStatus('disconnected');
}

export default {};
