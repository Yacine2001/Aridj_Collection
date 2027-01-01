-- Aridj Collection — D1 initial schema + seed (idempotent)
-- Apply: wrangler d1 migrations apply aridj-collection-db --local   (or --remote without --local)

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_fr TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  description_fr TEXT DEFAULT '',
  description_ar TEXT DEFAULT '',
  category_id TEXT NOT NULL REFERENCES categories(id),
  price_dzd INTEGER NOT NULL DEFAULT 0,
  discount_percent INTEGER NOT NULL DEFAULT 0,
  sizes_json TEXT NOT NULL DEFAULT '["Standard"]',
  stock_status TEXT NOT NULL DEFAULT 'in',
  is_new INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_name_fr TEXT NOT NULL,
  color_name_ar TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#C9A45C',
  image_url TEXT NOT NULL,
  css_filter TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS banners (
  id TEXT PRIMARY KEY,
  image_url TEXT NOT NULL,
  title_fr TEXT NOT NULL DEFAULT '',
  title_ar TEXT NOT NULL DEFAULT '',
  subtitle_fr TEXT NOT NULL DEFAULT '',
  subtitle_ar TEXT NOT NULL DEFAULT '',
  link_url TEXT NOT NULL DEFAULT 'all',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value_fr TEXT DEFAULT '',
  value_ar TEXT DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  wilaya_code INTEGER NOT NULL,
  wilaya_name TEXT NOT NULL DEFAULT '',
  commune TEXT NOT NULL DEFAULT '',
  address TEXT DEFAULT '',
  delivery_type TEXT NOT NULL DEFAULT 'home',
  delivery_fee_dzd INTEGER NOT NULL DEFAULT 0,
  total_dzd INTEGER NOT NULL DEFAULT 0,
  items_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  comment TEXT NOT NULL DEFAULT '',
  is_approved INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS shipping_rates (
  wilaya_code INTEGER PRIMARY KEY,
  wilaya_name_fr TEXT NOT NULL,
  wilaya_name_ar TEXT NOT NULL,
  home_fee_dzd INTEGER NOT NULL DEFAULT 800,
  stopdesk_fee_dzd INTEGER NOT NULL DEFAULT 600,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS courier_settings (
  id INTEGER PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT '',
  api_key TEXT,
  is_active INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, created_at);


-- ================= SEED =================

INSERT OR IGNORE INTO categories (id, slug, name_fr, name_ar, sort_order, is_active) VALUES ('abayas-dubai','abayas-dubai','Abayas Dubaï','عبايات دبي',1,1);
INSERT OR IGNORE INTO categories (id, slug, name_fr, name_ar, sort_order, is_active) VALUES ('abayas-classiques','abayas-classiques','Abayas Classiques','عبايات كلاسيكية',2,1);
INSERT OR IGNORE INTO categories (id, slug, name_fr, name_ar, sort_order, is_active) VALUES ('kimonos','kimonos','Kimonos','كيمونو',3,1);
INSERT OR IGNORE INTO categories (id, slug, name_fr, name_ar, sort_order, is_active) VALUES ('hijabs','hijabs','Hijabs Soie de Médine','حجابات حرير المدينة',4,1);
INSERT OR IGNORE INTO categories (id, slug, name_fr, name_ar, sort_order, is_active) VALUES ('ensembles','ensembles','Ensembles','أطقم نسائية',5,1);
INSERT OR IGNORE INTO categories (id, slug, name_fr, name_ar, sort_order, is_active) VALUES ('accessoires','accessoires','Accessoires','إكسسوارات',6,1);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('abaya-dubai-or','abaya-dubai-or','Abaya Dubaï Broderie Or','عباية دبي بتطريز ذهبي','Abaya dubaiienne fluide en crêpe premium, broderie dorée main. Hijab assorti offert.','عباية دبي انسيابية من كريب فاخر مع تطريز ذهبي يدوي، مع حجاب مطابق هدية.','abayas-dubai',5900,20,'["S","M","L","XL","XXL"]','in',1,1,1,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-dubai-or-1','abaya-dubai-or','Noir','أسود','#211d1a','/images/p-abaya-noir.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-dubai-or-2','abaya-dubai-or','Beige','بيج','#D9C6A5','/images/p-abaya-beige.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-dubai-or-3','abaya-dubai-or','Bordeaux','عنابي','#6d1f2c','/images/p-abaya-bordeaux.jpg',NULL,3);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('abaya-signature-noire','abaya-signature-noire','Abaya Signature Noire Dorée','عباية سوداء بتوقيع ذهبي','Notre pièce signature : abaya noire majestueuse ornée de broderies dorées.','قطعتنا المميزة: عباية سوداء فاخرة بتطريز ذهبي شرقي.','abayas-dubai',7200,15,'["S","M","L","XL","XXL"]','in',0,1,1,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-signature-noire-1','abaya-signature-noire','Noir','أسود','#211d1a','/images/hero-noir.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-signature-noire-2','abaya-signature-noire','Bordeaux','عنابي','#6d1f2c','/images/p-abaya-bordeaux.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-signature-noire-3','abaya-signature-noire','Beige','بيج','#D9C6A5','/images/p-abaya-beige.jpg',NULL,3);
INSERT OR IGNORE INTO product_images (id, product_id, image_url, sort_order) VALUES ('img-abaya-signature-noire-1','abaya-signature-noire','/images/p-abaya-noir.jpg',1);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('abaya-crepe-sable','abaya-crepe-sable','Abaya Crêpe Classique Sable','عباية كريب كلاسيك رملي','Crêpe léger et opaque, coupe droite élégante pour le quotidien. Ne froisse pratiquement pas.','كريب خفيف وغير شفاف، قصّة مستقيمة أنيقة لليوميات.','abayas-classiques',4500,15,'["S","M","L","XL","XXL"]','in',0,0,1,3);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-crepe-sable-1','abaya-crepe-sable','Beige','بيج','#D9C6A5','/images/p-abaya-beige.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-crepe-sable-2','abaya-crepe-sable','Noir','أسود','#211d1a','/images/p-abaya-noir.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-crepe-sable-3','abaya-crepe-sable','Émeraude','زمردي','#17614a','/images/p-kimono-emeraude.jpg',NULL,3);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('abaya-ivoire','abaya-ivoire','Abaya Ivoire Bordure Dorée','عباية عاجية بحاشية ذهبية','Abaya ivoire lumineuse avec fine bordure dorée aux poignets.','عباية عاجية مضيئة بحاشية ذهبية رفيعة على الأكمام.','abayas-classiques',4900,10,'["S","M","L","XL","XXL"]','low',1,0,1,4);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-ivoire-1','abaya-ivoire','Blanc Cassé','أبيض عاجي','#F4EEE2','/images/p-abaya-ivoire.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-ivoire-2','abaya-ivoire','Beige','بيج','#D9C6A5','/images/p-abaya-beige.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-ivoire-3','abaya-ivoire','Rose Poudré','وردي ناعم','#E3B7B0','/images/p-kimono-rose.jpg',NULL,3);
INSERT OR IGNORE INTO product_images (id, product_id, image_url, sort_order) VALUES ('img-abaya-ivoire-1','abaya-ivoire','/images/hero-beige.jpg',1);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('abaya-satin-bordeaux','abaya-satin-bordeaux','Abaya Satin Bordeaux Soirée','عباية ساتان عنابية للسهرة','Satin bordeaux profond au tombé fluide et brillant, allure de soirée.','ساتان عنابي عميق بانسيابية ولمعان جذاب للسهرات.','abayas-classiques',6800,30,'["S","M","L","XL","XXL"]','in',0,1,1,5);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-satin-bordeaux-1','abaya-satin-bordeaux','Bordeaux','عنابي','#6d1f2c','/images/p-abaya-bordeaux.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-satin-bordeaux-2','abaya-satin-bordeaux','Noir','أسود','#211d1a','/images/p-abaya-noir.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-satin-bordeaux-3','abaya-satin-bordeaux','Émeraude','زمردي','#17614a','/images/p-abaya-bordeaux.jpg','hue-rotate(95deg) saturate(1.15) brightness(0.95)',3);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('kimono-emeraude-brode','kimono-emeraude-brode','Kimono Émeraude Brodée','كيمونو زمردي مطرّز','Kimono émeraude ouvert aux broderies dorées délicates.','كيمونو زمردي مفتوح بتطريزات ذهبية ناعمة.','kimonos',5200,25,'["Standard"]','in',0,1,1,6);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-kimono-emeraude-brode-1','kimono-emeraude-brode','Émeraude','زمردي','#17614a','/images/p-kimono-emeraude.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-kimono-emeraude-brode-2','kimono-emeraude-brode','Rose Poudré','وردي ناعم','#E3B7B0','/images/p-kimono-rose.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-kimono-emeraude-brode-3','kimono-emeraude-brode','Noir','أسود','#211d1a','/images/p-abaya-noir.jpg',NULL,3);
INSERT OR IGNORE INTO product_images (id, product_id, image_url, sort_order) VALUES ('img-kimono-emeraude-brode-1','kimono-emeraude-brode','/images/hero-noir.jpg',1);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('kimono-floral-rose','kimono-floral-rose','Kimono Floral Rose Poudré','كيمونو وردي بنقوش زهرية','Kimono long rose poudré à imprimé floral délicat, chiffon léger.','كيمونو طويل وردي ناعم بنقشة زهرية وقماش شيفون خفيف.','kimonos',4800,18,'["Standard"]','in',0,0,1,7);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-kimono-floral-rose-1','kimono-floral-rose','Rose Poudré','وردي ناعم','#E3B7B0','/images/p-kimono-rose.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-kimono-floral-rose-2','kimono-floral-rose','Émeraude','زمردي','#17614a','/images/p-kimono-emeraude.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-kimono-floral-rose-3','kimono-floral-rose','Beige','بيج','#D9C6A5','/images/p-abaya-beige.jpg',NULL,3);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('abaya-emeraude-velours','abaya-emeraude-velours','Abaya Émeraude Velours','عباية مخملية زمردية','Velours émeraude riche aux reflets profonds, garniture dorée.','مخمل زمردي غني بلمعان عميق وحاشية ذهبية.','abayas-dubai',6600,28,'["S","M","L","XL","XXL"]','low',1,0,1,8);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-emeraude-velours-1','abaya-emeraude-velours','Émeraude','زمردي','#17614a','/images/p-kimono-emeraude.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-emeraude-velours-2','abaya-emeraude-velours','Noir','أسود','#211d1a','/images/hero-noir.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-abaya-emeraude-velours-3','abaya-emeraude-velours','Bordeaux','عنابي','#6d1f2c','/images/p-abaya-bordeaux.jpg',NULL,3);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('hijab-medine-rose','hijab-medine-rose','Hijab Soie de Médine Rose Poudré','حجاب حرير المدينة وردي','Soie de Médine authentique : douceur incomparable et tombé majestueux.','حرير المدينة الأصلي: نعومة لا تُضاهى وسقوط مهيب.','hijabs',1800,20,'["Standard"]','in',0,1,1,9);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-hijab-medine-rose-1','hijab-medine-rose','Rose Poudré','وردي ناعم','#E3B7B0','/images/p-hijab-soie.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-hijab-medine-rose-2','hijab-medine-rose','Beige','بيج','#D9C6A5','/images/p-abaya-beige.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-hijab-medine-rose-3','hijab-medine-rose','Noir','أسود','#211d1a','/images/p-hijab-soie.jpg','grayscale(1) brightness(0.42)',3);
INSERT OR IGNORE INTO product_images (id, product_id, image_url, sort_order) VALUES ('img-hijab-medine-rose-1','hijab-medine-rose','/images/p-hijab-soie.jpg',1);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('hijab-jersey-premium','hijab-jersey-premium','Hijab Jersey Premium','حجاب جيرسيه فاخر','Jersey premium extensible qui ne glisse pas, fini impeccable.','جيرسيه فاخر مطّاطي لا ينزلق، بتشطيب مثالي.','hijabs',1500,0,'["Standard"]','in',0,0,1,10);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-hijab-jersey-premium-1','hijab-jersey-premium','Beige','بيج','#D9C6A5','/images/p-hijab-soie.jpg','sepia(0.55) saturate(1.1) brightness(1.12)',1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-hijab-jersey-premium-2','hijab-jersey-premium','Rose Poudré','وردي ناعم','#E3B7B0','/images/p-hijab-soie.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-hijab-jersey-premium-3','hijab-jersey-premium','Blanc Cassé','أبيض عاجي','#F4EEE2','/images/p-hijab-soie.jpg','sepia(0.25) brightness(1.45) saturate(0.6)',3);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('ensemble-sable-2p','ensemble-sable-2p','Ensemble 2 Pièces Sable','طقم قطعتين رملي','Ensemble coordonné sable : abaya fluide et hijab assorti respirant.','طقم متناسق رملي: عباية انسيابية وحجاب مطابق.','ensembles',6400,22,'["S","M","L","XL","XXL"]','in',0,0,1,11);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-ensemble-sable-2p-1','ensemble-sable-2p','Beige','بيج','#D9C6A5','/images/hero-beige.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-ensemble-sable-2p-2','ensemble-sable-2p','Noir','أسود','#211d1a','/images/p-abaya-noir.jpg',NULL,2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-ensemble-sable-2p-3','ensemble-sable-2p','Rose Poudré','وردي ناعم','#E3B7B0','/images/p-kimono-rose.jpg',NULL,3);
INSERT OR IGNORE INTO product_images (id, product_id, image_url, sort_order) VALUES ('img-ensemble-sable-2p-1','ensemble-sable-2p','/images/p-abaya-beige.jpg',1);
INSERT OR IGNORE INTO products (id, slug, title_fr, title_ar, description_fr, description_ar, category_id, price_dzd, discount_percent, sizes_json, stock_status, is_new, is_featured, is_active, sort_order) VALUES ('broche-hijab-doree','broche-hijab-doree','Broche & Coffret Hijabs Soie','بروش وعلبة حجابات حرير','Coffret cadeau : 3 hijabs soie de Médine + broche dorée fleur offerte.','علبة هدية: 3 حجابات حرير المدينة + بروش ذهبي هدية.','accessoires',2100,33,'["Standard"]','in',1,0,1,12);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-broche-hijab-doree-1','broche-hijab-doree','Rose Poudré','وردي ناعم','#E3B7B0','/images/p-accessoires.jpg',NULL,1);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-broche-hijab-doree-2','broche-hijab-doree','Beige','بيج','#D9C6A5','/images/p-accessoires.jpg','sepia(0.3)',2);
INSERT OR IGNORE INTO product_variants (id, product_id, color_name_fr, color_name_ar, color_hex, image_url, css_filter, sort_order) VALUES ('v-broche-hijab-doree-3','broche-hijab-doree','Doré','ذهبي','#C9A45C','/images/p-accessoires.jpg','sepia(0.7) saturate(1.5)',3);

INSERT OR IGNORE INTO banners (id, image_url, title_fr, title_ar, subtitle_fr, subtitle_ar, link_url, sort_order, is_active) VALUES
 ('b1','/images/hero-noir.jpg','Abayas Dubaï','عبايات دبي','Jusqu''à -30% • Broderies dorées','حتى -30% • تطريز ذهبي','abayas-dubai',1,1),
 ('b2','/images/hero-beige.jpg','Nouvelle Collection','التشكيلة الجديدة','Hijabs & Abayas pour femmes 🌸','حجابات وعبايات نسائية 🌸','ensembles',2,1),
 ('b3','/images/p-kimono-emeraude.jpg','Kimonos Brodées','كيمونو مطرّز','L''élégance au quotidien','أناقة كل يوم','kimonos',3,1);

INSERT OR IGNORE INTO store_settings (key, value_fr, value_ar) VALUES
 ('announcement','LIVRAISON 69 WILAYAS • OUVRIR AVANT DE PAYER • ÉCHANGE DE TAILLE ACCEPTÉ','توصيل إلى 69 ولاية 🇩🇿 • يمكن فتح الطلبية وتفقدها قبل الدفع • يقبل استبدال المقاس ويرفض الإرجاع'),
 ('tagline','Hijabs & Abayas pour Femmes 🌸 — L''élégance que vous choisissez, le confort que vous méritez','أناقة تختاريها وراحة تستحقيها'),
 ('whatsapp','213550123456',''),
 ('instagram','https://www.instagram.com/aridjcolletionplus/',''),
 ('trust','Paiement à la livraison\nLivraison 69 wilayas 🇩🇿\nVérifier avant paiement\nÉchange de taille accepté','الدفع عند الاستلام\nطلبات وتوصيل إلى 69 ولاية\nيمكن فتح الطلبية وتفقدها قبل الدفع\nيقبل استبدال المقاس ويرفض الإرجاع');

INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (1,'Adrar','أدرار',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (2,'Chlef','الشلف',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (3,'Laghouat','الأغواط',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (4,'Oum El Bouaghi','أم البواقي',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (5,'Batna','باتنة',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (6,'Béjaïa','بجاية',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (7,'Biskra','بسكرة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (8,'Béchar','بشار',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (9,'Blida','البليدة',500,300,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (10,'Bouira','البويرة',500,300,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (11,'Tamanrasset','تمنراست',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (12,'Tébessa','تبسة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (13,'Tlemcen','تلمسان',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (14,'Tiaret','تيارت',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (15,'Tizi Ouzou','تيزي وزو',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (16,'Alger','الجزائر العاصمة',400,200,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (17,'Djelfa','الجلفة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (18,'Jijel','جيجل',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (19,'Sétif','سطيف',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (20,'Saïda','سعيدة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (21,'Skikda','سكيكدة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (22,'Sidi Bel Abbès','سيدي بلعباس',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (23,'Annaba','عنابة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (24,'Guelma','قالمة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (25,'Constantine','قسنطينة',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (26,'Médéa','المدية',500,300,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (27,'Mostaganem','مستغانم',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (28,'M''Sila','المسيلة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (29,'Mascara','معسكر',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (30,'Ouargla','ورقلة',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (31,'Oran','وهران',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (32,'El Bayadh','البيض',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (33,'Illizi','إليزي',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (34,'Bordj Bou Arréridj','برج بوعريريج',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (35,'Boumerdès','بومرداس',500,300,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (36,'El Tarf','الطارف',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (37,'Tindouf','تندوف',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (38,'Tissemsilt','تيسمسيلت',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (39,'El Oued','الوادي',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (40,'Khenchela','خنشلة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (41,'Souk Ahras','سوق أهراس',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (42,'Tipaza','تيبازة',500,300,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (43,'Mila','ميلة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (44,'Aïn Defla','عين الدفلى',500,300,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (45,'Naâma','النعامة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (46,'Aïn Témouchent','عين تموشنت',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (47,'Ghardaïa','غرداية',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (48,'Relizane','غليزان',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (49,'Timimoun','تيميمون',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (50,'Bordj Badji Mokhtar','برج باجي مختار',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (51,'Ouled Djellal','أولاد جلال',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (52,'Béni Abbès','بني عباس',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (53,'In Salah','عين صالح',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (54,'In Guezzam','عين قزام',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (55,'Touggourt','تقرت',600,400,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (56,'Djanet','جانت',1200,1000,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (57,'El M''Ghair','المغير',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (58,'El Meniaa','المنيعة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (59,'Aflou','أفلو',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (60,'Barika','بريكة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (61,'El Kantara','القنطرة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (62,'Bir El Ater','بئر العاتر',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (63,'El Aricha','العريشة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (64,'Ksar Chellala','قصر الشلالة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (65,'Aïn Ouessara','عين وسارة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (66,'Messaad','مسعد',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (67,'Ksar El Boukhari','قصر البخاري',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (68,'Bou Saâda','بوسعادة',800,600,1);
INSERT OR IGNORE INTO shipping_rates (wilaya_code, wilaya_name_fr, wilaya_name_ar, home_fee_dzd, stopdesk_fee_dzd, is_active) VALUES (69,'El Abiodh Sidi Cheikh','الأبيض سيدي الشيخ',800,600,1);

INSERT OR IGNORE INTO courier_settings (id, provider, api_key, is_active) VALUES (1,'',NULL,0);

INSERT OR IGNORE INTO reviews (id, product_id, customer_name, rating, comment, is_approved, created_at) VALUES ('rev-seed-1','abaya-dubai-or','Amira B. — Alger',5,'Magnifique ! La broderie dorée est encore plus belle en vrai, le tissu est fluide et léger. 🌸',1,datetime('now','-2 days'));
INSERT OR IGNORE INTO reviews (id, product_id, customer_name, rating, comment, is_approved, created_at) VALUES ('rev-seed-2','abaya-dubai-or','Yasmine K. — Sétif',5,'Qualité premium, taille conforme. Je l''ai portée à un mariage, on m''a demandé d''où elle venait !',1,datetime('now','-9 days'));
INSERT OR IGNORE INTO reviews (id, product_id, customer_name, rating, comment, is_approved, created_at) VALUES ('rev-seed-3','kimono-emeraude-brode','Khadidja M. — Touggourt',5,'Le vert émeraude est sublime, les broderies fines. Reçu en 2 jours. شكراً أريج كولكشن 🌸',1,datetime('now','-1 days'));
INSERT OR IGNORE INTO reviews (id, product_id, customer_name, rating, comment, is_approved, created_at) VALUES ('rev-seed-4','hijab-medine-rose','Nour El Houda — Annaba',5,'La vraie soie de Médine, douce et opaque. La couleur rose poudré est exactement comme sur la photo.',1,datetime('now','-3 days'));
INSERT OR IGNORE INTO reviews (id, product_id, customer_name, rating, comment, is_approved, created_at) VALUES ('rev-seed-5','abaya-satin-bordeaux','Rania B. — Ouargla',5,'Le satin bordeaux est d''une élégance rare. J''ai pu vérifier l''article avant paiement, très pro.',1,datetime('now','-6 days'));
INSERT OR IGNORE INTO reviews (id, product_id, customer_name, rating, comment, is_approved, created_at) VALUES ('rev-seed-6','abaya-ivoire','Imane K. — Tipaza',5,'Ivoire lumineux comme sur la photo, la bordure dorée est délicate. Coup de cœur.',1,datetime('now','-2 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-1','AR-1041','Amira Benali','0550123456',16,'Alger','Bab Ezzouar','','home',400,5200,'[{"productId": "seed", "titleFr": "Abaya Dubaï Broderie Or", "titleAr": "عباية دبي بتطريز ذهبي", "colorFr": "Noir", "colorAr": "أسود", "size": "M", "qty": 1, "unitPrice": 4720}]','confirmed',datetime('now','-0 days'),datetime('now','-0 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-2','AR-1042','Yasmine Khelifi','0661234567',19,'Sétif','Sétif Centre','','stopdesk',400,3320,'[{"productId": "seed", "titleFr": "Hijab Soie de Médine Rose Poudré", "titleAr": "حجاب حرير المدينة وردي", "colorFr": "Rose Poudré", "colorAr": "وردي ناعم", "size": "Standard", "qty": 2, "unitPrice": 1440}]','pending',datetime('now','-0 days'),datetime('now','-0 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-3','AR-1043','Meriem Saadi','0553456789',25,'Constantine','Constantine','','home',600,4500,'[{"productId": "seed", "titleFr": "Kimono Émeraude Brodée", "titleAr": "كيمونو زمردي مطرّز", "colorFr": "Émeraude", "colorAr": "زمردي", "size": "Standard", "qty": 1, "unitPrice": 3900}]','confirmed',datetime('now','-1 days'),datetime('now','-1 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-4','AR-1044','Sara Boudiaf','0664567890',6,'Béjaïa','Béjaïa','','stopdesk',400,4225,'[{"productId": "seed", "titleFr": "Abaya Crêpe Classique Sable", "titleAr": "عباية كريب رملي", "colorFr": "Beige", "colorAr": "بيج", "size": "S", "qty": 1, "unitPrice": 3825}]','delivered',datetime('now','-1 days'),datetime('now','-1 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-5','AR-1045','Khadidja Merabet','0775678901',16,'Alger','Hydra','','home',400,5392,'[{"productId": "seed", "titleFr": "Ensemble 2 Pièces Sable", "titleAr": "طقم قطعتين رملي", "colorFr": "Beige", "colorAr": "بيج", "size": "M", "qty": 1, "unitPrice": 4992}]','confirmed',datetime('now','-3 days'),datetime('now','-3 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-6','AR-1046','Aicha Rahmani','0778901234',23,'Annaba','Annaba','','home',800,6920,'[{"productId": "seed", "titleFr": "Abaya Signature Noire Dorée", "titleAr": "عباية سوداء بتوقيع ذهبي", "colorFr": "Noir", "colorAr": "أسود", "size": "M", "qty": 1, "unitPrice": 6120}]','delivered',datetime('now','-5 days'),datetime('now','-5 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-7','AR-1047','Nour El Houda','0667890123',55,'Touggourt','Touggourt','','stopdesk',400,4900,'[{"productId": "seed", "titleFr": "Hijab Jersey Premium", "titleAr": "حجاب جيرسيه فاخر", "colorFr": "Beige", "colorAr": "بيج", "size": "Standard", "qty": 3, "unitPrice": 1500}]','confirmed',datetime('now','-6 days'),datetime('now','-6 days'));
INSERT OR IGNORE INTO orders (id, order_code, customer_name, phone, wilaya_code, wilaya_name, commune, address, delivery_type, delivery_fee_dzd, total_dzd, items_json, status, created_at, updated_at) VALUES ('ord-seed-8','AR-1048','Chaima Zeroual','0774567890',7,'Biskra','Biskra','','home',800,5210,'[{"productId": "seed", "titleFr": "Abaya Ivoire Bordure Dorée", "titleAr": "عباية عاجية", "colorFr": "Blanc Cassé", "colorAr": "أبيض عاجي", "size": "S", "qty": 1, "unitPrice": 4410}]','pending',datetime('now','-9 days'),datetime('now','-9 days'));
