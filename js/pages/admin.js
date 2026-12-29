safeRun('AdminPage', () => {
  function exportCsv(orders) {
    const rows = [['InvoiceID', 'Date', 'Mode', 'PayMode', 'Status', 'SubtotalINR', 'GSTINR', 'GrandTotalINR']];
    orders.forEach(o => rows.push([o.id, o.createdAt, o.draft.mode, o.payMode, o.status, (o.totals.subtotalPaise/100).toFixed(2), (o.totals.gstPaise/100).toFixed(2), (o.totals.grandTotalPaise/100).toFixed(2)]));
    const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cafe-corner-sales.csv';
    a.click();
  }

  function render() {
    CC_NAV.render('admin');
    const s = CC_STORE.get();
    const wrap = document.getElementById('admin-app');
    if (!wrap) return;

    const rev = s.orders.reduce((sum, o) => sum + o.totals.grandTotalPaise, 0);
    const gst = s.orders.reduce((sum, o) => sum + o.totals.gstPaise, 0);
    const aov = s.orders.length ? Math.round(rev / s.orders.length) : 0;
    const byMode = ['dine-in', 'takeaway', 'delivery'].map(m => ({ label: m, count: s.orders.filter(o => o.draft.mode === m).length }));
    const maxMode = Math.max(1, ...byMode.map(x => x.count));

    wrap.innerHTML = `
      <div class="kpi-grid">
        <div class="card kpi-card"><span class="kpi-label">Total Revenue</span><span class="kpi-value">${CC_MONEY.format(rev)}</span></div>
        <div class="card kpi-card"><span class="kpi-label">GST Collected</span><span class="kpi-value">${CC_MONEY.format(gst)}</span></div>
        <div class="card kpi-card"><span class="kpi-label">Orders Count</span><span class="kpi-value">${s.orders.length}</span></div>
        <div class="card kpi-card"><span class="kpi-label">Avg Order Value</span><span class="kpi-value">${CC_MONEY.format(aov)}</span></div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <h3 style="margin:0 0 12px;font-size:1rem">Orders by Mode</h3>
          ${byMode.map(m => `
            <div class="bar-row">
              <span class="bar-label" style="text-transform:capitalize">${m.label}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${(m.count / maxMode) * 100}%"></div></div>
              <strong>${m.count}</strong>
            </div>`).join('')}
        </div>
        <div class="card" style="display:flex;flex-direction:column;gap:10px">
          <h3 style="margin:0;font-size:1rem">Tax & Data Controls</h3>
          <div class="form-row">
            <label class="field">GST %
              <select id="admin-gst">
                <option value="5" ${s.settings.gstPct == 5 ? 'selected' : ''}>5% (Standard)</option>
                <option value="12" ${s.settings.gstPct == 12 ? 'selected' : ''}>12%</option>
                <option value="18" ${s.settings.gstPct == 18 ? 'selected' : ''}>18%</option>
              </select>
            </label>
            <label class="field">Packaging (₹)
              <input id="admin-pack" type="number" value="${s.settings.packagingFeePaise / 100}" />
            </label>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button class="btn btn-sm btn-primary" id="export-csv-btn">Export Sales CSV</button>
            <button class="btn btn-sm btn-danger" id="reset-demo-btn">Reset Demo Data</button>
          </div>
        </div>
      </div>

      <div class="card admin-table-wrap">
        <h3 style="margin:0 0 12px;font-size:1rem">Live Inventory (100% Pure Veg Menu)</h3>
        <table class="admin-table">
          <thead><tr><th>Item</th><th>Category</th><th>Price (₹)</th><th>Availability</th></tr></thead>
          <tbody>
            ${s.menu.map(m => `
              <tr>
                <td><span class="veg-mark" style="margin-right:6px;vertical-align:middle"></span><strong>${m.name}</strong></td>
                <td>${m.category}</td>
                <td><input type="number" value="${m.pricePaise / 100}" style="width:90px;padding:4px" data-price="${m.id}" /></td>
                <td><button class="btn btn-sm ${m.inStock ? 'btn-secondary' : 'btn-danger'}" data-toggle="${m.id}">${m.inStock ? 'In Stock' : 'Sold Out'}</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('admin-gst')?.addEventListener('change', e => CC_STORE.update(st => { st.settings.gstPct = Number(e.target.value); }, 'cfg'));
    document.getElementById('admin-pack')?.addEventListener('change', e => CC_STORE.update(st => { st.settings.packagingFeePaise = CC_MONEY.toPaise(e.target.value); }, 'cfg'));
    document.getElementById('export-csv-btn')?.addEventListener('click', () => exportCsv(s.orders));
    document.getElementById('reset-demo-btn')?.addEventListener('click', () => {
      if (confirm('Reset all orders, tables, and menu to defaults?')) CC_STORE.reset();
    });
    wrap.querySelectorAll('[data-toggle]').forEach(btn => btn.onclick = () => CC_STORE.update(st => {
      const m = st.menu.find(x => x.id === btn.dataset.toggle);
      if (m) m.inStock = !m.inStock;
    }, 'stock'));
    wrap.querySelectorAll('[data-price]').forEach(inp => inp.onchange = () => CC_STORE.update(st => {
      const m = st.menu.find(x => x.id === inp.dataset.price);
      if (m) m.pricePaise = CC_MONEY.toPaise(inp.value);
    }, 'price'));

    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      const st = CC_STORE.get();
      const rows = [['Invoice', 'Date', 'Mode', 'Table', 'Payment', 'Status', 'Total_INR']];
      (st.orders || []).forEach(o => {
        rows.push([
          o.id,
          o.createdAt,
          o.draft?.mode || '',
          o.draft?.tableId || '',
          o.payMode || '',
          o.payStatus || '',
          ((o.totals?.grandTotalPaise || 0) / 100).toFixed(2)
        ]);
      });
      const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      a.download = 'cafe-corner-sales-' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
      CC_TOAST.show('Sales CSV exported', 'success');
    });
    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      const st = CC_STORE.get();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' }));
      a.download = 'cafe-corner-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      CC_TOAST.show('Full JSON backup downloaded', 'success');
    });
    document.getElementById('input-import-json')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !Array.isArray(parsed.menu)) throw new Error('Invalid backup file');
          localStorage.setItem(CC_CONFIG.storageKey, JSON.stringify(parsed));
          CC_TOAST.show('Backup restored successfully!', 'success');
          setTimeout(() => location.reload(), 400);
        } catch (err) {
          CC_TOAST.show('Restore failed: ' + err.message, 'danger');
        }
      };
      reader.readAsText(file);
    });
  }
  CC_STORE.subscribe(render);
  render();
});
