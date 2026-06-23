document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  const nav = document.querySelector('.nav');
  const cartKey = 'mbm-cart-v3';
  const syncNav = () => nav?.classList.toggle('scrolled', window.scrollY > 12);
  syncNav();
  window.addEventListener('scroll', syncNav, { passive: true });

  const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('visible'); });
  }, { threshold: 0.12 });
  document.querySelectorAll('.fade-in').forEach(el => fadeObserver.observe(el));

  document.querySelectorAll('[data-carousel]').forEach(carousel => {
    const slides = Array.from(carousel.querySelectorAll('.hero-slide'));
    const dots = Array.from(carousel.querySelectorAll('.slide-dot'));
    const progress = carousel.querySelector('.carousel-progress span');
    if (!slides.length) return;
    let index = 0;
    let timer;
    let touchStartX = 0;
    const restartProgress = () => { if (progress) { progress.style.animation = 'none'; void progress.offsetWidth; progress.style.animation = ''; } };
    const show = (i) => {
      slides.forEach((s, idx) => s.classList.toggle('active', idx === i));
      dots.forEach((d, idx) => d.classList.toggle('active', idx === i));
      index = i;
      restartProgress();
    };
    const start = () => {
      clearInterval(timer);
      restartProgress();
      timer = setInterval(() => show((index + 1) % slides.length), 4600);
    };
    const stop = () => clearInterval(timer);
    dots.forEach((dot, idx) => dot.addEventListener('click', () => { show(idx); start(); }));
    carousel.addEventListener('mouseenter', stop);
    carousel.addEventListener('mouseleave', start);
    carousel.addEventListener('touchstart', (e) => { stop(); touchStartX = e.changedTouches[0].clientX; }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
      const delta = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(delta) > 30) show(delta < 0 ? (index + 1) % slides.length : (index - 1 + slides.length) % slides.length);
      start();
    }, { passive: true });
    show(0); start();
  });

  const pricing = { 'Hanging Glass Bottle':20.99, 'Wood Vent Clip':29.99, 'Starter Pack':39.90, '2x Vent Clip Combo':49.99, '2x Glass Bottle Combo':31.99 };
  const comparePrices = { 'Starter Pack':50.98, '2x Vent Clip Combo':59.98, '2x Glass Bottle Combo':41.98 };
  const subscriptionEligible = new Set(['Hanging Glass Bottle', 'Wood Vent Clip']);
  const subscriptionRate = 0.10;
  const comboSingles = {
    'Hanging Glass Bottle': { pairPrice: 31.99, savingsPerPair: 9.99 },
    'Wood Vent Clip': { pairPrice: 49.99, savingsPerPair: 9.99 }
  };
  const previewMap = {
    'L3af':'img-l3af', 'Musk':'img-musk', 'Nanaimo Bar':'img-nanaimo', 'Mystic Sand':'img-mystic', 'Compound X':'img-compound', 'Villain Arc':'img-villain'
  };

  const getCart = () => {
    try { return JSON.parse(localStorage.getItem(cartKey)) || []; } catch { return []; }
  };
  const setCart = (cart) => {
    localStorage.setItem(cartKey, JSON.stringify(cart));
    updateCartCount();
    renderCartPreview();
    renderCartPage();
  };
  const formatMoney = (n) => `$${n.toFixed(2)}`;
  const sanitize = (s = '') => String(s).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const updateCartCount = () => {
    const count = getCart().reduce((sum, item) => sum + Number(item.qty || 0), 0);
    document.querySelectorAll('.nav-cart-count').forEach(el => el.textContent = count);
  };

  const buildCartModel = (cart) => {
    let subtotal = 0;
    let subscriptionSavings = 0;
    const comboPool = { 'Hanging Glass Bottle': 0, 'Wood Vent Clip': 0 };
    const enriched = cart.map(item => {
      const qty = Number(item.qty || 1);
      const unitPrice = Number(item.price || pricing[item.type] || 0);
      const baseTotal = unitPrice * qty;
      subtotal += baseTotal;
      let lineSubscriptionSavings = 0;
      if (item.subscription && subscriptionEligible.has(item.type)) {
        lineSubscriptionSavings = baseTotal * subscriptionRate;
        subscriptionSavings += lineSubscriptionSavings;
      } else if (comboPool[item.type] !== undefined) {
        comboPool[item.type] += qty;
      }
      return { ...item, qty, unitPrice, baseTotal, lineSubscriptionSavings };
    });

    let comboSavings = 0;
    Object.entries(comboPool).forEach(([type, qty]) => {
      const cfg = comboSingles[type];
      comboSavings += Math.floor(qty / 2) * cfg.savingsPerPair;
    });

    const total = Math.max(0, subtotal - subscriptionSavings - comboSavings);
    return { items: enriched, subtotal, subscriptionSavings, comboSavings, total };
  };

  const renderCartPreview = () => {
    const preview = document.querySelector('[data-cart-preview]');
    if (!preview) return;
    const model = buildCartModel(getCart());
    preview.innerHTML = model.items.length
      ? `<div class="cart-preview-list">${model.items.slice(0, 3).map(item => `
          <div class="cart-preview-item">
            <span class="cart-preview-chip ${previewMap[item.scent] || 'img-l3af'}"></span>
            <div><strong>${sanitize(item.scent)}</strong><span>${sanitize(item.type)} · Qty ${item.qty}</span></div>
          </div>`).join('')}</div>
        <div class="cart-preview-total">Current total <strong>${formatMoney(model.total)}</strong></div>`
      : '<p class="body-copy">Your cart is empty. Build a set from any collection or scent page.</p>';
  };

  const renderCartPage = () => {
    const itemsRoot = document.querySelector('[data-cart-items]');
    const summaryRoot = document.querySelector('[data-cart-summary]');
    if (!itemsRoot || !summaryRoot) return;
    const model = buildCartModel(getCart());
    if (!model.items.length) {
      itemsRoot.innerHTML = '<div class="cart-empty"><h3 class="card-title">Your cart is empty.</h3><p class="body-copy">Build a set from any scent or collection page to see it here.</p><a class="btn-primary" href="collection.html">Explore collections</a></div>';
      summaryRoot.innerHTML = `<div class="cart-summary-card"><div class="summary-row"><span>Subtotal</span><strong>${formatMoney(0)}</strong></div><div class="summary-row total"><span>Total</span><strong>${formatMoney(0)}</strong></div></div>`;
      return;
    }

    itemsRoot.innerHTML = model.items.map(item => {
      const imageClass = previewMap[item.scent] || 'img-l3af';
      const helper = item.pair && (item.type.includes('Combo') || item.type === 'Starter Pack') ? `${sanitize(item.scent)} + ${sanitize(item.pair)}` : sanitize(item.scent);
      const subToggle = subscriptionEligible.has(item.type) ? `
        <label class="subscription-toggle">
          <input type="checkbox" data-cart-subscription="${item.id}" ${item.subscription ? 'checked' : ''}>
          <span>Preferred pricing · save 10% on recurring singles</span>
        </label>` : '';
      return `
        <article class="cart-item-card">
          <div class="cart-item-image ${imageClass}"></div>
          <div class="cart-item-copy">
            <div class="cart-item-meta">${sanitize(item.type)}</div>
            <h3 class="cart-item-title">${helper}</h3>
            <p class="cart-item-desc">${item.type === 'Wood Vent Clip' ? 'Includes one 5 ml refill bottle, one vent clip with refill stick, and one extra refill stick.' : item.type === 'Hanging Glass Bottle' ? '8 ml glass bottle, prefilled with the scent ordered.' : 'Bundle pricing already reflects set value.'}</p>
            ${subToggle}
            <div class="cart-line-row">
              <div class="cart-qty">
                <button type="button" class="qty-btn" data-cart-qty-minus="${item.id}">−</button>
                <span class="qty-value">${item.qty}</span>
                <button type="button" class="qty-btn" data-cart-qty-plus="${item.id}">+</button>
              </div>
              <button type="button" class="cart-remove" data-cart-remove="${item.id}">Remove</button>
            </div>
          </div>
          <div class="cart-item-price">
            <span>${formatMoney(item.baseTotal)}</span>
            ${item.lineSubscriptionSavings ? `<small>− ${formatMoney(item.lineSubscriptionSavings)} preferred pricing</small>` : ''}
          </div>
        </article>`;
    }).join('');

    const comboCopy = model.comboSavings ? `<div class="summary-row summary-note"><span>Cross-collection combo savings</span><strong>− ${formatMoney(model.comboSavings)}</strong></div>` : '';
    const subscriptionCopy = model.subscriptionSavings ? `<div class="summary-row summary-note"><span>Preferred pricing</span><strong>− ${formatMoney(model.subscriptionSavings)}</strong></div>` : '';
    summaryRoot.innerHTML = `
      <div class="cart-summary-card">
        <div class="summary-row"><span>Subtotal</span><strong>${formatMoney(model.subtotal)}</strong></div>
        ${subscriptionCopy}
        ${comboCopy}
        <div class="summary-row total"><span>Total</span><strong>${formatMoney(model.total)}</strong></div>
        <p class="config-note">Subscription applies to eligible singles only. Bundle savings still apply across collections for non-subscription single Glass Bottles and Wood Vent Clips.</p>
      </div>`;

    itemsRoot.querySelectorAll('[data-cart-remove]').forEach(btn => btn.addEventListener('click', () => {
      setCart(getCart().filter(item => item.id !== btn.dataset.cartRemove));
    }));
    itemsRoot.querySelectorAll('[data-cart-qty-plus]').forEach(btn => btn.addEventListener('click', () => {
      const cart = getCart().map(item => item.id === btn.dataset.cartQtyPlus ? { ...item, qty: Number(item.qty || 1) + 1 } : item);
      setCart(cart);
    }));
    itemsRoot.querySelectorAll('[data-cart-qty-minus]').forEach(btn => btn.addEventListener('click', () => {
      const cart = getCart().flatMap(item => {
        if (item.id !== btn.dataset.cartQtyMinus) return [item];
        const nextQty = Number(item.qty || 1) - 1;
        return nextQty <= 0 ? [] : [{ ...item, qty: nextQty }];
      });
      setCart(cart);
    }));
    itemsRoot.querySelectorAll('[data-cart-subscription]').forEach(input => input.addEventListener('change', () => {
      const cart = getCart().map(item => item.id === input.dataset.cartSubscription ? { ...item, subscription: input.checked } : item);
      setCart(cart);
    }));
  };

  updateCartCount();
  renderCartPreview();
  renderCartPage();

  document.querySelectorAll('[data-configurator]').forEach(config => {
    const typeButtons = Array.from(config.querySelectorAll('[data-type]'));
    const scentButtons = Array.from(config.querySelectorAll('[data-scent]'));
    const pairButtons = Array.from(config.querySelectorAll('[data-pair]'));
    const qtyValue = config.querySelector('[data-qty]');
    const priceEl = config.querySelector('[data-price]');
    const savingsEl = config.querySelector('[data-savings]');
    const summaryEl = config.querySelector('[data-summary]');
    const addBtn = config.querySelector('[data-add-cart]');
    const previewStage = config.closest('.configurator-stage')?.querySelector('[data-config-preview]');
    const previewTitle = config.closest('.configurator-stage')?.querySelector('[data-config-preview-title]');
    const previewCopy = config.closest('.configurator-stage')?.querySelector('[data-config-preview-copy]');
    let selectedType = config.dataset.defaultType || typeButtons[0]?.dataset.type;
    let selectedScent = config.dataset.defaultScent || scentButtons[0]?.dataset.scent;
    let selectedPair = pairButtons[0]?.dataset.pair || '';
    let qty = 1;

    const syncActive = () => {
      typeButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.type === selectedType));
      scentButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.scent === selectedScent));
      pairButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.pair === selectedPair));
    };
    const updatePreview = () => {
      if (!previewStage) return;
      Object.values(previewMap).forEach(cls => previewStage.classList.remove(cls));
      previewStage.classList.add(previewMap[selectedScent] || 'img-l3af');
      previewStage.classList.toggle('preview-glass', selectedType === 'Hanging Glass Bottle' || selectedType === '2x Glass Bottle Combo');
      previewStage.classList.toggle('preview-vent', selectedType === 'Wood Vent Clip' || selectedType === '2x Vent Clip Combo');
      if (previewTitle) previewTitle.textContent = selectedScent;
      if (previewCopy) previewCopy.textContent = `${selectedType}${selectedType.includes('Combo') || selectedType === 'Starter Pack' ? ` · paired with ${selectedPair}` : ''}`;
    };
    const update = () => {
      const unitPrice = pricing[selectedType] || 0;
      const total = unitPrice * qty;
      const compare = comparePrices[selectedType] ? (comparePrices[selectedType] - unitPrice) : 0;
      const isBundle = selectedType.includes('Combo') || selectedType === 'Starter Pack';
      const pairLabel = isBundle ? ` · paired with ${selectedPair}` : '';
      if (qtyValue) qtyValue.textContent = qty;
      if (priceEl) priceEl.textContent = formatMoney(total);
      if (savingsEl) savingsEl.textContent = compare > 0 ? `Bundle value saves ${formatMoney(compare)} per set.` : 'Cross-collection combo savings can be applied later in cart.';
      if (summaryEl) summaryEl.textContent = `${selectedType} · ${selectedScent}${pairLabel} · quantity ${qty}`;
      syncActive(); updatePreview();
    };
    typeButtons.forEach(btn => btn.addEventListener('click', () => { selectedType = btn.dataset.type; update(); }));
    scentButtons.forEach(btn => btn.addEventListener('click', () => { selectedScent = btn.dataset.scent; update(); }));
    pairButtons.forEach(btn => btn.addEventListener('click', () => { selectedPair = btn.dataset.pair; update(); }));
    config.querySelector('[data-qty-plus]')?.addEventListener('click', () => { qty += 1; update(); });
    config.querySelector('[data-qty-minus]')?.addEventListener('click', () => { qty = Math.max(1, qty - 1); update(); });
    addBtn?.addEventListener('click', () => {
      const cart = getCart();
      cart.push({
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: selectedType,
        scent: selectedScent,
        pair: selectedPair,
        qty,
        price: pricing[selectedType] || 0,
        subscription: false
      });
      setCart(cart);
      addBtn.textContent = 'Added to Cart';
      setTimeout(() => addBtn.textContent = 'Add to Cart', 1400);
    });
    update();
  });
});
