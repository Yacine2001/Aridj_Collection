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

Seed data (12 products, 20 orders across the last month, reviews) is generated on first load and
everything persists in `localStorage`. Use **"Réinitialiser les données démo"** in Admin → Overview
to restore it.

## Design system

Warm ivory `#FBF8F3/#F5EFE6` · dark espresso `#2E2623` · luxury gold `#B08D4F/#C9A45C` ·
blush `#E8CFCB` · Playfair Display + Great Vibes script (FR), Cairo (AR). The brand logo is used as
a circular gold-on-black badge in the header and the full artwork in the footer
(`public/images/logo-circle.png`, `logo-original.jpg`).

## Going live with Supabase / Vercel

- **Vercel:** import this repo; framework preset *Vite*, build `npm run build`, output `dist/`.
  Routing is hash-based (`#/admin`), so no rewrites are required.
- **Supabase:** run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor of your project,
  then set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (see `.env.example`) and swap the
  persistence layer in `src/store.tsx` from `localStorage` to the `store_state` row — the state
  shape is identical. Before production, tighten the demo RLS policies to authenticated admins
  and replace the demo PIN gate with Supabase Auth.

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
public/images/     generated product photography + brand logo assets
```
