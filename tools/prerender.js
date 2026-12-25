#!/usr/bin/env node
/* Copies the current catalog from assets/js/data.js into index.html, so search
   engines, AI assistants and link previews see every cut and price without
   running JavaScript. Also stamps asset links with a fingerprint, so browsers
   fetch a file again only when it has changed, and dates sitemap.xml.

   Run after changing anything in assets/ :   node tools/prerender.js          */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { root, read, write, load } = require("./site.js");
const win = load(), { business, products } = win.BUTCHERY_DEFAULTS, C = win.Catalog;

function fill(html, open, close, body) {
  const i = html.indexOf(open), j = html.indexOf(close, i);
  if (i < 0 || j < 0) throw new Error("index.html no longer contains " + open);
  return html.slice(0, i + open.length) + body + html.slice(j);
}
const stamp = (html) => html.replace(/((?:href|src)=")(assets\/(?:css|js)\/[\w-]+\.(?:css|js))(?:\?v=\w+)?"/g, (_, attr, file) =>
  `${attr}${file}?v=${crypto.createHash("sha256").update(read(file)).digest("hex").slice(0, 8)}"`);
// both pages may talk to the shop database named in live.js, and to nothing else
const allow = (html) => html.replace(/connect-src 'self'[^;]*/, "connect-src 'self'" + (win.Live.url ? " " + win.Live.url : ""));

let page = read("index.html");
page = fill(page, '<div id="shopGrid">', "</div><!-- /shopGrid -->", "\n" + C.shopHtml(products) + "\n");
const first = products.find((p) => p.id === "ribeye");        // the cut the hero animation opens with
if (first) page = fill(page, 'id="stageLabel" href="#shop">', "</a>", `<b>${C.esc(first.name)}</b><span>${C.priceText(first)} ${C.unitLabel(first)}</span>`);
page = fill(page, '<div id="priceList">', "</div><!-- /priceList -->", "\n" + C.priceListHtml(products) + "\n");
page = fill(page, '<script type="application/ld+json" id="ld">', "</script>", C.jsonLd(business, products));
page = allow(stamp(page));
const changed = page !== read("index.html");
write("index.html", page);
write("admin.html", allow(stamp(read("admin.html"))));

if (changed || !fs.existsSync(path.join(root, "sitemap.xml"))) {
  write("sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://elitebutchery.co.ke/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`);
}
console.log(`${products.length} cuts written into index.html${changed ? "" : " (nothing had changed)"}`);
