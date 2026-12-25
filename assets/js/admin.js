/* =============================================================
   Elite Butchery — ADMIN
   Signs the owner in and saves straight to the shop database
   (live.js). A price or stock change is saved as it is made, and
   shoppers see it the next time their page asks.
   ============================================================= */
(function () {
  "use strict";
  var S = window.Store, Live = window.Live;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---- toast ---- */
  var toastEl = $("#toast"), toastMsg = $("#toastMsg"), toastT;
  function toast(msg) { toastMsg.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 2600); }

  /* ---- theme ---- */
  $("#themeToggle").addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme");
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme:dark)").matches;
    var next = !cur ? (prefersDark ? "light" : "dark") : (cur === "dark" ? "light" : "dark");
    S.setTheme(next); S.applyTheme(next);
  });

  /* ---- signing in ---- */
  function lock(why) {
    $("#dash").hidden = true; $("#login").hidden = false;
    $("#loginErr").textContent = why || "";
    if (!Live.on) {
      $("#loginForm").hidden = true;
      $("#loginErr").textContent = "The shop database is not connected yet. See “Connecting the shop database” in README.md.";
    }
  }
  /* an expired login goes back to the sign-in card, wherever it was noticed */
  function failed(e) { if (e.signedOut) lock(e.message); return e.message; }

  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = $("#loginForm button"), pass = $("#password");
    btn.disabled = true; $("#loginErr").textContent = "";
    Live.signIn($("#email").value.trim(), pass.value).then(function () { pass.value = ""; open(); }, function (er) {
      $("#loginErr").textContent = er.status === 400 ? "That email or password is not right." : er.message;
    }).then(function () { btn.disabled = false; });
  });
  $("#logout").addEventListener("click", function () { Live.signOut().then(function () { lock(); }); });

  /* ---- loading what is live now ---- */
  var loaded = 0, dirty = false;     // dirty: settings typed but not saved
  function open() {
    $("#login").hidden = true; $("#dash").hidden = false;
    $("#panels").hidden = !loaded; $("#loading").hidden = !!loaded;
    $("#loadMsg").textContent = "Loading the live prices…"; $("#retry").hidden = true;
    return Live.fetchShop().then(function (d) {
      S.setLive(d); loaded = Date.now();
      renderTable(); showName(); if (!dirty) fillSettings();
      $("#panels").hidden = false; $("#loading").hidden = true;
    }, function (e) {
      if (loaded) { toast(e.message); return; }
      $("#loadMsg").textContent = e.message; $("#retry").hidden = false;
    });
  }
  $("#retry").addEventListener("click", open);
  // the phone was put away and taken out again: show what is live now, unless a price is being typed
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && loaded && !$("#dash").hidden && Date.now() - loaded > 30000 && !$("#priceBody").contains(document.activeElement)) open();
  });
  function showName() { $$('[data-biz="name"]').forEach(function (el) { el.textContent = S.getBusiness().name; }); }
  /* keep this device's copy of the shop in step with a change just saved */
  function remember(products, business) { S.setLive({ products: products || S.getProducts(), business: business || S.getBusiness(), changed: Date.now(), at: Date.now() }); }

  /* ---- prices and stock ---- */
  function renderTable() {
    var products = S.getProducts();
    $("#priceBody").innerHTML = products.map(rowHtml).join("");
    var cats = products.map(function (p) { return p.category; }).concat("Other").filter(function (c, i, all) { return all.indexOf(c) === i; });
    $("#a-cat").innerHTML = cats.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("");
  }
  function rowHtml(p) {
    var name = esc(p.name), on = p.available !== false;
    return '<tr data-id="' + esc(p.id) + '"' + (on ? "" : ' class="is-out"') + '>'
      + '<td class="pname"><b>' + name + '</b>' + (p.swahili ? '<span>' + esc(p.swahili) + '</span>' : '') + '</td>'
      + '<td class="pcat">' + esc(p.category) + '</td>'
      + '<td class="pprice"><span class="priceinput"><span class="pre">' + (p.priceFrom ? "from " : "") + 'KSh</span><input type="number" inputmode="decimal" min="1" step="any" value="' + Number(p.price) + '" data-price aria-label="Price for ' + name + '" /><span class="suf">' + (p.unit === "each" ? "each" : "/kg") + '</span></span></td>'
      + '<td class="pstock"><label class="switch"><input type="checkbox" data-avail aria-label="' + name + ' in stock"' + (on ? " checked" : "") + ' /><span class="slider"></span></label><span class="stockword" aria-hidden="true">' + (on ? "In stock" : "Sold out") + '</span></td>'
      + '<td class="pdel"><button type="button" class="rowdel" data-del aria-label="Remove ' + name + '">Remove</button></td>'
      + '<td class="pnote" role="status"></td>'
      + '</tr>';
  }
  function rowOf(id) { return $$("#priceBody tr").filter(function (r) { return r.dataset.id === id; })[0]; }

  /* save one change to one cut; the row says how it went, and goes back to the live value if it failed */
  function save(id, fields, control) {
    var row = rowOf(id), note = $(".pnote", row), box = $$("input,button", row), hadFocus = document.activeElement === control;
    note.className = "pnote"; note.textContent = "Saving…";
    box.forEach(function (el) { el.disabled = true; });
    Live.updateProduct(id, fields).then(function (rows) {
      var fresh = Live.fromRow(rows[0]);
      remember(S.getProducts().map(function (p) { return p.id === id ? fresh : p; }));
      return { text: fields.price ? "Live: " + S.format(fresh.price) : fresh.available ? "Live: in stock" : "Live: sold out", good: true };
    }, function (e) { return { text: failed(e) }; }).then(function (told) {
      row.outerHTML = rowHtml(S.productById(id));
      row = rowOf(id); note = $(".pnote", row);
      note.className = "pnote " + (told.good ? "is-good" : "is-bad"); note.textContent = told.text;
      if (hadFocus) $(control.hasAttribute("data-price") ? "[data-price]" : "[data-avail]", row).focus();
      if (told.good) setTimeout(function () { note.textContent = ""; }, 4000);
    });
  }

  $("#priceBody").addEventListener("change", function (e) {
    var id = e.target.closest("tr").dataset.id, p = S.productById(id);
    if (e.target.hasAttribute("data-avail")) { save(id, { available: e.target.checked }, e.target); return; }
    var price = Math.round(Number(e.target.value) * 100) / 100, back = function () { e.target.value = p.price; };
    if (!(price > 0)) { back(); toast("Type a price above 0, or mark it sold out"); return; }
    if (price === p.price) { back(); return; }
    // a missing or extra zero would reach customers straight away
    if ((price < p.price / 2 || price > p.price * 2) && !confirm("Change " + p.name + " from " + S.format(p.price) + " to " + S.format(price) + "?")) { back(); return; }
    save(id, { price: price }, e.target);
  });
  $("#priceBody").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.hasAttribute("data-price")) { e.preventDefault(); e.target.blur(); } });

  $("#priceBody").addEventListener("click", function (e) {
    var del = e.target.closest("[data-del]"); if (!del) return;
    var id = del.closest("tr").dataset.id, p = S.productById(id);
    if (!confirm('Remove "' + p.name + '" from the shop for good?\n\nIf it is only finished for today, switch it to sold out instead.')) return;
    del.disabled = true;
    Live.removeProduct(id).then(function () {
      remember(S.getProducts().filter(function (x) { return x.id !== id; }));
      renderTable(); toast(p.name + " removed from the shop");
    }).catch(function (er) { del.disabled = false; toast(failed(er)); });
  });

  $("#addForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = e.target, btn = $("button", form), name = $("#a-name").value.trim(), price = Number($("#a-price").value), each = $("#a-unit").value === "each", cat = $("#a-cat").value;
    if (!name || !(price > 0)) { toast("Add a name and a price above 0"); return; }
    var products = S.getProducts(), like = products.filter(function (p) { return p.category === cat; })[0];
    var p = { id: (name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "cut") + "-" + Math.random().toString(36).slice(2, 5),
      name: name, category: cat, art: like ? like.art : "beef", unit: each ? "each" : "kg", price: price, step: each ? 1 : 0.5, min: each ? 1 : 0.5 };
    btn.disabled = true;
    Live.addProduct(p, products.length).then(function (rows) {
      remember(products.concat(Live.fromRow(rows[0])));
      renderTable(); form.reset(); toast(name + " is in the shop");
    }).catch(function (er) { toast(failed(er)); }).then(function () { btn.disabled = false; });
  });

  /* ---- settings ---- */
  var FIELDS = { "s-name": "name", "s-location": "location", "s-tagline": "tagline", "s-address": "address",
    "s-phone": "phone", "s-whatsapp": "whatsapp", "s-maps": "maps", "s-mpesa": "mpesaTill", "s-mpesaname": "mpesaName", "s-hours": "hours" };
  var AMOUNTS = { "s-free": "freeDeliveryThreshold", "s-give": "givebackPercent" };
  function fillSettings() {
    var b = S.getBusiness();
    Object.keys(FIELDS).forEach(function (id) { $("#" + id).value = b[FIELDS[id]] || ""; });
    Object.keys(AMOUNTS).forEach(function (id) { $("#" + id).value = b[AMOUNTS[id]] || 0; });
    $("#s-areas").value = S.areasToText(b.deliveryAreas);
    dirty = false;
  }
  $("#settingsForm").addEventListener("input", function () { dirty = true; });
  $("#settingsForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var b = S.getBusiness(), err = $("#settingsErr"), btn = $("button", e.target);
    Object.keys(FIELDS).forEach(function (id) { b[FIELDS[id]] = $("#" + id).value.trim(); });
    Object.keys(AMOUNTS).forEach(function (id) { b[AMOUNTS[id]] = Number($("#" + id).value) || 0; });
    b.whatsapp = b.whatsapp.replace(/\D/g, "").replace(/^0/, "254");
    b.deliveryAreas = S.textToAreas($("#s-areas").value);
    if (!b.deliveryAreas.length) b.deliveryAreas = S.defaults.business.deliveryAreas;
    // every order goes to this number
    if (!/^254\d{9}$/.test(b.whatsapp)) { err.textContent = "The WhatsApp number should look like 254712345678."; $("#s-whatsapp").focus(); return; }
    var unclear = b.deliveryAreas.filter(function (a) { return a.name.indexOf("=") > -1; })[0];
    if (unclear) { err.textContent = "The fee in “" + unclear.name + "” is not clear. Write it like = 150, = free or = 30 per km."; $("#s-areas").focus(); return; }
    err.textContent = ""; btn.disabled = true;
    Live.saveSettings(b).then(function () {
      remember(null, b); fillSettings(); showName(); toast("Settings are live");
    }).catch(function (er) { err.textContent = failed(er); }).then(function () { btn.disabled = false; });
  });

  /* ---- password ---- */
  $("#passwordForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var a = $("#s-pass"), b = $("#s-pass2"), err = $("#passwordErr"), btn = $("button", e.target);
    err.textContent = a.value.length < 10 ? "Use at least 10 characters." : a.value !== b.value ? "The two passwords do not match." : "";
    if (err.textContent) return;
    btn.disabled = true;
    Live.setPassword(a.value).then(function () { e.target.reset(); toast("Password changed"); }).catch(function (er) { err.textContent = failed(er); }).then(function () { btn.disabled = false; });
  });

  /* ---- init ---- */
  if (Live.on && Live.signedIn()) open(); else lock();
})();
