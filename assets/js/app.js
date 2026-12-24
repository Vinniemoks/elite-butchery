/* =============================================================
   Elite Butchery — STOREFRONT
   ============================================================= */
(function () {
  "use strict";
  var S = window.Store;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* +254 724 093 238 -> 0724 093 238 */
  function localPhone(phone) {
    var d = String(phone || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("254") === 0) d = "0" + d.slice(3);
    return d.length === 10 ? d.slice(0, 4) + " " + d.slice(4, 7) + " " + d.slice(7) : String(phone || "");
  }

  /* ---- "open now" from the hours text, in Nairobi time (UTC+3) ---- */
  function openState(hours) {
    var m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(hours || "");
    if (!m) return null;
    function mins(h, mm, ap) { return ((+h % 12) + (/pm/i.test(ap) ? 12 : 0)) * 60 + (+mm || 0); }
    var from = mins(m[1], m[2], m[3]), to = mins(m[4], m[5], m[6]);
    var now = new Date(), t = (now.getUTCHours() * 60 + now.getUTCMinutes() + 180) % 1440;
    var open = to > from ? (t >= from && t < to) : (t >= from || t < to);
    var label = function (h, mm, ap) { return h + (+mm ? ":" + mm : "") + ap.toLowerCase(); };
    return { open: open, text: open ? "Open now, until " + label(m[4], m[5], m[6]) : "Closed now, opens " + label(m[1], m[2], m[3]) };
  }

  /* ---- bind business settings into the page ---- */
  function bindBusiness() {
    var b = S.getBusiness();
    b.phoneLocal = localPhone(b.phone);
    $$("[data-biz]").forEach(function (el) {
      var key = el.getAttribute("data-biz");
      if (b[key] != null && b[key] !== "") el.textContent = b[key];
    });
    $$("[data-biz-link]").forEach(function (el) {
      var key = el.getAttribute("data-biz-link");
      if (key === "phone") el.textContent = b.phone;
      if (key === "phone" || key === "call") el.href = "tel:" + (b.phone || "").replace(/[^\d+]/g, "");
      if (key === "wa") el.href = "https://wa.me/" + (b.whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent("Hello " + b.name + ", ");
      if (key === "email") { el.textContent = b.email; el.href = "mailto:" + b.email; }
      if (key === "maps") { el.href = b.maps || "#"; if (!b.maps) el.style.display = "none"; }
    });
    document.title = b.name + " — Fresh Meat Delivery in " + b.location;
    var yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();
    // M-Pesa block only shows when a till is set
    var mp = $("#mpesaBlock");
    if (mp) { if (b.mpesaTill) { mp.hidden = false; } else { mp.hidden = true; } }
    var st = openState(b.hours), on = $("#openNow");
    if (on) { on.hidden = !st; if (st) { on.classList.toggle("is-closed", !st.open); $("span", on).textContent = st.text; } }
    // last updated
    var u = S.lastUpdated(), up = $("#updated");
    if (up) up.textContent = u ? "Prices updated " + new Date(u).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "";
  }

  /* ---- group products by category, preserving first-seen order ---- */
  function grouped() {
    var products = S.getProducts(), order = [], groups = {};
    products.forEach(function (p) {
      var c = p.category || "Other";
      if (!groups[c]) { groups[c] = []; order.push(c); }
      groups[c].push(p);
    });
    return { order: order, groups: groups };
  }

  function cardHtml(p) {
    var out = p.available === false;
    var step = p.step || 0.5, min = p.min || 0.5;
    return '<article class="card' + (out ? ' out' : '') + '" id="cut-' + esc(p.id) + '">'
      + '<div class="hang">'
      + '<svg class="hook" viewBox="0 0 28 60" aria-hidden="true"><use href="#hook"/></svg>'
      + '<div class="art">'
      +   (p.tag ? '<span class="tagchip">' + esc(p.tag) + '</span>' : '')
      +   (out ? '<span class="outchip">Out of stock</span>' : '')
      +   S.icon(p.art)
      +   (p.img ? '<img class="art-photo" src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.remove()" />' : '')
      + '</div>'
      + '<div class="body">'
      +   '<div class="top"><div><h3>' + esc(p.name) + '</h3>' + (p.swahili ? '<span class="sw">' + esc(p.swahili) + '</span>' : '') + '</div>'
      +     '<span class="price num">' + S.format(p.price) + '<small>' + unitLabel(p) + '</small></span></div>'
      +   '<p class="desc">' + esc(p.desc || "") + '</p>'
      +   (out ? '<button class="btn btn--ghost btn--block" disabled>Unavailable</button>'
            : '<div class="buy">'
              + '<div class="stepper" role="group" aria-label="Quantity for ' + esc(p.name) + '">'
              +   '<button type="button" data-step="' + p.id + '" data-d="-1" aria-label="Less">−</button>'
              +   '<span class="val num" data-val="' + p.id + '" data-step-kg="' + step + '" data-min-kg="' + min + '" data-unit="' + (p.unit || "kg") + '">' + qtyText(p, min) + '</span>'
              +   '<button type="button" data-step="' + p.id + '" data-d="1" aria-label="More">+</button>'
              + '</div>'
              + '<button class="btn" data-add="' + p.id + '">Add</button>'
            + '</div>')
      + '</div></div></article>';
  }

  /* ---- render shop (grouped by category) ---- */
  var grid = $("#shopGrid");
  function renderShop() {
    var g = grouped();
    grid.innerHTML = g.order.map(function (cat) {
      var list = g.groups[cat];
      var low = Math.min.apply(null, list.map(function (p) { return Number(p.price) || 0; }));
      return '<div class="cat-group">'
        + '<h3 class="cat-head">' + esc(cat) + ' <small class="num">' + list.length + (list.length === 1 ? " cut" : " cuts") + ', from ' + S.format(low) + '</small></h3>'
        + '<div class="cat-grid">' + g.groups[cat].map(cardHtml).join("") + '</div>'
        + '</div>';
    }).join("");
    document.dispatchEvent(new CustomEvent("shop:rendered"));
  }

  /* ---- render printable price list ---- */
  function renderPriceList() {
    var el = $("#priceList"); if (!el) return;
    var g = grouped();
    el.innerHTML = g.order.map(function (cat) {
      var rows = g.groups[cat].map(function (p) {
        var note = p.priceNote ? ' <span>· ' + esc(p.priceNote) + '</span>' : '';
        return '<tr' + (p.available === false ? ' class="pl-out"' : '') + '>'
          + '<td class="pl-name">' + esc(p.name) + (p.swahili ? ' <span>(' + esc(p.swahili) + ')</span>' : '') + note + '</td>'
          + '<td class="pl-price num">' + S.format(p.price) + (isEach(p) ? ' <em>each</em>' : ' <em>/kg</em>') + (p.available === false ? ' <em>· out</em>' : '') + '</td>'
          + '</tr>';
      }).join("");
      return '<div class="pl-group"><table class="pricelist"><caption>' + esc(cat) + '</caption>'
        + '<thead class="vh"><tr><th scope="col">Cut</th><th scope="col">Price</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }).join("");
  }

  function fmtKg(n) { return (Math.round(n * 100) / 100) + " kg"; }
  function isEach(p) { return p && p.unit === "each"; }
  function unitLabel(p) { return isEach(p) ? "each" : "per kg"; }
  function qtyText(p, n) { n = Math.round(n * 100) / 100; return isEach(p) ? (n + (n === 1 ? " pc" : " pcs")) : (n + " kg"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* stepper + add (delegated) */
  grid.addEventListener("click", function (e) {
    var step = e.target.closest("[data-step]");
    if (step) {
      var val = grid.querySelector('[data-val="' + step.dataset.step + '"]');
      var stepKg = parseFloat(val.dataset.stepKg), minKg = parseFloat(val.dataset.minKg);
      var cur = parseFloat(val.textContent);
      var next = Math.max(minKg, Math.round((cur + stepKg * parseInt(step.dataset.d, 10)) * 100) / 100);
      val.textContent = (val.dataset.unit === "each") ? (next + (next === 1 ? " pc" : " pcs")) : fmtKg(next);
      return;
    }
    var add = e.target.closest("[data-add]");
    if (add) {
      var id = add.dataset.add;
      var kg = parseFloat(grid.querySelector('[data-val="' + id + '"]').textContent);
      var p = S.productById(id);
      addToOrder(p, kg, add.closest(".card"));
    }
  });

  function addToOrder(p, qty, from) {
    S.cartAdd(p.id, qty);
    render();
    toast(p.name + ", " + qtyText(p, qty) + " added");
    document.dispatchEvent(new CustomEvent("cart:add", { detail: { product: p, from: from } }));
  }

  /* add buttons outside the counter (the block, the cut chart) */
  document.addEventListener("click", function (e) {
    var q = e.target.closest("[data-quick-add]"); if (!q) return;
    var p = S.productById(q.getAttribute("data-quick-add"));
    if (p && p.available !== false) addToOrder(p, parseFloat(q.getAttribute("data-qty")) || p.min || 0.5, q);
  });

  /* ---- cart rendering ---- */
  var cartCount = $("#cartCount"), cartBtn = $("#cartOpen");
  function render() {
    var cart = S.getCart();
    var ids = Object.keys(cart);
    cartCount.textContent = ids.length;
    cartBtn.classList.toggle("has", ids.length > 0);

    var items = $("#ditems");
    if (!ids.length) {
      items.innerHTML = '<div class="dempty">'
        + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.5 12.5A2 2 0 0 0 9.5 17H18a2 2 0 0 0 2-1.6L21.5 8H6"/></svg>'
        + 'Your order is empty.<br>Add a cut from the counter to begin.</div>';
    } else {
      items.innerHTML = ids.map(function (id) {
        var p = S.productById(id); if (!p) return "";
        var kg = cart[id], step = p.step || 0.5;
        return '<div class="ditem">'
          + '<div class="di-art">' + S.icon(p.art) + (p.img ? '<img class="art-photo" src="' + esc(p.img) + '" alt="" loading="lazy" onerror="this.remove()" />' : '') + '</div>'
          + '<div class="di-mid"><b>' + esc(p.name) + '</b>'
          +   '<span class="di-price num">' + S.format(p.price) + (isEach(p) ? ' each' : ' / kg') + '</span>'
          +   '<div class="di-controls">'
          +     '<button class="qbtn" data-cq="' + id + '" data-d="-' + step + '" aria-label="Less">−</button>'
          +     '<span class="qn num">' + qtyText(p, kg) + '</span>'
          +     '<button class="qbtn" data-cq="' + id + '" data-d="' + step + '" aria-label="More">+</button>'
          +   '</div>'
          + '</div>'
          + '<div style="text-align:right"><span class="di-line num">' + S.format(p.price * kg) + '</span>'
          +   '<br><button class="rm" data-rm="' + id + '">remove</button></div>'
          + '</div>';
      }).join("");
    }

    // weighing scale in the drawer: total of everything sold by the kilo (dial reads 0-10 kg)
    var kgTotal = ids.reduce(function (n, id) { var p = S.productById(id); return n + (p && !isEach(p) ? cart[id] : 0); }, 0);
    var scale = $("#cartScale");
    scale.hidden = kgTotal === 0;
    $("span", scale).textContent = fmtKg(kgTotal);
    $(".needle", scale).style.transform = "rotate(" + Math.min(kgTotal, 10) * 33 + "deg)";

    var sub = S.cartSubtotal();
    var b = S.getBusiness();
    var del = S.deliveryFor(sub);
    $("#subtotal").textContent = S.format(sub);
    $("#delivery").textContent = sub === 0 ? "—" : (del === 0 ? "Free ≤ 1 km" : S.format(del));
    $("#delivery").style.color = (del === 0 && sub > 0) ? "var(--good)" : "";
    $("#total").textContent = S.format(sub + del);
    $("#checkout").disabled = sub === 0;

    var pay = b.mpesaTill ? "Pay on delivery or via M-Pesa Till " + b.mpesaTill + "." : "Pay on delivery.";
    var hint = $("#dhint");
    if (sub === 0) hint.textContent = "Add cuts to start your order.";
    else hint.textContent = "Free delivery within 1 km of Uthiru — beyond 1 km a delivery fee applies, confirmed on WhatsApp. " + pay;
  }

  $("#ditems").addEventListener("click", function (e) {
    var q = e.target.closest("[data-cq]");
    if (q) { S.cartAdd(q.dataset.cq, parseFloat(q.dataset.d)); render(); return; }
    var rm = e.target.closest("[data-rm]");
    if (rm) { S.cartSet(rm.dataset.rm, 0); render(); }
  });

  /* ---- WhatsApp checkout ---- */
  $("#checkout").addEventListener("click", function () {
    var b = S.getBusiness(), cart = S.getCart(), ids = Object.keys(cart);
    if (!ids.length) return;

    // require delivery details
    var nameEl = $("#ordName"), locEl = $("#ordLoc");
    var name = nameEl.value.trim(), loc = locEl.value.trim(), bad = false;
    nameEl.classList.toggle("err", !name); if (!name) bad = true;
    locEl.classList.toggle("err", !loc); if (!loc) bad = true;
    if (bad) { (name ? locEl : nameEl).focus(); toast("Please add your name and delivery location"); return; }

    var lines = ids.map(function (id) {
      var p = S.productById(id);
      return "• " + p.name + " — " + qtyText(p, cart[id]) + " @ " + S.format(p.price) + (isEach(p) ? "/ea" : "/kg") + " = " + S.format(p.price * cart[id]);
    });
    var sub = S.cartSubtotal();
    var msg = "Hello " + b.name + ", I would like to order:\n\n"
      + lines.join("\n")
      + "\n\nSubtotal: " + S.format(sub)
      + "\nDelivery: Free within 1 km of Uthiru (charges apply beyond — please confirm)"
      + "\nPayment: " + (b.mpesaTill ? "Pay on delivery or M-Pesa Till " + b.mpesaTill : "Pay on delivery")
      + "\n\nName: " + name
      + "\nDelivery location: " + loc
      + "\nPreferred time: ";
    var num = (b.whatsapp || "").replace(/[^\d]/g, "");
    var url = "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
    window.open(url, "_blank", "noopener");
    toast("Opening WhatsApp with your order…");
  });

  // clear the error outline as the user types
  ["#ordName", "#ordLoc"].forEach(function (sel) {
    var el = $(sel); if (el) el.addEventListener("input", function () { el.classList.remove("err"); });
  });

  /* ---- drawer ---- */
  var drawer = $("#drawer"), scrim = $("#scrim"), lastFocus = null;
  function openCart() { lastFocus = document.activeElement; drawer.classList.add("open"); scrim.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); $("#cartClose").focus(); }
  function closeCart() { drawer.classList.remove("open"); scrim.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); if (lastFocus) lastFocus.focus(); }
  cartBtn.addEventListener("click", openCart);
  $("#cartClose").addEventListener("click", closeCart);
  scrim.addEventListener("click", closeCart);

  /* ---- mobile nav ---- */
  var nav = $("#nav"), mt = $("#menuToggle");
  mt.addEventListener("click", function () { var o = nav.classList.toggle("open"); mt.setAttribute("aria-expanded", o); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) { nav.classList.remove("open"); mt.setAttribute("aria-expanded", "false"); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (drawer.classList.contains("open")) closeCart(); nav.classList.remove("open"); } });

  /* ---- theme toggle ---- */
  var tt = $("#themeToggle");
  tt.addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme");
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme:dark)").matches;
    var next;
    if (!cur) next = prefersDark ? "light" : "dark";
    else next = cur === "dark" ? "light" : "dark";
    S.setTheme(next); S.applyTheme(next);
  });

  /* ---- contact form ---- */
  var form = $("#contactForm");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    var checks = [
      ["cf-name", function (v) { return v.trim().length > 0; }],
      ["cf-phone", function (v) { return v.replace(/[^\d]/g, "").length >= 9; }],
      ["cf-msg", function (v) { return v.trim().length > 0; }]
    ];
    checks.forEach(function (c) {
      var el = $("#" + c[0]), field = el.closest(".field"), valid = c[1](el.value);
      field.classList.toggle("invalid", !valid);
      if (!valid) ok = false;
    });
    if (ok) {
      // actually deliver the message: open WhatsApp to the business with it prefilled
      var b = S.getBusiness();
      var text = "Hello " + b.name + ",\n\n" + $("#cf-msg").value.trim()
        + "\n\nName: " + $("#cf-name").value.trim()
        + "\nPhone: " + $("#cf-phone").value.trim();
      var num = (b.whatsapp || "").replace(/[^\d]/g, "");
      if (num) window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(text), "_blank", "noopener");
      form.querySelector("button[type=submit]").style.display = "none";
      form.querySelector(".formnote").style.display = "none";
      $("#formSuccess").classList.add("show");
      form.reset();
    }
  });
  form.addEventListener("input", function (e) { var f = e.target.closest(".field"); if (f) f.classList.remove("invalid"); });

  /* ---- toast ---- */
  var toastEl = $("#toast"), toastMsg = $("#toastMsg"), toastT;
  function toast(msg) { toastMsg.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 2600); }

  /* ---- downloadable PDF price list (vanilla, no libraries) ---- */
  function pdfEsc(s) { return String(s).replace(/([\\()])/g, "\\$1"); }
  function pdfAscii(s) {
    return String(s)
      .replace(/[‒-―]/g, "-")     // figure/en/em dashes
      .replace(/·/g, "-")              // middle dot
      .replace(/≤/g, "<=")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[^\x20-\x7E]/g, "");        // drop anything else non-ASCII
  }
  function getLogoJpeg() {
    try {
      var img = document.querySelector(".seal-logo");
      if (!img || !img.complete || !img.naturalWidth) return null;
      var size = 300, c = document.createElement("canvas");
      c.width = size; c.height = size;
      var ctx = c.getContext("2d");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size, size);
      var s = Math.min(size / img.naturalWidth, size / img.naturalHeight);
      var w = img.naturalWidth * s, h = img.naturalHeight * s;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      var b64 = c.toDataURL("image/jpeg", 0.92).split(",")[1];
      var bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { bytes: bytes, w: size, h: size };
    } catch (e) { return null; }
  }
  function buildPriceListPDF() {
    var b = S.getBusiness(), g = grouped(), cmd = [];
    var C = { ox: "0.541 0.133 0.200", brass: "0.663 0.471 0.122", ink: "0.13 0.10 0.10", grey: "0.42 0.40 0.38", ln: "0.85 0.83 0.80" };
    function T(x, y, f, s, rgb, str) { cmd.push("BT /" + f + " " + s + " Tf " + rgb + " rg " + x + " " + y + " Td (" + pdfEsc(pdfAscii(str)) + ") Tj ET"); }
    function rule(x1, x2, y) { cmd.push(C.ln + " RG 0.6 w " + x1 + " " + y + " m " + x2 + " " + y + " l S"); }
    var mL = 56, mR = 539, priceX = 452, y;
    var logo = getLogoJpeg();
    if (logo) {
      var ls = 76, lx = mL, ly = 842 - 28 - ls;
      cmd.push("q " + ls + " 0 0 " + ls + " " + lx + " " + ly + " cm /Im0 Do Q");
      T(mL + 90, ly + 54, "F2", 16, C.ox, b.name);
      T(mL + 90, ly + 38, "F1", 10, C.brass, "Price List  -  KES per kilogram");
      T(mL + 90, ly + 24, "F1", 8.5, C.grey, b.address + "    " + b.phone);
      if (b.mpesaTill) T(mL + 90, ly + 9, "F2", 9.5, C.ox, "M-Pesa Buy Goods Till:  " + b.mpesaTill);
      rule(mL, mR, ly - 10); y = ly - 30;
    } else {
      T(mL, 792, "F2", 22, C.ox, b.name);
      T(mL, 773, "F1", 11, C.brass, "Price List  -  KES per kilogram");
      T(mL, 761, "F1", 9, C.grey, b.address + "    " + b.phone + "    " + b.hours);
      if (b.mpesaTill) { T(mL, 747, "F2", 10, C.ox, "M-Pesa Buy Goods Till:  " + b.mpesaTill); rule(mL, mR, 736); y = 718; }
      else { rule(mL, mR, 749); y = 729; }
    }
    g.order.forEach(function (cat) {
      T(mL, y, "F2", 12, C.ox, cat.toUpperCase());
      rule(mL, mR, y - 6); y -= 19;
      g.groups[cat].forEach(function (p) {
        var nm = p.name + (p.swahili ? "  (" + p.swahili + ")" : "");
        var pr = "KSh " + Math.round(p.price).toLocaleString("en-US") + (isEach(p) ? "  each" : "  / kg");
        T(mL + 4, y, "F1", 10.5, C.ink, nm);
        T(priceX, y, "F2", 10.5, C.brass, pr);
        y -= 15.5;
      });
      y -= 8;
    });
    rule(mL, mR, 74);
    T(mL, 62, "F1", 8.5, C.grey, b.deliveryNote);
    T(mL, 51, "F1", 8, C.grey, "Generated " + new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
    var content = cmd.join("\n");

    // ---- assemble the PDF (binary-safe, so the JPEG logo survives) ----
    function enc(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }
    var parts = [], total = 0, off = [];
    function put(x) { var u = (x instanceof Uint8Array) ? x : enc(x); parts.push(u); total += u.length; }
    function objText(n, body) { off[n] = total; put(n + " 0 obj\n" + body + "\nendobj\n"); }
    function objStream(n, dict, bytes) { off[n] = total; put(n + " 0 obj\n" + dict + "\nstream\n"); put(bytes); put("\nendstream\nendobj\n"); }
    var contentBytes = enc(content);
    var pageDict = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >>"
      + (logo ? " /XObject << /Im0 7 0 R >>" : "") + " >> /Contents 4 0 R >>";
    put("%PDF-1.4\n");
    objText(1, "<< /Type /Catalog /Pages 2 0 R >>");
    objText(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    objText(3, pageDict);
    objStream(4, "<< /Length " + contentBytes.length + " >>", contentBytes);
    objText(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    objText(6, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    if (logo) objStream(7, "<< /Type /XObject /Subtype /Image /Width " + logo.w + " /Height " + logo.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + logo.bytes.length + " >>", logo.bytes);
    var count = logo ? 7 : 6, xref = total;
    put("xref\n0 " + (count + 1) + "\n0000000000 65535 f \n");
    for (var i = 1; i <= count; i++) put(("0000000000" + off[i]).slice(-10) + " 00000 n \n");
    put("trailer\n<< /Size " + (count + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    var out = new Uint8Array(total), pos = 0;
    parts.forEach(function (p) { out.set(p, pos); pos += p.length; });
    return out;
  }
  function downloadPDF(noteEl) {
    try {
      var blob = new Blob([buildPriceListPDF()], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var fname = (S.getBusiness().name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "Elite-Butchery") + "-Price-List.pdf";
      var a = document.createElement("a");
      a.href = url; a.download = fname; a.target = "_blank"; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      if (noteEl) { noteEl.textContent = "Downloaded ✓"; setTimeout(function () { noteEl.textContent = ""; }, 4000); }
    } catch (e) { if (noteEl) noteEl.textContent = "Couldn't generate the PDF"; }
  }
  $$("#downloadPrices").forEach(function (btn) {
    btn.addEventListener("click", function () { downloadPDF($("#pdfNote")); });
  });

  /* ---- init ---- */
  bindBusiness();
  renderShop();
  renderPriceList();
  render();

  // reflect admin edits made in another tab
  window.addEventListener("storage", function (e) {
    if (e.key && e.key.indexOf("butchery_") === 0) { bindBusiness(); renderShop(); renderPriceList(); render(); }
  });
})();
