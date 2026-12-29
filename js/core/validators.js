window.CC_VALIDATE = {
  phone(val) {
    if (!val || !val.trim()) return true;
    return /^[6-9]\d{9}$/.test(val.trim());
  },
  gstin(val) {
    if (!val || !val.trim()) return true;
    return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(val.trim().toUpperCase());
  },
  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
};
