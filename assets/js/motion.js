/* =============================================================
   Elite Butchery — MOTION
   No libraries. Each block below owns one section and does nothing
   when its section is off screen. With "reduce motion" switched on,
   everything is shown in its finished state.
   ============================================================= */
(function () {
  "use strict";
  var S = window.Store;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var C = window.Catalog, esc = C.esc;

  /* a busy phone can deliver several sightings at once, oldest first: only the last one is true now */
  function inView(en) { return en[en.length - 1].isIntersecting; }

  /* how far a tall section has scrolled through its pinned screen, 0 to 1 */
  function pinProgress(sec, pin) {
    var run = sec.offsetHeight - pin.offsetHeight;
    var top = parseFloat(getComputedStyle(pin).top) || 0;
    return run > 0 ? clamp((top - sec.getBoundingClientRect().top) / run, 0, 1) : 0;
  }
  function onScroll(fn) {
    var queued = false;
    function run() { queued = false; fn(); }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(run); } }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    fn();
  }

  /* A cleaver seen from above: tip up, handle towards you, cutting edge on the
     left. Returns the transform that puts the edge on x, the blade centred on y. */
  function cleaverAt(el, x, y, lift) {
    var s = el.offsetWidth / 320, squash = 0.6, z = 1 + lift * 0.16;
    return "translate(" + (x + 113 * s * squash * z + lift * 26 * s) + "px," + (y - 104 * s * z - lift * 34 * s) + "px) scale(" + squash * z + "," + z + ") rotate(" + (90 - lift * 7) + "deg)";
  }

  /* =============================================================
     HERO — one cut made of flecks. Chopped, minced, re-formed as the next.
     ============================================================= */
  (function hero() {
    var data = window.CUT_FLECKS, stage = $("#stage"), cv = $("#flecks");
    if (!data || !cv || !cv.getContext) return;
    var ctx = cv.getContext("2d"), knife = $("#heroCleaver"), word = $("#hlCut"), label = $("#stageLabel");
    var small = window.innerWidth < 700, STEP = small ? 2 : 1, N = Math.floor(data.n / STEP);

    var shapes = data.shapes.map(function (s) {
      var bin = atob(s.d), xs = new Float32Array(N), ys = new Float32Array(N), cs = new Uint8Array(N);
      for (var i = 0; i < N; i++) {
        var o = i * STEP * 3;
        xs[i] = bin.charCodeAt(o) / 255 - 0.5;
        ys[i] = bin.charCodeAt(o + 1) / 255 - s.h / 2;
        cs[i] = bin.charCodeAt(o + 2);
      }
      return { id: s.id, h: s.h, xs: xs, ys: ys, cs: cs, cell: Math.sqrt(s.a / N) };
    }).filter(function (s) { return S.productById(s.id); });
    if (!shapes.length) return;

    var px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
    var tx = new Float32Array(N), ty = new Float32Array(N), col = new Uint8Array(N), size = new Float32Array(N), wait = new Float32Array(N);
    var order = new Uint16Array(N), counts = new Uint32Array(data.palette.length + 1);
    for (var i = 0; i < N; i++) size[i] = (0.92 + Math.random() * 0.36) * (STEP > 1 ? 1.2 : 1);

    var W = 0, H = 0, ox = 0, oy = 0, cx = 0, cy = 0, cur = 0;
    var phase = "rest", clock = 0, hits = 0, jolt = 0, next = 0;
    var CUTS = [0.02, -0.24, 0.25], HIT = [0.3, 0.6, 0.9], MINCE = 1.2, FORM = 1.85, DONE = 3.1;
    var cell = 4, cellTo = 4, mouse = null, visible = true, raf = 0, last = 0, acc = 0, autoLeft = shapes.length, autoT = 0;

    function fit(s) { return Math.min(W * 0.96, H * 0.8 / s.h); }
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ox = cv.clientWidth * (0.1 / 1.2); oy = cv.clientHeight * (0.06 / 1.12);
      cx = ox + W / 2; cy = oy + H * 0.45;
    }
    function aim(i, s, k) { tx[i] = cx + s.xs[i] * k; ty[i] = cy + s.ys[i] * k; }
    function place(s, snap) {
      var k = fit(s);
      cell = cellTo = s.cell * k;
      for (var i = 0; i < N; i++) { aim(i, s, k); if (snap) { px[i] = tx[i]; py[i] = ty[i]; vx[i] = vy[i] = 0; } col[i] = s.cs[i]; }
    }
    function heap(i) {                         // a mound of mince
      var u = Math.random() * 2 - 1, r = u * Math.abs(u) * 0.5 + u * 0.5;
      tx[i] = cx + r * W * 0.33;
      ty[i] = cy + H * 0.26 - Math.random() * H * 0.36 * (1 - r * r);
    }

    function draw() {
      var i, c, n = data.palette.length;
      ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      counts.fill(0);
      for (i = 0; i < N; i++) counts[col[i] + 1]++;
      for (c = 0; c < n; c++) counts[c + 1] += counts[c];
      var slot = counts.slice();
      for (i = 0; i < N; i++) order[slot[col[i]]++] = i;
      var dy = jolt * 7;
      for (c = 0; c < n; c++) {
        ctx.fillStyle = data.palette[c];
        for (var k = counts[c]; k < counts[c + 1]; k++) {
          i = order[k];
          var s = size[i] * cell;
          ctx.fillRect(px[i] - s / 2, py[i] - s / 2 + dy, s, s);
        }
      }
    }

    function split() {                          // push the pieces apart at every cut made so far
      var s = shapes[cur], k = fit(s), gap = k * 0.062;
      for (var i = 0; i < N; i++) {
        var off = 0;
        for (var j = 0; j < hits; j++) off += (s.xs[i] + s.ys[i] * 0.04 > CUTS[j] ? 0.5 : -0.5);
        tx[i] = cx + s.xs[i] * k + off * gap; ty[i] = cy + s.ys[i] * k + Math.abs(off) * gap * 0.12;
      }
    }

    function tick(dt) {
      var i, stiff = 60, damp = 11;
      if (phase === "chop") {
        clock += dt;
        while (hits < 3 && clock >= HIT[hits]) { hits++; jolt = 1; split(); if (hits === 1) hitWord(); }
        stiff = 420; damp = 32;
        if (clock >= MINCE) {
          phase = "mince";
          for (i = 0; i < N; i++) { heap(i); wait[i] = FORM + Math.random() * 0.55; vx[i] += (Math.random() - 0.5) * 420; vy[i] -= Math.random() * 380; }
        }
      } else if (phase === "mince") {
        clock += dt; stiff = 95; damp = 13;
        var s = shapes[next], k = fit(s), all = true;
        for (i = 0; i < N; i++) {
          if (wait[i] < 0) continue;
          if (clock >= wait[i]) { wait[i] = -1; aim(i, s, k); col[i] = s.cs[i]; } else all = false;
        }
        if (clock > FORM && cur !== next) { cur = next; cellTo = s.cell * k; showLabel(); }
        if (all && clock > DONE) { phase = "rest"; autoT = 0; }
      } else if (autoLeft > 0 && !still) {
        autoT += dt;
        if (autoT > 2.1) { autoLeft--; chop(); }
      }
      cell += (cellTo - cell) * Math.min(1, dt * 6);
      jolt *= Math.pow(0.0001, dt * 1.6);
      var moving = 0, R = 58;
      for (i = 0; i < N; i++) {
        var ax = (tx[i] - px[i]) * stiff - vx[i] * damp, ay = (ty[i] - py[i]) * stiff - vy[i] * damp;
        if (mouse && phase === "rest") {
          var dx = px[i] - mouse.x, dy = py[i] - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < R * R && d2 > 0.01) { var d = Math.sqrt(d2), f = (1 - d / R) * 5200; ax += dx / d * f; ay += dy / d * f; }
        }
        vx[i] += ax * dt; vy[i] += ay * dt; px[i] += vx[i] * dt; py[i] += vy[i] * dt;
        moving += Math.abs(vx[i]) + Math.abs(vy[i]);
      }
      return moving / N;
    }

    function loop(now) {
      raf = 0;
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016), speed = 0; last = now;
      acc += dt;
      while (acc >= 1 / 90) { speed = tick(1 / 90); acc -= 1 / 90; }
      draw();
      // fall asleep once everything has settled and nothing is queued
      if (visible && !(phase === "rest" && autoLeft <= 0 && !mouse && speed < 0.4 && jolt < 0.01)) wake();
    }
    function wake() { if (!raf && visible) { raf = requestAnimationFrame(loop); } }
    function start() { last = performance.now(); acc = 0; wake(); }

    function hitWord() {
      word.classList.add("is-cut", "is-hit");
      setTimeout(function () { word.classList.remove("is-hit"); }, 90);
    }
    function showLabel() {
      var p = S.productById(shapes[cur].id); if (!p) return;
      label.innerHTML = "<b>" + esc(p.name) + "</b><span>" + C.priceText(p) + " " + C.unitLabel(p) + "</span>";
      label.href = "#cut-" + p.id;
      if (!still) { label.classList.remove("swap"); void label.offsetWidth; label.classList.add("swap"); }
    }

    function chop() {
      if (phase !== "rest") return;
      next = (cur + 1) % shapes.length;
      if (still) { cur = next; place(shapes[cur], true); draw(); showLabel(); return; }
      phase = "chop"; clock = 0; hits = 0;
      var k = fit(shapes[cur]), X = function (j) { return cx - ox + CUTS[j] * k; }, y = cy - oy;
      var T = MINCE + 0.1, at = function (x, lift, t, o, e) { return { transform: cleaverAt(knife, x, y, lift), opacity: o, offset: t / T, easing: e || "ease-out" }; };
      var fall = "cubic-bezier(.6,0,1,.7)";
      knife.animate([
        at(X(0), 1.7, 0, 0), at(X(0), 1.1, 0.16, 1, fall),
        at(X(0), 0, HIT[0], 1), at(X(0), 0, HIT[0] + 0.05, 1), at(X(1), 1, HIT[1] - 0.12, 1, fall),
        at(X(1), 0, HIT[1], 1), at(X(1), 0, HIT[1] + 0.05, 1), at(X(2), 1, HIT[2] - 0.12, 1, fall),
        at(X(2), 0, HIT[2], 1), at(X(2), 0, HIT[2] + 0.07, 1), at(X(2), 1.8, T, 0)
      ], { duration: T * 1000 });
      start();
    }

    measure();
    if (still) { place(shapes[0], true); word.classList.add("is-cut"); draw(); $(".stage-hint").textContent = "Tap for the next cut"; }
    else {                                     // open as a mound of mince that pulls itself into a ribeye
      cell = cellTo = shapes[0].cell * fit(shapes[0]);
      for (i = 0; i < N; i++) { heap(i); px[i] = tx[i]; py[i] = ty[i]; col[i] = shapes[0].cs[i]; wait[i] = FORM + Math.random() * 0.6; }
      phase = "mince"; clock = FORM - 0.35; next = 0; cur = 0;
      start();
    }
    showLabel();

    $("#stageTap").addEventListener("click", function () { autoLeft = 0; chop(); });
    stage.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || still) return;
      var r = cv.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (!raf) start();
    });
    stage.addEventListener("pointerleave", function () { mouse = null; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) {
      visible = inView(en); if (visible && !still && !raf) start();
    }).observe(stage);
    var rw = W;
    window.addEventListener("resize", function () {
      if (Math.abs(stage.clientWidth - rw) < 2 && Math.abs(stage.clientHeight - H) < 90) return;  // ignore the phone address bar
      measure(); rw = W; place(shapes[cur], true); phase = "rest"; draw();
    });
    document.addEventListener("shop:rendered", showLabel);
  })();

  /* =============================================================
     THE BLOCK — half a kilo per chop
     ============================================================= */
  (function block() {
    var sec = $("#block"), pin = $(".block-pin", sec), slab = $("#slab"), add = $("#blockAdd");
    var PIECES = 5, SLANT = 2, GAP = 3.6, KG = 0.5, AT = [0.1, 0.3, 0.5, 0.7], done = -1;
    var html = '<div class="pieces">';
    for (var i = 0; i < PIECES; i++) {
      var a = i ? i * 100 / PIECES : -8, b = i < PIECES - 1 ? (i + 1) * 100 / PIECES + 0.35 : 108;
      html += '<div class="piece"><i style="clip-path:polygon(' + (a + SLANT) + '% -8%,' + (b + SLANT) + '% -8%,' + (b - SLANT) + '% 108%,' + (a - SLANT) + '% 108%)"></i></div>';
    }
    slab.innerHTML = html + "</div>" + (still ? "" : '<div class="cleaver"><svg viewBox="0 0 320 120"><use href="#cleaver"/></svg></div>');
    var pieces = $$(".piece", slab), knife = $(".cleaver", slab), kgEl = $("#blockKg"), prEl = $("#blockPrice"), needle = $("#blockNeedle");

    // dial: 0 to 4 kg all the way round
    var ticks = "";
    for (i = 0; i < 16; i++) ticks += '<line x1="60" y1="8" x2="60" y2="' + (i % 4 ? 13 : 18) + '" transform="rotate(' + i * 22.5 + ' 60 60)"/>';
    for (i = 0; i < 4; i++) ticks += '<text x="' + (60 + 34 * Math.sin(i * Math.PI / 2)) + '" y="' + (64 - 34 * Math.cos(i * Math.PI / 2)) + '">' + i + "</text>";
    $("#blockTicks").innerHTML = ticks;

    function shift(n) { return n * GAP / 2; }
    function pose(n) {
      var w = slab.clientWidth, x = ((n + 1) / PIECES + shift(n) / 100) * w;
      return cleaverAt(knife, x, slab.clientHeight * (n < AT.length ? 0.52 : 2.2), n < AT.length ? 1 : 0);  // after the last chop it leaves the frame
    }
    function set(n) {
      if (n === done) return;
      var forward = n > done && done >= 0, was = Math.max(done, 0), p = S.productById("beef-blade");
      done = n;
      var kg = n * KG;
      pieces.forEach(function (el, i) {
        var free = i < n, x = shift(n) - (free ? (n - i) * GAP : 0);
        el.style.transform = "translate(" + x + "%," + (free ? (i % 2 ? 1.6 : -0.8) : 0) + "%) rotate(" + (free ? (i % 2 ? 1.3 : -1.6) : 0) + "deg)";
        el.style.transitionDelay = forward && !still ? "90ms" : "0ms";
      });
      if (knife) {
        var to = pose(n);
        knife.style.transform = to;
        if (forward) {
          var w = slab.clientWidth, x = (n / PIECES + shift(n - 1) / 100) * w, y = slab.clientHeight * 0.52;
          knife.animate([
            { transform: cleaverAt(knife, x, y, 1.15), easing: "cubic-bezier(.6,0,1,.7)" },
            { transform: cleaverAt(knife, x, y, 0), offset: 0.18 }, { transform: cleaverAt(knife, x, y, 0), offset: 0.38, easing: "cubic-bezier(.3,0,.2,1)" },
            { transform: to }
          ], { duration: 620 });
          setTimeout(function () { pin.classList.remove("hit"); void pin.offsetWidth; pin.classList.add("hit"); }, 100);
        }
      }
      needle.style.transform = "rotate(" + kg * 90 + "deg)";
      sec.classList.toggle("is-weighed", n > 0);
      kgEl.textContent = kg + " kg";
      if (p) {
        $("#blockName").textContent = p.name.toLowerCase();
        count(prEl, was * KG * p.price, kg * p.price);
        add.dataset.qty = kg || KG; add.textContent = "Add " + (kg || KG) + " kg to order";
      }
      add.hidden = !p || p.available === false;
    }
    var run = 0;
    function count(el, from, to) {
      var id = ++run, t0 = performance.now();
      if (still) { el.textContent = S.format(to); return; }
      (function step(t) {
        if (id !== run) return;
        var k = clamp((t - t0) / 380, 0, 1);
        el.textContent = S.format(from + (to - from) * k);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    onScroll(function () {
      var r = pinProgress(sec, pin), n = 0;
      while (n < AT.length && r >= AT[n]) n++;
      set(n);
    });
    window.addEventListener("resize", function () { if (knife) knife.style.transform = pose(done); });
  })();

  /* =============================================================
     THE COUNTER — cards hang from the rail and swing when it moves
     ============================================================= */
  (function rail() {
    var shop = $("#shop"), rails = [], raf = 0, last = 0, lastY = window.scrollY, visible = true;
    function collect() {
      rails = $$(".cat-grid", shop).map(function (g) {
        $$(".card", g).forEach(function (c, i) { c.style.setProperty("--f", (0.65 + (i * 7 % 10) / 16).toFixed(2)); });
        return { el: g, a: 0, v: 0, x: g.scrollLeft };
      });
    }
    collect();
    document.addEventListener("shop:rendered", collect);
    if (still) return;

    function loop(now) {
      raf = 0;
      var dt = Math.min(0.04, (now - last) / 1000 || 0.016), busy = false; last = now;
      var y = window.scrollY, dy = clamp(y - lastY, -90, 90); lastY = y;
      rails.forEach(function (r) {
        var x = r.el.scrollLeft, dx = clamp(x - r.x, -60, 60); r.x = x;
        r.v += dx * 2.1 + dy * 0.16;
        r.v += (-r.a * 62 - r.v * 3.4) * dt;
        r.a = clamp(r.a + r.v * dt, -6, 6);
        if (Math.abs(r.a) > 0.03 || Math.abs(r.v) > 0.3) { busy = true; r.el.style.setProperty("--sway", r.a.toFixed(3)); }
        else if (r.a) { r.a = r.v = 0; r.el.style.setProperty("--sway", 0); }
      });
      if (busy && visible) wake();
    }
    function wake() { if (!raf) raf = requestAnimationFrame(loop); }
    function nudge() { if (visible) { if (!raf) last = performance.now(); wake(); } else lastY = window.scrollY; }
    window.addEventListener("scroll", nudge, { passive: true });
    shop.addEventListener("scroll", nudge, { passive: true, capture: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = inView(en); }).observe(shop);

    function knock(card, deg) {
      var h = card && $(".hang", card); if (!h) return;
      h.animate([0, 1, -0.72, 0.46, -0.24, 0].map(function (k) { return { transform: "rotate(" + k * deg + "deg)" }; }), { duration: 1100, easing: "ease-in-out", composite: "add" });
    }
    shop.addEventListener("pointerover", function (e) {
      if (e.pointerType !== "mouse") return;
      var c = e.target.closest(".card"); if (c && !c.contains(e.relatedTarget)) knock(c, 1.5);
    });

    /* added to the order: the card jolts and its photo drops into the cart */
    var cart = $("#cartOpen");
    document.addEventListener("cart:add", function (e) {
      var from = e.detail.from, card = from && from.classList.contains("card") ? from : null;
      if (card) knock(card, 4);
      var img = card ? $(".art-photo", card) : from && from.closest(".cutcard") ? $("img", from.closest(".cutcard")) : null;
      var src = img ? img.currentSrc || img.src : e.detail.product.img; if (!src) return bump();
      var a = (img || from).getBoundingClientRect(), b = cart.getBoundingClientRect(), w = Math.min(a.width, 220), h = w * 0.62;
      var fly = new Image(); fly.src = src; fly.alt = ""; fly.className = "fly"; fly.style.width = w + "px"; fly.style.height = h + "px";
      document.body.appendChild(fly);
      var x0 = a.left + (a.width - w) / 2, y0 = a.top + (a.height - h) / 2, x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
      var pos = function (x, y, s, r) { return "translate(" + x + "px," + y + "px) scale(" + s + ") rotate(" + r + "deg)"; };
      fly.animate([
        { transform: pos(x0, y0, 1, 0), opacity: 1, easing: "cubic-bezier(.2,.6,.5,1)" },
        { transform: pos(x0 + (x1 - x0) * 0.35, Math.min(y0, y1) + Math.abs(y1 - y0) * 0.35, 0.72, -9), opacity: 1, offset: 0.45, easing: "cubic-bezier(.5,0,.9,.5)" },
        { transform: pos(x1, y1, 0.08, 14), opacity: 0.7 }
      ], { duration: 720 }).onfinish = function () { fly.remove(); bump(); };
    });
    function bump() { cart.classList.remove("bump"); void cart.offsetWidth; cart.classList.add("bump"); }
  })();

  /* =============================================================
     KNOW YOUR CUT — the cow and its cuts
     ============================================================= */
  (function chart() {
    var sec = $("#cuts"), pin = $(".chart-pin", sec), stepsEl = $("#chartSteps"), card = $("#chartCard");
    var WHERE = [["beef-blade", "From the shoulder"], ["ribeye", "From the ribs"], ["t-bone", "From the short loin"],
                 ["beef-fillet", "From inside the loin"], ["beef", "From the hind leg"], ["ossobuco", "From the shin"]];
    var list = [], cur = -1;
    function build() {
      list = WHERE.filter(function (w) { return S.productById(w[0]); });
      stepsEl.innerHTML = list.map(function (w, i) { return '<button type="button" data-i="' + i + '" aria-pressed="false">' + esc(S.productById(w[0]).name) + "</button>"; }).join("");
      sec.hidden = !list.length;
      var keep = clamp(cur, 0, list.length - 1); cur = -1; if (list.length) show(keep);
    }
    function show(i) {
      if (i === cur) return;
      cur = i;
      var id = list[i][0], p = S.productById(id), qty = p.min || 0.5, unit = p.unit === "each" ? (qty === 1 ? " piece" : " pieces") : " kg";
      $$(".part", sec).forEach(function (g) { g.classList.toggle("is-on", g.dataset.part === id); });
      document.dispatchEvent(new CustomEvent("cut:show", { detail: { id: id, index: i } }));   // cow3d.js turns the cow
      $$("button", stepsEl).forEach(function (b, j) {
        b.setAttribute("aria-pressed", j === i);
        if (j === i && stepsEl.scrollWidth > stepsEl.clientWidth) stepsEl.scrollTo({ left: b.offsetLeft - stepsEl.offsetLeft - 60, behavior: still ? "auto" : "smooth" });
      });
      card.innerHTML = '<article class="cutcard">' + (p.img ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" />' : "<span></span>")
        + '<div><p class="where">' + esc(list[i][1]) + (p.swahili ? ", " + esc(p.swahili.toLowerCase()) : "") + "</p><h3>" + esc(p.name) + "</h3><p>" + esc(p.desc) + "</p>"
        + (p.available === false ? '<button class="btn" disabled>Out of stock</button>'
          : '<button class="btn num" type="button" data-quick-add="' + esc(id) + '" data-qty="' + qty + '">Add ' + qty + unit + ", " + S.format(p.price * qty) + "</button>")
        + "</div></article>";
    }
    build();
    document.addEventListener("shop:rendered", build);
    stepsEl.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var run = sec.offsetHeight - pin.offsetHeight, top = sec.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(pin).top) || 0);
      window.scrollTo({ top: top + run * (+b.dataset.i + 0.5) / list.length, behavior: still ? "auto" : "smooth" });
    });
    var fabs = $(".fabs");
    onScroll(function () {
      if (list.length) show(Math.min(list.length - 1, Math.floor(pinProgress(sec, pin) * list.length)));
      // on phones the round buttons lie side by side here, clear of the Add button
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      fabs.classList.toggle("is-row", r.top < vh * 0.6 && r.bottom > vh - 60);
    });
  })();

  /* =============================================================
     Things that play once when they come into view:
     the cow, the till roll with its stamp, the tenth slice
     ============================================================= */
  if (!still && "IntersectionObserver" in window) {
    [["#cuts", "is-drawn", 0.05], ["#printer", "is-in", 0.12], ["#mission", "is-in", 0.35]].forEach(function (t) {
      var el = $(t[0]); el.classList.add("anim");
      var io = new IntersectionObserver(function (en) { if (inView(en)) { el.classList.add(t[1]); io.disconnect(); } }, { threshold: t[2] });
      io.observe(el);
    });
  }
})();
