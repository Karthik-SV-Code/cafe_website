(function () {
  function showFallback(msg) {
    try {
      if (document.getElementById('cc-error-banner')) return;
      const bar = document.createElement('div');
      bar.id = 'cc-error-banner';
      bar.className = 'error-banner no-print';
      bar.innerHTML = '<span>Safe Mode Alert: ' + String(msg).slice(0, 140) + '</span>' +
        '<button class="btn btn-sm btn-secondary" onclick="this.parentElement.remove()">Dismiss</button>';
      document.body.prepend(bar);
    } catch (_) {}
  }
  window.addEventListener('error', (e) => showFallback(e.message || 'Unexpected error'));
  window.addEventListener('unhandledrejection', (e) => showFallback((e.reason && e.reason.message) || 'Async error'));
  window.safeRun = function (name, fn) {
    try { return fn(); } catch (err) { console.error('[CafeCorner:' + name + ']', err); showFallback(name + ' failed safely'); return null; }
  };
})();
