/* 青禾集 · API 服务
 * 零第三方依赖：Node 内置 http + crypto + node:sqlite。
 * 提供：健康检查、注册登录、商品 CRUD、订单状态流转、收藏、静态站点托管。
 */
'use strict';

require('./env'); // 加载 server/.env（零依赖，仅补充未设置的环境变量）

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const store = require('./db');

const PORT = Number(process.env.PORT) || 4188;
const HOST = process.env.HOST || '0.0.0.0';
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me-in-production';
const PUBLIC_DIR = path.join(__dirname, '..', 'website');

// ---------- 轻量 Token（HMAC 签名，无第三方依赖） ----------
function signToken(user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, username: user.username, role: user.role }))
    .toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); }
  catch (_) { return null; }
}
function currentUser(req) {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  return verifyToken(token);
}

// ---------- HTTP 工具 ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};
function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS'
  });
  res.end(body);
}
function fail(res, status, code, message) {
  json(res, status, { ok: false, error: code, message: message || code });
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) { reject(new Error('payload too large')); req.destroy(); }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch (_) { reject(new Error('invalid json')); }
    });
    req.on('error', reject);
  });
}
function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
  let file = path.join(PUBLIC_DIR, safe);
  if (!file.startsWith(PUBLIC_DIR)) return fail(res, 403, 'forbidden');
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // SPA 回退：没有扩展名的路由都返回 index.html
    if (!path.extname(file)) file = path.join(PUBLIC_DIR, 'index.html');
    else return fail(res, 404, 'not_found', '文件不存在');
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

// ---------- 路由 ----------
async function handle(req, res) {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const pathname = url.pathname;
  const method = req.method.toUpperCase();

  if (method === 'OPTIONS') return json(res, 204, {});

  // 健康检查
  if (pathname === '/health' && method === 'GET') {
    return json(res, 200, { status: 'ok', service: 'qingheji-api', time: new Date().toISOString(), ...store.health() });
  }

  // 注册
  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await readBody(req);
    const result = store.createUser(body.username, body.password);
    if (result.error) return fail(res, 400, result.error);
    return json(res, 201, { ok: true, token: signToken(result.user), user: result.user });
  }

  // 登录
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await readBody(req);
    const row = store.findUser(body.username);
    if (!row || !store.verifyPassword(body.password, row.salt, row.password_hash)) {
      return fail(res, 401, 'invalid_credentials', '用户名或密码错误');
    }
    const user = { id: row.id, username: row.username, role: row.role };
    return json(res, 200, { ok: true, token: signToken(user), user });
  }

  // 当前用户
  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = currentUser(req);
    if (!user) return fail(res, 401, 'unauthorized');
    return json(res, 200, { ok: true, user });
  }

  // 商品列表 / 创建
  if (pathname === '/api/products') {
    if (method === 'GET') {
      const q = Object.fromEntries(url.searchParams);
      return json(res, 200, { ok: true, products: store.listProducts(q), count: store.listProducts(q).length });
    }
    if (method === 'POST') {
      const user = currentUser(req);
      if (!user) return fail(res, 401, 'unauthorized');
      const body = await readBody(req);
      if (!body.title || String(body.title).trim().length < 2) return fail(res, 400, 'invalid_title', '标题至少 2 个字');
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) return fail(res, 400, 'invalid_price', '价格非法');
      const product = store.createProduct(user.id, body);
      return json(res, 201, { ok: true, product });
    }
  }

  // 单个商品
  const productMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
  if (productMatch) {
    const id = productMatch[1];
    if (method === 'GET') {
      const p = store.getProduct(id);
      return p ? json(res, 200, { ok: true, product: p }) : fail(res, 404, 'not_found');
    }
    if (method === 'PATCH' || method === 'PUT') {
      const user = currentUser(req);
      if (!user) return fail(res, 401, 'unauthorized');
      const body = await readBody(req);
      const result = store.updateProduct(id, user.id, body);
      if (result.error === 'forbidden') return fail(res, 403, 'forbidden', '只能修改自己的商品');
      if (result.error) return fail(res, 404, 'not_found');
      return json(res, 200, { ok: true, product: result.product });
    }
    if (method === 'DELETE') {
      const user = currentUser(req);
      if (!user) return fail(res, 401, 'unauthorized');
      const result = store.deleteProduct(id, user.id);
      if (result.error === 'forbidden') return fail(res, 403, 'forbidden', '只能删除自己的商品');
      if (result.error) return fail(res, 404, 'not_found');
      return json(res, 200, { ok: true });
    }
  }

  // 订单
  if (pathname === '/api/orders' && method === 'GET') {
    const user = currentUser(req);
    if (!user) return fail(res, 401, 'unauthorized');
    return json(res, 200, { ok: true, orders: store.listOrders(user.id) });
  }
  const orderCreate = pathname.match(/^\/api\/orders$/);
  if (orderCreate && method === 'POST') {
    const user = currentUser(req);
    if (!user) return fail(res, 401, 'unauthorized');
    const body = await readBody(req);
    const result = store.createOrder(user.id, body.productId);
    if (result.error === 'not_found') return fail(res, 404, 'not_found');
    if (result.error === 'unavailable') return fail(res, 409, 'unavailable', '商品已不可预订');
    return json(res, 201, { ok: true, ...result });
  }
  const orderComplete = pathname.match(/^\/api\/orders\/([^/]+)\/complete$/);
  if (orderComplete && method === 'POST') {
    const user = currentUser(req);
    if (!user) return fail(res, 401, 'unauthorized');
    const result = store.completeOrder(orderComplete[1], user.id);
    if (result.error === 'forbidden') return fail(res, 403, 'forbidden');
    if (result.error) return fail(res, 404, 'not_found');
    return json(res, 200, { ok: true, ...result });
  }

  // 收藏
  if (pathname === '/api/favorites' && method === 'GET') {
    const user = currentUser(req);
    if (!user) return fail(res, 401, 'unauthorized');
    return json(res, 200, { ok: true, favorites: store.listFavorites(user.id) });
  }
  const favMatch = pathname.match(/^\/api\/favorites\/([^/]+)$/);
  if (favMatch && method === 'POST') {
    const user = currentUser(req);
    if (!user) return fail(res, 401, 'unauthorized');
    const result = store.toggleFavorite(user.id, favMatch[1]);
    if (result.error) return fail(res, 404, 'not_found');
    return json(res, 200, { ok: true, ...result });
  }

  // 404 JSON（API 路径）
  if (pathname.startsWith('/api/')) return fail(res, 404, 'not_found', '接口不存在');

  // 静态站点
  if (method === 'GET' || method === 'HEAD') return serveStatic(req, res, pathname);
  return fail(res, 405, 'method_not_allowed');
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(err => {
    console.error('[error]', req.method, req.url, err);
    if (!res.headersSent) fail(res, 500, 'internal_error', err.message || '服务器内部错误');
    else res.end();
  });
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`青禾集 API 已启动: http://${HOST}:${PORT}`);
    console.log(`健康检查: http://127.0.0.1:${PORT}/health`);
    console.log(`演示账号: demo / demo1234`);
  });
}

module.exports = { server, signToken, verifyToken };
