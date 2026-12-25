/* =============================================================
   Elite Butchery — LIVE DATA
   Reads and writes the shop's Supabase database over plain HTTPS.
   With the two settings below left blank the shop shows data.js and
   the admin panel stays closed.

   The publishable key (sb_publishable_...) is meant to be public:
   supabase/schema.sql decides what it can do, which is read.
   Never put a secret or service_role key here.
   After changing either, run  node tools/prerender.js
   ============================================================= */
(function (w) {
  "use strict";
  var PROJECT_URL = "https://xcqrrcczukqgxivujguy.supabase.co";
  var PUBLISHABLE_KEY = "sb_publishable_N-wdrFU2EqqZqg38FHCBXQ_402kH8eT";
  var SESSION = "butchery_session_v1", session = null;

  function call(method, path, body, opts) {
    opts = opts || {};
    var headers = { apikey: PUBLISHABLE_KEY };
    if (opts.token) headers.Authorization = "Bearer " + opts.token;
    if (body) headers["Content-Type"] = "application/json";
    if (opts.rows) headers.Prefer = "return=representation";
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 12000);
    return fetch(PROJECT_URL + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, signal: stop.signal, cache: "no-store" }).then(function (r) {
      return r.text().then(function (t) {
        var data = null; try { data = t ? JSON.parse(t) : null; } catch (e) {}
        if (r.ok) return data;
        var err = new Error((data && (data.msg || data.message || data.error_description)) || "The shop database answered " + r.status);
        err.status = r.status; throw err;
      });
    }, function () { var err = new Error("No connection. Check your internet and try again."); err.offline = true; throw err; })
      .finally(function () { clearTimeout(timer); });
  }

  /* ---------- a database row <-> a product as data.js writes it ---------- */
  function fromRow(r) {
    var p = { id: r.id, name: r.name, swahili: r.swahili, category: r.category, art: r.art, img: r.img, unit: r.unit,
      price: Number(r.price), step: Number(r.step), min: Number(r.min), available: r.available, tag: r.tag, desc: r.description };
    if (r.start_qty != null) p.start = Number(r.start_qty);
    if (r.price_from) p.priceFrom = true;
    if (r.price_note) p.priceNote = r.price_note;
    if (r.prep && r.prep.length) p.prep = r.prep;
    return p;
  }
  function toRow(p, sort) {
    return { id: p.id, name: p.name, swahili: p.swahili || "", category: p.category || "Other", description: p.desc || "", art: p.art || "beef", img: p.img || "",
      unit: p.unit === "each" ? "each" : "kg", price: Number(p.price) || 0, price_from: !!p.priceFrom, price_note: p.priceNote || "",
      step: p.step || 0.5, min: p.min || 0.5, start_qty: p.start || null, available: p.available !== false, tag: p.tag || "", prep: p.prep || [], sort: sort || 0 };
  }

  /* ---------- reading (everyone) ---------- */
  function fetchShop() {
    return Promise.all([
      call("GET", "/rest/v1/shop_products?select=*&order=sort,id"),
      call("GET", "/rest/v1/shop_settings?select=data,updated_at&id=eq.1")
    ]).then(function (got) {
      var rows = got[0], settings = got[1][0];
      if (!rows.length || !settings) throw new Error("The shop database is empty.");   // never show an empty counter
      var changed = rows.map(function (r) { return Date.parse(r.updated_at); }).concat(Date.parse(settings.updated_at));
      return { products: rows.map(fromRow), business: settings.data, changed: Math.max.apply(null, changed), at: Date.now() };
    });
  }

  /* ---------- signing in (the owner) ---------- */
  function keep(s) {
    session = s && { access: s.access_token, refresh: s.refresh_token, until: Date.now() + s.expires_in * 1000 };
    try { if (session) localStorage.setItem(SESSION, JSON.stringify(session)); else localStorage.removeItem(SESSION); } catch (e) {}
  }
  function saved() {
    if (!session) try { session = JSON.parse(localStorage.getItem(SESSION)); } catch (e) {}
    return session;
  }
  function signedOut() { var e = new Error("Please sign in again."); e.signedOut = true; return e; }
  var renewing = null;
  /* a token that is good for at least another minute */
  function token() {
    var s = saved();
    if (!s) return Promise.reject(signedOut());
    if (s.until - Date.now() > 60000) return Promise.resolve(s.access);
    if (!renewing) renewing = call("POST", "/auth/v1/token?grant_type=refresh_token", { refresh_token: s.refresh }).then(function (n) { keep(n); return n.access_token; }, function (e) {
      if (e.offline || e.status >= 500 || e.status === 429) throw e;      // not the login's fault: stay signed in
      keep(null); throw signedOut();
    }).finally(function () { renewing = null; });
    return renewing;
  }
  function signIn(email, password) {
    return call("POST", "/auth/v1/token?grant_type=password", { email: email, password: password }).then(function (s) {
      keep(s); return write("GET", "/rest/v1/shop_admins?select=user_id");
    }).then(function (rows) {
      if (rows.length) return;
      return signOut().then(function () { throw new Error("This login is not allowed to edit the shop."); });
    });
  }
  function signOut() {
    return token().then(function (t) { return call("POST", "/auth/v1/logout?scope=local", null, { token: t }); }).catch(function () {}).then(function () { keep(null); });
  }

  /* ---------- writing (the owner) ---------- */
  function write(method, path, body) {
    return token().then(function (t) { return call(method, path, body, { token: t, rows: method !== "GET" && path.indexOf("/rest/") === 0 }); }).catch(function (e) {
      if (e.status === 401) { keep(null); throw signedOut(); }
      throw e;
    });
  }
  /* the database answers a change it did not allow with "no rows", not an error */
  function mustChange(rows) { if (!rows || !rows.length) throw new Error("Not saved. This login may no longer be allowed to edit the shop."); return rows; }
  function one(id) { return "/rest/v1/shop_products?id=eq." + encodeURIComponent(id); }

  w.Live = {
    on: !!(PROJECT_URL && PUBLISHABLE_KEY), url: PROJECT_URL, fromRow: fromRow, toRow: toRow, fetchShop: fetchShop,
    signedIn: function () { return !!saved(); }, signIn: signIn, signOut: signOut,
    setPassword: function (password) { return write("PUT", "/auth/v1/user", { password: password }); },
    updateProduct: function (id, fields) { return write("PATCH", one(id), fields).then(mustChange); },
    addProduct: function (p, sort) { return write("POST", "/rest/v1/shop_products", toRow(p, sort)).then(mustChange); },
    removeProduct: function (id) { return write("DELETE", one(id)).then(mustChange); },
    saveSettings: function (data) { return write("PATCH", "/rest/v1/shop_settings?id=eq.1", { data: data }).then(mustChange); }
  };
})(window);
