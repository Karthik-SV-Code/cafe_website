safeRun('MenuPage', () => {
  function menuImageFor(m) {
    const q = encodeURIComponent(m.name + ' vegetarian food');
    return `https://source.unsplash.com/400x260/?${q}`;
  }

  let state = { query: '', category: 'All', tag: 'All', sort: 'recommended' };

  // QR Table auto-detect (?table=T4)
  const params = new URLSearchParams(window.location.search);
  const qrTable = params.get('table');
  if (qrTable) {
    CC_STORE.update(s => { s.draft.mode = 'dine-in'; s.draft.tableId = qrTable.toUpperCase(); }, 'qr-table');
  }

  function renderBanner() {
    const el = document.getElementById('table-banner-slot');
    if (!el) return;
    const s = CC_STORE.get();
    const openCls = CC_CONFIG.isOpenNow() ? 'badge-veg' : 'badge-danger';
    const infoBar = `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:0.84rem">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="badge ${openCls}">${CC_CONFIG.hoursLabel()}</span>
        <span style="color:var(--muted)">${CC_CONFIG.address}</span>
      </div>
      <a href="${CC_CONFIG.mapUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-secondary">Map & Directions</a>
    </div>`;
    const tablePart = (qrTable || (s.draft.mode === 'dine-in' && s.draft.tableId))
      ? `<div class="table-banner"><span>Ordering for <strong>${s.draft.tableId}</strong> (Dine-In Pure Veg)</span><a href="tables.html" class="btn btn-sm btn-secondary">Change Table</a></div>`
      : '';
    el.innerHTML = infoBar + tablePart;
  }

  function renderCategories(menu) {
    const row = document.getElementById('category-tabs');
    if (!row) return;
    const cats = ['All', ...new Set(menu.map(m => m.category))];
    row.innerHTML = cats.map(c => {
      const cnt = c === 'All' ? menu.length : menu.filter(m => m.category === c).length;
      return `<button class="tab-chip ${state.category === c ? 'active' : ''}" data-cat="${c}">${c} (${cnt})</button>`;
    }).join('');
    row.querySelectorAll('button').forEach(b => b.onclick = () => { state.category = b.dataset.cat; render(); });
  }

  function renderTags() {
    const row = document.getElementById('tag-filters');
    if (!row) return;
    const tags = ['All', 'Bestseller', 'Jain', 'Vegan', 'Spicy', 'Gluten-Free', 'Chef Special', 'In Stock Only'];
    row.innerHTML = tags.map(t => `<button class="tab-chip ${state.tag === t ? 'active' : ''}" data-tag="${t}">${t}</button>`).join('');
    row.querySelectorAll('button').forEach(b => b.onclick = () => { state.tag = b.dataset.tag; render(); });
  }

  function renderGrid(menu) {
    const grid = document.getElementById('menu-grid');
    if (!grid) return;
    let list = menu.filter(m => {
      const q = state.query.toLowerCase();
      const matchQ = !q || m.name.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q) || m.tags.some(t => t.toLowerCase().includes(q));
      const matchC = state.category === 'All' || m.category === state.category;
      const matchT = state.tag === 'All' || (state.tag === 'In Stock Only' ? m.inStock : m.tags.includes(state.tag));
      return matchQ && matchC && matchT;
    });
    if (state.sort === 'price-asc') list.sort((a, b) => a.pricePaise - b.pricePaise);
    if (state.sort === 'price-desc') list.sort((a, b) => b.pricePaise - a.pricePaise);
    if (state.sort === 'rating') list.sort((a, b) => b.rating - a.rating);

    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>No dishes match your filter</h3><p>Try clearing the search or dietary filter.</p></div>`;
      return;
    }

    grid.innerHTML = list.map(m => `
      <article class="menu-card ${m.inStock ? '' : 'sold-out'}">
        <div class="menu-art" aria-hidden="true">
          <img src="${m.image || menuImageFor(m)}" alt="${m.name}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
          <span style="display:none;align-items:center;justify-content:center;width:100%;height:100%">${m.icon}</span>
          <span class="rating-pill">★ ${m.rating} • ${m.prepMins}m</span>
        </div>
        <div class="menu-body">
          <div class="menu-title-row">
            <h3 class="menu-title">${m.name}</h3>
            <span class="veg-mark" title="100% Vegetarian"></span>
          </div>
          <p class="menu-desc">${m.desc}</p>
          <div class="menu-tags">
            ${m.tags.map(t => `<span class="badge ${t === 'Jain' || t === 'Vegan' ? 'badge-veg' : t === 'Spicy' ? 'badge-danger' : 'badge-warn'}">${t}</span>`).join('')}
            ${!m.inStock ? '<span class="badge badge-danger">Sold Out</span>' : ''}
          </div>
          <div class="menu-footer">
            <span class="price-tag">${CC_MONEY.format(m.pricePaise)}</span>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm btn-secondary" ${m.inStock ? '' : 'disabled'} data-custom="${m.id}">Customize</button>
              <button class="btn btn-sm btn-primary" ${m.inStock ? '' : 'disabled'} data-add="${m.id}">Add +</button>
            </div>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.onclick = () => {
        const item = menu.find(x => x.id === btn.dataset.add);
        if (item) CC_CART.addItem(item);
      };
    });
    grid.querySelectorAll('[data-custom]').forEach(btn => {
      btn.onclick = () => {
        const item = menu.find(x => x.id === btn.dataset.custom);
        if (item) CC_ITEM_MODAL.open(item, (custom) => CC_CART.addItem(item, custom));
      };
    });
  }

  function render() {
    const s = CC_STORE.get();
    CC_NAV.render('menu');
    renderBanner();
    renderCategories(s.menu);
    renderTags();
    renderGrid(s.menu);
    CC_CART.renderDrawer();
  }

  document.getElementById('menu-search')?.addEventListener('input', (e) => { state.query = e.target.value; renderGrid(CC_STORE.get().menu); });
  document.getElementById('menu-sort')?.addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(CC_STORE.get().menu); });
  document.getElementById('clear-cart-btn')?.addEventListener('click', () => { CC_STORE.update(s => { s.cart = []; }, 'cart'); CC_TOAST.show('Cart cleared', 'info'); });
  document.getElementById('cart-close-btn')?.addEventListener('click', CC_CART.closeDrawer);
  document.getElementById('proceed-billing-btn')?.addEventListener('click', () => {
    if (CC_STORE.get().cart.length === 0) return CC_TOAST.show('Cart is empty!', 'warn');
    window.location.href = 'billing.html';
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); document.getElementById('menu-search')?.focus(); }
    if (e.key === 'Escape') { CC_CART.closeDrawer(); document.getElementById('item-custom-modal')?.classList.remove('open'); }
  });

  CC_STORE.subscribe(render);
  render();
});
