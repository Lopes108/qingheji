/* 青禾集 · 自动化测试
 * 使用 Node 内置 node:test + assert，零第三方依赖。
 * 覆盖：健康检查、注册登录、商品 CRUD、数据隔离、订单状态流转、收藏。
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// 用临时数据库，避免污染真实数据
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qhj-test-'));
process.env.DB_PATH = path.join(tmp, 'test.db');
process.env.JWT_SECRET = 'test-secret';
process.env.PORT = '0';

const { server } = require('../index');
const store = require('../db');

let base;
test.before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  store.db.close(); // Windows 上必须先关闭连接，否则 db 文件被锁无法删除
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function call(method, p, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + p, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch (_) { data = text; }
  return { status: res.status, data };
}

// ---- 测试 1：健康检查 ----
test('GET /health 返回 ok 与持久化统计', async () => {
  const r = await call('GET', '/health');
  assert.equal(r.status, 200);
  assert.equal(r.data.status, 'ok');
  assert.equal(r.data.service, 'qingheji-api');
  assert.ok(r.data.products >= 8, '种子商品应已初始化');
});

// ---- 测试 2：注册 + 登录 + 鉴权 ----
test('用户注册、登录并返回可用 token', async () => {
  const uname = 'tester_' + Date.now();
  const reg = await call('POST', '/api/auth/register', { body: { username: uname, password: 'pass1234' } });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);
  const login = await call('POST', '/api/auth/login', { body: { username: uname, password: 'pass1234' } });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.username, uname);
  const me = await call('GET', '/api/auth/me', { token: login.data.token });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.username, uname);
  const bad = await call('POST', '/api/auth/login', { body: { username: uname, password: 'wrong' } });
  assert.equal(bad.status, 401);
});

// ---- 测试 3：商品 CRUD + 数据隔离 ----
test('商品创建、列表筛选、越权修改被拒绝', async () => {
  const a = 'seller_' + Date.now();
  const b = 'other_' + Date.now();
  const regA = await call('POST', '/api/auth/register', { body: { username: a, password: 'pass1234' } });
  const regB = await call('POST', '/api/auth/register', { body: { username: b, password: 'pass1234' } });
  const tokenA = regA.data.token, tokenB = regB.data.token;

  const created = await call('POST', '/api/products', {
    token: tokenA,
    body: { title: '测试相机', category: 'digital', price: 199, condition: '九成新', description: '测试描述', location: '图书馆' }
  });
  assert.equal(created.status, 201);
  const id = created.data.product.id;

  const list = await call('GET', '/api/products?category=digital');
  assert.equal(list.status, 200);
  assert.ok(list.data.products.some(p => p.id === id));

  const forbidden = await call('PATCH', '/api/products/' + id, { token: tokenB, body: { price: 1 } });
  assert.equal(forbidden.status, 403, '其他用户不能修改商品');

  const updated = await call('PATCH', '/api/products/' + id, { token: tokenA, body: { price: 188 } });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.product.price, 188);

  const deleted = await call('DELETE', '/api/products/' + id, { token: tokenA });
  assert.equal(deleted.status, 200);
  const gone = await call('GET', '/api/products/' + id);
  assert.equal(gone.status, 404);
});

// ---- 测试 4：订单状态流转 + 收藏 ----
test('下单后商品 reserved，完成后 sold，收藏可切换', async () => {
  const buyer = 'buyer_' + Date.now();
  const reg = await call('POST', '/api/auth/register', { body: { username: buyer, password: 'pass1234' } });
  const token = reg.data.token;
  const pid = 'p1001';

  const order = await call('POST', '/api/orders', { token, body: { productId: pid } });
  assert.equal(order.status, 201);
  assert.equal(order.data.order.status, 'reserved');
  const product = await call('GET', '/api/products/' + pid);
  assert.equal(product.data.product.status, 'reserved');

  const done = await call('POST', '/api/orders/' + order.data.order.id + '/complete', { token });
  assert.equal(done.status, 200);
  assert.equal(done.data.order.status, 'completed');
  const product2 = await call('GET', '/api/products/' + pid);
  assert.equal(product2.data.product.status, 'sold');

  const fav1 = await call('POST', '/api/favorites/p1002', { token });
  assert.equal(fav1.data.favorited, true);
  const favList = await call('GET', '/api/favorites', { token });
  assert.ok(favList.data.favorites.includes('p1002'));
  const fav2 = await call('POST', '/api/favorites/p1002', { token });
  assert.equal(fav2.data.favorited, false);
});

// ---- 测试 5：鉴权保护 ----
test('未登录访问受保护接口返回 401，未知接口返回 404', async () => {
  const noAuth = await call('GET', '/api/orders');
  assert.equal(noAuth.status, 401);
  const unknown = await call('GET', '/api/not-exists');
  assert.equal(unknown.status, 404);
});
