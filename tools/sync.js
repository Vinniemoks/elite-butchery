#!/usr/bin/env node
/* Copies live prices, stock and settings from the shop database into
   assets/js/data.js: the copy shoppers get when the database cannot be reached,
   and what tools/prerender.js shows search engines.
   .github/workflows/sync-prices.yml runs it every night; safe to run by hand.   */
"use strict";
const { load, write } = require("./site.js");

(async () => {
  const win = load(), S = win.Store;
  if (!win.Live.on) throw new Error("No shop database is set in assets/js/live.js");
  const before = S.snapshot();
  S.setLive(await win.Live.fetchShop());           // throws when empty or unreachable, so data.js is never wiped
  if (S.snapshot() === before) return console.log("data.js already matches the shop database");
  write("assets/js/data.js", `/* =============================================================
   Elite Butchery — DEFAULT DATA
   -------------------------------------------------------------
   Change prices, stock and settings in the admin panel, not here.
   This is the copy shoppers get when the shop database cannot be
   reached. tools/sync.js rewrites it every night from the database.
   ============================================================= */
window.BUTCHERY_DEFAULTS = ${JSON.stringify({ business: S.getBusiness(), products: S.getProducts() }, null, 2)};
`);
  console.log(`data.js updated: ${S.getProducts().length} products`);
})().catch((e) => { console.error(e.message); process.exit(1); });
