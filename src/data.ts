import type { Banner, Category, Order, Product, Review, Settings, Wilaya, ColorVariant } from './types';

/* ---------------- 69 Wilayas (01-58 + 11 new 59-69, 2026 reform) ---------------- */
export const WILAYAS: Wilaya[] = [
  { code: 1, fr: 'Adrar', ar: 'أدرار' },
  { code: 2, fr: 'Chlef', ar: 'الشلف' },
  { code: 3, fr: 'Laghouat', ar: 'الأغواط' },
  { code: 4, fr: 'Oum El Bouaghi', ar: 'أم البواقي' },
  { code: 5, fr: 'Batna', ar: 'باتنة' },
  { code: 6, fr: 'Béjaïa', ar: 'بجاية' },
  { code: 7, fr: 'Biskra', ar: 'بسكرة' },
  { code: 8, fr: 'Béchar', ar: 'بشار' },
  { code: 9, fr: 'Blida', ar: 'البليدة' },
  { code: 10, fr: 'Bouira', ar: 'البويرة' },
  { code: 11, fr: 'Tamanrasset', ar: 'تمنراست' },
  { code: 12, fr: 'Tébessa', ar: 'تبسة' },
  { code: 13, fr: 'Tlemcen', ar: 'تلمسان' },
  { code: 14, fr: 'Tiaret', ar: 'تيارت' },
  { code: 15, fr: 'Tizi Ouzou', ar: 'تيزي وزو' },
  { code: 16, fr: 'Alger', ar: 'الجزائر العاصمة' },
  { code: 17, fr: 'Djelfa', ar: 'الجلفة' },
  { code: 18, fr: 'Jijel', ar: 'جيجل' },
  { code: 19, fr: 'Sétif', ar: 'سطيف' },
  { code: 20, fr: 'Saïda', ar: 'سعيدة' },
  { code: 21, fr: 'Skikda', ar: 'سكيكدة' },
  { code: 22, fr: 'Sidi Bel Abbès', ar: 'سيدي بلعباس' },
  { code: 23, fr: 'Annaba', ar: 'عنابة' },
  { code: 24, fr: 'Guelma', ar: 'قالمة' },
  { code: 25, fr: 'Constantine', ar: 'قسنطينة' },
  { code: 26, fr: 'Médéa', ar: 'المدية' },
  { code: 27, fr: 'Mostaganem', ar: 'مستغانم' },
  { code: 28, fr: "M'Sila", ar: 'المسيلة' },
  { code: 29, fr: 'Mascara', ar: 'معسكر' },
  { code: 30, fr: 'Ouargla', ar: 'ورقلة' },
  { code: 31, fr: 'Oran', ar: 'وهران' },
  { code: 32, fr: 'El Bayadh', ar: 'البيض' },
  { code: 33, fr: 'Illizi', ar: 'إليزي' },
  { code: 34, fr: 'Bordj Bou Arréridj', ar: 'برج بوعريريج' },
  { code: 35, fr: 'Boumerdès', ar: 'بومرداس' },
  { code: 36, fr: 'El Tarf', ar: 'الطارف' },
  { code: 37, fr: 'Tindouf', ar: 'تندوف' },
  { code: 38, fr: 'Tissemsilt', ar: 'تيسمسيلت' },
  { code: 39, fr: 'El Oued', ar: 'الوادي' },
  { code: 40, fr: 'Khenchela', ar: 'خنشلة' },
  { code: 41, fr: 'Souk Ahras', ar: 'سوق أهراس' },
  { code: 42, fr: 'Tipaza', ar: 'تيبازة' },
  { code: 43, fr: 'Mila', ar: 'ميلة' },
  { code: 44, fr: 'Aïn Defla', ar: 'عين الدفلى' },
  { code: 45, fr: 'Naâma', ar: 'النعامة' },
  { code: 46, fr: 'Aïn Témouchent', ar: 'عين تموشنت' },
  { code: 47, fr: 'Ghardaïa', ar: 'غرداية' },
  { code: 48, fr: 'Relizane', ar: 'غليزان' },
  { code: 49, fr: 'Timimoun', ar: 'تيميمون' },
  { code: 50, fr: 'Bordj Badji Mokhtar', ar: 'برج باجي مختار' },
  { code: 51, fr: 'Ouled Djellal', ar: 'أولاد جلال' },
  { code: 52, fr: 'Béni Abbès', ar: 'بني عباس' },
  { code: 53, fr: 'In Salah', ar: 'عين صالح' },
  { code: 54, fr: 'In Guezzam', ar: 'عين قزام' },
  { code: 55, fr: 'Touggourt', ar: 'تقرت' },
  { code: 56, fr: 'Djanet', ar: 'جانت' },
  { code: 57, fr: "El M'Ghair", ar: 'المغير' },
  { code: 58, fr: 'El Meniaa', ar: 'المنيعة' },
  { code: 59, fr: 'Aflou', ar: 'أفلو' },
  { code: 60, fr: 'Barika', ar: 'بريكة' },
  { code: 61, fr: 'El Kantara', ar: 'القنطرة' },
  { code: 62, fr: 'Bir El Ater', ar: 'بئر العاتر' },
  { code: 63, fr: 'El Aricha', ar: 'العريشة' },
  { code: 64, fr: 'Ksar Chellala', ar: 'قصر الشلالة' },
  { code: 65, fr: 'Aïn Ouessara', ar: 'عين وسارة' },
  { code: 66, fr: 'Messaad', ar: 'مسعد' },
  { code: 67, fr: 'Ksar El Boukhari', ar: 'قصر البخاري' },
  { code: 68, fr: 'Bou Saâda', ar: 'بوسعادة' },
  { code: 69, fr: 'El Abiodh Sidi Cheikh', ar: 'الأبيض سيدي الشيخ' },
];

/** Exact public Instagram URL (used by every Instagram anchor). */
export const INSTAGRAM_URL = 'https://www.instagram.com/aridjcolletionplus/';
export const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61576228733084#';

export function wilayaName(code: number, lang: 'fr' | 'ar'): string {
  const w = WILAYAS.find((x) => x.code === code);
  if (!w) return `${code}`;
  return lang === 'ar' ? w.ar : w.fr;
}

/** Indicative delivery fee (DA) — home delivery; desk = fee - 200 (min 200). */
export function deliveryFee(code: number, type: 'home' | 'desk'): number {
  let home = 800;
  if (code === 16) home = 400;
  else if ([9, 10, 26, 35, 42, 44].includes(code)) home = 500;
  else if ([1, 11, 33, 37, 47, 49, 50, 53, 54, 56].includes(code)) home = 1200;
  else if ([5, 19, 25, 34, 6, 15, 13, 22, 31, 2, 14, 3, 30, 39, 47, 55].includes(code)) home = 600;
  return type === 'desk' ? Math.max(200, home - 200) : home;
}

/* ---------------- Colour palette ---------------- */
export interface PaletteColor { key: string; fr: string; ar: string; hex: string }
export const PALETTE: PaletteColor[] = [
  { key: 'noir', fr: 'Noir', ar: 'أسود', hex: '#211d1a' },
  { key: 'beige', fr: 'Beige', ar: 'بيج', hex: '#D9C6A5' },
  { key: 'emeraude', fr: 'Émeraude', ar: 'زمردي', hex: '#17614a' },
  { key: 'bordeaux', fr: 'Bordeaux', ar: 'عنابي', hex: '#6d1f2c' },
  { key: 'rose', fr: 'Rose Poudré', ar: 'وردي ناعم', hex: '#E3B7B0' },
  { key: 'blanc', fr: 'Blanc Cassé', ar: 'أبيض عاجي', hex: '#F4EEE2' },
  { key: 'gris', fr: 'Gris', ar: 'رمادي', hex: '#8A8580' },
  { key: 'marron', fr: 'Marron', ar: 'بني', hex: '#6B4A35' },
  { key: 'olive', fr: 'Olive', ar: 'زيتوني', hex: '#6B7248' },
  { key: 'or', fr: 'Doré', ar: 'ذهبي', hex: '#C9A45C' },
];
export function paletteOf(key: string): PaletteColor {
  return PALETTE.find((p) => p.key === key) ?? { key, fr: key, ar: key, hex: '#CCCCCC' };
}

const IMG = {
  noir: '/images/p-abaya-noir.jpg',
  noirHero: '/images/hero-noir.jpg',
  beige: '/images/p-abaya-beige.jpg',
  beigeHero: '/images/hero-beige.jpg',
  emeraude: '/images/p-kimono-emeraude.jpg',
  bordeaux: '/images/p-abaya-bordeaux.jpg',
  rose: '/images/p-kimono-rose.jpg',
  hijabRose: '/images/p-hijab-soie.jpg',
  ivoire: '/images/p-abaya-ivoire.jpg',
  accessoires: '/images/p-accessoires.jpg',
};

let vid = 0;
function v(colorKey: string, image: string, filter?: string, position?: string): ColorVariant {
  const p = paletteOf(colorKey);
  return { id: `c${++vid}`, colorKey, nameFr: p.fr, nameAr: p.ar, hex: p.hex, image, filter, position };
}

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const STD = ['Standard'];

/* ---------------- Seed catalogue ---------------- */
export const SEED_CATEGORIES: Category[] = [
  { id: 'abayas-dubai', nameFr: 'Abayas Dubaï', nameAr: 'عبايات دبي', image: IMG.noirHero },
  { id: 'abayas-classiques', nameFr: 'Abayas Classiques', nameAr: 'عبايات كلاسيكية', image: IMG.beige },
  { id: 'kimonos', nameFr: 'Kimonos', nameAr: 'كيمونو', image: IMG.emeraude },
  { id: 'hijabs', nameFr: 'Hijabs Soie de Médine', nameAr: 'حجابات حرير المدينة', image: IMG.hijabRose },
  { id: 'ensembles', nameFr: 'Ensembles', nameAr: 'أطقم نسائية', image: IMG.beigeHero },
  { id: 'accessoires', nameFr: 'Accessoires', nameAr: 'إكسسوارات', image: IMG.accessoires },
];

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'abaya-dubai-or', nameFr: 'Abaya Dubaï Broderie Or', nameAr: 'عباية دبي بتطريز ذهبي',
    categoryId: 'abayas-dubai', price: 5900, discount: 20, sizes: SIZES, stock: 'in', featured: true, isNew: true,
    descFr: 'Abaya dubaiienne fluide en crêpe premium, broderie dorée main aux manches et à l\u2019ouverture. Coupe ample et tombé impeccable, hijab assorti offert.',
    descAr: 'عباية دبي انسيابية من كريب فاخر مع تطريز ذهبي يدوي على الأكمام والفتحة. قصّة واسعة وسقوط مثالي، مع حجاب مطابق هدية.',
    colors: [v('noir', IMG.noir), v('beige', IMG.beige), v('bordeaux', IMG.bordeaux)],
  },
  {
    id: 'abaya-signature-noire', nameFr: 'Abaya Signature Noire Dorée', nameAr: 'عباية سوداء بتوقيع ذهبي',
    categoryId: 'abayas-dubai', price: 7200, discount: 15, sizes: SIZES, stock: 'in', featured: true,
    descFr: 'Notre pièce signature : abaya noire majestueuse ornée de broderies dorées style oriental. Idéale pour les soirées et les occasions spéciales.',
    descAr: 'قطعتنا المميزة: عباية سوداء فاخرة مزينة بتطريز ذهبي شرقي. مثالية للسهرات والمناسبات الخاصة.',
    colors: [v('noir', IMG.noirHero), v('bordeaux', IMG.bordeaux), v('beige', IMG.beige)],
  },
  {
    id: 'abaya-crepe-sable', nameFr: 'Abaya Crêpe Classique Sable', nameAr: 'عباية كريب كلاسيك رملي',
    categoryId: 'abayas-classiques', price: 4500, discount: 15, sizes: SIZES, stock: 'in',
    descFr: 'Le classique indémodable : crêpe léger et opaque, coupe droite élégante pour le quotidien comme pour le travail. Ne froisse pratiquement pas.',
    descAr: 'الكلاسيكية الخالدة: كريب خفيف وغير شفاف، قصّة مستقيمة أنيقة للاستعمال اليومي والعمل. لا يتجعّد تقريباً.',
    colors: [v('beige', IMG.beige), v('noir', IMG.noir), v('emeraude', IMG.emeraude)],
  },
  {
    id: 'abaya-ivoire', nameFr: 'Abaya Ivoire Bordure Dorée', nameAr: 'عباية عاجية بحاشية ذهبية',
    categoryId: 'abayas-classiques', price: 4900, discount: 10, sizes: SIZES, stock: 'low', isNew: true,
    descFr: 'Abaya ivoire lumineuse avec fine bordure dorée aux poignets. Douceur et raffinement pour vos journées ensoleillées.',
    descAr: 'عباية عاجية مضيئة بحاشية ذهبية رفيعة على الأكمام. نعومة ورقيّ لأيامك المشمسة.',
    colors: [v('blanc', IMG.ivoire), v('beige', IMG.beige), v('rose', IMG.rose)],
  },
  {
    id: 'abaya-satin-bordeaux', nameFr: 'Abaya Satin Bordeaux Soirée', nameAr: 'عباية ساتان عنابية للسهرة',
    categoryId: 'abayas-classiques', price: 6800, discount: 30, sizes: SIZES, stock: 'in', featured: true,
    descFr: 'Satin bordeaux profond au tombé fluide et brillant. Une allure de soirée incomparable, parfaite avec des accessoires dorés.',
    descAr: 'ساتان عنابي عميق بانسيابية ولمعان جذاب. إطلالة سهرة لا تُضاهى، مثالية مع إكسسوارات ذهبية.',
    colors: [v('bordeaux', IMG.bordeaux), v('noir', IMG.noir), v('emeraude', IMG.bordeaux, 'hue-rotate(95deg) saturate(1.15) brightness(0.95)')],
  },
  {
    id: 'kimono-emeraude-brode', nameFr: 'Kimono Émeraude Brodée', nameAr: 'كيمونو زمردي مطرّز',
    categoryId: 'kimonos', price: 5200, discount: 25, sizes: ['Standard'], stock: 'in', featured: true,
    descFr: 'Kimono émeraude ouvert aux broderies dorées délicates, à porter sur une robe ou un ensemble. La pièce qui transforme n\u2019importe quelle tenue.',
    descAr: 'كيمونو زمردي مفتوح بتطريزات ذهبية ناعمة، يُرتدى فوق فستان أو طقم. قطعة تحوّل أي إطلالة.',
    colors: [v('emeraude', IMG.emeraude), v('rose', IMG.rose), v('noir', IMG.noir)],
  },
  {
    id: 'kimono-floral-rose', nameFr: 'Kimono Floral Rose Poudré', nameAr: 'كيمونو وردي بنقوش زهرية',
    categoryId: 'kimonos', price: 4800, discount: 18, sizes: ['Standard'], stock: 'in',
    descFr: 'Kimono long rose poudré à imprimé floral délicat, voile de chiffon léger. L\u2019alliée des journées douces et des sorties entre amies.',
    descAr: 'كيمونو طويل وردي ناعم بنقشة زهرية رقيقة وقماش شيفون خفيف. رفيق الأيام الهادئة والخرجات مع الصديقات.',
    colors: [v('rose', IMG.rose), v('emeraude', IMG.emeraude), v('beige', IMG.beige)],
  },
  {
    id: 'abaya-emeraude-velours', nameFr: 'Abaya Émeraude Velours', nameAr: 'عباية مخملية زمردية',
    categoryId: 'abayas-dubai', price: 6600, discount: 28, sizes: SIZES, stock: 'low', isNew: true,
    descFr: 'Velours émeraude riche aux reflets profonds, garniture dorée. Chaleur douce et présence majestueuse pour l\u2019hiver.',
    descAr: 'مخمل زمردي غني بلمعان عميق وحاشية ذهبية. دفء ناعم وحضور مهيب لفصل الشتاء.',
    colors: [v('emeraude', IMG.emeraude), v('noir', IMG.noirHero), v('bordeaux', IMG.bordeaux)],
  },
  {
    id: 'hijab-medine-rose', nameFr: 'Hijab Soie de Médine Rose Poudré', nameAr: 'حجاب حرير المدينة وردي',
    categoryId: 'hijabs', price: 1800, discount: 20, sizes: STD, stock: 'in', featured: true,
    descFr: 'Soie de Médine authentique : douceur incomparable, tombé majestueux et brillance délicate. Le hijab préféré de nos clientes.',
    descAr: 'حرير المدينة الأصلي: نعومة لا تُضاهى، سقوط مهيب ولمعان ناعم. الحجاب المفضل لدى زبوناتنا.',
    colors: [
      v('rose', IMG.hijabRose),
      v('beige', IMG.beige, undefined, 'top center'),
      v('noir', IMG.hijabRose, 'grayscale(1) brightness(0.42)'),
    ],
  },
  {
    id: 'hijab-jersey-premium', nameFr: 'Hijab Jersey Premium', nameAr: 'حجاب جيرسيه فاخر',
    categoryId: 'hijabs', price: 1500, discount: 0, sizes: STD, stock: 'in',
    descFr: 'Jersey premium extensible qui ne glisse pas, fini impeccable. Parfait pour le quotidien, le travail et le sport doux.',
    descAr: 'جيرسيه فاخر مطّاطي لا ينزلق، بتشطيب مثالي. مثالي للحياة اليومية والعمل.',
    colors: [
      v('beige', IMG.hijabRose, 'sepia(0.55) saturate(1.1) brightness(1.12)', 'top center'),
      v('rose', IMG.hijabRose),
      v('blanc', IMG.hijabRose, 'sepia(0.25) brightness(1.45) saturate(0.6)'),
    ],
  },
  {
    id: 'ensemble-sable-2p', nameFr: 'Ensemble 2 Pièces Sable', nameAr: 'طقم قطعتين رملي',
    categoryId: 'ensembles', price: 6400, discount: 22, sizes: SIZES, stock: 'in',
    descFr: 'Ensemble coordonné sable : abaya fluide et hijab assorti en tissu respirant. L\u2019élégance sans effort, du matin au soir.',
    descAr: 'طقم متناسق رملي: عباية انسيابية وحجاب مطابق من قماش يتنفس. أناقة بلا مجهود من الصباح حتى المساء.',
    colors: [v('beige', IMG.beigeHero), v('noir', IMG.noir), v('rose', IMG.rose)],
  },
  {
    id: 'broche-hijab-doree', nameFr: 'Broche & Coffret Hijabs Soie', nameAr: 'بروش وعلبة حجابات حرير',
    categoryId: 'accessoires', price: 2100, discount: 33, sizes: STD, stock: 'in', isNew: true,
    descFr: 'Coffret cadeau : 3 hijabs en soie de Médine (rose, sable, noir) + broche dorée fleur offerte. Le cadeau parfait pour elle.',
    descAr: 'علبة هدية: 3 حجابات من حرير المدينة (وردي، رملي، أسود) + بروش ذهبي على شكل وردة هدية. الهدية المثالية لها.',
    colors: [v('rose', IMG.accessoires), v('beige', IMG.accessoires, 'sepia(0.3)'), v('or', IMG.accessoires, 'sepia(0.7) saturate(1.5)')],
  },
];

export const SEED_BANNERS: Banner[] = [
  { id: 'b1', image: IMG.noirHero, titleFr: 'Abayas Dubaï', titleAr: 'عبايات دبي', subFr: 'Jusqu\u2019à -30% • Broderies dorées', subAr: 'حتى -30% • تطريز ذهبي', categoryId: 'abayas-dubai' },
  { id: 'b2', image: IMG.beigeHero, titleFr: 'Nouvelle Collection', titleAr: 'التشكيلة الجديدة', subFr: 'Hijabs & Abayas pour femmes 🌸', subAr: 'حجابات وعبايات نسائية 🌸', categoryId: 'ensembles' },
  { id: 'b3', image: IMG.emeraude, titleFr: 'Kimonos Brodées', titleAr: 'كيمونو مطرّز', subFr: 'L\u2019élégance au quotidien', subAr: 'أناقة كل يوم', categoryId: 'kimonos' },
];

export const SEED_SETTINGS: Settings = {
  announcementFr: 'LIVRAISON 69 WILAYAS • OUVRIR AVANT DE PAYER • ÉCHANGE DE TAILLE ACCEPTÉ',
  announcementAr: 'توصيل إلى 69 ولاية 🇩🇿 • يمكن فتح الطلبية وتفقدها قبل الدفع • يقبل استبدال المقاس ويرفض الإرجاع',
  taglineFr: 'Hijabs & Abayas pour Femmes 🌸 — L\u2019élégance que vous choisissez, le confort que vous méritez',
  taglineAr: 'أناقة تختاريها وراحة تستحقيها',
  whatsapp: '213550123456',
  instagram: INSTAGRAM_URL,
  trustFr: ['Paiement à la livraison', 'Livraison 69 wilayas 🇩🇿', 'Vérifier avant paiement', 'Échange de taille accepté'],
  trustAr: ['الدفع عند الاستلام', 'طلبات وتوصيل إلى 69 ولاية', 'يمكن فتح الطلبية وتفقدها قبل الدفع', 'يقبل استبدال المقاس ويرفض الإرجاع'],
};

function daysAgo(n: number, hour = 11, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const pad2 = (n: number) => String(n).padStart(2, '0');

interface OrderSeed { name: string; phone: string; wilaya: number; commune: string; delivery: 'home' | 'desk'; modelFr: string; modelAr: string; color: string; size: string; qty: number; total: number; status: Order['status']; days: number; hour: number }
const ORDER_SEEDS: OrderSeed[] = [
  { name: 'Amira Benali', phone: '0550123456', wilaya: 16, commune: 'Bab Ezzouar', delivery: 'home', modelFr: 'Abaya Dubaï Broderie Or', modelAr: 'عباية دبي بتطريز ذهبي', color: 'Noir', size: 'M', qty: 1, total: 5200, status: 'confirmed', days: 0, hour: 9 },
  { name: 'Yasmine Khelifi', phone: '0661234567', wilaya: 19, commune: 'Sétif Centre', delivery: 'desk', modelFr: 'Hijab Soie de Médine Rose Poudré', modelAr: 'حجاب حرير المدينة وردي', color: 'Rose Poudré', size: 'Standard', qty: 2, total: 3320, status: 'pending', days: 0, hour: 12 },
  { name: 'Fatima Zohra Mansouri', phone: '0772345678', wilaya: 31, commune: 'Oran Centre', delivery: 'home', modelFr: 'Abaya Satin Bordeaux Soirée', modelAr: 'عباية ساتان عنابية', color: 'Bordeaux', size: 'L', qty: 1, total: 5360, status: 'pending', days: 0, hour: 15 },
  { name: 'Meriem Saadi', phone: '0553456789', wilaya: 25, commune: 'Constantine', delivery: 'home', modelFr: 'Kimono Émeraude Brodée', modelAr: 'كيمونو زمردي مطرّز', color: 'Émeraude', size: 'Standard', qty: 1, total: 4500, status: 'confirmed', days: 1, hour: 10 },
  { name: 'Sara Boudiaf', phone: '0664567890', wilaya: 6, commune: 'Béjaïa', delivery: 'desk', modelFr: 'Abaya Crêpe Classique Sable', modelAr: 'عباية كريب رملي', color: 'Beige', size: 'S', qty: 1, total: 4225, status: 'delivered', days: 1, hour: 13 },
  { name: 'Khadidja Merabet', phone: '0775678901', wilaya: 16, commune: 'Hydra', delivery: 'home', modelFr: 'Ensemble 2 Pièces Sable', modelAr: 'طقم قطعتين رملي', color: 'Beige', size: 'M', qty: 1, total: 5392, status: 'confirmed', days: 1, hour: 16 },
  { name: 'Lina Cherif', phone: '0556789012', wilaya: 9, commune: 'Blida', delivery: 'home', modelFr: 'Abaya Dubaï Broderie Or', modelAr: 'عباية دبي بتطريز ذهبي', color: 'Beige', size: 'XL', qty: 1, total: 5220, status: 'pending', days: 1, hour: 18 },
  { name: 'Nour El Houda', phone: '0667890123', wilaya: 55, commune: 'Touggourt', delivery: 'desk', modelFr: 'Hijab Jersey Premium', modelAr: 'حجاب جيرسيه فاخر', color: 'Beige', size: 'Standard', qty: 3, total: 4900, status: 'delivered', days: 3, hour: 11 },
  { name: 'Aicha Rahmani', phone: '0778901234', wilaya: 23, commune: 'Annaba', delivery: 'home', modelFr: 'Abaya Signature Noire Dorée', modelAr: 'عباية سوداء بتوقيع ذهبي', color: 'Noir', size: 'M', qty: 1, total: 6920, status: 'confirmed', days: 3, hour: 14 },
  { name: 'Rania Bouzid', phone: '0559012345', wilaya: 30, commune: 'Ouargla', delivery: 'home', modelFr: 'Kimono Floral Rose Poudré', modelAr: 'كيمونو وردي', color: 'Rose Poudré', size: 'Standard', qty: 1, total: 4536, status: 'delivered', days: 3, hour: 9 },
  { name: 'Hiba Cherif', phone: '0660123456', wilaya: 15, commune: 'Tizi Ouzou', delivery: 'desk', modelFr: 'Abaya Émeraude Velours', modelAr: 'عباية مخملية زمردية', color: 'Émeraude', size: 'L', qty: 1, total: 5008, status: 'confirmed', days: 5, hour: 12 },
  { name: 'Manel Touati', phone: '0771234567', wilaya: 5, commune: 'Batna', delivery: 'home', modelFr: 'Abaya Crêpe Classique Sable', modelAr: 'عباية كريب رملي', color: 'Noir', size: 'M', qty: 2, total: 8250, status: 'delivered', days: 5, hour: 15 },
  { name: 'Syrine Belaid', phone: '0552345678', wilaya: 35, commune: 'Boumerdès', delivery: 'home', modelFr: 'Hijab Soie de Médine Rose Poudré', modelAr: 'حجاب حرير المدينة وردي', color: 'Noir', size: 'Standard', qty: 1, total: 1940, status: 'cancelled', days: 6, hour: 10 },
  { name: 'Imane Kaci', phone: '0663456789', wilaya: 42, commune: 'Tipaza', delivery: 'desk', modelFr: 'Broche & Coffret Hijabs Soie', modelAr: 'بروش وعلبة حجابات حرير', color: 'Rose Poudré', size: 'Standard', qty: 1, total: 1707, status: 'delivered', days: 6, hour: 17 },
  { name: 'Chaima Zeroual', phone: '0774567890', wilaya: 7, commune: 'Biskra', delivery: 'home', modelFr: 'Abaya Ivoire Bordure Dorée', modelAr: 'عباية عاجية', color: 'Blanc Cassé', size: 'S', qty: 1, total: 5210, status: 'confirmed', days: 9, hour: 11 },
  { name: 'Loubna Haddad', phone: '0555678901', wilaya: 13, commune: 'Tlemcen', delivery: 'home', modelFr: 'Abaya Dubaï Broderie Or', modelAr: 'عباية دبي بتطريز ذهبي', color: 'Noir', size: 'XXL', qty: 1, total: 5320, status: 'delivered', days: 12, hour: 13 },
  { name: 'Ines Belkacem', phone: '0666789012', wilaya: 27, commune: 'Mostaganem', delivery: 'desk', modelFr: 'Kimono Émeraude Brodée', modelAr: 'كيمونو زمردي مطرّز', color: 'Rose Poudré', size: 'Standard', qty: 1, total: 4300, status: 'confirmed', days: 14, hour: 16 },
  { name: 'Asma Guerroudj', phone: '0777890123', wilaya: 2, commune: 'Chlef', delivery: 'home', modelFr: 'Abaya Satin Bordeaux Soirée', modelAr: 'عباية ساتان عنابية', color: 'Bordeaux', size: 'M', qty: 1, total: 5460, status: 'delivered', days: 18, hour: 10 },
  { name: 'Rim Abdellaoui', phone: '0558901234', wilaya: 44, commune: 'Aïn Defla', delivery: 'home', modelFr: 'Ensemble 2 Pièces Sable', modelAr: 'طقم قطعتين رملي', color: 'Noir', size: 'L', qty: 1, total: 5492, status: 'pending', days: 21, hour: 14 },
  { name: 'Dounia Meziane', phone: '0669012345', wilaya: 18, commune: 'Jijel', delivery: 'desk', modelFr: 'Hijab Soie de Médine Rose Poudré', modelAr: 'حجاب حرير المدينة وردي', color: 'Beige', size: 'Standard', qty: 2, total: 3280, status: 'confirmed', days: 26, hour: 12 },
];

export function seedOrders(): Order[] {
  return ORDER_SEEDS.map((s, i) => ({
    id: `ord-seed-${i + 1}`,
    ref: `AR-${String(1041 + i)}`,
    customer: s.name,
    phone: s.phone,
    wilayaCode: s.wilaya,
    commune: s.commune,
    delivery: s.delivery,
    itemsSummary: s.modelFr,
    colorLabel: `${s.modelFr} — ${s.color}`,
    sizeLabel: s.size,
    qty: s.qty,
    total: s.total,
    status: s.status,
    date: daysAgo(s.days, s.hour, 5 * (i % 12)),
  }));
}

let rid = 0;
function r(productId: string, name: string, rating: number, comment: string, days: number, verified = true): Review {
  return { id: `rev-seed-${++rid}`, productId, name, rating, comment, date: daysAgo(days, 12, 15), verified };
}
export const SEED_REVIEWS: Review[] = [
  r('abaya-dubai-or', 'Amira B. — Alger', 5, 'Magnifique ! La broderie dorée est encore plus belle en vrai, le tissu est fluide et léger. J\u2019ai pu ouvrir le colis avant de payer, merci Aridj 🌸', 2),
  r('abaya-dubai-or', 'Yasmine K. — Sétif', 5, 'Qualité premium, taille conforme. Je l\u2019ai portée à un mariage, on m\u2019a demandé d\u2019où elle venait !', 9),
  r('abaya-dubai-or', 'Fatima Z.', 4, 'Très belle abaya, livraison rapide à Oran. Je recommande, juste prévoir une taille au-dessus si vous aimez le très ample.', 15),
  r('abaya-signature-noire', 'Meriem S. — Constantine', 5, 'Une pièce digne des grandes marques. Le noir est profond, les dorures raffinées. Service client adorable sur Instagram.', 4),
  r('abaya-signature-noire', 'Sara B. — Béjaïa', 5, 'Je cherchais une abaya noire élégante pour les soirées, je l\u2019ai trouvée. Le tombé est parfait.', 12),
  r('kimono-emeraude-brode', 'Khadidja M. — Touggourt', 5, 'Le vert émeraude est sublime, les broderies fines. Reçu en 2 jours. شكراً أريج كولكشن 🌸', 1),
  r('kimono-emeraude-brode', 'Lina C. — Blida', 4, 'Très joli kimono, léger et agréable. Je le porte sur une robe blanche, parfait pour l\u2019été.', 7),
  r('hijab-medine-rose', 'Nour El Houda — Annaba', 5, 'La vraie soie de Médine, douce et opaque. La couleur rose poudré est exactement comme sur la photo.', 3),
  r('hijab-medine-rose', 'Aicha R. — Hydra', 5, 'Mon 3ème hijab chez Aridj, toujours aussi satisfaite. Ne glisse pas du tout.', 18),
  r('abaya-satin-bordeaux', 'Rania B. — Ouargla', 5, 'Le satin bordeaux est d\u2019une élégance rare. J\u2019ai pu vérifier l\u2019article avant paiement, très pro.', 6),
  r('abaya-crepe-sable', 'Chaima Z. — Biskra', 4, 'Parfait pour le travail : léger, ne froisse pas. La taille L correspond bien.', 5),
  r('ensemble-sable-2p', 'Hiba C. — Tizi Ouzou', 5, 'Ensemble très confortable, le hijab assorti est un vrai plus. Merci pour l\u2019échange de taille rapide.', 8),
  r('abaya-ivoire', 'Imane K. — Tipaza', 5, 'Ivoire lumineux comme sur la photo, la bordure dorée est délicate. Coup de cœur.', 2),
  r('kimono-floral-rose', 'Syrine B. — Boumerdès', 4, 'Imprimé floral très doux, tissu aérien. Idéal pour les sorties.', 11),
  r('hijab-jersey-premium', 'Manel T. — Batna', 5, 'Le jersey ne glisse vraiment pas, parfait au quotidien. J\u2019en ai pris 3 couleurs.', 13),
  r('broche-hijab-doree', 'Loubna H. — Tlemcen', 5, 'Coffret offert à ma sœur, elle l\u2019a adoré. La broche dorée est très fine.', 16),
];

export function fmtDA(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR').replace(/\u202F/g, ' ')} DA`;
}
/** Offline seed of shipping rates (mirrors the D1 seed); replaced by synced rates in API mode. */
export function seededShippingRates() {
  return WILAYAS.map((w) => ({
    wilayaCode: w.code,
    wilayaNameFr: w.fr,
    wilayaNameAr: w.ar,
    homeFeeDzd: deliveryFee(w.code, 'home'),
    stopdeskFeeDzd: deliveryFee(w.code, 'desk'),
  }));
}

export function finalPrice(p: { price: number; discount: number }): number {
  return Math.round((p.price * (100 - (p.discount || 0))) / 100);
}
export { pad2 };
