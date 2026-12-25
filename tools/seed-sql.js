#!/usr/bin/env node
/* Writes supabase/seed.sql from data.js: the first fill of a new database.
   It only adds what is missing, so running it again never undoes a price change.   */
"use strict";
const { load, write } = require("./site.js");
const win = load(), { business, products } = win.BUTCHERY_DEFAULTS;
const rows = products.map((p, i) => win.Live.toRow(p, i)), cols = Object.keys(rows[0]).join(", ");
write("supabase/seed.sql", `-- Generated from assets/js/data.js by tools/seed-sql.js. Run after schema.sql.
insert into public.shop_products (${cols})
select ${cols} from jsonb_populate_recordset(null::public.shop_products, $seed$[
${rows.map((r) => "  " + JSON.stringify(r)).join(",\n")}
]$seed$::jsonb)
on conflict (id) do nothing;

insert into public.shop_settings (id, data) values (1, $seed$${JSON.stringify(business, null, 2)}$seed$::jsonb)
on conflict (id) do nothing;
`);
console.log(`${rows.length} products and the shop settings written to supabase/seed.sql`);
