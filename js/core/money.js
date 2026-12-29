window.CC_MONEY = {
  inr: new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  toPaise(rupees) { return Math.round(Number(rupees || 0) * 100); },
  format(paise) { return this.inr.format((Number(paise || 0)) / 100); },
  pctOf(paise, pct) { return Math.round((Number(paise || 0) * Number(pct || 0)) / 100); },
  roundToRupee(paise) {
    const rounded = Math.round(paise / 100) * 100;
    return { roundedPaise: rounded, roundOffPaise: rounded - paise };
  },
  invoiceId(seq) {
    const d = new Date();
    const ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    return 'CC-' + ymd + '-' + String(seq).padStart(4, '0');
  },
  formatDateTime(iso) {
    try { return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }); }
    catch (_) { return iso; }
  }
};
