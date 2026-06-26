/* ══════════════════════════════════════════════════════════════
   SITA RAM DIWAN CHAND · HERITAGE EDITION — motion engine
   smooth scroll · ink draw-on engravings · letterpress reveals
   ══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const reduce   = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine     = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const hasGSAP  = typeof window.gsap !== 'undefined';
  const hasLenis = typeof window.Lenis !== 'undefined';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const lerp = (a, b, n) => a + (b - a) * n;

  /* ─────────── 1 · BILL OF FARE DATA ─────────── */
  /* NOTE: this hardcoded list is the OFFLINE FALLBACK only.
     On load we fetch the real menu from /api/menu (live backend) and replace it. */
  let MENU = [
    { c:'chole', ico:'🍛', name:'Chole Bhature with Aloo',  desc:'Two cloud-puffed bhature, slow-cooked chana & spiced aloo.', price:106, loved:true },
    { c:'chole', ico:'🫓', name:'Chole Bhature, no Aloo',   desc:'The purist plate — just chana & bhature, as it began in 1955.', price:106 },
    { c:'chole', ico:'🥣', name:'Single Chole Plate',       desc:'A bowl of our generational kabuli-chana masala.', price:53 },
    { c:'chole', ico:'🥔', name:'Single Aloo',              desc:'Soft, tangy, perfectly spiced potato.', price:53 },

    { c:'combo', ico:'🥤', name:'Two Bhature & Masala Shikanji', desc:'The corner-favourite — fizzy, spiced, filling.', price:337, loved:true },
    { c:'combo', ico:'🥛', name:'Two Bhature & Sweet Lassi',     desc:'Cooling, hand-churned lassi to balance the heat.', price:339 },
    { c:'combo', ico:'🍛', name:'Two Bhature & Chole Plate',     desc:'For the chana-devout — double the gravy.', price:321 },
    { c:'combo', ico:'🧂', name:'Two Bhature & Namkeen Lassi',   desc:'Salted, churned lassi — the connoisseur&rsquo;s pour.', price:339 },

    { c:'meal',  ico:'🍱', name:'Bhature & Lassi',    desc:'A complete solo feast with sweet lassi.', price:168 },
    { c:'meal',  ico:'🍱', name:'Bhature & Shikanji', desc:'Tangy lemon shikanji on the side.', price:163 },
    { c:'meal',  ico:'🥤', name:'Bhature & Cola',     desc:'The quick, chilled classic.', price:127 },

    { c:'drink', ico:'🥛', name:'Sweet Lassi',        desc:'Thick, hand-churned, crowned with malai.', price:62, loved:true },
    { c:'drink', ico:'🍋', name:'Masala Shikanji',    desc:'Tangy, fizzy, our house masala throughout.', price:58 },
    { c:'drink', ico:'🌿', name:'Lemon-Mint Ice Tea', desc:'Crisp, herby & cooling.', price:58 },
    { c:'drink', ico:'🧂', name:'Namkeen Lassi',      desc:'Salted, savoury, deeply traditional.', price:62 },

    { c:'pack',  ico:'🫙', name:'Chole, sealed (300g)', desc:'Ready-to-eat chana for your shelf.', price:105, was:135 },
    { c:'pack',  ico:'🥔', name:'Aaloo, sealed (300g)', desc:'Spiced aloo — heat & serve.', price:95,  was:125 },
    { c:'pack',  ico:'🫓', name:'Bhatura Mix',          desc:'Fry-fresh fluffy bhature at home.', price:141, was:175 },
    { c:'pack',  ico:'🍲', name:'Dal Makhni, sealed',   desc:'Overnight-simmered, restaurant-rich.', price:109, was:150 },

    { c:'sweet', ico:'🍪', name:'Choco Kaju Biscuit (400g)', desc:'Cashew-rich, cocoa-kissed tea-time gold.', price:243, was:380 },
    { c:'sweet', ico:'🧈', name:'Butter Kaju Biscuit (400g)', desc:'Melt-in-mouth pure-butter classic.', price:270, was:400 },
    { c:'sweet', ico:'🌾', name:'Whole Wheat Biscuit (400g)', desc:'Wholesome, lightly sweet, everyday crunch.', price:189, was:290 },
    { c:'sweet', ico:'🍮', name:'Gulab Jamun',                desc:'Warm, syrup-soaked, melt-on-the-tongue.', price:120, loved:true },
  ];
  let FILTERS = [
    { k:'all',   label:'The Whole Table' },
    { k:'chole', label:'Chole Bhature' },
    { k:'combo', label:'Combinations' },
    { k:'meal',  label:'Meal for One' },
    { k:'drink', label:'From the Churn' },
    { k:'pack',  label:'From the Pantry' },
    { k:'sweet', label:'Sweets & Biscuits' },
  ];
  let TAGS = { chole:'Signature', combo:'Combination', meal:'Meal for One', drink:'From the Churn', pack:'From the Pantry', sweet:'Sweet' };

  /* ─────────── 2 · CART STATE ─────────── */
  const cart = new Map();                              // id (index) -> qty
  const fmt = n => '₹' + n.toLocaleString('en-IN');
  const cartCount = () => [...cart.values()].reduce((a,b)=>a+b, 0);
  const cartTotal = () => [...cart].reduce((t,[id,q]) => t + MENU[id].price*q, 0);
  const saveCart = () => { try{ localStorage.setItem('srdc_cart', JSON.stringify([...cart])); }catch(_){} };
  const loadCart = () => { try{ (JSON.parse(localStorage.getItem('srdc_cart')||'[]')).forEach(([id,q]) => { if(MENU[+id] && q>0) cart.set(+id, q); }); }catch(_){} };

  const actionHTML = id => cart.get(id)
    ? `<div class="stepper"><button data-step="-1" data-id="${id}" aria-label="One less">−</button><span>${cart.get(id)}</span><button data-step="1" data-id="${id}" aria-label="One more">＋</button></div>`
    : `<button class="add" data-add="${id}"><span>Add</span><b>＋</b></button>`;

  /* ─────────── 3 · RENDER FOOD CARDS ─────────── */
  function buildMenu(){
    const grid = $('#grid'), filters = $('#filters');
    if(!grid) return;
    grid.innerHTML = MENU.map((m,i) => `
      <article class="food-card ${cart.has(i)?'in-cart':''}" data-cat="${m.c}" data-id="${i}" data-cursor="taste">
        ${m.was?`<span class="food-card__save">Save ₹${m.was-m.price}</span>`:''}
        <div class="food-card__badges">
          <span class="veg-dot" aria-hidden="true" title="Pure vegetarian"></span>
          <span class="food-card__tag">${TAGS[m.c]||''}</span>
          ${m.loved?`<span class="food-card__loved">♥ Loved</span>`:''}
        </div>
        <div class="food-card__ico">${m.img?`<img class="food-card__img" src="${m.img}" alt="${m.name}" loading="lazy" onerror="this.replaceWith(document.createTextNode('${m.ico||'🍽️'}'))">`:(m.ico||'🍽️')}</div>
        <h3 class="food-card__name">${m.name}</h3>
        <p class="food-card__desc">${m.desc}</p>
        <div class="food-card__foot">
          <span class="food-card__price">${m.was?`<s>₹${m.was}</s>`:''}<b>₹${m.price}</b></span>
          <div class="food-card__action" data-action="${i}">${actionHTML(i)}</div>
        </div>
      </article>`).join('');

    filters.innerHTML = FILTERS.map((f,i) =>
      `<button class="chipf ${i===0?'is-on':''}" data-k="${f.k}">${f.label}</button>`).join('');

    filters.addEventListener('click', e => {
      const b = e.target.closest('.chipf'); if(!b) return;
      $$('.chipf', filters).forEach(x => x.classList.toggle('is-on', x === b));
      const k = b.dataset.k;
      $$('.food-card', grid).forEach(c => c.classList.toggle('is-hidden', !(k==='all' || c.dataset.cat===k)));
      if(hasGSAP) gsap.fromTo('.food-card:not(.is-hidden)', { y:18, opacity:0 }, { y:0, opacity:1, duration:.5, stagger:.04, ease:'power3.out', overwrite:true });
      if(window.ScrollTrigger) ScrollTrigger.refresh();
    });

    grid.addEventListener('click', e => {
      const add = e.target.closest('[data-add]'), step = e.target.closest('[data-step]');
      if(add) changeQty(+add.dataset.add, 1, add);
      else if(step) changeQty(+step.dataset.id, +step.dataset.step);
    });
  }

  /* ─────────── 4 · CART OPERATIONS ─────────── */
  function changeQty(id, delta, pulse){
    const q = (cart.get(id)||0) + delta;
    if(q<=0) cart.delete(id); else cart.set(id, q);
    saveCart(); syncCard(id); updateCount(pulse); renderCart();
  }
  function syncCard(id){
    const card = $(`.food-card[data-id="${id}"]`); if(!card) return;
    card.classList.toggle('in-cart', cart.has(id));
    const act = $(`.food-card__action[data-action="${id}"]`, card);
    if(act) act.innerHTML = actionHTML(id);
  }
  function updateCount(pulse){
    const n = cartCount(), el = $('#cartCount'), btn = $('#cartBtn');
    if(el) el.textContent = n;
    if(btn) btn.classList.toggle('is-empty', n===0);
    if(hasGSAP && el && n>0) gsap.fromTo(el, { scale:.3 }, { scale:1, duration:.5, ease:'back.out(3)' });
    if(hasGSAP && pulse && pulse.isConnected) gsap.fromTo(pulse, { scale:.9 }, { scale:1, duration:.4, ease:'back.out(3)' });
  }
  function renderCart(){
    const wrap = $('#cartItems'); if(!wrap) return;
    if(cart.size === 0){
      wrap.innerHTML = `<div class="cart__empty"><span>🧺</span>Your thali is empty.<br>Add a plate from the menu below.</div>`;
    } else {
      wrap.innerHTML = [...cart].map(([id,q]) => { const m = MENU[id]; return `
        <div class="cart__item">
          <span class="cart__item-ico">${m.img?`<img src="${m.img}" alt="" loading="lazy">`:m.ico}</span>
          <div class="cart__item-info">
            <h4>${m.name}</h4>
            <div class="cart__item-line">₹${m.price} × ${q} = ${fmt(m.price*q)}</div>
            <div class="cart__item-actions">
              <div class="stepper"><button data-step="-1" data-id="${id}">−</button><span>${q}</span><button data-step="1" data-id="${id}">＋</button></div>
              <button class="cart__item-x" data-remove="${id}">Remove</button>
            </div>
          </div>
        </div>`; }).join('');
    }
    const tot = $('#cartTotal'); if(tot) tot.textContent = fmt(cartTotal());
  }

  /* ─────────── 5 · CART DRAWER ─────────── */
  const cartEl = $('#cart');
  function openCart(){ renderCart(); cartEl?.classList.add('is-open'); cartEl?.setAttribute('aria-hidden','false'); lenis?.stop(); }
  function closeCart(){ cartEl?.classList.remove('is-open'); cartEl?.setAttribute('aria-hidden','true'); lenis?.start(); }
  (function initCart(){
    loadCart();
    buildMenu();
    updateCount(); renderCart();
    $('#cartBtn')?.addEventListener('click', e => { e.preventDefault(); openCart(); });
    $('#cartClose')?.addEventListener('click', closeCart);
    $('#cartOverlay')?.addEventListener('click', closeCart);
    addEventListener('keydown', e => { if(e.key === 'Escape') closeCart(); });
    $('#cartItems')?.addEventListener('click', e => {
      const step = e.target.closest('[data-step]'), rm = e.target.closest('[data-remove]');
      if(step) changeQty(+step.dataset.id, +step.dataset.step);
      else if(rm){ const id = +rm.dataset.remove; cart.delete(id); saveCart(); syncCard(id); updateCount(); renderCart(); }
    });
    $('#cartCheckout')?.addEventListener('click', () => {
      if(cart.size === 0) return;
      startCheckout();
    });
  })();

  /* ─────────── 2c · AUTH + REAL CHECKOUT (orders go to the POS) ─────────── */
  const AUTH_KEY = 'srdc_auth';
  const getAuth   = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch(_){ return null; } };
  const setAuthLS = a  => { try { localStorage.setItem(AUTH_KEY, JSON.stringify(a)); } catch(_){} };
  const clearAuth = () => { try { localStorage.removeItem(AUTH_KEY); } catch(_){} };

  function refreshAuthBtn(){
    const b = $('#authBtn'); if(!b) return;
    const a = getAuth();
    b.textContent = a && a.user ? ('Hi, ' + String(a.user.user_name || 'You').split(' ')[0]) : 'Sign In';
    b.classList.toggle('is-in', !!a);
  }
  function openModal(sel){ const m = $(sel); if(!m) return; m.classList.add('is-open'); m.setAttribute('aria-hidden','false'); lenis?.stop(); }
  function closeModal(sel){ const m = $(sel); if(!m) return; m.classList.remove('is-open'); m.setAttribute('aria-hidden','true'); lenis?.start(); }

  $('#authBtn')?.addEventListener('click', () => {
    const a = getAuth();
    if(a){ if(confirm('Sign out of ' + (a.user.user_name || 'your account') + '?')){ clearAuth(); refreshAuthBtn(); } }
    else openModal('#authModal');
  });
  $$('[data-close-auth]').forEach(el => el.addEventListener('click', () => closeModal('#authModal')));
  $$('[data-close-co]').forEach(el => el.addEventListener('click', () => closeModal('#coModal')));
  addEventListener('keydown', e => { if(e.key === 'Escape'){ closeModal('#authModal'); closeModal('#coModal'); } });

  // Sign in
  $('#authForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#authMsg'), btn = $('#authSubmit');
    const mobile = $('#authMobile').value.trim(), password = $('#authPassword').value;
    msg.style.color = ''; msg.textContent = 'Signing in…'; btn.disabled = true;
    try {
      const r = await fetch('/api/heritage/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ mobile, password }) });
      const d = await r.json();
      if(d && d.status && d.data && d.data.jwt){
        setAuthLS({ jwt: d.data.jwt, user: d.user_data || {} });
        refreshAuthBtn(); msg.textContent = '';
        closeModal('#authModal');
        if(cart.size > 0) startCheckout();
      } else {
        msg.textContent = (d && d.msg) ? d.msg : 'Invalid mobile or password.';
      }
    } catch(_){ msg.textContent = 'Could not reach the server.'; }
    btn.disabled = false;
  });

  // Auth mode tabs (Password / OTP)
  $$('.auth__tab').forEach(tab => tab.addEventListener('click', () => {
    const mode = tab.dataset.mode;
    $$('.auth__tab').forEach(t => t.classList.toggle('is-on', t === tab));
    $$('.auth__pane').forEach(p => p.classList.toggle('is-hidden', p.dataset.pane !== mode));
  }));

  // Send OTP (SMS to registered mobile)
  $('#otpSend')?.addEventListener('click', async () => {
    const msg = $('#otpMsg'), btn = $('#otpSend');
    const mobile = $('#otpMobile').value.trim();
    if(!/^[0-9]{10}$/.test(mobile)){ msg.style.color = ''; msg.textContent = 'Enter a valid 10-digit mobile.'; return; }
    msg.style.color = ''; msg.textContent = 'Sending OTP…'; btn.disabled = true;
    try {
      const r = await fetch('/api/heritage/send-otp', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ mobile }) });
      const d = await r.json();
      if(d && d.status){
        $('#otpStep2').classList.remove('is-hidden');
        msg.style.color = 'var(--olive)'; msg.textContent = 'OTP sent by SMS to ' + mobile + '.';
      } else {
        msg.style.color = ''; msg.textContent = (d && d.msg) ? d.msg : 'Could not send OTP.';
      }
    } catch(_){ msg.textContent = 'Could not reach the server.'; }
    btn.disabled = false;
  });

  // Verify OTP + sign in
  $('#otpForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#otpMsg'), btn = $('#otpSubmit');
    const mobile = $('#otpMobile').value.trim(), otp = $('#otpCode').value.trim(), password = $('#otpPassword').value;
    if(otp === '' || password.length < 8){ msg.style.color = ''; msg.textContent = 'Enter the OTP and a password of 8+ characters.'; return; }
    msg.style.color = ''; msg.textContent = 'Verifying…'; btn.disabled = true;
    try {
      const r = await fetch('/api/heritage/login-otp', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ mobile, otp, password }) });
      const d = await r.json();
      if(d && d.status && d.data && d.data.jwt){
        setAuthLS({ jwt: d.data.jwt, user: d.user_data || {} });
        refreshAuthBtn(); msg.textContent = '';
        closeModal('#authModal');
        if(cart.size > 0) startCheckout();
      } else {
        msg.style.color = ''; msg.textContent = (d && d.msg) ? d.msg : 'Invalid OTP.';
      }
    } catch(_){ msg.textContent = 'Could not reach the server.'; }
    btn.disabled = false;
  });

  // ── Delivery localities (area -> charge + serving outlet) ──
  let LOCALITIES = [], selectedLoc = null, deliveryCharge = 0, localitiesLoaded = false;

  async function loadLocalities(){
    if(localitiesLoaded) return;
    try {
      const r = await fetch('/api/heritage/locations', { headers:{ 'Accept':'application/json' } });
      const d = await r.json();
      if(d && d.success && Array.isArray(d.localities)){
        LOCALITIES = d.localities;
        const dl = $('#coLocalityList');
        if(dl) dl.innerHTML = LOCALITIES.map(l =>
          `<option value="${String(l.location).replace(/"/g,'&quot;')}">${l.area} · ₹${l.charge}</option>`).join('');
        localitiesLoaded = true;
      }
    } catch(_){ /* leave empty; address still works */ }
  }

  function recomputeTotals(){
    const sub = cartTotal();
    if($('#coSub')) $('#coSub').textContent = fmt(sub);
    deliveryCharge = selectedLoc ? (selectedLoc.charge || 0) : 0;
    if($('#coDelivery')) $('#coDelivery').textContent = selectedLoc ? fmt(deliveryCharge) : '—';
    if($('#coTotal')) $('#coTotal').textContent = fmt(sub + deliveryCharge);
  }

  $('#coLocality')?.addEventListener('input', () => {
    const val = $('#coLocality').value.trim().toLowerCase();
    selectedLoc = LOCALITIES.find(l => String(l.location).trim().toLowerCase() === val) || null;
    const hint = $('#coLocalityHint');
    if(hint) hint.textContent = selectedLoc
      ? ('Served by ' + selectedLoc.outlet + ' · delivery ₹' + selectedLoc.charge)
      : (val ? 'Pick your area from the suggestions to calculate delivery.' : '');
    recomputeTotals();
  });

  // Begin checkout (require login first)
  function startCheckout(){
    if(cart.size === 0) return;
    const a = getAuth();
    if(!a){ closeCart(); openModal('#authModal'); return; }
    $('#coName').value   = a.user.user_name || '';
    $('#coMobile').value = a.user.mobile || '';
    selectedLoc = null;
    if($('#coLocality')) $('#coLocality').value = '';
    if($('#coLocalityHint')) $('#coLocalityHint').textContent = '';
    $('#coMsg').textContent = '';
    recomputeTotals();
    loadLocalities();
    closeCart(); openModal('#coModal');
  }

  // Confirm order -> sends to POS via the API
  $('#coForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const a = getAuth(); if(!a){ openModal('#authModal'); return; }
    const msg = $('#coMsg'), btn = $('#coSubmit');
    if(!selectedLoc){ msg.style.color = ''; msg.textContent = 'Please pick your delivery area from the suggestions.'; return; }
    msg.style.color = ''; msg.textContent = 'Placing your order…'; btn.disabled = true;
    const sub = cartTotal();
    const total = sub + deliveryCharge;
    const items = [...cart].map(([id,q]) => ({ item_id: MENU[id].id || '', name: MENU[id].name, qty: q }));
    const today = new Date().toISOString().slice(0,10);
    const order = {
      mobile: $('#coMobile').value.trim(), customer_name: $('#coName').value.trim(),
      total: total, order_amount: sub, delivery_charges: deliveryCharge,
      status: 'Payment Pending', delivery_status: 'Pending',
      outlet: selectedLoc.outlet, order_type: 'Delivery',
      area: selectedLoc.area, location: selectedLoc.location,
      discount: 0, delivery_date: today, delivery_time_slot: 'ASAP',
      channel: 'WEB', packing_charges: 0,
      order_instruction: $('#coNote').value.trim(), gst: 0,
      address: $('#coAddress').value.trim(), items
    };
    const finishOrder = (orderId, paymentId) => {
      const n = cartCount(), ids = [...cart.keys()];
      cart.clear(); saveCart(); updateCount(); ids.forEach(syncCard); renderCart();
      const paidLine = paymentId ? `<p class="co__ref">Paid ✓ · Payment ${paymentId}</p>` : '';
      $('#coForm').innerHTML = `<div class="cart__thanks"><span>❦</span><h4>Order Confirmed!</h4><p>Thank you, ${order.customer_name}. Your ${n} item${n>1?'s have':' has'} (₹${total}, incl. ₹${deliveryCharge} delivery) sent to the <b>${order.outlet}</b> kitchen.</p><p class="co__ref">Order ref: ${orderId || '—'}</p>${paidLine}</div>`;
    };
    try {
      // 1) create the order (also creates the Razorpay order) and get the pay key
      const r = await fetch('/api/heritage/order', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ token: a.jwt, order }) });
      const d = await r.json();
      if(!(d && d.status && d.order_id)){
        msg.textContent = (d && d.msg) ? d.msg : 'Could not create order. Please try again.';
        btn.disabled = false; return;
      }
      // 2) if Razorpay isn't available (offline), the order is still placed
      if(typeof Razorpay === 'undefined' || !d.paykey){
        finishOrder(d.order_id, '');
        return;
      }
      // 3) open the Razorpay payment popup
      msg.textContent = 'Opening secure payment…';
      const rzp = new Razorpay({
        key: d.paykey, order_id: d.order_id, amount: Math.round(total*100), currency: 'INR',
        name: 'Sita Ram Diwan Chand', description: 'Order ' + d.order_id,
        prefill: { name: order.customer_name, contact: order.mobile, email: (a.user.email || '') },
        theme: { color: '#7a2718' },
        handler: async function(resp){
          // 4) verify the payment signature server-side
          msg.style.color = ''; msg.textContent = 'Verifying payment…';
          try {
            const vr = await fetch('/api/heritage/verify', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature
            }) });
            const vd = await vr.json();
            if(vd && vd.valid){ finishOrder(d.order_id, resp.razorpay_payment_id); }
            else { msg.textContent = 'Payment could not be verified. If money was deducted it will be refunded.'; btn.disabled = false; }
          } catch(_){ msg.textContent = 'Could not verify payment.'; btn.disabled = false; }
        },
        modal: { ondismiss: function(){ msg.style.color = ''; msg.textContent = 'Payment cancelled — your order was not paid.'; btn.disabled = false; } }
      });
      rzp.on('payment.failed', function(){ msg.style.color = ''; msg.textContent = 'Payment failed. Please try again.'; btn.disabled = false; });
      rzp.open();
    } catch(_){ msg.textContent = 'Could not reach the server.'; btn.disabled = false; }
  });

  refreshAuthBtn();

  /* ─────────── 2b · LIVE MENU (real data from /api/menu) ─────────── */
  /* The demo menu above renders instantly as a fallback; here we upgrade it
     with the real categories/items/prices/photos from the backend. If the
     backend is unreachable (offline), the demo menu simply stays. */
  (function loadRealMenu(){
    fetch('/api/menu', { headers:{ 'Accept':'application/json' } })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if(!data || !data.success || !Array.isArray(data.items) || !data.items.length) return;
        MENU = data.items.map(it => ({
          c: it.c, name: it.name, desc: it.desc || '',
          price: +it.price || 0, img: it.img || '', ico:'🍽️', id: it.id || ''
        }));
        if(Array.isArray(data.filters) && data.filters.length){
          FILTERS = [{ k:'all', label:'The Whole Table' }].concat(data.filters);
          TAGS = {}; data.filters.forEach(f => { TAGS[f.k] = f.label; });
        }
        cart.clear(); saveCart();           // demo cart indices don't map to real items
        buildMenu(); updateCount(); renderCart();
        if(window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 250);
      })
      .catch(() => { /* offline / no backend -> keep demo menu */ });
  })();

  /* ─────────── 3 · DRAW-ON ENGRAVING UTILITY ─────────── */
  function setupDraw(els){
    return els.map(el => {
      if(typeof el.getTotalLength === 'function'){
        let len = 0; try { len = el.getTotalLength(); } catch(_){ len = 0; }
        if(len){ el.style.strokeDasharray = len; el.style.strokeDashoffset = len; return { el, len, type:'path' }; }
      }
      el.style.opacity = 0; return { el, type:'group' };
    });
  }
  const heroDraw  = setupDraw($$('.engrave .draw'));
  const craftDraw = setupDraw($$('.kadhai .cdraw'));

  function revealDraw(d){ if(d.type==='path') d.el.style.strokeDashoffset = 0; else d.el.style.opacity = 1; }

  /* ─────────── 4 · CUSTOM CURSOR ─────────── */
  if(fine && !reduce){
    const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
    const LABELS = { order:'order', taste:'taste', home:'home', hover:'' };
    let mx = innerWidth/2, my = innerHeight/2, rx = mx, ry = my;
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
    (function tick(){ rx = lerp(rx, mx, .18); ry = lerp(ry, my, .18);
      ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
      label.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
      requestAnimationFrame(tick); })();
    addEventListener('mousedown', () => cur.classList.add('is-down'));
    addEventListener('mouseup',   () => cur.classList.remove('is-down'));
    document.body.addEventListener('mouseover', e => {
      const t = e.target.closest('[data-cursor]');
      cur.classList.remove('is-hover','is-label'); label.textContent = '';
      if(!t) return;
      const v = t.dataset.cursor;
      if(LABELS[v]){ cur.classList.add('is-label'); label.textContent = LABELS[v]; }
      else cur.classList.add('is-hover');
    });
  }

  /* ─────────── 5 · MAGNETIC ─────────── */
  if(fine && !reduce){
    $$('.magnetic').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX-r.left-r.width/2)*0.28}px,${(e.clientY-r.top-r.height/2)*0.28}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ─────────── 6 · PRELOADER ─────────── */
  const loader = $('#loader'), num = $('#loaderNum');
  function finishLoad(){
    document.body.style.overflow = '';
    if(loader) loader.classList.add('is-done');
    startHero();
    if(window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 420);
  }
  (function runLoader(){
    if(reduce || !loader){ if(loader) loader.style.display='none'; heroDraw.forEach(revealDraw); finishLoad(); return; }
    document.body.style.overflow = 'hidden';
    loader.classList.add('counting');
    let v = 0;
    const t = setInterval(() => {
      v += Math.max(1, (100 - v) * 0.1);
      if(v >= 100){ v = 100; clearInterval(t); setTimeout(finishLoad, 420); }
      if(num) num.textContent = Math.round(v);
    }, 95);
  })();

  /* ─────────── 7 · HERO INTRO ─────────── */
  function startHero(){
    if(!hasGSAP){
      $$('.hero__title .w, .reveal-up, .hero__script').forEach(e => { e.style.opacity=1; e.style.transform='none'; });
      heroDraw.forEach(revealDraw); return;
    }
    const tl = gsap.timeline({ defaults:{ ease:'power4.out' } });
    tl.from('.hero__title .w', { yPercent:120, duration:1.05, stagger:.08 })
      .from('.hero__script', { opacity:0, y:18, rotate:-8, duration:.9 }, '-=.5')
      .to('.eyebrow, .hero__sub, .hero__cta, .hero__stats', { opacity:1, y:0, duration:.85, stagger:.1 }, '-=.8')
      .from('.seal', { scale:0, rotate:-60, opacity:0, duration:1, ease:'back.out(1.6)' }, '-=.6')
      .from('.hero__scroll', { opacity:0, y:12, duration:.7 }, '-=.4');
    $$('.eyebrow,.hero__sub,.hero__cta,.hero__stats').forEach(e => { e.style.opacity=0; e.style.transform='translateY(24px)'; });
    // ink draws itself
    heroDraw.forEach((d,i) => {
      if(d.type==='path') gsap.to(d.el, { strokeDashoffset:0, duration:1.5, ease:'power2.inOut', delay:.35 + i*0.035 });
      else gsap.to(d.el, { opacity:1, duration:.7, delay:.5 + i*0.04 });
    });
  }

  /* ─────────── 8 · HERO PARALLAX (pointer) ─────────── */
  if(fine && !reduce){
    const art = $('#heroArt'); let tx=0,ty=0,cx=0,cy=0;
    addEventListener('mousemove', e => { tx=(e.clientX/innerWidth-.5); ty=(e.clientY/innerHeight-.5); });
    (function move(){ cx=lerp(cx,tx,.05); cy=lerp(cy,ty,.05);
      if(art) art.style.transform = `translate(${cx*18}px,${cy*18}px)`;
      requestAnimationFrame(move); })();
  }

  /* ─────────── 9 · SMOOTH SCROLL ─────────── */
  let lenis = null;
  if(hasLenis && !reduce){
    lenis = new Lenis({ duration:1.2, easing:t => Math.min(1, 1.001 - Math.pow(2,-10*t)), smoothWheel:true });
    if(hasGSAP && window.ScrollTrigger){
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  const scrollTo = target => {
    if(lenis) lenis.scrollTo(target, { offset:-10 });
    else { const el = typeof target==='string'?$(target):target; el && el.scrollIntoView({ behavior:reduce?'auto':'smooth' }); }
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if(id.length < 2) return;
    const el = $(id); if(!el) return;
    e.preventDefault(); scrollTo(el); $('#nav').classList.remove('is-open');
  }));

  /* ─────────── 10 · NAV ─────────── */
  const nav = $('#nav'); let lastY = 0;
  const onScroll = y => {
    nav.classList.toggle('is-stuck', y > 40);
    if(y > lastY && y > 320) nav.classList.add('is-hidden'); else nav.classList.remove('is-hidden');
    lastY = y;
    const bar = $('.progress__bar');
    if(bar){ const h = document.documentElement.scrollHeight - innerHeight; bar.style.width = `${Math.min(100,(y/h)*100)}%`; }
  };
  if(lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive:true });
  $('#burger')?.addEventListener('click', () => nav.classList.toggle('is-open'));
  $('#toTop')?.addEventListener('click', () => scrollTo(0));

  /* ─────────── 11 · GSAP SCROLL SCENES ─────────── */
  if(hasGSAP && window.ScrollTrigger && !reduce){
    gsap.registerPlugin(ScrollTrigger);

    /* generic reveals */
    $$('.reveal-up').forEach(el => gsap.to(el, { opacity:1, y:0, duration:1, ease:'power3.out',
      scrollTrigger:{ trigger:el, start:'top 88%' } }));
    gsap.utils.toArray('.section-title, .section-sub, .menu__orn, .menu__assure, .menu__filters, .menu__foot, .kicker, .story__title, .story__lead, .cert__body, .cater__card h2, .cater__card p').forEach(el =>
      gsap.from(el, { y:36, opacity:0, duration:1, ease:'power3.out', scrollTrigger:{ trigger:el, start:'top 90%' } }));

    /* hero parallax on scroll */
    gsap.to('.hero__art', { yPercent:14, ease:'none', scrollTrigger:{ trigger:'.hero', start:'top top', end:'bottom top', scrub:1 } });
    gsap.to('.hero__copy', { yPercent:-10, opacity:.4, ease:'none', scrollTrigger:{ trigger:'.hero', start:'top top', end:'bottom top', scrub:1 } });

    /* ticker reacts to scroll */
    const track = $('.strip__track');
    if(track){
      const base = gsap.to(track, { xPercent:-50, repeat:-1, duration:26, ease:'none' });
      ScrollTrigger.create({ trigger:'.strip', start:'top bottom', end:'bottom top',
        onUpdate:self => { base.timeScale((self.direction===1?1:-1) * (1 + Math.abs(self.getVelocity()/360))); } });
    }

    /* certificate medal + signatures */
    gsap.from('.cert__sig', { y:26, opacity:0, duration:.9, stagger:.15, ease:'power3.out', scrollTrigger:{ trigger:'.cert__sign', start:'top 86%' } });
    gsap.from('.cert__medal', { scale:0, rotate:-90, opacity:0, duration:1, ease:'back.out(1.6)', scrollTrigger:{ trigger:'.cert__sign', start:'top 86%' } });

    /* tins + boards reveal */
    gsap.utils.toArray('.tin, .board, .vow, .quote').forEach((el,i) => gsap.from(el, { y:54, opacity:0, duration:.9, ease:'power3.out',
      scrollTrigger:{ trigger:el, start:'top 90%' }, delay:(i%4)*0.05 }));

    /* food cards reveal */
    ScrollTrigger.batch('.food-card', { start:'top 92%',
      onEnter:b => gsap.from(b, { y:46, opacity:0, duration:.8, stagger:.07, ease:'power3.out', overwrite:true }) });

    /* footer giant parallax */
    gsap.to('.foot__giant', { yPercent:-18, ease:'none', scrollTrigger:{ trigger:'.foot', start:'top bottom', end:'bottom bottom', scrub:1 } });

    /* counters (year ticks up like an odometer) */
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count;
      const obj = { v:0 };
      ScrollTrigger.create({ trigger:el, start:'top 94%', once:true, onEnter:() => {
        gsap.to(obj, { v:end, duration:1.6, ease:'power2.out', onUpdate(){ el.textContent = Math.round(obj.v); } });
      }});
    });

    /* ── responsive scenes ── */
    const mm = gsap.matchMedia();

    /* DESKTOP / tablet ≥769px */
    mm.add('(min-width: 769px)', () => {
      /* STORY — horizontal album */
      const hTrack = $('#hTrack'), hRail = $('#hRail');
      if(hTrack){
        const dist = () => hTrack.scrollWidth - innerWidth + parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')||60);
        const hMove = gsap.to(hTrack, { x:() => -dist(), ease:'none',
          scrollTrigger:{ trigger:'.story', start:'top top', end:() => `+=${dist()+innerHeight*0.5}`,
            pin:'.story__pin', scrub:1, invalidateOnRefresh:true,
            onUpdate:self => { if(hRail) hRail.style.width = `${self.progress*100}%`; } } });
        $$('.leaf').forEach(leaf => gsap.from(leaf, { opacity:0, y:40, duration:.6, ease:'power2.out',
          scrollTrigger:{ trigger:leaf, containerAnimation:hMove, start:'left 90%' } }));
      }

      /* CRAFT — pinned: engraving draws, then headlines turn */
      const craftH = $$('.craft__h');
      if(craftH.length){
        const ct = gsap.timeline({ scrollTrigger:{ trigger:'.craft', start:'top top', end:'+=360%', pin:'.craft__sticky', scrub:1 } });
        craftDraw.forEach((d,i) => {
          if(d.type==='path') ct.to(d.el, { strokeDashoffset:0, duration:1.1, ease:'none' }, i*0.03);
          else ct.to(d.el, { opacity:1, duration:.5 }, i*0.03);
        });
        gsap.set(craftH[0], { opacity:1, y:0 });
        craftH.forEach((h,i) => {
          const at = 2 + i*1.1;
          if(i>0) ct.fromTo(h, { opacity:0, y:54 }, { opacity:1, y:0, duration:.9 }, at);
          if(i<craftH.length-1) ct.to(h, { opacity:0, y:-54, duration:.9 }, at+0.95);
        });
      }
    });

    /* MOBILE ≤768px */
    mm.add('(max-width: 768px)', () => {
      $$('.leaf').forEach(leaf => gsap.from(leaf, { y:40, opacity:0, duration:.8, ease:'power3.out',
        scrollTrigger:{ trigger:leaf, start:'top 90%' } }));
      $$('.craft__h').forEach(h => gsap.from(h, { y:32, opacity:0, duration:.8, ease:'power3.out',
        scrollTrigger:{ trigger:h, start:'top 90%' } }));
      craftDraw.forEach((d,i) => {
        if(d.type==='path') gsap.fromTo(d.el, { strokeDashoffset:d.len }, { strokeDashoffset:0, duration:1.4, ease:'power2.inOut', delay:i*0.03,
          scrollTrigger:{ trigger:'.craft', start:'top 72%' } });
        else gsap.to(d.el, { opacity:1, duration:.7, delay:i*0.04, scrollTrigger:{ trigger:'.craft', start:'top 72%' } });
      });
    });

  } else {
    /* reduced-motion / no-GSAP fallback */
    $$('.reveal-up,.hero__script').forEach(e => { e.style.opacity=1; e.style.transform='none'; });
    $$('.craft__h').forEach((h,i) => { h.style.opacity=1; });
    heroDraw.forEach(revealDraw); craftDraw.forEach(revealDraw);
    $$('[data-count]').forEach(el => el.textContent = el.dataset.count);
  }

  /* ─────────── 12 · NEWSLETTER ─────────── */
  $('#ctaForm')?.addEventListener('submit', () => {
    $('#ctaDone')?.classList.add('is-on');
    const inp = $('#ctaForm input'); if(inp) inp.value = '';
  });

  /* ─────────── 13 · refresh on load ─────────── */
  addEventListener('load', () => { if(window.ScrollTrigger) ScrollTrigger.refresh(); });
})();
