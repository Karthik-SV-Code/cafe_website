window.CC_HELD = {
  ensureDom() {
    if (document.getElementById('held-bills-backdrop')) return;
    const div = document.createElement('div');
    div.id = 'held-bills-backdrop';
    div.className = 'modal-backdrop';
    div.setAttribute('role', 'dialog');
    div.setAttribute('aria-modal', 'true');
    div.setAttribute('aria-label', 'Held Bills');
    div.innerHTML = `
      <div class="modal-card" style="max-width:560px">
        <div class="modal-head">
          <h3 style="margin:0">Held Bills Queue</h3>
          <button type="button" class="icon-btn" id="held-bills-close" aria-label="Close Held Bills">✕</button>
        </div>
        <div class="modal-body" id="held-bills-list" style="display:flex;flex-direction:column;gap:12px"></div>
        <div class="modal-foot">
          <span style="font-size:0.8rem;color:var(--muted)">Resuming loads all items, modifiers & notes into active cart.</span>
          <button type="button" class="btn btn-sm btn-secondary" id="held-bills-done">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    div.addEventListener('click', (e) => { if (e.target === div) CC_HELD.close(); });
    document.getElementById('held-bills-close').onclick = () => CC_HELD.close();
    document.getElementById('held-bills-done').onclick = () => CC_HELD.close();
  },
  open() {
    CC_HELD.ensureDom();
    CC_HELD.renderList();
    document.getElementById('held-bills-backdrop').classList.add('open');
  },
  close() {
    document.getElementById('held-bills-backdrop')?.classList.remove('open');
  },
  resume(id) {
    const s = CC_STORE.get();
    const idx = s.parkedBills.findIndex(pb => pb.id === id);
    if (idx === -1) return;
    if (s.cart.length > 0 && !confirm('Your active cart has items. Park your current cart first? (Cancel to replace it)')) {
      // Replace directly if user cancelled parking
    } else if (s.cart.length > 0) {
      CC_HELD.holdCurrentInternal(true);
    }
    CC_STORE.update(st => {
      const i = st.parkedBills.findIndex(pb => pb.id === id);
      if (i === -1) return;
      const pb = st.parkedBills.splice(i, 1)[0];
      st.cart = JSON.parse(JSON.stringify(pb.cart || []));
      st.draft = Object.assign({}, st.draft, JSON.parse(JSON.stringify(pb.draft || {})));
    }, 'resume-held');
    CC_HELD.close();
    CC_TOAST.show('Resumed held bill ' + id, 'success');
    if (!window.location.pathname.endsWith('billing.html')) {
      window.location.href = 'billing.html';
    }
  },
  remove(id) {
    if (!confirm('Delete held bill ' + id + '? This cannot be undone.')) return;
    CC_STORE.update(st => {
      st.parkedBills = st.parkedBills.filter(pb => pb.id !== id);
    }, 'delete-held');
    CC_TOAST.show('Deleted held bill ' + id, 'info');
    CC_HELD.renderList();
  },
  holdCurrentInternal(silent = false) {
    let createdId = '';
    CC_STORE.update(st => {
      if (st.cart.length === 0) return;
      createdId = 'HELD-' + String(st.heldSeq || 1).padStart(3, '0');
      st.heldSeq = (st.heldSeq || 1) + 1;
      const itemCount = st.cart.reduce((a, b) => a + b.qty, 0);
      const subtotalPaise = st.cart.reduce((a, b) => a + (b.unitPricePaise * b.qty), 0);
      const label = st.draft.mode === 'dine-in' ? st.draft.tableId : st.draft.mode.toUpperCase();
      st.parkedBills.unshift({
        id: createdId,
        heldAt: new Date().toISOString(),
        label,
        itemCount,
        subtotalPaise,
        cart: JSON.parse(JSON.stringify(st.cart)),
        draft: JSON.parse(JSON.stringify(st.draft))
      });
      st.cart = [];
      st.draft = {
        mode: 'dine-in', tableId: 'T1', pickupSlot: 'ASAP',
        remarks: '', couponCode: '', customerName: '', customerPhone: '',
        gstin: '', tipPaise: 0, cashierId: CC_CONFIG.cashierDefault
      };
    }, 'hold-bill');
    if (createdId && !silent) CC_TOAST.show('Bill held as ' + createdId, 'info');
    return createdId;
  },
  renderList() {
    const list = document.getElementById('held-bills-list');
    if (!list) return;
    const s = CC_STORE.get();
    if (!s.parkedBills.length) {
      list.innerHTML = `<div class="empty-state" style="padding:28px 12px"><h3>No held bills</h3><p>When you park an active order from Billing, it appears here safely.</p></div>`;
      return;
    }
    list.innerHTML = s.parkedBills.map(pb => `
      <div style="border:1px solid var(--border);border-radius:10px;padding:12px;background:var(--surface-alt);display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <strong>${pb.id}</strong>
            <span class="badge badge-info" style="margin-left:6px">${pb.label}</span>
          </div>
          <strong style="color:var(--primary)">${CC_MONEY.format(pb.subtotalPaise)}</strong>
        </div>
        <div style="font-size:0.78rem;color:var(--muted)">
          ${pb.itemCount} item${pb.itemCount === 1 ? '' : 's'} • Held ${CC_MONEY.formatDateTime(pb.heldAt)}
          ${pb.draft && pb.draft.customerName ? ' • ' + pb.draft.customerName : ''}
        </div>
        <div style="font-size:0.76rem;color:var(--text)">
          ${(pb.cart || []).slice(0, 3).map(i => `${i.qty}× ${i.name}`).join(', ')}${(pb.cart || []).length > 3 ? '…' : ''}
        </div>
        ${pb.draft && pb.draft.remarks ? `<div style="font-size:0.74rem;color:var(--warning);font-weight:600">Note: ${pb.draft.remarks}</div>` : ''}
        <div style="display:flex;gap:8px;margin-top:2px">
          <button type="button" class="btn btn-sm btn-primary" style="flex:1" data-held-resume="${pb.id}">Resume into Active Cart</button>
          <button type="button" class="btn btn-sm btn-danger" data-held-del="${pb.id}">Delete</button>
        </div>
      </div>
    `).join('');
    list.querySelectorAll('[data-held-resume]').forEach(b => b.onclick = () => CC_HELD.resume(b.dataset.heldResume));
    list.querySelectorAll('[data-held-del]').forEach(b => b.onclick = () => CC_HELD.remove(b.dataset.heldDel));
  }
};
