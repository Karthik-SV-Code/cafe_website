safeRun('ServicesPage', () => {
  function render() {
    CC_NAV.render('services');
    const s = CC_STORE.get();
    const root = document.getElementById('services-app');
    if (!root) return;
    const activeTable = s.draft.tableId || 'T1';
    const openReqs = (s.serviceRequests || []);

    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px">
        <div>
          <h1 style="margin:0;font-size:1.45rem">Table Services & Guest Quick-Actions</h1>
          <p style="margin:4px 0 0;color:var(--muted);font-size:0.9rem">Request assistance for your table or manage active guest requests in real time.</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <label style="font-size:0.82rem;font-weight:600;color:var(--muted)">Table:</label>
          <select id="srv-table-select" class="sort-select">
            ${s.tables.map(t => `<option value="${t.id}" ${activeTable === t.id ? 'selected' : ''}>${t.name} (${t.zone})</option>`).join('')}
          </select>
          <a href="menu.html" class="btn btn-sm btn-secondary">← Back to Menu</a>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-bottom:26px">
        <div class="card" style="display:flex;flex-direction:column;gap:12px">
          <h3 style="margin:0;font-size:1.05rem">🔔 Call Waiter</h3>
          <p style="margin:0;font-size:0.84rem;color:var(--muted)">Need help with the menu, bill, or a custom request?</p>
          <select id="waiter-reason" class="sort-select">
            <option value="General assistance">General assistance</option>
            <option value="Ready to order">Ready to order</option>
            <option value="Check / Bill please">Check / Bill please</option>
            <option value="Table cleaning">Table cleaning</option>
          </select>
          <button type="button" class="btn btn-primary" id="btn-call-waiter">Call Waiter</button>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:12px">
          <h3 style="margin:0;font-size:1.05rem">🍴 Request Cutlery</h3>
          <p style="margin:0;font-size:0.84rem;color:var(--muted)">Select what your table needs delivered.</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn btn-sm btn-secondary" data-cutlery="Standard cutlery">Standard</button>
            <button type="button" class="btn btn-sm btn-secondary" data-cutlery="Kids cutlery">Kids</button>
            <button type="button" class="btn btn-sm btn-secondary" data-cutlery="Extra napkins / tissues">Extra Napkins</button>
          </div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:12px">
          <h3 style="margin:0;font-size:1.05rem">💧 Water Refill</h3>
          <p style="margin:0;font-size:0.84rem;color:var(--muted)">Choose your preferred water temperature.</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn btn-sm btn-secondary" data-water="Still (Room temp)">Still</button>
            <button type="button" class="btn btn-sm btn-secondary" data-water="Warm water">Warm</button>
            <button type="button" class="btn btn-sm btn-secondary" data-water="Chilled water">Chilled</button>
          </div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:12px">
          <h3 style="margin:0;font-size:1.05rem">📶 Guest Wi-Fi Pass</h3>
          <p style="margin:0;font-size:0.84rem;color:var(--muted)">SSID: <strong>${CC_CONFIG.wifi.ssid}</strong></p>
          <button type="button" class="btn btn-secondary" id="btn-open-wifi">View Wi-Fi Pass & QR</button>
        </div>
      </div>

      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <h2 style="margin:0;font-size:1.1rem">Staff Service Queue (${openReqs.filter(r => r.status !== 'Done').length} open)</h2>
          ${openReqs.some(r => r.status === 'Done') ? `<button type="button" class="btn btn-sm btn-secondary" id="btn-clear-done-srv">Clear Completed</button>` : ''}
        </div>
        ${openReqs.length === 0
          ? `<div class="empty-state" style="padding:28px 12px"><h3>Queue is clear</h3><p>Guest requests from any table will appear here immediately.</p></div>`
          : `<div style="display:flex;flex-direction:column;gap:10px">
              ${openReqs.map(r => `
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:12px;border:1px solid var(--border);border-radius:10px;background:${r.status === 'Done' ? 'var(--surface-alt)' : 'var(--surface)'};opacity:${r.status === 'Done' ? '0.65' : '1'}">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <strong>${r.tableId}</strong>
                      <span class="badge ${r.status === 'Open' ? 'badge-danger' : r.status === 'Acknowledged' ? 'badge-warn' : 'badge-veg'}">${r.status}</span>
                      <span style="font-weight:700">${r.type}</span>
                    </div>
                    <div style="font-size:0.8rem;color:var(--muted);margin-top:2px">${r.detail} • ${CC_MONEY.formatDateTime(r.createdAt)}</div>
                  </div>
                  <div style="display:flex;gap:6px">
                    ${r.status === 'Open' ? `<button type="button" class="btn btn-sm btn-secondary" data-srv-ack="${r.id}">Acknowledge</button>` : ''}
                    ${r.status !== 'Done' ? `<button type="button" class="btn btn-sm btn-primary" data-srv-done="${r.id}">Mark Done</button>` : ''}
                  </div>
                </div>`).join('')}
            </div>`
        }
      </section>
    `;

    document.getElementById('srv-table-select')?.addEventListener('change', (e) => {
      CC_STORE.update(st => { st.draft.tableId = e.target.value; }, 'draft');
    });
    document.getElementById('btn-call-waiter')?.addEventListener('click', () => {
      const reason = document.getElementById('waiter-reason')?.value || 'General assistance';
      CC_SERVICES.submitRequest('Call Waiter', reason);
    });
    root.querySelectorAll('[data-cutlery]').forEach(b => b.onclick = () => CC_SERVICES.submitRequest('Cutlery Request', b.dataset.cutlery));
    root.querySelectorAll('[data-water]').forEach(b => b.onclick = () => CC_SERVICES.submitRequest('Water Refill', b.dataset.water));
    document.getElementById('btn-open-wifi')?.addEventListener('click', () => CC_SERVICES.openWifiModal());

    root.querySelectorAll('[data-srv-ack]').forEach(b => b.onclick = () => {
      CC_STORE.update(st => {
        const req = st.serviceRequests.find(x => x.id === b.dataset.srvAck);
        if (req) req.status = 'Acknowledged';
      }, 'srv-ack');
      CC_TOAST.show('Request acknowledged', 'info');
    });
    root.querySelectorAll('[data-srv-done]').forEach(b => b.onclick = () => {
      CC_STORE.update(st => {
        const req = st.serviceRequests.find(x => x.id === b.dataset.srvDone);
        if (req) req.status = 'Done';
      }, 'srv-done');
      CC_TOAST.show('Request marked done', 'success');
    });
    document.getElementById('btn-clear-done-srv')?.addEventListener('click', () => {
      CC_STORE.update(st => {
        st.serviceRequests = st.serviceRequests.filter(r => r.status !== 'Done');
      }, 'srv-clear');
    });
  }

  CC_STORE.subscribe(render);
  render();
});
