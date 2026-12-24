/* =====================================================================
   YOURS — storefront UI shared by index / category / product pages
   ===================================================================== */
(function (global) {
  'use strict';
  var D = global.YoursData;
  var esc = D.esc, money = D.money;

  var state = { catalog: null, page: 'home', activeCategory: null, listeners: [] };

  /* ---------------- Tiny helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }
  function waNumber() { return (state.catalog && state.catalog.settings.whatsapp) || D.CONFIG.defaults.whatsapp; }
  function minShip() { return D.minShipping(state.catalog); }
  function zoneFor(gov) { return D.shippingZoneFor(state.catalog, gov); }
  function currentGov() { var g = document.getElementById('fGov'); return g ? g.value : ''; }
  function waLink(text) { return 'https://wa.me/' + waNumber() + (text ? '?text=' + encodeURIComponent(text) : ''); }

  var WA_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  var CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 016 0"/></svg>';

  /* ---------------- Toast ---------------- */
  function toast(msg, action) {
    var wrap = $('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button type="button">' + esc(action.label) + '</button>' : '');
    if (action) on(t.querySelector('button'), 'click', function () { t.remove(); action.fn(); });
    wrap.appendChild(t);
    setTimeout(function () { t.remove(); }, action ? 4500 : 2600);
  }

  /* ---------------- Overlays ---------------- */
  var openLayers = [];
  function lockScroll() { document.body.classList.toggle('no-scroll', openLayers.length > 0); }
  function openLayer(name) { if (openLayers.indexOf(name) === -1) openLayers.push(name); lockScroll(); }
  function closeLayer(name) { openLayers = openLayers.filter(function (n) { return n !== name; }); lockScroll(); }

  /* ================= HEADER + MENU ================= */
  function injectChrome() {
    if ($('#siteMenu')) return;
    var html =
      '<div class="overlay" id="menuOverlay"></div>' +
      '<nav class="menu-panel" id="siteMenu" aria-label="القائمة الرئيسية" aria-hidden="true">' +
        '<div class="menu-head"><span class="menu-head-title">✦ YOURS</span>' +
        '<button class="menu-close" type="button" data-close-menu aria-label="إغلاق القائمة">✕</button></div>' +
        '<div class="menu-body" id="menuBody"></div>' +
        '<div class="menu-foot"><a class="menu-wa" data-wa-link target="_blank" rel="noopener">' + WA_SVG + ' استفسري على واتساب</a></div>' +
      '</nav>' +
      '<div class="overlay" id="cartOverlay"></div>' +
      '<aside class="cart-drawer" id="cartDrawer" aria-label="سلة الطلب" aria-hidden="true">' +
        '<div class="drawer-head"><h3>🛒 طلبك</h3><button class="drawer-close" type="button" data-close-cart aria-label="إغلاق السلة">✕</button></div>' +
        '<div class="drawer-body" id="cartBody"></div>' +
        '<div class="drawer-foot" id="cartFoot"></div>' +
      '</aside>' +
      '<div class="sheet-overlay" id="pickerOverlay"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="pickerTitle">' +
        '<div class="sheet-head"><h3 id="pickerTitle">أضف منتج للطلب</h3><button class="round-close" type="button" data-close-picker aria-label="إغلاق">✕</button></div>' +
        '<div class="tabs" id="pickerTabs"></div>' +
        '<div class="sheet-body"><div class="pick-grid" id="pickerGrid"></div></div>' +
        '<div class="sheet-foot"><button class="btn btn-gold btn-block" type="button" data-close-picker>تم</button></div>' +
      '</div></div>';
    var holder = document.createElement('div');
    holder.innerHTML = html;
    while (holder.firstChild) document.body.appendChild(holder.firstChild);
    injectCheckout();
  }

  function renderMenu() {
    var body = $('#menuBody');
    if (!body) return;
    var cat = state.catalog;
    var items = '<a class="menu-item' + (state.page === 'home' ? ' active' : '') + '" href="index.html">' +
      '<span class="menu-item-icon">🏠</span><span class="menu-item-text">الرئيسية</span></a>';
    items += '<div class="menu-label">الأصناف</div>';
    if (!cat) {
      items += '<div class="menu-item" style="opacity:.5">⏳ جاري التحميل...</div>';
    } else {
      D.visibleCategories(cat).forEach(function (c) {
        var count = D.productsOf(cat, c.id).length;
        items += '<a class="menu-item' + (state.activeCategory === c.id ? ' active' : '') + '" href="category.html?c=' + encodeURIComponent(c.id) + '">' +
          '<span class="menu-item-icon">' + esc(c.icon) + '</span>' +
          '<span class="menu-item-text">' + esc(D.pick(c, 'name')) + '<span class="menu-item-sub">' + count + ' منتج' + (c.tagline ? ' — ' + esc(D.pick(c, 'tagline')) : '') + '</span></span>' +
          (c.price ? '<span class="menu-item-price">' + money(c.price) + '</span>' : '') + '</a>';
      });
    }
    items += '<div class="menu-label">معلومات تهمك</div>' +
      '<a class="menu-item' + (state.page === 'shipping' ? ' active' : '') + '" href="shipping.html"><span class="menu-item-icon">🚚</span><span class="menu-item-text">الشحن والتوصيل<span class="menu-item-sub">المصاريف حسب المحافظة ومدة التوصيل</span></span></a>' +
      '<a class="menu-item' + (state.page === 'returns' ? ' active' : '') + '" href="returns.html"><span class="menu-item-icon">🔄</span><span class="menu-item-text">الاستبدال والاسترجاع<span class="menu-item-sub">عاين قبل ما تستلم</span></span></a>';
    body.innerHTML = items;
  }

  function setMenu(open) {
    var panel = $('#siteMenu'), overlay = $('#menuOverlay'), btn = $('#hamburgerBtn');
    if (!panel) return;
    panel.classList.toggle('open', open); overlay.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (btn) { btn.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    if (open) { openLayer('menu'); var first = panel.querySelector('.menu-item'); if (first) first.focus({ preventScroll: true }); }
    else closeLayer('menu');
  }

  /* ================= CART ================= */
  var CART_KEY = 'yours_cart_v2';
  var cart = [];
  function loadCart() {
    try {
      // Carts saved under the storefront's previous key are carried over once.
      var raw = localStorage.getItem(CART_KEY), old = localStorage.getItem('sedra' + '_cart_v2');
      if (raw === null && old !== null) { raw = old; localStorage.setItem(CART_KEY, old); }
      if (old !== null) localStorage.removeItem('sedra' + '_cart_v2');
      cart = JSON.parse(raw || '[]');
    } catch (e) { cart = []; }
    if (!Array.isArray(cart)) cart = [];
    cart = cart.filter(function (i) { return i && i.productId && i.qty > 0; });
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
    renderCartUI();
    emit('cart');
  }
  function cartCount() { return cart.reduce(function (s, i) { return s + i.qty; }, 0); }
  function lineTotal(i) { return i.price * i.qty; }
  // The offer counts every piece of the category together, even different designs:
  // e.g. 3 different back-support mats = 2 for 1799 + one extra at 900.
  function cartPricing() {
    var cat = state.catalog;
    var groups = {}, gross = 0;
    cart.forEach(function (i) {
      gross += i.price * i.qty;
      if (!cat) return;
      var p = D.productById(cat, i.productId);
      if (!p || p.price) return;                 // a product with its own price stays outside the offer
      var c = D.categoryById(cat, p.categoryId);
      var b = c && c.bundle;
      if (!b) return;
      var g = groups[p.categoryId] = groups[p.categoryId] || { qty: 0, unit: c.price, bundle: b, name: c.shortName || c.name };
      g.qty += i.qty;
    });
    var discount = 0, offers = [];
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      var plain = g.unit * g.qty;
      var withOffer = g.qty >= g.bundle.minQty
        ? g.bundle.total + (g.qty - g.bundle.minQty) * (g.bundle.extraUnit > 0 ? g.bundle.extraUnit : g.unit)
        : plain;
      if (withOffer < plain) { discount += plain - withOffer; offers.push({ name: g.name, qty: g.qty, saved: plain - withOffer }); }
    });
    return { gross: gross, discount: discount, net: gross - discount, offers: offers };
  }
  function cartSubtotal() { return cartPricing().net; }
  function snapshotItem(p, qty) {
    var cat = state.catalog, c = D.categoryById(cat, p.categoryId) || {};
    return { productId: p.id, categoryId: p.categoryId, categoryName: c.name || '', name: p.name, color: p.color || '',
      // The Arabic names above stay as the order record: the shop reads the
      // Telegram message and the packing list in Arabic whatever the customer
      // was browsing in. These are the same names for showing her the cart.
      nameEn: p.nameEn || '', categoryNameEn: c.nameEn || '', colorEn: p.colorEn || '',
      img: p.mainImg, price: D.effectivePrice(cat, p), qty: qty,
      isSet: p.isSet === true,
      // what is actually inside the box, so the order and the packing list are explicit
      contents: p.isSet ? (p.items || []).map(function (x) { return x.name; }) : null,
      contentsEn: p.isSet ? (p.items || []).map(function (x) { return x.nameEn || x.name; }) : null };
  }
  // What the customer is shown, in the language she picked. The order record
  // itself is never rewritten; only the display reads these.
  function itemName(i) { return (D.isEn() && i.nameEn) ? i.nameEn : i.name; }
  function itemCatName(i) { return (D.isEn() && i.categoryNameEn) ? i.categoryNameEn : i.categoryName; }
  function itemContents(i) { return (D.isEn() && i.contentsEn && i.contentsEn.length) ? i.contentsEn : (i.contents || []); }
  function addToCart(productId, qty, silent) {
    var cat = state.catalog; if (!cat) return false;
    var p = D.buyableById(cat, productId);
    if (!D.isBuyable(cat, p)) { toast('المنتج ده مش متاح حالياً'); return false; }
    qty = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));
    var existing = cart.filter(function (i) { return i.productId === p.id; })[0];
    if (existing) existing.qty = Math.min(99, existing.qty + qty);
    else cart.push(snapshotItem(p, qty));
    saveCart();
    if (global.YoursPixel) YoursPixel.addToCart(D, cat, p, qty);
    var badge = $('#cartCount');
    if (badge) { badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
    if (!silent) toast('اتضاف "' + D.pick(p, 'name') + '" للطلب', { label: 'عرض الطلب', fn: openCart });
    return true;
  }
  function setQty(productId, qty) {
    cart.forEach(function (i) { if (i.productId === productId) i.qty = Math.max(1, Math.min(99, qty)); });
    saveCart();
  }
  function removeItem(productId) { cart = cart.filter(function (i) { return i.productId !== productId; }); saveCart(); }
  function inCartQty(productId) { var i = cart.filter(function (x) { return x.productId === productId; })[0]; return i ? i.qty : 0; }

  function reconcileCart() {
    var cat = state.catalog; if (!cat) return;
    var removed = [];
    cart = cart.filter(function (item) {
      var p = D.buyableById(cat, item.productId);
      if (!p) { if (cat.source === 'live') { removed.push(item.name); return false; } return true; }
      if (!D.isBuyable(cat, p)) { removed.push(item.name); return false; }
      var fresh = snapshotItem(p, item.qty);
      Object.keys(fresh).forEach(function (k) { item[k] = fresh[k]; });
      return true;
    });
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
    if (removed.length) toast('اتشال من طلبك لأنه مش متاح حالياً: ' + removed.join('، '));
  }

  function lineItemHTML(i) {
    return '<div class="line-item">' +
      '<div class="line-img">' + D.imgTag(i.img, { alt: itemName(i), variant: 't' }) + '</div>' +
      '<div><div class="line-cat">' + esc(itemCatName(i)) + '</div><div class="line-name">' + esc(itemName(i)) + '</div>' +
      (i.isSet && itemContents(i).length
        ? '<div class="line-contents">' + itemContents(i).map(function (t) { return esc(t); }).join(' · ') + '</div>' : '') +
      '<div class="line-price">' + money(i.price) + (i.isSet ? ' للمجموعة' : ' للقطعة') + '</div>' +
      '<button class="line-remove" type="button" data-remove="' + esc(i.productId) + '">إزالة</button></div>' +
      '<div class="line-side"><div class="qty" role="group" aria-label="الكمية">' +
        '<button type="button" data-qty="' + esc(i.productId) + '" data-delta="1" aria-label="زيادة">+</button>' +
        '<span>' + i.qty + '</span>' +
        '<button type="button" data-qty="' + esc(i.productId) + '" data-delta="-1" aria-label="تقليل">−</button></div>' +
      '<div class="line-total">' + money(lineTotal(i)) + '</div></div>' +
    '</div>';
  }

  function renderCartUI() {
    var n = cartCount();
    var badge = $('#cartCount');
    if (badge) { badge.textContent = n; badge.hidden = n === 0; }
    var body = $('#cartBody'), foot = $('#cartFoot');
    if (!body) return;
    if (!cart.length) {
      body.innerHTML = '<div class="drawer-empty"><div>🛒</div><p>طلبك فاضي لسه</p>' +
        '<button class="add-more-btn" type="button" data-open-picker>+ اختاري منتج</button></div>';
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = cart.map(lineItemHTML).join('') + cartUpgrades() +
      '<button class="add-more-btn" type="button" data-open-picker>+ أضيفي منتج تاني من أي صنف</button>';
    var pr = cartPricing();
    var sub = pr.net;
    foot.innerHTML =
      '<div class="totals-row"><span>المنتجات (' + n + ' قطعة)</span><span>' + money(pr.gross) + '</span></div>' +
      (pr.discount ? '<div class="totals-row offer-row"><span>🎁 خصم العرض (' + pr.offers.map(function (o) { return esc(o.name) + ' ×' + o.qty; }).join('، ') + ')</span><span>− ' + money(pr.discount) + '</span></div>' : '') +
      '<div class="totals-row"><span>الشحن</span><span>حسب المحافظة (من ' + money(minShip()) + ')</span></div>' +
      '<div class="totals-row grand"><span>الإجمالي</span><span>' + money(sub) + ' + الشحن</span></div>' +
      '<div class="drawer-actions"><button class="btn btn-gold btn-block" type="button" data-checkout>✅ إتمام الطلب</button>' +
      '<button class="btn btn-outline btn-block btn-sm" type="button" data-close-cart>كمّلي تسوق</button></div>';
    D.hydrateMedia(body);
  }

  function setCart(open) {
    var d = $('#cartDrawer'), o = $('#cartOverlay');
    if (!d) return;
    d.classList.toggle('open', open); o.classList.toggle('open', open);
    d.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) { renderCartUI(); openLayer('cart'); } else closeLayer('cart');
  }
  function openCart() { setMenu(false); setCart(true); }

  /* ================= PICKER ================= */
  var pickerCat = null;
  function pickerCats() {
    var cat = state.catalog;
    return D.visibleCategories(cat).filter(function (c) {
      return (D.isSetCategory(c) && D.isBuyable(cat, D.setProductOf(cat, c))) || D.productsOf(cat, c.id).some(function (p) { return D.isBuyable(cat, p); });
    });
  }
  function openPicker(categoryId) {
    var cat = state.catalog; if (!cat) return;
    var cats = pickerCats();
    pickerCat = categoryId || state.activeCategory || (cats[0] && cats[0].id);
    renderPicker();
    $('#pickerOverlay').classList.add('open');
    openLayer('picker');
  }
  function closePicker() { $('#pickerOverlay').classList.remove('open'); closeLayer('picker'); }
  function renderPicker() {
    var cat = state.catalog;
    var cats = pickerCats();
    if (!cats.some(function (c) { return c.id === pickerCat; }) && cats[0]) pickerCat = cats[0].id;
    $('#pickerTabs').innerHTML = cats.map(function (c) {
      return '<button type="button" class="tab' + (c.id === pickerCat ? ' active' : '') + '" data-picker-tab="' + esc(c.id) + '">' +
        esc(c.icon) + ' ' + esc(c.shortName || D.pick(c, 'name')) + '<small>' + money(c.price) + '</small></button>';
    }).join('');
    var c = D.categoryById(cat, pickerCat);
    // only what can actually be ordered: the collection itself, plus any solo product
    var list = [];
    if (c) {
      if (D.isSetCategory(c)) list.push(D.setProductOf(cat, c));
      D.productsOf(cat, c.id).forEach(function (p) { if (!D.isSetCategory(c) || p.solo) list.push(p); });
      list = list.filter(function (p) { return D.isBuyable(cat, p); });
    }
    $('#pickerGrid').innerHTML = list.length ? list.map(function (p) {
      var q = inCartQty(p.id);
      return '<button type="button" class="pick-item' + (q ? ' in-cart' : '') + (p.isSet ? ' pick-set' : '') + '" data-pick="' + esc(p.id) + '">' +
        '<div class="p-img' + (c.imageFit === 'contain' ? ' fit-contain' : '') + '" style="--ratio:' + c.cardRatio + ';--fit:' + c.imageFit + '">' +
        D.imgTag(p.mainImg, { alt: D.pick(p, 'name'), variant: 't' }) + '</div>' +
        '<div class="pick-info"><div class="pick-name">' + esc(D.pick(p, 'name')) + '</div>' +
        '<div class="pick-state">' + (q ? '✓ في الطلب (' + q + ')' : money(D.effectivePrice(cat, p))) + '</div></div></button>';
    }).join('') : '<div class="empty-note" style="grid-column:1/-1">مفيش منتجات في الصنف ده حالياً</div>';
    D.hydrateMedia($('#pickerGrid'));
  }

  /* ================= CHECKOUT ================= */
  var EGYPT = {
    "القاهرة": ["مدينة نصر","النزهة","المطرية","حلوان","المعادي","مصر الجديدة","عين شمس","شبرا","الزيتون","السلام","الأميرية","المرج","المقطم","دار السلام","الوايلي","الخليفة","الموسكي","الجمالية","عابدين","بولاق","الساحل","روض الفرج","الزاوية الحمراء","الظاهر","باب الشعرية","الأزبكية","وسط القاهرة","التجمع الخامس","الشروق","مدينتي","بدر","القاهرة الجديدة"],
    "الجيزة": ["الجيزة","إمبابة","بولاق الدكرور","الدقي","الهرم","فيصل","العجوزة","الزمالك","أكتوبر","الشيخ زايد","الواحات البحرية","أبو النمرس","العياط","أوسيم","كرداسة","منشأة القناطر","الصف","أطفيح","الحوامدية"],
    "الإسكندرية": ["الإسكندرية","المنتزه","سيدي جابر","باب شرق","اللبان","الجمرك","الأنفوشي","المنشية","كرموز","العامرية","برج العرب","أبو قير","الدخيلة","العجمي","البيطاش","المكس","سيدي كرير"],
    "القليوبية": ["بنها","شبرا الخيمة","القناطر الخيرية","كفر شكر","طوخ","قليوب","الخانكة","الخصوص","أبو زعبل","بسوس","مسطرد","العبور"],
    "الشرقية": ["الزقازيق","أبو حماد","أبو كبير","بلبيس","الصالحية الجديدة","القنايات","الحسينية","فاقوس","مشتول السوق","كفر صقر","السنبلاوين","العاشر من رمضان","هيهيا","منيا القمح","أولاد صقر","الإبراهيمية"],
    "الدقهلية": ["المنصورة","ميت غمر","أجا","بلقاس","دكرنس","شربين","طلخا","المطرية","منية النصر","نبروه","ميت سلسيل","الجمالية","بني عبيد"],
    "المنوفية": ["شبين الكوم","أشمون","الباجور","بركة السبع","تلا","الشهداء","قويسنا","منوف","السادات"],
    "الغربية": ["طنطا","المحلة الكبرى","سمنود","بسيون","زفتى","كفر الزيات","السنطة","قطور"],
    "كفر الشيخ": ["كفر الشيخ","بلطيم","برج البرلس","دسوق","الرياض","سيدي سالم","فوه","قلين","مطوبس","بيلا","الحامول"],
    "البحيرة": ["دمنهور","أبو حمص","أبو المطامير","حوش عيسى","الدلنجات","الرحمانية","رشيد","شبراخيت","إيتاي البارود","كفر الدوار","كوم حمادة","المحمودية","وادي النطرون","النوبارية","إدكو"],
    "الإسماعيلية": ["الإسماعيلية","أبو صوير","التل الكبير","فايد","القصاصين","القنطرة"],
    "السويس": ["السويس","عتاقة","الجناين"],
    "بورسعيد": ["بورسعيد","بورفؤاد","الزهور","الضواحي"],
    "دمياط": ["دمياط","الزرقا","فارسكور","كفر سعد","رأس البر","عزبة البرج","كفر البطيخ","السرو","دمياط الجديدة"],
    "بني سويف": ["بني سويف","ببا","الفشن","إهناسيا","الواسطى","سمسطا","بني سويف الجديدة"],
    "الفيوم": ["الفيوم","أبشواي","إطسا","سنورس","طامية","يوسف الصديق"],
    "المنيا": ["المنيا","أبو قرقاص","بني مزار","دير مواس","سمالوط","مطاي","ملوي","العدوة","مغاغة"],
    "أسيوط": ["أسيوط","أبنوب","أبو تيج","البداري","الفتح","ديروط","القوصية","منفلوط","ساحل سليم"],
    "سوهاج": ["سوهاج","أخميم","البلينا","جرجا","دار السلام","الكوثر","المنشأة","ساقلتة","طما","طهطا"],
    "قنا": ["قنا","أبو تشت","الوقف","دشنا","فرشوط","نقادة","نجع حمادي","قفط","قوص"],
    "الأقصر": ["الأقصر","إسنا","أرمنت","البياضية","القرنة","الطود"],
    "أسوان": ["أسوان","إدفو","دراو","كوم أمبو","نصر النوبة"],
    "البحر الأحمر": ["الغردقة","الجونة","سفاجا","القصير","مرسى علم","رأس غارب"],
    "الوادي الجديد": ["الخارجة","الداخلة","الفرافرة","موط"],
    "مطروح": ["مطروح","الحمام","سيوة","الضبعة","العلمين"],
    "شمال سيناء": ["العريش","الشيخ زويد","بئر العبد","رفح","نخل"],
    "جنوب سيناء": ["الطور","أبو رديس","سانت كاترين","شرم الشيخ","دهب","نويبع","طابا"]
  };

  function injectCheckout() {
    var html =
    '<div class="modal-overlay" id="checkoutModal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle">' +
      '<div id="checkoutForm">' +
        '<div class="modal-header"><h2 id="checkoutTitle">تفاصيل طلبك</h2><button class="round-close" type="button" data-close-checkout aria-label="إغلاق">✕</button></div>' +
        '<div class="order-summary-box" id="checkoutSummary"></div>' +
        '<div class="payment-choice"><h4>💳 طريقة الدفع</h4><div class="payment-options">' +
          '<button type="button" class="payment-opt selected" data-pay="عند الاستلام"><div class="payment-opt-icon">💵</div><div class="payment-opt-label">الدفع عند الاستلام</div><div class="payment-opt-sub">كاش مع المندوب</div><div class="recommended-badge">عاين قبل ما تدفعي</div></button>' +
          '<button type="button" class="payment-opt" data-pay="تحويل إلكتروني" id="payTransfer" hidden><div class="payment-opt-icon">📱</div><div class="payment-opt-label">تحويل إلكتروني</div><div class="payment-opt-sub">إنستاباي / فودافون كاش</div><div class="recommended-badge">شحن بدون تحصيل</div></button>' +
        '</div>' +
        '<div class="pay-panel" id="payPanel" hidden>' +
          '<div class="pay-amount">المبلغ المطلوب تحويله: <b id="payAmount">—</b></div>' +
          '<div class="pay-tabs">' +
            '<button type="button" class="pay-tab active" data-pay-method="إنستاباي">إنستاباي</button>' +
            '<button type="button" class="pay-tab" data-pay-method="فودافون كاش">فودافون كاش / محفظة</button>' +
          '</div>' +
          '<div class="pay-body" id="payInstapay">' +
            '<a class="pay-link" id="instapayLink" href="#" target="_blank" rel="noopener">↗ افتح لينك إنستاباي وحوّل</a>' +
            '<div class="pay-copy">الحساب: <b id="instapayHandle" dir="ltr">—</b><button type="button" class="copy-btn" data-copy="instapayHandle">نسخ</button></div>' +
          '</div>' +
          '<div class="pay-body" id="payWallet" hidden>' +
            '<div class="pay-copy">حوّل على الرقم ده: <b id="walletNumber" dir="ltr">—</b><button type="button" class="copy-btn" data-copy="walletNumber">نسخ</button></div>' +
            '<div class="pay-note">فودافون كاش أو أي محفظة إلكترونية.</div>' +
          '</div>' +
          '<label class="receipt-box" id="receiptBox">' +
            '<input type="file" accept="image/*" id="fReceipt" hidden>' +
            '<span id="receiptLabel">📷 ارفع صورة إيصال التحويل</span>' +
            '<img id="receiptPreview" alt="صورة إيصال التحويل" hidden>' +
          '</label>' +
          '<div class="pay-note">بعد ما تحوّل، ارفع صورة التحويل. هنراجعها ونتواصل معاك لتأكيد الطلب، وهيتشحن <b>بدون تحصيل</b>.</div>' +
          '<a class="pay-wa" id="payWaBtn" target="_blank" rel="noopener" href="#">' + WA_SVG + ' قابلتك مشكلة في التحويل؟ كلمينا واتساب</a>' +
        '</div>' +
        '</div>' +
        '<div class="form-group" data-field="fName"><label class="form-label" for="fName">الاسم الكامل <span class="req">*</span></label><input type="text" class="form-input" id="fName" autocomplete="name" placeholder="اكتبي اسمك بالكامل"><div class="field-error">اكتبي اسمك</div></div>' +
        '<div class="form-group" data-field="fPhone"><label class="form-label" for="fPhone">رقم الموبايل <span class="req">*</span></label><input type="tel" class="form-input" id="fPhone" autocomplete="tel" inputmode="numeric" placeholder="01XXXXXXXXX" maxlength="14" dir="ltr" style="text-align:start"><div class="field-error">اكتبي رقم موبايل مصري صحيح من 11 رقم يبدأ بـ 01</div></div>' +
        '<div class="form-group"><label class="form-label" for="fPhone2">رقم موبايل تاني <span class="opt">(اختياري)</span></label><input type="tel" class="form-input" id="fPhone2" inputmode="numeric" placeholder="01XXXXXXXXX" maxlength="14" dir="ltr" style="text-align:start"></div>' +
        '<div class="form-group" data-field="fGov"><label class="form-label" for="fGov">المحافظة <span class="req">*</span></label><select class="form-select" id="fGov"><option value="">— اختر المحافظة —</option></select><div class="field-error">اختاري المحافظة</div></div>' +
        '<div class="form-group" data-field="fCity"><label class="form-label" for="fCity">المدينة / المركز <span class="req">*</span></label><select class="form-select" id="fCity" disabled><option value="">— اختر المحافظة الأول —</option></select><div class="field-error">اختاري المدينة</div></div>' +
        '<div class="form-group" data-field="fAddress"><label class="form-label" for="fAddress">العنوان بالتفصيل <span class="req">*</span></label><input type="text" class="form-input" id="fAddress" autocomplete="street-address" placeholder="الشارع، علامة مميزة، رقم العمارة والدور"><div class="field-error">اكتبي العنوان بالتفصيل</div></div>' +
        '<div class="form-group"><label class="form-label" for="fNotes">ملاحظات <span class="opt">(اختياري)</span></label><input type="text" class="form-input" id="fNotes" placeholder="مثلاً: ميعاد مناسب للتوصيل"></div>' +
        '<div class="form-group"><label class="form-label">موقعك على الخريطة <span class="opt">(اختياري)</span></label>' +
          '<button class="gps-btn" type="button" id="gpsBtn">📍 حددي موقعي تلقائياً</button><input type="hidden" id="fGPS">' +
        '</div>' +
        '<div class="policy-box"><strong>👀 معاينة قبل الاستلام:</strong> من حقك تفتحي الشحنة وتعايني المنتجات قدام المندوب قبل ما تدفعي. لو مش عاجباك ترجّعها وتدفع مصاريف الشحن بس. <a href="returns.html" target="_blank" rel="noopener">التفاصيل</a></div>' +
        '<div class="promo-box" id="promoBox">' +
          '<label class="form-label" for="fPromo">كود الخصم <span class="opt">(لو عندك)</span></label>' +
          '<div class="promo-row">' +
            '<input type="text" class="form-input" id="fPromo" autocomplete="off" spellcheck="false" placeholder="اكتبي الكود" maxlength="24" dir="ltr" style="text-align:start">' +
            '<button type="button" class="btn btn-dark" id="promoApply">تطبيق</button>' +
          '</div>' +
          '<div class="promo-msg" id="promoMsg"></div>' +
        '</div>' +
        '<div class="form-alert" id="checkoutAlert"></div>' +
        '<button class="btn btn-gold btn-block" type="button" id="submitOrderBtn">✅ تأكيد الطلب</button>' +
      '</div>' +
      '<div class="success-msg" id="checkoutSuccess">' +
        '<div class="success-icon">🎉</div><h3 id="successTitle">تم استلام طلبك!</h3>' +
        '<p>فريقنا هيتواصل معاك خلال 24 ساعة لتأكيد الطلب وميعاد التوصيل.</p>' +
        '<div class="order-code-box"><small>كود طلبك</small><strong id="orderCodeDisplay">—</strong><small>احتفظي بالكود ده لمتابعة طلبك</small></div>' +
        '<a class="success-wa" id="successWaBtn" href="#" target="_blank" rel="noopener">' + WA_SVG + ' أكدي طلبك على واتساب</a>' +
        '<button class="btn btn-outline btn-block" type="button" data-close-checkout>العودة للمتجر</button>' +
      '</div>' +
    '</div></div>';
    var holder = document.createElement('div');
    holder.innerHTML = html;
    document.body.appendChild(holder.firstChild);
    var gov = $('#fGov');
    Object.keys(EGYPT).forEach(function (g) { var o = document.createElement('option'); o.value = g; o.textContent = g; gov.appendChild(o); });
    on(gov, 'change', function () { fillCities(gov.value); clearFieldError('fGov'); renderCheckoutSummary(); renderPayPanel(); });
    on($('#fCity'), 'change', function () { clearFieldError('fCity'); });
    ['fName', 'fPhone', 'fAddress'].forEach(function (id) { on($('#' + id), 'input', function () { clearFieldError(id); }); });
    on($('#gpsBtn'), 'click', getLocation);
    on($('#submitOrderBtn'), 'click', submitOrder);
    on($('#promoApply'), 'click', applyPromo);
    on($('#fPromo'), 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } });
    on($('#fPromo'), 'input', function () { if (!promo) promoSay(''); });
    on($('#checkoutModal'), 'click', function (e) { if (e.target.id === 'checkoutModal') closeCheckout(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pay]'), function (b) {
      on(b, 'click', function () {
        selectedPayment = b.getAttribute('data-pay');
        Array.prototype.forEach.call(document.querySelectorAll('[data-pay]'), function (x) { x.classList.toggle('selected', x === b); });
        renderPayPanel();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pay-method]'), function (b) {
      on(b, 'click', function () { transferMethod = b.getAttribute('data-pay-method'); renderPayPanel(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
      on(b, 'click', function (e) {
        e.preventDefault();
        var val = ($('#' + b.getAttribute('data-copy')) || {}).textContent || '';
        if (navigator.clipboard) navigator.clipboard.writeText(val.trim()).then(function () { toast('تم نسخ: ' + val.trim()); }, function () {});
      });
    });
    on($('#fReceipt'), 'change', function (e) { setReceipt(e.target.files && e.target.files[0]); });
  }
  var selectedPayment = 'عند الاستلام';
  var transferMethod = 'إنستاباي';
  var receiptFile = null, receiptDataUrl = null;

  function payInfo() {
    var st = (state.catalog && state.catalog.settings) || {};
    return {
      instapayLink: st.instapayLink || '',
      instapayHandle: st.instapayHandle || '',
      wallet: st.walletNumber || ''
    };
  }
  function renderPayPanel() {
    var on = selectedPayment === 'تحويل إلكتروني';
    var panel = $('#payPanel');
    if (!panel) return;
    panel.hidden = !on;
    if (!on) return;
    var info = payInfo(), gov = currentGov();
    var total = cartSubtotal() + (gov ? zoneFor(gov).price : 0);
    $('#payAmount').textContent = gov ? money(total) : money(cartSubtotal()) + ' + الشحن (اختاري المحافظة)';
    $('#instapayLink').href = info.instapayLink || '#';
    $('#instapayLink').style.display = info.instapayLink ? '' : 'none';
    $('#instapayHandle').textContent = info.instapayHandle || '—';
    $('#walletNumber').textContent = info.wallet || '—';
    $('#payWaBtn').href = waLink('السلام عليكم، عندي مشكلة في تحويل قيمة الطلب');
    Array.prototype.forEach.call(document.querySelectorAll('[data-pay-method]'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-pay-method') === transferMethod);
    });
    $('#payInstapay').hidden = transferMethod !== 'إنستاباي';
    $('#payWallet').hidden = transferMethod === 'إنستاباي';
  }
  function setReceipt(file) {
    receiptFile = null; receiptDataUrl = null;
    var label = $('#receiptLabel'), prev = $('#receiptPreview');
    if (!file) { if (label) label.textContent = '📷 ارفع صورة إيصال التحويل'; if (prev) { prev.hidden = true; prev.src = ''; } return; }
    var img = new Image(), reader = new FileReader();
    reader.onload = function (e) {
      img.onload = function () {
        // shrink the screenshot so it uploads fast and stays small
        var max = 1000, sc = Math.min(1, max / Math.max(img.width, img.height));
        var cv = document.createElement('canvas');
        cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        receiptDataUrl = cv.toDataURL('image/jpeg', 0.75);
        cv.toBlob(function (b) { receiptFile = b; }, 'image/jpeg', 0.75);
        if (prev) { prev.src = receiptDataUrl; prev.hidden = false; }
        if (label) label.textContent = '✅ تم اختيار صورة الإيصال — اضغط لتغييرها';
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
  function fillCities(gov) {
    var city = $('#fCity');
    city.innerHTML = '<option value="">— اختر المدينة —</option>';
    city.disabled = !gov;
    (EGYPT[gov] || []).forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; city.appendChild(o); });
  }
  function setFieldError(id) { var g = document.querySelector('[data-field="' + id + '"]'); if (g) g.classList.add('has-error'); var el = $('#' + id); if (el) el.classList.add('error'); }
  function clearFieldError(id) { var g = document.querySelector('[data-field="' + id + '"]'); if (g) g.classList.remove('has-error'); var el = $('#' + id); if (el) el.classList.remove('error'); }

  var checkoutOpenedAt = 0;
  function renderCheckoutSummary() {
    var pr = cartPricing(), sub = pr.net, n = cartCount();
    $('#checkoutSummary').innerHTML = cart.map(function (i) {
      return '<div class="summary-item"><div class="s-img">' + D.imgTag(i.img, { alt: itemName(i), variant: 't' }) + '</div>' +
        '<span class="summary-item-name"><small>' + esc(itemCatName(i)) + '</small>' + esc(itemName(i)) +
          (i.isSet && itemContents(i).length ? '<em class="summary-contents">' + itemContents(i).map(function (t) { return esc(t); }).join(' · ') + '</em>' : '') + '</span>' +
        '<span class="summary-item-qty">×' + i.qty + '</span><span class="summary-item-price">' + money(lineTotal(i)) + '</span></div>';
    }).join('') +
    '<button class="summary-edit" type="button" data-edit-cart>تعديل الطلب أو إضافة منتج</button>' +
    '<div class="totals-row"><span>المنتجات (' + n + ' قطعة)</span><span>' + money(pr.gross) + '</span></div>' +
    (pr.discount ? '<div class="totals-row offer-row"><span>🎁 خصم العرض</span><span>− ' + money(pr.discount) + '</span></div>' : '') +
    (promo ? '<div class="totals-row offer-row"><span>🎟️ كود الخصم ' + esc(promo.code) + ' (' + promo.percent + '%)</span><span>− ' + money(promoCut()) + '</span></div>' : '') +
    (currentGov()
      ? '<div class="totals-row"><span>الشحن (' + esc(currentGov()) + ')</span><span>' + money(zoneFor(currentGov()).price) + '</span></div>' +
        '<div class="totals-row grand"><span>الإجمالي</span><span>' + money(payable() + zoneFor(currentGov()).price) + '</span></div>'
      : '<div class="totals-row"><span>الشحن</span><span>اختاري المحافظة تحت (من ' + money(minShip()) + ')</span></div>' +
        '<div class="totals-row grand"><span>الإجمالي</span><span>' + money(payable()) + ' + الشحن</span></div>');
    D.hydrateMedia($('#checkoutSummary'));
  }
/* ---------------- Discount code ---------------------------------------
     The code is checked against the hashes in the catalog settings, so the
     codes themselves are never shipped to the page. The discount applies to
     the products only, never to the shipping fee, and the order record and the
     shop's message both carry the code and the amount. */
  var promo = null;   // { code, percent } once a live code has been applied
  function promoCut() {
    if (!promo) return 0;
    return Math.round(cartPricing().net * promo.percent / 100);
  }
  function payable() { return Math.max(0, cartPricing().net - promoCut()); }
  function promoSay(msg, kind) {
    var el = $('#promoMsg'); if (!el) return;
    el.textContent = msg || '';
    el.className = 'promo-msg' + (kind ? ' ' + kind : '');
  }
  function clearPromo(msg) {
    promo = null;
    var f = $('#fPromo'); if (f) f.removeAttribute('disabled');
    var b = $('#promoApply'); if (b) { b.removeAttribute('disabled'); b.textContent = 'تطبيق'; }
    promoSay(msg || '', msg ? 'bad' : '');
    renderCheckoutSummary();
  }
  function applyPromo() {
    var f = $('#fPromo'), btn = $('#promoApply');
    if (!f) return;
    if (promo) return clearPromo('');          // the button doubles as "remove"
    var typed = D.normalizeCode(f.value);
    if (!typed) return promoSay('اكتبي الكود الأول', 'bad');
    btn.setAttribute('disabled', 'disabled');
    promoSay('بنتأكد من الكود…', '');
    function accept(hit) {
      promo = { code: typed, percent: hit.percent };
      f.setAttribute('disabled', 'disabled');
      btn.textContent = 'شيلي الكود';
      promoSay('اتطبق خصم ' + hit.percent + '%', 'good');
      renderCheckoutSummary();
      track('promoApplied');
    }
    D.lookupDiscount(state.catalog, typed).then(function (hit) {
      if (hit) { btn.removeAttribute('disabled'); return accept(hit); }
      // The page may be holding a copy of the catalog from before the owner
      // added this code, so fetch the live one once before refusing it.
      return D.refreshCatalog().then(function (fresh) {
        state.catalog = fresh;
        return D.lookupDiscount(fresh, typed);
      }).then(function (hit2) {
        btn.removeAttribute('disabled');
        if (hit2) return accept(hit2);
        promo = null; promoSay('الكود ده مش شغال', 'bad'); renderCheckoutSummary();
      });
    }).catch(function () {
      btn.removeAttribute('disabled');
      promoSay('مقدرناش نتأكد من الكود دلوقتي', 'bad');
    });
  }
    function openCheckout() {
    if (!cart.length) { openPicker(); toast('اختاري منتج الأول'); return; }
    clearPromo('');
    // The field is always here. Hiding it when the page happens to hold no
    // codes meant a customer with a perfectly good code saw nothing at all,
    // with no way to tell whether the code or the page was at fault.
    var box = $('#promoBox'); if (box) box.style.display = '';
    setCart(false); setMenu(false);
    $('#checkoutForm').style.display = '';
    $('#checkoutSuccess').classList.remove('show');
    $('#checkoutAlert').classList.remove('show');
    var allowT = !!(state.catalog && state.catalog.settings.allowTransfer);
    $('#payTransfer').hidden = !allowT;
    if (!allowT && selectedPayment !== 'عند الاستلام') { selectedPayment = 'عند الاستلام'; Array.prototype.forEach.call(document.querySelectorAll('[data-pay]'), function (x) { x.classList.toggle('selected', x.getAttribute('data-pay') === selectedPayment); }); }
    renderCheckoutSummary();
    renderPayPanel();
    $('#checkoutModal').classList.add('open');
    openLayer('checkout');
    checkoutOpenedAt = Date.now();
    track({ modalOpens: 1 });
    if (global.YoursPixel) {
      var prc = cartPricing(), ratio = prc.gross > 0 ? prc.net / prc.gross : 1;
      YoursPixel.initiateCheckout(cart.map(function (i) {
        return { id: i.productId, quantity: i.qty, item_price: Math.round(i.price * ratio * 100) / 100 };
      }));
    }
  }
  function closeCheckout() {
    var m = $('#checkoutModal'); if (!m || !m.classList.contains('open')) return;
    m.classList.remove('open'); closeLayer('checkout');
    if (checkoutOpenedAt) {
      var secs = Math.round((Date.now() - checkoutOpenedAt) / 1000);
      if (secs > 0 && secs < 3600) track({ modalTime: secs, modalTimeSamples: 1 });
      checkoutOpenedAt = 0;
    }
  }

  function getLocation() {
    var btn = $('#gpsBtn');
    if (!navigator.geolocation) { btn.textContent = '❌ المتصفح مش بيدعم تحديد الموقع'; return; }
    btn.textContent = '⏳ جاري تحديد موقعك...'; btn.disabled = true;
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
      var link = 'https://maps.google.com/?q=' + lat + ',' + lng;
      $('#fGPS').value = link;
      btn.disabled = false;
      btn.textContent = '✅ تم تحديد موقعك';
      fetch('https://nominatim.openstreetmap.org/reverse?lat=' + lat + '&lon=' + lng + '&format=json&accept-language=ar')
        .then(function (r) { return r.json(); }).then(function (data) {
          var a = data.address || {};
          var norm = function (s) { return String(s || '').replace(/محافظة\s*/g, '').replace(/^(مدينة|مركز|قسم)\s*/g, '').replace(/\s+/g, ' ').trim(); };
          var g = norm(a.state);
          var match = Object.keys(EGYPT).filter(function (k) { return norm(k) === g || g.indexOf(norm(k)) > -1 || norm(k).indexOf(g) > -1; })[0];
          if (!g || !match) return;
          $('#fGov').value = match; fillCities(match); clearFieldError('fGov');
          var c = norm(a.city || a.town || a.village || a.suburb || a.district || '');
          var cm = (EGYPT[match] || []).filter(function (x) { return c && (norm(x) === c || c.indexOf(norm(x)) > -1 || norm(x).indexOf(c) > -1); })[0];
          if (cm) { $('#fCity').value = cm; clearFieldError('fCity'); }
          btn.textContent = '✅ تم تحديد موقعك (' + match + (cm ? ' — ' + cm : '') + ')';
        }).catch(function () {});
    }, function (err) {
      btn.disabled = false;
      btn.textContent = err.code === 1 ? '❌ رفضتي إذن الموقع — تقدري تكمل من غيره' : '❌ تعذر تحديد الموقع — تقدري تكمل من غيره';
    }, { timeout: 10000, enableHighAccuracy: true });
  }

  function detectDevice() {
    var ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(ua)) return '📱 iPhone';
    if (/Android/i.test(ua)) return '🤖 Android';
    if (/Windows/i.test(ua)) return '💻 Windows';
    if (/Mac/i.test(ua)) return '🖥️ Mac';
    return '🌐 غير معروف';
  }

  function htmlEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function nextOrderCode() {
    var write = D.fs.writeIncrement('meta/orderCounter', { count: 1 });
    var p = D.fs.commit([write]).then(function (r) {
      var tr = r.writeResults && r.writeResults[0] && r.writeResults[0].transformResults;
      var n = tr && tr[0] ? Number(tr[0].integerValue || tr[0].doubleValue) : NaN;
      if (!isFinite(n) || n <= 0) throw new Error('bad counter');
      return 'YRS-' + String(n).padStart(4, '0');
    });
    return timeout(p, 6000).catch(function () { return 'YRS-' + String(Math.floor(100000 + Math.random() * 900000)); });
  }
  function timeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('timeout')); }, ms);
      p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }

  function sendTelegram(order) {
    var T = D.CONFIG.telegram;
    if (!T.relay) return Promise.reject(new Error('no telegram'));
    var lines = [
      '🛍️ <b>طلب جديد — YOURS</b>', '',
      '🆔 رقم الطلب: <b>' + htmlEsc(order.orderCode) + '</b>', '',
      '👤 الاسم: ' + htmlEsc(order.name),
      '📱 الموبايل: <code>' + htmlEsc(order.phone) + '</code>',
      order.phone2 ? '📱 موبايل تاني: <code>' + htmlEsc(order.phone2) + '</code>' : null, '',
      '🎁 <b>المنتجات:</b>'
    ];
    order.items.forEach(function (i) {
      var noPhoto = !D.absoluteUrl(i.img) ? ' ⚠️ (من غير صورة)' : '';
      lines.push('• ' + (i.isSet ? '📦 ' : '') + '[' + htmlEsc(i.categoryName) + '] ' + htmlEsc(i.name) + ' × ' + i.qty + ' = ' + (i.price * i.qty) + ' ج' + noPhoto);
      if (i.isSet && i.contents && i.contents.length) {
        i.contents.forEach(function (t) { lines.push('      ↳ ' + htmlEsc(t) + ' × ' + i.qty); });
      }
    });
    if (order.offerDiscount > 0) lines.push('🎁 خصم العرض: −' + order.offerDiscount + ' ج' + (order.offerNote ? ' (' + htmlEsc(order.offerNote) + ')' : ''));
    lines.push('', '📦 عدد القطع: ' + order.itemsCount,
      '💰 المنتجات: ' + (order.subtotal + (order.promoDiscount || 0)) + ' ج');
    // the code the customer used, so the shop sees it before confirming
    if (order.promoCode) lines.push('🎟️ <b>كود خصم: ' + htmlEsc(order.promoCode) + ' (' + order.promoPercent + '%) — −' + order.promoDiscount + ' ج</b>');
    lines.push(
      '🚚 الشحن: ' + order.shipping + ' ج' + (order.shippingZone ? ' (' + htmlEsc(order.shippingZone) + ')' : ''),
      '💵 <b>الإجمالي: ' + order.total + ' ج</b>', '',
      '📍 <b>العنوان</b>',
      '🏙️ ' + htmlEsc(order.governorate) + ' — ' + htmlEsc(order.city),
      '🏠 ' + htmlEsc(order.address),
      order.gps ? '🗺️ ' + htmlEsc(order.gps) : null,
      order.notes ? '📝 ملاحظات: ' + htmlEsc(order.notes) : null, '',
      order.paidOnline
        ? '💳 الدفع: <b>تحويل إلكتروني (' + htmlEsc(order.transferMethod || '') + ')</b>' + (order.hasReceipt ? ' — مرفق صورة التحويل ✅' : ' — ⚠️ من غير صورة تحويل')
        : '💳 الدفع: عند الاستلام',
      order.paidOnline ? '📦 بوليصة <b>بدون تحصيل</b>' : null,
      '📱 الجهاز: ' + htmlEsc(order.deviceType),
      '📅 ' + htmlEsc(new Date().toLocaleString('ar-EG')));
    var text = lines.filter(function (l) { return l !== null; }).join('\n');

    // The relay holds the token and forces its own chat_id, so nothing secret
    // and no destination travels with this request.
    function post(method, body) {
      var payload = {};
      Object.keys(body).forEach(function (k) { if (k !== 'chat_id') payload[k] = body[k]; });
      return fetch(T.relay, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: method, payload: payload })
      })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.ok) throw new Error(j.description || 'telegram error'); return j; });
    }
    var photos = order.items.map(function (i) {
      return { url: D.absoluteUrl(i.img), caption: i.name + ' × ' + i.qty };
    }).filter(function (x) { return x.url && !/^https?:\/\/(localhost|127\.)/.test(x.url); });

    // One message: the full order details as the caption of the photo album.
    // Telegram allows 1024 characters in a caption, which fits a normal order.
    var plain = text.replace(/<[^>]+>/g, '');
    var fits = plain.length <= 1000;

    if (photos.length === 1 && fits) {
      return post('sendPhoto', { photo: photos[0].url, caption: text, parse_mode: 'HTML' })
        .catch(function () { return post('sendPhoto', { photo: photos[0].url, caption: plain }); });
    }
    if (photos.length > 1 && photos.length <= 10 && fits) {
      return post('sendMediaGroup', {
        media: photos.map(function (x, i) {
          return i === 0
            ? { type: 'photo', media: x.url, caption: text, parse_mode: 'HTML' }
            : { type: 'photo', media: x.url };
        })
      }).catch(function () {
        return post('sendMediaGroup', {
          media: photos.map(function (x, i) { return i === 0 ? { type: 'photo', media: x.url, caption: plain } : { type: 'photo', media: x.url }; })
        });
      });
    }

    // too long, or more than 10 photos: album(s) first, then the details
    var photoStep = Promise.resolve();
    if (photos.length) {
      var chunks = [];
      for (var i = 0; i < photos.length; i += 10) chunks.push(photos.slice(i, i + 10));
      photoStep = chunks.reduce(function (pr, ch) {
        return pr.then(function () {
          return (ch.length === 1
            ? post('sendPhoto', { photo: ch[0].url, caption: ch[0].caption })
            : post('sendMediaGroup', { media: ch.map(function (x) { return { type: 'photo', media: x.url, caption: x.caption }; }) })
          ).catch(function () {});
        });
      }, Promise.resolve());
    }
    return photoStep.then(function () {
      return post('sendMessage', { text: text, parse_mode: 'HTML', disable_web_page_preview: true })
        .catch(function () { return post('sendMessage', { text: plain }); });
    });
  }

  // the transfer screenshot is uploaded straight to Telegram (no public link needed)
  function sendReceiptToTelegram(order) {
    var T = D.CONFIG.telegram;
    if (!receiptFile || !T.relay) return Promise.resolve();
    var fd = new FormData();
    fd.append('caption', '🧾 إيصال تحويل الطلب ' + order.orderCode + ' — ' + order.name + ' — ' + order.total + ' ج (' + (order.transferMethod || '') + ')');
    fd.append('photo', receiptFile, 'receipt-' + order.orderCode + '.jpg');
    return fetch(T.relay, { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.description || 'receipt failed'); });
  }
  function saveOrderToFirestore(order) {
    var id = D.randomId(20);
    var data = JSON.parse(JSON.stringify(order));
    return D.fs.commit([D.fs.writeCreate('orders/' + id, data, ['createdAt'])]).then(function () { return id; });
  }

  var submitting = false;
  function submitOrder() {
    if (submitting) return;
    var val = function (id) { var el = $('#' + id); return el ? el.value.trim() : ''; };
    var name = val('fName'), address = val('fAddress'), gov = val('fGov'), city = val('fCity');
    var phone = D.toLatinDigits(val('fPhone')).replace(/[\s-]/g, '').replace(/^\+?20(?=1)/, '0');
    var phone2 = D.toLatinDigits(val('fPhone2')).replace(/[\s-]/g, '').replace(/^\+?20(?=1)/, '0');
    var ok = true, firstBad = null;
    function bad(id) { setFieldError(id); ok = false; if (!firstBad) firstBad = id; }
    if (name.length < 2) bad('fName');
    if (!/^01[0125]\d{8}$/.test(phone)) bad('fPhone');
    if (!gov) bad('fGov');
    if (!city) bad('fCity');
    if (address.length < 5) bad('fAddress');
    var alertBox = $('#checkoutAlert');
    if (!cart.length) { alertBox.textContent = 'طلبك فاضي — أضف منتج الأول.'; alertBox.classList.add('show'); return; }
    if (!ok) {
      alertBox.textContent = 'راجعي الخانات المعلّمة باللون الأحمر.'; alertBox.classList.add('show');
      var el = $('#' + firstBad); if (el) { el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    alertBox.classList.remove('show');
    submitting = true;
    var btn = $('#submitOrderBtn');
    btn.disabled = true; btn.textContent = '⏳ جاري إرسال الطلب...';

    // Re-check the catalog right now: the page may have been open for a while and a
    // product could have been hidden or deleted in the meantime.
    timeout(D.refreshCatalog(), 8000).then(function (fresh) {
      state.catalog = fresh;
      var gone = cart.filter(function (i) {
        var p = D.buyableById(fresh, i.productId);
        return !D.isBuyable(fresh, p);
      });
      if (gone.length) {
        gone.forEach(function (g) { cart = cart.filter(function (i) { return i.productId !== g.productId; }); });
        saveCart(); renderCheckoutSummary(); refreshAddButtons();
        throw new Error('UNAVAILABLE:' + gone.map(function (g) { return g.name; }).join('، '));
      }
      reconcileCart();
      renderCheckoutSummary();
    }, function () { /* offline: continue with what we have */ }).then(function () {
      return doSubmit();
    }).catch(function (e) {
      submitting = false; btn.disabled = false; btn.textContent = '✅ تأكيد الطلب';
      var msg = String(e && e.message || '');
      if (msg.indexOf('UNAVAILABLE:') === 0) {
        alertBox.textContent = 'للأسف خلص من المخزن: ' + msg.slice(12) + '. شلناه من طلبك، راجع الطلب وأكد تاني.';
        alertBox.classList.add('show');
        if (!cart.length) closeCheckout();
      } else {
        alertBox.textContent = 'حصلت مشكلة غير متوقعة. جرّبي تاني.';
        alertBox.classList.add('show');
      }
    });
    return;
  }

  function doSubmit() {
    var val = function (id) { var el = $('#' + id); return el ? el.value.trim() : ''; };
    var name = val('fName'), address = val('fAddress'), gov = val('fGov'), city = val('fCity');
    var phone = D.toLatinDigits(val('fPhone')).replace(/[\s-]/g, '').replace(/^\+?20(?=1)/, '0');
    var phone2 = D.toLatinDigits(val('fPhone2')).replace(/[\s-]/g, '').replace(/^\+?20(?=1)/, '0');
    var alertBox = $('#checkoutAlert'), btn = $('#submitOrderBtn');

    var items = cart.map(function (i) {
      return { productId: i.productId, categoryId: i.categoryId, categoryName: i.categoryName, name: i.name, color: i.color || '',
        img: D.isMedia(i.img) ? i.img : (D.absoluteUrl(i.img) || i.img), qty: i.qty, price: i.price,
        lineTotal: i.price * i.qty,
        isSet: i.isSet === true, contents: i.contents || null };
    });
    var pricing = cartPricing();
    var codeCut = promoCut();
    var subtotal = Math.max(0, pricing.net - codeCut), zone = zoneFor(gov), ship = zone.price;

    nextOrderCode().then(function (code) {
      var order = {
        orderCode: code, name: name, phone: phone, phone2: /^01[0125]\d{8}$/.test(phone2) ? phone2 : null,
        address: address, governorate: gov, city: city, gps: val('fGPS') || null, notes: val('fNotes') || null,
        paymentMethod: selectedPayment, deviceType: detectDevice(), status: 'جديد',
        transferMethod: selectedPayment === 'تحويل إلكتروني' ? transferMethod : null,
        paidOnline: selectedPayment === 'تحويل إلكتروني',
        hasReceipt: selectedPayment === 'تحويل إلكتروني' ? !!receiptDataUrl : null,
        shippingCollect: selectedPayment !== 'تحويل إلكتروني',
        items: items, itemsCount: cartCount(), subtotal: subtotal, productsBeforeOffer: pricing.gross, offerDiscount: pricing.discount,
        promoCode: promo ? promo.code : null, promoPercent: promo ? promo.percent : null, promoDiscount: codeCut || null,
        offerNote: pricing.offers.map(function (o) { return o.name + ' ×' + o.qty + ' — وفّر ' + o.saved + ' ج'; }).join('، ') || null,
        shipping: ship, shippingZone: zone.name || null, total: subtotal + ship,
        product: items.map(function (i) { return i.name; }).join('، '), productId: items[0].productId,
        categories: items.map(function (i) { return i.categoryName; }).filter(function (v, i, a) { return a.indexOf(v) === i; }),
        orderDuration: checkoutOpenedAt ? Math.round((Date.now() - checkoutOpenedAt) / 1000) : null,
        source: state.page
      };
      return Promise.all([
        timeout(saveOrderToFirestore(order), 12000).then(function () { return true; }, function (e) { console.warn('Order save failed', e); return false; }),
        timeout(sendTelegram(order).then(function () { return sendReceiptToTelegram(order); }), 25000).then(function () { return true; }, function (e) { console.warn('Telegram failed', e); return false; })
      ]).then(function (res) { return { order: order, saved: res[0], notified: res[1] }; });
    }).then(function (r) {
      var o = r.order;
      var summary = 'السلام عليكم، أنا ' + o.name + ' وعندي طلب رقم ' + o.orderCode + ':\n' +
        o.items.map(function (i) { return '• ' + i.categoryName + ' — ' + i.name + ' × ' + i.qty; }).join('\n') +
        '\nالإجمالي: ' + o.total + ' ج\nالعنوان: ' + o.governorate + ' — ' + o.city + ' — ' + o.address + '\nالموبايل: ' + o.phone;
      if (!r.saved && !r.notified) {
        alertBox.innerHTML = 'مقدرناش نبعت الطلب بسبب مشكلة في الاتصال. جرّبي تاني، أو <a href="' + esc(waLink(summary)) + '" target="_blank" rel="noopener" style="color:#128C7E;font-weight:800">ابعتي الطلب على واتساب مباشرة</a>.';
        alertBox.classList.add('show');
        return;
      }
      if (global.YoursPixel) {
        var nameParts = String(o.name).trim().split(/\s+/);
        YoursPixel.identify({ phone: o.phone, firstName: nameParts[0], lastName: nameParts.slice(1).join(' '), city: o.city, state: o.governorate });
        YoursPixel.purchase(o);
      }
      var openedAt = checkoutOpenedAt; checkoutOpenedAt = 0;
      track({ orders: 1, modalTime: openedAt ? Math.min(3600, Math.round((Date.now() - openedAt) / 1000)) : 0, modalTimeSamples: openedAt ? 1 : 0 }, true); // orders are written immediately
      cart = []; saveCart();
      setReceipt(null);
      var rf = $('#fReceipt'); if (rf) rf.value = '';
      $('#successTitle').textContent = 'تم استلام طلبك يا ' + o.name + '! 🎉';
      var sub = document.querySelector('#checkoutSuccess p');
      if (sub) {
        sub.innerHTML = o.paidOnline
          ? (o.hasReceipt
              ? 'استلمنا صورة التحويل، وهنراجعها ونتواصل معاك لتأكيد الطلب. الشحن هيبقى <b>بدون تحصيل</b>.'
              : 'لسه محتاجين صورة التحويل. ابعتيها لنا على واتساب من الزرار تحت عشان نأكدي طلبك.')
          : 'فريقنا هيتواصل معاك خلال 24 ساعة لتأكيد الطلب وميعاد التوصيل.';
      }
      $('#orderCodeDisplay').textContent = o.orderCode;
      $('#successWaBtn').href = waLink(summary);
      $('#checkoutForm').style.display = 'none';
      $('#checkoutSuccess').classList.add('show');
      $('#checkoutModal .modal').scrollTop = 0;
    }).catch(function (e) {
      console.error(e);
      alertBox.textContent = 'حصلت مشكلة غير متوقعة. جرّبي تاني.'; alertBox.classList.add('show');
    }).then(function () {
      submitting = false; btn.disabled = false; btn.textContent = '✅ تأكيد الطلب';
    });
  }

  /* ================= ANALYTICS + PRESENCE ================= */
  var trackQueue = {}, trackTimer = null;
  function track(incs, keepalive) {
    if (typeof incs === 'string') { var one = {}; one[incs] = 1; incs = one; }
    Object.keys(incs).forEach(function (k) { if (incs[k]) trackQueue[k] = (trackQueue[k] || 0) + incs[k]; });
    // Counters are accumulated in memory and written once per page view (on leave),
    // to keep Firestore usage inside the free quota.
    if (keepalive) return flushTrack(true);
  }
  function flushTrack(keepalive) {
    var q = trackQueue; trackQueue = {};
    if (!Object.keys(q).length || location.protocol === 'file:') return;
    D.fs.commit([D.fs.writeIncrement('analytics/summary', q)], { keepalive: !!keepalive }).catch(function () {});
  }
  function initAnalytics() {
    try {
      if (!sessionStorage.getItem('yours_visit')) { sessionStorage.setItem('yours_visit', '1'); track({ visitors: 1 }); }
    } catch (e) {}
    var viewKey = { home: 'homeViews', category: 'categoryViews', product: 'productViews' }[state.page];
    var firstOfSession = false;
    try { firstOfSession = !sessionStorage.getItem('yours_presence'); if (firstOfSession) sessionStorage.setItem('yours_presence', '1'); } catch (e) {}
    if (viewKey) track((function () { var o = {}; o[viewKey] = 1; return o; })());
    var start = Date.now(), sent = false;
    function leave() {
      if (sent) return; sent = true;
      var secs = Math.round((Date.now() - start) / 1000);
      var o = {};
      if (viewKey && secs > 0 && secs < 1800) { o[state.page + 'Time'] = secs; o[state.page + 'TimeSamples'] = 1; }
      track(o, true);
    }
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leave(); });

    // presence (real "online now" counter in admin)
    var sid;
    try { sid = sessionStorage.getItem('yours_sid') || D.randomId(16); sessionStorage.setItem('yours_sid', sid); } catch (e) { sid = D.randomId(16); }
    function beat() {
      if (location.protocol === 'file:') return;
      D.fs.commit([D.fs.writeMerge('presence/' + sid, { page: state.page }, ['lastSeen'])]).catch(function () {});
    }
    if (firstOfSession) beat();   // one write per visitor session, not per minute
  }

  /* ================= THEME + SETTINGS DOM ================= */
  function applyTheme(theme) {
    theme = theme || {};
    var root = document.documentElement;
    if (/^#[0-9a-f]{6}$/i.test(theme.gold || '')) root.style.setProperty('--gold', theme.gold); else root.style.removeProperty('--gold');
    if (/^#[0-9a-f]{6}$/i.test(theme.bg || '')) root.style.setProperty('--cream', theme.bg); else root.style.removeProperty('--cream');
    if (/^#[0-9a-f]{6}$/i.test(theme.header || '')) root.style.setProperty('--black', theme.header); else root.style.removeProperty('--black');
  }
  function refreshWaLinks(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('[data-wa-link]'), function (a) {
      a.href = waLink(a.getAttribute('data-wa-text') || '');
    });
  }
  function applySettingsDOM() {
    refreshWaLinks();
    Array.prototype.forEach.call(document.querySelectorAll('[data-shipping]'), function (el) { el.textContent = (el.hasAttribute('data-bare') ? '' : 'من ') + money(minShip()); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-wa-display]'), function (el) {
      el.textContent = '0' + waNumber().replace(/^20/, '');
    });
  }

  /* ================= CARDS (shared markup) ================= */
  function ratioValue(r) { var p = String(r).split('/'); return parseFloat(p[0]) / parseFloat(p[1]); }
  function gridAttrs(c) {
    var r = ratioValue(c.cardRatio);
    var minw = r > 1.1 ? 290 : (r < 0.9 ? 190 : 230);
    return { cls: 'p-grid' + (r > 1.1 ? ' wide' : ''), style: '--minw:' + minw + 'px' };
  }
  /* ================= OFFER PRICE + COUNTDOWN =================
     One place builds every offer price and every clock on the site, so the
     figure a customer sees and the figure she is charged can never drift
     apart. The clock below counts to the real deadline stored on the offer;
     when it reaches zero the page reloads and the normal price comes back by
     itself. Nothing here restarts the clock for a new visitor.            */
  function offerOf(thing) { return D.offerFor(state.catalog, thing); }

  // "price now" plus the normal price struck through, when an offer is live
  function priceHTML(thing, cls) {
    var cat = state.catalog;
    var isCat = !thing.categoryId;
    var price = isCat ? thing.price : D.effectivePrice(cat, thing);
    var o = offerOf(thing);
    return '<div class="price-line' + (cls ? ' ' + cls : '') + (o ? ' on-offer' : '') + '">' +
      '<span class="price-now">' + money(price) + '</span>' +
      (o ? '<span class="price-was">' + money(o.was) + '</span>' +
           '<span class="price-off">−' + Math.round((1 - o.price / o.was) * 100) + '%</span>' : '') +
      '</div>';
  }

  function stockBadgeHTML(thing) {
    var st = D.stockOf(state.catalog, thing);
    return st ? '<span class="stock-badge">' + (st === 'soon' ? 'قريبًا' : 'Sold Out') + '</span>' : '';
  }
  // takes the place of every buy button on something that cannot be bought
  function notifyHTML(thing, cls) {
    return '<a class="' + cls + ' notify" target="_blank" rel="noopener" href="' + esc(waLink((D.isEn() ? 'Hello, please tell me when this is available: ' : 'السلام عليكم، بلّغوني لما يتوفر: ') + D.pick(thing, 'name'))) + '">بلّغيني لما يتوفر</a>';
  }
  function savingHTML(c) {
    var v = D.setSaving(state.catalog, c);
    return v ? '<div class="set-saving"><span>المجموعة كاملة قبل الخصم ' + money(v.apart) + '</span><b>وفّري ' + money(v.saves) + '</b></div>' : '';
  }
  // the nudge from pieces to the whole set: how little is left to pay
  function upgradeHTML(c, paid, attr) {
    var v = D.setSaving(state.catalog, c);
    if (!v || D.stockOf(state.catalog, c)) return '';
    var more = c.price - paid;
    return '<div class="set-upgrade"><div><b>' + esc(D.pick(c, 'setName') || D.pick(c, 'name')) + ' ' + money(c.price) + '</b><span>' +
      (more > 0 ? 'زوّدي ' + money(more) + ' وخدي المجموعة كلها' : 'المجموعة كلها أوفر من القطع اللي اخترتيها') + '</span></div>' +
      '<button type="button" class="btn btn-gold" ' + attr + '>' + 'خدي المجموعة' + '</button></div>';
  }
  function cartUpgrades() {
    var cat = state.catalog; if (!cat) return '';
    return D.visibleCategories(cat).map(function (c) {
      if (!D.isSetCategory(c) || inCartQty(D.setIdOf(c.id))) return '';
      // one of each piece is what the set replaces; extra copies stay in the cart
      var paid = cart.reduce(function (s, i) { return s + (i.categoryId === c.id && !i.isSet ? i.price : 0); }, 0);
      return paid ? upgradeHTML(c, paid, 'data-upgrade="' + esc(c.id) + '"') : '';
    }).join('');
  }
  function upgradeToSet(catId) {
    cart.forEach(function (i) { if (i.categoryId === catId && !i.isSet) i.qty -= 1; });
    cart = cart.filter(function (i) { return i.qty > 0; });
    addToCart(D.setIdOf(catId), 1, true);
    refreshAddButtons();
    toast('المجموعة كلها بقت في طلبك');
  }

  function twoDigits(n) { return (n < 10 ? '0' : '') + n; }
  function countdownParts(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return { h: Math.floor(s / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  }
  // The clock. The wording says what is true: this is today's offer price and
  // it runs until the stated hour. A daily offer comes back tomorrow, so it
  // never claims to be a last chance.
  function offerTimerHTML(thing, opts) {
    var o = offerOf(thing);
    if (!o) return '';
    opts = opts || {};
    var p = countdownParts(o.endsAt - Date.now());
    return '<div class="offer-timer' + (opts.small ? ' small' : '') + '" data-ends="' + o.endsAt + '">' +
      '<span class="offer-timer-label">' +
        (o.mode === 'daily' ? 'سعر العرض' : 'العرض بينتهي خلال') +
      '</span>' +
      '<span class="offer-clock" aria-live="off">' +
        '<b class="t-h">' + twoDigits(p.h) + '</b><i>:</i><b class="t-m">' + twoDigits(p.m) + '</b><i>:</i><b class="t-s">' + twoDigits(p.s) + '</b>' +
      '</span></div>';
  }
  function starsHTML(n) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<i class="' + (i <= n ? 'on' : '') + '">★</i>';
    return '<span class="stars" aria-hidden="true">' + out + '</span>';
  }
  // average of the approved reviews; draws nothing until there is one
  function ratingHTML(ids) {
    var list = D.reviewsOf(state.catalog, ids || []);
    if (!list.length) return '';
    var avg = list.reduce(function (s, r) { return s + r.stars; }, 0) / list.length;
    return '<span class="rating">' + starsHTML(avg) + '<b>' + avg.toFixed(1) + '</b><small>(' + list.length + ')</small></span>';
  }
  function offerBadgeHTML(thing) {
    var o = offerOf(thing);
    return o ? '<span class="offer-badge">عرض −' + Math.round((1 - o.price / o.was) * 100) + '%</span>' : '';
  }

  var tickTimer = null;
  function tickOffers() {
    var nodes = document.querySelectorAll('.offer-timer[data-ends]');
    if (!nodes.length) return;
    var now = Date.now(), expired = false;
    Array.prototype.forEach.call(nodes, function (n) {
      var left = Number(n.getAttribute('data-ends')) - now;
      if (left <= 0) { expired = true; return; }
      var p = countdownParts(left);
      var h = n.querySelector('.t-h'), m = n.querySelector('.t-m'), s = n.querySelector('.t-s');
      if (h) h.textContent = twoDigits(p.h);
      if (m) m.textContent = twoDigits(p.m);
      if (s) s.textContent = twoDigits(p.s);
    });
    // the deadline passed while the page was open: rebuild from the catalog so
    // the price on screen is the price that will actually be charged
    if (expired) { try { localStorage.removeItem('yours_catalog_v3'); } catch (e) {} location.reload(); }
  }
  function startOfferClock() {
    if (tickTimer) return;
    tickTimer = setInterval(tickOffers, 1000);
    tickOffers();
  }

  function productCardHTML(p, opts) {
    opts = opts || {};
    var cat = state.catalog, c = D.categoryById(cat, p.categoryId) || D.normalizeCategory('', {});
    var inSet = D.isSetCategory(c) && !p.solo;        // sold only as part of the collection
    var price = D.effectivePrice(cat, p), old = D.effectiveOldPrice(cat, p);
    var href = 'product.html?id=' + encodeURIComponent(p.id);
    var q = inCartQty(p.id);
    return '<article class="p-card' + (inSet ? ' in-set' : '') + '" style="--ratio:' + c.cardRatio + ';--fit:' + c.imageFit + '">' +
      '<a href="' + href + '" class="p-img' + (c.imageFit === 'contain' ? ' fit-contain' : '') + '" aria-label="' + esc(D.pick(p, 'name')) + '">' +
        D.imgTag(p.mainImg, { alt: D.pick(p, 'name'), variant: 't', loading: opts.eager ? 'eager' : 'lazy' }) + stockBadgeHTML(p) +
      '</a>' +
      '<div class="p-info">' +
        '<a href="' + href + '" style="text-decoration:none;color:inherit"><h3 class="p-name">' + esc(D.pick(p, 'name')) + '</h3></a>' +
        '<div class="p-meta">' + esc(D.pick(p, 'color') || D.pick(c, 'tagline') || '') + '</div>' +
        (inSet
          ? '<div class="p-foot set-note"><span class="in-set-tag">ضمن مجموعة ' + esc(D.pick(c, 'name')) + '</span>' +
              '<button type="button" class="p-add" data-add="' + esc(D.setIdOf(c.id)) + '">+ أضف المجموعة</button></div>'
          : D.stockOf(cat, p) ? '<div class="p-foot">' + priceHTML(p) + notifyHTML(p, 'p-notify') + '</div>'
          : '<div class="p-foot">' + priceHTML(p) +
            '<button type="button" class="p-add' + (q ? ' added' : '') + '" data-add="' + esc(p.id) + '">' + (q ? '✓ في الطلب' : '+ أضف للطلب') + '</button></div>') +
      '</div></article>';
  }
  function categoryCardHTML(c) {
    var cat = state.catalog;
    var list = D.productsOf(cat, c.id);
    var isSet = D.isSetCategory(c);
    var cover = c.coverImg || (list[0] && list[0].mainImg) || '';
    var inCart = isSet ? inCartQty(D.setIdOf(c.id)) : 0;
    return '<article class="cat-card' + (isSet ? ' set-card' : '') + '">' +
      '<a class="cat-card-media banner" href="category.html?c=' + encodeURIComponent(c.id) + '">' +
        D.imgTag(cover, { alt: D.pick(c, 'name'), variant: 't' }) + (isSet && stockBadgeHTML(c) || offerBadgeHTML(c)) +
        '<span class="cat-card-count">' + list.length + ' منتجات</span></a>' +
      '<div class="cat-card-body">' +
        '<a class="cat-card-name" href="category.html?c=' + encodeURIComponent(c.id) + '">' + esc(c.icon) + ' ' + esc(D.pick(c, 'name')) + '</a>' +
        '<div class="cat-card-tag">' + esc(D.pick(c, 'tagline') || D.pick(c, 'description')) + '</div>' +
        (isSet && list.length ? '<ul class="set-contents">' + list.map(function (p) {
          return '<li>' + esc(D.pick(p, 'name')) + '</li>';
        }).join('') + '</ul>' : '') +
        '<div class="cat-card-foot">' + (c.price ? priceHTML(c) : '') + savingHTML(c) + offerTimerHTML(c, { small: true }) + '</div>' +
        (isSet && D.stockOf(cat, c) ? '<div class="cat-card-actions">' + notifyHTML(c, 'btn btn-outline btn-block') + '</div>'
          : isSet
          ? '<div class="cat-card-actions">' +
              '<button type="button" class="btn btn-gold btn-block p-add' + (inCart ? ' added' : '') + '" data-add="' + esc(D.setIdOf(c.id)) + '">' +
                (inCart ? '✓ المجموعة في الطلب' : '+ أضف المجموعة للطلب') + '</button>' +
              '<a class="cat-card-link" href="category.html?c=' + encodeURIComponent(c.id) + '">شوفي تفاصيل المجموعة</a>' +
            '</div>'
          : '<div class="cat-card-actions"><a class="btn btn-dark btn-block" href="category.html?c=' + encodeURIComponent(c.id) + '">شوفي المنتجات</a></div>') +
      '</div></article>';
  }

  /* ================= COMPARE / CHOOSER ================= */
  function compareHTML(opts) {
    opts = opts || {};
    var cat = state.catalog, cats = D.visibleCategories(cat).filter(D.isSetCategory);
    if (cats.length < 2) return '';
    // spec rows shared by every category → no empty cells
    var labels = [];
    cats[0].specs.forEach(function (sp) {
      if (cats.every(function (x) { return x.specs.some(function (y) { return y.label === sp.label && y.value; }); })) labels.push(sp.label);
    });
    var val = function (x, lb) { return (x.specs.filter(function (y) { return y.label === lb; })[0] || {}).value; };
    var withChooser = cats.filter(function (x) { return x.chooser; });
    var chips = withChooser.length === cats.length
      ? '<div class="chooser-q" role="group" aria-label="اختار اللي بتحسه">' + cats.map(function (x) {
          return '<button type="button" class="chooser-chip" data-choose="' + esc(x.id) + '"><span>' + esc(x.icon) + '</span>' + esc(D.pick(x, 'chooser')) + '</button>';
        }).join('') + '</div>'
      : '';
    var cards = cats.map(function (x) {
      var n = D.productsOf(cat, x.id).length, here = opts.current === x.id;
      return '<article class="cmp-card' + (here ? ' here' : '') + '" data-cmp="' + esc(x.id) + '">' +
        '<div class="cmp-flag">' + (here ? 'انت هنا' : '✓ ده المناسب ليك') + '</div>' +
        '<div class="cmp-head"><span class="cmp-icon">' + esc(x.icon) + '</span><h3>' + esc(D.pick(x, 'name')) + '</h3>' +
          '<div class="cmp-price">' + money(x.price) + (x.oldPrice && x.oldPrice > x.price ? ' <s>' + money(x.oldPrice) + '</s>' : '') + '</div></div>' +
        (x.tagline ? '<p class="cmp-tag">' + esc(D.pick(x, 'tagline')) + '</p>' : '') +
        '<dl class="cmp-rows">' +
          (x.bestFor ? '<div><dt>مناسبة لـ</dt><dd>' + esc(D.pick(x, 'bestFor')) + '</dd></div>' : '') +
          labels.map(function (lb) { var sp0 = x.specs.filter(function (y) { return y.label === lb; })[0] || {};
          return '<div><dt>' + esc(D.pick(sp0, 'label') || lb) + '</dt><dd>' + esc(D.pick(sp0, 'value')) + '</dd></div>'; }).join('') +
        '</dl>' +
        (here ? '<a class="btn btn-outline btn-block btn-sm" href="#catProducts">شوفي الـ ' + n + ' منتجات تحت</a>'
              : '<a class="btn btn-gold btn-block btn-sm" href="category.html?c=' + encodeURIComponent(x.id) + '">شوفي الـ ' + n + ' منتجات</a>') +
      '</article>';
    }).join('');
    return '<section class="compare-block" id="compare"><div class="section-head"><h2>مش متأكد أي نوع يناسبك؟</h2>' +
      '<p>' + (chips ? 'دوسي على اللي بتحسه، وهنقولك النوع المناسب ليك' : 'قارن بين الأنواع واختار اللي يريحك') + '</p><div class="section-line"></div></div>' +
      chips + '<div class="cmp-grid">' + cards + '</div></section>';
  }
  function bindCompare(root) {
    if (!root) return;
    root.addEventListener('click', function (e) {
      var chip = e.target.closest && e.target.closest('[data-choose]');
      if (!chip) return;
      var id = chip.getAttribute('data-choose');
      root.querySelectorAll('[data-choose]').forEach(function (c) { c.classList.toggle('active', c === chip); });
      root.querySelectorAll('[data-cmp]').forEach(function (c) { c.classList.toggle('picked', c.getAttribute('data-cmp') === id); c.classList.toggle('dim', c.getAttribute('data-cmp') !== id); });
      var card = root.querySelector('[data-cmp="' + id + '"]');
      if (card) card.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
  }

  /* ================= EVENTS ================= */
  function emit(type) { state.listeners.forEach(function (l) { if (l.type === type) try { l.fn(state.catalog); } catch (e) { console.error(e); } }); }
  function onEvent(type, fn) { state.listeners.push({ type: type, fn: fn }); }

  function bindBrokenImages() {
    document.addEventListener('error', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG' || img.dataset.broken) return;
      if (img.src === D.BLANK) return;
      img.dataset.broken = '1';
      img.src = D.BLANK;
      var box = img.closest('.p-img, .cat-card-media, .line-img, .s-img, .g-main, .g-thumb, .cat-banner');
      if (box) box.classList.add('img-missing');
    }, true);
  }
  function bindGlobal() {
    bindBrokenImages();
    on($('#hamburgerBtn'), 'click', function () { setMenu(!$('#siteMenu').classList.contains('open')); });
    on($('#cartBtn'), 'click', openCart);
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : e.target.parentElement;
      if (!t || !t.closest) return;
      var el;
      // counted as a plain tally — no customer detail ever leaves with it
      if (t.closest('a[href*="wa.me"]')) track('whatsappClicks');
      if (t.closest('#menuOverlay') || t.closest('[data-close-menu]')) return setMenu(false);
      if (t.closest('#cartOverlay') || t.closest('[data-close-cart]')) return setCart(false);
      if ((el = t.closest('[data-add]'))) {
        e.preventDefault(); track('addClicks');
        if (addToCart(el.getAttribute('data-add'), 1)) refreshAddButtons();
        return;
      }
      if ((el = t.closest('[data-upgrade]'))) return upgradeToSet(el.getAttribute('data-upgrade'));
      if ((el = t.closest('[data-qty]'))) {
        var id = el.getAttribute('data-qty'), cur = inCartQty(id) + parseInt(el.getAttribute('data-delta'), 10);
        if (cur <= 0) removeItem(id); else setQty(id, cur);
        refreshAddButtons(); return;
      }
      if ((el = t.closest('[data-remove]'))) { removeItem(el.getAttribute('data-remove')); refreshAddButtons(); return; }
      if (t.closest('[data-open-picker]')) { e.preventDefault(); return openPicker(); }
      if ((el = t.closest('[data-picker-tab]'))) { pickerCat = el.getAttribute('data-picker-tab'); return renderPicker(); }
      if ((el = t.closest('[data-pick]'))) { addToCart(el.getAttribute('data-pick'), 1, true); renderPicker(); refreshAddButtons(); return; }
      if (t.closest('[data-close-picker]') || t.id === 'pickerOverlay') { closePicker(); if (cart.length && !$('#checkoutModal').classList.contains('open')) openCart(); else if ($('#checkoutModal').classList.contains('open')) renderCheckoutSummary(); return; }
      if (t.closest('[data-checkout]')) { e.preventDefault(); return openCheckout(); }
      if (t.closest('[data-close-checkout]')) return closeCheckout();
      if (t.closest('[data-edit-cart]')) { closeCheckout(); return openCart(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if ($('#pickerOverlay').classList.contains('open')) return closePicker();
      if ($('#checkoutModal').classList.contains('open')) return closeCheckout();
      setCart(false); setMenu(false);
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="wa.me"]');
      if (a && global.YoursPixel) YoursPixel.contact('whatsapp');
    }, true);
    window.addEventListener('storage', function (e) { if (e.key === CART_KEY) { loadCart(); renderCartUI(); refreshAddButtons(); } });
  }
  function refreshAddButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('.p-add[data-add]'), function (b) {
      var id = b.getAttribute('data-add'), q = inCartQty(id);
      b.classList.toggle('added', q > 0);
      if (b.dataset.keepLabel === '1') return;
      if (D.isSetId(id)) b.textContent = q ? '✓ المجموعة في الطلب' : '+ أضف المجموعة للطلب';
      else b.textContent = q ? '✓ في الطلب' : '+ أضف للطلب';
    });
    emit('cart');
  }

  /* ================= INIT ================= */
  // the desktop link row under the logo, the same on every page
  function mountNav(page) {
    var head = document.querySelector('.site-header');
    if (!head || head.querySelector('.top-nav')) return;
    var home = page === 'home' ? '' : 'index.html';
    // [address, label, the home section that lights it up], in page order
    var links = [['index.html', 'الرئيسية', ''], [home + '#collections', 'المجموعات', 'collections'], [home + '#reviews', 'آراء العملاء', 'reviews'],
                 [home + '#problems', 'لاقي روتينك', 'problems'], ['shipping.html', 'الشحن', 'shipping-info'], [home + '#visit', 'زورينا', 'visit']];
    var nav = document.createElement('nav');
    nav.className = 'top-nav'; nav.setAttribute('aria-label', 'روابط سريعة');
    nav.innerHTML = links.map(function (l) { return '<a href="' + l[0] + '">' + l[1] + '</a>'; }).join('');
    head.appendChild(nav);
    var items = nav.children, now = -1;
    function mark(i) {
      if (i === now) return;
      if (items[now]) items[now].removeAttribute('aria-current');
      if (items[i]) items[i].setAttribute('aria-current', page === 'home' ? 'true' : 'page');
      now = i;
    }
    if (page !== 'home') {
      mark(/shipping\.html/.test(location.pathname) ? 4 : (page === 'category' || page === 'product') ? 1 : -1);
      return;
    }
    // home: the pill follows the section being read; after a click it goes
    // straight to its target instead of stepping through what scrolls past
    var target = -1, idle = null, queued = false;
    function spy() {
      queued = false;
      if (target > -1) return mark(target);
      var line = innerHeight * 0.4, at = 0;
      links.forEach(function (l, i) {
        var el = l[2] && document.getElementById(l[2]);
        if (el && el.getBoundingClientRect().top <= line) at = i;
      });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) at = links.length - 1;
      mark(at);
    }
    function settle() { clearTimeout(idle); idle = setTimeout(function () { target = -1; }, 180); }
    addEventListener('scroll', function () {
      if (target > -1) settle();
      if (!queued) { queued = true; requestAnimationFrame(spy); }
    }, { passive: true });
    addEventListener('resize', spy);
    nav.addEventListener('click', function (e) {
      var i = Array.prototype.indexOf.call(items, e.target.closest('a'));
      if (i < 0 || i === 4 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (i === 0) { e.preventDefault(); history.replaceState(null, '', location.pathname); scrollTo({ top: 0, behavior: 'smooth' }); }
      target = i; mark(i); settle();
    });
    spy();
  }
  function init(opts) {
    mountNav((opts || {}).page);
    opts = opts || {};
    state.page = opts.page || 'home';
    state.activeCategory = opts.activeCategory || null;
    injectChrome();
    loadCart();
    renderCartUI();
    renderMenu();
    bindGlobal();
    try { var th = JSON.parse(localStorage.getItem('yours_catalog_v2') || 'null'); if (th && th.data) applyTheme(th.data.theme); } catch (e) {}

    D.loadCatalog(function (catalog, fromCache) {
      state.catalog = catalog;
      if (global.YoursPixel) YoursPixel.setup(catalog.settings.pixelId);
      applyTheme(catalog.theme);
      applySettingsDOM();
      reconcileCart();
      renderCartUI();
      if (opts.onCatalog) opts.onCatalog(catalog, fromCache);
      renderMenu();
      startOfferClock();
      if ($('#pickerOverlay').classList.contains('open')) renderPicker();
    });
    initAnalytics();
  }

  global.YoursStore = {
    init: init,
    refreshAddButtons: refreshAddButtons,
    state: state,
    toast: toast,
    openCart: openCart,
    openPicker: openPicker,
    openCheckout: openCheckout,
    addToCart: addToCart,
    inCartQty: inCartQty,
    cartCount: cartCount,
    productCardHTML: productCardHTML,
    categoryCardHTML: categoryCardHTML,
    priceHTML: priceHTML,
    offerTimerHTML: offerTimerHTML,
    offerBadgeHTML: offerBadgeHTML,
    startOfferClock: startOfferClock,
    compareHTML: compareHTML,
    bindCompare: bindCompare,
    minShip: minShip,
    gridAttrs: gridAttrs,
    ratioValue: ratioValue,
    waLink: waLink,
    savingHTML: savingHTML,
    stockBadgeHTML: stockBadgeHTML,
    notifyHTML: notifyHTML,
    upgradeHTML: upgradeHTML,
    starsHTML: starsHTML,
    ratingHTML: ratingHTML,
    on: onEvent,
    refreshAddButtons: refreshAddButtons,
    refreshWaLinks: refreshWaLinks,
    track: track,
    CART_SVG: CART_SVG,
    WA_SVG: WA_SVG
  };
})(window);
