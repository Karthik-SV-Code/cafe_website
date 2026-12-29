window.CC_SERVICES = {
  submitRequest(type, detail) {
    const s = CC_STORE.get();
    const tableId = (s.draft && s.draft.tableId) || 'T1';
    const id = 'SRV-' + String(s.serviceSeq || 1).padStart(3, '0');
    CC_STORE.update(st => {
      st.serviceSeq = (st.serviceSeq || 1) + 1;
      st.serviceRequests.unshift({
        id,
        tableId,
        type,
        detail,
        status: 'Open',
        createdAt: new Date().toISOString()
      });
    }, 'service-request');
    CC_TOAST.show(`${type} sent for ${tableId} (${id})`, 'success');
    return id;
  },
  openWifiModal() {
    let el = document.getElementById('wifi-pass-modal');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wifi-pass-modal';
      el.className = 'modal-backdrop';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Guest Wi-Fi Pass');
      const w = CC_CONFIG.wifi;
      const qrPayload = `WIFI:T:WPA;S:${w.ssid};P:${w.password};;`;
      el.innerHTML = `
        <div class="modal-card" style="max-width:420px;text-align:center">
          <div class="modal-head">
            <h3 style="margin:0">Guest Wi-Fi Pass</h3>
            <button type="button" class="icon-btn" id="wifi-close-btn">✕</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;align-items:center">
            <div style="font-size:0.84rem;color:var(--muted)">${w.note}</div>
            <div style="padding:10px;border:1px dashed var(--border-strong);border-radius:12px;background:#fff">
              ${window.CC_QR ? CC_QR.renderSvg(qrPayload) : ''}
            </div>
            <div style="width:100%;text-align:left;background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:0.78rem;color:var(--muted);font-weight:600">Network (SSID)</span>
                <strong>${w.ssid}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <span style="font-size:0.78rem;color:var(--muted);font-weight:600">Password</span>
                <strong style="letter-spacing:0.03em">${w.password}</strong>
              </div>
            </div>
            <button type="button" class="btn btn-primary" style="width:100%" id="wifi-copy-btn">Copy Password</button>
          </div>
        </div>
      `;
      document.body.appendChild(el);
      el.addEventListener('click', (e) => { if (e.target === el) el.classList.remove('open'); });
      document.getElementById('wifi-close-btn').onclick = () => el.classList.remove('open');
      document.getElementById('wifi-copy-btn').onclick = async () => {
        try {
          await navigator.clipboard.writeText(CC_CONFIG.wifi.password);
          CC_TOAST.show('Wi-Fi password copied!', 'success');
        } catch (_) {
          CC_TOAST.show('Password: ' + CC_CONFIG.wifi.password, 'info');
        }
      };
    }
    el.classList.add('open');
  }
};
