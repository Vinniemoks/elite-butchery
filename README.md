# Elite Butchery 🥩

A fast, no-build website + admin system for a Kenyan butchery based in **Uthiru, Nairobi**.
Customers browse cuts priced **per kilogram in KES**, build an order with weight steppers, and
check out over **WhatsApp** (pay on delivery or via **M-Pesa Buy Goods**). An **admin dashboard**
lets you edit prices and settings and publish them to the live site.

- **Storefront:** [`index.html`](index.html)
- **Admin dashboard:** [`admin.html`](admin.html), PIN-gated and not linked from the shop: bookmark `https://elitebutchery.co.ke/admin.html`

## Features

- 🇰🇪 Prices in Kenyan Shillings, quoted **per kg**, with 0.5 kg weight steppers
- 🛒 Order cart with half birds, sizes, cutting requests per cut ("Stew pieces", "Trim the fat") and a note for the butcher
- 🛵 Delivery areas with their fees, set in the admin panel (no amount = "confirmed on WhatsApp")
- 🏨 Wholesale quote form (opens WhatsApp); link straight to it with `/#wholesale`
- 🔎 Every cut and price in the page source plus schema.org data, a sharing image, `sitemap.xml` and `robots.txt`
- 💬 One-tap **WhatsApp checkout** with an itemised order message
- 📱 M-Pesa Till shown at checkout and on the contact card
- 🔐 **Admin panel** to edit prices, toggle stock, add/remove products, and change business settings
- ⬇️ **Export for deploy** — bakes your live edits back into `assets/js/data.js` to publish for everyone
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
│       ├── data.js       # DEFAULT catalog + settings (source of truth in the repo)
│       ├── store.js      # currency, cart, delivery fees, persistence, export helpers
│       ├── catalog.js    # product cards, price list and search data as HTML/JSON
│       ├── app.js        # storefront logic
│       ├── motion.js     # storefront animations
│       ├── flecks.js     # generated data for the hero animation
│       └── admin.js      # admin logic
├── tools/prerender.js    # copies the catalog into index.html for search engines
├── robots.txt, sitemap.xml, favicon.ico
└── README.md
```

## Run locally

It is a static site — just open `index.html` in a browser. For the admin **Import** feature
and cross-page storage to behave exactly like production, serve it over HTTP:

```bash
cd Butchery
python3 -m http.server 8000
# then open http://localhost:8000
```

## How pricing & publishing works

`localStorage` in the browser is the **live** store shared by the storefront and admin on that device.

1. Open **`admin.html`**, sign in, edit prices/stock/settings, and click **Save**.
   Changes are visible immediately on your device.
2. To publish to **all** customers, click **Export for deploy** in the admin *Publish & Backup*
   panel. This downloads an updated **`data.js`**.
3. Replace `assets/js/data.js` in the repo with the downloaded file.
4. Run `node tools/prerender.js` (it updates `index.html`, `admin.html` and `sitemap.xml`), commit
   everything, and redeploy.

Shoppers always see the prices in `data.js`, even if step 4 is skipped. What goes stale without it is the
copy that search engines and AI assistants read, and browsers may keep the old file for up to 10 minutes.
Run it after any change to the CSS or JavaScript too: it refreshes the `?v=` tags that make browsers
fetch the new files.

> Prefer real-time, multi-device pricing without redeploying? See **Going further** below.

## Animations

Everything lives in `assets/js/motion.js`, one block per section:

| Section | What happens |
|---|---|
| Hero | A cut made of flecks is chopped, minced and re-formed as the next (ribeye, goat ribs, drumsticks, tilapia). Runs through once, then waits for a tap. |
| The block | Scrolling slices a beef blade half a kilo at a time; weight and price follow. |
| The counter | Cards hang from a rail and swing as it moves. Adding a cut drops its photo into the cart. |
| Know your cut | Chalkboard cow; each beef cut lifts out with its price. |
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

- [x] Admin PIN set (change anytime in Admin → Admin PIN, then Export for deploy)
- [ ] Choose a **new PIN**: the first one is readable in this repository's history
- [x] Phone/WhatsApp **0724 093 238**, **open daily 9am–11pm**, **free delivery + pay on delivery**
- [ ] Add a business **email** (none is shown) and the exact **street address** in Uthiru
- [ ] Add **delivery fees** by area in Admin → Business Settings
- [ ] Decide whether to re-add **Mutton** and **Matumbo** (removed to match the flyer; say the word and I'll add them back)
- [ ] Click **Export for deploy**, commit the new `assets/js/data.js`, and redeploy

## Security note

The admin PIN is a **client-side convenience lock**, not real authentication — anyone technical can
bypass it, and admin edits only persist in the editor's own browser until exported and committed.
Nobody can change the live prices with it: that takes a commit to this repository.
Only a hash of the PIN is published, but a short PIN can still be guessed from its hash, so don't reuse
one that matters elsewhere. This keeps the site zero-backend and deployable immediately. When you want proper,
multi-user secure admin with live pricing, see below.

Both pages carry a Content-Security-Policy that only allows the site's own scripts. If you add analytics
or another outside script, add its address to that tag in `index.html`. GitHub Pages cannot send security
*headers* (HSTS, X-Frame-Options); putting the domain behind Cloudflare can.

## Going further (optional upgrade)

To get real logins and live pricing shared across all devices without redeploying, back the catalog
with a database. A good fit is **Supabase** (Postgres + Auth):

1. Create a `products` table (`id, name, swahili, category, art, price, step, min, available, tag, desc`)
   and a `settings` row.
2. Enable Row Level Security: public **read**, authenticated **write**.
3. Swap the `localStorage` reads/writes in `store.js` for Supabase client calls, and replace the PIN
   gate in `admin.js` with Supabase Auth.

The rest of the UI stays the same.

---

© Elite Butchery — Uthiru, Nairobi, Kenya.
