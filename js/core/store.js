(function () {
  const cfg = window.CC_CONFIG;
  let channel = null;
  try { if ('BroadcastChannel' in window) channel = new BroadcastChannel(cfg.channelName); } catch (_) {}

  function createInitialState() {
    return {
      schemaVersion: cfg.schemaVersion,
      theme: 'light',
      seq: 1,
      heldSeq: 1,
      serviceSeq: 1,
      settings: {
        gstPct: cfg.defaultGstPct,
        interstateMode: cfg.interstateMode,
        packagingFeePaise: cfg.packagingFeePaise,
        deliveryFeePaise: cfg.deliveryFeePaise,
        serviceChargePct: cfg.serviceChargePct
      },
      menu: JSON.parse(JSON.stringify(window.CC_SEED.menu)),
      tables: JSON.parse(JSON.stringify(window.CC_SEED.tables)),
      cart: [],
      draft: {
        mode: 'dine-in', tableId: 'T1', pickupSlot: 'ASAP',
        remarks: '', couponCode: '', customerName: '', customerPhone: '',
        gstin: '', tipPaise: 0, cashierId: cfg.cashierDefault
      },
      parkedBills: [],
      orders: [],
      reservations: [],
      serviceRequests: [],
      feedbacks: [],
      shiftNotes: 'Morning prep complete. Filter kaapi decoction fresh batch ready.',
      kdsSound: true,
      kdsFlash: true,
      loyalty: { '9876543210': 120 }
    };
  }

  function hydrateDefaults(parsed) {
    const base = createInitialState();
    const parked = Array.isArray(parsed.parkedBills) ? parsed.parkedBills.map((pb, idx) => {
      const cart = Array.isArray(pb.cart) ? pb.cart : [];
      const draft = Object.assign({}, base.draft, pb.draft || {});
      return {
        id: pb.id || ('HELD-' + String(idx + 1).padStart(3, '0')),
        heldAt: pb.heldAt || new Date().toISOString(),
        label: pb.label || (draft.mode === 'dine-in' ? draft.tableId : draft.mode.toUpperCase()),
        itemCount: cart.reduce((sum, i) => sum + (i.qty || 1), 0),
        subtotalPaise: cart.reduce((sum, i) => sum + ((i.unitPricePaise || 0) * (i.qty || 1)), 0),
        cart,
        draft
      };
    }) : [];
    return Object.assign(base, parsed, {
      theme: 'light',
      settings: Object.assign(base.settings, parsed.settings || {}),
      draft: Object.assign(base.draft, parsed.draft || {}),
      reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
      parkedBills: parked,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      serviceRequests: Array.isArray(parsed.serviceRequests) ? parsed.serviceRequests : [],
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
      heldSeq: Number(parsed.heldSeq) || (parked.length + 1),
      serviceSeq: Number(parsed.serviceSeq) || 1,
      shiftNotes: typeof parsed.shiftNotes === 'string' ? parsed.shiftNotes : base.shiftNotes,
      kdsSound: typeof parsed.kdsSound === 'boolean' ? parsed.kdsSound : true,
      kdsFlash: typeof parsed.kdsFlash === 'boolean' ? parsed.kdsFlash : true
    });
  }

  function load() {
    try {
      const raw = localStorage.getItem(cfg.storageKey);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.schemaVersion !== cfg.schemaVersion) return createInitialState();
      return hydrateDefaults(parsed);
    } catch (_) { return createInitialState(); }
  }

  let listeners = [];
  function emit(reason) {
    listeners.forEach((fn) => { try { fn(load(), reason); } catch (e) { console.error(e); } });
  }

  function save(state, reason = 'update') {
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify(state));
      if (channel) channel.postMessage({ reason, ts: Date.now() });
    } catch (e) {
      console.warn('localStorage write failed:', e);
    }
    emit(reason);
  }

  if (channel) {
    channel.addEventListener('message', (e) => emit((e.data && e.data.reason) || 'sync'));
  }
  window.addEventListener('storage', (e) => { if (e.key === cfg.storageKey) emit('storage'); });

  window.CC_STORE = {
    get: load,
    update(mutator, reason) {
      const s = load();
      mutator(s);
      save(s, reason);
      return s;
    },
    reset() {
      const s = createInitialState();
      save(s, 'reset');
      return s;
    },
    subscribe(fn) { listeners.push(fn); }
  };
})();
