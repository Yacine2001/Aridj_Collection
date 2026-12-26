import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Banner, CartItem, Category, Lang, Order, OrderStatus, Product, Review, Settings } from './types';
import { SEED_BANNERS, SEED_CATEGORIES, SEED_PRODUCTS, SEED_REVIEWS, SEED_SETTINGS, seedOrders } from './data';

const STORAGE_KEY = 'aridj-collection-v1';

interface Persisted {
  products: Product[];
  categories: Category[];
  banners: Banner[];
  orders: Order[];
  reviews: Review[];
  settings: Settings;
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
  toggleFavorite: (productId: string) => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  resetDemo: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(() => loadState());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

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
    const { products, categories, banners, orders, reviews, settings, cart, favorites, lang } = state;
    return {
      lang,
      setLang: (l) => patch({ lang: l }),
      products,
      setProducts: (p) => patch({ products: p }),
      upsertProduct: (prod) =>
        patch({ products: products.some((x) => x.id === prod.id) ? products.map((x) => (x.id === prod.id ? prod : x)) : [prod, ...products] }),
      deleteProduct: (id) => patch({ products: products.filter((x) => x.id !== id), favorites: favorites.filter((f) => f !== id) }),
      categories,
      setCategories: (c) => patch({ categories: c }),
      banners,
      setBanners: (b) => patch({ banners: b }),
      orders,
      setOrders: (o) => patch({ orders: o }),
      setOrderStatus: (id, s) => patch({ orders: orders.map((o) => (o.id === id ? { ...o, status: s } : o)) }),
      deleteOrder: (id) => patch({ orders: orders.filter((o) => o.id !== id) }),
      reviews,
      addReview: (r) => patch({ reviews: [r, ...reviews] }),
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
      toggleFavorite: (id) =>
        patch({ favorites: favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id] }),
      settings,
      setSettings: (s) => patch({ settings: s }),
      resetDemo: () => setState(seedState()),
      toast,
      showToast,
    };
  }, [state, toast, patch, showToast]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore outside StoreProvider');
  return ctx;
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
