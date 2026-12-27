/**
 * Aridj Collection — Cloudflare Worker API
 * D1 (binding: DB) + R2 (binding: MEDIA). Static frontend served via ASSETS.
 *
 * Auth: POST /api/admin/login {password} -> HMAC token (12h). The secret is
 * ADMIN_PASSWORD (wrangler secret put ADMIN_PASSWORD). Dev fallback: "2026"
 * when the secret is not set — always set the secret in production.
 */

import { createEcotrackClient, CourierApiError, type EcotrackClient } from '../src/server/couriers/ecotrack';

interface D1Prepared {
  bind(...values: unknown[]): D1Prepared;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}
interface D1DatabaseLike {
  prepare(sql: string): D1Prepared;
  batch(stmts: D1Prepared[]): Promise<unknown>;
}
interface R2ObjectLike {
  httpMetadata?: { contentType?: string };
  arrayBuffer(): Promise<ArrayBuffer>;
}
interface R2BucketLike {
  put(key: string, value: ArrayBuffer | string, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<R2ObjectLike | null>;
}
interface Env {
  DB: D1DatabaseLike;
  MEDIA: R2BucketLike;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  ADMIN_PASSWORD?: string;
  PACKERS_API_TOKEN?: string;
  PACKERS_BASE_URL?: string;
  ENVIRONMENT?: string;
}

const INSTAGRAM_URL = 'https://www.instagram.com/aridjcolletionplus/';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS, ...extraHeaders },
  });
}

/** Public geo/rates payloads always come straight from D1 — never cached. */
const NO_STORE: Record<string, string> = { 'Cache-Control': 'no-store' };
function fail(message: string, status = 400): Response {
  return json({ error: message }, status);
}
async function bodyJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  return (await req.json().catch(() => ({}))) as T;
}
function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}
function sqlNow(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}
function toSqlDateTime(v: string | null): string | null {
  if (!v) return null;
  const s = v.replace('T', ' ').replace(/Z$/, '').slice(0, 19);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s : null;
}
function toIsoDate(s: unknown): string {
  const str = String(s ?? '');
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str)) return `${str.replace(' ', 'T')}Z`;
  return str;
}
function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || uid('item');
}

/* ---------------- Color-key derivation (frontend palette) ---------------- */
const HEX_TO_KEY: Record<string, string> = {
  '#211d1a': 'noir', '#d9c6a5': 'beige', '#17614a': 'emeraude', '#6d1f2c': 'bordeaux',
  '#e3b7b0': 'rose', '#f4eee2': 'blanc', '#c9a45c': 'or', '#8a8580': 'gris',
  '#6b4a35': 'marron', '#6b7248': 'olive',
};
function colorKeyOf(nameFr: string, nameAr: string, hex: string): string {
  const byHex = HEX_TO_KEY[(hex || '').toLowerCase()];
  if (byHex) return byHex;
  const n = `${nameFr} ${nameAr}`.toLowerCase();
  if (n.includes('noir') || n.includes('أسود')) return 'noir';
  if (n.includes('émeraude') || n.includes('emeraude') || n.includes('زمردي')) return 'emeraude';
  if (n.includes('bordeaux') || n.includes('عنابي')) return 'bordeaux';
  if (n.includes('rose') || n.includes('وردي')) return 'rose';
  if (n.includes('blanc') || n.includes('أبيض')) return 'blanc';
  if (n.includes('beige') || n.includes('بيج')) return 'beige';
  if (n.includes('doré') || n.includes('ذهبي')) return 'or';
  if (n.includes('gris') || n.includes('رمادي')) return 'gris';
  if (n.includes('marron') || n.includes('بني')) return 'marron';
  if (n.includes('olive') || n.includes('زيتوني')) return 'olive';
  return slugify(nameFr);
}

/* ---------------- Auth (HMAC token from ADMIN_PASSWORD secret) ---------------- */
async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function adminSecret(env: Env): string {
  // Dev fallback only — in production set: wrangler secret put ADMIN_PASSWORD
  return env.ADMIN_PASSWORD || '2026';
}
async function makeToken(env: Env): Promise<string> {
  const exp = String(Date.now() + TOKEN_TTL_MS);
  return `${exp}.${await hmacHex(adminSecret(env), exp)}`;
}
async function verifyToken(env: Env, token: string): Promise<boolean> {
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return (await hmacHex(adminSecret(env), exp)) === sig;
}
async function requireAdmin(req: Request, env: Env): Promise<boolean> {
  const header = req.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  return token ? verifyToken(env, token) : false;
}

/* ---------------- Row -> frontend mappers ---------------- */
type Row = Record<string, any>;

function variantRow(r: Row) {
  return {
    id: r.id,
    colorKey: colorKeyOf(String(r.color_name_fr ?? ''), String(r.color_name_ar ?? ''), String(r.color_hex ?? '')),
    nameFr: r.color_name_fr,
    nameAr: r.color_name_ar,
    hex: r.color_hex,
    image: r.image_url,
    filter: r.css_filter || undefined,
  };
}

async function assembleProducts(env: Env, activeOnly = true) {
  const where = activeOnly ? 'WHERE is_active = 1' : '';
  const [prods, variants, images] = await Promise.all([
    env.DB.prepare(`SELECT * FROM products ${where} ORDER BY sort_order ASC, created_at ASC`).all<Row>(),
    env.DB.prepare('SELECT * FROM product_variants ORDER BY product_id, sort_order ASC').all<Row>(),
    env.DB.prepare('SELECT * FROM product_images ORDER BY product_id, sort_order ASC').all<Row>(),
  ]);
  return prods.results.map((p) => {
    let sizes: string[] = ['Standard'];
    try { sizes = JSON.parse(String(p.sizes_json || '["Standard"]')); } catch { /* keep default */ }
    return {
      id: p.id,
      nameFr: p.title_fr,
      nameAr: p.title_ar,
      categoryId: p.category_id,
      price: Number(p.price_dzd || 0),
      discount: Number(p.discount_percent || 0),
      sizes,
      stock: (p.stock_status as 'in' | 'low' | 'out') || 'in',
      descFr: p.description_fr || '',
      descAr: p.description_ar || '',
      isNew: Number(p.is_new || 0) === 1,
      featured: Number(p.is_featured || 0) === 1,
      colors: variants.results.filter((v) => v.product_id === p.id).map(variantRow),
      images: images.results.filter((im) => im.product_id === p.id).map((im) => im.image_url),
    };
  });
}

async function assembleCategories(env: Env) {
  const cats = await env.DB.prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC').all<Row>();
  const firstImages = await env.DB.prepare(
    `SELECT p.category_id AS cat, v.image_url AS img FROM products p
     JOIN product_variants v ON v.product_id = p.id
     WHERE p.is_active = 1 ORDER BY p.sort_order ASC, v.sort_order ASC`,
  ).all<Row>();
  const byCat = new Map<string, string>();
  for (const r of firstImages.results) if (!byCat.has(String(r.cat))) byCat.set(String(r.cat), String(r.img));
  return cats.results.map((c) => ({
    id: c.id,
    nameFr: c.name_fr,
    nameAr: c.name_ar,
    image: byCat.get(String(c.id)) || '/images/p-abaya-noir.jpg',
  }));
}

async function assembleSettings(env: Env) {
  const rows = await env.DB.prepare('SELECT * FROM store_settings').all<Row>();
  const m = new Map(rows.results.map((r) => [String(r.key), r]));
  const fr = (k: string, d = '') => String(m.get(k)?.value_fr || d);
  const ar = (k: string, d = '') => String(m.get(k)?.value_ar || d);
  const splitLines = (k: string) => fr(k).split(/\n|\\n/).map((s) => s.trim()).filter(Boolean);
  return {
    announcementFr: fr('announcement', 'LIVRAISON 69 WILAYAS • OUVRIR AVANT DE PAYER • ÉCHANGE DE TAILLE ACCEPTÉ'),
    announcementAr: ar('announcement', 'توصيل إلى 69 ولاية 🇩🇿 • يمكن فتح الطلبية وتفقدها قبل الدفع • يقبل استبدال المقاس ويرفض الإرجاع'),
    taglineFr: fr('tagline'),
    taglineAr: ar('tagline'),
    whatsapp: fr('whatsapp'),
    instagram: fr('instagram', INSTAGRAM_URL) || INSTAGRAM_URL,
    trustFr: splitLines('trust'),
    trustAr: String(ar('trust')).split(/\n|\\n/).map((s) => s.trim()).filter(Boolean),
  };
}

function orderRow(r: Row) {
  let items: any[] = [];
  try { items = JSON.parse(String(r.items_json || '[]')); } catch { items = []; }
  return {
    id: r.id,
    ref: r.order_code,
    customer: r.customer_name,
    phone: r.phone,
    wilayaCode: Number(r.wilaya_code),
    commune: r.commune,
    delivery: r.delivery_type === 'stopdesk' ? 'desk' : 'home',
    itemsSummary: items.map((it) => `${it.titleFr || ''}${Number(it.qty || 1) > 1 ? ` ×${it.qty}` : ''}`).join(' + '),
    colorLabel: items.map((it) => `${it.colorFr || ''} / ${it.colorAr || ''}`).join(', '),
    sizeLabel: items.map((it) => String(it.size || '')).join(', '),
    qty: items.reduce((s: number, it: any) => s + Number(it.qty || 0), 0),
    total: Number(r.total_dzd || 0),
    status: r.status,
    date: toIsoDate(r.created_at),
    trackingCode: r.tracking_code || null,
    courierProvider: r.courier_provider || null,
    courierStatus: r.courier_status || null,
    dispatchedAt: r.dispatched_at ? toIsoDate(r.dispatched_at) : null,
    labelUrl: r.label_url || null,
  };
}

function reviewRow(r: Row) {
  return {
    id: r.id,
    productId: r.product_id,
    name: r.customer_name,
    rating: Number(r.rating),
    comment: r.comment,
    date: toIsoDate(r.created_at),
    verified: Number(r.is_approved || 0) === 1,
  };
}

function orderRangeClauses(url: URL): { sql: string; params: string[] } {
  const from = toSqlDateTime(url.searchParams.get('from'));
  const to = toSqlDateTime(url.searchParams.get('to'));
  const clauses: string[] = [];
  const params: string[] = [];
  if (from) { clauses.push('datetime(created_at) >= datetime(?)'); params.push(from); }
  if (to) { clauses.push('datetime(created_at) <= datetime(?)'); params.push(to); }
  return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

async function fetchOrders(env: Env, url: URL) {
  const { sql, params } = orderRangeClauses(url);
  const rows = await env.DB.prepare(`SELECT * FROM orders ${sql} ORDER BY created_at DESC`).bind(...params).all<Row>();
  return rows.results.map(orderRow);
}

async function kpisForRange(env: Env, from: string | null, to: string | null) {
  const mk = async (f: string | null, t: string | null) => {
    const fake = new URL('http://x/');
    if (f) fake.searchParams.set('from', f);
    if (t) fake.searchParams.set('to', t);
    const { sql, params } = orderRangeClauses(fake);
    const row = await env.DB.prepare(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(status='confirmed'),0) AS confirmed,
              COALESCE(SUM(status='pending'),0) AS pending,
              COALESCE(SUM(CASE WHEN status IN ('confirmed','delivered') THEN total_dzd ELSE 0 END),0) AS revenue,
              COALESCE(SUM(CASE WHEN status IN ('confirmed','delivered') THEN 1 ELSE 0 END),0) AS validated
       FROM orders ${sql}`,
    ).bind(...params).first<Row>();
    const total = Number(row?.total || 0);
    const rate = total ? (Number(row?.validated || 0) / total) * 100 : 0;
    return { total, confirmed: Number(row?.confirmed || 0), pending: Number(row?.pending || 0), revenue: Number(row?.revenue || 0), rate };
  };
  const current = await mk(from, to);
  let previous = { total: 0, confirmed: 0, pending: 0, revenue: 0, rate: 0 };
  const parseRangeTime = (v: string) => {
    const s = toSqlDateTime(v);
    return s ? Date.parse(`${s.replace(' ', 'T')}Z`) : NaN;
  };
  if (from && to) {
    const fromMs = parseRangeTime(from);
    const toMs = parseRangeTime(to);
    if (Number.isFinite(fromMs) && Number.isFinite(toMs)) {
      const dur = toMs - fromMs;
      const pf = new Date(fromMs - dur - 1000).toISOString();
      const pt = new Date(fromMs - 1000).toISOString();
      previous = await mk(pf, pt);
    }
  }
  const growth = (cur: number, prev: number) => (prev === 0 ? (cur > 0 ? 100 : 0) : ((cur - prev) / prev) * 100);
  return {
    current, previous,
    growth: {
      total: growth(current.total, previous.total),
      confirmed: growth(current.confirmed, previous.confirmed),
      pending: growth(current.pending, previous.pending),
      revenue: growth(current.revenue, previous.revenue),
      rate: current.rate - previous.rate,
    },
  };
}

/* ---------------- Admin writes ---------------- */
async function upsertProduct(env: Env, body: any) {
  const id = String(body.id || slugify(body.nameFr || 'product'));
  const slug = slugify(String(body.slug || id));
  const sizes = Array.isArray(body.sizes) && body.sizes.length ? body.sizes : ['Standard'];
  await env.DB.prepare(
    `INSERT INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, COALESCE((SELECT MAX(sort_order) FROM products), 0) + 1)
     ON CONFLICT(id) DO UPDATE SET slug=excluded.slug, title_fr=excluded.title_fr, title_ar=excluded.title_ar,
       description_fr=excluded.description_fr, description_ar=excluded.description_ar, category_id=excluded.category_id,
       price_dzd=excluded.price_dzd, discount_percent=excluded.discount_percent, sizes_json=excluded.sizes_json,
       stock_status=excluded.stock_status, is_new=excluded.is_new, is_featured=excluded.is_featured, is_active=1`,
  ).bind(
    id, slug, body.nameFr || '', body.nameAr || '', body.descFr || '', body.descAr || '',
    body.categoryId || '', Math.round(Number(body.price || 0)), Math.min(90, Math.max(0, Number(body.discount || 0))),
    JSON.stringify(sizes), body.stock || 'in', body.isNew ? 1 : 0, body.featured ? 1 : 0,
  ).run();

  await env.DB.prepare('DELETE FROM product_variants WHERE product_id = ?').bind(id).run();
  const colors: any[] = Array.isArray(body.colors) ? body.colors : [];
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    await env.DB.prepare(
      'INSERT INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ).bind(c.id || uid('v'), id, c.nameFr || '', c.nameAr || '', c.hex || '#C9A45C', c.image || '', c.filter || null, i + 1).run();
  }
  await env.DB.prepare('DELETE FROM product_images WHERE product_id = ?').bind(id).run();
  const extraImages: string[] = Array.isArray(body.images) ? body.images : [];
  for (let i = 0; i < extraImages.length; i++) {
    await env.DB.prepare('INSERT INTO product_images (id, product_id, image_url, sort_order) VALUES (?, ?, ?, ?)')
      .bind(uid('img'), id, extraImages[i], i + 1).run();
  }
  const all = await assembleProducts(env, false);
  return all.find((p) => p.id === id) || null;
}

async function upsertCategory(env: Env, body: any, existingId?: string) {
  const id = existingId || String(body.id || slugify(body.nameFr || 'cat'));
  await env.DB.prepare(
    `INSERT INTO categories (id, slug, name_fr, name_ar, sort_order, is_active)
     VALUES (?, ?, ?, ?, COALESCE((SELECT MAX(sort_order) FROM categories), 0) + 1, 1)
     ON CONFLICT(id) DO UPDATE SET name_fr=excluded.name_fr, name_ar=excluded.name_ar, is_active=1`,
  ).bind(id, slugify(id), body.nameFr || '', body.nameAr || '').run();
  return id;
}

async function upsertBanner(env: Env, body: any, existingId?: string) {
  const id = existingId || String(body.id || uid('b'));
  await env.DB.prepare(
    `INSERT INTO banners (id, image_url, title_fr, title_ar, subtitle_fr, subtitle_ar, link_url, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE((SELECT MAX(sort_order) FROM banners), 0) + 1, 1)
     ON CONFLICT(id) DO UPDATE SET image_url=excluded.image_url, title_fr=excluded.title_fr, title_ar=excluded.title_ar,
       subtitle_fr=excluded.subtitle_fr, subtitle_ar=excluded.subtitle_ar, link_url=excluded.link_url, is_active=1`,
  ).bind(id, body.image || '', body.titleFr || '', body.titleAr || '', body.subFr || '', body.subAr || '', body.categoryId || 'all').run();
  return id;
}

async function saveSettings(env: Env, body: any) {
  const rows: [string, string, string][] = [
    ['announcement', body.announcementFr || '', body.announcementAr || ''],
    ['tagline', body.taglineFr || '', body.taglineAr || ''],
    ['whatsapp', String(body.whatsapp || '').replace(/[^0-9]/g, ''), ''],
    ['instagram', body.instagram || INSTAGRAM_URL, ''],
    ['trust', (body.trustFr || []).join('\n'), (body.trustAr || []).join('\n')],
  ];
  for (const [key, vfr, varr] of rows) {
    await env.DB.prepare(
      `INSERT INTO store_settings (key, value_fr, value_ar, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_fr=excluded.value_fr, value_ar=excluded.value_ar, updated_at=excluded.updated_at`,
    ).bind(key, vfr, varr, sqlNow()).run();
  }
  return assembleSettings(env);
}

/* ---------------- Packers DZ (Ecotrack) helpers ----------------
   Token resolution: Worker secret PACKERS_API_TOKEN first, then the
   courier_settings.api_key row (provider = 'packers') in D1.              */
async function courierSettingsRow(env: Env): Promise<Row | null> {
  const byProvider = await env.DB.prepare(
    "SELECT * FROM courier_settings WHERE provider = 'packers' ORDER BY id LIMIT 1",
  ).first<Row>();
  if (byProvider) return byProvider;
  return env.DB.prepare('SELECT * FROM courier_settings ORDER BY id LIMIT 1').first<Row>();
}

async function resolvePackersToken(env: Env): Promise<{ token: string | null; source: 'env' | 'db' | 'none' }> {
  if (env.PACKERS_API_TOKEN && env.PACKERS_API_TOKEN.trim()) return { token: env.PACKERS_API_TOKEN.trim(), source: 'env' };
  const row = await courierSettingsRow(env);
  const dbToken = row?.api_key ? String(row.api_key).trim() : '';
  return dbToken ? { token: dbToken, source: 'db' } : { token: null, source: 'none' };
}

const NO_TOKEN_MSG =
  'Aucun token Packers configuré — définissez le secret PACKERS_API_TOKEN ou enregistrez un token dans Admin → Livraison.';

function maskToken(token: string | null): string | null {
  return token ? `••••${token.slice(-4)}` : null;
}

async function courierPayload(env: Env) {
  const row = await courierSettingsRow(env);
  const { token, source } = await resolvePackersToken(env);
  return {
    provider: 'packers',
    isActive: Number(row?.is_active || 0) === 1,
    hasToken: !!token,
    tokenSource: source,
    maskedToken: maskToken(token),
  };
}

function packersClient(env: Env, token: string): EcotrackClient {
  return createEcotrackClient({ baseUrl: env.PACKERS_BASE_URL, token });
}

function courierErrorResponse(e: unknown): Response {
  if (e instanceof CourierApiError) {
    const status = e.status >= 400 && e.status < 600 ? e.status : 502;
    return fail(e.message, status);
  }
  return fail(e instanceof Error ? e.message : 'Courier API error', 502);
}

function normalizeDzPhone(phone: string): string {
  let p = phone.replace(/[^\d]/g, '');
  if (p.startsWith('213') && p.length === 12) p = `0${p.slice(3)}`;
  if (p.length === 9) p = `0${p}`;
  return p;
}

/* ---------------- Router ---------------- */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS });
      }

      /* ----- Public ----- */
      if (path === '/api/health') return json({ ok: true, service: 'aridj-collection', time: new Date().toISOString() });

      if (path === '/api/public/bootstrap' && request.method === 'GET') {
        const [products, categories, settings, rates] = await Promise.all([
          assembleProducts(env), assembleCategories(env), assembleSettings(env),
          env.DB.prepare('SELECT * FROM shipping_rates WHERE is_active = 1 ORDER BY wilaya_code').all<Row>(),
        ]);
        const [banners, reviews] = await Promise.all([
          env.DB.prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC').all<Row>(),
          env.DB.prepare('SELECT * FROM reviews WHERE is_approved = 1 ORDER BY created_at DESC LIMIT 300').all<Row>(),
        ]);
        return json({
          products, categories, settings,
          banners: banners.results.map((b) => ({
            id: b.id, image: b.image_url, titleFr: b.title_fr, titleAr: b.title_ar,
            subFr: b.subtitle_fr, subAr: b.subtitle_ar, categoryId: b.link_url || 'all',
          })),
          reviews: reviews.results.map(reviewRow),
          shippingRates: rates.results.map((r) => ({
            wilayaCode: Number(r.wilaya_code), wilayaNameFr: r.wilaya_name_fr, wilayaNameAr: r.wilaya_name_ar,
            homeFeeDzd: Number(r.home_fee_dzd), stopdeskFeeDzd: Number(r.stopdesk_fee_dzd),
          })),
        });
      }

      if ((path === '/api/shipping-rates' || path === '/api/wilayas') && request.method === 'GET') {
        const rows = await env.DB.prepare('SELECT * FROM shipping_rates WHERE is_active = 1 ORDER BY wilaya_code').all<Row>();
        const rates = rows.results.map((r) => ({
          wilayaCode: Number(r.wilaya_code), wilayaNameFr: r.wilaya_name_fr, wilayaNameAr: r.wilaya_name_ar,
          homeFeeDzd: Number(r.home_fee_dzd), stopdeskFeeDzd: Number(r.stopdesk_fee_dzd),
        }));
        return json(path === '/api/wilayas' ? { wilayas: rates } : { rates }, 200, NO_STORE);
      }
      if (path === '/api/communes' && request.method === 'GET') {
        const code = Number(new URL(request.url).searchParams.get('wilaya_code') || '');
        try {
          const rows = code > 0
            ? await env.DB.prepare('SELECT wilaya_code, name, code_postal, has_stopdesk FROM communes WHERE wilaya_code = ? AND is_active = 1 ORDER BY name').bind(code).all<Row>()
            : await env.DB.prepare('SELECT wilaya_code, name, code_postal, has_stopdesk FROM communes WHERE is_active = 1 ORDER BY wilaya_code, name').all<Row>();
          return json({
            communes: rows.results.map((r) => ({
              wilayaCode: Number(r.wilaya_code), name: r.name, codePostal: r.code_postal || '',
              hasStopDesk: Number(r.has_stopdesk) === 1,
            })),
          }, 200, NO_STORE);
        } catch { return json({ communes: [] }, 200, NO_STORE); }
      }
      if (path === '/api/desks' && request.method === 'GET') {
        const code = Number(new URL(request.url).searchParams.get('wilaya_code') || '');
        try {
          const rows = code > 0
            ? await env.DB.prepare('SELECT wilaya_code, name, commune, address, phone, map_url, code_postal FROM stop_desks WHERE wilaya_code = ? AND is_active = 1 ORDER BY name').bind(code).all<Row>()
            : await env.DB.prepare('SELECT wilaya_code, name, commune, address, phone, map_url, code_postal FROM stop_desks WHERE is_active = 1 ORDER BY wilaya_code, name').all<Row>();
          return json({
            desks: rows.results.map((r) => ({
              wilayaCode: Number(r.wilaya_code), name: r.name, commune: r.commune || '', address: r.address || '',
              phone: r.phone || '', mapUrl: r.map_url || '', codePostal: r.code_postal || '',
            })),
          }, 200, NO_STORE);
        } catch { return json({ desks: [] }, 200, NO_STORE); }
      }

      if (path === '/api/media' || path.startsWith('/api/media/')) {
        const key = decodeURIComponent(path.replace('/api/media/', ''));
        if (!key) return fail('Missing media key', 404);
        const obj = await env.MEDIA.get(key);
        if (!obj) return fail('Media not found', 404);
        const ext = (key.split('.').pop() || '').toLowerCase();
        const types: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif' };
        return new Response(await obj.arrayBuffer(), {
          headers: {
            'Content-Type': obj.httpMetadata?.contentType || types[ext] || 'application/octet-stream',
            'Cache-Control': 'public, max-age=31536000, immutable',
            ...CORS,
          },
        });
      }

      if (path === '/api/orders' && request.method === 'POST') {
        const body = await bodyJson<any>(request);
        const customer = body.customer || {};
        const phone = String(customer.phone || body.phone || '').replace(/[\s-]/g, '');
        if (String(customer.name || '').trim().length < 3) return fail('Invalid customer name');
        if (!/^(\+213|0)(5|6|7)\d{8}$/.test(phone)) return fail('Invalid phone number');
        const wilayaCode = Number(body.wilayaCode);
        const rate = await env.DB.prepare('SELECT * FROM shipping_rates WHERE wilaya_code = ? AND is_active = 1')
          .bind(wilayaCode).first<Row>();
        if (!rate) return fail('Unknown wilaya', 400);
        const deliveryType = body.delivery === 'desk' || body.delivery === 'stopdesk' ? 'stopdesk' : 'home';
        const fee = deliveryType === 'stopdesk' ? Number(rate.stopdesk_fee_dzd) : Number(rate.home_fee_dzd);
        if (deliveryType === 'stopdesk' && fee <= 0) return fail('Stop Desk indisponible pour cette wilaya', 400);

        const itemsIn: any[] = Array.isArray(body.items) ? body.items : [];
        if (!itemsIn.length) return fail('Cart is empty');
        const items: any[] = [];
        let subtotal = 0;
        for (const it of itemsIn) {
          const prod = await env.DB.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').bind(it.productId).first<Row>();
          if (!prod) return fail(`Unknown product ${it.productId}`, 400);
          let variant: Row | null = it.colorId
            ? await env.DB.prepare('SELECT * FROM product_variants WHERE id = ? AND product_id = ?').bind(it.colorId, it.productId).first<Row>()
            : null;
          if (!variant) variant = await env.DB.prepare('SELECT * FROM product_variants WHERE product_id = ? ORDER BY sort_order LIMIT 1').bind(it.productId).first<Row>();
          const qty = Math.max(1, Number(it.qty || 1));
          const unit = Math.round((Number(prod.price_dzd) * (100 - Number(prod.discount_percent || 0))) / 100);
          subtotal += unit * qty;
          items.push({
            productId: prod.id, titleFr: prod.title_fr, titleAr: prod.title_ar,
            colorId: variant?.id || '', colorFr: variant?.color_name_fr || '', colorAr: variant?.color_name_ar || '',
            size: it.size || 'Standard', qty, unitPrice: unit,
          });
        }
        let code = '';
        for (let attempt = 0; attempt < 8 && !code; attempt++) {
          const candidate = `AR-${Math.floor(100000 + Math.random() * 900000)}`;
          const exists = await env.DB.prepare('SELECT id FROM orders WHERE order_code = ?').bind(candidate).first();
          if (!exists) code = candidate;
        }
        if (!code) return fail('Could not generate order code', 500);
        const id = uid('ord');
        const total = subtotal + fee;
        const now = sqlNow();
        await env.DB.prepare(
          `INSERT INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
        ).bind(id, code, String(customer.name).trim(), phone, wilayaCode, String(rate.wilaya_name_fr),
          String(body.commune || ''), String(body.notes || ''), deliveryType, fee, total, JSON.stringify(items), now, now).run();
        const row = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Row>();
        return json({ order: row ? orderRow(row) : null, orderCode: code, total }, 201);
      }

      if (path === '/api/reviews' && request.method === 'POST') {
        const body = await bodyJson<any>(request);
        const product = await env.DB.prepare('SELECT id FROM products WHERE id = ?').bind(body.productId).first();
        if (!product) return fail('Unknown product', 400);
        const rating = Math.min(5, Math.max(1, Number(body.rating || 0)));
        if (!body.name || !body.comment || !rating) return fail('Name, rating and comment are required');
        const id = uid('rev');
        await env.DB.prepare(
          'INSERT INTO reviews (id, product_id, customer_name, rating, comment, is_approved, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
        ).bind(id, body.productId, String(body.name).trim(), rating, String(body.comment).trim(), sqlNow()).run();
        const row = await env.DB.prepare('SELECT * FROM reviews WHERE id = ?').bind(id).first<Row>();
        return json({ review: row ? reviewRow(row) : null }, 201);
      }

      /* ----- Admin auth ----- */
      if (path === '/api/admin/login' && request.method === 'POST') {
        const body = await bodyJson<any>(request);
        if (String(body.password || '') !== adminSecret(env)) return fail('Invalid password', 401);
        return json({ token: await makeToken(env) });
      }

      if (path.startsWith('/api/admin/')) {
        if (!(await requireAdmin(request, env))) return fail('Unauthorized', 401);
        const seg = path.split('/').filter(Boolean); // ['api','admin',...]

        if (path === '/api/admin/orders' && request.method === 'GET') {
          return json({ orders: await fetchOrders(env, url) });
        }
        if (path === '/api/admin/kpis' && request.method === 'GET') {
          return json({ kpis: await kpisForRange(env, url.searchParams.get('from'), url.searchParams.get('to')) });
        }
        if (path === '/api/admin/orders/export.csv' && request.method === 'GET') {
          const orders = (await fetchOrders(env, url)).filter((o) => o.status === 'confirmed');
          const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
          const header = ['Ref', 'Date', 'Customer', 'Phone', 'WilayaCode', 'Commune', 'Delivery', 'Model', 'Color', 'Size', 'Qty', 'TotalDA', 'Status'];
          const lines = orders.map((o) => [o.ref, o.date, o.customer, o.phone, o.wilayaCode, o.commune, o.delivery, o.itemsSummary, o.colorLabel, o.sizeLabel, o.qty, o.total, o.status].map(esc).join(','));
          return new Response('﻿' + [header.join(','), ...lines].join('\n'), {
            headers: { 'Content-Type': 'text/csv;charset=utf-8', 'Content-Disposition': 'attachment; filename="aridj-commandes-confirmees.csv"', ...CORS },
          });
        }
        if (seg[2] === 'orders' && seg[3] && seg[4] === 'dispatch' && request.method === 'POST') {
          const row = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(seg[3]).first<Row>();
          if (!row) return fail('Order not found', 404);
          if (row.status !== 'confirmed') {
            return fail(`Seules les commandes confirmées peuvent être envoyées à Packers DZ (statut actuel : ${row.status}).`, 409);
          }
          if (row.tracking_code) {
            return fail(`Commande déjà expédiée chez Packers DZ — tracking ${row.tracking_code}`, 409);
          }
          const { token } = await resolvePackersToken(env);
          if (!token) return fail(NO_TOKEN_MSG, 400);
          let items: any[] = [];
          try { items = JSON.parse(String(row.items_json || '[]')); } catch { items = []; }
          const produit = [...new Set(items.map((it) => String(it.titleFr || '')))].filter(Boolean).join(' + ').slice(0, 255);
          const remarque = [
            ...items.map((it) => `${it.titleFr || ''} — ${it.colorFr || ''} / ${it.colorAr || ''} — taille ${it.size || ''} ×${it.qty || 1}`),
            'فتح الطلبية وتفقدها قبل الدفع / Échange de taille accepté',
          ].join(' • ').slice(0, 255);
          let result;
          try {
            result = await packersClient(env, token).createOrder({
              reference: String(row.order_code),
              nomClient: String(row.customer_name),
              telephone: normalizeDzPhone(String(row.phone)),
              adresse: (String(row.address || '').trim() || `${row.commune} — ${row.wilaya_name}`).slice(0, 255),
              codeWilaya: Number(row.wilaya_code),
              commune: String(row.commune || row.wilaya_name),
              montant: Number(row.total_dzd),
              produit,
              remarque,
              stopDesk: row.delivery_type === 'stopdesk',
            });
          } catch (e) {
            return courierErrorResponse(e);
          }
          const now = sqlNow();
          await env.DB.prepare(
            `UPDATE orders SET tracking_code = ?, courier_provider = 'packers', dispatched_at = ?, label_url = ?, updated_at = ? WHERE id = ?`,
          ).bind(result.trackingCode, now, `/api/admin/orders/${row.id}/label`, now, row.id).run();
          const updated = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(row.id).first<Row>();
          return json({
            ok: true,
            trackingCode: result.trackingCode,
            courierStatus: updated?.courier_status || null,
            warning: result.warning || null,
            order: updated ? orderRow(updated) : null,
          });
        }
        if (seg[2] === 'orders' && seg[3] && seg[4] === 'label' && request.method === 'GET') {
          const row = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(seg[3]).first<Row>();
          if (!row) return fail('Order not found', 404);
          if (!row.tracking_code) return fail('Aucun numéro de suivi pour cette commande', 400);
          const { token } = await resolvePackersToken(env);
          if (!token) return fail(NO_TOKEN_MSG, 400);
          try {
            const pdf = await packersClient(env, token).fetchLabelPdf(String(row.tracking_code));
            return new Response(pdf.body, {
              headers: {
                'Content-Type': pdf.contentType || 'application/pdf',
                'Content-Disposition': `attachment; filename="bordereau-${row.order_code}.pdf"`,
                ...CORS,
              },
            });
          } catch (e) {
            return courierErrorResponse(e);
          }
        }
        if (seg[2] === 'orders' && seg[3] && seg[4] === 'refresh-status' && request.method === 'POST') {
          const row = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(seg[3]).first<Row>();
          if (!row) return fail('Order not found', 404);
          if (!row.tracking_code) return fail('Aucun numéro de suivi pour cette commande', 400);
          const { token } = await resolvePackersToken(env);
          if (!token) return fail(NO_TOKEN_MSG, 400);
          try {
            const st = await packersClient(env, token).fetchStatus(String(row.tracking_code));
            const now = sqlNow();
            await env.DB.prepare(
              `UPDATE orders SET courier_status = ?, courier_provider = 'packers', updated_at = ? WHERE id = ?`,
            ).bind(st.status, now, row.id).run();
            const updated = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(row.id).first<Row>();
            return json({ ok: true, courierStatus: st.status, order: updated ? orderRow(updated) : null });
          } catch (e) {
            return courierErrorResponse(e);
          }
        }

        if (seg[2] === 'orders' && seg[3] && request.method === 'DELETE') {
          await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(seg[3]).run();
          return json({ ok: true });
        }
        if (seg[2] === 'orders' && seg[3] && (request.method === 'PATCH' || request.method === 'PUT')) {
          const body = await bodyJson<any>(request);
          const allowed = ['pending', 'confirmed', 'delivered', 'cancelled'];
          if (!allowed.includes(String(body.status))) return fail('Invalid status');
          await env.DB.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?")
            .bind(body.status, sqlNow(), seg[3]).run();
          return json({ ok: true });
        }

        if (path === '/api/admin/products' && request.method === 'POST') {
          const body = await bodyJson<any>(request);
          if (!body.nameFr) return fail('Product name (FR) is required');
          return json({ product: await upsertProduct(env, body) }, 201);
        }
        if (seg[2] === 'products' && seg[3] && (request.method === 'PUT' || request.method === 'PATCH')) {
          const body = await bodyJson<any>(request);
          return json({ product: await upsertProduct(env, { ...body, id: seg[3] }) });
        }
        if (seg[2] === 'products' && seg[3] && request.method === 'DELETE') {
          await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(seg[3]).run();
          return json({ ok: true });
        }

        if (path === '/api/admin/categories/reorder' && request.method === 'POST') {
          const body = await bodyJson<any>(request);
          const ids: string[] = Array.isArray(body.ids) ? body.ids : [];
          for (let i = 0; i < ids.length; i++) {
            await env.DB.prepare('UPDATE categories SET sort_order = ? WHERE id = ?').bind(i + 1, ids[i]).run();
          }
          return json({ ok: true });
        }
        if (path === '/api/admin/categories' && request.method === 'POST') {
          const body = await bodyJson<any>(request);
          return json({ id: await upsertCategory(env, body) }, 201);
        }
        if (seg[2] === 'categories' && seg[3] && (request.method === 'PUT' || request.method === 'PATCH')) {
          const body = await bodyJson<any>(request);
          await upsertCategory(env, body, seg[3]);
          return json({ ok: true });
        }
        if (seg[2] === 'categories' && seg[3] && request.method === 'DELETE') {
          const count = await env.DB.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').bind(seg[3]).first<Row>();
          if (Number(count?.c || 0) > 0) return fail('Category still has products', 409);
          await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(seg[3]).run();
          return json({ ok: true });
        }

        if (path === '/api/admin/banners/reorder' && request.method === 'POST') {
          const body = await bodyJson<any>(request);
          const ids: string[] = Array.isArray(body.ids) ? body.ids : [];
          for (let i = 0; i < ids.length; i++) {
            await env.DB.prepare('UPDATE banners SET sort_order = ? WHERE id = ?').bind(i + 1, ids[i]).run();
          }
          return json({ ok: true });
        }
        if (path === '/api/admin/banners' && request.method === 'POST') {
          const body = await bodyJson<any>(request);
          return json({ id: await upsertBanner(env, body) }, 201);
        }
        if (seg[2] === 'banners' && seg[3] && (request.method === 'PUT' || request.method === 'PATCH')) {
          const body = await bodyJson<any>(request);
          await upsertBanner(env, body, seg[3]);
          return json({ ok: true });
        }
        if (seg[2] === 'banners' && seg[3] && request.method === 'DELETE') {
          await env.DB.prepare('DELETE FROM banners WHERE id = ?').bind(seg[3]).run();
          return json({ ok: true });
        }

        if (path === '/api/admin/courier' && request.method === 'GET') {
          return json({ courier: await courierPayload(env) });
        }
        if (path === '/api/admin/courier' && (request.method === 'PUT' || request.method === 'POST')) {
          const body = await bodyJson<any>(request);
          const existing = await courierSettingsRow(env);
          const incoming = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
          const finalKey = incoming && !incoming.startsWith('•') ? incoming : (existing?.api_key ? String(existing.api_key) : null);
          const isActive = body.isActive === undefined ? Number(existing?.is_active || 0) : (body.isActive ? 1 : 0);
          await env.DB.prepare(
            `INSERT INTO courier_settings (id, provider, api_key, is_active, updated_at) VALUES (1, 'packers', ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET provider='packers', api_key=excluded.api_key, is_active=excluded.is_active, updated_at=excluded.updated_at`,
          ).bind(finalKey, isActive, sqlNow()).run();
          return json({ courier: await courierPayload(env) });
        }
        if (path === '/api/admin/courier/test' && request.method === 'POST') {
          const { token } = await resolvePackersToken(env);
          if (!token) return json({ ok: false, message: NO_TOKEN_MSG, status: 400 });
          try {
            const res = await packersClient(env, token).testConnection();
            return json({ ok: true, message: res.message });
          } catch (e) {
            if (e instanceof CourierApiError) return json({ ok: false, message: e.message, status: e.status });
            return json({ ok: false, message: e instanceof Error ? e.message : 'Erreur de connexion', status: 502 });
          }
        }
        if (path === '/api/admin/courier/sync-rates' && request.method === 'POST') {
          const { token } = await resolvePackersToken(env);
          if (!token) return fail(NO_TOKEN_MSG, 400);
          try {
            const data = await packersClient(env, token).syncRatesData();
            const existing = await env.DB.prepare('SELECT * FROM shipping_rates').all<Row>();
            const existingByCode = new Map(existing.results.map((r) => [Number(r.wilaya_code), r]));
            for (const rate of data.rates) {
              const prev = existingByCode.get(rate.wilayaCode);
              const homeFee = rate.homeFeeDzd ?? (prev ? Number(prev.home_fee_dzd) : 800);
              let deskFee = rate.stopdeskFeeDzd ?? (prev ? Number(prev.stopdesk_fee_dzd) : Math.max(200, homeFee - 200));
              if (data.stopdeskWilayaCodes && !data.stopdeskWilayaCodes.has(rate.wilayaCode)) deskFee = 0;
              await env.DB.prepare(
                `INSERT INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active)
                 VALUES (?, ?, ?, ?, ?, 1)
                 ON CONFLICT(wilaya_code) DO UPDATE SET wilaya_name_fr=excluded.wilaya_name_fr, wilaya_name_ar=excluded.wilaya_name_ar,
                   home_fee_dzd=excluded.home_fee_dzd, stopdesk_fee_dzd=excluded.stopdesk_fee_dzd, is_active=1`,
              ).bind(
                rate.wilayaCode,
                rate.wilayaNameFr || (prev ? String(prev.wilaya_name_fr) : ''),
                prev ? String(prev.wilaya_name_ar || '') : rate.wilayaNameFr,
                homeFee, deskFee,
              ).run();
            }
            // Persist synced geography (communes + stop desks) so checkout reads D1
            let geoWarning: string | undefined;
            let communesSaved = 0;
            let desksSaved = 0;
            try {
              const geoNow = sqlNow();
              if (data.communes?.length) {
                // Full replace only when the tenant returned its complete list
                if (data.communes.length >= 100) await env.DB.prepare('DELETE FROM communes').run();
                const stmts: D1Prepared[] = data.communes.map((c) => env.DB.prepare(
                  `INSERT INTO communes (wilaya_code, name, code_postal, has_stopdesk, is_active, updated_at)
                   VALUES (?, ?, ?, ?, 1, ?)
                   ON CONFLICT(wilaya_code, name) DO UPDATE SET code_postal=excluded.code_postal, has_stopdesk=excluded.has_stopdesk, is_active=1, updated_at=excluded.updated_at`,
                ).bind(c.wilayaCode, c.name, c.codePostal || '', c.hasStopDesk ? 1 : 0, geoNow));
                for (let i = 0; i < stmts.length; i += 200) await env.DB.batch(stmts.slice(i, i + 200));
                communesSaved = data.communes.length;
              }
              if (data.desks?.length) {
                await env.DB.prepare('DELETE FROM stop_desks').run();
                const dstmts: D1Prepared[] = data.desks.map((d) => env.DB.prepare(
                  `INSERT INTO stop_desks (wilaya_code, name, commune, address, phone, map_url, code_postal, is_active, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
                ).bind(d.wilayaCode || 0, d.name, d.commune || '', d.address || '', d.phone || '', d.mapUrl || '', d.codePostal || '', geoNow));
                for (let i = 0; i < dstmts.length; i += 200) await env.DB.batch(dstmts.slice(i, i + 200));
                desksSaved = data.desks.length;
              }
            } catch (e) {
              geoWarning = `Communes/bureaux non persistés en D1 : ${e instanceof Error ? e.message : 'erreur inconnue'}`;
            }

            const resp: Record<string, unknown> = {
              ok: true,
              updated: data.rates.length,
              communesCount: data.communesCount,
              desksCount: data.desksCount,
              communesSaved,
              desksSaved,
              ...(geoWarning ? { geoWarning } : {}),
            };
            if (data.rates.length === 0 && data.feesDebug) {
              resp.feesDebug = data.feesDebug;
              resp.warning =
                `Packers DZ /get/fees: 0 wilaya reconnue. Clés JSON: ${(data.feesDebug.topLevelKeys || []).join(', ')}` +
                (data.feesDebug.dataKeys?.length ? ` | data: ${data.feesDebug.dataKeys.join(', ')}` : '') +
                ` — Exemple: ${data.feesDebug.sample}`;
            }
            return json(resp);
          } catch (e) {
            return courierErrorResponse(e);
          }
        }

        if (path === '/api/admin/settings' && (request.method === 'PUT' || request.method === 'POST')) {
          const body = await bodyJson<any>(request);
          return json({ settings: await saveSettings(env, body) });
        }

        if (path === '/api/admin/upload' && request.method === 'POST') {
          const form = await request.formData().catch(() => null);
          const file = form?.get('file') || form?.get('image');
          if (!(file instanceof File)) return fail('No file uploaded (field: file)');
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-');
          const key = `uploads/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName}`;
          await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type || 'application/octet-stream' } });
          return json({ url: `/api/media/${key}`, key }, 201);
        }

        return fail('Admin route not found', 404);
      }

      if (path.startsWith('/api/')) return fail('API route not found', 404);

      /* ----- Static frontend (Workers Assets) ----- */
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return fail('Not found', 404);
    } catch (err) {
      return fail(err instanceof Error ? err.message : 'Internal error', 500);
    }
  },
};
