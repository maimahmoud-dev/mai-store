'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'store.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT DEFAULT '',
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  price REAL NOT NULL,
  cost REAL,
  compare_at_price REAL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  image_url TEXT DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS shipping_zones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  governorate TEXT NOT NULL UNIQUE,
  fee REAL NOT NULL,
  free_over REAL,
  eta_days TEXT DEFAULT '2-4'
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'Direct',
  governorate TEXT NOT NULL,
  address TEXT NOT NULL,
  notes TEXT DEFAULT '',
  subtotal REAL NOT NULL,
  shipping_fee REAL NOT NULL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  qty INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
`);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

const CATEGORIES = [
  { name: '\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a\u0627\u062a', slug: 'electronics', tagline: '\u0623\u062c\u0647\u0632\u0629 \u0648\u0635\u0648\u062a\u064a\u0627\u062a \u0648\u0645\u0644\u062d\u0642\u0627\u062a', sort_order: 1 },
  { name: '\u0634\u0646\u0637 \u0648\u0623\u062d\u0630\u064a\u0629', slug: 'bags-shoes', tagline: '\u062c\u0644\u062f \u0637\u0628\u064a\u0639\u064a \u0648\u062a\u0635\u0627\u0645\u064a\u0645 \u064a\u0648\u0645\u064a\u0629', sort_order: 2 },
  { name: '\u0633\u0627\u0639\u0627\u062a', slug: 'watches', tagline: '\u0643\u0644\u0627\u0633\u064a\u0643 \u0648\u0631\u064a\u0627\u0636\u064a\u0629 \u0648\u0630\u0643\u064a\u0629', sort_order: 3 },
  { name: '\u0623\u0632\u064a\u0627\u0621 \u0648\u0625\u0643\u0633\u0633\u0648\u0627\u0631\u0627\u062a', slug: 'fashion', tagline: '\u0642\u0637\u0639 \u0623\u0633\u0627\u0633\u064a\u0629 \u0648\u0625\u0643\u0633\u0633\u0648\u0627\u0631\u0627\u062a', sort_order: 4 }
];

const PRODUCTS = [
  ['\u0633\u0645\u0627\u0639\u0627\u062a \u0644\u0627\u0633\u0644\u0643\u064a\u0629 \u0628\u0631\u0648', 'wireless-headphones-pro', 'electronics', 2350, 2890, 15, '/products/headphones-yellow.jpg', '\u0639\u0632\u0644 \u0636\u0648\u0636\u0627\u0621 \u0646\u0634\u0637\u060c \u0628\u0637\u0627\u0631\u064a\u0629 \u062a\u0635\u0644 \u0644\u0640 30 \u0633\u0627\u0639\u0629\u060c \u0648\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646 \u0645\u0632\u062f\u0648\u062c \u0644\u0644\u0645\u0643\u0627\u0644\u0645\u0627\u062a.', 1, 1],
  ['\u0633\u0645\u0627\u0639\u0629 \u0633\u062a\u0648\u062f\u064a\u0648 \u0633\u0648\u062f\u0627\u0621', 'studio-headphones-black', 'electronics', 1790, null, 11, '/products/headphones-black.jpg', '\u0635\u0648\u062a \u0645\u062a\u0648\u0627\u0632\u0646 \u0648\u0648\u0633\u0627\u0626\u062f \u0645\u0631\u064a\u062d\u0629 \u0644\u062c\u0644\u0633\u0627\u062a \u0627\u0644\u0639\u0645\u0644 \u0627\u0644\u0637\u0648\u064a\u0644\u0629.', 0, 0],
  ['\u0647\u0627\u062a\u0641 \u0630\u0643\u064a 128 \u062c\u064a\u062c\u0627', 'smartphone-128', 'electronics', 18900, 20500, 7, '/products/phone.jpg', '\u0634\u0627\u0634\u0629 6.1 \u0628\u0648\u0635\u0629\u060c \u0628\u0637\u0627\u0631\u064a\u0629 \u062a\u062f\u0648\u0645 \u064a\u0648\u0645 \u0643\u0627\u0645\u0644\u060c \u0648\u0636\u0645\u0627\u0646 \u0633\u0646\u0629.', 0, 1],
  ['\u0644\u0627\u0628\u062a\u0648\u0628 14 \u0628\u0648\u0635\u0629', 'laptop-14', 'electronics', 24500, 27900, 5, '/products/laptop.jpg', '\u0645\u0639\u0627\u0644\u062c \u062c\u064a\u0644 \u062c\u062f\u064a\u062f\u060c 16 \u062c\u064a\u062c\u0627 \u0631\u0627\u0645\u060c \u0648\u0634\u0627\u0634\u0629 IPS \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u062a\u0635\u0645\u064a\u0645 \u0648\u0627\u0644\u0628\u0631\u0645\u062c\u0629.', 1, 1],
  ['\u0645\u0627\u0648\u0633 \u0644\u0627\u0633\u0644\u0643\u064a', 'wireless-mouse', 'electronics', 690, 850, 30, '/products/mouse.jpg', '\u0627\u062a\u0635\u0627\u0644 2.4 \u062c\u064a\u062c\u0627\u0647\u0631\u062a\u0632\u060c \u0628\u0637\u0627\u0631\u064a\u0629 \u062a\u062f\u0648\u0645 \u0634\u0647\u0631\u064a\u0646\u060c \u0648\u062a\u0635\u0645\u064a\u0645 \u0645\u0631\u064a\u062d \u0644\u0644\u064a\u062f.', 0, 0],
  ['\u0634\u0646\u0637\u0629 \u0638\u0647\u0631 \u0644\u0644\u0627\u0628\u062a\u0648\u0628', 'leather-backpack', 'bags-shoes', 1850, 2200, 9, '/products/backpack.jpg', '\u0634\u0646\u0637\u0629 \u0638\u0647\u0631 \u0628\u062c\u064a\u0648\u0628 \u0645\u0646\u0638\u0645\u0629\u060c \u062a\u0633\u062a\u0648\u0639\u0628 \u0644\u0627\u0628\u062a\u0648\u0628 \u062d\u062a\u0649 15 \u0628\u0648\u0635\u0629.', 1, 1],
  ['\u062d\u0630\u0627\u0621 \u0643\u0644\u0627\u0633\u064a\u0643 \u062c\u0644\u062f', 'leather-shoes', 'bags-shoes', 1990, 2400, 14, '/products/shoes-leather.jpg', '\u062c\u0644\u062f \u0637\u0628\u064a\u0639\u064a \u0648\u0646\u0639\u0644 \u0645\u0631\u0646\u060c \u0645\u0642\u0627\u0633\u0627\u062a 39 \u0625\u0644\u0649 45.', 1, 0],
  ['\u0634\u0646\u0637\u0629 \u064a\u062f \u062d\u0645\u0631\u0627\u0621', 'red-handbag', 'bags-shoes', 1290, 1550, 12, '/products/bag-red.jpg', '\u0634\u0646\u0637\u0629 \u064a\u062f \u0628\u062d\u0632\u0627\u0645 \u0642\u0627\u0628\u0644 \u0644\u0644\u062a\u0639\u062f\u064a\u0644 \u0648\u062c\u064a\u0628 \u062f\u0627\u062e\u0644\u064a.', 0, 1],
  ['\u062d\u0630\u0627\u0621 \u0631\u064a\u0627\u0636\u064a \u062e\u0641\u064a\u0641', 'sneakers-light', 'bags-shoes', 2150, null, 6, '/products/sneakers.jpg', '\u062d\u0630\u0627\u0621 \u062e\u0641\u064a\u0641 \u0628\u0646\u0639\u0644 \u0645\u0631\u0646\u060c \u0645\u0642\u0627\u0633\u0627\u062a 38 \u0625\u0644\u0649 44.', 1, 1],
  ['\u0633\u0627\u0639\u0629 \u0643\u0644\u0627\u0633\u064a\u0643 \u062c\u0644\u062f', 'classic-watch', 'watches', 3200, 3900, 8, '/products/watch-classic.jpg', '\u0633\u0627\u0639\u0629 \u0628\u062d\u0631\u0643\u0629 \u0643\u0648\u0627\u0631\u062a\u0632 \u0648\u0633\u0648\u0627\u0631 \u062c\u0644\u062f \u0637\u0628\u064a\u0639\u064a\u060c \u0645\u0642\u0627\u0648\u0645\u0629 \u0644\u0644\u0645\u0627\u0621 30 \u0645\u062a\u0631.', 1, 1],
  ['\u0633\u0627\u0639\u0629 \u0643\u0631\u0648\u0646\u0648\u063a\u0631\u0627\u0641', 'chronograph-watch', 'watches', 4500, 5200, 4, '/products/watch-chrono.jpg', '\u0633\u062a\u064a\u0644 \u0627\u0633\u062a\u0627\u0646\u0644\u0633\u060c \u062b\u0644\u0627\u062b \u0639\u062f\u0627\u062f\u0627\u062a \u0641\u0631\u0639\u064a\u0629\u060c \u0648\u062d\u0631\u0643\u0629 \u0623\u0648\u062a\u0648\u0645\u0627\u062a\u064a\u0643.', 1, 0],
  ['\u0633\u0627\u0639\u0629 \u0631\u064a\u0627\u0636\u064a\u0629', 'sport-watch', 'watches', 2100, null, 13, '/products/watch-sport.jpg', '\u0645\u0642\u0627\u0648\u0645\u0629 \u0644\u0644\u0645\u0627\u0621 \u062d\u062a\u0649 50 \u0645\u062a\u0631\u060c \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0627\u0644\u0631\u064a\u0627\u0636\u064a \u0627\u0644\u064a\u0648\u0645\u064a.', 0, 0],
  ['\u0633\u0627\u0639\u0629 \u0630\u0643\u064a\u0629', 'smart-watch', 'watches', 2900, 3400, 18, '/products/smartwatch.jpg', '\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u062e\u0637\u0648\u0627\u062a \u0648\u0646\u0628\u0636\u0627\u062a \u0627\u0644\u0642\u0644\u0628\u060c \u0628\u0637\u0627\u0631\u064a\u0629 7 \u0623\u064a\u0627\u0645\u060c \u0648\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0627\u0644\u0645\u0648\u0628\u0627\u064a\u0644.', 1, 1],
  ['\u062a\u064a\u0634\u064a\u0631\u062a \u0642\u0637\u0646\u064a \u0623\u0633\u0627\u0633\u064a', 'cotton-tshirt', 'fashion', 390, 480, 55, '/products/tshirt.jpg', '\u0642\u0637\u0646 \u0645\u0635\u0631\u064a 100%\u060c \u0645\u0642\u0627\u0633\u0627\u062a S \u0625\u0644\u0649 XXL\u060c \u0648\u064a\u0623\u062a\u064a \u0628\u0623\u0643\u062b\u0631 \u0645\u0646 \u0644\u0648\u0646.', 1, 0],
  ['\u0646\u0638\u0627\u0631\u0629 \u0634\u0645\u0633\u064a\u0629 \u0633\u0648\u062f\u0627\u0621', 'sunglasses-black', 'fashion', 890, 1100, 22, '/products/sunglasses-black.jpg', '\u0639\u062f\u0633\u0627\u062a UV400 \u0648\u0625\u0637\u0627\u0631 \u062e\u0641\u064a\u0641\u060c \u062a\u0623\u062a\u064a \u0628\u062c\u0631\u0627\u0628 \u0645\u062d\u0645\u064a.', 0, 0],
  ['\u0646\u0638\u0627\u0631\u0629 \u0634\u0645\u0633\u064a\u0629 \u062f\u0627\u0626\u0631\u064a\u0629', 'sunglasses-round', 'fashion', 950, null, 16, '/products/sunglasses-round.jpg', '\u0625\u0637\u0627\u0631 \u0645\u0639\u062f\u0646\u064a \u0631\u0642\u064a\u0642 \u0648\u0639\u062f\u0633\u0627\u062a \u0645\u0644\u0648\u0646\u0629\u060c \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u0635\u064a\u0641.', 0, 1],
  ['\u0623\u0642\u0631\u0627\u0637 \u0628\u062d\u062c\u0631 \u0643\u0631\u064a\u0645', 'gemstone-earrings', 'fashion', 1150, 1400, 10, '/products/earrings.jpg', '\u0623\u0642\u0631\u0627\u0637 \u064a\u062f\u0648\u064a\u0629 \u0628\u0623\u062d\u062c\u0627\u0631 \u0637\u0628\u064a\u0639\u064a\u0629\u060c \u0648\u062a\u0639\u062a\u0645\u062f \u0639\u0644\u0649 \u0627\u0644\u0630\u0648\u0642 \u0627\u0644\u0634\u062e\u0635\u064a.', 0, 1]
];

const ZONES = [
  ['القاهرة', 60, 1500, '1-2'],
  ['الجيزة', 60, 1500, '1-2'],
  ['الإسكندرية', 70, 1800, '2-3'],
  ['الدقهلية', 65, 1500, '2-3'],
  ['الشرقية', 70, 1800, '2-4'],
  ['الغربية', 70, 1800, '2-4'],
  ['أسيوط', 85, 2500, '3-5'],
  ['أسوان', 95, 3000, '4-6'],
  ['البحر الأحمر', 95, 3000, '4-6'],
  ['مطروح', 95, 3000, '4-6']
];

const DEMO_ORDERS = [
  ['سارة عبد الرحمن', '01001234567', 'القاهرة', '14 شارع مصطفى النحاس، مدينة نصر، الدور الثالث', 'delivered', -13],
  ['محمد سمير', '01122334455', 'الدقهلية', '7 شارع الجيش، المنصورة، أمام مسجد النصر', 'delivered', -12],
  ['نورهان فتحي', '01233445566', 'الجيزة', '22 شارع الهرم، فيصل، الدور الأول', 'delivered', -11],
  ['أحمد الشريف', '01555667788', 'الإسكندرية', '9 شارع سوريا، سموحة', 'delivered', -10],
  ['هبة مصطفى', '01099887766', 'القاهرة', '3 شارع 9، المعادي', 'cancelled', -9],
  ['كريم عادل', '01277889900', 'الشرقية', '12 شارع الجمهورية، الزقازيق', 'delivered', -8],
  ['منة الله حسن', '01066554433', 'الغربية', '5 شارع البحر، المحلة الكبرى', 'delivered', -7],
  ['يوسف إبراهيم', '01199887744', 'القاهرة', '18 شارع التسعين، القاهرة الجديدة', 'shipped', -6],
  ['رنا محمود', '01288990011', 'الجيزة', '6 شارع الملك فيصل، الهرم', 'delivered', -5],
  ['عمر خالد', '01555443322', 'أسيوط', '20 شارع الجمهورية، أسيوط', 'shipped', -4],
  ['دعاء سمير', '01011223344', 'الدقهلية', '11 شارع قناة السويس، المنصورة', 'delivered', -4],
  ['زياد فتحي', '01222334455', 'الإسكندرية', '7 شارع أبو قير، سيدي جابر', 'preparing', -3],
  ['إيمان عادل', '01033445566', 'القاهرة', '2 شارع الجيزة، الدقي', 'delivered', -2],
  ['طارق منصور', '01144556677', 'مطروح', '4 شارع الكورنيش، مرسى مطروح', 'confirmed', -2],
  ['مريم سعيد', '01255667788', 'أسوان', '9 شارع أبو بكر الصديق، أسوان', 'pending', -1],
  ['خالد رمضان', '01066778899', 'القاهرة', '25 شارع عباس العقاد، مدينة نصر', 'pending', 0]
];


function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HISTORY_CHANNELS = [
  ['Instagram', 0.32], ['Facebook', 0.22], ['Google', 0.18], ['WhatsApp', 0.14], ['Direct', 0.14]
];
const HISTORY_GOVS = [
  ['القاهرة', 0.3], ['الجيزة', 0.18], ['الإسكندرية', 0.14], ['الدقهلية', 0.11],
  ['الشرقية', 0.08], ['الغربية', 0.06], ['أسيوط', 0.05], ['أسوان', 0.04], ['مطروح', 0.04]
];
const HISTORY_NAMES = ['سارة', 'محمد', 'نورهان', 'أحمد', 'هبة', 'كريم', 'مريم', 'يوسف', 'دعاء', 'عمر', 'رنا', 'طارق', 'منة', 'خالد', 'إيمان', 'زياد', 'هدى', 'وليد'];
const HISTORY_FAMILIES = ['عبد الرحمن', 'سمير', 'فتحي', 'الشريف', 'مصطفى', 'عادل', 'حسن', 'إبراهيم', 'منصور', 'سعيد'];

function pick(random, entries) {
  const roll = random();
  let acc = 0;
  for (const [value, weight] of entries) {
    acc += weight;
    if (roll <= acc) return value;
  }
  return entries[entries.length - 1][0];
}

// Fills the store with 12 months of order history so the analytics dashboard
// has a realistic trend on first open. Historical rows never touch stock.
function seedHistory({ insItem, products, zones }) {
  const random = mulberry32(20261216);
  const insOrder = db.prepare(`INSERT INTO orders (order_number, customer_name, phone, channel, governorate, address, notes, subtotal, shipping_fee, total, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const today = new Date();
  today.setUTCHours(12, 0, 0, 0);
  const zoneMap = Object.fromEntries(zones.map((zone) => [zone.governorate, zone]));
  let counter = 5000;

  for (let offset = 365; offset >= 14; offset -= 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - offset);
    const weekday = date.getUTCDay();
    const month = date.getUTCMonth();
    const growth = 1 + ((365 - offset) / 365) * 0.8;
    const weekend = weekday === 5 || weekday === 6 ? 1.15 : 1;
    const season = month === 10 || month === 11 ? 1.3 : month === 6 || month === 7 ? 0.85 : 1;
    const count = Math.max(1, Math.round((1.2 * growth * weekend * season) * (0.7 + random() * 0.6)));

    for (let i = 0; i < count; i += 1) {
      const channel = pick(random, HISTORY_CHANNELS);
      const governorate = pick(random, HISTORY_GOVS);
      const customer = `${HISTORY_NAMES[Math.floor(random() * HISTORY_NAMES.length)]} ${HISTORY_FAMILIES[Math.floor(random() * HISTORY_FAMILIES.length)]}`;
      const roll = random();
      const status = roll > 0.12 ? 'delivered' : roll > 0.07 ? 'shipped' : roll > 0.04 ? 'pending' : 'cancelled';
      const phone = `010${String(10000000 + Math.floor(random() * 89999999)).slice(0, 8)}`;
      const lines = 1 + Math.floor(random() * 3);
      const stamp = `${date.toISOString().slice(0, 10)} ${String(8 + Math.floor(random() * 12)).padStart(2, '0')}:${String(Math.floor(random() * 60)).padStart(2, '0')}:00`;
      counter += 1;
      const orderId = insOrder.run(
        `NR-${counter}`, customer, phone, channel, governorate, 'عنوان تجريبي — بيانات تاريخية', '', 0, 0, 0, status,
        stamp, stamp
      ).lastInsertRowid;
      let subtotal = 0;
      for (let line = 0; line < lines; line += 1) {
        const product = products[Math.floor(random() * products.length)];
        const qty = 1 + Math.floor(random() * 2);
        insItem.run(orderId, product.id, product.name, product.price, qty);
        subtotal += product.price * qty;
      }
      const zone = zoneMap[governorate];
      const fee = zone && (!zone.free_over || subtotal < zone.free_over) ? zone.fee : 0;
      db.prepare('UPDATE orders SET subtotal = ?, shipping_fee = ?, total = ? WHERE id = ?').run(subtotal, fee, subtotal + fee, orderId);
    }
  }
}

function migrate() {
  const cols = db.prepare('PRAGMA table_info(admin_users)').all().map((c) => c.name);
  if (!cols.includes('role')) db.exec("ALTER TABLE admin_users ADD COLUMN role TEXT NOT NULL DEFAULT 'staff'");
  if (!cols.includes('active')) db.exec('ALTER TABLE admin_users ADD COLUMN active INTEGER NOT NULL DEFAULT 1');
  const owners = db.prepare("SELECT COUNT(*) AS c FROM admin_users WHERE role = 'owner'").get().c;
  if (!owners) db.prepare("UPDATE admin_users SET role = 'owner' WHERE id = (SELECT MIN(id) FROM admin_users)").run();
}

migrate();

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const adminCount = db.prepare('SELECT COUNT(*) AS c FROM admin_users').get().c;
  if (adminCount === 0) {
    db.prepare("INSERT INTO admin_users (email, name, password_hash, role, active) VALUES (?, ?, ?, 'owner', 1)").run(
      process.env.ADMIN_EMAIL || 'admin@maistore.dev',
      'مصطفى (مدير المتجر)',
      hashPassword(process.env.ADMIN_PASSWORD || 'maistore1234')
    );
    db.prepare("UPDATE admin_users SET role = 'owner' WHERE id = (SELECT MIN(id) FROM admin_users) AND NOT EXISTS (SELECT 1 FROM admin_users WHERE role = 'owner')").run();
  }
  // The portfolio demo account always uses a known, read-only password so the
  // login page can offer a one-click demo entry. Override with DEMO_PASSWORD.
  const demoEmail = 'demo@maistore.dev';
  const demoPassword = process.env.DEMO_PASSWORD || 'demo1234';
  if (!db.prepare('SELECT id FROM admin_users WHERE email = ?').get(demoEmail)) {
    db.prepare("INSERT INTO admin_users (email, name, password_hash, role, active) VALUES (?, ?, ?, 'viewer', 1)").run(
      demoEmail,
      'زائر (عرض فقط)',
      hashPassword(demoPassword)
    );
  } else {
    db.prepare("UPDATE admin_users SET password_hash = ?, role = 'viewer', active = 1 WHERE email = ?").run(
      hashPassword(demoPassword),
      demoEmail
    );
  }
  if (count > 0) return false;

  const tx = db.transaction(() => {
    const insCat = db.prepare('INSERT INTO categories (name, slug, tagline, sort_order) VALUES (?, ?, ?, ?)');
    const catIds = {};
    for (const c of CATEGORIES) catIds[c.slug] = insCat.run(c.name, c.slug, c.tagline, c.sort_order).lastInsertRowid;

    const insProd = db.prepare(`INSERT INTO products (name, slug, description, price, cost, compare_at_price, category_id, stock, image_url, active, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`);
    for (const [name, slug, cat, price, compareAt, stock, image, desc, featured] of PRODUCTS) {
      insProd.run(name, slug, desc, price, Math.round(price * 0.62), compareAt, catIds[cat], stock, image, featured);
    }

    const insZone = db.prepare('INSERT INTO shipping_zones (governorate, fee, free_over, eta_days) VALUES (?, ?, ?, ?)');
    for (const z of ZONES) insZone.run(z[0], z[1], z[2], z[3]);

    const insOrder = db.prepare(`INSERT INTO orders (order_number, customer_name, phone, governorate, address, notes, subtotal, shipping_fee, total, status, channel, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))`);
    const insItem = db.prepare('INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?)');
    const products = db.prepare('SELECT * FROM products').all();
    let n = 1;
    for (const [name, phone, gov, address, status, dayOffset] of DEMO_ORDERS) {
      const picks = [products[(n * 3) % products.length], products[(n * 7 + 2) % products.length]];
      let subtotal = 0;
      const orderId = insOrder.run(
        `NR-${String(1000 + n)}`, name, phone, gov, address, '', 0, 0, 0, status, 'Direct',
        `${dayOffset} days`, `${dayOffset} days`
      ).lastInsertRowid;
      for (const p of picks) {
        const qty = 1 + ((n + p.id) % 2);
        insItem.run(orderId, p.id, p.name, p.price, qty);
        subtotal += p.price * qty;
      }
      const zone = db.prepare('SELECT * FROM shipping_zones WHERE governorate = ?').get(gov);
      const fee = zone && (!zone.free_over || subtotal < zone.free_over) ? zone.fee : 0;
      db.prepare('UPDATE orders SET subtotal = ?, shipping_fee = ?, total = ? WHERE id = ?').run(subtotal, fee, subtotal + fee, orderId);
      n++;
    }

    seedHistory({ insItem, products, zones: db.prepare('SELECT * FROM shipping_zones').all() });
  });
  tx();
  return true;
}

module.exports = { db, hashPassword, verifyPassword, seedIfEmpty, DB_PATH };
