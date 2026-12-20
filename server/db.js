/* 青禾集 · 数据层
 * 使用 Node 内置 node:sqlite，零第三方依赖。
 * 负责建表、种子数据初始化，以及所有持久化读写。
 */
'use strict';

const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'qingheji.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// ---------- 建表 ----------
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  username    TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt        TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'user',
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id          TEXT PRIMARY KEY,
  owner_id    INTEGER NOT NULL,
  title       TEXT NOT NULL,
  category    TEXT NOT NULL,
  price       REAL NOT NULL,
  condition   TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  location    TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'active',
  payload     TEXT NOT NULL DEFAULT '{}',
  created_at  TEXT NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id          TEXT PRIMARY KEY,
  buyer_id    INTEGER NOT NULL,
  product_id  TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'reserved',
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY (buyer_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id     INTEGER NOT NULL,
  product_id  TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  PRIMARY KEY (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_products_owner ON products(owner_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id);
`);

// ---------- 密码工具 ----------
function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}
function makeSalt() {
  return crypto.randomBytes(16).toString('hex');
}
function verifyPassword(password, salt, expected) {
  const actual = hashPassword(password, salt);
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- 种子数据 ----------
const SEED_PRODUCTS = [
  { id: 'p1001', title: '富士 instax mini 11 拍立得', category: 'digital', price: 320, condition: '九成新', description: '去年生日买的，快门次数不多，成像稳定。附赠相纸和原装手腕带，可当面验机。', location: '三食堂门口', status: 'active', marketBand: [280, 420] },
  { id: 'p1002', title: '高等数学 同济第七版 上下册', category: 'books', price: 18, condition: '八成新', description: '大一教材，书页完整无缺页，附赠知识点提纲，适合补考或预习。', location: '图书馆东门', status: 'active', marketBand: [15, 30] },
  { id: 'p1003', title: '捷安特 ATX 810 山地车', category: 'transport', price: 680, condition: '九成新', description: '车架轮胎状态良好，刹车变速正常，含车锁车筐，可试骑。', location: '东区车棚', status: 'active', marketBand: [600, 900] },
  { id: 'p1004', title: 'Kindle Paperwhite 4', category: 'digital', price: 420, condition: '九成新', description: '屏幕无划痕，电池健康，含原装保护套，看小说神器。', location: '宿舍 5 栋', status: 'active', marketBand: [380, 560] },
  { id: 'p1005', title: '尤克里里 23 寸', category: 'other', price: 120, condition: '八成新', description: '音色清亮，含琴包和变调夹，适合入门。', location: '艺术楼', status: 'active', marketBand: [90, 180] },
  { id: 'p1006', title: '耐克 Air Force 1 白鞋 42 码', category: 'fashion', price: 260, condition: '九成新', description: '穿过两次，鞋底干净，box 齐全，可小刀。', location: '体育馆', status: 'active', marketBand: [220, 340] },
  { id: 'p1007', title: '宿舍小台灯 充电款', category: 'dorm', price: 35, condition: '全新', description: '三档色温，充电续航久，毕业闲置转让。', location: '北区宿舍', status: 'active', marketBand: [25, 60] },
  { id: 'p1008', title: '尤尼克斯羽毛球拍双拍套装', category: 'sports', price: 150, condition: '八成新', description: '含拍套和羽毛球，拍线刚换过，手感好。', location: '羽毛球馆', status: 'active', marketBand: [120, 220] }
];

function seed() {
  const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (userCount > 0) return; // 已初始化

  const now = new Date().toISOString();
  const salt0 = makeSalt();
  const salt1 = makeSalt();
  const salt2 = makeSalt();
  // seed_user 拥有全部种子商品；demo 是普通买家账号，只能下单/收藏，不能改删种子商品。
  // 这样越权演示才成立：用 demo 改/删种子商品应返回 403。
  db.prepare('INSERT INTO users (username, password_hash, salt, role, created_at) VALUES (?, ?, ?, ?, ?)')
    .run('seed_user', hashPassword('seed1234', salt0), salt0, 'user', now);
  db.prepare('INSERT INTO users (username, password_hash, salt, role, created_at) VALUES (?, ?, ?, ?, ?)')
    .run('demo', hashPassword('demo1234', salt1), salt1, 'user', now);
  db.prepare('INSERT INTO users (username, password_hash, salt, role, created_at) VALUES (?, ?, ?, ?, ?)')
    .run('admin', hashPassword('admin1234', salt2), salt2, 'admin', now);

  const owner = db.prepare("SELECT id FROM users WHERE username = 'seed_user'").get().id;
  const insert = db.prepare(`INSERT INTO products
    (id, owner_id, title, category, price, condition, description, location, status, payload, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertAll = db.prepare('BEGIN');
  insertAll.run();
  try {
    for (const p of SEED_PRODUCTS) {
      insert.run(p.id, owner, p.title, p.category, p.price, p.condition, p.description,
        p.location, p.status, JSON.stringify(p), now);
    }
    db.prepare('COMMIT').run();
  } catch (err) {
    db.prepare('ROLLBACK').run();
    throw err;
  }
  console.log('[db] 种子数据已初始化：2 用户 +', SEED_PRODUCTS.length, '商品');
}

seed();

// ---------- 数据访问 ----------
function rowToProduct(row) {
  let payload = {};
  try { payload = JSON.parse(row.payload); } catch (_) { /* ignore */ }
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    category: row.category,
    price: row.price,
    condition: row.condition,
    description: row.description,
    location: row.location,
    status: row.status,
    createdAt: row.created_at,
    ...payload
  };
}

function listProducts({ category, q, sort, status } = {}) {
  let rows = db.prepare('SELECT * FROM products').all();
  let list = rows.map(rowToProduct);
  if (status) list = list.filter(p => p.status === status);
  if (category && category !== 'all') list = list.filter(p => p.category === category);
  if (q) {
    const kw = String(q).toLowerCase();
    list = list.filter(p => (p.title + ' ' + (p.description || '')).toLowerCase().includes(kw));
  }
  if (sort === 'price_asc') list.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return list;
}

function getProduct(id) {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  return row ? rowToProduct(row) : null;
}

function createProduct(ownerId, input) {
  const id = 'p' + crypto.randomBytes(6).toString('hex');
  const now = new Date().toISOString();
  const p = {
    id, ownerId,
    title: String(input.title || '').slice(0, 120),
    category: String(input.category || 'other').slice(0, 40),
    price: Number(input.price) || 0,
    condition: String(input.condition || '').slice(0, 40),
    description: String(input.description || '').slice(0, 2000),
    location: String(input.location || '').slice(0, 80),
    status: 'active',
    createdAt: now,
    art: input.art || 'box',
    tone: input.tone || 'mint'
  };
  db.prepare(`INSERT INTO products
    (id, owner_id, title, category, price, condition, description, location, status, payload, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, ownerId, p.title, p.category, p.price, p.condition, p.description,
      p.location, p.status, JSON.stringify(p), now);
  return p;
}

function updateProduct(id, ownerId, patch) {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!row) return { error: 'not_found' };
  if (row.owner_id !== ownerId) return { error: 'forbidden' };
  const cur = rowToProduct(row);
  const merged = { ...cur, ...patch, id: cur.id, ownerId: cur.ownerId };
  db.prepare(`UPDATE products SET title=?, category=?, price=?, condition=?, description=?,
    location=?, status=?, payload=? WHERE id=?`)
    .run(merged.title, merged.category, Number(merged.price) || 0, merged.condition,
      merged.description, merged.location, merged.status, JSON.stringify(merged), id);
  return { product: merged };
}

function deleteProduct(id, ownerId) {
  const row = db.prepare('SELECT owner_id FROM products WHERE id = ?').get(id);
  if (!row) return { error: 'not_found' };
  if (row.owner_id !== ownerId) return { error: 'forbidden' };
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  db.prepare('DELETE FROM favorites WHERE product_id = ?').run(id);
  return { ok: true };
}

function createOrder(buyerId, productId) {
  const p = getProduct(productId);
  if (!p) return { error: 'not_found' };
  if (p.status !== 'active') return { error: 'unavailable' };
  const existing = db.prepare('SELECT * FROM orders WHERE product_id = ? AND buyer_id = ? AND status != ?')
    .get(productId, buyerId, 'cancelled');
  if (existing) return { order: rowToOrder(existing), existed: true };

  const id = 'o' + crypto.randomBytes(6).toString('hex');
  const now = new Date().toISOString();
  db.prepare('INSERT INTO orders (id, buyer_id, product_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, buyerId, productId, 'reserved', now, now);
  db.prepare("UPDATE products SET status='reserved', payload=json_set(payload,'$.status','reserved') WHERE id=?")
    .run(productId);
  return { order: { id, buyerId, productId, status: 'reserved', createdAt: now, updatedAt: now }, existed: false };
}

function rowToOrder(row) {
  return {
    id: row.id, buyerId: row.buyer_id, productId: row.product_id,
    status: row.status, createdAt: row.created_at, updatedAt: row.updated_at
  };
}

function listOrders(buyerId) {
  return db.prepare('SELECT * FROM orders WHERE buyer_id = ? ORDER BY created_at DESC')
    .all(buyerId).map(rowToOrder);
}

function completeOrder(id, buyerId) {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!row) return { error: 'not_found' };
  if (row.buyer_id !== buyerId) return { error: 'forbidden' };
  const now = new Date().toISOString();
  db.prepare("UPDATE orders SET status='completed', updated_at=? WHERE id=?").run(now, id);
  db.prepare("UPDATE products SET status='sold', payload=json_set(payload,'$.status','sold') WHERE id=?")
    .run(row.product_id);
  return { order: { ...rowToOrder(row), status: 'completed', updatedAt: now } };
}

function toggleFavorite(userId, productId) {
  if (!getProduct(productId)) return { error: 'not_found' };
  const exists = db.prepare('SELECT 1 FROM favorites WHERE user_id=? AND product_id=?').get(userId, productId);
  if (exists) {
    db.prepare('DELETE FROM favorites WHERE user_id=? AND product_id=?').run(userId, productId);
    return { favorited: false };
  }
  db.prepare('INSERT INTO favorites (user_id, product_id, created_at) VALUES (?, ?, ?)')
    .run(userId, productId, new Date().toISOString());
  return { favorited: true };
}

function listFavorites(userId) {
  return db.prepare('SELECT product_id FROM favorites WHERE user_id=? ORDER BY created_at DESC')
    .all(userId).map(r => r.product_id);
}

function createUser(username, password) {
  username = String(username || '').trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return { error: 'invalid_username' };
  if (String(password || '').length < 6) return { error: 'weak_password' };
  if (db.prepare('SELECT 1 FROM users WHERE username=?').get(username)) return { error: 'exists' };
  const salt = makeSalt();
  const now = new Date().toISOString();
  const info = db.prepare('INSERT INTO users (username, password_hash, salt, role, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(username, hashPassword(password, salt), salt, 'user', now);
  return { user: { id: Number(info.lastInsertRowid), username, role: 'user' } };
}

function findUser(username) {
  return db.prepare('SELECT * FROM users WHERE username=?').get(String(username || '').trim()) || null;
}

function health() {
  const users = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  const products = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  const orders = db.prepare('SELECT COUNT(*) AS n FROM orders').get().n;
  return { users, products, orders };
}

module.exports = {
  db, DB_PATH,
  hashPassword, verifyPassword,
  listProducts, getProduct, createProduct, updateProduct, deleteProduct,
  createOrder, listOrders, completeOrder,
  toggleFavorite, listFavorites,
  createUser, findUser, health
};
