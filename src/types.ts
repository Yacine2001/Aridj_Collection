export type Lang = 'fr' | 'ar';

export interface ColorVariant {
  id: string;
  colorKey: string; // palette key: noir, beige, emeraude, bordeaux, rose, blanc, or...
  nameFr: string;
  nameAr: string;
  hex: string;
  image: string;
  filter?: string;
  position?: string;
}

export interface Product {
  id: string;
  nameFr: string;
  nameAr: string;
  categoryId: string;
  price: number; // original price in DA
  discount: number; // 0-90 (%)
  sizes: string[];
  stock: 'in' | 'low' | 'out';
  descFr: string;
  descAr: string;
  colors: ColorVariant[];
  images?: string[]; // additional gallery images (product_images)
  isNew?: boolean;
  featured?: boolean;
}

export interface Category {
  id: string;
  nameFr: string;
  nameAr: string;
  image: string;
}

export interface Banner {
  id: string;
  image: string;
  titleFr: string;
  titleAr: string;
  subFr: string;
  subAr: string;
  categoryId: string; // 'all' or category id
}

export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export type DeliveryType = 'home' | 'desk';

export interface Order {
  id: string;
  ref: string;
  customer: string;
  phone: string;
  wilayaCode: number;
  commune: string;
  delivery: DeliveryType;
  itemsSummary: string;
  colorLabel: string;
  sizeLabel: string;
  qty: number;
  total: number; // DA, incl. delivery
  status: OrderStatus;
  date: string; // ISO
  trackingCode?: string | null;
  courierProvider?: string | null;
  courierStatus?: string | null;
  dispatchedAt?: string | null;
  labelUrl?: string | null;
}

export interface ShippingRate {
  wilayaCode: number;
  wilayaNameFr: string;
  wilayaNameAr: string;
  homeFeeDzd: number;
  stopdeskFeeDzd: number;
}

/** Synced commune (Packers DZ geography, served by GET /api/communes). */
export interface CommuneOption {
  wilayaCode: number;
  name: string;
  codePostal: string;
  hasStopDesk: boolean;
}

/** Synced stop desk (Packers DZ geography, served by GET /api/desks). */
export interface DeskOption {
  wilayaCode: number;
  name: string;
  commune: string;
  address: string;
  phone: string;
  mapUrl: string;
  codePostal: string;
}

export interface Review {
  id: string;
  productId: string;
  name: string;
  rating: number; // 1-5
  comment: string;
  date: string;
  verified: boolean;
}

export interface CartItem {
  key: string;
  productId: string;
  colorId: string;
  size: string;
  qty: number;
}

export interface Settings {
  announcementFr: string;
  announcementAr: string;
  taglineFr: string;
  taglineAr: string;
  whatsapp: string;
  instagram: string;
  trustFr?: string[];
  trustAr?: string[];
}

export type View =
  | { type: 'home' }
  | { type: 'product'; productId: string; colorId?: string }
  | { type: 'cart' }
  | { type: 'favorites' }
  | { type: 'admin' }
  | { type: 'success'; orderRefs: string[]; whatsappText: string };

export interface Wilaya {
  code: number;
  fr: string;
  ar: string;
}
