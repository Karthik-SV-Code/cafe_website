safeRun('OrdersPage', () => {
  let q = '';
  const steps = ['Confirmed', 'Preparing', 'Ready', 'Completed'];

  function render() {
    CC_NAV.render('orders');
    const s = CC_STORE.get();
    const wrap = document.getElementById('orders-list');
    if (!wrap) return;
    const filtered = s.orders.filter(o => !q || o.id.toLowerCase().includes(q) || (o.draft.customerPhone || '').includes(q));
    if (filtered.length === 0) {
      wrap.innerHTML = `<div class="card empty-state"><h3>No orders found</h3><p>Confirm an order in Billing to see live tracking here.</p></div>`;
      return;
    }

    wrap.innerHTML = filtered.map(o => {
      const idx = steps.indexOf(o.status);
      return `
        <div class="card order-card">
          <div class="order-head">
            <div>
              <strong>${o.id}</strong> • <span class="badge">${o.draft.mode}</span>
              <div style="font-size:0.78rem;color:var(--muted)">${CC_MONEY.formatDateTime(o.createdAt)} • ${o.payMode}</div>
            </div>
            <strong style="color:var(--primary);font-size:1.05rem">${CC_MONEY.format(o.totals.grandTotalPaise)}</strong>
          </div>
          <div class="progress-track">
            ${steps.map((st, i) => `<div class="progress-step ${i < idx ? 'done' : i === idx ? 'current' : ''}">${st}</div>`).join('')}
          </div>
          <div style="font-size:0.84rem;color:var(--muted)">${o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="btn btn-sm btn-secondary" href="billing.html?invoice=${o.id}">Reprint Invoice</a>
            <button class="btn btn-sm btn-primary" data-reorder="${o.id}">Reorder</button>
          </div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('[data-reorder]').forEach(btn => {
      btn.onclick = () => {
        const ord = CC_STORE.get().orders.find(x => x.id === btn.dataset.reorder);
        if (!ord) return;
        CC_STORE.update(st => { st.cart = JSON.parse(JSON.stringify(ord.items)); }, 'reorder');
        window.location.href = 'billing.html';
      };
    });
  }

  document.getElementById('orders-search')?.addEventListener('input', (e) => { q = e.target.value.toLowerCase(); render(); });
  CC_STORE.subscribe(render);
  render();
});
