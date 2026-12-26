# Elite Butchery 🥩

A fast, no-build website + admin system for a Kenyan butchery based in **Uthiru, Nairobi**.
Customers browse cuts priced **per kilogram in KES**, build an order with weight steppers, and
check out over **WhatsApp** (pay on delivery or via **M-Pesa Buy Goods**). An **admin dashboard**
lets the owner change prices, stock and settings from a phone; customers see the change straight away.

- **Storefront:** [`index.html`](index.html)
- **Admin dashboard:** [`admin.html`](admin.html), behind an email and password and not linked from the shop: bookmark `https://elitebutchery.co.ke/admin.html`

## Features

- 🇰🇪 Prices in Kenyan Shillings, quoted **per kg**, with 0.5 kg weight steppers
- 🛒 Order cart with half birds, sizes, cutting requests per cut ("Stew pieces", "Trim the fat") and a note for the butcher
- 🛵 Delivery areas with their fees, fixed or per km, set in the admin panel (no amount = "confirmed on WhatsApp")
- 🏨 Wholesale quote form (opens WhatsApp); link straight to it with `/#wholesale`
- 🔎 Every cut and price in the page source plus schema.org data, a sharing image, `sitemap.xml` and `robots.txt`
- 💬 One-tap **WhatsApp checkout** with an itemised order message
- 📱 M-Pesa Till shown at checkout and on the contact card
- 🔐 **Admin panel** to change prices, stock, products and business settings, saved to the live shop as you make them
- 🗄️ Live data in **Supabase**, with a copy in the site itself for when the database cannot be reached
- 📞 Floating **call** and **WhatsApp** buttons on every screen, plus an "open now" line worked out from the opening hours
- 🔪 Butchery animations (see below), all drawn from the shop's own photos and live prices
- 🌗 Light/dark theme, fully responsive, accessible, no build step, no JavaScript libraries (fonts load from Google Fonts)

## Project structure

```
Butchery/
├── index.html            # customer storefront
├── admin.html            # admin dashboard (price & settings editor)
├── assets/
│   ├── css/styles.css    # colours, header, cart, forms, admin (theme-aware)
│   ├── css/shop.css      # storefront sections
│   └── js/
│       ├── data.js       # nightly copy of the catalog + settings, used when the database is away
│       ├── live.js       # talks to the shop database: address, public key, sign-in, saving
│       ├── store.js      # what the shop shows, currency, cart, delivery fees
│       ├── catalog.js    # product cards, price list and search data as HTML/JSON
│       ├── app.js        # storefront logic
│       ├── motion.js     # storefront animations
│       ├── cow3d.js      # the turning cow in Know your cut, built from the drawing in index.html
│       ├── flecks.js     # generated data for the hero animation
│       └── admin.js      # admin logic
├── supabase/schema.sql   # database tables and who may change them
├── supabase/seed.sql     # first fill, made from data.js by tools/seed-sql.js
├── tools/prerender.js    # copies the catalog into index.html for search engines
├── tools/sync.js         # copies the live database into data.js
├── .github/workflows/    # runs those two every night
├── robots.txt, sitemap.xml, favicon.ico
└── README.md
```

## Run locally

It is a static site. Serve it over HTTP so it behaves like the real one:

```bash
cd Butchery
python3 -m http.server 8000
# then open http://localhost:8000
```

## How pricing works

1. Open **`admin.html`** on any phone or computer and sign in.
2. Change a price or flip a cut to sold out. It is saved as you make it, and the row says "Live".
3. Shoppers get it when they open the shop, come back to its tab, or open their cart. If something in
   their cart sold out or changed price, they are told.

If the database cannot be reached, shoppers see the last prices their browser loaded (up to a day old),
otherwise the ones in `data.js`. Every night at about 4 am a GitHub Action copies the live data into
`data.js` and `index.html`, which is also what Google reads. To do that by hand:

```bash
node tools/sync.js && node tools/prerender.js
```

After changing any CSS or JavaScript, run `node tools/prerender.js` and commit what it changes: it
refreshes the `?v=` tags that make browsers fetch the new files.

## Connecting the shop database

Needed once. The tables are all named `shop_…`, so they can share a Supabase project with another app.

1. In the project's **SQL Editor**, run `supabase/schema.sql`, then `supabase/seed.sql`.
2. **Authentication → Users → Add user**: the owner's email and a long password, with "Auto Confirm User" on.
3. In the SQL Editor, allow that login to edit the shop:
   `insert into public.shop_admins select id from auth.users where email = 'the-owner@example.com';`
4. Put the project URL and the **publishable** key (Settings → API Keys) into `assets/js/live.js`.
5. Run `node tools/prerender.js`, commit and push.

This was done in December 2026, in a project shared with another app. Logins there belong to both, so don't
delete one to reset its password: add a second login (steps 2 and 3 with another email) instead.

## Animations

Everything lives in `assets/js/motion.js`, one block per section, except the turning cow, which is `assets/js/cow3d.js`:

| Section | What happens |
|---|---|
| Hero | A cut made of flecks is chopped, minced and re-formed as the next (ribeye, goat ribs, drumsticks, tilapia). Runs through once, then waits for a tap. |
| The block | Scrolling slices a beef blade half a kilo at a time; weight and price follow. |
| The counter | Cards hang from a rail and swing as it moves. Adding a cut drops its photo into the cart. |
| Know your cut | The cow turns half way round for each beef cut, which lights up in red with its price beside it. It can also be dragged round. Its skin is painted from the drawing in `index.html`; where 3D isn't available, that drawing shows instead. |
| Price list | Prints as a till roll, then gets stamped with the crest. |

Prices and names shown in the animations come from the catalog, so they follow admin edits. The hero
shapes and the sliced steak (`assets/img/cuts/blade.webp`) were made from the current product photos and
do **not** change if you swap those photos. Visitors who have "reduce motion" on see everything still.

## Product photos

Each product shows a photo from `assets/img/<product-id>.jpg`. The site ships with royalty-free
**stock placeholders** from Wikimedia Commons — see [`PHOTO_CREDITS.md`](PHOTO_CREDITS.md) for the
license of each one.

**To use your own photo for a cut**, just drop a JPG with the *same filename* into `assets/img/`
(e.g. replace `assets/img/goat.jpg` with your own), commit, and redeploy — no code changes needed.
Roughly landscape (16:11), ~800px wide is ideal. If an image is missing, the card automatically
falls back to a clean line-art icon, so nothing ever breaks.

## Deploy (pick one — all free)

### GitHub Pages
```bash
cd Butchery
git init
git add .
git commit -m "Elite Butchery site"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```
Then in the repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.
Your site goes live at `https://<you>.github.io/<repo>/`.

### Netlify
Drag-and-drop the `Butchery` folder onto <https://app.netlify.com/drop>, or connect the repo.

### Vercel
`vercel` in the folder, or import the repo at <https://vercel.com/new> (framework preset: **Other**).

## Before you go live — checklist

- [x] Shop database connected (above)
- [x] Phone/WhatsApp **0724 093 238**, **open daily 9am–11pm**, **free delivery + pay on delivery**
- [ ] Add a business **email** (none is shown) and the exact **street address** in Uthiru
- [x] **Delivery fees** set in Admin → Business Settings
- [ ] Decide whether to re-add **Mutton** and **Matumbo** (removed to match the flyer; say the word and I'll add them back)

## Security note

Anyone can read the prices and settings; they are on the website. Changing them needs a login listed in
`shop_admins`, and the database itself enforces that (`supabase/schema.sql`), whatever the page does. Signing
up is not enough. The key in `live.js` is the public kind; never put a secret or `service_role` key in this
repository. Whoever has the owner's password can change the M-Pesa till and WhatsApp number, so make it long
and don't reuse it.

Both pages carry a Content-Security-Policy that only allows the site's own scripts and the one database address in `live.js`. If you add analytics
or another outside script, add its address to that tag in `index.html`. GitHub Pages cannot send security
*headers* (HSTS, X-Frame-Options); putting the domain behind Cloudflare can.

---

© Elite Butchery — Uthiru, Nairobi, Kenya.
