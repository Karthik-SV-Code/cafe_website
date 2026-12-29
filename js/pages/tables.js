safeRun('TablesPage', () => {
  function elapsed(iso) {
    if (!iso) return '';
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    return mins + 'm';
  }

  function render() {
    CC_NAV.render('tables');
    const s = CC_STORE.get();
    const wrap = document.getElementById('tables-app');
    if (!wrap) return;
    const zones = [...new Set(s.tables.map(t => t.zone))];

    wrap.innerHTML = zones.map(z => `
      <section class="zone-section">
        <h2 class="zone-title">${z}</h2>
        <div class="tables-grid">
          ${s.tables.filter(t => t.zone === z).map(t => `
            <div class="table-card ${t.status}">
              <div class="table-top">
                <span class="table-name">${t.name}</span>
                <span class="badge">${t.capacity} Seats</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:700">
                <span style="text-transform:capitalize">${t.status.replace('-', ' ')}</span>
                <span>${t.occupiedAt ? '⏱ ' + elapsed(t.occupiedAt) : ''}</span>
              </div>
              <div class="table-actions">
                <a class="btn btn-sm btn-primary" href="menu.html?table=${t.id}">Order</a>
                ${t.currentOrderId ? `<a class="btn btn-sm btn-secondary" href="billing.html?invoice=${t.currentOrderId}">Bill</a>` : ''}
                <button class="btn btn-sm btn-secondary" data-cycle="${t.id}">Cycle Status</button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `).join('');

    const order = ['available', 'occupied', 'bill-requested', 'cleaning'];
    wrap.querySelectorAll('[data-cycle]').forEach(btn => {
      btn.onclick = () => CC_STORE.update(st => {
        const tbl = st.tables.find(x => x.id === btn.dataset.cycle);
        if (!tbl) return;
        const next = order[(order.indexOf(tbl.status) + 1) % order.length];
        tbl.status = next;
        if (next === 'available') { tbl.occupiedAt = null; tbl.currentOrderId = null; }
        if (next === 'occupied' && !tbl.occupiedAt) tbl.occupiedAt = new Date().toISOString();
      }, 'table-status');
    });
  }

  CC_STORE.subscribe(render);
  render();
  setInterval(render, 30000);
});
