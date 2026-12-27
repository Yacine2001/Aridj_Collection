import React, { useEffect, useMemo, useState } from 'react';
import type { ColorVariant, DeliveryType, Order, Product, View } from '../types';
import { useStore, uid, useWilayaGeo } from '../store';
import { tr } from '../i18n';
import { WILAYAS, deliveryFee, finalPrice, pad2, wilayaName } from '../data';
import {
  BagIcon, BoxHomeIcon, BuildingIcon, CheckIcon, ExchangeIcon, MinusIcon, PhoneIcon,
  PlusIcon, Price, TrashIcon, WhatsAppIcon,
} from './ui';

export interface CheckoutLine {
  product: Product;
  color: ColorVariant;
  size: string;
  qty: number;
}

export function validPhone(phone: string): boolean {
  const clean = phone.replace(/[\s-]/g, '');
  return /^(\+213|0)(5|6|7)\d{8}$/.test(clean);
}

/* ---------------- COD Checkout form ---------------- */
export function CheckoutForm({
  lines,
  onOrderCreated,
}: {
  lines: CheckoutLine[];
  onOrderCreated: (refs: string[], whatsappText: string) => void;
}) {
  const store = useStore();
  const { lang, orders, setOrders, settings } = store;
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilayaCode, setWilayaCode] = useState<number>(0);
  const [commune, setCommune] = useState('');
  const [delivery, setDelivery] = useState<DeliveryType>('home');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string; wilaya?: string; commune?: string }>({});
  const [sending, setSending] = useState(false);

  const subtotal = lines.reduce((s, l) => s + finalPrice(l.product) * l.qty, 0);
  // Fees come from shipping_rates (synced from Packers DZ in API mode).
  const rate = store.shippingRates.find((r) => r.wilayaCode === wilayaCode);
  const homeFee = rate ? rate.homeFeeDzd : deliveryFee(wilayaCode || 16, 'home');
  const deskFee = rate ? rate.stopdeskFeeDzd : deliveryFee(wilayaCode || 16, 'desk');
  const deskUnavailable = wilayaCode > 0 && !!rate && rate.stopdeskFeeDzd <= 0;
  const fee = wilayaCode ? (delivery === 'home' ? homeFee : deskFee) : 0;

  // Synced Packers DZ geography: communes/desks for the selected wilaya (from D1)
  const { communes, desks, geoLoaded } = useWilayaGeo(wilayaCode);
  const deskCommunes = communes.filter((c) => c.hasStopDesk);
  const noDeskCoverage = wilayaCode > 0 && geoLoaded && desks.length === 0 && deskCommunes.length === 0;
  const [deskKey, setDeskKey] = useState('');
  useEffect(() => { store.refreshShippingRates(); }, []); // fresh synced rates on mount
  useEffect(() => { setCommune(''); setDeskKey(''); }, [wilayaCode]);
  useEffect(() => { if (noDeskCoverage && delivery === 'desk') setDelivery('home'); }, [noDeskCoverage, delivery]);
  const wilayaOptions = store.apiMode && store.shippingRates.length
    ? [...store.shippingRates].sort((a, b) => a.wilayaCode - b.wilayaCode).map((r) => ({
        code: r.wilayaCode,
        fr: r.wilayaNameFr || wilayaName(r.wilayaCode, 'fr'),
        ar: r.wilayaNameAr || wilayaName(r.wilayaCode, 'ar'),
      }))
    : WILAYAS.map((w) => ({ code: w.code, fr: w.fr, ar: w.ar }));
  const total = subtotal + fee;

  const buildWaText = (ref: string, orderTotal: number, summary: string) =>
    encodeURIComponent(
      lang === 'ar'
        ? `سلام، أنا ${name.trim()} 🌸\nأود تأكيد طلبي ${ref}:\n${summary}\nالمجموع: ${orderTotal} DA (الدفع عند الاستلام)\nالولاية: ${wilayaName(wilayaCode, 'ar')} — ${commune.trim()}\nالتوصيل: ${delivery === 'home' ? 'للمنزل' : 'Stop Desk'}${notes ? `\nملاحظات: ${notes}` : ''}`
        : `Bonjour, je suis ${name.trim()} 🌸\nJe confirme ma commande ${ref} :\n${summary}\nTotal : ${orderTotal} DA (paiement à la livraison)\nWilaya : ${wilayaName(wilayaCode, 'fr')} — ${commune.trim()}\nLivraison : ${delivery === 'home' ? 'à domicile' : 'Stop Desk'}${notes ? `\nNotes : ${notes}` : ''}`,
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (name.trim().length < 3) errs.name = tr(lang, 'required');
    if (!validPhone(phone)) errs.phone = tr(lang, 'invalidPhone');
    if (!wilayaCode) errs.wilaya = tr(lang, 'required');
    if (commune.trim().length < 2) errs.commune = tr(lang, 'required');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const itemsSummary = lines
      .map((l) => `${lang === 'ar' ? l.product.nameAr : l.product.nameFr} ×${l.qty}`)
      .join(' + ');

    const finalNotes = [notes.trim(), delivery === 'desk' && deskKey ? `Stop Desk: ${deskKey.replace('|', ' — ')}` : ''].filter(Boolean).join('\n');

    // Cloudflare Worker API mode: the server re-prices from D1 + shipping_rates.
    if (store.apiMode) {
      setSending(true);
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: { name: name.trim(), phone: phone.replace(/[\s-]/g, '') },
          wilayaCode,
          commune: commune.trim(),
          notes: finalNotes,
          delivery,
          items: lines.map((l) => ({ productId: l.product.id, colorId: l.color.id, size: l.size, qty: l.qty })),
        }),
      })
        .then(async (r) => {
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || 'order failed');
          return d;
        })
        .then((d) => {
          const ref = d.order?.ref || d.orderCode;
          const serverTotal = d.order?.total ?? d.total ?? total;
          onOrderCreated([ref], buildWaText(ref, serverTotal, itemsSummary));
        })
        .catch(() => {
          setSending(false);
          store.showToast(lang === 'ar' ? 'تعذر إرسال الطلب، حاولي مجدداً' : 'Échec de l\u2019envoi de la commande, réessayez');
        });
      return;
    }

    // Offline/demo mode (localStorage catalogue)
    setSending(true);
    window.setTimeout(() => {
      const ref = `AR-${String(Date.now()).slice(-6)}`;
      const order: Order = {
        id: uid('ord'),
        ref,
        customer: name.trim(),
        phone: phone.replace(/[\s-]/g, ''),
        wilayaCode,
        commune: commune.trim(),
        delivery,
        itemsSummary,
        colorLabel: lines.map((l) => `${l.color.nameFr} / ${l.color.nameAr}`).join(', '),
        sizeLabel: lines.map((l) => l.size).join(', '),
        qty: lines.reduce((s, l) => s + l.qty, 0),
        total,
        status: 'pending',
        date: new Date().toISOString(),
      };
      setOrders([order, ...orders]);
      onOrderCreated([ref], buildWaText(ref, total, itemsSummary));
    }, 650);
  };

  return (
    <form className="form-card" onSubmit={submit} noValidate>
      <h3>{tr(lang, 'codTitle')}</h3>
      <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.6 }}>{tr(lang, 'codSub')}</p>

      <div className="field">
        <label htmlFor="co-name">{tr(lang, 'fullName')} *</label>
        <input id="co-name" className={`input ${errors.name ? 'error' : ''}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex : Amira Benali" autoComplete="name" />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </div>

      <div className="field">
        <label htmlFor="co-phone">{tr(lang, 'phone')} *</label>
        <input id="co-phone" className={`input ${errors.phone ? 'error' : ''}`} dir="ltr" style={{ textAlign: 'start' }} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0550 12 34 56" inputMode="tel" autoComplete="tel" />
        {errors.phone ? <span className="field-error">{errors.phone}</span> : <span className="field-hint">05 / 06 / 07 — 10 chiffres</span>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="field">
          <label htmlFor="co-wilaya">{tr(lang, 'wilaya')} *</label>
          <select id="co-wilaya" className={`select ${errors.wilaya ? 'error' : ''}`} value={wilayaCode || ''} onChange={(e) => {
            const code = Number(e.target.value);
            setWilayaCode(code);
            const r = store.shippingRates.find((x) => x.wilayaCode === code);
            if (r && r.stopdeskFeeDzd <= 0 && delivery === 'desk') setDelivery('home');
          }}>
            <option value="" disabled>{tr(lang, 'selectWilaya')}</option>
            {wilayaOptions.map((w) => (
              <option key={w.code} value={w.code}>
                {pad2(w.code)} — {lang === 'ar' ? w.ar : w.fr}
              </option>
            ))}
          </select>
          {errors.wilaya && <span className="field-error">{errors.wilaya}</span>}
        </div>
        <div className="field">
          <label htmlFor="co-commune">{tr(lang, 'commune')} *</label>
          {communes.length > 0 ? (
            <select id="co-commune" className={`select ${errors.commune ? 'error' : ''}`} value={commune} onChange={(e) => setCommune(e.target.value)}>
              <option value="" disabled>{tr(lang, 'selectCommune')}</option>
              {(delivery === 'desk' ? deskCommunes : communes).map((c) => (
                <option key={`${c.wilayaCode}-${c.name}`} value={c.name}>{c.name}</option>
              ))}
            </select>
          ) : (
            <input id="co-commune" className={`input ${errors.commune ? 'error' : ''}`} value={commune} onChange={(e) => setCommune(e.target.value)} placeholder={lang === 'ar' ? 'البلدية' : 'Commune'} />
          )}
          {errors.commune && <span className="field-error">{errors.commune}</span>}
        </div>
      </div>

      <div className="field">
        <label>{tr(lang, 'deliveryType')} *</label>
        <div className="delivery-options">
          <button type="button" className={`delivery-opt ${delivery === 'home' ? 'active' : ''}`} onClick={() => setDelivery('home')}>
            <span className="opt-icon"><BoxHomeIcon size={22} /></span>
            <span className="opt-title">{tr(lang, 'home')}</span>
            <span className="opt-fee">{wilayaCode ? <Price value={homeFee} /> : '— DA'}</span>
          </button>
          <button type="button" className={`delivery-opt ${delivery === 'desk' ? 'active' : ''}`} disabled={deskUnavailable} style={deskUnavailable ? { opacity: 0.55, cursor: 'not-allowed' } : undefined} onClick={() => {
                setDelivery('desk');
                if (communes.length && commune && !deskCommunes.some((c) => c.name === commune)) { setCommune(''); setDeskKey(''); }
              }}>
            <span className="opt-icon"><BuildingIcon size={22} /></span>
            <span className="opt-title">{tr(lang, 'desk')}</span>
            <span className="opt-fee">{wilayaCode ? (deskUnavailable ? tr(lang, 'deskUnavailable') : <Price value={deskFee} />) : '— DA'}</span>
          </button>
        </div>
      </div>

      {delivery === 'desk' && desks.length > 0 && (
        <div className="field">
          <label htmlFor="co-desk">{tr(lang, 'selectDesk')} *</label>
          <select id="co-desk" className="select" value={deskKey} onChange={(e) => {
            const key = e.target.value;
            setDeskKey(key);
            const d = desks.find((x) => `${x.name}|${x.commune}` === key);
            if (d) setCommune(d.commune || d.name);
          }}>
            <option value="" disabled>{tr(lang, 'selectDesk')}</option>
            {desks.map((d) => (
              <option key={`${d.name}|${d.commune}`} value={`${d.name}|${d.commune}`}>
                {d.name}{d.commune ? ` — ${d.commune}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}
      {noDeskCoverage && <div className="desk-warning">{tr(lang, 'noStopDeskInWilaya')}</div>}

      <div className="field">
        <label htmlFor="co-notes">{tr(lang, 'addressNotes')}</label>
        <textarea id="co-notes" className="textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 6, marginTop: 4 }}>
        <div className="summary-row">
          <span>{tr(lang, 'subtotal')} ({lines.reduce((s, l) => s + l.qty, 0)})</span>
          <Price value={subtotal} />
        </div>
        <div className="summary-row">
          <span>{tr(lang, 'deliveryFee')}</span>
          <Price value={fee} />
        </div>
        <div className="summary-row total">
          <span>{tr(lang, 'total')}</span>
          <Price value={total} />
        </div>
      </div>

      <button type="submit" className="btn btn-gold btn-block" disabled={sending} style={{ marginTop: 14, padding: 15 }}>
        <PhoneIcon size={18} /> {sending ? '…' : tr(lang, 'confirmOrder')}
      </button>
      <p style={{ display: 'flex', alignItems: 'center', gap: 7, justifyContent: 'center', fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>
        <ExchangeIcon size={15} /> {tr(lang, 'exchangeNote')}
      </p>
      {settings.whatsapp && (
        <p style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
          WhatsApp : <span dir="ltr">+{settings.whatsapp}</span>
        </p>
      )}
    </form>
  );
}

/* ---------------- Cart page ---------------- */
export function CartPage({
  navigate,
  onOpenProduct,
}: {
  navigate: (v: View) => void;
  onOpenProduct: (id: string, colorId?: string) => void;
}) {
  const store = useStore();
  const { lang, cart, products, updateQty, removeFromCart, clearCart } = store;

  const lines: CheckoutLine[] = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          const color = product.colors.find((c) => c.id === item.colorId) ?? product.colors[0];
          return { product, color, size: item.size, qty: item.qty };
        })
        .filter(Boolean) as CheckoutLine[],
    [cart, products],
  );

  if (!lines.length) {
    return (
      <div>
        <div className="section-head">
          <span className="eyebrow">{tr(lang, 'catalogEyebrow')}</span>
          <h2>{tr(lang, 'yourCart')}</h2>
        </div>
        <div className="empty-state">
          <div className="empty-icon"><BagIcon size={54} /></div>
          <p style={{ fontWeight: 700, color: 'var(--espresso)', fontSize: 17, marginBottom: 6 }}>{tr(lang, 'emptyCart')}</p>
          <p style={{ marginBottom: 18 }}>{tr(lang, 'emptyCartSub')}</p>
          <button className="btn btn-dark" onClick={() => navigate({ type: 'home' })}>{tr(lang, 'startShopping')}</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="section-head" style={{ paddingBottom: 10 }}>
        <span className="eyebrow">{tr(lang, 'catalogEyebrow')}</span>
        <h2>{tr(lang, 'yourCart')}</h2>
        <span className="script">{lang === 'ar' ? 'طلباتك جاهزة' : 'Presque à vous 🌸'}</span>
      </div>
      <div className="cart-layout">
        <div>
          {cart.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            if (!product) return null;
            const color = product.colors.find((c) => c.id === item.colorId) ?? product.colors[0];
            return (
              <div className="cart-item" key={item.key}>
                <img src={color?.image} alt="" style={{ filter: color?.filter }} onClick={() => onOpenProduct(product.id, color?.id)} />
                <div className="cart-item-meta">
                  <span className="cart-item-title" onClick={() => onOpenProduct(product.id, color?.id)} style={{ cursor: 'pointer' }}>
                    {lang === 'ar' ? product.nameAr : product.nameFr}
                  </span>
                  <span className="cart-item-sub">
                    <span className="mini-swatch" style={{ background: color?.hex }} />
                    {lang === 'ar' ? color?.nameAr : color?.nameFr} • {tr(lang, 'size')} : <span dir="ltr">{item.size}</span>
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
                    <span className="qty-stepper">
                      <button aria-label="-" onClick={() => updateQty(item.key, -1)}><MinusIcon size={15} /></button>
                      <span className="qty-val" dir="ltr">{item.qty}</span>
                      <button aria-label="+" onClick={() => updateQty(item.key, 1)}><PlusIcon size={15} /></button>
                    </span>
                    <Price value={finalPrice(product) * item.qty} style={{ fontWeight: 700, color: 'var(--espresso)', fontSize: 15.5 } as React.CSSProperties} />
                  </span>
                </div>
                <button className="icon-btn danger" style={{ width: 36, height: 36, flex: 'none' }} aria-label={tr(lang, 'remove')} onClick={() => removeFromCart(item.key)}>
                  <TrashIcon size={18} />
                </button>
              </div>
            );
          })}
          <button className="btn btn-outline btn-sm" onClick={() => { clearCart(); store.showToast(tr(lang, 'clearCart')); }}>
            <TrashIcon size={15} /> {tr(lang, 'clearCart')}
          </button>
        </div>
        <CheckoutForm
          lines={lines}
          onOrderCreated={(refs, waText) => {
            clearCart();
            navigate({ type: 'success', orderRefs: refs, whatsappText: waText });
          }}
        />
      </div>
    </div>
  );
}

/* ---------------- Success page ---------------- */
export function SuccessPage({ view, navigate }: { view: Extract<View, { type: 'success' }>; navigate: (v: View) => void }) {
  const { lang, settings } = useStore();
  const waNumber = (settings.whatsapp || '').replace(/[^0-9]/g, '');
  return (
    <div className="success-wrap">
      <div className="success-icon"><CheckIcon size={44} strokeWidth={2.4} /></div>
      <h2 style={{ fontSize: 30, marginBottom: 10 }}>{tr(lang, 'orderSuccessTitle')}</h2>
      <p style={{ color: 'var(--muted)', lineHeight: 1.8, maxWidth: 440, margin: '0 auto' }}>{tr(lang, 'orderSuccessSub')}</p>
      <div style={{ marginTop: 18 }}>
        {view.orderRefs.map((ref) => (
          <span key={ref} className="ref-chip">
            {tr(lang, 'orderRef')} : <span dir="ltr">{ref}</span>
          </span>
        ))}
      </div>
      <p style={{ display: 'flex', alignItems: 'center', gap: 7, justifyContent: 'center', fontSize: 13, color: 'var(--muted)', marginTop: 14 }}>
        <ExchangeIcon size={15} /> {tr(lang, 'exchangeNote')}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 26, maxWidth: 380, marginInline: 'auto' }}>
        {waNumber && (
          <a className="btn btn-gold" href={`https://wa.me/${waNumber}?text=${view.whatsappText}`} target="_blank" rel="noreferrer" style={{ padding: 15 }}>
            <WhatsAppIcon size={19} /> {tr(lang, 'whatsappConfirm')}
          </a>
        )}
        <button className="btn btn-dark" style={{ padding: 15 }} onClick={() => navigate({ type: 'home' })}>
          {tr(lang, 'continueShopping')}
        </button>
      </div>
    </div>
  );
}
