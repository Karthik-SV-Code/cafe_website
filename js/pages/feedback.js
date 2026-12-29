safeRun('FeedbackPage', () => {
  const params = new URLSearchParams(window.location.search);
  const preInvoice = params.get('invoice') || '';
  let rating = 5;
  let foodRating = 5;
  let serviceRating = 5;
  let ambienceRating = 5;
  let submitted = false;

  function starBar(id, current) {
    return `<div class="star-bar" data-star-group="${id}">
      ${[1, 2, 3, 4, 5].map(n => `
        <button type="button" class="star-btn ${n <= current ? 'active' : ''}" data-star-val="${n}" aria-label="${n} stars">★</button>`).join('')}
    </div>`;
  }

  function render() {
    CC_NAV.render('feedback');
    const root = document.getElementById('feedback-app');
    if (!root) return;
    const s = CC_STORE.get();
    const list = s.feedbacks || [];

    if (submitted) {
      root.innerHTML = `
        <div class="fb-card" style="max-width:540px;margin:28px auto;text-align:center">
          <div style="width:60px;height:60px;border-radius:50%;background:#15803D;color:#fff;font-size:1.9rem;display:grid;place-items:center;margin:0 auto 14px">✓</div>
          <h2 style="margin:0 0 8px;font-size:1.4rem">Thank you for your feedback!</h2>
          <p style="color:var(--muted);margin:0 0 20px">Your review helps Cafe Corner keep every dish and cup exceptional.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <a href="menu.html" class="btn btn-primary">Back to Menu</a>
            <button type="button" class="btn btn-secondary" id="fb-another-btn">Submit Another</button>
          </div>
        </div>`;
      document.getElementById('fb-another-btn')?.addEventListener('click', () => {
        submitted = false;
        rating = 5; foodRating = 5; serviceRating = 5; ambienceRating = 5;
        render();
      });
      return;
    }

    const avg = list.length ? (list.reduce((a, b) => a + b.rating, 0) / list.length).toFixed(1) : '5.0';

    root.innerHTML = `
      <div class="fb-hero">
        <div>
          <h1 style="margin:0;font-size:1.5rem">Guest Feedback &amp; Experience</h1>
          <p style="margin:4px 0 0;color:var(--muted);font-size:0.9rem">Share your thoughts with the Cafe Corner team.</p>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="badge badge-veg" style="font-size:0.86rem;padding:7px 14px">★ ${avg} Avg (${list.length} review${list.length === 1 ? '' : 's'})</span>
          <a href="menu.html" class="btn btn-sm btn-secondary">← Back to Menu</a>
        </div>
      </div>

      <div class="fb-grid">
        <form id="feedback-form" class="fb-card" style="display:flex;flex-direction:column;gap:16px">
          <h2 style="margin:0;font-size:1.15rem">Rate Your Visit</h2>
          <div class="fb-row-2">
            <label class="field">Invoice ID (optional)
              <input id="fb-invoice" value="${preInvoice}" placeholder="e.g., CC-2026-0001" />
            </label>
            <label class="field">Your Name (optional)
              <input id="fb-name" placeholder="Guest" />
            </label>
          </div>
          <div class="field">
            <span>Overall Experience (<strong>${rating}/5</strong>)</span>
            ${starBar('overall', rating)}
          </div>
          <div class="fb-sub-ratings">
            <div class="field"><span>Food Quality</span>${starBar('food', foodRating)}</div>
            <div class="field"><span>Service Speed</span>${starBar('service', serviceRating)}</div>
            <div class="field"><span>Ambience</span>${starBar('ambience', ambienceRating)}</div>
          </div>
          <label class="field">Comments or Suggestions
            <textarea id="fb-comment" rows="3" placeholder="What did you love? What can we improve?"></textarea>
          </label>
          <button type="submit" class="btn btn-primary" style="width:100%">Submit Feedback</button>
        </form>

        <section class="fb-card" style="display:flex;flex-direction:column;gap:12px">
          <h2 style="margin:0;font-size:1.15rem">Recent Guest Reviews</h2>
          ${list.length === 0
            ? `<div class="empty-state" style="padding:28px 12px"><h3>No reviews yet</h3><p>Be the first guest to share feedback on your meal.</p></div>`
            : list.slice(0, 8).map(r => `
                <div class="fb-review-item">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <strong>${r.name || 'Guest'} ${r.invoiceId ? `<span class="badge badge-info" style="margin-left:4px">${r.invoiceId}</span>` : ''}</strong>
                    <span style="color:#CB202D;font-weight:800;letter-spacing:1px">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
                  </div>
                  ${r.comment ? `<p style="margin:6px 0 6px;font-size:0.86rem;color:var(--text)">${r.comment}</p>` : ''}
                  <div style="font-size:0.74rem;color:var(--muted)">Food ${r.food}/5 • Service ${r.service}/5 • Ambience ${r.ambience}/5 • ${CC_MONEY.formatDateTime(r.createdAt)}</div>
                </div>`).join('')}
        </section>
      </div>
    `;

    root.querySelectorAll('[data-star-group]').forEach(group => {
      const g = group.dataset.starGroup;
      group.querySelectorAll('[data-star-val]').forEach(btn => {
        btn.onclick = () => {
          const val = Number(btn.dataset.starVal);
          if (g === 'overall') rating = val;
          if (g === 'food') foodRating = val;
          if (g === 'service') serviceRating = val;
          if (g === 'ambience') ambienceRating = val;
          render();
        };
      });
    });

    document.getElementById('feedback-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const entry = {
        id: 'FB-' + String((s.feedbacks || []).length + 1).padStart(3, '0'),
        invoiceId: document.getElementById('fb-invoice').value.trim(),
        name: document.getElementById('fb-name').value.trim() || 'Guest',
        rating,
        food: foodRating,
        service: serviceRating,
        ambience: ambienceRating,
        comment: document.getElementById('fb-comment').value.trim(),
        createdAt: new Date().toISOString()
      };
      CC_STORE.update(st => {
        if (!Array.isArray(st.feedbacks)) st.feedbacks = [];
        st.feedbacks.unshift(entry);
      }, 'new-feedback');
      CC_TOAST.show('Thank you for rating us ' + rating + '/5!', 'success');
      submitted = true;
      render();
    });
  }

  CC_STORE.subscribe(render);
  render();
});
