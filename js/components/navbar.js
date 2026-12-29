window.CC_NAV = {
  render(activePage) {
    const header = document.getElementById('app-header');
    if (!header) return;
    const s = CC_STORE.get();
    document.documentElement.removeAttribute('data-theme');

    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'guest') {
      sessionStorage.setItem('cc_guest_mode', '1');
      if (params.get('table')) {
        const t = params.get('table');
        CC_STORE.update(st => { st.draft.tableId = t; }, 'guest-table');
      }
    } else if (params.get('mode') === 'staff') {
      sessionStorage.removeItem('cc_guest_mode');
    }
    const isGuest = sessionStorage.getItem('cc_guest_mode') === '1';

    const cartCount = s.cart.reduce((sum, i) => sum + i.qty, 0);
    const heldCount = (s.parkedBills || []).length;
    const activeKot = s.orders.filter(o => o.status !== 'Completed').length;
    const openSrv = (s.serviceRequests || []).filter(r => r.status !== 'Done').length;

    const staffLinks = [
      { id: 'menu', label: 'Menu', href: 'menu.html' },
      { id: 'services', label: 'Services', href: 'services.html', badge: openSrv },
      { id: 'billing', label: 'Billing', href: 'billing.html', badge: cartCount },
      { id: 'kds', label: 'KDS', href: 'kds.html', badge: activeKot },
      { id: 'tables', label: 'Tables', href: 'tables.html' },
      { id: 'orders', label: 'Orders', href: 'orders.html' },
      { id: 'feedback', label: 'Feedback', href: 'feedback.html' },
      { id: 'admin', label: 'Admin', href: 'admin.html' }
    ];
    const guestLinks = [
      { id: 'menu', label: 'Menu', href: 'menu.html' },
      { id: 'services', label: 'Services', href: 'services.html' },
      { id: 'feedback', label: 'Feedback', href: 'feedback.html' }
    ];
    const links = isGuest ? guestLinks : staffLinks;

    header.innerHTML = `
      <a class="brand" href="menu.html" aria-label="Cafe Corner Home">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="#CB202D"/>
          <path d="M9 13h11v6a5 5 0 01-5 5h-1a5 5 0 01-5-5v-6z" fill="#fff"/>
          <path d="M20 14h2a2.5 2.5 0 010 5h-2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
          <path d="M12 8.5c0 1.2 1.2 1.6 1.2 2.8M16 7.5c0 1.2 1.2 1.6 1.2 2.8" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
        <span class="brand-text">Cafe Corner</span>
        <span class="brand-sub">${isGuest ? 'Guest Menu' : 'Pure Veg'}</span>
      </a>
      <nav class="nav-links" aria-label="Primary Navigation">
        ${links.map(l => `
          <a class="nav-link ${activePage === l.id ? 'active' : ''}" href="${l.href}">
            ${l.label}${l.badge ? `<span class="pill-count">${l.badge}</span>` : ''}
          </a>
        `).join('')}
      </nav>
      <div class="header-actions">
        ${!isGuest ? `<button type="button" class="icon-btn" id="nav-held-btn" title="Held Bills (H)">Held Bills${heldCount ? `<span class="pill-count" style="background:var(--warning)">${heldCount}</span>` : ''}</button>` : ''}
        <button type="button" class="icon-btn" id="nav-mode-btn" title="Switch Guest / Staff Mode">${isGuest ? 'Staff Login' : 'Guest View'}</button>
        <span class="badge badge-veg" style="font-size:0.72rem;padding:6px 10px">${CC_CONFIG.isOpenNow() ? 'Open Now' : 'Closed'}</span>
      </div>
    `;

    document.getElementById('nav-held-btn')?.addEventListener('click', () => {
      if (window.CC_HELD) CC_HELD.open();
    });

    document.getElementById('nav-mode-btn')?.addEventListener('click', () => {
      if (isGuest) {
        const pin = prompt('Enter Staff PIN (default: 2027):');
        if (pin === CC_CONFIG.staffPin) {
          sessionStorage.removeItem('cc_guest_mode');
          CC_TOAST.show('Switched to Staff Mode', 'success');
          CC_NAV.render(activePage);
        } else if (pin !== null) {
          CC_TOAST.show('Incorrect Staff PIN', 'danger');
        }
      } else {
        sessionStorage.setItem('cc_guest_mode', '1');
        CC_TOAST.show('Switched to Guest View', 'info');
        CC_NAV.render(activePage);
      }
    });

    // Offline / Online resilience banner
    if (!document.getElementById('offline-banner')) {
      const b = document.createElement('div');
      b.id = 'offline-banner';
      b.className = 'error-banner no-print';
      b.style.display = navigator.onLine ? 'none' : 'flex';
      b.innerHTML = '<span>You are currently offline. Orders and held bills are saved locally in this browser.</span><button type="button" class="btn btn-sm btn-secondary" onclick="location.reload()">Retry</button>';
      header.after(b);
      window.addEventListener('offline', () => { b.style.display = 'flex'; });
      window.addEventListener('online', () => { b.style.display = 'none'; if (window.CC_TOAST) CC_TOAST.show('Back online', 'success'); });
    }

    // Global keyboard shortcuts (bound once)
    if (!window.__ccKeysBound) {
      window.__ccKeysBound = true;
      document.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);
        if (e.key === 'Escape') {
          document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
        } else if (!typing && e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (sessionStorage.getItem('cc_guest_mode') !== '1' && window.CC_HELD) CC_HELD.open();
        }
      });
    }
  }
};
