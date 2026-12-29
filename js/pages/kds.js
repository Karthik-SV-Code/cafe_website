safeRun('KDSPage', () => {
  let stationFilter = 'All';
  let statusFilter = 'Active';
  let prevConfirmed = CC_STORE.get().orders.filter(o => o.status === 'Confirmed').length;

  function getStation(item) {
    const cat = (item.category || '').toLowerCase();
    const nm = (item.name || '').toLowerCase();
    if (cat.includes('coffee') || cat.includes('brew') || cat.includes('shake') || nm.includes('chai') || nm.includes('kaapi') || nm.includes('latte')) return 'Barista';
    if (cat.includes('dessert') || cat.includes('bakery') || nm.includes('croissant') || nm.includes('brownie') || nm.includes('cake') || nm.includes('tiramisu')) return 'Bakery';
    return 'Kitchen';
  }

  function render() {
    CC_NAV.render('kds');
    const s = CC_STORE.get();
    const root = document.getElementById('kds-grid');
    if (!root) return;

    const confirmedNow = s.orders.filter(o => o.status === 'Confirmed').length;
    if (confirmedNow > prevConfirmed && s.kdsSound) CC_SOUND.playChime();
    prevConfirmed = confirmedNow;

    const toolbar = document.getElementById('kds-toolbar');
    if (toolbar) {
      const completedCount = s.orders.filter(o => o.status === 'Completed').length;
      toolbar.innerHTML = `
        <div class="kds-filters">
          ${['All', 'Barista', 'Kitchen', 'Bakery'].map(st =>
            `<button class="tab-chip ${stationFilter === st ? 'active' : ''}" data-station="${st}">${st}</button>`
          ).join('')}
          <span style="color:var(--border)">|</span>
          ${['Active', 'Confirmed', 'Preparing', 'Ready', 'Completed'].map(st =>
            `<button class="tab-chip ${statusFilter === st ? 'active' : ''}" data-sfilter="${st}">${st === 'Confirmed' ? 'New' : st}</button>`
          ).join('')}
        </div>
        <div class="kds-controls">
          <button class="btn btn-sm ${s.kdsSound ? 'btn-secondary' : 'btn-danger'}" id="kds-sound-btn">${s.kdsSound ? '🔔 Sound On' : '🔕 Muted'}</button>
          <button class="btn btn-sm btn-secondary" id="kds-recall-btn" ${completedCount === 0 ? 'disabled' : ''}>↩ Recall Last</button>
          <button class="btn btn-sm btn-secondary" onclick="window.print()">🖨 Print Queue</button>
        </div>
      `;
      toolbar.querySelectorAll('[data-station]').forEach(b => b.onclick = () => { stationFilter = b.dataset.station; render(); });
      toolbar.querySelectorAll('[data-sfilter]').forEach(b => b.onclick = () => { statusFilter = b.dataset.sfilter; render(); });
      document.getElementById('kds-sound-btn').onclick = () => CC_STORE.update(st => { st.kdsSound = !st.kdsSound; }, 'kds-pref');
      document.getElementById('kds-recall-btn').onclick = () => {
        CC_STORE.update(st => {
          const last = st.orders.find(o => o.status === 'Completed');
          if (last) last.status = 'Ready';
        }, 'kds-recall');
        CC_TOAST.show('Recalled last completed ticket to Ready', 'info');
      };
    }

    const filtered = s.orders.filter(o => {
      const statusOk = statusFilter === 'Active' ? o.status !== 'Completed' : o.status === statusFilter;
      if (!statusOk) return false;
      if (stationFilter === 'All') return true;
      return o.items.some(i => getStation(i) === stationFilter);
    });

    if (filtered.length === 0) {
      root.innerHTML = `<div class="card empty-state" style="grid-column:1/-1"><h3>All caught up!</h3><p>No tickets match the current station/status filter.</p></div>`;
    } else {
      root.innerHTML = filtered.map((o, idx) => {
        const ageMins = Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 60000);
        const sla = ageMins >= 15 ? 'sla-late' : ageMins >= 8 ? 'sla-warn' : 'sla-ok';
        const isRush = ageMins >= 12 || (o.items.reduce((a, b) => a + b.qty, 0) >= 5);
        const statusLabel = o.status === 'Confirmed' ? 'NEW' : o.status.toUpperCase();
        const badgeCls = o.status === 'Confirmed' ? 'badge-danger' : o.status === 'Preparing' ? 'badge-warn' : o.status === 'Ready' ? 'badge-veg' : 'badge-info';
        const visibleItems = stationFilter === 'All' ? o.items : o.items.filter(i => getStation(i) === stationFilter);

        return `
          <article class="kot-ticket ${sla} ${isRush && s.kdsFlash ? 'rush-pulse' : ''}">
            <div class="kot-head">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <strong>${o.id}</strong>
                  ${isRush ? '<span class="rush-badge">RUSH</span>' : ''}
                </div>
                <div style="font-size:0.78rem;color:var(--muted);font-weight:600;margin-top:2px">
                  ${o.draft.mode.toUpperCase()}${o.draft.mode === 'dine-in' ? ' • ' + o.draft.tableId : ''}${o.draft.pickupSlot && o.draft.pickupSlot !== 'ASAP' ? ' • Slot ' + o.draft.pickupSlot : ''}
                </div>
              </div>
              <div style="text-align:right">
                <span class="badge ${badgeCls}">${statusLabel}</span>
                <div style="font-size:0.74rem;font-weight:700;color:var(--muted);margin-top:4px">⏱ ${ageMins}m elapsed</div>
              </div>
            </div>
            <div class="kot-body">
              ${visibleItems.map(i => `
                <div class="kot-item" onclick="this.classList.toggle('done')">
                  <strong style="min-width:26px">${i.qty}×</strong>
                  <div style="flex:1">
                    <div style="font-weight:700">${i.name}${i.isJain ? '<span class="jain-callout">JAIN</span>' : ''}</div>
                    <div style="font-size:0.75rem;color:var(--muted)">${i.customizationText} <span class="station-tag">${getStation(i)}</span></div>
                  </div>
                </div>`).join('')}
              ${o.draft.remarks ? `<div class="kot-note">⚠ ${o.draft.remarks}</div>` : ''}
            </div>
            <div class="kot-foot no-print">
              ${o.status === 'Confirmed' ? `<button class="btn btn-sm btn-primary" style="flex:1" data-status="${o.id}|Preparing">Start Preparing</button>` : ''}
              ${o.status === 'Preparing' ? `<button class="btn btn-sm btn-primary" style="flex:1" data-status="${o.id}|Ready">Mark Ready</button>` : ''}
              ${o.status === 'Ready' ? `<button class="btn btn-sm btn-secondary" style="flex:1" data-status="${o.id}|Completed">Served / Bump</button>` : ''}
              ${o.status === 'Completed' ? `<button class="btn btn-sm btn-secondary" style="flex:1" data-status="${o.id}|Ready">Recall to Ready</button>` : ''}
            </div>
          </article>
        `;
      }).join('');

      root.querySelectorAll('[data-status]').forEach(btn => {
        btn.onclick = () => {
          const [id, status] = btn.dataset.status.split('|');
          CC_STORE.update(st => {
            const ord = st.orders.find(x => x.id === id);
            if (ord) ord.status = status;
          }, 'kds-bump');
        };
      });
    }

    const notesEl = document.getElementById('kds-shift-notes');
    if (notesEl && document.activeElement !== notesEl) {
      notesEl.value = s.shiftNotes || '';
    }
  }

  document.getElementById('kds-shift-notes')?.addEventListener('blur', (e) => {
    CC_STORE.update(st => { st.shiftNotes = e.target.value; }, 'shift-notes');
    CC_TOAST.show('Shift handoff note saved', 'success');
  });

  CC_STORE.subscribe(render);
  render();
  setInterval(render, 20000);
});
