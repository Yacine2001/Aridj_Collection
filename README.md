# 🌸 Aridj Collection — حجابات وعبايات نسائية

Premium, mobile-first bilingual (FR LTR / AR RTL) e-commerce boutique for **Aridj Collection**
([Instagram](https://www.instagram.com/aridjcolletionplus/)) — Algerian modest fashion:
hijabs & abayas, cash on delivery across **69 wilayas**.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173  (bound to 0.0.0.0)
npm run build    # production build in dist/
```

## Demo guide

| Area | How |
|---|---|
| Shopper store | Home page — hero slider, trust badges, categories ("Nos Univers"), colour filters, 2-column product grid |
| Product | Tap a card → gallery synced with colour swatches, sizes, COD order form, reviews (you can post one) |
| Cart / checkout | Bottom bar **Panier / السلة** → quantity editing → COD form (69 wilayas, Home vs Stop Desk, DZ phone validation at 05/06/07) |
| AR mode | Header **FR \| AR** — full RTL with Cairo typography; **all prices stay LTR** (`4 500 DA`, `-20%`) |
| Admin | Menu (☰) → *Administration*, or open `#/admin` — **PIN: `2026`** (demo) |

Admin includes: chronological filters (Today / Yesterday / 7 days / Month / custom range) driving
KPI cards (orders, confirmed, pending, revenue, confirmation rate) with growth vs. the previous
period; an orders table (status dropdown, delete with confirmation, **CSV export of confirmed
orders**); a product manager (FR/AR names & descriptions, price + discount %, sizes, stock,
unlimited colour variants each linked to its own image — URL or upload); a category manager
(add / rename / reorder / delete); and a banner + store-text manager (slides with titles & linked
categories, announcement bar FR/AR, tagline, trust badges, WhatsApp number).

Seed data (12 products, sample orders/reviews) comes ready in `migrations/001_init.sql` for
D1, or is generated on first load in offline demo mode. In Admin → Overview,
**"Réinitialiser les données démo"** resets the offline demo state.

## Design system

Warm ivory `#FBF8F3/#F5EFE6` · dark espresso `#2E2623` · luxury gold `#B08D4F/#C9A45C` ·
blush `#E8CFCB` · Playfair Display + Great Vibes script (FR), Cairo (AR). The brand logo is used as
a circular gold-on-black badge in the header and the full artwork in the footer
(`public/images/logo-circle.png`, `logo-original.jpg`).

## Cloudflare deployment (D1 + R2 + Workers)

The storefront and Admin Dashboard run against a Cloudflare Worker API backed by
**D1** (`DB`) for catalogue/orders/reviews/settings and **R2** (`MEDIA`) for uploads.
`wrangler.jsonc` is ready — only the D1 `database_id` placeholder needs replacing.

```bash
# 1) Create the backing resources (once)
npm i -g wrangler && wrangler login
wrangler d1 create aridj-collection-db      # paste the returned id into wrangler.jsonc
wrangler r2 bucket create aridj-collection-media

# 2) Schema + seed (categories, 12 products with variants, banners, settings,
#    69 shipping rates, sample orders/reviews) — migrations/001_init.sql
npm run db:migrate:local                     # local D1 (.wrangler/state)
npm run db:migrate                           # remote D1

# 3) Admin secret (used for HMAC session tokens on /api/admin/*)
wrangler secret put ADMIN_PASSWORD           # production
# local dev: copy .dev.vars.example to .dev.vars (demo password: 2026)

# 4) Run / deploy
npm run dev:cf                               # Worker API locally on :8787 (D1+R2 emulated)
npm run dev                                  # Vite on :5173, proxies /api -> :8787
npm run deploy                               # build dist/ + wrangler deploy (Worker + Assets)
```

API surface: `GET /api/public/bootstrap` (catalogue, settings, rates, reviews),
`POST /api/orders` (server re-prices from D1 + `shipping_rates`),
`POST /api/reviews`, `POST /api/admin/login`, authenticated
`/api/admin/orders` (date-filtered), `/api/admin/kpis` (current vs. previous
period growth), `/api/admin/orders/export.csv` (confirmed only),
product/category/banner CRUD + reorder, `PUT /api/admin/settings`,
`POST /api/admin/upload` → R2, served at `GET /api/media/*`.

When no Worker is reachable (plain `npm run dev`), the UI automatically falls
back to the seeded localStorage demo mode so the prototype always opens.

## Packers DZ (Ecotrack) delivery

Confirmed orders can be dispatched to **Packers DZ** through the Ecotrack API —
entirely server-side from the Worker, so the API token never reaches the browser.

```bash
# 1) Token (preferred — a Worker secret, takes priority over the D1 value)
wrangler secret put PACKERS_API_TOKEN
# or: Admin Dashboard -> Livraison -> paste the token there (stored in D1
#     courier_settings, shown masked as ••••1234; the secret always wins)

# 2) Schema (orders gain tracking_code / courier_provider / courier_status /
#    dispatched_at / label_url) — migrations/002_packers.sql
npm run db:migrate:local   # or db:migrate for remote D1
```

Admin → **Livraison** tab:

- Enable Packers + save/test the token ("Test Connection" → `GET /validate/token`).
- **Sync Rates from Packers DZ** — fetches Ecotrack wilayas/communes/desks/fees
  and upserts `shipping_rates` (home + stop-desk fee per wilaya; wilayas without
  a desk get a `0` stop-desk fee, which disables the Stop Desk option at checkout).
  Checkout then prices Home vs Stop Desk from the synced rates, layout unchanged.
- **Envoyer à Packers DZ** on a `confirmed` order creates the shipment
  (`POST /create/order`, all params in the query string per Ecotrack spec) and
  stores the returned `tracking` on the order row. Pending orders are never
  auto-sent.
- **Bordereau (PDF)** proxies `GET /get/order/label` as a PDF download;
  **Actualiser le statut** polls `GET /get/orders/status` and saves `courier_status`.
- Provider failures (400/401/422/429, Laravel validation bags, `success:false`
  business errors) are shown verbatim in the Admin UI — orders are never lost.

The reusable adapter lives in `src/server/couriers/ecotrack.ts`
(`EcotrackClient`, `CourierApiError`) and is independent of the Worker routing.

## Structure

```
src/
  data.ts          wilayas (01–69), palette, seed products/banners/orders/reviews
  i18n.ts          FR/AR dictionary
  store.tsx        context + localStorage persistence (cart, favourites, orders, catalogue…)
  components/
    ui.tsx         strict-LTR <Price>, discount badges, stars, thin-line icons
    chrome.tsx     announcement bar, sticky header, drawer, search, bottom nav, footer
    storefront.tsx hero slider, trust badges, categories, filters, product cards, home
    product.tsx    product page: gallery, COD form, reviews, related items
    cart.tsx       cart page, COD checkout form, WhatsApp success screen
    admin.tsx      PIN gate + full dashboard (KPIs, orders, products, categories, banners)
worker/index.ts  Cloudflare Worker API (D1 + R2, HMAC admin auth)
migrations/      001_init.sql — D1 schema + seed (69 wilaya shipping rates)
public/images/     generated product photography + brand logo assets
```
