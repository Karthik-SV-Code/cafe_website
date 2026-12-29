safeRun('BillingPage', () => {
  const params = new URLSearchParams(window.location.search);
  const reprintId = params.get('invoice');
  let splitCount = 1;
  let payMode = 'UPI';
  let printMode = 'thermal';
  let cashTenderedPaise = 0;

  function computeBill(items, draft, settings) {
    const subtotalPaise = items.reduce((sum, i) => sum + (i.unitPricePaise * i.qty) - (i.itemDiscountPaise || 0), 0);
    let discountPaise = 0;
    const code = (draft.couponCode || '').trim().toUpperCase();
    const coupon = CC_CONFIG.coupons[code];
    let couponMsg = '';
    if (code) {
      if (!coupon) couponMsg = 'Invalid coupon code. Try FIRST10, CAFE50, STUDENT15, or COMBO100.';
      else if (subtotalPaise < coupon.minOrderPaise) couponMsg = 'Min order ' + CC_MONEY.format(coupon.minOrderPaise) + ' required.';
      else {
        discountPaise = coupon.type === 'percent'
          ? Math.min(CC_MONEY.pctOf(subtotalPaise, coupon.value), coupon.maxDiscountPaise)
          : coupon.value;
        couponMsg = 'Coupon applied: ' + coupon.label;
      }
    }
    const taxableBase = Math.max(0, subtotalPaise - discountPaise);
    const packagingPaise = (draft.mode === 'takeaway' || draft.mode === 'delivery') ? (settings.packagingFeePaise || 0) : 0;
    const deliveryPaise = draft.mode === 'delivery' ? (settings.deliveryFeePaise || 0) : 0;
    const serviceChargePaise = settings.serviceChargePct ? CC_MONEY.pctOf(taxableBase, settings.serviceChargePct) : 0;
    const gstPaise = CC_MONEY.pctOf(taxableBase + packagingPaise, settings.gstPct || 5);
    const cgstPaise = settings.interstateMode ? 0 : Math.floor(gstPaise / 2);
    const sgstPaise = settings.interstateMode ? 0 : gstPaise - cgstPaise;
    const igstPaise = settings.interstateMode ? gstPaise : 0;
    const tipPaise = Number(draft.tipPaise || 0);
    const rawTotal = taxableBase + packagingPaise + deliveryPaise + serviceChargePaise + gstPaise + tipPaise;
    const { roundedPaise, roundOffPaise } = CC_MONEY.roundToRupee(rawTotal);
    return { subtotalPaise, discountPaise, couponMsg, packagingPaise, deliveryPaise, serviceChargePaise, gstPaise, cgstPaise, sgstPaise, igstPaise, tipPaise, roundOffPaise, grandTotalPaise: roundedPaise };
  }

  function render() {
    CC_NAV.render('billing');
    document.body.dataset.printMode = printMode;
    const s = CC_STORE.get();
    const wrap = document.getElementById('billing-app');
    if (!wrap) return;

    const historical = reprintId ? s.orders.find(o => o.id === reprintId) : null;
    const items = historical ? historical.items : s.cart;
    const draft = historical ? historical.draft : s.draft;
    const totals = historical ? historical.totals : computeBill(items, draft, s.settings);
    const activePayMode = historical ? (historical.payMode || 'UPI') : payMode;
    const payStatus = historical ? (historical.payStatus || 'PAID') : 'PENDING';

    if (!historical && items.length === 0) {
      wrap.innerHTML = `
        <div class="card empty-state">
          <h3>Your bill is currently empty</h3>
          <p>Add delicious 100% pure vegetarian dishes from the menu to generate a bill.</p>
          <a class="btn btn-primary" href="menu.html">Browse Menu</a>
        </div>`;
      return;
    }

    const invoiceNo = historical ? historical.id : 'DRAFT • ' + CC_MONEY.invoiceId(s.seq);
    const ts = historical ? CC_MONEY.formatDateTime(historical.createdAt) : CC_MONEY.formatDateTime(new Date().toISOString());

    const afterOrderHero = historical ? `
      <section class="order-success-hero no-print">
        <div style="display:flex;align-items:center;gap:14px">
          <div class="success-check">✓</div>
          <div>
            <h1 class="success-title">Order Confirmed!</h1>
            <p class="success-sub">Invoice <strong>${historical.id}</strong> • Paid via <strong>${activePayMode}</strong> • ${draft.mode.toUpperCase()}${draft.mode === 'dine-in' ? ' (' + draft.tableId + ')' : ''}</p>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${payStatus !== 'PAID' ? `<button type="button" class="btn btn-primary" id="mark-paid-btn">✓ Mark Payment Complete</button>` : `<span class="badge badge-veg" style="padding:8px 12px;font-size:0.82rem">✓ Paid via ${activePayMode}</span>`}
          <button type="button" class="btn btn-secondary" id="hero-print-btn">🖨 Print Bill</button>
          <a class="btn btn-secondary" href="orders.html">All Orders</a>
          <a class="btn btn-primary" href="feedback.html?invoice=${historical.id}">★ Leave Feedback</a>
          <a class="btn btn-secondary" href="menu.html">New Order</a>
        </div>
      </section>
    ` : '';

    const navBar = !historical ? `
      <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm btn-secondary" id="exit-billing-btn">← Back to Menu</button>
          <span class="badge badge-info">Active Order • ${items.reduce((a, b) => a + b.qty, 0)} items</span>
          ${s.parkedBills.length ? `<button type="button" class="btn btn-sm btn-secondary" id="open-held-from-billing">Held Bills (${s.parkedBills.length})</button>` : ''}
        </div>
        <a href="orders.html" class="btn btn-sm btn-secondary">Settled Receipts (${s.orders.length})</a>
      </div>` : '';

    wrap.innerHTML = `
      ${navBar}
      ${afterOrderHero}
      <div class="billing-grid" ${historical ? 'style="grid-template-columns:1fr;max-width:680px;margin:0 auto"' : ''}>
        ${!historical ? `
        <div class="card no-print" style="display:flex;flex-direction:column;gap:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <h2 class="section-card-title">Checkout & Order Controls</h2>
            <button type="button" class="btn btn-sm btn-secondary" id="park-bill-btn">Park / Hold Bill</button>
          </div>

          ${s.parkedBills.length > 0 ? `
            <div class="parked-list">
              ${s.parkedBills.map((pb, idx) => `
      <span style="display:inline-flex;align-items:center;gap:4px">
        <button type="button" class="btn btn-sm btn-secondary" data-resume="${idx}">Resume #${idx + 1} (${pb.cart.length} items)</button>
        <button type="button" class="btn btn-sm btn-danger" data-delpark="${idx}" title="Delete parked bill">✕</button>
      </span>`).join('')}
            </div>` : ''}

          <div class="mode-tabs">
            ${['dine-in', 'takeaway', 'delivery'].map(m => `
              <button type="button" class="mode-btn ${draft.mode === m ? 'active' : ''}" data-mode="${m}">
                ${m === 'dine-in' ? 'Dine-In' : m === 'takeaway' ? 'Takeaway' : 'Delivery'}
              </button>`).join('')}
          </div>

          <div class="form-row">
            ${draft.mode === 'dine-in' ? `
              <label class="field">Table
                <select id="bill-table">
                  ${s.tables.map(t => `<option value="${t.id}" ${draft.tableId === t.id ? 'selected' : ''}>${t.name} (${t.zone})</option>`).join('')}
                </select>
              </label>` : ''}
            <label class="field">Customer Name <input id="bill-name" value="${draft.customerName || ''}" placeholder="Guest"/></label>
            <label class="field">Mobile (10-digit) <input id="bill-phone" value="${draft.customerPhone || ''}" placeholder="9876543210" maxlength="10"/></label>
            <label class="field">B2B GSTIN (optional) <input id="bill-gstin" value="${draft.gstin || ''}" placeholder="32AAACC1234F1Z5"/></label>
          </div>

          <div class="form-row">
            <label class="field">Coupon Code (FIRST10, CAFE50, STUDENT15)
              <input id="bill-coupon" value="${draft.couponCode || ''}" placeholder="Enter coupon"/>
            </label>
            <div class="field">Staff Tip
              <div class="chip-row">
                ${[0, 2000, 5000].map(t => `<button type="button" class="chip-btn ${Number(draft.tipPaise) === t ? 'active' : ''}" data-tip="${t}">${t === 0 ? '₹0' : CC_MONEY.format(t)}</button>`).join('')}
              </div>
            </div>
          </div>
          ${totals.couponMsg ? `<div style="font-size:0.8rem;font-weight:600;color:${totals.discountPaise > 0 ? 'var(--veg)' : 'var(--danger)'}">${totals.couponMsg}</div>` : ''}

          <label class="field">Order Remarks & Instructions
            <textarea id="bill-remarks" rows="2" placeholder="e.g., No onions, extra napkins, serve coffee after food">${draft.remarks || ''}</textarea>
          </label>
          <div class="chip-row">
            ${['Jain / No Onion-Garlic', 'Less Spicy', 'Extra Cutlery', 'Serve Together'].map(r => `<button type="button" class="chip-btn" data-remark="${r}">+ ${r}</button>`).join('')}
          </div>

          <div style="border-top:1px solid var(--border);padding-top:14px">
            <div style="font-weight:700;font-size:0.9rem;margin-bottom:10px">Split Bill & Payment Mode</div>
            <div class="form-row">
              <label class="field">Split Equally (Guests)
                <input id="split-count" type="number" min="1" max="20" value="${splitCount}"/>
              </label>
              <div class="field">Per Person Payable
                <div style="padding:9px 12px;border:1px solid var(--border);border-radius:8px;font-weight:800;color:var(--primary)">${CC_MONEY.format(Math.ceil(totals.grandTotalPaise / Math.max(1, splitCount)))}</div>
              </div>
            </div>
            <div class="chip-row" style="margin-top:12px">
              ${['UPI', 'Card', 'Cash', 'Pay at Counter'].map(pm => `<button type="button" class="chip-btn ${payMode === pm ? 'active' : ''}" data-pay="${pm}">${pm}</button>`).join('')}
            </div>
            ${payMode === 'UPI' ? `<div class="qr-box" style="margin-top:12px">${CC_QR.renderSvg(CC_CONFIG.upiId + '|' + totals.grandTotalPaise)}<div><strong>Scan to Pay via UPI</strong><div style="font-size:0.8rem;color:var(--muted)">${CC_CONFIG.upiId} • ${CC_MONEY.format(totals.grandTotalPaise)}</div></div></div>` : ''}
            ${payMode === 'Cash' ? `<div class="form-row" style="margin-top:12px"><label class="field">Cash Received (₹)<input id="cash-in" type="number" value="${cashTenderedPaise / 100 || ''}" placeholder="Enter cash amount"/></label><div class="field">Change to Return<div style="padding:9px 12px;font-weight:800;color:var(--veg)">${CC_MONEY.format(Math.max(0, cashTenderedPaise - totals.grandTotalPaise))}</div></div></div>` : ''}
          </div>
        </div>` : ''}

        <div class="card receipt-sheet">
          <div class="receipt-header">
            <h2 style="margin:0;color:var(--primary);font-size:1.35rem">${CC_CONFIG.brandName}</h2>
            <div style="font-size:0.78rem;color:var(--muted)">${CC_CONFIG.tagline}</div>
            <div style="font-size:0.75rem;color:var(--muted)">${CC_CONFIG.address} • Ph: ${CC_CONFIG.phone}</div>
            <div style="font-size:0.74rem;color:var(--muted)">GSTIN: ${CC_CONFIG.gstin} • FSSAI: ${CC_CONFIG.fssai}</div>
            <div style="margin-top:8px;font-size:0.84rem;font-weight:700">${invoiceNo} • ${draft.mode.toUpperCase()}${draft.mode === 'dine-in' ? ' (' + draft.tableId + ')' : ''}</div>
            <div style="font-size:0.74rem;color:var(--muted)">${ts} • Cashier: ${draft.cashierId || CC_CONFIG.cashierDefault}</div>
            <div class="payment-pill-bar ${historical ? '' : 'pending'}">Payment Mode: <strong>${activePayMode}</strong> (${payStatus})</div>
          </div>

          <table class="ledger-table">
            <thead>
              <tr><th>Item</th><th class="num">Qty</th><th class="num price-col">Rate</th><th class="num price-col">Total</th></tr>
            </thead>
            <tbody>
              ${items.map(i => `
                <tr>
                  <td>
                    <div style="font-weight:600">${i.name} ${i.isJain ? '<span class="badge badge-veg">Jain</span>' : ''}</div>
                    <div style="font-size:0.74rem;color:var(--muted)">${i.customizationText} • HSN ${i.hsn || '996331'}</div>
                  </td>
                  <td class="num">${i.qty}</td>
                  <td class="num price-col">${CC_MONEY.format(i.unitPricePaise)}</td>
                  <td class="num price-col">${CC_MONEY.format(i.unitPricePaise * i.qty)}</td>
                </tr>`).join('')}
            </tbody>
          </table>

          <div class="totals-section" style="margin-top:14px">
            <div class="summary-row"><span>Subtotal</span><span>${CC_MONEY.format(totals.subtotalPaise)}</span></div>
            ${totals.discountPaise ? `<div class="summary-row" style="color:var(--veg)"><span>Discount (${draft.couponCode})</span><span>−${CC_MONEY.format(totals.discountPaise)}</span></div>` : ''}
            ${totals.packagingPaise ? `<div class="summary-row"><span>Packaging Fee</span><span>${CC_MONEY.format(totals.packagingPaise)}</span></div>` : ''}
            ${totals.deliveryPaise ? `<div class="summary-row"><span>Delivery Fee</span><span>${CC_MONEY.format(totals.deliveryPaise)}</span></div>` : ''}
            ${s.settings.interstateMode
              ? `<div class="summary-row"><span>IGST (${s.settings.gstPct}%)</span><span>${CC_MONEY.format(totals.igstPaise)}</span></div>`
              : `<div class="summary-row"><span>CGST (${s.settings.gstPct / 2}%)</span><span>${CC_MONEY.format(totals.cgstPaise)}</span></div>
                 <div class="summary-row"><span>SGST (${s.settings.gstPct / 2}%)</span><span>${CC_MONEY.format(totals.sgstPaise)}</span></div>`}
            ${totals.tipPaise ? `<div class="summary-row"><span>Staff Tip</span><span>${CC_MONEY.format(totals.tipPaise)}</span></div>` : ''}
            <div class="summary-row"><span>Round Off</span><span>${CC_MONEY.format(totals.roundOffPaise)}</span></div>
            <div class="summary-row grand"><span>Grand Total</span><span>${CC_MONEY.format(totals.grandTotalPaise)}</span></div>
            <div class="summary-row" style="font-size:0.82rem;color:var(--muted);border-top:1px dashed var(--border);margin-top:6px;padding-top:6px">
              <span>Payment Mode</span><strong style="color:var(--text)">${activePayMode} • ${payStatus}</strong>
            </div>
          </div>

          ${draft.customerName || draft.customerPhone ? `<div style="margin-top:8px;font-size:0.76rem;color:var(--muted)">Customer: ${draft.customerName || 'Guest'}${draft.customerPhone ? ' • ' + draft.customerPhone : ''}${draft.gstin ? ' • GSTIN: ' + draft.gstin : ''}</div>` : ''}
          ${draft.remarks ? `<div style="margin-top:8px;padding:8px 10px;background:var(--surface-alt);border-radius:8px;font-size:0.78rem"><strong>Remarks:</strong> ${draft.remarks}</div>` : ''}
          
          <div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border-strong);display:grid;grid-template-columns:1fr 1fr;gap:12px;text-align:center">
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px">
              <div style="padding:5px;background:#fff;border:1px solid var(--border);border-radius:8px;display:inline-flex">${CC_QR.renderSvg('upi://pay?pa=' + CC_CONFIG.upiId + '&pn=' + encodeURIComponent(CC_CONFIG.brandName) + '&am=' + (totals.grandTotalPaise / 100).toFixed(2) + '&cu=INR')}</div>
              <div style="font-size:0.72rem;font-weight:700">Scan to Pay (UPI)</div>
              <div style="font-size:0.66rem;color:var(--muted)">${CC_CONFIG.upiId}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px">
              <div style="padding:5px;background:#fff;border:1px solid var(--border);border-radius:8px;display:inline-flex">${CC_QR.renderSvg((window.location.protocol === 'file:' ? CC_CONFIG.publicBaseUrl : window.location.origin) + '/pages/feedback.html?invoice=' + encodeURIComponent(historical ? historical.id : invoiceNo))}</div>
              <div style="font-size:0.72rem;font-weight:700">Rate Your Experience</div>
              <div style="font-size:0.66rem;color:var(--muted)">Scan for Feedback</div>
            </div>
          </div>
          <div style="margin-top:10px;text-align:center;font-size:0.72rem;color:var(--muted)">${CC_CONFIG.footerNote}</div>

          <div class="no-print" style="margin-top:16px;display:flex;flex-direction:column;gap:10px">
            <div class="chip-row">
              <button type="button" class="chip-btn ${printMode === 'thermal' ? 'active' : ''}" data-pmode="thermal">80mm Thermal</button>
              <button type="button" class="chip-btn ${printMode === 'a4' ? 'active' : ''}" data-pmode="a4">A4 Tax Invoice</button>
              <button type="button" class="chip-btn ${printMode === 'kot' ? 'active' : ''}" data-pmode="kot">Kitchen Slip</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <a class="btn btn-secondary" href="menu.html">Back to Menu</a>
              <button type="button" class="btn btn-secondary" id="print-bill-btn">Print Bill</button>
              ${!historical ? `<button type="button" class="btn btn-primary" id="confirm-order-btn" style="flex:1">Confirm Order (${activePayMode})</button>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;

    // Safe event bindings (no inline onclick string bugs)
    wrap.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => CC_STORE.update(st => { st.draft.mode = b.dataset.mode; }, 'draft'));
    wrap.querySelectorAll('[data-tip]').forEach(b => b.onclick = () => CC_STORE.update(st => { st.draft.tipPaise = Number(b.dataset.tip); }, 'draft'));
    wrap.querySelectorAll('[data-remark]').forEach(b => b.onclick = () => CC_STORE.update(st => { st.draft.remarks = (st.draft.remarks ? st.draft.remarks + ', ' : '') + b.dataset.remark; }, 'draft'));
    wrap.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { payMode = b.dataset.pay; render(); });
    wrap.querySelectorAll('[data-pmode]').forEach(b => b.onclick = () => { printMode = b.dataset.pmode; render(); });
    wrap.querySelectorAll('[data-resume]').forEach(b => b.onclick = () => {
      const idx = Number(b.dataset.resume);
      CC_STORE.update(st => {
        const pb = st.parkedBills.splice(idx, 1)[0];
        if (pb) { st.cart = pb.cart; st.draft = pb.draft; }
      }, 'resume');
    });

    document.getElementById('bill-table')?.addEventListener('change', e => CC_STORE.update(st => { st.draft.tableId = e.target.value; }, 'draft'));
    document.getElementById('bill-name')?.addEventListener('blur', e => CC_STORE.update(st => { st.draft.customerName = e.target.value; }, 'draft'));
    document.getElementById('bill-phone')?.addEventListener('blur', e => CC_STORE.update(st => { st.draft.customerPhone = e.target.value; }, 'draft'));
    document.getElementById('bill-gstin')?.addEventListener('blur', e => CC_STORE.update(st => { st.draft.gstin = e.target.value.toUpperCase(); }, 'draft'));
    document.getElementById('bill-coupon')?.addEventListener('change', e => CC_STORE.update(st => { st.draft.couponCode = e.target.value.trim().toUpperCase(); }, 'draft'));
    document.getElementById('bill-remarks')?.addEventListener('blur', e => CC_STORE.update(st => { st.draft.remarks = e.target.value; }, 'draft'));
    document.getElementById('split-count')?.addEventListener('input', e => { splitCount = Math.max(1, Number(e.target.value || 1)); render(); });
    document.getElementById('cash-in')?.addEventListener('input', e => { cashTenderedPaise = CC_MONEY.toPaise(e.target.value); render(); });
    document.getElementById('print-bill-btn')?.addEventListener('click', () => {
      document.body.dataset.printMode = printMode;
      window.print();
    });
    document.getElementById('hero-print-btn')?.addEventListener('click', () => {
      document.body.dataset.printMode = printMode;
      window.print();
    });
    document.getElementById('mark-paid-btn')?.addEventListener('click', () => {
      CC_STORE.update(st => {
        const ord = st.orders.find(o => o.id === reprintId);
        if (ord) { ord.payStatus = 'PAID'; ord.paidAt = new Date().toISOString(); }
      }, 'mark-paid');
      CC_TOAST.show('Payment marked as PAID', 'success');
    });
    wrap.querySelectorAll('[data-delpark]').forEach(b => b.onclick = () => {
      const idx = Number(b.dataset.delpark);
      CC_STORE.update(st => { st.parkedBills.splice(idx, 1); }, 'del-park');
      CC_TOAST.show('Parked bill deleted', 'info');
    });

    document.getElementById('exit-billing-btn')?.addEventListener('click', () => {
      const st = CC_STORE.get();
      if (st.cart.length > 0 && !confirm('You have an active unsaved order. Return to Menu? (Your cart stays saved.)')) return;
      window.location.href = 'menu.html';
    });
    document.getElementById('open-held-from-billing')?.addEventListener('click', () => CC_HELD.open());
    document.getElementById('park-bill-btn')?.addEventListener('click', () => {
      CC_HELD.holdCurrentInternal(false);
      return;
    });


    document.getElementById('confirm-order-btn')?.addEventListener('click', confirmOrder);
  }

  function confirmOrder() {
    const s = CC_STORE.get();
    if (reprintId) return;
    if (s.cart.length === 0) return CC_TOAST.show('Cart is empty!', 'warn');
    if (!CC_VALIDATE.phone(s.draft.customerPhone)) return CC_TOAST.show('Enter a valid 10-digit Indian phone number', 'warn');
    if (!CC_VALIDATE.gstin(s.draft.gstin)) return CC_TOAST.show('Invalid GSTIN format', 'warn');

    const totals = computeBill(s.cart, s.draft, s.settings);
    const id = CC_MONEY.invoiceId(s.seq);
    const order = {
      id,
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      payMode,
      payStatus: payMode === 'Pay at Counter' ? 'PENDING' : 'PAID',
      items: JSON.parse(JSON.stringify(s.cart)),
      draft: JSON.parse(JSON.stringify(s.draft)),
      totals
    };

    CC_STORE.update(st => {
      st.seq += 1;
      st.orders.unshift(order);
      if (order.draft.mode === 'dine-in') {
        const tbl = st.tables.find(t => t.id === order.draft.tableId);
        if (tbl) { tbl.status = 'occupied'; tbl.occupiedAt = new Date().toISOString(); tbl.currentOrderId = id; }
      }
      st.cart = [];
      st.draft = { mode: 'dine-in', tableId: 'T1', pickupSlot: 'ASAP', remarks: '', couponCode: '', customerName: '', customerPhone: '', gstin: '', tipPaise: 0, cashierId: CC_CONFIG.cashierDefault };
    }, 'new-order');

    CC_SOUND.playChime();
    CC_TOAST.show('Order ' + id + ' confirmed!', 'success');
    window.location.href = 'billing.html?invoice=' + id;
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') confirmOrder();
    if (e.altKey && e.key.toLowerCase() === 'p') { e.preventDefault(); window.print(); }
  });

  CC_STORE.subscribe(render);
  render();
});
