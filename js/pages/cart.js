window.CC_CART = {
  addItem(item, custom = {}) {
    const unitPricePaise = custom.unitPricePaise || item.pricePaise;
    const customizationText = custom.customizationText || 'Regular';
    const isJain = !!custom.isJain;
    const key = item.id + '::' + customizationText;
    CC_STORE.update(s => {
      const existing = s.cart.find(c => c.key === key);
      if (existing) {
        if (existing.qty < (item.stock || 50)) existing.qty += 1;
      } else {
        s.cart.push({
          key,
          id: item.id,
          name: item.name,
          category: item.category || 'Kitchen',
          hsn: item.hsn || '996331',
          gstPct: item.gstPct || s.settings.gstPct,
          unitPricePaise,
          qty: 1,
          customizationText,
          isJain,
          itemDiscountPaise: 0
        });
      }
    }, 'cart');
    CC_TOAST.show('Added ' + item.name + ' to cart', 'success');
  },
  updateQty(key, delta) {
    CC_STORE.update(s => {
      const idx = s.cart.findIndex(c => c.key === key);
      if (idx === -1) return;
      s.cart[idx].qty += delta;
      if (s.cart[idx].qty <= 0) s.cart.splice(idx, 1);
    }, 'cart');
  },
  renderDrawer() {
    const s = CC_STORE.get();
    const count = s.cart.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = s.cart.reduce((sum, i) => sum + i.unitPricePaise * i.qty, 0);

    const fab = document.getElementById('cart-fab');
    if (fab) {
      fab.classList.toggle('visible', count > 0);
      fab.textContent = `${count} item${count === 1 ? '' : 's'} • ${CC_MONEY.format(subtotal)} — View Cart`;
    }

    const list = document.getElementById('cart-items-list');
    const subEl = document.getElementById('cart-subtotal');
    const goBtn = document.getElementById('proceed-billing-btn');
    if (!list) return;

    if (s.cart.length === 0) {
      list.innerHTML = `<div class="empty-state"><h3>Your cart is empty</h3><p>Add delicious 100% pure veg items from the menu.</p></div>`;
      if (subEl) subEl.textContent = CC_MONEY.format(0);
      if (goBtn) goBtn.disabled = true;
      return;
    }

    list.innerHTML = s.cart.map((c, idx) => `
      <div class="cart-item">
        <div class="cart-item-top">
          <div>
            <div style="display:flex;align-items:center;gap:6px"><span class="veg-mark"></span><strong>${c.name}</strong></div>
            <div class="cart-item-meta">${c.customizationText}</div>
          </div>
          <strong>${CC_MONEY.format(c.unitPricePaise * c.qty)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="qty-stepper">
            <button type="button" data-idx="${idx}" data-delta="-1" aria-label="Decrease quantity">−</button>
            <span>${c.qty}</span>
            <button type="button" data-idx="${idx}" data-delta="1" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="btn btn-sm btn-danger" data-idx="${idx}" data-delta="-999">Remove</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('button[data-idx]').forEach(btn => {
      btn.onclick = () => {
        const item = s.cart[Number(btn.dataset.idx)];
        if (item) CC_CART.updateQty(item.key, Number(btn.dataset.delta));
      };
    });

    if (subEl) subEl.textContent = CC_MONEY.format(subtotal);
    if (goBtn) goBtn.disabled = false;
  },
  openDrawer() { document.getElementById('cart-drawer-backdrop')?.classList.add('open'); },
  closeDrawer() { document.getElementById('cart-drawer-backdrop')?.classList.remove('open'); }
};
