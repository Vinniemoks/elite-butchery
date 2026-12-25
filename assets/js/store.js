/* =============================================================
   Elite Butchery — SHARED STORE
   The catalog and settings being shown, currency (KES), cart, icons.
   ============================================================= */
(function (w) {
  "use strict";

  var KEY = {
    live:  "butchery_live_v1",
    cart:  "butchery_cart_v1",
    prep:  "butchery_prep_v1",
    theme: "butchery_theme_v1"
  };

  var DEF = w.BUTCHERY_DEFAULTS || { business: {}, products: [] };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function read(key, fallback) {
    try { var v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  /* ---------- currency (Kenyan Shilling) ---------- */
  function format(n) {
    var v = Math.round(Number(n) || 0);
    return "KSh " + v.toLocaleString("en-KE");
  }
  function formatKg(kg) {
    var n = Number(kg) || 0;
    // show up to 2 decimals but trim trailing zeros: 1, 1.5, 0.75
    return (Math.round(n * 100) / 100).toString() + " kg";
  }

  /* ---------- what the shop shows ----------
     The last answer from the shop database (live.js) wins. A copy up to a day old
     covers a slow or missing connection; without one, data.js does. */
  var live = w.Live && w.Live.on ? read(KEY.live, null) : null;
  if (live && Date.now() - live.at > 864e5) live = null;
  function setLive(data) { live = data; write(KEY.live, data); }

  function getBusiness() { return Object.assign(clone(DEF.business), live ? clone(live.business) : {}); }
  function getProducts() { return clone(live ? live.products : DEF.products); }
  function productById(id) {
    var all = getProducts();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function lastUpdated() { return live && live.changed; }
  /* everything on show as one string, the same whatever order the fields come in */
  function snapshot() {
    return JSON.stringify([getProducts(), getBusiness()], function (k, v) {
      return !v || typeof v !== "object" || Array.isArray(v) ? v : Object.keys(v).sort().reduce(function (o, i) { o[i] = v[i]; return o; }, {});
    });
  }

  /* ---------- theme ---------- */
  function getTheme() { return read(KEY.theme, null); }
  function setTheme(t) { write(KEY.theme, t); }
  function applyTheme(t) {
    var el = document.documentElement;
    if (t === "light" || t === "dark") { el.setAttribute("data-theme", t); }
    else { el.removeAttribute("data-theme"); }
  }

  /* ---------- cart : { id: quantity }, plus how each cut is wanted : { id: [labels] } ----------
     Anything removed from the catalog or out of stock drops out of the cart. */
  function getCart() {
    var c = read(KEY.cart, {}) || {}, out = {};
    Object.keys(c).forEach(function (id) { var p = productById(id); if (p && p.available !== false && c[id] > 0) out[id] = c[id]; });
    return out;
  }
  function saveCart(c) { write(KEY.cart, c); }
  function cartSet(id, qty) {
    var c = getCart();
    qty = Math.round(Number(qty) * 100) / 100;
    if (qty > 0) c[id] = qty;
    else { delete c[id]; var all = read(KEY.prep, {}) || {}; delete all[id]; write(KEY.prep, all); }
    saveCart(c); return c;
  }
  function cartAdd(id, qty) { return cartSet(id, (getCart()[id] || 0) + Number(qty)); }
  /* one press of − or + ; going under the smallest size we sell removes the cut */
  function cartStep(id, dir) {
    var p = productById(id); if (!p) return getCart();
    var next = (getCart()[id] || 0) + dir * (p.step || 0.5);
    return cartSet(id, next < (p.min || 0.5) ? 0 : next);
  }
  function cartSubtotal() {
    var c = getCart();
    return Object.keys(c).reduce(function (sum, id) { return sum + productById(id).price * c[id]; }, 0);
  }
  function getPrep(id) {
    var picked = (read(KEY.prep, {}) || {})[id] || [], groups = (productById(id) || {}).prep || [];
    return [].concat.apply([], groups).filter(function (l) { return picked.indexOf(l) > -1; });
  }
  function togglePrep(id, label) {
    var picked = getPrep(id), had = picked.indexOf(label) > -1;
    var group = ((productById(id) || {}).prep || []).filter(function (g) { return g.indexOf(label) > -1; })[0] || [];
    picked = picked.filter(function (l) { return group.indexOf(l) < 0; });
    if (!had) picked.push(label);
    var all = read(KEY.prep, {}) || {}; all[id] = picked; write(KEY.prep, all);
  }

  /* ---------- delivery ---------- */
  /* KES, 0 for free, or null when it still has to be agreed on WhatsApp */
  function deliveryFor(subtotal, area) {
    var over = Number(getBusiness().freeDeliveryThreshold) || 0;
    if (over && subtotal >= over) return 0;
    return area && area.fee != null ? Number(area.fee) : null;
  }
  /* "free", "KSh 150", "KSh 30 per km", or "" when it is agreed on WhatsApp */
  function feeText(a) { return a.perKm ? format(a.perKm) + " per km" : a.fee == null ? "" : Number(a.fee) === 0 ? "free" : format(a.fee); }
  /* the admin panel edits areas as lines of text: "Kinoo = 150", "Uthiru = free", "Further = 30 per km", "Karen".
     An amount it cannot read stays in the name, "=" and all, for the panel to point out. */
  function areasToText(areas) {
    return (areas || []).map(function (a) { return a.name + (a.perKm ? " = " + a.perKm + " per km" : a.fee == null ? "" : " = " + (Number(a.fee) === 0 ? "free" : a.fee)); }).join("\n");
  }
  function textToAreas(text) {
    return String(text).split("\n").map(function (line) {
      var m = /^(.*?)(?:=\s*(?:KSh|KES)?\.?\s*(free|[\d,]+)\s*(?:\/-)?\s*((?:\/|per)\s*km)?)?$/i.exec(line.trim());
      var name = m[1].trim(), amount = m[2] == null ? null : /free/i.test(m[2]) ? 0 : Number(m[2].replace(/,/g, ""));
      if (!name) return null;
      return m[3] && amount ? { name: name, fee: null, perKm: amount } : { name: name, fee: amount };
    }).filter(Boolean);
  }

  /* ---------- product art (inline SVG, currentColor) ---------- */
  var ICONS = {
    beef:    '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6c14-4 34 0 38 12s-8 24-28 24S2 34 6 22 12 8 20 6Z"/><path d="M40 18c-3 3-3 8 0 11M30 16c-4 4-4 12 0 16" opacity=".55"/></svg>',
    goat:    '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c14-3 30 2 30 14s-14 16-26 14S8 34 12 22a13 13 0 0 1 10-12Z"/><path d="M22 10c-4-4-12-3-14 2s2 9 7 9"/></svg>',
    pork:    '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="12" width="48" height="24" rx="8"/><path d="M8 20h48M8 28h48" opacity=".5"/></svg>',
    chicken: '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M42 8a13 13 0 0 0-20 16l-9 9a5 5 0 0 0 7 7l9-9A13 13 0 0 0 42 8Z"/><path d="m14 34-5 2 2 5"/></svg>',
    mince:   '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 30h44v2a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10Z"/><path d="M14 30c0-8 8-12 18-12s18 4 18 12"/><path d="M24 20l3-4M34 19l3-5M43 21l3-4" opacity=".7"/></svg>',
    offal:   '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 8c8 0 12 5 12 11 0 5-4 8-4 13a8 8 0 0 1-16 0c0-5-4-8-4-13C20 13 24 8 32 8Z"/><path d="M32 14c3 4 3 9 0 13" opacity=".55"/></svg>',
    steak:   '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6c14-4 34 0 38 12s-8 24-28 24S2 34 6 22 12 8 20 6Z"/></svg>',
    fish:    '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 24c6-9 20-14 34-11 6 1.3 11 4 16 11-5 7-10 9.7-16 11-14 3-28-2-34-11Z"/><path d="M12 24 4 15v18l8-9Z"/><circle cx="50" cy="21" r="1.5" fill="currentColor" stroke="none"/><path d="M34 17c3 4 3 10 0 14" opacity=".5"/></svg>'
  };
  function icon(name) { return ICONS[name] || ICONS.beef; }

  w.Store = {
    KEY: KEY,
    defaults: DEF,
    format: format, formatKg: formatKg,
    setLive: setLive, snapshot: snapshot, lastUpdated: lastUpdated,
    getBusiness: getBusiness, getProducts: getProducts, productById: productById,
    getTheme: getTheme, setTheme: setTheme, applyTheme: applyTheme,
    getCart: getCart, cartAdd: cartAdd, cartSet: cartSet, cartStep: cartStep, cartSubtotal: cartSubtotal,
    getPrep: getPrep, togglePrep: togglePrep,
    deliveryFor: deliveryFor, feeText: feeText, areasToText: areasToText, textToAreas: textToAreas,
    icon: icon
  };

  /* apply saved theme immediately to avoid flash */
  applyTheme(getTheme());
})(window);
