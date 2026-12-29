window.CC_ITEM_MODAL = {
  open(item, onAdd) {
    let backdrop = document.getElementById('item-custom-modal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'item-custom-modal';
      backdrop.className = 'modal-backdrop';
      document.body.appendChild(backdrop);
    }
    const isDrink = item.category.includes('Coffee') || item.category.includes('Brew');
    const sizes = isDrink
      ? [{ label: 'Regular', delta: 0 }, { label: 'Large (+₹40)', delta: 4000 }]
      : [{ label: 'Regular', delta: 0 }, { label: 'Sharing Portion (+₹80)', delta: 8000 }];
    const addons = isDrink
      ? [{ label: 'Oat Milk (+₹45)', delta: 4500 }, { label: 'Extra Espresso Shot (+₹40)', delta: 4000 }, { label: 'Less Ice / Sugar', delta: 0 }]
      : [{ label: 'Extra Cheese (+₹35)', delta: 3500 }, { label: 'Avocado Topping (+₹60)', delta: 6000 }, { label: 'Extra Spicy', delta: 0 }];

    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-item-title">
        <div class="modal-header">
          <div style="display:flex;align-items:center;gap:8px">
            <span class="veg-mark"></span>
            <h3 id="modal-item-title">${item.name}</h3>
          </div>
          <button class="icon-btn" id="modal-close-btn">✕</button>
        </div>
        <div class="modal-body">
          <p style="margin:0;color:var(--muted);font-size:0.86rem">${item.desc}</p>
          <div class="option-group">
            <h4>Portion Size</h4>
            ${sizes.map((s, idx) => `
              <label class="option-row">
                <span><input type="radio" name="cc-size" value="${s.delta}" data-label="${s.label}" ${idx === 0 ? 'checked' : ''}/>${s.label}</span>
                <span>${s.delta ? '+' + CC_MONEY.format(s.delta) : 'Included'}</span>
              </label>
            `).join('')}
          </div>
          <div class="option-group">
            <h4>Customizations & Add-ons</h4>
            ${addons.map(a => `
              <label class="option-row">
                <span><input type="checkbox" class="cc-addon" value="${a.delta}" data-label="${a.label}"/>${a.label}</span>
                <span>${a.delta ? '+' + CC_MONEY.format(a.delta) : 'Free'}</span>
              </label>
            `).join('')}
            <label class="option-row">
              <span><input type="checkbox" id="cc-jain-toggle" ${item.tags.includes('Jain') ? 'checked' : ''}/>Jain Preparation (No Onion / Garlic)</span>
              <span class="badge badge-veg">Pure Veg</span>
            </label>
          </div>
          <div class="field">
            <label for="cc-item-note">Cooking Note (optional)</label>
            <input id="cc-item-note" type="text" placeholder="e.g., extra hot, cutlery please" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="modal-add-btn">Add Item • ${CC_MONEY.format(item.pricePaise)}</button>
        </div>
      </div>
    `;

    const calc = () => {
      const sizeEl = backdrop.querySelector('input[name="cc-size"]:checked');
      let total = item.pricePaise + Number(sizeEl ? sizeEl.value : 0);
      backdrop.querySelectorAll('.cc-addon:checked').forEach(el => { total += Number(el.value); });
      return total;
    };
    const updateBtn = () => {
      const b = document.getElementById('modal-add-btn');
      if (b) b.textContent = 'Add Item • ' + CC_MONEY.format(calc());
    };
    backdrop.querySelectorAll('input').forEach(el => el.addEventListener('change', updateBtn));

    const close = () => backdrop.classList.remove('open');
    document.getElementById('modal-close-btn').onclick = close;
    document.getElementById('modal-cancel-btn').onclick = close;
    document.getElementById('modal-add-btn').onclick = () => {
      const sizeEl = backdrop.querySelector('input[name="cc-size"]:checked');
      const selectedAddons = Array.from(backdrop.querySelectorAll('.cc-addon:checked')).map(el => el.dataset.label);
      const isJain = document.getElementById('cc-jain-toggle').checked;
      const note = document.getElementById('cc-item-note').value.trim();
      const customParts = [sizeEl ? sizeEl.dataset.label : 'Regular', ...selectedAddons];
      if (isJain) customParts.push('Jain');
      if (note) customParts.push('Note: ' + note);
      onAdd({
        unitPricePaise: calc(),
        customizationText: customParts.join(' • '),
        isJain
      });
      close();
    };
    backdrop.classList.add('open');
  }
};
