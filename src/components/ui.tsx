import React from 'react';

/** Deterministic price grouping: 4720 -> "4 720" */
export function fmtNum(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/**
 * CRITICAL (spec §2): EVERY price is wrapped dir="ltr" + unicode-bidi:isolate
 * so amounts like "4 500 DA" and "-20%" never reorder in Arabic RTL mode.
 */
export function Price({ value, className = '', style }: { value: number; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`price-ltr ${className}`} dir="ltr" style={style}>
      {fmtNum(value)} DA
    </span>
  );
}

export function DiscountBadge({ discount }: { discount: number }) {
  if (!discount || discount <= 0) return null;
  return (
    <span className="discount-badge" dir="ltr">
      -{discount}%
    </span>
  );
}

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="stars" dir="ltr" aria-label={`${rating}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(rating) ? '#C9A45C' : 'none'} stroke="#C9A45C" strokeWidth="1.6">
          <path d="M12 2.6l2.9 6.1 6.7.8-4.9 4.6 1.3 6.6L12 17.5l-6 3.2 1.3-6.6L2.4 9.5l6.7-.8z" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  );
}

export function InteractiveStars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = React.useState(0);
  const shown = hover || value;
  return (
    <span className="stars-input" dir="ltr">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          aria-label={`${i} stars`}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(i)}
          className="stars-input-btn"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill={i <= shown ? '#C9A45C' : 'none'} stroke="#B08D4F" strokeWidth="1.5">
            <path d="M12 2.6l2.9 6.1 6.7.8-4.9 4.6 1.3 6.6L12 17.5l-6 3.2 1.3-6.6L2.4 9.5l6.7-.8z" strokeLinejoin="round" />
          </svg>
        </button>
      ))}
    </span>
  );
}

/* ---------------- Thin-line icons ---------------- */
type IconProps = { size?: number; className?: string; strokeWidth?: number; style?: React.CSSProperties };
const P = ({ size = 22, className, strokeWidth = 1.7, style, children }: IconProps & { children: React.ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden="true">
    {children}
  </svg>
);

export const MenuIcon = (p: IconProps) => (<P {...p}><path d="M3 6h18M3 12h18M3 18h12" /></P>);
export const SearchIcon = (p: IconProps) => (<P {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.8-3.8" /></P>);
export const XIcon = (p: IconProps) => (<P {...p}><path d="M5 5l14 14M19 5L5 19" /></P>);
export const HeartIcon = ({ filled = false, ...p }: IconProps & { filled?: boolean }) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill={filled ? '#B08D4F' : 'none'} stroke="currentColor" strokeWidth={p.strokeWidth ?? 1.7} strokeLinecap="round" strokeLinejoin="round" className={p.className} aria-hidden="true">
    <path d="M12 20.7S3.5 15.9 3.5 9.6A4.6 4.6 0 0 1 12 6.5a4.6 4.6 0 0 1 8.5 3.1c0 6.3-8.5 11.1-8.5 11.1z" />
  </svg>
);
export const BagIcon = (p: IconProps) => (<P {...p}><path d="M5 8h14l-1.1 12.2a1.5 1.5 0 0 1-1.5 1.3H7.6a1.5 1.5 0 0 1-1.5-1.3L5 8z" /><path d="M8.5 11V6.5a3.5 3.5 0 0 1 7 0V11" /></P>);
export const GridIcon = (p: IconProps) => (<P {...p}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></P>);
export const ChevronDown = (p: IconProps) => (<P {...p}><path d="M5 9.5l7 7 7-7" /></P>);
export const ChevronLeft = (p: IconProps) => (<P {...p}><path d="M14.5 5L8 12l6.5 7" /></P>);
export const ChevronRight = (p: IconProps) => (<P {...p}><path d="M9.5 5L16 12l-6.5 7" /></P>);
export const ArrowRight = (p: IconProps) => (<P {...p}><path d="M4 12h15M13.5 5.5L20 12l-6.5 6.5" /></P>);
export const PlusIcon = (p: IconProps) => (<P {...p}><path d="M12 5v14M5 12h14" /></P>);
export const MinusIcon = (p: IconProps) => (<P {...p}><path d="M5 12h14" /></P>);
export const TrashIcon = (p: IconProps) => (<P {...p}><path d="M4 7h16M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l1 13h9l1-13M10 11v5M14 11v5" /></P>);
export const CheckIcon = (p: IconProps) => (<P {...p}><path d="M4.5 12.5l5 5L19.5 7" /></P>);
export const ShieldIcon = (p: IconProps) => (<P {...p}><path d="M12 3l7 2.6V11c0 4.8-3 8.4-7 10-4-1.6-7-5.2-7-10V5.6L12 3z" /><path d="M9 11.8l2.2 2.2L15.5 9.6" /></P>);
export const LeafIcon = (p: IconProps) => (<P {...p}><path d="M5 19C5 10 11 4.5 20 4c.5 9-5 15-14 15M5 19c3-6 7-9.5 11-11" /></P>);
export const TruckIcon = (p: IconProps) => (<P {...p}><path d="M2.5 6h12v11h-12zM14.5 10h4l3 3v4h-7" /><circle cx="6.5" cy="17.8" r="1.8" /><circle cx="17.5" cy="17.8" r="1.8" /></P>);
export const CashIcon = (p: IconProps) => (<P {...p}><rect x="3" y="6.5" width="18" height="11" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.8h.01M18 14.2h.01" /></P>);
export const ExchangeIcon = (p: IconProps) => (<P {...p}><path d="M4 8h13M13.5 4L18 8l-4.5 4M20 16H7M10.5 12L6 16l4.5 4" /></P>);
export const PackageIcon = (p: IconProps) => (<P {...p}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></P>);
export const BoxHomeIcon = (p: IconProps) => (<P {...p}><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5" /></P>);
export const BuildingIcon = (p: IconProps) => (<P {...p}><rect x="5" y="3.5" width="11" height="17" rx="1" /><path d="M16 10h3v10.5M9 7.5h2M9 11h2M9 14.5h2M5 20.5h16" /></P>);
export const DownloadIcon = (p: IconProps) => (<P {...p}><path d="M12 4v11M7 10.5l5 5 5-5M4.5 20h15" /></P>);
export const PhoneIcon = (p: IconProps) => (<P {...p}><path d="M5 4h4l1.5 4.5L8 10a12.5 12.5 0 0 0 6 6l1.5-2.5L20 15v4a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 3 6.2 2 2 0 0 1 5 4z" /></P>);
export const MapPinIcon = (p: IconProps) => (<P {...p}><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></P>);
export const ChartIcon = (p: IconProps) => (<P {...p}><path d="M4 4v16h16M8 16v-5M12 16V8M16 16v-8" /></P>);
export const GearIcon = (p: IconProps) => (<P {...p}><circle cx="12" cy="12" r="3.2" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></P>);
export const LogoutIcon = (p: IconProps) => (<P {...p}><path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M3.5 12H14M10.5 7.5L14 12l-3.5 4.5" /></P>);
export const EyeIcon = (p: IconProps) => (<P {...p}><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></P>);
export const InstagramIcon = (p: IconProps) => (
  <P {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><path d="M17.2 6.8h.01" /></P>
);
export const FacebookIcon = (p: IconProps) => (
  <P {...p}><path d="M13.8 20.5v-6.9h2.3l.4-2.9h-2.7V8.8c0-.8.3-1.3 1.4-1.3h1.4V4.9c-.3 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v2.3H8.7v2.9h2.3v6.9h2.8z" fill="currentColor" stroke="none" /></P>
);
export const WhatsAppIcon = (p: IconProps) => (
  <P {...p}>
    <path d="M12 3.6a8.4 8.4 0 0 0-7.3 12.7L3.6 20.5l4.3-1.1A8.4 8.4 0 1 0 12 3.6z" />
    <path d="M9.2 8.8c.2-.5.5-.5.7-.5h.6c.2 0 .4 0 .6.5l.9 2.2c.1.2 0 .5-.1.7l-.4.6a7.6 7.6 0 0 0 3.3 3.3l.6-.4c.2-.2.5-.2.7-.1l2.2.9c.5.2.5.5.5.7v.6c0 .2 0 .5-.5.7-2.8.6-7.8-2-9.7-5.6-.7-1.3-.9-2.8-.4-3.6z" fill="currentColor" stroke="none" />
  </P>
);
export const SparkleIcon = (p: IconProps) => (<P {...p}><path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3z" /><path d="M19 15.5l.8 2.7 2.7.8-2.7.8-.8 2.7-.8-2.7-2.7-.8 2.7-.8.8-2.7z" /></P>);
