/* 青禾集 · 账号与后端同步层
 * 提供：登录 / 注册浮层、token 管理、把本地关键操作同步到后端 API。
 * 设计原则：不改动原有 store.js 的同步接口，仅在 store 初始化后包装其写方法。
 * 后端不可用时静默降级为纯本地原型，页面照常工作。
 */
window.QH = window.QH || {};

(function () {
  var TOKEN_KEY = 'qinghe_token';
  var USER_KEY = 'qinghe_user';
  var API = ''; // 同源部署，后端与前端同域名

  function getToken() { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }
  function getUser() { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch (e) { return null; } }
  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function api(path, options) {
    options = options || {};
    var headers = { 'Content-Type': 'application/json' };
    var token = getToken();
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(API + path, {
      method: options.method || 'GET',
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (r) { return r.json(); });
  }

  // 把本地写操作异步同步到后端（失败不影响本地体验）
  function sync(path, method, body) {
    if (!getToken()) return Promise.resolve(null);
    return api(path, { method: method, body: body }).catch(function () { return null; });
  }

  // ---- 登录浮层 ----
  function showAuthModal(mode) {
    mode = mode || 'login';
    var root = document.getElementById('modal-root');
    if (!root) return;
    var isLogin = mode === 'login';
    root.innerHTML =
      '<div class="qh-auth-backdrop" id="qh-auth-backdrop">' +
      '  <div class="qh-auth-card" role="dialog" aria-modal="true" aria-label="账号">' +
      '    <button class="qh-auth-close" id="qh-auth-close" aria-label="关闭">×</button>' +
      '    <div class="qh-auth-brand">青禾集 · 校园账号</div>' +
      '    <div class="qh-auth-title">' + (isLogin ? '登录，继续逛集市' : '注册一个新账号') + '</div>' +
      '    <div class="qh-auth-tabs">' +
      '      <button class="qh-auth-tab' + (isLogin ? ' active' : '') + '" data-mode="login">登录</button>' +
      '      <button class="qh-auth-tab' + (!isLogin ? ' active' : '') + '" data-mode="register">注册</button>' +
      '    </div>' +
      '    <form id="qh-auth-form">' +
      '      <label class="qh-auth-label">用户名<input class="qh-auth-input" name="username" autocomplete="username" required placeholder="3-20 位字母数字下划线"></label>' +
      '      <label class="qh-auth-label">密码<input class="qh-auth-input" name="password" type="password" autocomplete="current-password" required placeholder="至少 6 位"></label>' +
      '      <div class="qh-auth-msg" id="qh-auth-msg"></div>' +
      '      <button class="qh-auth-submit" type="submit">' + (isLogin ? '登录' : '注册并登录') + '</button>' +
      '    </form>' +
      '    <div class="qh-auth-hint">演示账号：<b>demo</b> / <b>demo1234</b>（点击直接填入）</div>' +
      '  </div>' +
      '</div>';

    function close() { root.innerHTML = ''; }
    document.getElementById('qh-auth-close').onclick = close;
    document.getElementById('qh-auth-backdrop').onclick = function (e) {
      if (e.target.id === 'qh-auth-backdrop') close();
    };
    Array.prototype.forEach.call(root.querySelectorAll('.qh-auth-tab'), function (tab) {
      tab.onclick = function () { showAuthModal(tab.getAttribute('data-mode')); };
    });
    root.querySelector('.qh-auth-hint').onclick = function () {
      var form = document.getElementById('qh-auth-form');
      form.username.value = 'demo';
      form.password.value = 'demo1234';
    };
    document.getElementById('qh-auth-form').onsubmit = function (e) {
      e.preventDefault();
      var form = e.target;
      var msg = document.getElementById('qh-auth-msg');
      msg.textContent = '提交中…';
      var endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      api(endpoint, { method: 'POST', body: { username: form.username.value, password: form.password.value } })
        .then(function (res) {
          if (!res.ok) { msg.textContent = res.message || '操作失败'; return; }
          setSession(res.token, res.user);
          close();
          renderAccountBar();
          pullProductsFromServer();
          if (window.QH.ui && QH.ui.toast) QH.ui.toast('登录成功，欢迎回来');
        })
        .catch(function () { msg.textContent = '无法连接服务器，请确认后端已启动'; });
    };
  }

  // 登录后从后端拉取商品，合并进本地（后端为准，保证数据隔离与持久化）
  function pullProductsFromServer() {
    if (!getToken()) return Promise.resolve();
    return api('/api/products').then(function (res) {
      if (!res.ok || !Array.isArray(res.products)) return;
      var store = QH.store;
      if (!store || !store.replaceProducts) return;
      store.replaceProducts(res.products);
      if (window.QH.app && QH.app.rerender) QH.app.rerender();
    }).catch(function () {});
  }

  // ---- 顶部账号栏 ----
  function renderAccountBar() {
    var header = document.getElementById('site-header');
    if (!header) return;
    var old = document.getElementById('qh-account-bar');
    if (old) old.remove();
    var bar = document.createElement('div');
    bar.id = 'qh-account-bar';
    bar.className = 'qh-account-bar';
    var user = getUser();
    if (user) {
      bar.innerHTML = '<span class="qh-account-pill"><span class="qh-account-dot"></span>' +
        esc(user.username) + '</span>' +
        '<button class="qh-account-btn" id="qh-logout">退出</button>';
      document.getElementById('qh-logout').onclick = function () {
        clearSession();
        renderAccountBar();
        if (window.QH.ui && QH.ui.toast) QH.ui.toast('已退出登录');
      };
    } else {
      bar.innerHTML = '<button class="qh-account-btn qh-account-login" id="qh-login">登录 / 注册</button>';
      document.getElementById('qh-login').onclick = function () { showAuthModal('login'); };
    }
    header.appendChild(bar);
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // ---- 包装 store 写方法，同步到后端 ----
  function wrapStore() {
    var s = QH.store;
    if (!s || s.__wrapped) return;
    s.__wrapped = true;

    // 用后端商品替换本地列表（保留前端展示所需的派生字段）
    s.replaceProducts = function (list) {
      var state = s.getState();
      var artMap = { digital: 'camera', books: 'books', transport: 'bike', dorm: 'lamp', fashion: 'jacket', sports: 'racket', other: 'ukulele' };
      state.products = list.map(function (p) {
        var mine = getUser() && p.ownerId;
        return Object.assign({}, p, {
          originalPrice: p.originalPrice || Math.round(p.price * 1.6),
          distance: p.distance || '就在附近',
          views: p.views || 0,
          wants: p.wants || 0,
          tags: p.tags || ['校内面交'],
          highlights: p.highlights || [],
          badge: p.badge || '今日上新',
          mine: false,
          art: p.art || artMap[p.category] || 'camera',
          marketBand: p.marketBand || [Math.round(p.price * 0.8), Math.round(p.price * 1.3)],
          seller: p.seller || { name: '青禾同学', initial: '禾', tone: 'mint', tag: '校园认证', joined: '2024 年加入' }
        });
      });
      s.save();
      return state.products;
    };

    var origAdd = s.addProduct;
    s.addProduct = function (input) {
      var product = origAdd(input);
      sync('/api/products', 'POST', {
        title: product.title, category: product.category, price: product.price,
        condition: product.condition, description: product.description, location: product.location,
        art: product.art, tone: product.tone
      }).then(function (res) {
        if (res && res.ok && res.product) {
          // 用后端返回的 id 覆盖本地 id，保证后续同步一致
          var state = s.getState();
          var local = state.products.find(function (p) { return p.id === product.id; });
          if (local) { local.id = res.product.id; s.save(); }
        }
      });
      return product;
    };

    var origCreateOrder = s.createOrder;
    s.createOrder = function (product) {
      var result = origCreateOrder(product);
      if (!result.existed) {
        sync('/api/orders', 'POST', { productId: product.id }).then(function (res) {
          if (res && res.ok && res.order) {
            var state = s.getState();
            var order = state.orders.find(function (o) { return o.id === result.order.id; });
            if (order) { order.id = res.order.id; s.save(); }
          }
        });
      }
      return result;
    };

    var origComplete = s.completeOrder;
    s.completeOrder = function (orderId) {
      var order = origComplete(orderId);
      sync('/api/orders/' + encodeURIComponent(orderId) + '/complete', 'POST', {});
      return order;
    };

    var origToggleFav = s.toggleFavorite;
    s.toggleFavorite = function (id) {
      var added = origToggleFav(id);
      sync('/api/favorites/' + encodeURIComponent(id), 'POST', {});
      return added;
    };
  }

  // ---- 初始化 ----
  function init() {
    wrapStore();
    // 等 header 渲染完成后再挂账号栏
    setTimeout(renderAccountBar, 300);
    // 已登录则拉取后端数据
    if (getToken()) pullProductsFromServer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  QH.auth = {
    showAuthModal: showAuthModal,
    getToken: getToken,
    getUser: getUser,
    isLoggedIn: function () { return !!getToken(); },
    pullProductsFromServer: pullProductsFromServer
  };
})();
