import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { View } from '../types';
import { useStore } from '../store';
import { tr } from '../i18n';
import { FACEBOOK_URL, INSTAGRAM_URL, finalPrice } from '../data';
import {
  BagIcon, CheckIcon, FacebookIcon, GearIcon, GridIcon, HeartIcon, InstagramIcon, MenuIcon,
  Price, SearchIcon, SparkleIcon, WhatsAppIcon, XIcon,
} from './ui';

interface ChromeProps {
  view: View;
  navigate: (v: View) => void;
  openProduct: (id: string, colorId?: string) => void;
  onSelectCategory: (id: string) => void;
  children: React.ReactNode;
}

export function Chrome({ view, navigate, openProduct, onSelectCategory, children }: ChromeProps) {
  const store = useStore();
  const { lang, setLang, settings, cart, favorites, categories } = store;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const cartCount = cart.reduce((s, c) => s + c.qty, 0);
  const announcement = lang === 'ar' ? settings.announcementAr : settings.announcementFr;
  const hideBottomNav = view.type === 'admin' || view.type === 'success';

  const goCategory = (id: string) => {
    onSelectCategory(id);
    setDrawerOpen(false);
    navigate({ type: 'home' });
    window.setTimeout(() => document.getElementById('boutique')?.scrollIntoView({ behavior: 'smooth' }), 80);
  };

  return (
    <>
      {/* Announcement bar */}
      <div className="announcement">
        <div className="announcement-inner">
          <SparkleIcon size={13} className="spark" />
          <span>{announcement}</span>
          <SparkleIcon size={13} className="spark" />
        </div>
      </div>

      {/* Sticky header */}
      <header className="header">
        <div className="header-row">
          <div className="header-start">
            <button className="icon-btn" aria-label={tr(lang, 'menu')} onClick={() => setDrawerOpen(true)}>
              <MenuIcon size={23} />
            </button>
          </div>

          <button className="brand" onClick={() => navigate({ type: 'home' })} aria-label="Aridj Collection">
            <span className="brand-logo-ring">
              <img src="/images/logo-circle.png" alt="Aridj Collection" />
            </span>
            <span className="brand-word">
              <span className="brand-name">ARIDJ</span>
              <span className="brand-sub">Collection</span>
            </span>
          </button>

          <div className="header-end">
            <button className="icon-btn" aria-label={tr(lang, 'search')} onClick={() => setSearchOpen(true)}>
              <SearchIcon size={21} />
            </button>
            <button
              className="icon-btn header-desktop-only"
              aria-label={tr(lang, 'favorites')}
              onClick={() => navigate({ type: 'favorites' })}
            >
              <HeartIcon size={21} />
              {favorites.length > 0 && <span className="count-badge" dir="ltr">{favorites.length}</span>}
            </button>
            <button
              className="icon-btn header-desktop-only"
              aria-label={tr(lang, 'cart')}
              onClick={() => navigate({ type: 'cart' })}
            >
              <BagIcon size={21} />
              {cartCount > 0 && <span className="count-badge" dir="ltr">{cartCount}</span>}
            </button>
            <div className="lang-toggle" role="group" aria-label="Language">
              <button className={lang === 'fr' ? 'active' : ''} onClick={() => setLang('fr')}>FR</button>
              <span className="sep">|</span>
              <button className={lang === 'ar' ? 'active' : ''} onClick={() => setLang('ar')}>AR</button>
            </div>
          </div>
        </div>
      </header>

      {/* Drawer */}
      {drawerOpen && (
        <>
          <div className="overlay-bg" onClick={() => setDrawerOpen(false)} />
          <aside className="drawer" aria-label={tr(lang, 'menu')}>
            <div className="drawer-head">
              <div className="drawer-brand">
                <img src="/images/logo-circle.png" alt="Aridj Collection" />
                <div>
                  <div className="serif" style={{ fontSize: 17, fontWeight: 700 }}>Aridj Collection</div>
                  <div style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '.18em' }}>حجابات وعبايات نسائية 🌸</div>
                </div>
              </div>
              <button className="icon-btn" aria-label="×" onClick={() => setDrawerOpen(false)}><XIcon size={20} /></button>
            </div>
            <nav className="drawer-nav">
              <button className="drawer-link" onClick={() => { setDrawerOpen(false); navigate({ type: 'home' }); }}>
                <span className="drawer-icon"><GridIcon size={21} /></span><span className="grow">{tr(lang, 'boutique')}</span>
              </button>
              <button className="drawer-link" onClick={() => { setDrawerOpen(false); navigate({ type: 'favorites' }); }}>
                <span className="drawer-icon"><HeartIcon size={21} /></span><span className="grow">{tr(lang, 'favorites')}</span>
                {favorites.length > 0 && <span className="count-badge" dir="ltr" style={{ position: 'static', background: 'var(--gold)', color: '#fff', borderRadius: 999, padding: '1px 8px', fontSize: 11, fontWeight: 700 }}>{favorites.length}</span>}
              </button>
              <button className="drawer-link" onClick={() => { setDrawerOpen(false); navigate({ type: 'cart' }); }}>
                <span className="drawer-icon"><BagIcon size={21} /></span><span className="grow">{tr(lang, 'cart')}</span>
                {cartCount > 0 && <span className="count-badge" dir="ltr" style={{ position: 'static', background: 'var(--espresso)', color: '#F7EFE2', borderRadius: 999, padding: '1px 8px', fontSize: 11, fontWeight: 700 }}>{cartCount}</span>}
              </button>
              <a className="drawer-link instagram-link" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                <span className="drawer-icon"><InstagramIcon size={21} /></span><span className="grow">Instagram — aridjcolletionplus</span>
              </a>
              <a className="drawer-link facebook-link" href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer">
                <span className="drawer-icon"><FacebookIcon size={21} /></span><span className="grow">Facebook — Aridj Collection</span>
              </a>
              <button className="drawer-link" onClick={() => { setDrawerOpen(false); navigate({ type: 'admin' }); }}>
                <span className="drawer-icon"><GearIcon size={21} /></span><span className="grow">{tr(lang, 'admin')}</span>
              </button>
            </nav>
            <div className="drawer-section-title">{tr(lang, 'categoriesTitle')}</div>
            <nav className="drawer-nav" style={{ paddingTop: 4 }}>
              {categories.map((c) => (
                <button key={c.id} className="drawer-link" onClick={() => goCategory(c.id)}>
                  <span className="grow">{lang === 'ar' ? c.nameAr : c.nameFr}</span>
                </button>
              ))}
            </nav>
            <div className="drawer-foot">
              <p style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.7 }}>
                {lang === 'ar' ? 'الدفع عند الاستلام • توصيل 69 ولاية 🇩🇿' : 'Paiement à la livraison • 69 wilayas 🇩🇿'}
              </p>
            </div>
          </aside>
        </>
      )}

      {/* Search */}
      {searchOpen && (
        <SearchSheet
          onClose={() => setSearchOpen(false)}
          onPick={(id) => { setSearchOpen(false); openProduct(id); }}
        />
      )}

      <main className={hideBottomNav ? '' : 'page-pad-bottom'}>{children}</main>

      <Footer navigate={navigate} onSelectCategory={goCategory} />

      {/* Bottom navigation */}
      {!hideBottomNav && (
        <nav className="bottom-nav" aria-label="Bottom">
          <button
            className={`bottom-nav-item ${(view.type === 'home' || view.type === 'product') ? 'active' : ''}`}
            onClick={() => navigate({ type: 'home' })}
          >
            <GridIcon size={23} />
            <span>{tr(lang, 'boutique')}</span>
          </button>
          <button
            className={`bottom-nav-item ${view.type === 'favorites' ? 'active' : ''}`}
            onClick={() => navigate({ type: 'favorites' })}
          >
            <HeartIcon size={23} filled={view.type === 'favorites'} />
            {favorites.length > 0 && <span className="count-badge" dir="ltr">{favorites.length}</span>}
            <span>{tr(lang, 'favorites')}</span>
          </button>
          <button
            className={`bottom-nav-item ${view.type === 'cart' ? 'active' : ''}`}
            onClick={() => navigate({ type: 'cart' })}
          >
            <BagIcon size={23} />
            {cartCount > 0 && <span className="count-badge" dir="ltr">{cartCount}</span>}
            <span>{tr(lang, 'cart')}</span>
          </button>
        </nav>
      )}

      {store.toast && (
        <div className="toast" role="status">
          <CheckIcon size={17} /> {store.toast}
        </div>
      )}
    </>
  );
}

function SearchSheet({ onClose, onPick }: { onClose: () => void; onPick: (id: string) => void }) {
  const { products, categories, lang } = useStore();
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return products.filter((p) => p.featured).slice(0, 5);
    return products.filter((p) => {
      const cat = categories.find((c) => c.id === p.categoryId);
      const hay = `${p.nameFr} ${p.nameAr} ${cat?.nameFr ?? ''} ${cat?.nameAr ?? ''} ${p.colors.map((c) => `${c.nameFr} ${c.nameAr}`).join(' ')}`.toLowerCase();
      return hay.includes(needle);
    }).slice(0, 8);
  }, [q, products, categories]);

  return (
    <>
      <div className="overlay-bg" onClick={onClose} />
      <div className="search-sheet" role="dialog" aria-label={tr(lang, 'search')}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          <div className="search-input-row">
            <SearchIcon size={20} />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr(lang, 'searchPlaceholder')}
            />
            <button className="icon-btn" onClick={onClose} aria-label="×"><XIcon size={19} /></button>
          </div>
          <div className="search-results no-scrollbar">
            {results.length === 0 && <p style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>{tr(lang, 'noResults')}</p>}
            {results.map((p) => (
              <button key={p.id} className="search-hit" onClick={() => onPick(p.id)}>
                <img src={p.colors[0]?.image} alt="" />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, fontSize: 14, color: 'var(--espresso)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {lang === 'ar' ? p.nameAr : p.nameFr}
                  </span>
                  <Price value={finalPrice(p)} className="serif" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function Footer({ navigate, onSelectCategory }: { navigate: (v: View) => void; onSelectCategory: (id: string) => void }) {
  const { lang, settings, categories } = useStore();
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <img className="footer-logo" src="/images/logo-original.jpg" alt="Aridj Collection — أريج كولكشن" />
          <p style={{ fontSize: 13.5, lineHeight: 1.8, color: '#CDBFA9', maxWidth: 320 }}>
            {lang === 'ar' ? settings.taglineAr : settings.taglineFr}
          </p>
          <p style={{ marginTop: 12, fontSize: 13, color: 'var(--gold-2)', fontWeight: 600 }}>
            {lang === 'ar' ? 'حجابات وعبايات نسائية 🌸' : 'Hijabs & Abayas pour Femmes 🌸'}
          </p>
        </div>
        <div>
          <h4>{tr(lang, 'categoriesTitle')}</h4>
          {categories.slice(0, 6).map((c) => (
            <button key={c.id} className="footer-link" onClick={() => onSelectCategory(c.id)}>
              {lang === 'ar' ? c.nameAr : c.nameFr}
            </button>
          ))}
        </div>
        <div>
          <h4>{lang === 'ar' ? 'تواصلي معنا' : 'Contact'}</h4>
          <a className="instagram-link" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><InstagramIcon size={16} /> @aridjcolletionplus</span>
          </a>
          <a className="facebook-link" href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><FacebookIcon size={16} /> Facebook</span>
          </a>
          {settings.whatsapp && (
            <a href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><WhatsAppIcon size={16} /> WhatsApp</span>
            </a>
          )}
          <button className="footer-link" onClick={() => navigate({ type: 'admin' })}>{tr(lang, 'admin')}</button>
          <p style={{ fontSize: 12.5, color: '#A99B86', lineHeight: 1.8, marginTop: 10 }}>
            {lang === 'ar'
              ? 'الدفع عند الاستلام • فتح الطلبية قبل الدفع • توصيل 69 ولاية'
              : 'Paiement à la livraison • Ouvrir avant de payer • 69 wilayas'}
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        © <span dir="ltr">{year}</span> Aridj Collection — {lang === 'ar' ? 'جميع الحقوق محفوظة' : 'Tous droits réservés'} 🌸
      </div>
    </footer>
  );
}
