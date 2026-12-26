import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '../types';
import { useStore } from '../store';
import { tr } from '../i18n';
import { INSTAGRAM_URL, PALETTE, finalPrice, paletteOf } from '../data';
import {
  BagIcon, CheckIcon, ChevronLeft, ChevronRight, DiscountBadge, ExchangeIcon, EyeIcon,
  HeartIcon, InstagramIcon, PackageIcon, Price, SparkleIcon, Stars, TruckIcon,
} from './ui';

function scrollToSlide(el: HTMLElement | null, idx: number) {
  if (!el) return;
  const w = el.clientWidth;
  const rtl = document.documentElement.dir === 'rtl';
  el.scrollTo({ left: rtl ? -idx * w : idx * w, behavior: 'smooth' });
}
function slideIndexFromScroll(el: HTMLElement): number {
  const w = el.clientWidth || 1;
  return Math.min(20, Math.max(0, Math.round(Math.abs(el.scrollLeft) / w)));
}

/* ---------------- Hero slider ---------------- */
export function HeroSlider({ onShopNow }: { onShopNow: (categoryId: string) => void }) {
  const { banners, lang } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = banners.length ? banners : [];

  useEffect(() => {
    if (slides.length <= 1) return;
    const t = window.setInterval(() => {
      setIndex((prev) => {
        const next = (prev + 1) % slides.length;
        scrollToSlide(trackRef.current, next);
        return next;
      });
    }, 5500);
    return () => window.clearInterval(t);
  }, [slides.length]);

  if (!slides.length) return null;

  const goTo = (i: number) => {
    setIndex(i);
    scrollToSlide(trackRef.current, i);
  };
  const imgPosition = (image: string) =>
    image.includes('hero-noir') ? '26% 15%' : image.includes('hero-beige') ? '74% 15%' : 'center 18%';

  return (
    <section className="hero" aria-label="Aridj Collection">
      <div
        className="hero-track"
        ref={trackRef}
        onScroll={(e) => setIndex(slideIndexFromScroll(e.currentTarget))}
      >
        {slides.map((b) => (
          <div className="hero-slide" key={b.id}>
            <img src={b.image} alt={lang === 'ar' ? b.titleAr : b.titleFr} style={{ objectPosition: imgPosition(b.image) }} />
            <div className="hero-overlay">
              <div style={{ maxWidth: 620 }}>
                <h2 className="hero-title">{lang === 'ar' ? b.titleAr : b.titleFr}</h2>
                <p className="hero-sub">{lang === 'ar' ? b.subAr : b.subFr}</p>
                <button className="btn btn-gold hero-cta" onClick={() => onShopNow(b.categoryId || 'all')}>
                  {lang === 'ar' ? 'تسوقي الآن' : 'Découvrir'} →
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <div className="hero-arrows">
            <button className="hero-arrow" style={{ insetInlineStart: 16 }} aria-label="‹" onClick={() => goTo((index - 1 + slides.length) % slides.length)}>
              <span className="flip-rtl" style={{ display: 'flex' }}><ChevronLeft size={22} /></span>
            </button>
            <button className="hero-arrow" style={{ insetInlineEnd: 16 }} aria-label="›" onClick={() => goTo((index + 1) % slides.length)}>
              <span className="flip-rtl" style={{ display: 'flex' }}><ChevronRight size={22} /></span>
            </button>
          </div>
          <div className="hero-dots">
            {slides.map((b, i) => (
              <button key={b.id} className={`hero-dot ${i === index ? 'active' : ''}`} onClick={() => goTo(i)} aria-label={`${i + 1}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/* ---------------- Brand intro + trust badges ---------------- */
export function BrandIntro() {
  const { lang, settings } = useStore();
  const trustIcons = [SparkleIcon, TruckIcon, PackageIcon, ExchangeIcon];
  const defaultsFr = [tr('fr', 'trust1t'), tr('fr', 'trust2t'), tr('fr', 'trust3t'), tr('fr', 'trust4t')];
  const defaultsAr = [tr('ar', 'trust1t'), tr('ar', 'trust2t'), tr('ar', 'trust3t'), tr('ar', 'trust4t')];
  const titles = lang === 'ar' ? (settings.trustAr?.length ? settings.trustAr : defaultsAr) : (settings.trustFr?.length ? settings.trustFr : defaultsFr);
  const subs = [tr(lang, 'trust1s'), tr(lang, 'trust2s'), tr(lang, 'trust3s'), tr(lang, 'trust4s')];

  return (
    <section>
      <div className="brand-intro">
        <h1 className="brand-headline-ar" dir="rtl" lang="ar">حجابات وعبايات نسائية 🌸</h1>
        <p className="brand-tagline">{lang === 'ar' ? settings.taglineAr : settings.taglineFr}</p>
        <div className="gold-divider"><span className="diamond" /></div>
      </div>
      <div className="trust-grid">
        {titles.slice(0, 4).map((title, i) => {
          const Icon = trustIcons[i] ?? SparkleIcon;
          return (
            <div className="trust-item" key={i}>
              <span className="trust-icon"><Icon size={22} /></span>
              <span>
                <span className="trust-title" style={{ display: 'block' }}>{title}</span>
                <span className="trust-sub" style={{ display: 'block' }}>{subs[i]}</span>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- Categories ---------------- */
export function CategoriesSection({ onSelect }: { onSelect: (id: string) => void }) {
  const { lang, categories } = useStore();
  return (
    <section>
      <div className="section-head">
        <span className="eyebrow">{tr(lang, 'catalogEyebrow')}</span>
        <h2>{tr(lang, 'categoriesTitle')}</h2>
        <span className="script">{tr(lang, 'categoriesScript')}</span>
      </div>
      <div className="cat-scroll no-scrollbar">
        {categories.map((c) => (
          <button key={c.id} className="cat-card" onClick={() => onSelect(c.id)}>
            <img src={c.image} alt={lang === 'ar' ? c.nameAr : c.nameFr} loading="lazy" />
            <span className="cat-card-label">
              {lang === 'ar' ? c.nameAr : c.nameFr}
              <small dir="ltr">@aridjcolletionplus</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Product card ---------------- */
export function ProductCard({
  product,
  activeColorKey,
  onOpen,
  index = 0,
}: {
  product: Product;
  activeColorKey?: string | null;
  onOpen: (id: string, colorId?: string) => void;
  index?: number;
}) {
  const store = useStore();
  const { lang, favorites, toggleFavorite, addToCart, showToast, reviews } = store;
  const initialIdx = Math.max(0, product.colors.findIndex((c) => c.colorKey === activeColorKey));
  const [colorIdx, setColorIdx] = useState(initialIdx);
  const [justAdded, setJustAdded] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const color = product.colors[colorIdx] ?? product.colors[0];
  const isFav = favorites.includes(product.id);
  const cat = store.categories.find((c) => c.id === product.categoryId);
  const prodReviews = reviews.filter((r) => r.productId === product.id);
  const avg = prodReviews.length ? prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length : 5;
  const out = product.stock === 'out';

  const pickColor = (idx: number) => {
    setColorIdx(idx);
    scrollToSlide(trackRef.current, idx);
  };

  const handleAdd = () => {
    if (out) return;
    const size = product.sizes.includes('M') ? 'M' : product.sizes[0];
    addToCart(product.id, color.id, size, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
    showToast(tr(lang, 'added'));
  };

  return (
    <article className="product-card" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
      <div className="card-gallery">
        <DiscountBadge discount={product.discount} />
        <button
          className={`fav-btn ${isFav ? 'faved' : ''}`}
          aria-label={tr(lang, 'favorites')}
          onClick={() => toggleFavorite(product.id)}
        >
          <HeartIcon size={19} filled={isFav} />
        </button>
        {product.isNew && <span className="new-badge">{lang === 'ar' ? 'جديد' : 'Nouveau'}</span>}
        <div
          className="card-track"
          ref={trackRef}
          onScroll={(e) => {
            const i = slideIndexFromScroll(e.currentTarget);
            if (i !== colorIdx && product.colors[i]) setColorIdx(i);
          }}
        >
          {product.colors.map((c) => (
            <div className="card-slide" key={c.id} onClick={() => onOpen(product.id, c.id)}>
              <img
                src={c.image}
                alt={lang === 'ar' ? product.nameAr : product.nameFr}
                loading="lazy"
                style={{ filter: c.filter, objectPosition: c.position ?? 'center top' }}
              />
            </div>
          ))}
        </div>
        {out && <div className="stock-out-overlay"><span>{tr(lang, 'outOfStock')}</span></div>}
        {product.colors.length > 1 && (
          <div className="card-dots">
            {product.colors.map((c, i) => (
              <span key={c.id} className={`card-dot ${i === colorIdx ? 'active' : ''}`} />
            ))}
          </div>
        )}
      </div>

      <div className="card-info">
        {cat && <span className="card-cat">{lang === 'ar' ? cat.nameAr : cat.nameFr}</span>}
        <h3 className="card-title" onClick={() => onOpen(product.id, color?.id)}>
          {lang === 'ar' ? product.nameAr : product.nameFr}
        </h3>
        <div className="card-rating">
          <Stars rating={avg} />
          <span dir="ltr">({prodReviews.length})</span>
        </div>
        <div className="card-price-row">
          <Price value={finalPrice(product)} className="price-now" />
          {product.discount > 0 && <Price value={product.price} className="price-old" />}
        </div>

        <div className="swatch-row">
          {product.colors.map((c, i) => (
            <button
              key={c.id}
              className={`swatch-btn ${i === colorIdx ? 'active' : ''}`}
              onClick={() => pickColor(i)}
              aria-label={lang === 'ar' ? c.nameAr : c.nameFr}
              title={lang === 'ar' ? c.nameAr : c.nameFr}
            >
              <span className="swatch-inner" style={{ background: c.hex, display: 'block' }} />
            </button>
          ))}
          {color && <span className="swatch-color-name">{lang === 'ar' ? color.nameAr : color.nameFr}</span>}
        </div>

        <div className="card-actions">
          <button className={`btn ${justAdded ? 'btn-gold' : 'btn-dark'} card-add-btn`} onClick={handleAdd} disabled={out}>
            {justAdded ? <><CheckIcon size={16} /> {tr(lang, 'added')}</> : <><BagIcon size={16} /> {tr(lang, 'addToCart')}</>}
          </button>
          <button className="card-eye-btn" aria-label={tr(lang, 'discover')} onClick={() => onOpen(product.id, color?.id)}>
            <EyeIcon size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

/* ---------------- Home page ---------------- */
export function HomePage({
  selectedCategory,
  onCategoryChange,
  onOpenProduct,
}: {
  selectedCategory: string;
  onCategoryChange: (id: string) => void;
  onOpenProduct: (id: string, colorId?: string) => void;
}) {
  const { lang, products, categories } = useStore();
  const [activeColor, setActiveColor] = useState<string | null>(null);

  const shopNow = (categoryId: string) => {
    onCategoryChange(categoryId);
    document.getElementById('boutique')?.scrollIntoView({ behavior: 'smooth' });
  };

  const colorFilteredBase = selectedCategory === 'all' ? products : products.filter((p) => p.categoryId === selectedCategory);
  const presentColorKeys = useMemo(
    () => PALETTE.filter((pal) => colorFilteredBase.some((p) => p.colors.some((c) => c.colorKey === pal.key))).map((p) => p.key),
    [colorFilteredBase],
  );
  const visible = activeColor ? colorFilteredBase.filter((p) => p.colors.some((c) => c.colorKey === activeColor)) : colorFilteredBase;

  return (
    <>
      <HeroSlider onShopNow={shopNow} />
      <BrandIntro />
      <CategoriesSection onSelect={shopNow} />

      <section id="boutique">
        <div className="section-head">
          <span className="eyebrow">{tr(lang, 'catalogEyebrow')}</span>
          <h2>{tr(lang, 'catalogTitle')}</h2>
          <span className="script">{tr(lang, 'catalogScript')}</span>
        </div>

        <div className="filters">
          <div className="filter-row no-scrollbar" role="group" aria-label={tr(lang, 'filterCategory')}>
            <button className={`filter-pill ${selectedCategory === 'all' ? 'active' : ''}`} onClick={() => onCategoryChange('all')}>
              {tr(lang, 'all')}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                className={`filter-pill ${selectedCategory === c.id ? 'active' : ''}`}
                onClick={() => onCategoryChange(c.id)}
              >
                {lang === 'ar' ? c.nameAr : c.nameFr}
              </button>
            ))}
          </div>
          <div className="filter-row no-scrollbar" role="group" aria-label={tr(lang, 'filterColor')}>
            <span className="filter-label">{tr(lang, 'filterColor')}</span>
            {presentColorKeys.map((key) => {
              const pal = paletteOf(key);
              return (
                <button
                  key={key}
                  className={`color-chip ${activeColor === key ? 'active' : ''}`}
                  onClick={() => setActiveColor(activeColor === key ? null : key)}
                >
                  <span className="swatch-dot" style={{ background: pal.hex }} />
                  {lang === 'ar' ? pal.ar : pal.fr}
                </button>
              );
            })}
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--muted)', paddingInlineStart: 4 }}>
            <span dir="ltr">{visible.length}</span> {lang === 'ar' ? 'منتج' : 'produit(s)'}
            {activeColor && <> — {lang === 'ar' ? paletteOf(activeColor).ar : paletteOf(activeColor).fr}</>}
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><BagIcon size={48} /></div>
            <p style={{ fontWeight: 600, color: 'var(--espresso)', marginBottom: 6 }}>{tr(lang, 'noResults')}</p>
            <button className="btn btn-outline btn-sm" onClick={() => { setActiveColor(null); onCategoryChange('all'); }}>
              {tr(lang, 'all')}
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {visible.map((p, i) => (
              <ProductCard key={`${p.id}-${activeColor ?? 'all'}`} product={p} activeColorKey={activeColor} onOpen={onOpenProduct} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* Instagram strip */}
      <section className="insta-strip">
        <div className="script" style={{ fontSize: 34 }}>{lang === 'ar' ? 'تابعينا على إنستغرام' : 'Suivez-nous sur Instagram'}</div>
        <p style={{ color: 'var(--muted)', margin: '8px 0 16px', fontSize: 14 }}>
          {lang === 'ar' ? 'آخر الموديلات والعروض الحصرية كل يوم 🌸' : 'Nos nouveautés et offres exclusives chaque jour 🌸'}
        </p>
        <a className="btn btn-gold instagram-link" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
          <InstagramIcon size={18} /> <span dir="ltr">@aridjcolletionplus</span>
        </a>
      </section>
    </>
  );
}

/* ---------------- Favorites page ---------------- */
export function FavoritesPage({ onOpenProduct }: { onOpenProduct: (id: string, colorId?: string) => void }) {
  const { lang, products, favorites } = useStore();
  const favProducts = products.filter((p) => favorites.includes(p.id));
  return (
    <div>
      <div className="section-head">
        <span className="eyebrow">{tr(lang, 'catalogEyebrow')}</span>
        <h2>{tr(lang, 'favorites')}</h2>
        <span className="script">{lang === 'ar' ? 'قطعك المفضلة' : 'Vos coups de cœur'}</span>
      </div>
      {favProducts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><HeartIcon size={54} /></div>
          <p style={{ fontWeight: 700, color: 'var(--espresso)', fontSize: 17, marginBottom: 6 }}>{tr(lang, 'emptyFav')}</p>
          <p style={{ marginBottom: 18 }}>{tr(lang, 'emptyFavSub')}</p>
        </div>
      ) : (
        <div className="product-grid">
          {favProducts.map((p, i) => (
            <ProductCard key={p.id} product={p} onOpen={onOpenProduct} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
