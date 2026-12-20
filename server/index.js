'use strict';
const path = require('path');
const fs = require('fs');
const express = require('express');
const { db, verifyPassword, hashPassword, seedIfEmpty } = require('./db');
const { issueToken, requireAdmin, requireEditor } = require('./auth');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json({ limit: '200kb' }));

// ---------- helpers ----------
const slugify = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const STATUSES = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'];

function orderNumber() {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `NR-${stamp}-${rand}`;
}

// ---------- public api ----------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'mai-store', time: new Date().toISOString() });
});

// Read-only feed for the analytics dashboard service.
app.get('/api/analytics/export', (req, res) => {
  const key = process.env.ANALYTICS_KEY || '';
  const provided = req.headers['x-analytics-key'] || req.query.key || '';
  if (key && provided !== key) return res.status(401).json({ error: 'unauthorized' });

  const products = db.prepare(`
    SELECT p.id, p.name, p.price, COALESCE(p.cost, ROUND(p.price * 0.62)) AS cost, p.active,
      COALESCE(c.name, 'غير مصنف') AS category
    FROM products p LEFT JOIN categories c ON c.id = p.category_id
  `).all();

  const orders = db.prepare(`
    SELECT id, order_number AS number, created_at AS date, channel, governorate,
      customer_name AS customer, status, subtotal, shipping_fee AS shipping, total
    FROM orders ORDER BY created_at
  `).all();

  const items = db.prepare(`
    SELECT oi.order_id, oi.product_id, oi.qty, oi.price,
      COALESCE(p.cost, ROUND(oi.price * 0.62)) AS cost
    FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
  `).all();

  const itemsByOrder = new Map();
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
    itemsByOrder.get(item.order_id).push({
      product_id: item.product_id,
      qty: item.qty,
      price: item.price,
      cost: item.cost
    });
  }

  res.json({
    store: { name: 'مي ستور', generated_at: new Date().toISOString() },
    products,
    orders: orders.map((order) => ({ ...order, items: itemsByOrder.get(order.id) || [] }))
  });
});

app.get('/api/categories', (req, res) => {
  const rows = db.prepare(`
    SELECT c.id, c.name, c.slug, c.tagline,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.active = 1) AS product_count
    FROM categories c ORDER BY c.sort_order, c.id
  `).all();
  res.json({ categories: rows });
});

app.get('/api/products', (req, res) => {
  const { category, q, sort, featured } = req.query;
  const where = ['p.active = 1'];
  const params = [];
  if (category) {
    where.push('c.slug = ?');
    params.push(category);
  }
  if (q) {
    where.push('(p.name LIKE ? OR p.description LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (featured === '1') where.push('p.featured = 1');
  const order =
    sort === 'price_asc' ? 'p.price ASC'
    : sort === 'price_desc' ? 'p.price DESC'
    : sort === 'name' ? 'p.name ASC'
    : 'p.featured DESC, p.id DESC';
  const rows = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p LEFT JOIN categories c ON c.id = p.category_id
    WHERE ${where.join(' AND ')}
    ORDER BY ${order}
    LIMIT 60
  `).all(...params);
  res.json({ products: rows, count: rows.length });
});

app.get('/api/products/:slug', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.slug = ? AND p.active = 1
  `).get(req.params.slug);
  if (!product) return res.status(404).json({ error: 'المنتج غير موجود' });
  const related = db.prepare(`
    SELECT p.* FROM products p
    WHERE p.active = 1 AND p.category_id = ? AND p.id != ?
    ORDER BY p.featured DESC, p.id DESC LIMIT 4
  `).all(product.category_id, product.id);
  res.json({ product, related });
});

app.get('/api/shipping/zones', (req, res) => {
  res.json({ zones: db.prepare('SELECT * FROM shipping_zones ORDER BY fee, governorate').all() });
});

app.post('/api/orders', (req, res) => {
  const body = req.body || {};
  const name = String(body.customer_name || '').trim();
  const phone = String(body.phone || '').trim();
  const governorate = String(body.governorate || '').trim();
  const address = String(body.address || '').trim();
  const notes = String(body.notes || '').trim().slice(0, 500);
  const items = Array.isArray(body.items) ? body.items : [];

  const errors = [];
  if (name.length < 3) errors.push('الاسم مطلوب');
  if (!/^01[0-9]{9}$/.test(phone)) errors.push('رقم الموبايل غير صحيح (11 رقم يبدأ بـ 01)');
  if (!governorate) errors.push('المحافظة مطلوبة');
  if (address.length < 10) errors.push('العنوان مطلوب (10 حروف على الأقل)');
  if (!items.length) errors.push('السلة فاضية');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  const zone = db.prepare('SELECT * FROM shipping_zones WHERE governorate = ?').get(governorate);
  if (!zone) return res.status(400).json({ error: 'المحافظة غير مدعومة للشحن حالياً' });

  const getProduct = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1');
  const lines = [];
  for (const item of items) {
    const product = getProduct.get(num(item.product_id));
    if (!product) return res.status(400).json({ error: 'أحد المنتجات لم يعد متاحاً' });
    const qty = Math.max(1, Math.min(20, Math.floor(num(item.qty, 1))));
    if (product.stock < qty) return res.status(409).json({ error: `الكمية المتاحة من «${product.name}» هي ${product.stock} فقط` });
    lines.push({ product, qty });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const shipping = zone.free_over && subtotal >= zone.free_over ? 0 : zone.fee;
  const total = subtotal + shipping;

  const create = db.transaction(() => {
    let number = orderNumber();
    while (db.prepare('SELECT 1 FROM orders WHERE order_number = ?').get(number)) number = orderNumber();
    const id = db.prepare(`INSERT INTO orders (order_number, customer_name, phone, governorate, address, notes, subtotal, shipping_fee, total, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`).run(number, name, phone, governorate, address, notes, subtotal, shipping, total).lastInsertRowid;
    const insItem = db.prepare('INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?)');
    const decStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
    for (const line of lines) {
      insItem.run(id, line.product.id, line.product.name, line.product.price, line.qty);
      decStock.run(line.qty, line.product.id);
    }
    return db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  });

  const order = create();
  const orderItems = db.prepare('SELECT name, price, qty FROM order_items WHERE order_id = ?').all(order.id);
  res.status(201).json({ order, items: orderItems });
});

app.get('/api/orders/track', (req, res) => {
  const number = String(req.query.number || '').trim().toUpperCase();
  const phone = String(req.query.phone || '').trim();
  if (!number || !phone) return res.status(400).json({ error: 'أدخل رقم الطلب ورقم الموبايل' });
  const order = db.prepare('SELECT * FROM orders WHERE order_number = ? AND phone = ?').get(number, phone);
  if (!order) return res.status(404).json({ error: 'مفيش طلب بالبيانات دي، راجع رقم الطلب والموبايل' });
  const items = db.prepare('SELECT name, price, qty FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order, items });
});

// ---------- admin auth ----------
app.post('/api/admin/login', (req, res) => {
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  const password = String((req.body || {}).password || '');
  const user = db.prepare('SELECT * FROM admin_users WHERE lower(email) = ?').get(email);
  if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'الإيميل أو كلمة المرور غير صحيحة' });
  }
  res.json({ token: issueToken(user), user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});


// Change the admin password (requires a valid session and the current password).
app.post('/api/admin/password', requireAdmin, requireEditor, (req, res) => {
  const currentPassword = String((req.body || {}).currentPassword || '');
  const newPassword = String((req.body || {}).newPassword || '');
  const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(req.admin.id);
  if (!user || !verifyPassword(currentPassword, user.password_hash)) {
    return res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة' });
  }
  if (newPassword.length < 10) {
    return res.status(400).json({ error: 'كلمة المرور الجديدة لازم تكون 10 حروف أو أكتر' });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({ error: 'اختاري كلمة مرور مختلفة عن الحالية' });
  }
  db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
  res.json({ ok: true });
});



// Read-only demo session for the portfolio: no credentials, viewer role only.
app.get('/api/admin/demo', (req, res) => {
  const user = db.prepare("SELECT * FROM admin_users WHERE email = ? AND active = 1").get('demo@maistore.dev');
  if (!user) return res.status(503).json({ error: 'الديمو مش متاح دلوقتي' });
  res.json({ token: issueToken(user), user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

// ---------- admin users (owner only) ----------
function requireOwner(req, res, next) {
  if (req.admin.role !== 'owner') return res.status(403).json({ error: 'إدارة المستخدمين متاحة لصاحب حساب المتجر بس' });
  next();
}

app.get('/api/admin/users', requireAdmin, requireOwner, (req, res) => {
  const users = db.prepare('SELECT id, email, name, role, active, created_at FROM admin_users ORDER BY id').all();
  res.json({ users });
});

app.post('/api/admin/users', requireAdmin, requireEditor, requireOwner, (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim();
  const password = String(body.password || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'الإيميل مش صحيح' });
  if (password.length < 10) return res.status(400).json({ error: 'كلمة المرور لازم تكون 10 حروف أو أكتر' });
  const exists = db.prepare('SELECT id FROM admin_users WHERE lower(email) = ?').get(email);
  if (exists) return res.status(409).json({ error: 'فيه مستخدم بنفس الإيميل ده' });
  const displayName = name || email.split('@')[0];
  const info = db
    .prepare("INSERT INTO admin_users (email, name, password_hash, role, active) VALUES (?, ?, ?, 'staff', 1)")
    .run(email, displayName, hashPassword(password));
  res.status(201).json({ user: { id: Number(info.lastInsertRowid), email, name: displayName, role: 'staff', active: 1 } });
});

app.patch('/api/admin/users/:id', requireAdmin, requireEditor, requireOwner, (req, res) => {
  const id = Number(req.params.id);
  const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'المستخدم مش موجود' });
  if (user.role === 'owner') return res.status(400).json({ error: 'مش مسموح بتعطيل حساب صاحب المتجر' });
  const active = Object.prototype.hasOwnProperty.call(req.body || {}, 'active') ? (req.body.active ? 1 : 0) : user.active;
  db.prepare('UPDATE admin_users SET active = ? WHERE id = ?').run(active, id);
  res.json({ user: { id, active } });
});

app.delete('/api/admin/users/:id', requireAdmin, requireEditor, requireOwner, (req, res) => {
  const id = Number(req.params.id);
  const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'المستخدم مش موجود' });
  if (user.role === 'owner') return res.status(400).json({ error: 'مش مسموح بمسح حساب صاحب المتجر' });
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ---------- admin api ----------
app.get('/api/admin/me', requireAdmin, (req, res) => res.json({ user: req.admin }));

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const totals = db.prepare(`
    SELECT
      COUNT(*) AS orders_total,
      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total END), 0) AS revenue,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
      COALESCE(SUM(CASE WHEN status IN ('confirmed','preparing','shipped') THEN 1 ELSE 0 END), 0) AS in_progress
    FROM orders
  `).get();
  const today = db.prepare(`
    SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
    FROM orders WHERE date(created_at) = date('now') AND status != 'cancelled'
  `).get();
  const lowStock = db.prepare('SELECT id, name, stock FROM products WHERE stock <= 8 AND active = 1 ORDER BY stock LIMIT 5').all();
  const byStatus = db.prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status').all();
  const topProducts = db.prepare(`
    SELECT oi.name, SUM(oi.qty) AS units, SUM(oi.qty * oi.price) AS revenue
    FROM order_items oi JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'cancelled'
    GROUP BY oi.name ORDER BY units DESC LIMIT 5
  `).all();
  const last7 = db.prepare(`
    SELECT date(created_at) AS day, COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
    FROM orders WHERE created_at >= datetime('now', '-6 days') AND status != 'cancelled'
    GROUP BY day ORDER BY day
  `).all();
  res.json({ totals, today, lowStock, byStatus, topProducts, last7 });
});

app.get('/api/admin/products', requireAdmin, (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, c.name AS category_name FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    ORDER BY p.id DESC
  `).all();
  res.json({ products: rows });
});

app.post('/api/admin/products', requireAdmin, requireEditor, (req, res) => {
  const b = req.body || {};
  if (!String(b.name || '').trim()) return res.status(400).json({ error: 'اسم المنتج مطلوب' });
  if (num(b.price) <= 0) return res.status(400).json({ error: 'السعر لازم يكون أكبر من صفر' });
  let slug = String(b.slug || '').trim() || slugify(b.name);
  if (db.prepare('SELECT 1 FROM products WHERE slug = ?').get(slug)) slug = `${slug}-${Date.now().toString().slice(-4)}`;
  const info = db.prepare(`INSERT INTO products (name, slug, description, price, compare_at_price, category_id, stock, image_url, active, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    String(b.name).trim(), slug, String(b.description || ''), num(b.price),
    b.compare_at_price ? num(b.compare_at_price) : null,
    b.category_id ? num(b.category_id) : null, Math.max(0, Math.floor(num(b.stock))),
    String(b.image_url || ''), b.active === false ? 0 : 1, b.featured ? 1 : 0
  );
  res.status(201).json({ product: db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid) });
});

app.put('/api/admin/products/:id', requireAdmin, requireEditor, (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(num(req.params.id));
  if (!existing) return res.status(404).json({ error: 'المنتج غير موجود' });
  const b = req.body || {};
  db.prepare(`UPDATE products SET name = ?, description = ?, price = ?, compare_at_price = ?, category_id = ?, stock = ?, image_url = ?, active = ?, featured = ? WHERE id = ?`)
    .run(
      String(b.name ?? existing.name).trim(),
      String(b.description ?? existing.description),
      b.price !== undefined ? num(b.price) : existing.price,
      b.compare_at_price ? num(b.compare_at_price) : (b.compare_at_price === null ? null : existing.compare_at_price),
      b.category_id ? num(b.category_id) : null,
      b.stock !== undefined ? Math.max(0, Math.floor(num(b.stock))) : existing.stock,
      String(b.image_url ?? existing.image_url),
      b.active === undefined ? existing.active : (b.active ? 1 : 0),
      b.featured === undefined ? existing.featured : (b.featured ? 1 : 0),
      existing.id
    );
  res.json({ product: db.prepare('SELECT * FROM products WHERE id = ?').get(existing.id) });
});

app.delete('/api/admin/products/:id', requireAdmin, requireEditor, (req, res) => {
  const id = num(req.params.id);
  const used = db.prepare('SELECT COUNT(*) AS c FROM order_items WHERE product_id = ?').get(id).c;
  if (used > 0) {
    db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(id);
    return res.json({ archived: true, message: 'المنتج عليه طلبات قديمة، فتم أرشفته بدل الحذف' });
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.get('/api/admin/categories', requireAdmin, (req, res) => {
  res.json({ categories: db.prepare(`
    SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
    FROM categories c ORDER BY c.sort_order, c.id
  `).all() });
});

app.post('/api/admin/categories', requireAdmin, requireEditor, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ error: 'اسم القسم مطلوب' });
  let slug = String(b.slug || '').trim() || slugify(name);
  if (db.prepare('SELECT 1 FROM categories WHERE slug = ?').get(slug)) slug = `${slug}-${Date.now().toString().slice(-4)}`;
  const info = db.prepare('INSERT INTO categories (name, slug, tagline, sort_order) VALUES (?, ?, ?, ?)')
    .run(name, slug, String(b.tagline || ''), num(b.sort_order));
  res.status(201).json({ category: db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid) });
});

app.put('/api/admin/categories/:id', requireAdmin, requireEditor, (req, res) => {
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(num(req.params.id));
  if (!existing) return res.status(404).json({ error: 'القسم غير موجود' });
  const b = req.body || {};
  db.prepare('UPDATE categories SET name = ?, tagline = ?, sort_order = ? WHERE id = ?')
    .run(String(b.name ?? existing.name), String(b.tagline ?? existing.tagline), num(b.sort_order ?? existing.sort_order), existing.id);
  res.json({ category: db.prepare('SELECT * FROM categories WHERE id = ?').get(existing.id) });
});

app.delete('/api/admin/categories/:id', requireAdmin, requireEditor, (req, res) => {
  const id = num(req.params.id);
  const count = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(id).c;
  if (count > 0) return res.status(409).json({ error: 'فيه منتجات في القسم ده، انقلها الأول' });
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// The public portfolio demo (/admin/demo) signs in with the viewer role. A viewer
// must never see a real customer's name, phone, address or notes, so those fields
// are replaced on the way out. The real admin session is untouched.
function maskOrderForViewer(order, role) {
  if (role !== 'viewer') return order;
  return {
    ...order,
    customer_name: `عميل #${order.id}`,
    phone: '•••• •••• •••',
    address: 'العنوان مخفي في نسخة العرض',
    notes: ''
  };
}

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const { status, q } = req.query;
  const where = [];
  const params = [];
  if (status && STATUSES.includes(status)) { where.push('o.status = ?'); params.push(status); }
  if (q) {
    if (req.admin.role === 'viewer') {
      where.push('o.order_number LIKE ?');
      params.push(`%${q}%`);
    } else {
      where.push('(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.phone LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
  }
  const rows = db.prepare(`
    SELECT o.*, (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS items_count
    FROM orders o ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY o.created_at DESC, o.id DESC LIMIT 200
  `).all(...params);
  res.json({ orders: rows.map((row) => maskOrderForViewer(row, req.admin.role)) });
});

app.get('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(num(req.params.id));
  if (!order) return res.status(404).json({ error: 'الطلب غير موجود' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order: maskOrderForViewer(order, req.admin.role), items });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, requireEditor, (req, res) => {
  const status = String((req.body || {}).status || '');
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'حالة غير معروفة' });
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(num(req.params.id));
  if (!order) return res.status(404).json({ error: 'الطلب غير موجود' });
  if (order.status === status) return res.json({ order });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

  const tx = db.transaction(() => {
    if (status === 'cancelled' && order.status !== 'cancelled') {
      const inc = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
      for (const item of items) if (item.product_id) inc.run(item.qty, item.product_id);
    }
    if (order.status === 'cancelled' && status !== 'cancelled') {
      const dec = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
      for (const item of items) if (item.product_id) dec.run(item.qty, item.product_id);
    }
    db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, order.id);
  });
  tx();
  res.json({ order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id) });
});

app.get('/api/admin/zones', requireAdmin, (req, res) => {
  res.json({ zones: db.prepare('SELECT * FROM shipping_zones ORDER BY fee, governorate').all() });
});

app.post('/api/admin/zones', requireAdmin, requireEditor, (req, res) => {
  const b = req.body || {};
  const gov = String(b.governorate || '').trim();
  if (!gov) return res.status(400).json({ error: 'اسم المحافظة مطلوب' });
  if (db.prepare('SELECT 1 FROM shipping_zones WHERE governorate = ?').get(gov)) {
    return res.status(409).json({ error: 'المحافظة مضافة بالفعل' });
  }
  const info = db.prepare('INSERT INTO shipping_zones (governorate, fee, free_over, eta_days) VALUES (?, ?, ?, ?)')
    .run(gov, num(b.fee), b.free_over ? num(b.free_over) : null, String(b.eta_days || '2-4'));
  res.status(201).json({ zone: db.prepare('SELECT * FROM shipping_zones WHERE id = ?').get(info.lastInsertRowid) });
});

app.put('/api/admin/zones/:id', requireAdmin, requireEditor, (req, res) => {
  const existing = db.prepare('SELECT * FROM shipping_zones WHERE id = ?').get(num(req.params.id));
  if (!existing) return res.status(404).json({ error: 'المنطقة غير موجودة' });
  const b = req.body || {};
  db.prepare('UPDATE shipping_zones SET governorate = ?, fee = ?, free_over = ?, eta_days = ? WHERE id = ?')
    .run(String(b.governorate ?? existing.governorate), b.fee !== undefined ? num(b.fee) : existing.fee,
      b.free_over ? num(b.free_over) : null, String(b.eta_days ?? existing.eta_days), existing.id);
  res.json({ zone: db.prepare('SELECT * FROM shipping_zones WHERE id = ?').get(existing.id) });
});

app.delete('/api/admin/zones/:id', requireAdmin, requireEditor, (req, res) => {
  db.prepare('DELETE FROM shipping_zones WHERE id = ?').run(num(req.params.id));
  res.json({ deleted: true });
});

// ---------- static client ----------
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { maxAge: '1h', index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'حصل خطأ في السيرفر' });
});

seedIfEmpty();

app.listen(PORT, () => {
  console.log(`Mai Store running on http://localhost:${PORT}`);
});
