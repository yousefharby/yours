/* =====================================================================
   YOURS — Meta (Facebook) Pixel
   ---------------------------------------------------------------------
   The store pages already call YoursPixel at each step of a purchase.
   This file turns those calls into Meta Pixel events:

     page load                    → PageView
     a collection or product page → ViewContent
     "أضف للطلب"                   → AddToCart
     "إتمام الطلب"                 → InitiateCheckout
     order confirmed              → Purchase  (value = products after discounts, without shipping)
     a WhatsApp link              → Contact

   WHICH PIXEL
   The ID comes from the admin panel (الإعدادات ← رقم بيكسل فيسبوك). If none is
   saved there, CONFIG.defaults.pixelId in yours-data.js is used. Writing "off"
   in the admin stops all tracking. With no ID at all, nothing loads.

   Every event carries an eventID, so a server-side (Conversions API) copy of
   the same event can be sent later without Meta counting it twice; Purchase
   uses "order_<order code>".
   ===================================================================== */
(function (global) {
  'use strict';

  var CURRENCY = 'EGP';
  var pixelId = null;     // set once the catalog (and its settings) arrives
  var disabled = false;   // admin wrote "off"
  var pending = [];       // events fired before the ID is known
  var user = null;        // advanced-matching data, once the customer gives it

  function eventId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }
  function round(n) { return Math.round((Number(n) || 0) * 100) / 100; }

  function loadFbq() {
    if (global.fbq) return;
    /* Meta's standard loader */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(global, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  }

  function send(name, params, id) {
    if (disabled) return;
    if (!pixelId) { pending.push([name, params, id]); return; }
    try { global.fbq('track', name, params || {}, { eventID: id || eventId(name) }); } catch (e) {}
  }

  function setup(id) {
    if (pixelId || disabled) return;           // already decided
    id = String(id == null ? '' : id).trim();
    if (/^off$/i.test(id)) { disabled = true; pending = []; return; }
    id = id.replace(/\D/g, '');
    if (!id) return;                            // no pixel configured yet
    pixelId = id;
    loadFbq();
    try {
      if (user) global.fbq('init', pixelId, user); else global.fbq('init', pixelId);
      global.fbq('track', 'PageView', {}, { eventID: eventId('PageView') });
    } catch (e) {}
    var q = pending; pending = [];
    q.forEach(function (ev) { send(ev[0], ev[1], ev[2]); });
  }

  function contentFor(D, cat, p, qty) {
    var price = round(D.effectivePrice(cat, p));
    var c = D.categoryById(cat, p.categoryId) || {};
    return {
      content_ids: [p.id], content_type: 'product',
      content_name: p.isSet ? ('مجموعة ' + (c.name || p.name)) : p.name,
      content_category: c.name || '',
      contents: [{ id: p.id, quantity: qty || 1, item_price: price }],
      value: round(price * (qty || 1)), currency: CURRENCY
    };
  }

  global.YoursPixel = {
    setup: setup,

    // A collection page: the product being sold is the whole set.
    viewCategory: function (D, cat, c) {
      var p = D.buyableById(cat, D.setIdOf(c.id));
      if (p && D.effectivePrice(cat, p)) return send('ViewContent', contentFor(D, cat, p, 1));
      send('ViewContent', { content_ids: [c.id], content_type: 'product_group', content_name: c.name || '', currency: CURRENCY });
    },
    viewContent: function (D, cat, p) { send('ViewContent', contentFor(D, cat, p, 1)); },
    addToCart: function (D, cat, p, qty) { send('AddToCart', contentFor(D, cat, p, qty)); },

    // items: [{ id, quantity, item_price }] with offers already applied
    initiateCheckout: function (items) {
      var value = 0, n = 0;
      items.forEach(function (i) { value += i.item_price * i.quantity; n += i.quantity; });
      send('InitiateCheckout', {
        content_ids: items.map(function (i) { return i.id; }), content_type: 'product',
        contents: items, num_items: n, value: round(value), currency: CURRENCY
      });
    },

    // Advanced matching: Meta hashes these in the browser before sending.
    identify: function (u) {
      var phone = String(u.phone || '').replace(/\D/g, '').replace(/^0(?=1\d{9}$)/, '20');
      user = { country: 'eg' };
      if (phone) user.ph = phone;
      if (u.firstName) user.fn = String(u.firstName).toLowerCase();
      if (u.lastName) user.ln = String(u.lastName).toLowerCase();
      if (u.city) user.ct = String(u.city).toLowerCase();
      if (u.state) user.st = String(u.state).toLowerCase();
      if (pixelId) { try { global.fbq('init', pixelId, user); } catch (e) {} }
    },

    purchase: function (o) {
      var items = (o.items || []).map(function (i) { return { id: i.productId, quantity: i.qty, item_price: round(i.price) }; });
      send('Purchase', {
        content_ids: items.map(function (i) { return i.id; }), content_type: 'product',
        contents: items, num_items: o.itemsCount || items.length,
        value: round(o.subtotal), currency: CURRENCY,
        order_id: o.orderCode, payment_method: o.paymentMethod
      }, 'order_' + o.orderCode);
    },

    contact: function (channel) { send('Contact', { content_name: channel || 'whatsapp' }); }
  };
})(window);
