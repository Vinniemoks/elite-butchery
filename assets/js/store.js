/* =============================================================
   Elite Butchery — SHARED STORE
   Currency (KES), persistence, cart, icons, export helpers.
   localStorage is the "live" store shared by the storefront and
   the admin panel on this browser/device.
   ============================================================= */
(function (w) {
  "use strict";

  var KEY = {
    products: "butchery_products_v1",
    business: "butchery_business_v1",
    cart:     "butchery_cart_v1",
    prep:     "butchery_prep_v1",
    pin:      "butchery_pin_v1",
    theme:    "butchery_theme_v1",
    updated:  "butchery_updated_v1"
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

  /* ---------- one-time number change (Dec 2026) ----------
     Settings saved in the admin panel override data.js, so a device that
     saved settings before the change would keep showing the old line. Swap
     only the retired number, once; anything else saved is left alone. */
  (function moveToNewNumber() {
    var RETIRED = "718509658", flag = "butchery_number_moved_v1";
    if (read(flag, false)) return;
    var stored = read(KEY.business, null);
    if (stored) {
      ["phone", "whatsapp"].forEach(function (k) {
        if (String(stored[k] || "").replace(/\D/g, "").slice(-9) === RETIRED) stored[k] = DEF.business[k];
      });
      write(KEY.business, stored);
    }
    write(flag, true);
  })();

  /* ---------- one-time catalog top-up (Dec 2026) ----------
     Same reason: a catalog saved in the admin panel lacks the cutting choices,
     half capons and "from" price added later. Prices and stock are not touched. */
  (function topUpCatalog() {
    var flag = "butchery_catalog_topup_v1";
    if (read(flag, false)) return;
    var stored = read(KEY.products, null);
    if (stored) {
      stored.forEach(function (p) {
        var d = DEF.products.filter(function (x) { return x.id === p.id; })[0];
        if (!d) return;
        Object.keys(d).forEach(function (k) { if (!(k in p)) p[k] = clone(d[k]); });
        if (p.id === "capon" && p.step === 1 && p.min === 1) { p.step = d.step; p.min = d.min; }
        if (p.priceNote === "from · priced by size") p.priceNote = d.priceNote;
      });
      write(KEY.products, stored);
    }
    write(flag, true);
  })();

  /* ---------- business settings ---------- */
  function getBusiness() {
    var stored = read(KEY.business, null);
    return Object.assign({}, clone(DEF.business), stored || {});
  }
  function saveBusiness(obj) {
    write(KEY.business, obj);
    write(KEY.updated, Date.now());
  }

  /* ---------- products ---------- */
  function getProducts() {
    var stored = read(KEY.products, null);
    return stored ? stored : clone(DEF.products);
  }
  function saveProducts(arr) {
    write(KEY.products, arr);
    write(KEY.updated, Date.now());
  }
  function productById(id) {
    var all = getProducts();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function lastUpdated() { return read(KEY.updated, null); }

  /* ---------- admin PIN (client-side only) ----------
     Kept as "pbkdf2$rounds$salt$hash" so the PIN itself is never in the
     public files. This guards the panel on this device, nothing more. */
  function b64(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); }
  function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function derive(pin, salt, rounds) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]).then(function (key) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: rounds }, key, 256);
    }).then(b64);
  }
  function getPinHash() { return read(KEY.pin, null) || DEF.adminPinHash || ""; }
  function setPinHash(h) { write(KEY.pin, h); }
  function setPin(pin) {
    var salt = crypto.getRandomValues(new Uint8Array(16)), rounds = 600000;
    return derive(String(pin), salt, rounds).then(function (h) { setPinHash("pbkdf2$" + rounds + "$" + b64(salt) + "$" + h); });
  }
  function checkPin(pin) {
    var saved = String(getPinHash()), part = saved.split("$");
    if (part[0] !== "pbkdf2") {                       // a PIN saved on this device before hashing
      var ok = saved !== "" && String(pin) === saved;
      return ok ? setPin(pin).then(function () { return true; }) : Promise.resolve(false);
    }
    return derive(String(pin), unb64(part[2]), +part[1]).then(function (h) { return h === part[3]; });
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
  /* the admin panel edits areas as lines of text: "Kinoo = 150", "Uthiru = free", "Karen" */
  function areasToText(areas) {
    return (areas || []).map(function (a) { return a.name + (a.fee == null ? "" : " = " + (Number(a.fee) === 0 ? "free" : a.fee)); }).join("\n");
  }
  function textToAreas(text) {
    return String(text).split("\n").map(function (line) {
      var m = /^(.*?)(?:=\s*(?:KSh|KES)?\s*(free|[\d,]+)\s*)?$/i.exec(line.trim());
      var name = (m[1] || "").trim();
      return name ? { name: name, fee: m[2] == null ? null : /free/i.test(m[2]) ? 0 : Number(m[2].replace(/,/g, "")) } : null;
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

  /* ---------- export current live data back into data.js ---------- */
  function exportDataJs() {
    var out = {
      business: getBusiness(),
      adminPinHash: getPinHash(),
      products: getProducts()
    };
    return "/* =============================================================\n" +
           "   Elite Butchery — DEFAULT DATA (source of truth)\n" +
           "   Exported from the Admin panel on " + new Date().toString() + "\n" +
           "   Prices are Kenyan Shillings (KES).\n" +
           "   Then run  node tools/prerender.js  to refresh what search engines see.\n" +
           "   ============================================================= */\n" +
           "window.BUTCHERY_DEFAULTS = " + JSON.stringify(out, null, 2) + ";\n";
  }

  /* ---------- reset everything to shipped defaults ---------- */
  function resetAll() {
    [KEY.products, KEY.business, KEY.pin, KEY.updated].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    });
  }

  w.Store = {
    KEY: KEY,
    defaults: DEF,
    format: format, formatKg: formatKg,
    getBusiness: getBusiness, saveBusiness: saveBusiness,
    getProducts: getProducts, saveProducts: saveProducts, productById: productById, lastUpdated: lastUpdated,
    getPinHash: getPinHash, setPinHash: setPinHash, setPin: setPin, checkPin: checkPin,
    getTheme: getTheme, setTheme: setTheme, applyTheme: applyTheme,
    getCart: getCart, cartAdd: cartAdd, cartSet: cartSet, cartStep: cartStep, cartSubtotal: cartSubtotal,
    getPrep: getPrep, togglePrep: togglePrep,
    deliveryFor: deliveryFor, areasToText: areasToText, textToAreas: textToAreas,
    icon: icon, exportDataJs: exportDataJs, resetAll: resetAll
  };

  /* apply saved theme immediately to avoid flash */
  applyTheme(getTheme());
})(window);
