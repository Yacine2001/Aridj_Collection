import React, { useCallback, useEffect, useState } from 'react';
import type { View } from './types';
import { StoreProvider } from './store';
import { Chrome } from './components/chrome';
import { FavoritesPage, HomePage } from './components/storefront';
import { ProductDetail } from './components/product';
import { CartPage, SuccessPage } from './components/cart';
import { AdminGate } from './components/admin';

function initialView(): View {
  if (typeof window !== 'undefined' && window.location.hash.startsWith('#/admin')) return { type: 'admin' };
  return { type: 'home' };
}

function Root() {
  const [view, setView] = useState<View>(initialView);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const navigate = useCallback((v: View) => {
    setView(v);
    const hash = v.type === 'admin' ? '#/admin' : '#/';
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash.startsWith('#/admin')) setView({ type: 'admin' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openProduct = useCallback(
    (id: string, colorId?: string) => navigate({ type: 'product', productId: id, colorId }),
    [navigate],
  );

  return (
    <Chrome view={view} navigate={navigate} openProduct={openProduct} onSelectCategory={setSelectedCategory}>
      {view.type === 'home' && (
        <HomePage selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} onOpenProduct={openProduct} />
      )}
      {view.type === 'product' && (
        <ProductDetail
          key={view.productId}
          productId={view.productId}
          initialColorId={view.colorId}
          navigate={navigate}
          onOpenProduct={openProduct}
        />
      )}
      {view.type === 'favorites' && <FavoritesPage onOpenProduct={openProduct} />}
      {view.type === 'cart' && <CartPage navigate={navigate} onOpenProduct={openProduct} />}
      {view.type === 'admin' && <AdminGate navigate={navigate} />}
      {view.type === 'success' && <SuccessPage view={view} navigate={navigate} />}
    </Chrome>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Root />
    </StoreProvider>
  );
}
