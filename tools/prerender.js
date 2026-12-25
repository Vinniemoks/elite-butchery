#!/usr/bin/env node
/* Copies the current catalog from assets/js/data.js into index.html, so search
   engines, AI assistants and link previews see every cut and price without
   running JavaScript. Also stamps asset links with a fingerprint, so browsers
   fetch a file again only when it has changed, and dates sitemap.xml.

   Run after changing anything in assets/ :   node tools/prerender.js          */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// the site's own scripts, run with just enough of a browser around them
const win = { document: { documentElement: { setAttribute() {}, removeAttribute() {} } } };
win.window = win;
vm.createContext(win);
["data", "store", "catalog"].forEach((n) => vm.runInContext(read(`assets/js/${n}.js`), win));
const { business, products } = win.BUTCHERY_DEFAULTS, C = win.Catalog;

function fill(html, open, close, body) {
  const i = html.indexOf(open), j = html.indexOf(close, i);
  if (i < 0 || j < 0) throw new Error("index.html no longer contains " + open);
  return html.slice(0, i + open.length) + body + html.slice(j);
}
const stamp = (html) => html.replace(/((?:href|src)=")(assets\/(?:css|js)\/[\w-]+\.(?:css|js))(?:\?v=\w+)?"/g, (_, attr, file) =>
  `${attr}${file}?v=${crypto.createHash("sha256").update(read(file)).digest("hex").slice(0, 8)}"`);

let page = read("index.html");
page = fill(page, '<div id="shopGrid">', "</div><!-- /shopGrid -->", "\n" + C.shopHtml(products) + "\n");
page = fill(page, '<div id="priceList">', "</div><!-- /priceList -->", "\n" + C.priceListHtml(products) + "\n");
page = fill(page, '<script type="application/ld+json" id="ld">', "</script>", C.jsonLd(business, products));
page = stamp(page);
const changed = page !== read("index.html");
fs.writeFileSync(path.join(root, "index.html"), page);
fs.writeFileSync(path.join(root, "admin.html"), stamp(read("admin.html")));

if (changed || !fs.existsSync(path.join(root, "sitemap.xml"))) {
  fs.writeFileSync(path.join(root, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://elitebutchery.co.ke/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`);
}
console.log(`${products.length} cuts written into index.html${changed ? "" : " (nothing had changed)"}`);
