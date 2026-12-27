import React, { useEffect, useMemo, useState } from 'react';
import type { Banner, Category, ColorVariant, Order, OrderStatus, Product, View } from '../types';
import { useStore, uid } from '../store';
import { tr } from '../i18n';
import { PALETTE, finalPrice, pad2, paletteOf, wilayaName } from '../data';
import {
  BagIcon, BoxHomeIcon, BuildingIcon, CashIcon, ChartIcon, CheckIcon, ChevronLeft, ChevronRight,
  DownloadIcon, GearIcon, GridIcon, LogoutIcon, PackageIcon, PlusIcon, Price, SparkleIcon, TruckIcon,
  TrashIcon, XIcon,
} from './ui';

const IMAGE_LIBRARY = [
  '/images/p-abaya-noir.jpg', '/images/hero-noir.jpg', '/images/p-abaya-beige.jpg',
  '/images/hero-beige.jpg', '/images/p-kimono-emeraude.jpg', '/images/p-abaya-bordeaux.jpg',
  '/images/p-kimono-rose.jpg', '/images/p-hijab-soie.jpg', '/images/p-abaya-ivoire.jpg',
  '/images/p-accessoires.jpg',
];

/* ---------------- Helpers ---------------- */
function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function endOfDay(d: Date) { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; }

type Preset = 'today' | 'yesterday' | 'last7' | 'month' | 'custom';
function presetRange(preset: Exclude<Preset, 'custom'>): [Date, Date] {
  const now = new Date();
  if (preset === 'today') return [startOfDay(now), endOfDay(now)];
  if (preset === 'yesterday') {
    const y = new Date(now); y.setDate(y.getDate() - 1);
    return [startOfDay(y), endOfDay(y)];
  }
  if (preset === 'last7') {
    const s = new Date(now); s.setDate(s.getDate() - 6);
    return [startOfDay(s), endOfDay(now)];
  }
  return [new Date(now.getFullYear(), now.getMonth(), 1), endOfDay(now)];
}
function previousRange(start: Date, end: Date): [Date, Date] {
  const dur = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime() - 1);
  return [new Date(prevEnd.getTime() - dur), prevEnd];
}
function pctChange(cur: number, prev: number): number {
  if (prev === 0) return cur > 0 ? 100 : 0;
  return ((cur - prev) / prev) * 100;
}
function GrowthBadge({ value }: { value: number }) {
  const cls = value > 0.05 ? 'up' : value < -0.05 ? 'down' : 'flat';
  const arrow = value > 0.05 ? '▲' : value < -0.05 ? '▼' : '◆';
  const sign = value > 0 ? '+' : '';
  return (
    <span dir="ltr" className={`kpi-growth ${cls}`}>
      {arrow} {sign}{value.toFixed(1)}%
    </span>
  );
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function ImageUploadButton({ onImage }: { onImage: (dataUrl: string) => void }) {
  const { lang, apiMode, apiUpload } = useStore();
  const [busy, setBusy] = useState(false);
  return (
    <label className="upload-btn">
      {busy ? '…' : `⬆ ${tr(lang, 'uploadImage')}`}
      <input
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          try {
            if (apiMode) {
              const url = await apiUpload(f);
              if (url) { onImage(url); return; }
            }
            onImage(await readFileAsDataURL(f));
          } finally { setBusy(false); }
        }}
      />
    </label>
  );
}

function ConfirmModal({ title, text, onCancel, onConfirm }: { title: string; text: string; onCancel: () => void; onConfirm: () => void }) {
  const { lang } = useStore();
  return (
    <div className="modal-bg" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{text}</p>
        <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'center' }}>
          <button className="btn btn-light" onClick={onCancel}>{tr(lang, 'cancel')}</button>
          <button className="btn" style={{ background: 'var(--danger)', color: '#fff' }} onClick={onConfirm}>{tr(lang, 'delete')}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Chrono filter bar ---------------- */
function ChronoBar({
  preset, setPreset, from, setFrom, to, setTo,
}: {
  preset: Preset; setPreset: (p: Preset) => void;
  from: string; setFrom: (v: string) => void;
  to: string; setTo: (v: string) => void;
}) {
  const { lang } = useStore();
  const pills: { key: Preset; label: string }[] = [
    { key: 'today', label: tr(lang, 'today') },
    { key: 'yesterday', label: tr(lang, 'yesterday') },
    { key: 'last7', label: tr(lang, 'last7') },
    { key: 'month', label: tr(lang, 'thisMonth') },
    { key: 'custom', label: tr(lang, 'custom') },
  ];
  return (
    <div className="chrono-bar">
      {pills.map((p) => (
        <button key={p.key} className={`chrono-pill ${preset === p.key ? 'active' : ''}`} onClick={() => setPreset(p.key)}>
          {p.label}
        </button>
      ))}
      {preset === 'custom' && (
        <div className="custom-range">
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>{tr(lang, 'from')}</label>
          <input type="date" dir="ltr" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>{tr(lang, 'to')}</label>
          <input type="date" dir="ltr" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </div>
      )}
    </div>
  );
}

/* ---------------- Orders table + CSV ---------------- */
function OrdersTable({ orders, onDeleteRequest, onStatusChange, showCourier = false, onDispatch, onPrintLabel, onRefreshStatus }: {
  orders: Order[];
  onDeleteRequest: (o: Order) => void;
  onStatusChange?: (o: Order, s: OrderStatus) => void;
  showCourier?: boolean;
  onDispatch?: (o: Order) => Promise<void>;
  onPrintLabel?: (o: Order) => Promise<void>;
  onRefreshStatus?: (o: Order) => Promise<void>;
}) {
  const store = useStore();
  const { lang, setOrderStatus } = store;
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const runCourier = async (kind: string, o: Order, fn?: (o: Order) => Promise<void>) => {
    if (!fn) return;
    setBusyKey(`${kind}-${o.id}`);
    try { await fn(o); } finally { setBusyKey(null); }
  };

  if (!orders.length)
    return (
      <div className="table-wrap" style={{ padding: 34, textAlign: 'center', color: 'var(--muted)' }}>
        {tr(lang, 'noOrdersPeriod')}
      </div>
    );

  return (
    <div className="table-wrap">
      <div className="table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{tr(lang, 'colDate')}</th>
              <th>{tr(lang, 'colCustomer')}</th>
              <th>{tr(lang, 'colWilaya')}</th>
              <th>{tr(lang, 'colDelivery')}</th>
              <th>{tr(lang, 'colModel')}</th>
              <th>{tr(lang, 'colPrice')}</th>
              <th>{tr(lang, 'colStatus')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <span dir="ltr" style={{ fontWeight: 600, fontSize: 11, color: 'var(--gold)' }}>{o.ref}</span>
                  <br />{fmt(o.date)}
                </td>
                <td>
                  <strong style={{ color: 'var(--espresso)' }}>{o.customer}</strong>
                  <br />
                  <a href={`tel:${o.phone}`} dir="ltr" style={{ color: 'var(--gold)', fontSize: 12.5 }}>{o.phone}</a>
                </td>
                <td>
                  <span dir="ltr" style={{ fontWeight: 700 }}>{pad2(o.wilayaCode)}</span> {wilayaName(o.wilayaCode, lang)}
                  <br /><span style={{ color: 'var(--muted)', fontSize: 12 }}>{o.commune}</span>
                </td>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--gold)' }}>
                    {o.delivery === 'home' ? <BoxHomeIcon size={17} /> : <BuildingIcon size={17} />}
                  </span>{' '}
                  {o.delivery === 'home' ? tr(lang, 'deliveryHomeShort') : tr(lang, 'deliveryDeskShort')}
                </td>
                <td style={{ minWidth: 190 }}>
                  {o.itemsSummary}
                  <br /><span style={{ color: 'var(--muted)', fontSize: 12 }}>{o.colorLabel} — <span dir="ltr">{o.sizeLabel}</span> ×<span dir="ltr">{o.qty}</span></span>
                  {showCourier && o.trackingCode && (
                    <><br /><span className="tracking-chip" dir="ltr">🚚 {o.trackingCode}{o.courierStatus ? ` • ${o.courierStatus}` : ''}</span></>
                  )}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}><Price value={o.total} style={{ fontWeight: 700, color: 'var(--espresso)' }} /></td>
                <td>
                  <select
                    className={`status-select st-${o.status}`}
                    value={o.status}
                    onChange={(e) => (onStatusChange ? onStatusChange(o, e.target.value as OrderStatus) : setOrderStatus(o.id, e.target.value as OrderStatus))}
                    aria-label={tr(lang, 'colStatus')}
                  >
                    <option value="pending">{tr(lang, 'stPending')}</option>
                    <option value="confirmed">{tr(lang, 'stConfirmed')}</option>
                    <option value="delivered">{tr(lang, 'stDelivered')}</option>
                    <option value="cancelled">{tr(lang, 'stCancelled')}</option>
                  </select>
                </td>
                <td>
                  <div className="order-actions-col">
                    {showCourier && o.status === 'confirmed' && !o.trackingCode && (
                      <button className="btn btn-gold btn-xs" disabled={busyKey !== null} onClick={() => runCourier('dispatch', o, onDispatch)}>
                        <TruckIcon size={13} /> {busyKey === `dispatch-${o.id}` ? '…' : tr(lang, 'sendToPackers')}
                      </button>
                    )}
                    {showCourier && o.trackingCode && (
                      <>
                        <button className="btn btn-light btn-xs" disabled={busyKey !== null} onClick={() => runCourier('label', o, onPrintLabel)}>
                          {busyKey === `label-${o.id}` ? '…' : tr(lang, 'printLabel')}
                        </button>
                        <button className="btn btn-outline btn-xs" disabled={busyKey !== null} onClick={() => runCourier('refresh', o, onRefreshStatus)}>
                          {busyKey === `refresh-${o.id}` ? '…' : tr(lang, 'refreshStatus')}
                        </button>
                      </>
                    )}
                    <button className="icon-btn danger" aria-label={tr(lang, 'delete')} onClick={() => onDeleteRequest(o)}>
                      <TrashIcon size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function exportConfirmedCsv(orders: Order[]) {
  const confirmed = orders.filter((o) => o.status === 'confirmed');
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const header = ['Ref', 'Date', 'Customer', 'Phone', 'WilayaCode', 'Wilaya', 'Commune', 'Delivery', 'Model', 'Color', 'Size', 'Qty', 'TotalDA', 'Status'];
  const rows = confirmed.map((o) =>
    [o.ref, new Date(o.date).toISOString(), o.customer, o.phone, pad2(o.wilayaCode), wilayaName(o.wilayaCode, 'fr'), o.commune, o.delivery, o.itemsSummary, o.colorLabel, o.sizeLabel, o.qty, o.total, o.status]
      .map(esc)
      .join(','),
  );
  const csv = '﻿' + [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'aridj-commandes-confirmees.csv';
  a.click();
  URL.revokeObjectURL(url);
  return confirmed.length;
}

/* ---------------- Product form ---------------- */
function emptyProduct(): Product {
  return {
    id: uid('prod'),
    nameFr: '', nameAr: '', categoryId: 'abayas-classiques',
    price: 4500, discount: 0, sizes: ['S', 'M', 'L', 'XL'], stock: 'in',
    descFr: '', descAr: '', isNew: false, featured: false,
    colors: [{ id: uid('c'), colorKey: 'noir', nameFr: 'Noir', nameAr: 'أسود', hex: '#211d1a', image: IMAGE_LIBRARY[0] }],
  };
}

function ProductForm({ initial, onClose }: { initial: Product; onClose: () => void }) {
  const store = useStore();
  const { lang, categories, upsertProduct, showToast } = store;
  const [form, setForm] = useState<Product>(() => JSON.parse(JSON.stringify(initial)) as Product);
  const [sizesText, setSizesText] = useState(initial.sizes.join(', '));
  const [imagesText, setImagesText] = useState((initial.images || []).join('\n'));
  const [error, setError] = useState('');

  const set = (patch: Partial<Product>) => setForm((f) => ({ ...f, ...patch }));
  const setVariant = (idx: number, patch: Partial<ColorVariant>) =>
    setForm((f) => ({ ...f, colors: f.colors.map((c, i) => (i === idx ? { ...c, ...patch } : c)) }));

  const save = () => {
    if (form.nameFr.trim().length < 2 || !form.colors.length || form.colors.some((c) => !c.image)) {
      setError(tr(lang, 'required'));
      return;
    }
    const sizes = sizesText.split(',').map((s) => s.trim()).filter(Boolean);
    upsertProduct({
      ...form,
      price: Math.max(0, Number(form.price) || 0),
      discount: Math.min(90, Math.max(0, Number(form.discount) || 0)),
      sizes: sizes.length ? sizes : ['Standard'],
      images: imagesText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean),
    });
    showToast(lang === 'ar' ? 'تم حفظ المنتج ✓' : 'Produit enregistré ✓');
    onClose();
  };

  return (
    <div className="section-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <h3 style={{ marginBottom: 0 }}>{initial.id.startsWith('prod-') && !store.products.some((p) => p.id === initial.id) ? tr(lang, 'addProduct') : tr(lang, 'editProduct')}</h3>
        <button className="icon-btn" onClick={onClose} aria-label="×"><XIcon size={19} /></button>
      </div>
      <div className="admin-form-grid cols-2" style={{ marginTop: 14 }}>
        <div className="field"><label>{tr(lang, 'productNameFr')} *</label><input className="input" value={form.nameFr} onChange={(e) => set({ nameFr: e.target.value })} /></div>
        <div className="field"><label>{tr(lang, 'productNameAr')} *</label><input className="input" dir="rtl" value={form.nameAr} onChange={(e) => set({ nameAr: e.target.value })} /></div>
        <div className="field">
          <label>{tr(lang, 'category')}</label>
          <select className="select" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            {categories.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameFr}</option>)}
          </select>
        </div>
        <div className="field">
          <label>{tr(lang, 'stockStatus')}</label>
          <select className="select" value={form.stock} onChange={(e) => set({ stock: e.target.value as Product['stock'] })}>
            <option value="in">{tr(lang, 'stockIn')}</option>
            <option value="low">{tr(lang, 'stockLow')}</option>
            <option value="out">{tr(lang, 'outOfStock')}</option>
          </select>
        </div>
        <div className="field"><label>{tr(lang, 'priceDA')} *</label><input className="input" type="number" min={0} dir="ltr" value={form.price} onChange={(e) => set({ price: Number(e.target.value) })} /></div>
        <div className="field"><label>{tr(lang, 'discountPct')}</label><input className="input" type="number" min={0} max={90} dir="ltr" value={form.discount} onChange={(e) => set({ discount: Number(e.target.value) })} /></div>
        <div className="field"><label>{tr(lang, 'sizes')}</label><input className="input" dir="ltr" value={sizesText} onChange={(e) => setSizesText(e.target.value)} placeholder="S, M, L, XL" /></div>
        <div className="field" style={{ display: 'flex', gap: 20, alignItems: 'flex-end', paddingBottom: 12 }}>
          <label style={{ display: 'flex', gap: 7, alignItems: 'center', fontWeight: 500, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!form.isNew} onChange={(e) => set({ isNew: e.target.checked })} /> {lang === 'ar' ? 'جديد' : 'Nouveau'}
          </label>
          <label style={{ display: 'flex', gap: 7, alignItems: 'center', fontWeight: 500, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!form.featured} onChange={(e) => set({ featured: e.target.checked })} /> Featured
          </label>
          {form.discount > 0 && (
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>
              = <Price value={finalPrice(form)} style={{ fontWeight: 700, color: 'var(--espresso)' }} />
            </span>
          )}
        </div>
        <div className="field"><label>{tr(lang, 'descFr')}</label><textarea className="textarea" rows={3} value={form.descFr} onChange={(e) => set({ descFr: e.target.value })} /></div>
        <div className="field"><label>{tr(lang, 'descAr')}</label><textarea className="textarea" rows={3} dir="rtl" value={form.descAr} onChange={(e) => set({ descAr: e.target.value })} /></div>
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>{lang === 'ar' ? 'صور إضافية للمعرض (رابط في كل سطر)' : 'Images supplémentaires de la galerie (une URL par ligne)'}</label>
          <textarea className="textarea" rows={2} dir="ltr" value={imagesText} onChange={(e) => setImagesText(e.target.value)} placeholder="/images/…" />
        </div>
      </div>

      <h4 style={{ margin: '18px 0 10px', color: 'var(--espresso)' }}>{tr(lang, 'colorVariants')} *</h4>
      <datalist id="aridj-images">
        {IMAGE_LIBRARY.map((src) => <option key={src} value={src} />)}
      </datalist>
      {form.colors.map((cv, idx) => (
        <div className="variant-row" key={cv.id}>
          <div>
            <label>{tr(lang, 'filterColor')} (palette)</label>
            <select
              className="select"
              value={cv.colorKey}
              onChange={(e) => {
                const pal = paletteOf(e.target.value);
                setVariant(idx, { colorKey: pal.key, hex: pal.hex, nameFr: pal.fr, nameAr: pal.ar });
              }}
            >
              {PALETTE.map((p) => <option key={p.key} value={p.key}>{p.fr} — {p.ar}</option>)}
            </select>
          </div>
          <div>
            <label>{tr(lang, 'hex')}</label>
            <input type="color" className="color-input" value={cv.hex.startsWith('#') ? cv.hex : '#C9A45C'} onChange={(e) => setVariant(idx, { hex: e.target.value })} />
          </div>
          <div>
            <label>{tr(lang, 'imageUrl')}</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {cv.image && <img className="img-preview-thumb" src={cv.image} alt="" />}
              <input className="input" dir="ltr" list="aridj-images" value={cv.image} onChange={(e) => setVariant(idx, { image: e.target.value })} placeholder="/images/…jpg" />
            </div>
            <div style={{ marginTop: 7 }}><ImageUploadButton onImage={(url) => setVariant(idx, { image: url })} /></div>
          </div>
          <div>
            <label>{tr(lang, 'colorNameFr')} / {tr(lang, 'colorNameAr')}</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input className="input" value={cv.nameFr} onChange={(e) => setVariant(idx, { nameFr: e.target.value })} />
              <input className="input" dir="rtl" value={cv.nameAr} onChange={(e) => setVariant(idx, { nameAr: e.target.value })} />
            </div>
          </div>
          <button className="icon-btn danger" aria-label={tr(lang, 'delete')} onClick={() => setForm((f) => ({ ...f, colors: f.colors.filter((_, i) => i !== idx) }))}>
            <TrashIcon size={18} />
          </button>
        </div>
      ))}
      <button
        className="btn btn-outline btn-sm"
        onClick={() =>
          setForm((f) => ({
            ...f,
            colors: [...f.colors, { id: uid('c'), colorKey: 'beige', nameFr: 'Beige', nameAr: 'بيج', hex: '#D9C6A5', image: IMAGE_LIBRARY[2] }],
          }))
        }
      >
        <PlusIcon size={15} /> {tr(lang, 'addVariant')}
      </button>

      {error && <span className="field-error" style={{ marginTop: 10 }}>{error}</span>}
      <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
        <button className="btn btn-gold" onClick={save}><CheckIcon size={16} /> {tr(lang, 'save')}</button>
        <button className="btn btn-light" onClick={onClose}>{tr(lang, 'cancel')}</button>
      </div>
    </div>
  );
}

/* ---------------- Main dashboard ---------------- */
type Tab = 'overview' | 'orders' | 'products' | 'categories' | 'courier' | 'banners';


function CourierManager() {
  const store = useStore();
  const { lang } = store;
  const [courier, setCourier] = useState<any>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const headers = (): Record<string, string> => {
    const t = sessionStorage.getItem('aridj-admin-token');
    return t ? { Authorization: `Bearer ${t}` } : {};
  };
  const load = async () => {
    try {
      const res = await fetch('/api/admin/courier', { headers: headers() });
      if (!res.ok) return;
      const data = await res.json();
      setCourier(data.courier);
      setEnabled(!!data.courier?.isActive);
    } catch { /* keep defaults */ }
  };
  useEffect(() => { if (store.apiMode) load(); }, [store.apiMode]);

  const save = async () => {
    setBusy('save');
    setMsg(null);
    const body: any = { isActive: enabled };
    if (tokenInput.trim()) body.apiKey = tokenInput.trim();
    try {
      const res = await fetch('/api/admin/courier', { method: 'PUT', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Save failed');
      setCourier(data.courier);
      setTokenInput('');
      setMsg({ kind: 'ok', text: tr(lang, 'tokenSaved') });
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Save failed' });
    } finally { setBusy(null); }
  };

  const test = async () => {
    setBusy('test');
    setMsg(null);
    try {
      const res = await fetch('/api/admin/courier/test', { method: 'POST', headers: headers() });
      const data = await res.json().catch(() => ({}));
      if (data.ok) setMsg({ kind: 'ok', text: `${tr(lang, 'connectionOk')} — ${data.message || ''}` });
      else setMsg({ kind: 'err', text: data.message || data.error || 'Test failed' });
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Test failed' });
    } finally { setBusy(null); }
  };

  const sync = async () => {
    setBusy('sync');
    setMsg(null);
    try {
      const res = await fetch('/api/admin/courier/sync-rates', { method: 'POST', headers: headers() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Sync failed');
      if ((data.updated || 0) === 0 && (data.warning || data.feesDebug)) {
        const dbg = data.feesDebug || {};
        setMsg({
          kind: 'err',
          text: `${data.warning || 'Sync: 0 wilaya'}${dbg.topLevelKeys?.length ? `\nClés JSON: ${dbg.topLevelKeys.join(', ')}` : ''}${dbg.sample ? `\nExemple: ${dbg.sample}` : ''}`,
        });
      } else {
        setMsg({
          kind: data.geoWarning ? 'err' : 'ok',
          text: `${tr(lang, 'ratesSynced')} — ${data.updated || 0} wilayas, ${data.communesCount || 0} communes, ${data.desksCount || 0} desks.${data.geoWarning ? `\n${data.geoWarning}` : ''}`,
        });
      }
      await store.refreshShippingRates();
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Sync failed' });
    } finally { setBusy(null); }
  };

  if (!store.apiMode) {
    return (
      <div className="admin-card">
        <h3><TruckIcon size={18} /> {tr(lang, 'courierTitle')}</h3>
        <div className="courier-note">{tr(lang, 'courierOffline')}</div>
      </div>
    );
  }

  return (
    <div className="admin-card">
      <h3><TruckIcon size={18} /> {tr(lang, 'courierTitle')}</h3>
      <div className="courier-note">
        {courier ? `🔌 ${tr(lang, 'courierProvider')}: ${tr(lang, 'packersDz')} • ${courier.hasToken ? `✓ • ${courier.maskedToken || ''} (${courier.tokenSource === 'env' ? 'PACKERS_API_TOKEN' : 'D1'})` : '✗'}` : tr(lang, 'courierTitle')}
        {courier?.tokenSource === 'env' && <> — {tr(lang, 'tokenEnvPrecedence')}</>}
      </div>

      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600, marginBottom: 12 }}>
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        {tr(lang, 'courierEnabled')}
      </label>

      <label className="field">
        <span>{tr(lang, 'apiToken')}</span>
        <input type="password" dir="ltr" placeholder={courier?.maskedToken || '••••'} value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)} autoComplete="off" />
      </label>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        <button className="btn btn-gold" disabled={busy !== null} onClick={save}>{busy === 'save' ? '…' : tr(lang, 'save')}</button>
        <button className="btn btn-light" disabled={busy !== null} onClick={test}>{busy === 'test' ? '…' : tr(lang, 'testConnection')}</button>
      </div>

      <h4 style={{ marginTop: 22, marginBottom: 6 }}>{tr(lang, 'syncRates')}</h4>
      <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>{tr(lang, 'syncRatesDesc')}</p>
      <button className="btn btn-espresso" disabled={busy !== null} onClick={sync}>{busy === 'sync' ? '…' : tr(lang, 'syncRates')}</button>

      {msg && <div className={`courier-msg ${msg.kind}`}>{msg.text}</div>}
    </div>
  );
}

export function AdminDashboard({ navigate }: { navigate: (v: View) => void }) {
  const store = useStore();
  const { lang, orders, products, categories, banners, settings } = store;
  const [tab, setTab] = useState<Tab>('overview');
  const [preset, setPreset] = useState<Preset>('last7');
  const [from, setFrom] = useState(toISODate(new Date()));
  const [to, setTo] = useState(toISODate(new Date()));
  const [deleteOrderTarget, setDeleteOrderTarget] = useState<Order | null>(null);
  const [deleteProductTarget, setDeleteProductTarget] = useState<Product | null>(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<Category | null>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [courierError, setCourierError] = useState<string | null>(null);

  const [range, prevRangeDates] = useMemo<[Date, Date][]>(() => {
    let r: [Date, Date];
    if (preset === 'custom') {
      const f = from ? startOfDay(new Date(from + 'T00:00:00')) : startOfDay(new Date());
      const t = to ? endOfDay(new Date(to + 'T00:00:00')) : endOfDay(new Date());
      r = f <= t ? [f, t] : [t, f];
    } else {
      r = presetRange(preset);
    }
    return [r, previousRange(r[0], r[1])];
  }, [preset, from, to]);

  const inRange = (list: Order[], [s, e]: [Date, Date]) => list.filter((o) => +new Date(o.date) >= +s && +new Date(o.date) <= +e);
  const localCur = useMemo(() => inRange(orders, range).sort((a, b) => +new Date(b.date) - +new Date(a.date)), [orders, range]);
  const localPrev = useMemo(() => inRange(orders, prevRangeDates), [orders, prevRangeDates]);
  const [serverCur, setServerCur] = useState<Order[] | null>(null);
  const [serverPrev, setServerPrev] = useState<Order[] | null>(null);
  // API mode: chronological filters + previous-period growth query D1 directly.
  useEffect(() => {
    if (!store.apiMode) return;
    let alive = true;
    Promise.all([store.fetchAdminOrders(range[0], range[1]), store.fetchAdminOrders(prevRangeDates[0], prevRangeDates[1])])
      .then(([c, p]) => { if (alive) { setServerCur(c); setServerPrev(p); } })
      .catch(() => { /* keep local fallback */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.apiMode, range, prevRangeDates]);
  const curOrders = store.apiMode && serverCur ? serverCur : localCur;
  const prevOrders = store.apiMode && serverPrev ? serverPrev : localPrev;

  const kpis = useMemo(() => {
    const calc = (list: Order[]) => ({
      total: list.length,
      confirmed: list.filter((o) => o.status === 'confirmed').length,
      pending: list.filter((o) => o.status === 'pending').length,
      revenue: list.filter((o) => o.status === 'confirmed' || o.status === 'delivered').reduce((s, o) => s + o.total, 0),
      rate: list.length ? (list.filter((o) => o.status === 'confirmed' || o.status === 'delivered').length / list.length) * 100 : 0,
    });
    const cur = calc(curOrders);
    const prev = calc(prevOrders);
    return [
      { label: tr(lang, 'totalOrders'), icon: PackageIcon, value: String(cur.total), growth: pctChange(cur.total, prev.total), raw: cur.total },
      { label: tr(lang, 'confirmedOrders'), icon: CheckIcon, value: String(cur.confirmed), growth: pctChange(cur.confirmed, prev.confirmed), raw: cur.confirmed },
      { label: tr(lang, 'pendingOrders'), icon: BagIcon, value: String(cur.pending), growth: pctChange(cur.pending, prev.pending), raw: cur.pending },
      { label: tr(lang, 'revenue'), icon: CashIcon, value: null as number | null, numValue: cur.revenue, growth: pctChange(cur.revenue, prev.revenue), raw: cur.revenue },
      { label: tr(lang, 'conversion'), icon: ChartIcon, value: `${cur.rate.toFixed(1)}%`, growth: cur.rate - prev.rate, raw: cur.rate },
    ];
  }, [curOrders, prevOrders, lang]);

  const chronoBar = (
    <ChronoBar preset={preset} setPreset={setPreset} from={from} setFrom={setFrom} to={to} setTo={setTo} />
  );

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: tr(lang, 'dashboard'), icon: <ChartIcon size={16} /> },
    { key: 'orders', label: tr(lang, 'ordersTab'), icon: <PackageIcon size={16} /> },
    { key: 'products', label: tr(lang, 'productsTab'), icon: <BagIcon size={16} /> },
    { key: 'categories', label: tr(lang, 'categoriesTab'), icon: <GridIcon size={16} /> },
    { key: 'courier', label: tr(lang, 'deliveryTab'), icon: <TruckIcon size={16} /> },
    { key: 'banners', label: tr(lang, 'bannersTab'), icon: <SparkleIcon size={16} /> },
  ];

  const courierAuthHeaders = (): Record<string, string> => {
    const t = sessionStorage.getItem('aridj-admin-token');
    return t ? { Authorization: `Bearer ${t}` } : {};
  };
  const applyApiOrder = (updated: Order) => {
    setServerCur((c) => (c ? c.map((x) => (x.id === updated.id ? updated : x)) : c));
    setServerPrev((c) => (c ? c.map((x) => (x.id === updated.id ? updated : x)) : c));
    store.setOrders(store.orders.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
  };
  const handleDispatch = async (o: Order) => {
    setCourierError(null);
    try {
      const res = await fetch(`/api/admin/orders/${o.id}/dispatch`, { method: 'POST', headers: courierAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Dispatch failed');
      if (data.order) applyApiOrder(data.order);
      if (data.warning) setCourierError(data.warning);
      else store.showToast(`${tr(lang, 'trackingLabel')}: ${data.trackingCode || ''}`);
    } catch (e) {
      setCourierError(e instanceof Error ? e.message : 'Dispatch failed');
    }
  };
  const handlePrintLabel = async (o: Order) => {
    setCourierError(null);
    try {
      const res = await fetch(`/api/admin/orders/${o.id}/label`, { headers: courierAuthHeaders() });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Label failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bordereau-${o.ref}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setCourierError(e instanceof Error ? e.message : 'Label failed');
    }
  };
  const handleRefreshStatus = async (o: Order) => {
    setCourierError(null);
    try {
      const res = await fetch(`/api/admin/orders/${o.id}/refresh-status`, { method: 'POST', headers: courierAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Refresh failed');
      if (data.order) applyApiOrder(data.order);
      store.showToast(`${tr(lang, 'refreshStatus')}: ${data.courierStatus || ''}`);
    } catch (e) {
      setCourierError(e instanceof Error ? e.message : 'Refresh failed');
    }
  };

  const handleExport = async () => {
    if (store.apiMode) {
      try {
        const n = await store.exportConfirmedCsv({ from: range[0], to: range[1] });
        store.showToast(lang === 'ar' ? `تم تصدير ${n} طلب مؤكد` : `${n} commande(s) confirmée(s) exportée(s)`);
      } catch {
        store.showToast(lang === 'ar' ? 'خطأ في التصدير' : 'Erreur d\u2019export');
      }
      return;
    }
    const n = exportConfirmedCsv(curOrders);
    store.showToast(lang === 'ar' ? `تم تصدير ${n} طلب مؤكد` : `${n} commande(s) confirmée(s) exportée(s)`);
  };

  return (
    <div className="admin-wrap">
      <div className="admin-head">
        <div>
          <span className="eyebrow">{tr(lang, 'admin')}</span>
          <h2 className="admin-title">{lang === 'ar' ? 'لوحة تحكم أريج كولكشن' : 'Tableau de bord Aridj'}</h2>
        </div>
        <button
          className="btn btn-light btn-sm"
          onClick={() => { sessionStorage.removeItem('aridj-admin'); sessionStorage.removeItem('aridj-admin-token'); navigate({ type: 'home' }); }}
        >
          <LogoutIcon size={15} /> {tr(lang, 'logout')}
        </button>
      </div>

      <div className="admin-tabs no-scrollbar">
        {tabs.map((t) => (
          <button key={t.key} className={`admin-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {(tab === 'overview' || tab === 'orders') && (
        <>
          {chronoBar}
          {store.apiMode && !serverCur && (
            <p style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 10 }}>
              {lang === 'ar' ? 'جارٍ التحميل من Cloudflare D1…' : 'Chargement depuis Cloudflare D1…'}
            </p>
          )}
          <div className="kpi-grid">
            {kpis.map((k) => (
              <div className="kpi-card" key={k.label}>
                <div className="kpi-label"><k.icon size={15} /> {k.label}</div>
                {k.value === null ? (
                  <div className="kpi-value"><Price value={k.numValue ?? 0} /></div>
                ) : (
                  <div className="kpi-value" dir="ltr" style={{ textAlign: 'start' }}>{k.value}</div>
                )}
                <GrowthBadge value={k.growth} />
                <div className="kpi-note">{tr(lang, 'vsPrevious')}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
            <h3 style={{ fontSize: 19 }}>
              {tr(lang, 'ordersTab')} — <span dir="ltr">{curOrders.length}</span> {tr(lang, 'ordersShown')}
            </h3>
            <button className="btn btn-gold btn-sm" onClick={handleExport}>
              <DownloadIcon size={15} /> {tr(lang, 'exportCsv')}
            </button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>{tr(lang, 'onlyConfirmedExport')}</p>
          {courierError && (
            <div className="courier-error" role="alert">
              <span>⚠️ {courierError}</span>
              <button aria-label="×" onClick={() => setCourierError(null)}>×</button>
            </div>
          )}
          <OrdersTable
            orders={tab === 'overview' ? curOrders.slice(0, 8) : curOrders}
            onDeleteRequest={setDeleteOrderTarget}
            showCourier={store.apiMode}
            onDispatch={handleDispatch}
            onPrintLabel={handlePrintLabel}
            onRefreshStatus={handleRefreshStatus}
            onStatusChange={(o, s) => {
              store.setOrderStatus(o.id, s);
              setServerCur((c) => (c ? c.map((x) => (x.id === o.id ? { ...x, status: s } : x)) : c));
              setServerPrev((c) => (c ? c.map((x) => (x.id === o.id ? { ...x, status: s } : x)) : c));
            }}
          />
        </>
      )}

      {tab === 'products' && (
        <>
          {editingProduct ? (
            <ProductForm initial={editingProduct} onClose={() => setEditingProduct(null)} />
          ) : (
            <>
              <div style={{ marginBottom: 14 }}>
                <button className="btn btn-gold" onClick={() => setEditingProduct(emptyProduct())}>
                  <PlusIcon size={16} /> {tr(lang, 'addProduct')}
                </button>
              </div>
              {products.map((p) => (
                <div className="admin-list-item" key={p.id}>
                  <img src={p.colors[0]?.image} alt="" style={{ filter: p.colors[0]?.filter }} />
                  <div style={{ flex: 1, minWidth: 170 }}>
                    <strong style={{ color: 'var(--espresso)' }}>{lang === 'ar' ? p.nameAr : p.nameFr}</strong>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                      {p.colors.length} {tr(lang, 'color')} • <span dir="ltr">{p.sizes.join(', ')}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 3 }}>
                      <Price value={finalPrice(p)} style={{ fontWeight: 700, color: 'var(--espresso)' }} />
                      {p.discount > 0 && <span dir="ltr" style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 700 }}>-{p.discount}%</span>}
                      <span className={`stock-pill ${p.stock}`}><span className="dot" />{p.stock === 'in' ? tr(lang, 'stockIn') : p.stock === 'low' ? tr(lang, 'stockLow') : tr(lang, 'outOfStock')}</span>
                    </div>
                  </div>
                  <button className="btn btn-outline btn-sm" onClick={() => setEditingProduct(JSON.parse(JSON.stringify(p)) as Product)}>
                    {lang === 'ar' ? 'تعديل' : 'Modifier'}
                  </button>
                  <button className="icon-btn danger" aria-label={tr(lang, 'delete')} onClick={() => setDeleteProductTarget(p)}>
                    <TrashIcon size={18} />
                  </button>
                </div>
              ))}
            </>
          )}
        </>
      )}

      {tab === 'categories' && <CategoriesManager onDeleteRequest={setDeleteCategoryTarget} />}
      {tab === 'courier' && <CourierManager />}
      {tab === 'banners' && <BannersManager />}

      {tab === 'overview' && (
        <div style={{ marginTop: 26, textAlign: 'center' }}>
          <button className="btn btn-outline btn-sm" onClick={() => setResetConfirm(true)}>
            {tr(lang, 'resetDemo')}
          </button>
        </div>
      )}

      {deleteOrderTarget && (
        <ConfirmModal
          title={tr(lang, 'deleteOrderQ')}
          text={`${deleteOrderTarget.ref} — ${deleteOrderTarget.customer} • ${tr(lang, 'deleteConfirmText')}`}
          onCancel={() => setDeleteOrderTarget(null)}
          onConfirm={() => {
            store.deleteOrder(deleteOrderTarget.id);
            setServerCur((c) => (c ? c.filter((x) => x.id !== deleteOrderTarget.id) : c));
            setServerPrev((c) => (c ? c.filter((x) => x.id !== deleteOrderTarget.id) : c));
            setDeleteOrderTarget(null);
            store.showToast(tr(lang, 'delete'));
          }}
        />
      )}
      {deleteProductTarget && (
        <ConfirmModal
          title={tr(lang, 'deleteProductQ')}
          text={`${deleteProductTarget.nameFr} • ${tr(lang, 'deleteConfirmText')}`}
          onCancel={() => setDeleteProductTarget(null)}
          onConfirm={() => {
            store.deleteProduct(deleteProductTarget.id);
            setDeleteProductTarget(null);
            store.showToast(tr(lang, 'delete'));
          }}
        />
      )}
      {deleteCategoryTarget && (
        <ConfirmModal
          title={`${tr(lang, 'delete')} — ${lang === 'ar' ? deleteCategoryTarget.nameAr : deleteCategoryTarget.nameFr}؟`}
          text={tr(lang, 'deleteConfirmText')}
          onCancel={() => setDeleteCategoryTarget(null)}
          onConfirm={() => {
            store.setCategories(categories.filter((c) => c.id !== deleteCategoryTarget.id));
            setDeleteCategoryTarget(null);
            store.showToast(tr(lang, 'delete'));
          }}
        />
      )}
      {resetConfirm && (
        <ConfirmModal
          title={tr(lang, 'resetDemo')}
          text={tr(lang, 'deleteConfirmText')}
          onCancel={() => setResetConfirm(false)}
          onConfirm={() => {
            store.resetDemo();
            setResetConfirm(false);
            store.showToast(lang === 'ar' ? 'تمت إعادة التعيين ✓' : 'Données réinitialisées ✓');
          }}
        />
      )}
    </div>
  );
}

/* ---------------- Categories manager ---------------- */
function CategoriesManager({ onDeleteRequest }: { onDeleteRequest: (c: Category) => void }) {
  const store = useStore();
  const { lang, categories, setCategories, products, showToast } = store;
  const [newFr, setNewFr] = useState('');
  const [newAr, setNewAr] = useState('');
  const [newImg, setNewImg] = useState(IMAGE_LIBRARY[1]);

  const move = (idx: number, dir: 1 | -1) => {
    const next = [...categories];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setCategories(next);
  };

  return (
    <>
      <div className="section-card">
        <h3>{tr(lang, 'addCategory')}</h3>
        <div className="admin-form-grid cols-2">
          <div className="field"><label>{tr(lang, 'catNameFr')}</label><input className="input" value={newFr} onChange={(e) => setNewFr(e.target.value)} /></div>
          <div className="field"><label>{tr(lang, 'catNameAr')}</label><input className="input" dir="rtl" value={newAr} onChange={(e) => setNewAr(e.target.value)} /></div>
        </div>
        <div className="field">
          <label>{tr(lang, 'imageUrl')}</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {newImg && <img className="img-preview-thumb" src={newImg} alt="" />}
            <input className="input" dir="ltr" style={{ flex: 1, minWidth: 200 }} value={newImg} onChange={(e) => setNewImg(e.target.value)} list="aridj-images" />
            <ImageUploadButton onImage={setNewImg} />
          </div>
        </div>
        <button
          className="btn btn-gold btn-sm"
          disabled={!newFr.trim() || !newAr.trim()}
          onClick={() => {
            setCategories([...categories, { id: uid('cat'), nameFr: newFr.trim(), nameAr: newAr.trim(), image: newImg }]);
            setNewFr(''); setNewAr('');
            showToast(lang === 'ar' ? 'تمت الإضافة ✓' : 'Catégorie ajoutée ✓');
          }}
        >
          <PlusIcon size={15} /> {tr(lang, 'addCategory')}
        </button>
      </div>

      {categories.map((c, idx) => (
        <CategoryRow
          key={c.id}
          category={c}
          count={products.filter((p) => p.categoryId === c.id).length}
          onMove={(d) => move(idx, d)}
          onDelete={() => onDeleteRequest(c)}
          isFirst={idx === 0}
          isLast={idx === categories.length - 1}
        />
      ))}
    </>
  );
}

function CategoryRow({
  category, count, onMove, onDelete, isFirst, isLast,
}: {
  category: Category; count: number; onMove: (d: 1 | -1) => void; onDelete: () => void; isFirst: boolean; isLast: boolean;
}) {
  const store = useStore();
  const { lang, setCategories, categories, showToast } = store;
  const [fr, setFr] = useState(category.nameFr);
  const [ar, setAr] = useState(category.nameAr);
  const [img, setImg] = useState(category.image);

  const save = () => {
    setCategories(categories.map((c) => (c.id === category.id ? { ...c, nameFr: fr, nameAr: ar, image: img } : c)));
    showToast(lang === 'ar' ? 'تم الحفظ ✓' : 'Enregistré ✓');
  };

  return (
    <div className="admin-list-item">
      <img src={img} alt="" />
      <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input className="input" style={{ flex: 1, minWidth: 140, padding: '9px 12px' }} value={fr} onChange={(e) => setFr(e.target.value)} aria-label="FR" />
          <input className="input" dir="rtl" style={{ flex: 1, minWidth: 140, padding: '9px 12px' }} value={ar} onChange={(e) => setAr(e.target.value)} aria-label="AR" />
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input className="input" dir="ltr" style={{ flex: 1, minWidth: 160, padding: '8px 11px', fontSize: 12.5 }} value={img} onChange={(e) => setImg(e.target.value)} />
          <ImageUploadButton onImage={setImg} />
          <span style={{ fontSize: 12, color: 'var(--muted)' }}><span dir="ltr">{count}</span> {tr(lang, 'productsTab')}</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <button className="icon-btn" aria-label={tr(lang, 'moveUp')} disabled={isFirst} onClick={() => onMove(-1)}><ChevronLeft size={18} style={{ transform: 'rotate(90deg)' } as React.CSSProperties} /></button>
        <button className="icon-btn" aria-label={tr(lang, 'moveDown')} disabled={isLast} onClick={() => onMove(1)}><ChevronRight size={18} style={{ transform: 'rotate(90deg)' } as React.CSSProperties} /></button>
        <button className="btn btn-outline btn-sm" onClick={save}>{tr(lang, 'save')}</button>
        <button className="icon-btn danger" aria-label={tr(lang, 'delete')} onClick={onDelete}><TrashIcon size={18} /></button>
      </div>
    </div>
  );
}

/* ---------------- Banners + store texts manager ---------------- */
function BannersManager() {
  const store = useStore();
  const { lang, banners, setBanners, categories, settings, setSettings, showToast } = store;
  const [form, setForm] = useState<Banner>({ id: uid('ban'), image: IMAGE_LIBRARY[0], titleFr: '', titleAr: '', subFr: '', subAr: '', categoryId: 'all' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [annFr, setAnnFr] = useState(settings.announcementFr);
  const [annAr, setAnnAr] = useState(settings.announcementAr);
  const [tagFr, setTagFr] = useState(settings.taglineFr);
  const [tagAr, setTagAr] = useState(settings.taglineAr);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [trustFrText, setTrustFrText] = useState((settings.trustFr ?? []).join('\n'));
  const [trustArText, setTrustArText] = useState((settings.trustAr ?? []).join('\n'));

  const move = (idx: number, dir: 1 | -1) => {
    const next = [...banners];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setBanners(next);
  };

  const saveBanner = () => {
    if (!form.image || !form.titleFr.trim()) return;
    if (editingId) {
      setBanners(banners.map((b) => (b.id === editingId ? form : b)));
    } else {
      setBanners([...banners, form]);
    }
    setForm({ id: uid('ban'), image: IMAGE_LIBRARY[0], titleFr: '', titleAr: '', subFr: '', subAr: '', categoryId: 'all' });
    setEditingId(null);
    showToast(lang === 'ar' ? 'تم حفظ البنر ✓' : 'Bannière enregistrée ✓');
  };

  return (
    <>
      <div className="section-card">
        <h3>{editingId ? (lang === 'ar' ? 'تعديل البنر' : 'Modifier la bannière') : tr(lang, 'addBanner')}</h3>
        <div className="admin-form-grid cols-2">
          <div className="field"><label>{tr(lang, 'bannerTitleFr')}</label><input className="input" value={form.titleFr} onChange={(e) => setForm((f) => ({ ...f, titleFr: e.target.value }))} /></div>
          <div className="field"><label>{tr(lang, 'bannerTitleAr')}</label><input className="input" dir="rtl" value={form.titleAr} onChange={(e) => setForm((f) => ({ ...f, titleAr: e.target.value }))} /></div>
          <div className="field"><label>{tr(lang, 'bannerSubFr')}</label><input className="input" value={form.subFr} onChange={(e) => setForm((f) => ({ ...f, subFr: e.target.value }))} /></div>
          <div className="field"><label>{tr(lang, 'bannerSubAr')}</label><input className="input" dir="rtl" value={form.subAr} onChange={(e) => setForm((f) => ({ ...f, subAr: e.target.value }))} /></div>
        </div>
        <div className="field">
          <label>{tr(lang, 'linkCategory')}</label>
          <select className="select" value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}>
            <option value="all">{tr(lang, 'all')}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.nameAr : c.nameFr}</option>)}
          </select>
        </div>
        <div className="field">
          <label>{tr(lang, 'imageUrl')}</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {form.image && <img src={form.image} alt="" style={{ width: 150, height: 84, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border)' }} />}
            <input className="input" dir="ltr" style={{ flex: 1, minWidth: 200 }} value={form.image} onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))} list="aridj-images" />
            <ImageUploadButton onImage={(url) => setForm((f) => ({ ...f, image: url }))} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-gold btn-sm" disabled={!form.titleFr.trim()} onClick={saveBanner}><CheckIcon size={15} /> {tr(lang, 'save')}</button>
          {editingId && (
            <button className="btn btn-light btn-sm" onClick={() => { setEditingId(null); setForm({ id: uid('ban'), image: IMAGE_LIBRARY[0], titleFr: '', titleAr: '', subFr: '', subAr: '', categoryId: 'all' }); }}>
              {tr(lang, 'cancel')}
            </button>
          )}
        </div>
      </div>

      {banners.map((b, idx) => (
        <div className="banner-admin-row" key={b.id}>
          <img src={b.image} alt="" />
          <div style={{ flex: 1, minWidth: 180 }}>
            <strong style={{ color: 'var(--espresso)' }}>{lang === 'ar' ? b.titleAr : b.titleFr}</strong>
            <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{lang === 'ar' ? b.subAr : b.subFr}</div>
            <div style={{ fontSize: 11.5, color: 'var(--gold)' }}>{b.categoryId === 'all' ? tr(lang, 'all') : (categories.find((c) => c.id === b.categoryId)?.nameFr ?? b.categoryId)}</div>
          </div>
          <button className="icon-btn" aria-label={tr(lang, 'moveUp')} disabled={idx === 0} onClick={() => move(idx, -1)}><ChevronLeft size={18} style={{ transform: 'rotate(90deg)' } as React.CSSProperties} /></button>
          <button className="icon-btn" aria-label={tr(lang, 'moveDown')} disabled={idx === banners.length - 1} onClick={() => move(idx, 1)}><ChevronRight size={18} style={{ transform: 'rotate(90deg)' } as React.CSSProperties} /></button>
          <button className="btn btn-outline btn-sm" onClick={() => { setForm(JSON.parse(JSON.stringify(b)) as Banner); setEditingId(b.id); }}>
            {lang === 'ar' ? 'تعديل' : 'Modifier'}
          </button>
          <button className="icon-btn danger" aria-label={tr(lang, 'delete')} onClick={() => { setBanners(banners.filter((x) => x.id !== b.id)); showToast(tr(lang, 'delete')); }}>
            <TrashIcon size={18} />
          </button>
        </div>
      ))}

      <div className="section-card" style={{ marginTop: 24 }}>
        <h3><GearIcon size={18} style={{ verticalAlign: -3, color: 'var(--gold)' } as React.CSSProperties} /> {tr(lang, 'storeTexts')}</h3>
        <div className="admin-form-grid cols-2">
          <div className="field"><label>{tr(lang, 'announcementFr')}</label><textarea className="textarea" rows={2} value={annFr} onChange={(e) => setAnnFr(e.target.value)} /></div>
          <div className="field"><label>{tr(lang, 'announcementAr')}</label><textarea className="textarea" rows={2} dir="rtl" value={annAr} onChange={(e) => setAnnAr(e.target.value)} /></div>
          <div className="field"><label>{tr(lang, 'taglineFr')}</label><input className="input" value={tagFr} onChange={(e) => setTagFr(e.target.value)} /></div>
          <div className="field"><label>{tr(lang, 'taglineAr')}</label><input className="input" dir="rtl" value={tagAr} onChange={(e) => setTagAr(e.target.value)} /></div>
        </div>
        <div className="field">
          <label>{tr(lang, 'whatsappNum')}</label>
          <input className="input" dir="ltr" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="2135XXXXXXXX" />
        </div>
        <div className="admin-form-grid cols-2">
          <div className="field"><label>{tr(lang, 'trustEdit')} (FR)</label><textarea className="textarea" rows={4} value={trustFrText} onChange={(e) => setTrustFrText(e.target.value)} /></div>
          <div className="field"><label>{tr(lang, 'trustEdit')} (AR)</label><textarea className="textarea" rows={4} dir="rtl" value={trustArText} onChange={(e) => setTrustArText(e.target.value)} /></div>
        </div>
        <button
          className="btn btn-gold"
          onClick={() => {
            setSettings({
              ...settings,
              announcementFr: annFr, announcementAr: annAr,
              taglineFr: tagFr, taglineAr: tagAr,
              whatsapp: whatsapp.replace(/[^0-9]/g, ''),
              trustFr: trustFrText.split('\n').map((s) => s.trim()).filter(Boolean),
              trustAr: trustArText.split('\n').map((s) => s.trim()).filter(Boolean),
            });
            showToast(lang === 'ar' ? 'تم حفظ النصوص ✓' : 'Textes enregistrés ✓');
          }}
        >
          <CheckIcon size={16} /> {tr(lang, 'save')}
        </button>
      </div>
    </>
  );
}

/* ---------------- PIN gate ---------------- */
export function AdminGate({ navigate }: { navigate: (v: View) => void }) {
  const store = useStore();
  const { lang } = store;
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [authed, setAuthed] = useState(() => sessionStorage.getItem('aridj-admin') === '1' || !!sessionStorage.getItem('aridj-admin-token'));

  if (authed) return <AdminDashboard navigate={navigate} />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await store.adminLogin(pin);
    if (ok) {
      sessionStorage.setItem('aridj-admin', '1');
      setAuthed(true);
    } else {
      setError(true);
    }
  };

  return (
    <div className="pin-wrap">
      <form className="pin-card" onSubmit={submit}>
        <img src="/images/logo-circle.png" alt="Aridj Collection" />
        <h2 style={{ fontSize: 24, marginBottom: 6 }}>{tr(lang, 'loginTitle')}</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13.5, marginBottom: 18 }}>
          {lang === 'ar' ? 'أدخل الرمز السري للمتابعة' : 'Entrez le code PIN pour continuer'}
        </p>
        <div className="field" style={{ textAlign: 'start' }}>
          <label htmlFor="pin">{tr(lang, 'pin')}</label>
          <input
            id="pin"
            className={`input ${error ? 'error' : ''}`}
            type="password"
            inputMode="numeric"
            dir="ltr"
            style={{ textAlign: 'center', letterSpacing: '.3em', fontSize: 18 }}
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError(false); }}
            placeholder="••••"
            autoFocus
          />
          {error && <span className="field-error">{tr(lang, 'wrongPin')}</span>}
          <span className="field-hint">{store.apiMode
            ? (lang === 'ar' ? 'كلمة المرور = سرّ ADMIN_PASSWORD في Worker (تجريبي: 2026)' : 'Mot de passe = secret ADMIN_PASSWORD du Worker (démo : 2026)')
            : tr(lang, 'pinHint')}</span>
        </div>
        <button type="submit" className="btn btn-gold btn-block" style={{ padding: 14 }}>{tr(lang, 'loginBtn')}</button>
        <button type="button" className="btn btn-light btn-block" style={{ marginTop: 10 }} onClick={() => navigate({ type: 'home' })}>
          ← {tr(lang, 'boutique')}
        </button>
      </form>
    </div>
  );
}
