/* 青禾集 · 本地状态层
 * 使用 localStorage 持久化，保证网页刷新后仍可继续操作。
 */
window.QH = window.QH || {};

(function () {
  const KEY = 'qinghe_market_web_v1';
  const VERSION = 1;
  const now = Date.now();
  let state = null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function createSeedState() {
    return {
      version: VERSION,
      products: clone(QH.data.products),
      favorites: ['p1003'],
      chats: clone(QH.data.chats),
      orders: [],
      reviews: clone(QH.data.reviews),
      profile: clone(QH.data.profile),
      demandTasks: [],
      logs: [
        {
          id: 'log_seed_ops',
          agentId: 'ops',
          title: '完成开市巡检',
          summary: '扫描 10 件在售商品与 2 条审核线索，未发现需要立即下架的内容。',
          status: 'done',
          at: now - 42 * 60 * 1000,
          steps: [
            { label: '感知', detail: '读取在售商品与待处理审核线索' },
            { label: '规划', detail: '按价格异常、重复发布、过期供给三类任务巡检' },
            { label: '调用工具', detail: '商品库、相似度检测、内容规则引擎' },
            { label: '行动', detail: '生成 2 条待人工确认的复核任务' },
            { label: '反思', detail: '低风险提醒自动执行，高风险保留人工判断' }
          ]
        }
      ],
      notifications: [
        {
          id: 'n_seed_ops',
          agentId: 'ops',
          title: '开市巡检完成',
          body: '治理 Agent 已完成首轮巡检，2 条线索等待人工确认。',
          at: now - 42 * 60 * 1000,
          read: false,
          href: '#/agents'
        },
        {
          id: 'n_seed_welcome',
          agentId: 'demand',
          title: '五个 Agent 已就位',
          body: '从发布到成交，它们会在各自的场景里主动接手。',
          at: now - 4 * 60 * 60 * 1000,
          read: true,
          href: '#/agents'
        }
      ],
      searches: [],
      meta: {
        lastOpsRun: now - 42 * 60 * 1000,
        lastTrustScan: null,
        dealReplies: 0,
        publishedCount: 0
      }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== VERSION || !Array.isArray(parsed.products)) return null;
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn('青禾集：本地存储失败', err);
      return false;
    }
  }

  function init() {
    if (state) return state;
    const loaded = load();
    state = loaded || createSeedState();
    if (!loaded) save();
    return state;
  }

  function getProduct(id) {
    init();
    return state.products.find(function (product) {
      return product.id === id;
    }) || null;
  }

  function getChat(id) {
    init();
    return state.chats.find(function (chat) {
      return chat.id === id;
    }) || null;
  }

  function getChatByProduct(productId) {
    init();
    return state.chats.find(function (chat) {
      return chat.productId === productId;
    }) || null;
  }

  function toggleFavorite(id) {
    init();
    const index = state.favorites.indexOf(id);
    if (index > -1) state.favorites.splice(index, 1);
    else state.favorites.unshift(id);
    save();
    return index === -1;
  }

  function isFavorite(id) {
    init();
    return state.favorites.indexOf(id) > -1;
  }

  function addProduct(input) {
    init();
    const category = input.category || 'other';
    const artMap = {
      digital: 'camera',
      books: 'books',
      transport: 'bike',
      dorm: 'lamp',
      fashion: 'jacket',
      sports: 'racket',
      other: 'ukulele'
    };
    const toneMap = {
      digital: 'peach',
      books: 'butter',
      transport: 'mint',
      dorm: 'sand',
      fashion: 'moss',
      sports: 'sky',
      other: 'sand'
    };
    const price = Number(input.price) || 0;
    const product = {
      id: uid('p'),
      title: input.title,
      category: category,
      price: price,
      originalPrice: Number(input.originalPrice) || 0,
      condition: input.condition || '九成新',
      description: input.description,
      location: input.location || '校内面交',
      distance: '就在附近',
      createdAt: Date.now(),
      views: 0,
      wants: 0,
      tags: input.tags && input.tags.length ? input.tags : ['校内面交'],
      highlights: input.highlights || [],
      badge: '刚刚发布',
      status: 'active',
      mine: true,
      art: artMap[category] || 'camera',
      artCode: 'NEW / ' + String(state.products.length + 1).padStart(2, '0'),
      tone: toneMap[category] || 'sand',
      marketBand: [Math.max(1, Math.round(price * 0.78)), Math.round(price * 1.24)],
      cover: input.photos && input.photos.length ? input.photos[0] : '',
      photos: input.photos || [],
      seller: {
        name: state.profile.name,
        initial: state.profile.initial,
        tone: state.profile.tone,
        tag: '刚刚发布 · 校园认证',
        joined: state.profile.joined
      }
    };
    state.products.unshift(product);
    state.meta.publishedCount += 1;
    save();
    return product;
  }

  function updateProduct(id, patch) {
    init();
    const product = getProduct(id);
    if (!product) return null;
    Object.assign(product, patch);
    save();
    return product;
  }

  function removeProduct(id) {
    init();
    state.products = state.products.filter(function (product) {
      return product.id !== id;
    });
    state.favorites = state.favorites.filter(function (favoriteId) {
      return favoriteId !== id;
    });
    save();
  }

  function createOrder(product) {
    init();
    const existing = state.orders.find(function (order) {
      return order.productId === product.id && order.status === 'pending';
    });
    if (existing) return { order: existing, existed: true };

    const order = {
      id: uid('o'),
      productId: product.id,
      title: product.title,
      price: product.price,
      condition: product.condition,
      location: product.location,
      cover: product.cover || '',
      art: product.art,
      tone: product.tone,
      sellerName: product.seller.name,
      sellerInitial: product.seller.initial,
      status: 'pending',
      createdAt: Date.now()
    };
    state.orders.unshift(order);
    updateProduct(product.id, { status: 'reserved' });
    save();
    return { order: order, existed: false };
  }

  function completeOrder(orderId) {
    init();
    const order = state.orders.find(function (item) {
      return item.id === orderId;
    });
    if (!order) return null;
    order.status = 'completed';
    order.completedAt = Date.now();
    if (getProduct(order.productId)) {
      updateProduct(order.productId, { status: 'sold', badge: '已售出' });
    }
    save();
    return order;
  }

  function ensureChat(product) {
    init();
    let chat = getChatByProduct(product.id);
    if (chat) return chat;

    chat = {
      id: uid('c'),
      productId: product.id,
      peerName: product.seller.name,
      peerInitial: product.seller.initial,
      peerTone: product.seller.tone,
      unread: 0,
      dealAgent: true,
      updatedAt: Date.now(),
      messages: []
    };
    state.chats.unshift(chat);
    save();
    return chat;
  }

  function sendMessage(chatId, from, text) {
    init();
    const chat = getChat(chatId);
    if (!chat) return null;
    const message = {
      id: uid('m'),
      from: from,
      text: text,
      at: Date.now()
    };
    chat.messages.push(message);
    chat.updatedAt = message.at;
    chat.unread = from === 'peer' ? (chat.unread || 0) + 1 : 0;
    if (from === 'peer') {
      state.meta.dealReplies += 1;
    }
    save();
    return message;
  }

  function markChatRead(chatId) {
    init();
    const chat = getChat(chatId);
    if (!chat) return;
    chat.unread = 0;
    save();
  }

  function addDemandTask(query, parsed, matchIds) {
    init();
    const task = {
      id: uid('task'),
      query: query,
      parsed: parsed,
      status: 'active',
      matchIds: matchIds || [],
      createdAt: Date.now(),
      lastRunAt: Date.now(),
      runs: 1
    };
    state.demandTasks.unshift(task);
    save();
    return task;
  }

  function updateDemandTask(id, patch) {
    init();
    const task = state.demandTasks.find(function (item) {
      return item.id === id;
    });
    if (!task) return null;
    Object.assign(task, patch);
    save();
    return task;
  }

  function addLog(entry) {
    init();
    const log = Object.assign(
      {
        id: uid('log'),
        at: Date.now(),
        status: 'done'
      },
      entry
    );
    state.logs.unshift(log);
    state.logs = state.logs.slice(0, 40);
    save();
    return log;
  }

  function addNotification(notification) {
    init();
    const item = Object.assign(
      {
        id: uid('n'),
        at: Date.now(),
        read: false
      },
      notification
    );
    state.notifications.unshift(item);
    state.notifications = state.notifications.slice(0, 30);
    save();
    return item;
  }

  function markNotificationsRead() {
    init();
    state.notifications.forEach(function (item) {
      item.read = true;
    });
    save();
  }

  function markNotificationRead(id) {
    init();
    const item = state.notifications.find(function (notification) {
      return notification.id === id;
    });
    if (item) item.read = true;
    save();
  }

  function recordSearch(query) {
    init();
    const value = String(query || '').trim();
    if (!value) return;
    state.searches = state.searches.filter(function (item) {
      return item !== value;
    });
    state.searches.unshift(value);
    state.searches = state.searches.slice(0, 6);
    save();
  }

  function updateReview(id, patch) {
    init();
    const review = state.reviews.find(function (item) {
      return item.id === id;
    });
    if (!review) return null;
    Object.assign(review, patch);
    save();
    return review;
  }

  function addDemoReviews() {
    init();
    const demos = [
      {
        id: 'r1',
        title: '全新 iPhone 15 Pro 256G',
        price: 999,
        seller: '匿名用户',
        reason: '价格显著低于市场价，描述中包含站外联系方式',
        severity: 'high',
        source: '发布预检'
      },
      {
        id: 'r2',
        title: '高等数学 同济第七版',
        price: 18,
        seller: '周予安',
        reason: '图片与标题疑似重复发布 3 次',
        severity: 'medium',
        source: '重复发布检测'
      },
      {
        id: 'r3',
        title: 'iPad 9 64G + 一代笔',
        price: 450,
        seller: '沈知',
        reason: '价格明显低于同类，实拍图模糊且缺少序列号',
        severity: 'high',
        source: '信任 Agent 风险扫描'
      },
      {
        id: 'r4',
        title: '北面三合一冲锋衣 L 码',
        price: 280,
        seller: '江迟',
        reason: '图片显示袖口磨损，商品描述标注“无破损”',
        severity: 'medium',
        source: '图文一致性检查'
      }
    ];

    let added = 0;
    demos.forEach(function (demo) {
      const index = state.reviews.findIndex(function (review) {
        return review.id === demo.id;
      });
      if (index === -1) {
        state.reviews.push(Object.assign({}, demo, { status: 'pending' }));
        added += 1;
      } else if (state.reviews[index].status !== 'pending') {
        state.reviews[index] = Object.assign({}, demo, { status: 'pending' });
        added += 1;
      }
    });
    save();
    return added;
  }

  function updateProfile(patch) {
    init();
    Object.assign(state.profile, patch);
    state.products.forEach(function (product) {
      if (product.mine) {
        product.seller.name = state.profile.name;
        product.seller.initial = state.profile.initial;
      }
    });
    save();
    return state.profile;
  }

  function getStats() {
    init();
    const mine = state.products.filter(function (product) {
      return product.mine;
    });
    return {
      active: mine.filter(function (product) {
        return product.status === 'active' || product.status === 'reserved';
      }).length,
      sold: mine.filter(function (product) {
        return product.status === 'sold';
      }).length,
      favorites: state.favorites.length,
      orders: state.orders.length,
      unread: state.chats.reduce(function (sum, chat) {
        return sum + (Number(chat.unread) || 0);
      }, 0),
      notifications: state.notifications.filter(function (item) {
        return !item.read;
      }).length
    };
  }

  function reset() {
    localStorage.removeItem(KEY);
    state = createSeedState();
    save();
    return state;
  }

  QH.store = {
    init: init,
    save: save,
    reset: reset,
    getState: function () {
      return init();
    },
    getProduct: getProduct,
    getChat: getChat,
    getChatByProduct: getChatByProduct,
    toggleFavorite: toggleFavorite,
    isFavorite: isFavorite,
    addProduct: addProduct,
    updateProduct: updateProduct,
    removeProduct: removeProduct,
    createOrder: createOrder,
    completeOrder: completeOrder,
    ensureChat: ensureChat,
    sendMessage: sendMessage,
    markChatRead: markChatRead,
    addDemandTask: addDemandTask,
    updateDemandTask: updateDemandTask,
    addLog: addLog,
    addNotification: addNotification,
    markNotificationsRead: markNotificationsRead,
    markNotificationRead: markNotificationRead,
    recordSearch: recordSearch,
    updateReview: updateReview,
    addDemoReviews: addDemoReviews,
    updateProfile: updateProfile,
    getStats: getStats,
    uid: uid
  };
})();
