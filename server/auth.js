'use strict';
const crypto = require('crypto');
const { db } = require('./db');

const SECRET = process.env.AUTH_SECRET || 'mai-store-dev-secret-change-me';
const TTL_MS = 1000 * 60 * 60 * 12;

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${mac}`;
}

function verify(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (mac.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function issueToken(user) {
  return sign({ uid: user.id, email: user.email, exp: Date.now() + TTL_MS });
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verify(token);
  if (!payload) return res.status(401).json({ error: 'انتهت الجلسة، سجل الدخول من جديد' });
  const user = db.prepare('SELECT id, email, name, role FROM admin_users WHERE id = ? AND active = 1').get(payload.uid);
  if (!user) return res.status(401).json({ error: 'المستخدم غير موجود' });
  req.admin = user;
  next();
}

// A read-only session (the portfolio demo) may look but never change anything.
function requireEditor(req, res, next) {
  if (req.admin && req.admin.role === 'viewer') {
    return res.status(403).json({ error: 'الجلسة دي للعرض فقط، مش مسموح بالتعديل' });
  }
  next();
}

module.exports = { issueToken, requireAdmin, requireEditor, verify };
