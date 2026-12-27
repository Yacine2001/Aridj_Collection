import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Banner, CartItem, Category, CommuneOption, DeskOption, Lang, Order, OrderStatus, Product, Review, Settings, ShippingRate } from './types';
import { SEED_BANNERS, SEED_CATEGORIES, SEED_PRODUCTS, SEED_REVIEWS, SEED_SETTINGS, seedOrders, seededShippingRates } from './data';

const STORAGE_KEY = 'aridj-collection-v1';

interface Persisted {
  products: Product[];
  categories: Category[];
  banners: Banner[];
  orders: Order[];
  reviews: Review[];
  settings: Settings;
  shippingRates: ShippingRate[];
  cart: CartItem[];
  favorites: string[];
  lang: Lang;
}

function seedState(): Persisted {
  return {
    products: SEED_PRODUCTS,
    categories: SEED_CATEGORIES,
    banners: SEED_BANNERS,
    orders: seedOrders(),
    reviews: SEED_REVIEWS,
    settings: SEED_SETTINGS,
    shippingRates: seededShippingRates(),
    cart: [],
    favorites: [],
    lang: 'fr',
  };
}

function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as Persisted;
    if (!parsed.products || !parsed.settings) return seedState();
    return { ...seedState(), ...parsed };
  } catch {
    return seedState();
  }
}

interface Store {
  lang: Lang;
  setLang: (l: Lang) => void;
  products: Product[];
  setProducts: (p: Product[]) => void;
  upsertProduct: (p: Product) => void;
  deleteProduct: (id: string) => void;
  categories: Category[];
  setCategories: (c: Category[]) => void;
  banners: Banner[];
  setBanners: (b: Banner[]) => void;
  orders: Order[];
  setOrders: (o: Order[]) => void;
  setOrderStatus: (id: string, s: OrderStatus) => void;
  deleteOrder: (id: string) => void;
  reviews: Review[];
  addReview: (r: Review) => void;
  cart: CartItem[];
  addToCart: (productId: string, colorId: string, size: string, qty?: number) => void;
  updateQty: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  favorites: string[];
  shippingRates: ShippingRate[];
  toggleFavorite: (productId: string) => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  resetDemo: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
  apiMode: boolean;
  adminLogin: (password: string) => Promise<boolean>;
  fetchAdminOrders: (from: Date, to: Date) => Promise<Order[]>;
  exportConfirmedCsv: (range: { from: Date; to: Date }) => Promise<number>;
  apiUpload: (file: File) => Promise<string | null>;
  refreshShippingRates: () => Promise<void>;
  fetchCommunes: (wilayaCode: number) => Promise<CommuneOption[]>;
  fetchDesks: (wilayaCode: number) => Promise<DeskOption[]>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(() => loadState());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [apiMode, setApiMode] = useState(false);

  // Bootstrap from the Cloudflare Worker API (D1). Falls back silently to the
  // seeded localStorage demo mode when no Worker is reachable (plain `npm run dev`).
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 5000);
    fetch('/api/public/bootstrap', { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      .then(async (r) => {
        if (!r.ok) throw new Error('no api');
        return r.json();
      })
      .then((data: any) => {
        window.clearTimeout(timer);
        setApiMode(true);
        setState((s) => ({
          ...s,
          products: Array.isArray(data.products) && data.products.length ? data.products : s.products,
          categories: Array.isArray(data.categories) && data.categories.length ? data.categories : s.categories,
          banners: Array.isArray(data.banners) && data.banners.length ? data.banners : s.banners,
          reviews: Array.isArray(data.reviews) ? data.reviews : s.reviews,
          settings: data.settings ? { ...s.settings, ...data.settings } : s.settings,
          shippingRates: Array.isArray(data.shippingRates) && data.shippingRates.length ? data.shippingRates : s.shippingRates,
        }));
      })
      .catch(() => {
        window.clearTimeout(timer); // offline/demo mode — catalogue stays local
      });
    return () => { ctrl.abort(); window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full (uploaded images) — ignore silently */
    }
  }, [state]);

  // Lang/dir on <html>
  useEffect(() => {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  }, [state.lang]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const patch = useCallback((p: Partial<Persisted>) => setState((s) => ({ ...s, ...p })), []);

  const value = useMemo<Store>(() => {
    const { products, categories, banners, orders, reviews, settings, cart, favorites, lang, shippingRates } = state;
    const syncErr = () =>
      showToast(lang === 'ar' ? 'خطأ في المزامنة مع الخادم' : 'Erreur de synchronisation avec le serveur');
    const apiFetch = (path: string, init: RequestInit = {}) => {
      const token = sessionStorage.getItem('aridj-admin-token');
      return fetch(path, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...((init.headers as Record<string, string>) || {}),
        },
      });
    };
    const fire = (p: Promise<unknown>) => {
      if (!apiMode) return;
      (p as Promise<Response>)
        .then((r) => { if (r && typeof r.ok === 'boolean' && !r.ok) throw new Error('api'); })
        .catch(syncErr);
    };
    return {
      lang,
      setLang: (l) => patch({ lang: l }),
      products,
      setProducts: (p) => patch({ products: p }),
      upsertProduct: (prod) => {
        const exists = products.some((x) => x.id === prod.id);
        patch({ products: exists ? products.map((x) => (x.id === prod.id ? prod : x)) : [prod, ...products] });
        fire(apiFetch(exists ? `/api/admin/products/${prod.id}` : '/api/admin/products', { method: exists ? 'PUT' : 'POST', body: JSON.stringify(prod) }));
      },
      deleteProduct: (id) => {
        patch({ products: products.filter((x) => x.id !== id), favorites: favorites.filter((f) => f !== id) });
        fire(apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' }));
      },
      categories,
      setCategories: (c) => {
        const added = c.filter((x) => !categories.some((o) => o.id === x.id));
        const removed = categories.filter((x) => !c.some((o) => o.id === x.id));
        const changed = c.filter((x) => {
          const o = categories.find((y) => y.id === x.id);
          return o && (o.nameFr !== x.nameFr || o.nameAr !== x.nameAr || o.image !== x.image);
        });
        patch({ categories: c });
        if (apiMode) {
          added.forEach((x) => fire(apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(x) })));
          changed.forEach((x) => fire(apiFetch(`/api/admin/categories/${x.id}`, { method: 'PUT', body: JSON.stringify(x) })));
          removed.forEach((x) => fire(apiFetch(`/api/admin/categories/${x.id}`, { method: 'DELETE' })));
          fire(apiFetch('/api/admin/categories/reorder', { method: 'POST', body: JSON.stringify({ ids: c.map((x) => x.id) }) }));
        }
      },
      banners,
      setBanners: (b) => {
        const added = b.filter((x) => !banners.some((o) => o.id === x.id));
        const removed = banners.filter((x) => !b.some((o) => o.id === x.id));
        const changed = b.filter((x) => {
          const o = banners.find((y) => y.id === x.id);
          return o && JSON.stringify(o) !== JSON.stringify(x);
        });
        patch({ banners: b });
        if (apiMode) {
          added.forEach((x) => fire(apiFetch('/api/admin/banners', { method: 'POST', body: JSON.stringify(x) })));
          changed.forEach((x) => fire(apiFetch(`/api/admin/banners/${x.id}`, { method: 'PUT', body: JSON.stringify(x) })));
          removed.forEach((x) => fire(apiFetch(`/api/admin/banners/${x.id}`, { method: 'DELETE' })));
          fire(apiFetch('/api/admin/banners/reorder', { method: 'POST', body: JSON.stringify({ ids: b.map((x) => x.id) }) }));
        }
      },
      orders,
      setOrders: (o) => patch({ orders: o }),
      setOrderStatus: (id, s) => {
        patch({ orders: orders.map((o) => (o.id === id ? { ...o, status: s } : o)) });
        fire(apiFetch(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status: s }) }));
      },
      deleteOrder: (id) => {
        patch({ orders: orders.filter((o) => o.id !== id) });
        fire(apiFetch(`/api/admin/orders/${id}`, { method: 'DELETE' }));
      },
      reviews,
      addReview: (r) => {
        patch({ reviews: [r, ...reviews] });
        fire(apiFetch('/api/reviews', { method: 'POST', body: JSON.stringify({ productId: r.productId, name: r.name, rating: r.rating, comment: r.comment }) }));
      },
      cart,
      addToCart: (productId, colorId, size, qty = 1) => {
        const key = `${productId}|${colorId}|${size}`;
        const existing = cart.find((c) => c.key === key);
        const next = existing
          ? cart.map((c) => (c.key === key ? { ...c, qty: c.qty + qty } : c))
          : [...cart, { key, productId, colorId, size, qty }];
        patch({ cart: next });
      },
      updateQty: (key, delta) =>
        patch({ cart: cart.map((c) => (c.key === key ? { ...c, qty: Math.max(1, c.qty + delta) } : c)) }),
      removeFromCart: (key) => patch({ cart: cart.filter((c) => c.key !== key) }),
      clearCart: () => patch({ cart: [] }),
      favorites,
      shippingRates,
      refreshShippingRates: async () => {
        try {
          const res = await fetch('/api/shipping-rates', { headers: { Accept: 'application/json' } });
          if (!res.ok) return;
          const data = await res.json();
          if (Array.isArray(data.rates) && data.rates.length) patch({ shippingRates: data.rates });
        } catch { /* offline — keep current rates */ }
      },
      fetchCommunes: async (wilayaCode: number): Promise<CommuneOption[]> => {
        try {
          const res = await fetch(`/api/communes?wilaya_code=${wilayaCode}`, { headers: { Accept: 'application/json' } });
          if (!res.ok) return [];
          const data = await res.json();
          return Array.isArray(data.communes) ? data.communes : [];
        } catch { return []; }
      },
      fetchDesks: async (wilayaCode: number): Promise<DeskOption[]> => {
        try {
          const res = await fetch(`/api/desks?wilaya_code=${wilayaCode}`, { headers: { Accept: 'application/json' } });
          if (!res.ok) return [];
          const data = await res.json();
          return Array.isArray(data.desks) ? data.desks : [];
        } catch { return []; }
      },
      toggleFavorite: (id) =>
        patch({ favorites: favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id] }),
      settings,
      setSettings: (s) => {
        patch({ settings: s });
        fire(apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(s) }));
      },
      resetDemo: () => setState(seedState()),
      toast,
      showToast,
      apiMode,
      adminLogin: async (password: string) => {
        if (!apiMode) return password === '2026';
        try {
          const res = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password }),
          });
          if (!res.ok) return false;
          const data = await res.json();
          if (data.token) sessionStorage.setItem('aridj-admin-token', data.token);
          return true;
        } catch {
          return false;
        }
      },
      fetchAdminOrders: async (from: Date, to: Date) => {
        const res = await apiFetch(`/api/admin/orders?from=${from.toISOString()}&to=${to.toISOString()}`);
        if (!res.ok) throw new Error('fetch orders failed');
        const data = await res.json();
        return (data.orders || []) as Order[];
      },
      exportConfirmedCsv: async (range: { from: Date; to: Date }) => {
        const res = await apiFetch(`/api/admin/orders/export.csv?from=${range.from.toISOString()}&to=${range.to.toISOString()}`);
        if (!res.ok) throw new Error('export failed');
        const text = await res.text();
        const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'aridj-commandes-confirmees.csv';
        a.click();
        URL.revokeObjectURL(url);
        return Math.max(0, text.trim().split('\n').length - 1);
      },
      apiUpload: async (file: File) => {
        if (!apiMode) return null;
        try {
          const fd = new FormData();
          fd.append('file', file);
          const token = sessionStorage.getItem('aridj-admin-token');
          const res = await fetch('/api/admin/upload', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: fd,
          });
          if (!res.ok) return null;
          const data = await res.json();
          return (data.url as string) || null;
        } catch {
          return null;
        }
      },
    };
  }, [state, toast, patch, showToast, apiMode]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore outside StoreProvider');
  return ctx;
}

/** Synced communes + stop desks for a wilaya (Packers DZ geography from D1).
 *  Empty lists in offline/demo mode; `geoLoaded` flips once a fetch completes. */
export function useWilayaGeo(wilayaCode: number): { communes: CommuneOption[]; desks: DeskOption[]; geoLoaded: boolean } {
  const store = useStore();
  const [communes, setCommunes] = useState<CommuneOption[]>([]);
  const [desks, setDesks] = useState<DeskOption[]>([]);
  const [geoLoaded, setGeoLoaded] = useState(false);
  const { apiMode, fetchCommunes, fetchDesks } = store;
  useEffect(() => {
    let cancelled = false;
    if (!wilayaCode || !apiMode) {
      setCommunes([]);
      setDesks([]);
      setGeoLoaded(false);
      return;
    }
    setGeoLoaded(false);
    Promise.all([fetchCommunes(wilayaCode), fetchDesks(wilayaCode)]).then(([cs, ds]) => {
      if (cancelled) return;
      setCommunes(cs);
      setDesks(ds);
      setGeoLoaded(true);
    });
    return () => { cancelled = true; };
  }, [wilayaCode, apiMode, fetchCommunes, fetchDesks]);
  return { communes, desks, geoLoaded };
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
