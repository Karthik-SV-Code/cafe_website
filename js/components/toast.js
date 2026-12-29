window.CC_TOAST = {
  show(message, type = 'info') {
    try {
      let stack = document.getElementById('toast-stack');
      if (!stack) {
        stack = document.createElement('div');
        stack.id = 'toast-stack';
        stack.className = 'toast-stack no-print';
        stack.setAttribute('aria-live', 'polite');
        document.body.appendChild(stack);
      }
      const el = document.createElement('div');
      el.className = 'toast ' + type;
      el.textContent = message;
      stack.appendChild(el);
      setTimeout(() => { el.remove(); }, 3200);
    } catch (_) {}
  }
};
