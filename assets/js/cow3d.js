/* =============================================================
   Elite Butchery — THE COW, IN THE ROUND
   Gives the drawing in #cow a body and turns it half way round for
   every cut in "Know your cut". Drag it to turn it by hand.
   The skin is painted from the drawing itself, so the drawing stays
   the one place to change a colour, a line or a cut.
   Without WebGL, or with "reduce motion" on, the drawing simply stays.
   ============================================================= */
(function () {
  "use strict";
  var svg = document.getElementById("cow"), sec = document.getElementById("cuts");
  if (!svg || !sec || !("IntersectionObserver" in window) || !("Path2D" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* ---- the body, in the drawing's own units. Each part is a row of rings. ---- */
  // trunk, nose end to tail end: x, top, bottom, half width
  var TRUNK = [[125,170,182,6],[130,155,187,16],[138,133,193,23],[150,105,211,29],[163,82,241,33],[176,60,268,36],[190,53,289,40],[210,48,305,46],[235,46,310,51],
    [265,43.5,302,54],[295,43.5,294,56],[322,45,289,59],[359,49.5,301,65],[401,54,311,70],[430,57,315,71],[458,58.5,309,70],[484,59,298,66],[508,58.5,276,61],[528,58,252,58],
    [542,57,241,57],[556,56.5,250,56],[575,55,270,53],[596,53,272,49],[612,60,268,42],[624,73,255,33],[631,88,225,23],[635,104,185,13],[637,138,146,3],[637.6,142,142,0]];
  var UDDER = [[470,288,301,8],[486,270,310,22],[505,262,318,29],[525,245,321.5,32],[545,240,320.5,32],[560,250,312,25],[571,275,296,7]];
  // legs, tail and teats, top to bottom: y, left, right, half depth, distance from the middle
  var FORE = [[205,268,324,10,28],[235,264,326,20,30],[270,266,323,20,31],[298,267,319,19,32],[318,271,314,17.5,33],[336,272,311,16,33],[352,271,309,15.5,33],[368,273.5,305,13.5,33],
    [386,281.5,303,10.5,33],[404,284,304,10,33],[411,284.5,308,11.5,33],[420,285,305,10.5,33],[433,280,309,14,33],[447,276,313,17,33]];
  var HIND = [[150,590,612,5,24],[190,567,625,17,25],[240,555,626,26,27],[262,561,625,26,28],[290,572,626,20,30],[309,579,632,16,31],[323,585,639,14,32],[341,592,637,12.5,32],
    [359,597.5,633,11.5,32],[378,601,631,11,32],[398,604,627,11,32],[411,604,627,12,32],[420,604,624,10.5,32],[433,599,629,14,32],[447,595,633,17,32]];
  var TAIL = [[54,594,606,4,0],[60,602,620,6,0],[70,614,633,6,0],[84,625,640,5.5,0],[100,634,646,5,0],[130,640,650,5,0],[180,641,650,4.5,0],[222,640,648,4.5,0],[250,638,653,7,0],[282,634,657,9,0],[312,635,655,8,0],[338,638,648,4,0],[358,636,638,1,0]];
  var TEAT = [[306,-5,5,5,0],[316,-5,5,5,0],[325,-4,4,4,0],[331,-1.5,1.5,1.5,0]];

  /* ---- the skin: one sheet holding every painted piece, in drawing units ---- */
  var SHEET_W = 736, SHEET_H = 606, MID = 338, TALL = 233;
  var AT = { trunk: [-118, -34], legs: [-250, 152], face: [522, -8], earL: [522, 160], earR: [500, 196] };       // add to a drawing point to land on the sheet
  var SWATCH = { "cow-mid": [420, 330], "cow-skin": [450, 330], "cow-teat": [480, 330] }, SHADE = [540, 400, 180, 90];
  var FACE = [68, 16, 104, 176], EARS = [[12, 42, 86, 50], [138, 10, 66, 76]];                  // pieces of the head: x, y, width, height
  // the face row by row: y, left edge, middle, right edge. Seen from the front, both halves are made equal.
  var ROWS = [[19,104,116,124],[27,104,116,124],[34,99,117,135],[50,87.5,117,149],[70,79.5,117,157.5],[88,76.5,116,160.5],[104,79,113,161],[118,83.5,110,159.5],[130,88,109,156],
    [140,87.5,108.5,151],[150,83,108,145],[160,81,108,138.5],[170,82.5,108,133],[178,89,108,127.5],[189,100,107.5,115]];
  var PARTS = ["beef-blade", "ribeye", "t-bone", "beef-fillet", "beef", "ossobuco"];

  function paint(ctx, el) {
    var cs = getComputedStyle(el), up = getComputedStyle(el.parentNode), shape;
    if (el.tagName === "circle") { shape = new Path2D(); shape.arc(+el.getAttribute("cx"), +el.getAttribute("cy"), +el.getAttribute("r"), 0, 7); }
    else shape = new Path2D(el.getAttribute(el.tagName === "use" ? "href" : "d") === "#cow-body" ? svg.querySelector("#cow-body").getAttribute("d") : el.getAttribute("d"));
    ctx.globalAlpha = (el.parentNode === svg ? 1 : up.opacity) * (el.matches(".cow-inner") ? 1 : cs.opacity);
    if (cs.fill !== "none") { ctx.fillStyle = cs.fill; ctx.fill(shape); }
    if (cs.stroke !== "none") {
      ctx.strokeStyle = cs.stroke; ctx.lineWidth = parseFloat(cs.strokeWidth); ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.setLineDash(el.matches(".cow-inner") ? [7, 7] : []); ctx.stroke(shape);
    }
    ctx.globalAlpha = 1;
  }
  function sheet(k, draw) {
    var c = document.createElement("canvas"); c.width = Math.round(SHEET_W * k); c.height = Math.round(SHEET_H * k);
    var ctx = c.getContext("2d");
    function tile(at, x, y, w, h, fn) {                       // x, y, w, h: which piece of the drawing goes here
      ctx.save(); ctx.scale(k, k); ctx.beginPath(); ctx.rect(x + at[0], y + at[1], w, h); ctx.clip(); ctx.translate(at[0], at[1]); fn(ctx); ctx.restore();
    }
    draw(tile, ctx, k); return c;
  }
  var all = function (q) { return Array.prototype.slice.call(svg.querySelectorAll(q)); };
  // the lines round the shins belong to the legs, not to the belly behind them
  var isShin = function (el) { return +el.getAttribute("d").split(/[ C]/)[1] > 280; };
  function skin(k) {
    return sheet(k, function (tile, ctx) {
      var hide = getComputedStyle(svg.querySelector("use.cow-hide")).fill, lines = all(".cow-seams path"), inner = all(".cow-inner");
      var flood = function (c, x, y, w, h) { c.fillStyle = hide; c.fillRect(x, y, w, h); };
      tile(AT.trunk, 118, 34, 520, 292, function (c) { flood(c, 0, 0, 700, 500); lines.filter(function (l) { return !isShin(l); }).concat(inner).forEach(function (l) { paint(c, l); }); });
      tile(AT.legs, 250, 146, 396, 306, function (c) { flood(c, 0, 0, 700, 500); lines.concat(all(".cow-hoof:not(.cow-far + .cow-hoof) path")).forEach(function (l) { paint(c, l); }); });
      // the drawing lists the two ears, then what is inside them, then the face
      var groups = all("#cow > .cow-edge, #cow > .cow-edge ~ *"), ear = [groups[0].children, groups[1].children];
      [AT.earL, AT.earR].forEach(function (at, i) { var b = EARS[i]; tile(at, b[0], b[1], b[2], b[3], function (c) { paint(c, ear[0][i]); paint(c, ear[1][i]); }); });
      tile(AT.face, FACE[0], FACE[1], FACE[2], FACE[3], function (c) { groups.slice(2).forEach(function (g) { (g.tagName === "g" ? Array.prototype.slice.call(g.children) : [g]).forEach(function (el) { paint(c, el); }); }); });
      ctx.save(); ctx.scale(k, k);
      Object.keys(SWATCH).forEach(function (n) { ctx.fillStyle = getComputedStyle(svg.querySelector("." + n)).fill; ctx.fillRect(SWATCH[n][0] - 12, SWATCH[n][1] - 12, 24, 24); });
      ctx.translate(SHADE[0] + SHADE[2] / 2, SHADE[1] + SHADE[3] / 2); ctx.scale(1, SHADE[3] / SHADE[2]);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, SHADE[2] / 2 - 2);
      g.addColorStop(0, "rgba(0,0,0,.42)"); g.addColorStop(0.55, "rgba(0,0,0,.3)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(-SHADE[2] / 2, -SHADE[2] / 2, SHADE[2], SHADE[2]); ctx.restore();
    });
  }
  // which cut is where: three cuts to a sheet, one in each colour channel
  function cuts(k, names) {
    return sheet(k, function (tile, ctx) {
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, 4000, 4000); ctx.globalCompositeOperation = "lighter";
      names.forEach(function (n, i) {
        var put = function (c) { c.fillStyle = ["#f00", "#0f0", "#00f"][i]; all('.part[data-part="' + n + '"] path').forEach(function (p) { c.fill(new Path2D(p.getAttribute("d"))); }); };
        if (n !== "ossobuco") tile(AT.trunk, 118, 34, 520, 292, put);
        tile(AT.legs, 250, 146, 396, 306, put);
      });
    });
  }

  /* ---- rings to triangles ---- */
  function curve(rows, i, t) {                                // a smooth line through the rings
    var a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[Math.min(rows.length - 1, i + 1)], d = rows[Math.min(rows.length - 1, i + 2)];
    return b.map(function (v, n) { return v + 0.5 * t * (c[n] - a[n] + t * (2 * a[n] - 5 * v + 4 * c[n] - d[n] + t * (3 * (v - c[n]) + d[n] - a[n]))); });
  }
  function build() {
    var V = [], I = [];
    // ring(row, angle) gives a point; where(point, row) gives its place on the sheet
    function loft(rows, sub, round, ring, where, leg) {
      var rings = [], base = V.length / 9, i, j, s;
      for (i = 0; i < rows.length - 1; i++) for (s = 0; s < sub; s++) rings.push(curve(rows, i, s / sub));
      rings.push(rows[rows.length - 1]);
      var P = rings.map(function (r) { var a = []; for (j = 0; j < round; j++) a.push(ring(r, j / round * Math.PI * 2)); return a; });
      P.forEach(function (row, i) {
        var up = P[Math.max(0, i - 1)], dn = P[Math.min(P.length - 1, i + 1)], cx = 0, cy = 0, cz = 0;
        row.forEach(function (p) { cx += p[0] / round; cy += p[1] / round; cz += p[2] / round; });
        row.forEach(function (p, j) {
          var l = row[(j + round - 1) % round], r = row[(j + 1) % round], u = [dn[j][0] - up[j][0], dn[j][1] - up[j][1], dn[j][2] - up[j][2]], v = [r[0] - l[0], r[1] - l[1], r[2] - l[2]];
          var n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = Math.hypot(n[0], n[1], n[2]) || 1;
          if (n[0] * (p[0] - cx) + n[1] * (p[1] - cy) + n[2] * (p[2] - cz) < 0) m = -m;
          var t = where(p, rings[i]);
          V.push(p[0], p[1], p[2], n[0] / m, n[1] / m, n[2] / m, t[0] / SHEET_W, t[1] / SHEET_H, leg ? 1 : 0);
          if (i) { var a = base + i * round + j, b = base + i * round + (j + 1) % round; I.push(a, b, a - round, b, b - round, a - round); }
        });
      });
    }
    var pow = function (v, e) { return Math.sign(v) * Math.pow(Math.abs(v), e); };
    var along = function (r, a) {                             // a ring standing across the body, a little fuller below the middle
      var c = Math.cos(a), s = Math.sin(a);
      return [r[0], (r[1] + r[2]) / 2 + (r[2] - r[1]) / 2 * pow(s, 0.92), r[3] * pow(c, 0.86) * (1 + 0.1 * s)];
    };
    var swatch = function (n) { return function () { return SWATCH[n]; }; };
    loft(TRUNK, 3, 36, along, function (p) { return [p[0] + AT.trunk[0], p[1] + AT.trunk[1]]; });
    loft(UDDER, 3, 20, along, swatch("cow-skin"));
    function post(rows, sub, round, side, step, where, leg, x0) {
      loft(rows, sub, round, function (r, a) {
        var k = Math.min(1, Math.max(0, (r[0] - 215) / 110)), dx = (x0 || 0) + step * k * k * (3 - 2 * k);
        return [(r[1] + r[2]) / 2 + (r[2] - r[1]) / 2 * Math.cos(a) + dx, r[0], side * r[4] + r[3] * Math.sin(a) + (x0 ? side * 15 : 0), dx];
      }, where, leg);
    }
    var legSkin = function (p) { return [p[0] - p[3] + AT.legs[0], p[1] + AT.legs[1]]; };
    post(FORE, 3, 18, 1, 0, legSkin, 1); post(FORE, 3, 18, -1, -66, legSkin, 1);
    post(HIND, 3, 18, 1, 0, legSkin, 1); post(HIND, 3, 18, -1, -32, legSkin, 1);
    post(TAIL, 3, 10, 1, 0, swatch("cow-mid"));
    [504, 538].forEach(function (x) { post(TEAT, 2, 8, 1, 0, swatch("cow-teat"), 0, x); post(TEAT, 2, 8, -1, 0, swatch("cow-teat"), 0, x); });
    return { v: new Float32Array(V), i: new Uint16Array(I) };
  }

  var VS = "#version 300 es\nin vec3 p;in vec3 n;in vec2 t;in float leg;uniform vec4 turn;uniform vec2 size;uniform float flat_,lift;out vec2 uv;out vec3 N;out float far_;" +
    "vec3 spin(vec3 v){v=vec3(v.x*turn.x+v.z*turn.y,v.y,v.z*turn.x-v.x*turn.y);return vec3(v.x,v.y*turn.z+v.z*turn.w,v.z*turn.z-v.y*turn.w);}" +
    "void main(){vec3 q=flat_>1.5?p:spin(p-vec3(338.,233.,0.));float s=2600./(2600.-q.z);gl_Position=vec4(q.x*s*size.x,-(q.y*s-lift)*size.y,-q.z/1000.,1.);uv=t;N=spin(n);" +
    "far_=flat_>.5?n.x:leg*smoothstep(268.,330.,p.y)*(1.-smoothstep(-26.,8.,p.z*turn.x-(p.x-338.)*turn.y));}";
  var FS = "#version 300 es\nprecision highp float;in vec2 uv;in vec3 N;in float far_;uniform sampler2D skin,cutA,cutB;uniform vec3 onA,onB,red,shade;uniform float flat_;out vec4 o;" +
    "void main(){vec4 c=texture(skin,uv);if(flat_>.5){o=c*far_;return;}" +
    "float m=clamp(dot(texture(cutA,uv).rgb,onA)+dot(texture(cutB,uv).rgb,onB),0.,1.);c.rgb=mix(c.rgb,c.rgb*red,m);" +
    "vec3 n=normalize(N);float l=dot(n,normalize(vec3(-.42,-.62,.72)));l=smoothstep(-.5,.52,l);" +
    "c.rgb*=mix(vec3(.55,.62,.6),vec3(1.),l);c.rgb=mix(c.rgb,shade*(.62+.38*l)*(.35+.65*c.g/.95),far_);o=vec4(c.rgb,1.);}";

  var gl, cv, uni, mesh, quads, on = new Float32Array(6), want = 0;
  var angle = 0, speed = 0, base = 0, cut = 0, pull = 5, held = null, raf = 0, last = 0, live = false, box = "";
  var rgb = function (s) { return s.match(/[\d.]+/g).slice(0, 3).map(function (v) { return v / 255; }); };

  function setup() {
    cv = document.createElement("canvas"); cv.className = "cow-3d"; cv.setAttribute("aria-hidden", "true");
    gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return false;
    var pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(pr, sh); });
    ["p", "n", "t", "leg"].forEach(function (a, i) { gl.bindAttribLocation(pr, i, a); });
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    uni = {}; ["turn", "size", "lift", "flat_", "skin", "cutA", "cutB", "onA", "onB", "red", "shade"].forEach(function (u) { uni[u] = gl.getUniformLocation(pr, u); });
    var m = build(); mesh = { n: m.i.length, vao: gl.createVertexArray() }; quads = { vao: gl.createVertexArray(), buf: gl.createBuffer() };
    function layout(vao, buf) { gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[3, 0], [3, 12], [2, 24], [1, 32]].forEach(function (a, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[0], gl.FLOAT, false, 36, a[1]); }); }
    var vb = gl.createBuffer(); layout(mesh.vao, vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
    layout(quads.vao, quads.buf);
    var k = Math.min(window.innerWidth < 900 ? 2 : 2.8, gl.getParameter(gl.MAX_TEXTURE_SIZE) / SHEET_W), any = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    [["skin", skin(k)], ["cutA", cuts(1.4, PARTS.slice(0, 3))], ["cutB", cuts(1.4, PARTS.slice(3))]].forEach(function (t, i) {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t[1]); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      gl.uniform1i(uni[t[0]], i);
    });
    var hide = rgb(getComputedStyle(svg.querySelector("use.cow-hide")).fill), red = rgb(getComputedStyle(svg.querySelector(".part")).fill);
    gl.uniform3fv(uni.red, red.map(function (v, i) { return v / hide[i]; }));
    gl.uniform3fv(uni.shade, rgb(getComputedStyle(svg.querySelector(".cow-far")).fill));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    cv.addEventListener("webglcontextlost", function () { live = false; cancelAnimationFrame(raf); raf = 0; cv.remove(); svg.style.visibility = ""; });
    hold();
    return true;
  }

  /* ---- one picture ---- */
  var ROOM = 1.14, zoom;                                          // a little air round the drawing, for the head as it swings past
  function place() {
    var a = svg.getBoundingClientRect(), b = cv.parentNode.getBoundingClientRect(), w = a.width * ROOM, h = a.height * ROOM;
    var now = [a.left - b.left, a.top - b.top, a.width, a.height].map(Math.round).join();
    if (now === box || !a.width) return; box = now;
    cv.style.left = a.left - b.left - (w - a.width) / 2 + "px"; cv.style.top = a.top - b.top - (h - a.height) / 2 + "px"; cv.style.width = w + "px"; cv.style.height = h + "px";
    var d = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    var k = Math.min(a.width / 652, a.height / 450);
    gl.viewport(0, 0, cv.width, cv.height); zoom = [2 * k / w, 2 * k / h];
  }
  var step = function (a, b, v) { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  function strip(pts) {                                       // x, y, z and the place on the sheet, corner after corner
    var out = []; pts.forEach(function (p) { out.push(p[0], p[1], p[2], 1, 0, 0, p[3] / SHEET_W, p[4] / SHEET_H, 0); });
    gl.bindBuffer(gl.ARRAY_BUFFER, quads.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, pts.length);
  }
  function draw() {
    place();
    var c = Math.cos(angle), s = Math.sin(angle), P = 0.08, cp = Math.cos(P), sp = Math.sin(P), end = Math.abs(s), k = 1 - 0.08 * end * end;
    gl.uniform2f(uni.size, zoom[0] * k, zoom[1] * k); gl.uniform1f(uni.lift, 12 * end * end);      // end on, it comes nearer: keep the feet in the picture
    gl.uniform4f(uni.turn, c, s, cp, sp); gl.uniform3f(uni.onA, on[0], on[1], on[2]); gl.uniform3f(uni.onB, on[3], on[4], on[5]);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(quads.vao); gl.depthMask(false); gl.uniform1f(uni.flat_, 1);
    strip([[0, 0], [1, 0], [0, 1], [1, 1]].map(function (q) { return [165 + 515 * q[0], 446, 156 * q[1] - 78, SHADE[0] + SHADE[2] * q[0], SHADE[1] + SHADE[3] * q[1]]; }));
    gl.depthMask(true); gl.bindVertexArray(mesh.vao); gl.uniform1f(uni.flat_, 0); gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
    /* The head always looks at you. The drawing has it turned a little to one side; as the cow
       comes round to the front it straightens and the ears level out, so it can change sides unseen. */
    gl.bindVertexArray(quads.vao); gl.depthMask(false); gl.uniform1f(uni.flat_, 2);
    var x = 124 - MID, y = 104 - TALL, hx = x * c, hz = -x * s, hy = y * cp + hz * sp, z = hz * cp - y * sp + 34;
    var side = c < 0 ? -1 : 1, bend = 1 - step(0, 0.75, Math.abs(c));
    var show = function (X, Y, u, v, at) { return [hx + side * (X - 124), hy + Y - 104, z, u + at[0], v + at[1]]; };
    [[EARS[0], AT.earL, 92, 66], [EARS[1], AT.earR, 148, 62]].forEach(function (e) {
      var b = e[0], ca = Math.cos(0.4 * bend), sa = Math.sin(0.4 * bend);
      strip([[0, 0], [1, 0], [0, 1], [1, 1]].map(function (q) {
        var x = b[0] + 2 + q[0] * (b[2] - 4), y = b[1] + 2 + q[1] * (b[3] - 4), u = x - e[2], v = y - e[3];
        return show(e[2] + u * ca - v * sa + 6 * bend, e[3] + u * sa + v * ca, x, y, e[1]);
      }));
    });
    [-1, 1].forEach(function (half) {
      var pts = []; ROWS.forEach(function (r) {
        var edge = half < 0 ? r[1] : r[3], out = edge + 4 * half, w = (r[3] - r[1]) / 2 * (out - r[2]) / (edge - r[2]);
        pts.push(show(r[2] + (124 - r[2]) * bend, r[0], r[2], r[0], AT.face), show(out + (124 + half * w - out) * bend, r[0], out, r[0], AT.face));
      });
      strip(pts);
    });
    gl.depthMask(true);
  }

  /* ---- turning ---- */
  function goal() { return base + cut * Math.PI; }
  function loop(now) {
    raf = 0; if (!live) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016), busy = !!held, i; last = now;
    if (!held) {
      for (i = 0; i < 5; i++) { speed += ((goal() - angle) * pull * pull - speed * 2 * pull) * dt / 5; angle += speed * dt / 5; }
      if (Math.abs(goal() - angle) > 0.002 || Math.abs(speed) > 0.01) busy = true; else { angle = goal(); speed = 0; }
    }
    for (i = 0; i < 6; i++) { var d = (i === want ? 1 : 0) - on[i]; if (Math.abs(d) > 0.01) { on[i] += d * Math.min(1, dt * 7); busy = true; } else on[i] += d; }
    draw();
    if (busy) wake();
  }
  function wake() { if (live && !raf) { raf = requestAnimationFrame(loop); } }
  function start() { if (!raf) last = performance.now(); wake(); }
  function aim() {
    var far = Math.PI * 2, d = goal() - angle;                // never more than once round, however far the jump
    while (d > far + 0.1) { base -= far; d -= far; }
    while (d < -far - 0.1) { base += far; d += far; }
    pull = Math.abs(d) > 4 ? 3.1 : 4.6; start();
  }
  function hold() {
    cv.addEventListener("pointerdown", function (e) { if (e.button) return; held = { x: e.clientX, a: angle, t: e.timeStamp }; speed = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) {} start(); });
    cv.addEventListener("pointermove", function (e) {
      if (!held) return;
      var a = held.a + (e.clientX - held.x) / (svg.getBoundingClientRect().width * 0.3), dt = Math.max(8, e.timeStamp - held.t) / 1000;
      speed = speed * 0.6 + (a - angle) / dt * 0.4; angle = a; held.t = e.timeStamp;
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) {
      cv.addEventListener(n, function () { if (!held) return; held = null; speed = Math.max(-9, Math.min(9, speed)); base = Math.round((angle + speed * 0.18) / Math.PI) * Math.PI - cut * Math.PI; pull = 4.6; start(); });
    });
  }

  /* ---- when ---- */
  document.addEventListener("cut:show", function (e) {
    want = PARTS.indexOf(e.detail.id); cut = e.detail.index;
    if (live) aim(); else if (cv && drawn) begin(false);
  });
  var drawn = false;
  function begin(round) {                                     // hand over from the drawing to the solid cow
    if (live || !cv) return; live = true;
    base = -cut * Math.PI; on[want] = 1; if (round) base += Math.PI * 2;
    svg.parentNode.appendChild(cv); draw(); cv.classList.add("is-on");
    setTimeout(function () { if (live) svg.style.visibility = "hidden"; }, 260);
    aim();
  }
  function inView(en) { return en[en.length - 1].isIntersecting; }               // the newest sighting counts
  function ready() { if (!cv) try { if (!setup()) cv = null; } catch (_) { cv = null; } }
  var near = new IntersectionObserver(function (en) { if (inView(en)) { near.disconnect(); ready(); } }, { rootMargin: "700px 0px" });
  var seen = new IntersectionObserver(function (en) {
    if (!inView(en)) return; seen.disconnect();
    setTimeout(function () { ready(); drawn = true; begin(true); }, 1750);   // once the knife lines are drawn, all the way round
  }, { threshold: 0.05 });
  seen.observe(sec);
  near.observe(sec);
  window.addEventListener("resize", function () { if (live) start(); });
})();
