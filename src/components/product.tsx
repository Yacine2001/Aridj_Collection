import React, { useMemo, useRef, useState } from 'react';
import type { Product, View } from '../types';
import { useStore, uid } from '../store';
import { tr } from '../i18n';
import { finalPrice } from '../data';
import { ProductCard } from './storefront';
import { CheckoutForm } from './cart';
import {
  BagIcon, CheckIcon, ChevronLeft, DiscountBadge, ExchangeIcon, HeartIcon,
  InteractiveStars, MinusIcon, PlusIcon, Price, ShieldIcon, Stars,
} from './ui';

function scrollToSlide(el: HTMLElement | null, idx: number) {
  if (!el) return;
  const w = el.clientWidth;
  const rtl = document.documentElement.dir === 'rtl';
  el.scrollTo({ left: rtl ? -idx * w : idx * w, behavior: 'smooth' });
}

export function ProductDetail({
  productId,
  initialColorId,
  navigate,
  onOpenProduct,
}: {
  productId: string;
  initialColorId?: string;
  navigate: (v: View) => void;
  onOpenProduct: (id: string, colorId?: string) => void;
}) {
  const store = useStore();
  const { lang, products, reviews, favorites, toggleFavorite, addToCart, addReview, showToast } = store;
  const product = products.find((p) => p.id === productId);

  const initColorIdx = Math.max(0, product?.colors.findIndex((c) => c.id === initialColorId) ?? 0);
  const [colorIdx, setColorIdx] = useState(initColorIdx);
  const [slideIdx, setSlideIdx] = useState(initColorIdx);
  const [size, setSize] = useState<string>(() => {
    if (!product) return '';
    return product.sizes.includes('M') ? 'M' : product.sizes[0];
  });
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  // Review form
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(0);
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState('');

  const prodReviews = useMemo(
    () => reviews.filter((r) => r.productId === productId).sort((a, b) => +new Date(b.date) - +new Date(a.date)),
    [reviews, productId],
  );
  const avg = prodReviews.length ? prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length : 0;
  const distribution = [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: prodReviews.filter((r) => r.rating === s).length }));

  if (!product) {
    return (
      <div className="empty-state">
        <p style={{ fontWeight: 700, color: 'var(--espresso)', marginBottom: 16 }}>{tr(lang, 'noResults')}</p>
        <button className="btn btn-dark" onClick={() => navigate({ type: 'home' })}>{tr(lang, 'startShopping')}</button>
      </div>
    );
  }

  const color = product.colors[colorIdx] ?? product.colors[0];
  const slides = [
    ...product.colors.map((c, i) => ({
      image: c.image, filter: c.filter, position: c.position, colorIndex: i,
      label: lang === 'ar' ? c.nameAr : c.nameFr,
    })),
    ...(product.images || []).map((img) => ({
      image: img, filter: undefined as string | undefined, position: undefined as string | undefined, colorIndex: -1, label: '',
    })),
  ];
  const isFav = favorites.includes(product.id);
  const out = product.stock === 'out';
  const related = products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);
  const cat = store.categories.find((c) => c.id === product.categoryId);

  const pickSlide = (idx: number) => {
    setSlideIdx(idx);
    const ci = slides[idx]?.colorIndex ?? -1;
    if (ci >= 0) setColorIdx(ci);
    scrollToSlide(trackRef.current, idx);
  };
  const pickColor = (idx: number) => {
    setColorIdx(idx);
    pickSlide(idx);
  };

  const handleAdd = () => {
    if (out) return;
    addToCart(product.id, color.id, size, qty);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1500);
    showToast(tr(lang, 'added'));
  };

  const submitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (revName.trim().length < 2 || revRating === 0 || revComment.trim().length < 3) {
      setRevError(tr(lang, 'required'));
      return;
    }
    addReview({
      id: uid('rev'),
      productId: product.id,
      name: revName.trim(),
      rating: revRating,
      comment: revComment.trim(),
      date: new Date().toISOString(),
      verified: false,
    });
    setRevName('');
    setRevRating(0);
    setRevComment('');
    setRevError('');
    showToast(lang === 'ar' ? 'شكراً! تم نشر رأيك 🌸' : 'Merci ! Votre avis est publié 🌸');
  };

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

  return (
    <>
      <div className="pdp">
        <button className="back-btn" onClick={() => navigate({ type: 'home' })}>
          <span className="flip-rtl" style={{ display: 'flex' }}><ChevronLeft size={19} /></span>
          {tr(lang, 'boutique')}
        </button>
        <div className="pdp-grid">
          {/* Gallery */}
          <div>
            <div className="pdp-gallery">
              <DiscountBadge discount={product.discount} />
              <button className={`fav-btn ${isFav ? 'faved' : ''}`} aria-label={tr(lang, 'favorites')} onClick={() => toggleFavorite(product.id)} style={{ width: 42, height: 42 }}>
                <HeartIcon size={21} filled={isFav} />
              </button>
              <div
                className="card-track"
                ref={trackRef}
                onScroll={(e) => {
                  const w = e.currentTarget.clientWidth || 1;
                  const i = Math.round(Math.abs(e.currentTarget.scrollLeft) / w);
                  if (slides[i]) {
                    setSlideIdx(i);
                    if (slides[i].colorIndex >= 0 && slides[i].colorIndex !== colorIdx) setColorIdx(slides[i].colorIndex);
                  }
                }}
              >
                {slides.map((s, i) => (
                  <div className="card-slide" key={`${s.image}-${i}`}>
                    <img src={s.image} alt={lang === 'ar' ? product.nameAr : product.nameFr} style={{ filter: s.filter, objectPosition: s.position ?? 'center top' }} />
                  </div>
                ))}
              </div>
              {slides.length > 1 && (
                <div className="card-dots">
                  {slides.map((s, i) => (
                    <span key={`${s.image}-${i}`} className={`card-dot ${i === slideIdx ? 'active' : ''}`} />
                  ))}
                </div>
              )}
            </div>
            {slides.length > 1 && (
              <div className="thumb-row no-scrollbar">
                {slides.map((s, i) => (
                  <button key={`${s.image}-${i}`} className={`thumb-btn ${i === slideIdx ? 'active' : ''}`} onClick={() => pickSlide(i)} aria-label={s.label}>
                    <img src={s.image} alt="" style={{ filter: s.filter }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            {cat && <span className="eyebrow" style={{ display: 'block', marginBottom: 8 }}>{lang === 'ar' ? cat.nameAr : cat.nameFr}</span>}
            <h1 className="pdp-title">{lang === 'ar' ? product.nameAr : product.nameFr}</h1>
            <div className="card-rating" style={{ marginTop: 10 }}>
              <Stars rating={avg || 5} size={16} />
              <span dir="ltr" style={{ fontWeight: 600, color: 'var(--espresso)' }}>{avg ? avg.toFixed(1) : '5.0'}</span>
              <span>({prodReviews.length} {tr(lang, 'reviews')})</span>
              <span className={`stock-pill ${product.stock}`} style={{ marginInlineStart: 6 }}>
                <span className="dot" />
                {product.stock === 'in' ? tr(lang, 'stockIn') : product.stock === 'low' ? tr(lang, 'stockLow') : tr(lang, 'outOfStock')}
              </span>
            </div>
            <div className="card-price-row" style={{ marginTop: 14 }}>
              <Price value={finalPrice(product)} style={{ fontSize: 28, fontWeight: 700, color: 'var(--espresso)' } as React.CSSProperties} className="serif" />
              {product.discount > 0 && <Price value={product.price} className="price-old" style={{ fontSize: 17 } as React.CSSProperties} />}
            </div>
            <p className="pdp-desc">{lang === 'ar' ? product.descAr : product.descFr}</p>

            <div style={{ marginTop: 22 }}>
              <span className="option-label">{tr(lang, 'color')} — <span style={{ color: 'var(--gold)' }}>{lang === 'ar' ? color?.nameAr : color?.nameFr}</span></span>
              <div className="swatch-row">
                {product.colors.map((c, i) => (
                  <button key={c.id} className={`swatch-btn pdp-swatch ${i === colorIdx ? 'active' : ''}`} onClick={() => pickColor(i)} aria-label={lang === 'ar' ? c.nameAr : c.nameFr}>
                    <span className="swatch-inner" style={{ background: c.hex, display: 'block' }} />
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 20 }}>
              <span className="option-label">{tr(lang, 'size')}</span>
              <div className="size-row">
                {product.sizes.map((s) => (
                  <button key={s} className={`size-pill ${size === s ? 'active' : ''}`} onClick={() => setSize(s)} dir="ltr">
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="exchange-note" style={{ marginTop: 20 }}>
              <ExchangeIcon size={18} /> {tr(lang, 'exchangeNote')}
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 20, flexWrap: 'wrap' }}>
              <span className="qty-stepper">
                <button aria-label="-" onClick={() => setQty(Math.max(1, qty - 1))}><MinusIcon size={16} /></button>
                <span className="qty-val" dir="ltr">{qty}</span>
                <button aria-label="+" onClick={() => setQty(qty + 1)}><PlusIcon size={16} /></button>
              </span>
              <button className={`btn ${justAdded ? 'btn-gold' : 'btn-dark'}`} style={{ flex: 1, minWidth: 170, padding: 13 }} onClick={handleAdd} disabled={out}>
                {justAdded ? <><CheckIcon size={17} /> {tr(lang, 'added')}</> : <><BagIcon size={17} /> {tr(lang, 'addToCart')}</>}
              </button>
              <button
                className={`icon-btn ${isFav ? 'faved' : ''}`}
                style={{ width: 48, height: 48, border: '1.5px solid var(--border-strong)', background: '#fff', color: isFav ? 'var(--gold)' : 'var(--espresso)' }}
                aria-label={tr(lang, 'favorites')}
                onClick={() => toggleFavorite(product.id)}
              >
                <HeartIcon size={21} filled={isFav} />
              </button>
            </div>

            <div id="pdp-checkout" style={{ marginTop: 26, scrollMarginTop: 100 }}>
              <CheckoutForm
                lines={[{ product, color, size, qty }]}
                onOrderCreated={(refs, waText) => navigate({ type: 'success', orderRefs: refs, whatsappText: waText })}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="reviews-section">
        <div className="section-head" style={{ paddingTop: 6, paddingBottom: 18 }}>
          <span className="eyebrow">{tr(lang, 'catalogEyebrow')}</span>
          <h2 style={{ fontSize: 30 }}>{tr(lang, 'reviews')}</h2>
        </div>

        <div className="rating-summary">
          <div style={{ textAlign: 'center' }}>
            <div className="rating-big" dir="ltr">{avg ? avg.toFixed(1) : '—'}</div>
            <Stars rating={avg || 0} size={16} />
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
              <span dir="ltr">{prodReviews.length}</span> {tr(lang, 'reviews')}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            {distribution.map((d) => (
              <div key={d.stars} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>
                <span dir="ltr" style={{ width: 22 }}>{d.stars}★</span>
                <span style={{ flex: 1, height: 7, background: 'var(--ivory-2)', borderRadius: 99, overflow: 'hidden', display: 'block' }}>
                  <span style={{ display: 'block', height: '100%', width: `${prodReviews.length ? (d.count / prodReviews.length) * 100 : 0}%`, background: 'var(--gold-2)', borderRadius: 99 }} />
                </span>
                <span dir="ltr" style={{ width: 18, textAlign: 'end' }}>{d.count}</span>
              </div>
            ))}
          </div>
        </div>

        {prodReviews.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--muted)', padding: '8px 0 18px' }}>{tr(lang, 'noReviews')}</p>
        )}
        {prodReviews.map((r) => (
          <article className="review-card" key={r.id}>
            <div className="review-head">
              <span className="avatar">{r.name.trim().charAt(0).toUpperCase()}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ color: 'var(--espresso)', fontSize: 14.5 }}>{r.name}</strong>
                  {r.verified && (
                    <span className="verified-badge"><ShieldIcon size={12} /> {tr(lang, 'verified')}</span>
                  )}
                </span>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>{fmtDate(r.date)}</span>
              </span>
              <Stars rating={r.rating} />
            </div>
            <p style={{ marginTop: 10, lineHeight: 1.8, fontSize: 14.5 }}>{r.comment}</p>
          </article>
        ))}

        <form className="form-card" onSubmit={submitReview} style={{ marginTop: 20 }}>
          <h3>{tr(lang, 'addReview')}</h3>
          <div className="field" style={{ marginTop: 14 }}>
            <label>{tr(lang, 'yourRating')} *</label>
            <InteractiveStars value={revRating} onChange={setRevRating} />
          </div>
          <div className="field">
            <label htmlFor="rev-name">{tr(lang, 'yourName')} *</label>
            <input id="rev-name" className="input" value={revName} onChange={(e) => setRevName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="rev-comment">{tr(lang, 'yourComment')} *</label>
            <textarea id="rev-comment" className="textarea" rows={3} value={revComment} onChange={(e) => setRevComment(e.target.value)} />
          </div>
          {revError && <span className="field-error" style={{ marginBottom: 10 }}>{revError}</span>}
          <button type="submit" className="btn btn-gold">{tr(lang, 'submitReview')}</button>
        </form>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section>
          <div className="section-head" style={{ paddingTop: 10 }}>
            <h2 style={{ fontSize: 28 }}>{lang === 'ar' ? 'قد يعجبك أيضاً' : 'Vous aimerez aussi'}</h2>
            <span className="script">{lang === 'ar' ? 'تشكيلات مشابهة' : 'Dans le même univers'}</span>
          </div>
          <div className="product-grid">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} onOpen={onOpenProduct} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky buy bar */}
      <div className="sticky-buy-bar">
        <div className="buy-bar-inner">
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, color: 'var(--espresso)', fontSize: 16, lineHeight: 1.2 }}>
              <Price value={finalPrice(product) * qty} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {lang === 'ar' ? color?.nameAr : color?.nameFr} • <span dir="ltr">{size}</span>
            </div>
          </div>
          <button
            className="btn btn-gold"
            style={{ flex: 1, padding: 13 }}
            disabled={out}
            onClick={() => document.getElementById('pdp-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            {out ? tr(lang, 'outOfStock') : tr(lang, 'orderNow')}
          </button>
        </div>
      </div>
      <div style={{ height: 76 }} aria-hidden="true" />
    </>
  );
}
