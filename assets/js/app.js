/* =============================================================
   Elite Butchery — STOREFRONT
   ============================================================= */
(function () {
  "use strict";
  var S = window.Store, C = window.Catalog, Live = window.Live;
  var esc = C.esc, isEach = C.isEach, qtyText = C.qtyText;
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
    var h = C.parseHours(hours); if (!h) return null;
    var now = new Date(), t = (now.getUTCHours() * 60 + now.getUTCMinutes() + 180) % 1440, from = h.from.mins, to = h.to.mins;
    var open = to > from ? (t >= from && t < to) : (t >= from || t < to);
    return { open: open, text: open ? "Open now, until " + h.to.label : "Closed now, opens " + h.from.label };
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
    if (mp) { mp.hidden = !b.mpesaTill; $("#mpesaName").hidden = !b.mpesaName; }
    var st = openState(b.hours), on = $("#openNow");
    if (on) { on.hidden = !st; if (st) { on.classList.toggle("is-closed", !st.open); $("span", on).textContent = st.text; } }
    // the delivery choices in the cart
    var area = $("#ordArea"), picked = area.value;
    area.innerHTML = '<option value="">Where should we deliver?</option>' + b.deliveryAreas.map(function (a) {
      return '<option value="' + esc(a.name) + '">' + esc(a.name) + (S.feeText(a) && ": " + S.feeText(a)) + '</option>';
    }).join("");
    area.value = picked; if (area.selectedIndex < 0) area.value = "";
    // last updated
    var u = S.lastUpdated(), up = $("#updated");
    if (up) up.textContent = u ? "Prices updated " + new Date(u).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "";
  }

  /* ---- shop, price list, structured data ----
     index.html already holds a copy of all three (tools/prerender.js) for search
     engines; this replaces it with the current catalog. */
  var grid = $("#shopGrid");
  function renderCatalog() {
    var products = S.getProducts(), chosen = {}, slid = $$(".cat-grid", grid).map(function (r) { return r.scrollLeft; });
    $$("[data-val]", grid).forEach(function (v) { chosen[v.dataset.val] = +v.dataset.qty; });
    grid.innerHTML = C.shopHtml(products);
    // new prices can arrive while someone is choosing: keep their amounts, and how far each rail was pushed along
    $$("[data-val]", grid).forEach(function (v) {
      var p = S.productById(v.dataset.val), n = chosen[p.id];
      if (n >= (p.min || 0.5)) { v.dataset.qty = n; v.textContent = qtyText(p, n); }
    });
    $$(".cat-grid", grid).forEach(function (r, i) { if (slid[i]) r.scrollLeft = slid[i]; });
    $("#priceList").innerHTML = C.priceListHtml(products);
    $("#ld").textContent = C.jsonLd(S.getBusiness(), products);
    document.dispatchEvent(new CustomEvent("shop:rendered"));
  }
  // a photo that fails to load gives way to the line drawing behind it
  document.addEventListener("error", function (e) { if (e.target.classList && e.target.classList.contains("art-photo")) e.target.remove(); }, true);

  /* stepper + add (delegated) */
  grid.addEventListener("click", function (e) {
    var step = e.target.closest("[data-step]");
    if (step) {
      var val = grid.querySelector('[data-val="' + step.dataset.step + '"]'), sp = S.productById(step.dataset.step);
      var next = Math.max(sp.min || 0.5, +val.dataset.qty + (sp.step || 0.5) * +step.dataset.d);
      val.dataset.qty = next; val.textContent = qtyText(sp, next);
      return;
    }
    var add = e.target.closest("[data-add]");
    if (add) addToOrder(S.productById(add.dataset.add), +grid.querySelector('[data-val="' + add.dataset.add + '"]').dataset.qty, add.closest(".card"));
  });

  function addToOrder(p, qty, from) {
    S.cartAdd(p.id, qty);
    render();
    toast(p.name + ", " + qtyText(p, qty).toLowerCase() + " added");
    document.dispatchEvent(new CustomEvent("cart:add", { detail: { product: p, from: from } }));
  }

  /* add buttons outside the counter (the block, the cut chart) */
  document.addEventListener("click", function (e) {
    var q = e.target.closest("[data-quick-add]"); if (!q) return;
    var p = S.productById(q.getAttribute("data-quick-add"));
    if (p && p.available !== false) addToOrder(p, parseFloat(q.getAttribute("data-qty")) || p.min || 0.5, q);
  });

  /* ---- cart rendering ---- */
  var cartCount = $("#cartCount"), cartBtn = $("#cartOpen"), items = $("#ditems");
  function chosenArea() {
    var v = $("#ordArea").value;
    return S.getBusiness().deliveryAreas.filter(function (a) { return a.name === v; })[0] || null;
  }
  function payText(b) {
    return b.mpesaTill ? "Pay on delivery, or M-Pesa Till " + b.mpesaTill + (b.mpesaName ? " (" + b.mpesaName + ")" : "") + "." : "Pay on delivery.";
  }
  function prepHtml(p) {
    if (!p.prep || !p.prep.length) return "";
    var picked = S.getPrep(p.id);
    return '<div class="di-prep" role="group" aria-label="How would you like the ' + esc(p.name) + '?">' + p.prep.map(function (group) {
      return '<span class="prep-group">' + group.map(function (l) {
        return '<button type="button" class="chip" data-prep="' + esc(p.id) + '" data-label="' + esc(l) + '" data-k="p-' + esc(p.id + "-" + l) + '" aria-pressed="' + (picked.indexOf(l) > -1) + '">' + esc(l) + '</button>';
      }).join("") + '</span>';
    }).join("") + '</div>';
  }
  function render() {
    var cart = S.getCart(), ids = Object.keys(cart), b = S.getBusiness();
    cartCount.textContent = ids.length;
    cartBtn.classList.toggle("has", ids.length > 0);
    cartBtn.setAttribute("aria-label", "Open cart, " + ids.length + (ids.length === 1 ? " item" : " items"));
    $("#dform").hidden = !ids.length;

    if (!ids.length) {
      items.innerHTML = '<div class="dempty">'
        + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.5 12.5A2 2 0 0 0 9.5 17H18a2 2 0 0 0 2-1.6L21.5 8H6"/></svg>'
        + 'Your order is empty.<br>Add a cut from the counter to begin.</div>';
    } else {
      items.innerHTML = ids.map(function (id) {
        var p = S.productById(id), qty = cart[id], nm = esc(p.name), k = esc(id);
        return '<div class="ditem">'
          + '<div class="di-art">' + S.icon(p.art) + (p.img ? '<img class="art-photo" src="' + esc(p.img) + '" alt="" width="52" height="52" loading="lazy" />' : '') + '</div>'
          + '<div class="di-mid"><b>' + nm + '</b>'
          +   '<span class="di-price num">' + C.priceText(p) + " " + C.unitLabel(p) + '</span>'
          +   '<div class="di-controls">'
          +     '<button type="button" class="qbtn" data-cq="' + k + '" data-d="-1" data-k="l-' + k + '" aria-label="Less ' + nm + '">−</button>'
          +     '<span class="qn num">' + qtyText(p, qty) + '</span>'
          +     '<button type="button" class="qbtn" data-cq="' + k + '" data-d="1" data-k="m-' + k + '" aria-label="More ' + nm + '">+</button>'
          +   '</div>'
          + '</div>'
          + '<div class="di-end"><span class="di-line num">' + (p.priceFrom ? "<small>from</small> " : "") + S.format(p.price * qty) + '</span>'
          +   '<button type="button" class="rm" data-rm="' + k + '" aria-label="Remove ' + nm + '">remove</button></div>'
          + prepHtml(p)
          + '</div>';
      }).join("");
    }

    // weighing scale in the drawer: total of everything sold by the kilo (dial reads 0-10 kg)
    var kgTotal = ids.reduce(function (n, id) { return n + (isEach(S.productById(id)) ? 0 : cart[id]); }, 0);
    var scale = $("#cartScale");
    scale.hidden = kgTotal === 0;
    $("span", scale).textContent = (Math.round(kgTotal * 100) / 100) + " kg";
    $(".needle", scale).style.transform = "rotate(" + Math.min(kgTotal, 10) * 33 + "deg)";

    var sub = S.cartSubtotal(), area = chosenArea(), fee = S.deliveryFor(sub, area);
    var bySize = ids.map(S.productById).filter(function (p) { return p.priceFrom; }), from = bySize.length ? "<small>from</small> " : "";
    $("#subLine").hidden = !fee;                      // without a fee it would only repeat the total
    $("#subtotal").innerHTML = from + S.format(sub);
    var del = $("#delivery");
    del.textContent = !sub ? "—" : fee === 0 ? "Free" : fee ? S.format(fee) : area ? S.feeText(area) || "Confirmed on WhatsApp" : "Choose your area";
    del.classList.toggle("is-free", !!sub && fee === 0);
    $("#totalLabel").textContent = sub && fee == null ? "Before delivery" : "Total";
    $("#total").innerHTML = from + S.format(sub + (fee || 0));
    $("#checkout").disabled = !sub;
    $("#dhint").textContent = !sub ? "Add cuts to start your order."
      : (bySize.length ? bySize.map(function (p) { return p.name; }).join(" and ") + " is priced by size: we confirm the exact amount on WhatsApp. " : "") + payText(b);
  }

  /* the list is redrawn on every change, so hand focus back to the button that was pressed */
  function rerender(key) {
    render();
    var el = key && $$("[data-k]", items).filter(function (x) { return x.dataset.k === key; })[0];
    (el || $("#cartClose")).focus({ preventScroll: true });
  }
  items.addEventListener("click", function (e) {
    var t = e.target.closest("[data-cq],[data-prep],[data-rm]"); if (!t) return;
    if (t.dataset.cq) S.cartStep(t.dataset.cq, +t.dataset.d);
    else if (t.dataset.prep) S.togglePrep(t.dataset.prep, t.dataset.label);
    else S.cartSet(t.dataset.rm, 0);
    rerender(t.dataset.k);
  });
  $("#ordArea").addEventListener("change", render);

  /* ---- WhatsApp checkout ---- */
  function openWhatsApp(text) {
    window.open("https://wa.me/" + (S.getBusiness().whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text), "_blank", "noopener");
  }
  function orderMessage() {
    var b = S.getBusiness(), cart = S.getCart(), sub = S.cartSubtotal(), area = chosenArea(), fee = S.deliveryFor(sub, area), from = "";
    var lines = Object.keys(cart).map(function (id) {
      var p = S.productById(id), prep = S.getPrep(id);
      if (p.priceFrom) from = "from ";
      return "• " + p.name + " — " + qtyText(p, cart[id]) + " @ " + C.priceText(p) + (isEach(p) ? " each" : "/kg") + " = " + (p.priceFrom ? "from " : "") + S.format(p.price * cart[id])
        + (prep.length ? "\n   " + prep.join(", ") : "");
    });
    var note = $("#ordNote").value.trim();
    return "Hello " + b.name + ", I would like to order:\n\n"
      + lines.join("\n")
      + (note ? "\n\nNote for the butcher: " + note : "")
      + "\n\nSubtotal: " + from + S.format(sub)
      + "\nDelivery: " + area.name + (fee === 0 ? " (free)" : fee ? " (" + S.format(fee) + ")" : area.perKm ? " (" + S.feeText(area) + ", please confirm the distance)" : " (please confirm the fee)")
      + (fee == null ? "" : "\nTotal: " + from + S.format(sub + fee))
      + "\nPayment: " + (b.mpesaTill ? "Pay on delivery or M-Pesa Till " + b.mpesaTill : "Pay on delivery")
      + "\n\nName: " + $("#ordName").value.trim()
      + "\nDelivery location: " + $("#ordLoc").value.trim()
      + "\nPreferred time: ";
  }
  $("#checkout").addEventListener("click", function () {
    if (!Object.keys(S.getCart()).length) return;
    var missing = ["#ordName", "#ordArea", "#ordLoc"].map(function (q) { return $(q); }).filter(function (el) {
      var bad = !el.value.trim();
      el.classList.toggle("err", bad); el.setAttribute("aria-invalid", bad);
      return bad;
    });
    if (missing.length) { missing[0].focus(); toast("Please add your name and where to deliver"); return; }
    openWhatsApp(orderMessage());
    toast("Opening WhatsApp with your order…");
  });

  // clear the error outline as the shopper fills it in
  $("#dform").addEventListener("input", function (e) { e.target.classList.remove("err"); e.target.removeAttribute("aria-invalid"); });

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

  /* ---- contact form: a question, or a wholesale quote ---- */
  var form = $("#contactForm"), sendBtn = $("button[type=submit]", form), formNote = $(".formnote", form);
  function isBulk() { return form.elements.topic.value === "wholesale"; }
  function showTopic() {
    var bulk = isBulk();
    $("#bulkFields").hidden = !bulk;
    $("#cf-msg-label").textContent = bulk ? "Anything else? (optional)" : "Message";
    sendBtn.textContent = bulk ? "Ask for a quote on WhatsApp" : "Send via WhatsApp";
  }
  form.addEventListener("change", showTopic);
  function openWholesale() { form.elements.topic.value = "wholesale"; showTopic(); }
  document.addEventListener("click", function (e) { if (e.target.closest('a[href="#wholesale"]')) openWholesale(); });
  if (location.hash === "#wholesale") openWholesale();

  /* Opened by a link to one section: the page still grows while its lettering loads, which would
     leave the visitor short of it. Aim again each time it grows, until they touch the page. */
  (function land() {
    var el = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), nav = performance.getEntriesByType("navigation")[0];
    if (!el || !window.ResizeObserver || !nav || nav.type !== "navigate") return;       // after a reload or "back" the browser knows the place
    var grow = new ResizeObserver(function () { el.scrollIntoView({ behavior: "instant" }); });
    function stop() { grow.disconnect(); }
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (n) { window.addEventListener(n, stop, { once: true, passive: true }); });
    setTimeout(stop, 8000);
    grow.observe(document.body);
  })();

  function check(id, ok) {
    var el = $("#" + id), good = ok(el.value.trim());
    el.closest(".field").classList.toggle("invalid", !good); el.setAttribute("aria-invalid", !good);
    return good ? null : el;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var filled = function (v) { return v.length > 0; }, val = function (id) { return $("#" + id).value.trim(); }, bulk = isBulk();
    var wrong = [check("cf-name", filled), check("cf-phone", function (v) { return v.replace(/\D/g, "").length >= 9; })]
      .concat(bulk ? [check("cf-biz", filled), check("cf-need", filled)] : [check("cf-msg", filled)]).filter(Boolean);
    if (wrong.length) { wrong[0].focus(); return; }
    openWhatsApp("Hello " + S.getBusiness().name + ",\n\n"
      + (bulk ? "I would like a wholesale quote.\nFor: " + val("cf-biz") + "\nNeeds: " + val("cf-need") + (val("cf-msg") ? "\n" + val("cf-msg") : "") : val("cf-msg"))
      + "\n\nName: " + val("cf-name") + "\nPhone: " + val("cf-phone"));
    form.reset(); showTopic();
    sendBtn.hidden = formNote.hidden = true;
    $("#formSuccess").classList.add("show");
  });
  form.addEventListener("input", function (e) {
    var f = e.target.closest(".field"); if (f) { f.classList.remove("invalid"); e.target.removeAttribute("aria-invalid"); }
    sendBtn.hidden = formNote.hidden = false; $("#formSuccess").classList.remove("show");   // ready for another message
  });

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
    var b = S.getBusiness(), g = C.grouped(S.getProducts()), cmd = [];
    var K = { ox: "0.541 0.133 0.200", brass: "0.663 0.471 0.122", ink: "0.13 0.10 0.10", grey: "0.42 0.40 0.38", ln: "0.85 0.83 0.80" };
    function T(x, y, f, s, rgb, str) { cmd.push("BT /" + f + " " + s + " Tf " + rgb + " rg " + x + " " + y + " Td (" + pdfEsc(pdfAscii(str)) + ") Tj ET"); }
    function rule(x1, x2, y) { cmd.push(K.ln + " RG 0.6 w " + x1 + " " + y + " m " + x2 + " " + y + " l S"); }
    var mL = 56, mR = 539, priceX = 452, y;
    var logo = getLogoJpeg();
    if (logo) {
      var ls = 76, lx = mL, ly = 842 - 28 - ls;
      cmd.push("q " + ls + " 0 0 " + ls + " " + lx + " " + ly + " cm /Im0 Do Q");
      T(mL + 90, ly + 54, "F2", 16, K.ox, b.name);
      T(mL + 90, ly + 38, "F1", 10, K.brass, "Price List  -  Kenyan Shillings");
      T(mL + 90, ly + 24, "F1", 8.5, K.grey, b.address + "    " + b.phone);
      if (b.mpesaTill) T(mL + 90, ly + 9, "F2", 9.5, K.ox, "M-Pesa Buy Goods Till:  " + b.mpesaTill + (b.mpesaName ? "  (" + b.mpesaName + ")" : ""));
      rule(mL, mR, ly - 10); y = ly - 30;
    } else {
      T(mL, 792, "F2", 22, K.ox, b.name);
      T(mL, 773, "F1", 11, K.brass, "Price List  -  Kenyan Shillings");
      T(mL, 761, "F1", 9, K.grey, b.address + "    " + b.phone + "    " + b.hours);
      if (b.mpesaTill) { T(mL, 747, "F2", 10, K.ox, "M-Pesa Buy Goods Till:  " + b.mpesaTill + (b.mpesaName ? "  (" + b.mpesaName + ")" : "")); rule(mL, mR, 736); y = 718; }
      else { rule(mL, mR, 749); y = 729; }
    }
    g.order.forEach(function (cat) {
      T(mL, y, "F2", 12, K.ox, cat.toUpperCase());
      rule(mL, mR, y - 6); y -= 19;
      g.groups[cat].forEach(function (p) {
        var nm = p.name + (p.swahili ? "  (" + p.swahili + ")" : "") + (p.priceNote ? "  -  " + p.priceNote : "");
        var pr = (p.priceFrom ? "from " : "") + "KSh " + Math.round(p.price).toLocaleString("en-US") + (isEach(p) ? "  each" : "  / kg");
        T(mL + 4, y, "F1", 10.5, K.ink, nm);
        T(priceX, y, "F2", 10.5, K.brass, pr);
        y -= 15.5;
      });
      y -= 8;
    });
    rule(mL, mR, 74);
    T(mL, 62, "F1", 8.5, K.grey, b.deliveryNote);
    T(mL, 51, "F1", 8, K.grey, "Generated " + new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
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
  function refresh() { bindBusiness(); renderCatalog(); render(); }
  refresh();

  /* ---- live prices and stock: on opening, on coming back to the page, on opening the cart ---- */
  var asked = 0;
  function pull() {
    if (!Live.on || Date.now() - asked < 30000) return;
    asked = Date.now();
    Live.fetchShop().then(function (d) {
      var had = Object.keys(S.getCart()).map(S.productById), cost = S.cartSubtotal(), shown = S.snapshot();
      S.setLive(d);
      if (S.snapshot() === shown) { bindBusiness(); return; }
      refresh();
      var cart = S.getCart(), gone = had.filter(function (p) { return !cart[p.id]; }).map(function (p) { return p.name; });
      if (gone.length) toast(gone.join(" and ") + (gone.length > 1 ? " have" : " has") + " just sold out");
      else if (S.cartSubtotal() !== cost) toast("Prices have changed. Your order is updated.");
    }).catch(function () { asked = 0; });     // keep showing the last prices we have
  }
  pull();
  document.addEventListener("visibilitychange", function () { if (!document.hidden) pull(); });
  cartBtn.addEventListener("click", pull);

  // the cart was changed in another tab
  window.addEventListener("storage", function (e) { if (e.key === S.KEY.cart || e.key === S.KEY.prep) render(); });
})();
