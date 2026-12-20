/* 青禾集 · 网站运行时 */
(function () {
  const data = QH.data;
  const store = QH.store;
  const agents = QH.agents;
  const ui = QH.ui;
  const views = QH.views;
  const icon = ui.icon;
  const esc = ui.esc;

  const appEl = document.getElementById('app');
  const headerEl = document.getElementById('site-header');
  const footerEl = document.getElementById('site-footer');
  const mobileNavEl = document.getElementById('mobile-nav');
  const modalRoot = document.getElementById('modal-root');
  const consoleEl = document.getElementById('agent-console');
  const toastRoot = document.getElementById('toast-root');

  function createDraft() {
    return {
      title: '',
      description: '',
      category: 'digital',
      condition: '九成新',
      price: '',
      originalPrice: '',
      location: '',
      photos: [],
      tags: [],
      negotiable: true
    };
  }

  function parseRoute() {
    const raw = (window.location.hash || '#/').replace(/^#/, '');
    const split = raw.split('?');
    const path = '/' + (split[0] || '').replace(/^\/+/, '');
    const params = new URLSearchParams(split[1] || '');
    const segments = path.split('/').filter(Boolean);
    return {
      path: path === '/' ? '/' : path.replace(/\/+$/, ''),
      params: params,
      segments: segments
    };
  }

  function setPath(path, replace) {
    const target = path.startsWith('#') ? path : '#' + path;
    if (window.location.hash === target) {
      App.route(true);
      return;
    }
    if (replace && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', target);
      App.route(true);
    } else {
      window.location.hash = target;
    }
  }

  const App = {
    ui: {
      category: 'all',
      sort: 'recommend',
      orderTab: 'all',
      listingTab: 'active',
      draft: createDraft(),
      chatDraft: '',
      typingChat: '',
      focusChat: false,
      opsResult: null,
      riskResult: null
    },

    routeData: null,
    viewedProducts: new Set(),
    consoleToken: 0,
    consoleTimer: null,
    replyTimers: {},

    init() {
      store.init();
      this.bindEvents();
      this.renderChrome();
      this.route(false);
    },

    bindEvents() {
      window.addEventListener('hashchange', () => this.route(true));
      document.addEventListener('click', (event) => this.onClick(event));
      document.addEventListener('submit', (event) => this.onSubmit(event));
      document.addEventListener('input', (event) => this.onInput(event));
      document.addEventListener('change', (event) => this.onChange(event));
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          this.closeModal();
          this.closeConsole();
        }
      });
    },

    route(scroll) {
      const route = parseRoute();
      this.routeData = route;

      if (route.path.startsWith('/product/')) {
        const product = store.getProduct(route.segments[1]);
        if (product && !this.viewedProducts.has(product.id)) {
          product.views = Number(product.views || 0) + 1;
          store.save();
          this.viewedProducts.add(product.id);
        }
      }
      if (route.path.startsWith('/chat/')) {
        const chat = store.getChat(route.segments[1]);
        if (chat) store.markChatRead(chat.id);
      }

      this.renderChrome();
      this.renderPage(route);
      document.title = this.pageTitle(route);
      document.body.classList.toggle('chat-route', route.path.startsWith('/chat/'));
      if (scroll) window.scrollTo(0, 0);
      this.afterRender(route);
    },

    refresh(keepScroll) {
      const y = window.scrollY;
      const route = this.routeData || parseRoute();
      this.renderChrome();
      this.renderPage(route);
      if (keepScroll) {
        window.scrollTo(0, y);
      }
      this.afterRender(route);
    },

    pageTitle(route) {
      const base = '青禾集';
      if (route.path === '/') return base + ' · 校园闲置交易平台';
      if (route.path === '/agents') return 'Agent 工作台 · ' + base;
      if (route.path === '/search') return '让 Agent 帮你找 · ' + base;
      if (route.path === '/publish') return '发布闲置 · ' + base;
      if (route.path === '/messages' || route.path.startsWith('/chat/')) return '消息 · ' + base;
      if (route.path === '/orders') return '我的订单 · ' + base;
      if (route.path === '/favorites') return '我的收藏 · ' + base;
      if (route.path === '/listings') return '我的发布 · ' + base;
      if (route.path === '/profile') return '我的 · ' + base;
      if (route.path.startsWith('/product/')) {
        const product = store.getProduct(route.segments[1]);
        return product ? product.title + ' · ' + base : base;
      }
      return base;
    },

    renderChrome() {
      const s = store.getState();
      const route = this.routeData || parseRoute();
      const path = route.path;
      const stats = store.getStats();
      const pageActive = {
        market: path === '/' || path === '/search' || path.startsWith('/product/'),
        agents: path === '/agents',
        messages: path === '/messages' || path.startsWith('/chat/'),
        orders: path === '/orders'
      };
      const navItems = [
        ['market', '#/', '集市', 'home'],
        ['agents', '#/agents', '智能体', 'compass'],
        ['messages', '#/messages', '消息', 'chat'],
        ['orders', '#/orders', '订单', 'package']
      ];

      headerEl.innerHTML = `
        <div class="header-inner container">
          <a class="brand" href="#/" aria-label="青禾集首页">
            <span class="brand-mark">${icon('leaf')}</span>
            <span class="brand-copy"><strong>青禾集</strong><small>QINGHE MARKET</small></span>
          </a>

          <nav class="main-nav" aria-label="主导航">
            ${navItems
              .map(function (item) {
                return `<a class="nav-link ${pageActive[item[0]] ? 'is-active' : ''}" href="${item[1]}" ${
                  pageActive[item[0]] ? 'aria-current="page"' : ''
                }>${item[2]}${
                  item[0] === 'messages' && stats.unread
                    ? `<span class="nav-badge">${stats.unread}</span>`
                    : ''
                }</a>`;
              })
              .join('')}
          </nav>

          <div class="header-actions">
            <a class="icon-btn header-search" href="#/search" aria-label="搜索">${icon('search')}</a>
            <button class="icon-btn notif-button" type="button" data-action="open-notifications" aria-label="通知">
              ${icon('bell')}
              ${stats.notifications ? `<span class="icon-badge">${stats.notifications}</span>` : ''}
            </button>
            <a class="header-avatar" href="#/profile" aria-label="我的主页">${ui.avatar(s.profile, 'avatar-sm')}</a>
            <a href="#/publish" class="btn btn-primary btn-sm header-publish">${icon('plus')} 发布闲置</a>
          </div>
        </div>
      `;

      mobileNavEl.innerHTML = `
        <a href="#/" class="mobile-nav-item ${path === '/' ? 'is-active' : ''}">${icon('home')}<span>集市</span></a>
        <a href="#/agents" class="mobile-nav-item ${path === '/agents' ? 'is-active' : ''}">${icon('compass')}<span>智能体</span></a>
        <a href="#/publish" class="mobile-publish ${path === '/publish' ? 'is-active' : ''}" aria-label="发布闲置">${icon('plus')}</a>
        <a href="#/messages" class="mobile-nav-item ${path === '/messages' || path.startsWith('/chat/') ? 'is-active' : ''}">${icon('chat')}<span>消息</span>${stats.unread ? `<b>${stats.unread}</b>` : ''}</a>
        <a href="#/profile" class="mobile-nav-item ${path === '/profile' || path === '/orders' || path === '/favorites' || path === '/listings' ? 'is-active' : ''}">${icon('user')}<span>我的</span></a>
      `;

      footerEl.innerHTML = `
        <div class="footer-inner container">
          <div class="footer-brand-block">
            <a class="brand footer-brand" href="#/">
              <span class="brand-mark">${icon('leaf')}</span>
              <span class="brand-copy"><strong>青禾集</strong><small>QINGHE MARKET</small></span>
            </a>
            <p>让闲置在校园里再遇见一次。<br>五个 Agent 协作，但最终决定权留给人。</p>
            <span class="footer-live"><span class="live-dot"></span> Agent 系统运行中</span>
          </div>
          <div class="footer-links">
            <div><span>逛一逛</span><a href="#/">今日集市</a><a href="#/search">让 Agent 找货</a><a href="#/favorites">我的收藏</a></div>
            <div><span>在青禾集</span><a href="#/publish">发布闲置</a><a href="#/listings">我的小摊</a><a href="#/orders">我的订单</a></div>
            <div><span>关于</span><a href="#/agents">智能体小队</a><button type="button" data-action="open-safety">安全指南</button><a href="#/profile">我的主页</a></div>
          </div>
        </div>
        <div class="footer-bottom container">
          <span>© 2026 青禾集 · Campus Circular Market</span>
          <span>本地交互原型 · 数据保存在当前浏览器</span>
        </div>
      `;
    },

    renderPage(route) {
      let html = '';
      if (route.path === '/') html = views.home();
      else if (route.path === '/search') html = views.search(route);
      else if (route.path.startsWith('/product/')) html = views.product(route);
      else if (route.path === '/publish') html = views.publish();
      else if (route.path === '/messages' || route.path.startsWith('/chat/')) html = views.messages(route);
      else if (route.path === '/orders') html = views.orders();
      else if (route.path === '/favorites') html = views.favorites();
      else if (route.path === '/listings') html = views.listings();
      else if (route.path === '/profile') html = views.profile();
      else if (route.path === '/agents') html = views.agents();
      else html = views.notFound();
      appEl.innerHTML = html;
    },

    afterRender(route) {
      if (route.path.startsWith('/chat/')) {
        const messageBox = document.getElementById('chat-messages');
        if (messageBox) {
          requestAnimationFrame(function () {
            messageBox.scrollTop = messageBox.scrollHeight;
          });
        }
        if (this.ui.focusChat) {
          const input = document.querySelector('[data-chat-input]');
          if (input) {
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
          }
          this.ui.focusChat = false;
        }
      }
    },

    goSearch(query) {
      const q = String(query || '').trim();
      if (!q) {
        this.toast('先告诉 Agent 你想找什么', 'warn');
        return;
      }
      store.recordSearch(q);
      setPath('/search?q=' + encodeURIComponent(q));
    },

    openModal(content, options) {
      const opts = options || {};
      this.lastFocused = document.activeElement;
      modalRoot.innerHTML = `
        <div class="modal-backdrop" data-modal-backdrop>
          <div class="modal ${opts.size || ''}" role="dialog" aria-modal="true" aria-label="${esc(
            opts.label || '对话框'
          )}">
            <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭">${icon('close')}</button>
            ${content}
          </div>
        </div>`;
      document.body.classList.add('modal-open');
      const closeButton = modalRoot.querySelector('.modal-close');
      if (closeButton) closeButton.focus();
    },

    closeModal() {
      if (!modalRoot.innerHTML) return;
      modalRoot.innerHTML = '';
      document.body.classList.remove('modal-open');
      if (this.lastFocused && this.lastFocused.focus) this.lastFocused.focus();
    },

    toast(message, tone) {
      const el = document.createElement('div');
      el.className = 'toast toast-' + (tone || 'default');
      el.innerHTML = `${tone === 'warn' ? icon('alert') : tone === 'error' ? icon('alert') : icon('check')}<span>${esc(
        message
      )}</span>`;
      toastRoot.appendChild(el);
      requestAnimationFrame(function () {
        el.classList.add('is-show');
      });
      setTimeout(function () {
        el.classList.remove('is-show');
        setTimeout(function () {
          el.remove();
        }, 240);
      }, 2600);
    },

    runAgentConsole(agentId, title, steps, resultHtml) {
      const meta = ui.agentById(agentId) || data.agentMeta[0];
      const token = ++this.consoleToken;
      if (this.consoleTimer) clearTimeout(this.consoleTimer);
      if (this.consoleResolve) {
        this.consoleResolve(false);
        this.consoleResolve = null;
      }
      consoleEl.hidden = false;
      consoleEl.innerHTML = `
        <div class="console-card">
          <div class="console-head">
            <div class="console-agent">
              ${ui.agentIcon(agentId, 'agent-icon-sm')}
              <div><span class="eyebrow">AGENT RUN</span><strong>${esc(meta.name)}</strong></div>
            </div>
            <button type="button" class="console-close" data-action="close-agent-console" aria-label="关闭运行窗口">${icon('close')}</button>
          </div>
          <div class="console-title">${esc(title)}</div>
          <div class="console-progress"><span></span></div>
          <div class="console-steps">
            ${steps
              .map(function (step, index) {
                return `<div class="console-step" data-step="${index}">
                  <span class="console-step-dot">${String(index + 1).padStart(2, '0')}</span>
                  <div><strong>${esc(step.label)}</strong><p>${esc(step.detail)}</p></div>
                </div>`;
              })
              .join('')}
          </div>
          <div class="console-result" hidden>${resultHtml || ''}</div>
          <div class="console-foot">
            <span><span class="live-dot"></span> 本地 Agent 演示 · 工具调用与状态变更已执行</span>
            <span class="console-done-label" hidden>${icon('check')} 完成</span>
          </div>
        </div>`;
      const rows = consoleEl.querySelectorAll('.console-step');
      const bar = consoleEl.querySelector('.console-progress span');
      const result = consoleEl.querySelector('.console-result');
      const doneLabel = consoleEl.querySelector('.console-done-label');
      let index = 0;
      if (rows.length) rows[0].classList.add('is-active');
      if (bar) bar.style.width = Math.max(8, 100 / Math.max(rows.length, 1) / 3) + '%';

      return new Promise((resolve) => {
        this.consoleResolve = resolve;
        const finish = () => {
          if (token !== this.consoleToken) {
            resolve(false);
            return;
          }
          rows.forEach(function (row) {
            row.classList.remove('is-active');
            row.classList.add('is-done');
          });
          if (bar) bar.style.width = '100%';
          if (result) result.hidden = false;
          if (doneLabel) doneLabel.hidden = false;
          if (this.consoleResolve === resolve) this.consoleResolve = null;
          resolve(true);
        };

        if (!rows.length) {
          finish();
          return;
        }

        const tick = () => {
          if (token !== this.consoleToken) {
            resolve(false);
            return;
          }
          rows[index].classList.remove('is-active');
          rows[index].classList.add('is-done');
          index += 1;
          if (bar) bar.style.width = Math.round((index / rows.length) * 100) + '%';
          if (index >= rows.length) {
            finish();
            return;
          }
          rows[index].classList.add('is-active');
          this.consoleTimer = setTimeout(tick, 420);
        };

        this.consoleTimer = setTimeout(tick, 620);
      });
    },

    closeConsole() {
      this.consoleToken += 1;
      if (this.consoleTimer) clearTimeout(this.consoleTimer);
      if (this.consoleResolve) {
        const resolve = this.consoleResolve;
        this.consoleResolve = null;
        resolve(false);
      }
      consoleEl.hidden = true;
      consoleEl.innerHTML = '';
    },

    openNotifications() {
      const s = store.getState();
      const items = s.notifications;
      this.openModal(
        `<div class="modal-eyebrow">${icon('bell')} NOTIFICATIONS</div>
         <h2 class="modal-title">Agent 通知</h2>
         <p class="modal-subtitle">来自需求、信任和治理 Agent 的工作更新。</p>
         ${
           items.length
             ? `<div class="notification-list">${items
                 .map(function (item) {
                   return `<button type="button" class="notification-item ${item.read ? '' : 'is-unread'}"
                     data-action="open-notification" data-id="${item.id}" data-href="${esc(item.href || '')}">
                     ${ui.agentIcon(item.agentId)}
                     <div><strong>${esc(item.title)}</strong><p>${esc(item.body)}</p><span>${ui.timeAgo(
                       item.at
                     )}</span></div>
                     ${item.read ? '' : '<span class="unread-dot"></span>'}
                   </button>`;
                 })
                 .join('')}</div>
              <div class="modal-actions spread">
                <button type="button" class="btn btn-text" data-action="mark-notifications-read">全部标记已读</button>
                <a href="#/agents" class="btn btn-ghost" data-action="close-modal">进入工作台 ${icon('arrow-right')}</a>
              </div>`
             : '<div class="modal-empty">暂时没有新的 Agent 通知。</div>'
         }`,
        { label: 'Agent 通知', size: 'modal-sm' }
      );
    },

    openTrace(logId) {
      const log = store.getState().logs.find(function (item) {
        return item.id === logId;
      });
      if (!log) return;
      this.openModal(
        `<div class="modal-eyebrow">${ui.agentIcon(log.agentId)} TRACE / ${ui.fullTime(log.at)}</div>
         <h2 class="modal-title">${esc(log.title)}</h2>
         <p class="modal-subtitle">${esc(log.summary)}</p>
         <div class="trace-modal-list">
          ${log.steps
            .map(function (step, index) {
              return `<div class="trace-modal-step">
                <span class="trace-modal-index">${String(index + 1).padStart(2, '0')}</span>
                <div><strong>${esc(step.label)}</strong><p>${esc(step.detail)}</p></div>
              </div>`;
            })
            .join('')}
         </div>
         <div class="modal-actions">
          <span class="modal-policy">${icon('lock')} Agent 行为已记录，可复核</span>
          <button type="button" class="btn btn-primary" data-action="close-modal">关闭</button>
         </div>`,
        { label: 'Agent 执行轨迹' }
      );
    },

    openSafety() {
      this.openModal(
        `<div class="modal-eyebrow">${icon('shield')} SAFETY GUIDE</div>
         <h2 class="modal-title">校园面交安全指南</h2>
         <p class="modal-subtitle">成交 Agent 会在交易中提醒风险，但最终仍需你自己确认。</p>
         <div class="safety-modal-list">
          <div><span>01</span><p><strong>只在公共场所见面</strong>食堂、图书馆、宿舍楼下都可以。不要独自前往偏僻地点。</p></div>
          <div><span>02</span><p><strong>先验货，再付款</strong>数码产品现场开机测试，衣物现场试穿，书籍检查缺页。</p></div>
          <div><span>03</span><p><strong>不脱离平台沟通</strong>不提前转账，不扫陌生二维码，不把验证码发给任何人。</p></div>
          <div><span>04</span><p><strong>保留对话记录</strong>遇到纠纷或异常，保留聊天与商品页面，方便平台人工介入。</p></div>
         </div>
         <div class="modal-actions">
          <span class="modal-policy">${icon('lock')} 资金与争议永远不由 Agent 单独处理</span>
          <button type="button" class="btn btn-primary" data-action="close-modal">我知道了</button>
         </div>`,
        { label: '安全指南' }
      );
    },

    openAgentInfo(agentId) {
      const meta = ui.agentById(agentId);
      if (!meta) return;
      const boundaries = {
        supply: ['可直接填写草稿与生成建议', '发布前必须由卖家确认', '不虚构品牌、配件和瑕疵'],
        demand: ['可直接检索与保存找货任务', '上新通知需用户开启', '不替用户下单'],
        deal: ['卖家授权后可回答事实问题', '议价不突破卖家设置底线', '付款与退款永远不接管'],
        trust: ['可生成估价与风险提示', '高风险进入人工复核', '不直接给卖家贴欺诈标签'],
        ops: ['可提醒、归档、关闭已售商品', '封号与处罚需人工确认', '所有动作留痕可申诉']
      };
      this.openModal(
        `<div class="modal-eyebrow">${ui.agentIcon(agentId)} ${esc(meta.en)} AGENT</div>
         <h2 class="modal-title">${esc(meta.name)}</h2>
         <p class="modal-subtitle">${esc(meta.tagline)}</p>
         <p class="agent-modal-desc">${esc(meta.description)}</p>
         <div class="agent-modal-grid">
          <div><span>工具</span><p>${meta.tools.map(esc).join(' · ')}</p></div>
          <div><span>自主等级</span><p>${esc(meta.autonomy)}</p></div>
         </div>
         <div class="agent-boundary-list">
          ${boundaries[agentId]
            .map(function (text, index) {
              return `<div><span>${index === 2 ? icon('lock') : icon('check')}</span><p>${esc(text)}</p></div>`;
            })
            .join('')}
         </div>
         <div class="modal-actions">
          <span class="modal-policy">${icon('cpu')} 模型只是认知内核，工具与策略层决定行动边界</span>
          <button type="button" class="btn btn-primary" data-action="close-modal">关闭</button>
         </div>`,
        { label: meta.name + ' 能力与边界' }
      );
    },

    openSupervisor() {
      const flow = [
        {
          title: '结构化产物',
          text: 'Agent 之间不直接自由对话，而是共享 ListingDraft、DemandTicket、RiskDossier 等结构化对象。'
        },
        {
          title: '事件总线',
          text: '新发布、订单完成、举报、长时间未回复都会触发对应 Agent。每个任务有明确起点和停止条件。'
        },
        {
          title: '策略层兜底',
          text: '资金、封号、退款、争议裁决不交给模型；Agent 提出动作，策略引擎与人工决定是否执行。'
        }
      ];
      this.openModal(
        `<div class="modal-eyebrow">${icon('cpu')} SUPERVISOR / 协作层</div>
         <h2 class="modal-title">五个 Agent，如何一起工作？</h2>
         <p class="modal-subtitle">它们通过共享任务状态和结构化产物协作，不进行无限制的 Agent 对话。</p>
         <div class="supervisor-flow">
          ${flow
            .map(function (item, index) {
              return `<div class="supervisor-flow-step">
                <span>0${index + 1}</span>
                <div><strong>${esc(item.title)}</strong><p>${esc(item.text)}</p></div>
              </div>`;
            })
            .join('')}
         </div>
         <div class="agent-modal-grid">
          <div><span>共享记忆</span><p>商品事实、对话状态、卖家底线、审核结果</p></div>
          <div><span>可追踪</span><p>每次规划、工具调用、行动和人工修正都会写入轨迹</p></div>
         </div>
         <div class="modal-actions">
          <span class="modal-policy">${icon('lock')} 所有 Agent 共用一套权限与停止条件</span>
          <button type="button" class="btn btn-primary" data-action="close-modal">知道了</button>
         </div>`,
        { label: '协作层规则' }
      );
    },

    async saveDemand(query) {
      if (!query) return;
      const existing = store.getState().demandTasks.find(function (task) {
        return task.query === query && task.status === 'active';
      });
      if (existing) {
        this.toast('这个需求已经在监听中', 'warn');
        return;
      }
      const result = agents.createDemandTask(query);
      await this.runAgentConsole(
        'demand',
        '创建持续找货任务',
        result.result.trace,
        `<div class="console-result-line"><strong>「${esc(query)}」已加入监听</strong><span>当前匹配 ${
          result.result.results.length
        } 件，未来有新商品上架时会再次判断。</span></div>
         <div class="console-result-actions"><a href="#/agents" class="btn btn-ghost btn-sm" data-action="close-agent-console">查看任务 ${icon(
           'arrow-right'
         )}</a></div>`
      );
      this.refresh(true);
      this.toast('需求 Agent 开始持续监听', 'success');
    },

    async runDemandTasks() {
      const result = agents.runDemandTasks();
      if (!result.count) {
        this.toast('还没有持续找货任务，先去搜索并保存一个需求', 'warn');
        return;
      }
      await this.runAgentConsole(
        'demand',
        '巡检所有找货任务',
        [
          { label: '感知', detail: '读取 ' + result.count + ' 个活跃找货任务' },
          { label: '规划', detail: '重新执行检索并与上次结果集对比' },
          { label: '调用工具', detail: '商品索引、价格与属性过滤、相似度排序' },
          {
            label: '行动',
            detail: '发现 ' + result.newMatchCount + ' 个新匹配，更新任务状态'
          },
          { label: '反思', detail: '没有新匹配时保持静默，避免打扰用户' }
        ],
        `<div class="console-result-line"><strong>巡检完成</strong><span>检查了 ${result.count} 个找货任务，新增 ${result.newMatchCount} 个匹配。</span></div>`
      );
      this.refresh(true);
      this.toast(result.newMatchCount ? '发现新的匹配商品' : '任务已巡检，暂无新增匹配', 'success');
    },

    async runRiskScan() {
      const result = agents.runRiskScan();
      this.ui.riskResult = result;
      await this.runAgentConsole(
        'trust',
        '全站交易风险扫描',
        result.log.steps,
        `<div class="console-result-line"><strong>扫描完成</strong><span>检查 ${result.products} 件在售商品，标记 ${result.flagged.length} 件需要额外关注。</span></div>
         ${
           result.flagged.length
             ? `<div class="console-mini-list">${result.flagged
                 .slice(0, 3)
                 .map(function (item) {
                   return `<span>${item.report.score} 分 · ${esc(item.product.title)}</span>`;
                 })
                 .join('')}</div>`
             : ''
         }`
      );
      this.refresh(true);
      this.toast('信任 Agent 已完成扫描', 'success');
    },

    async runOps() {
      let loadedDemoReviews = 0;
      const hasPendingReview = store.getState().reviews.some(function (review) {
        return review.status === 'pending';
      });
      // 演示环境：审核队列为空时，巡检自动补充可人工判断的示例线索。
      if (!hasPendingReview) {
        loadedDemoReviews = store.addDemoReviews();
      }
      const result = agents.inspectGovernance();
      this.ui.opsResult = result;
      await this.runAgentConsole(
        'ops',
        '治理巡检',
        result.log.steps,
        `<div class="console-result-line"><strong>巡检完成</strong><span>形成 ${result.findings.length} 条治理建议，${result.pendingCount} 条线索等待人工判断。</span></div>
         ${
           loadedDemoReviews
             ? `<p class="console-guard">审核队列为空，已自动补充 ${loadedDemoReviews} 条示例复核线索，供人工复查演示。</p>`
             : ''
         }
         <div class="console-result-actions"><a href="#/agents" class="btn btn-ghost btn-sm" data-action="close-agent-console">查看复核队列 ${icon(
           'arrow-right'
         )}</a></div>`
      );
      this.refresh(true);
      this.toast(loadedDemoReviews ? '已生成 ' + loadedDemoReviews + ' 条待复核线索' : '治理 Agent 已完成巡检', 'success');
    },

    async supplyAgent() {
      const draft = this.ui.draft;
      const before = agents.supplyQuality(draft);
      const result = agents.enhanceDraft(draft);
      this.ui.draft = Object.assign({}, draft, result.fields);
      const quality = agents.supplyQuality(this.ui.draft);
      store.addLog({
        agentId: 'supply',
        title: '完善发布草稿',
        summary: result.changes.length
          ? '补全了 ' + result.changes.join('、') + '，草稿完成度从 ' + before.score + ' 提升到 ' + quality.score + '。'
          : '草稿信息已经较完整，补充了价格参考与上架检查。',
        steps: result.trace
      });
      store.addNotification({
        agentId: 'supply',
        title: '发布草稿已体检',
        body: result.changes.length ? '供给 Agent 补全了 ' + result.changes.join('、') + '。' : '草稿信息完整，可以确认发布。',
        href: '#/publish'
      });
      this.refresh(true);
      await this.runAgentConsole(
        'supply',
        '补全发布草稿',
        result.trace,
        `<div class="console-result-line"><strong>上架完成度 ${quality.score} / 100</strong><span>${
          result.changes.length ? '已补全：' + esc(result.changes.join('、')) : '已有信息较完整'
        }。参考价 ¥${result.suggestions.priceRange[0]} – ¥${result.suggestions.priceRange[1]}。</span></div>
         <p class="console-guard">Agent 只写入了草稿。请检查内容是否真实，再决定是否发布。</p>`
      );
      this.refresh(true);
    },

    async deepTrust(productId) {
      const product = store.getProduct(productId);
      if (!product) return;
      const result = agents.deepTrustScan(product);
      await this.runAgentConsole(
        'trust',
        '深度核查「' + product.title + '」',
        result.log.steps,
        `<div class="console-result-line"><strong>信任评分 ${result.report.score} / 100</strong><span>${esc(
          result.report.verdict
        )} · 合理区间 ${result.report.bandText}</span></div>
         <div class="console-mini-list">${result.report.checklist
           .slice(0, 3)
           .map(function (item) {
             return `<span>${esc(item)}</span>`;
           })
           .join('')}</div>`
      );
      this.refresh(true);
      this.toast('交易参谋已更新', 'success');
    },

    openBuy(productId) {
      const product = store.getProduct(productId);
      if (!product) return;
      if (product.mine) {
        this.toast('这是你自己发布的商品', 'warn');
        return;
      }
      if (product.status !== 'active') {
        this.toast(product.status === 'sold' ? '这件好物已经售出' : '这件好物已被预订', 'warn');
        return;
      }
      this.openModal(
        `<div class="modal-eyebrow">${icon('package')} RESERVE ITEM</div>
         <h2 class="modal-title">确认预订这件好物？</h2>
         <p class="modal-subtitle">预订后商品会为你锁定，请在订单页联系卖家约定面交。</p>
         <div class="buy-summary">
           <div class="buy-summary-art">${QH.art.render(product, { badge: false })}</div>
           <div><span>${esc(data.categoryNames[product.category])} · ${esc(product.condition)}</span><strong>${esc(
             product.title
           )}</strong><p>${esc(product.location)} · ${esc(product.seller.name)}</p><b>¥${product.price}</b></div>
         </div>
         <div class="modal-actions">
           <button type="button" class="btn btn-ghost" data-action="close-modal">再想想</button>
           <button type="button" class="btn btn-primary" data-action="confirm-buy" data-id="${product.id}">确认预订 ${icon(
             'arrow-right'
           )}</button>
         </div>`,
        { label: '确认预订' }
      );
    },

    async confirmBuy(productId) {
      const product = store.getProduct(productId);
      if (!product) return;
      const result = store.createOrder(product);
      store.addLog({
        agentId: 'deal',
        title: result.existed ? '订单已在列表中' : '为你锁定「' + product.title + '」',
        summary: result.existed
          ? '这笔预订已经存在，无需重复创建。'
          : '生成待面交订单，商品状态已切换为已预订。下一步是联系卖家确认时间。',
        steps: [
          { label: '感知', detail: '读取商品状态、价格与你与卖家的会话' },
          { label: '规划', detail: '确认库存可用，生成预订并锁定商品' },
          { label: '调用工具', detail: '订单服务、商品状态、会话服务' },
          { label: '行动', detail: result.existed ? '识别到重复预订，未重复创建' : '订单创建成功，商品变为已预订' },
          { label: '反思', detail: '提醒你当面验货、先验后付，平台不接管资金' }
        ]
      });
      this.closeModal();
      this.renderChrome();
      this.toast(result.existed ? '已在这笔订单中' : '预订成功，去约个时间吧', 'success');
      setTimeout(() => setPath('/orders'), 450);
    },

    completeOrder(orderId) {
      this.openModal(
        `<div class="modal-eyebrow">${icon('check')} COMPLETE TRADE</div>
         <h2 class="modal-title">确认完成交易？</h2>
         <p class="modal-subtitle">请确认已经当面拿到物品并完成付款。完成后商品会标记为已售出，订单归档。</p>
         <div class="modal-actions">
           <button type="button" class="btn btn-ghost" data-action="close-modal">还没有</button>
           <button type="button" class="btn btn-primary" data-action="confirm-complete-order" data-id="${orderId}">确认完成 ${icon(
             'check'
           )}</button>
         </div>`,
        { label: '确认完成交易' }
      );
    },

    confirmCompleteOrder(orderId) {
      const order = store.completeOrder(orderId);
      if (!order) return;
      store.addLog({
        agentId: 'ops',
        title: '订单完成，商品已归档',
        summary: '「' + order.title + '」已完成交易，治理 Agent 已关闭该商品并停止巡检。',
        steps: [
          { label: '感知', detail: '收到订单完成事件' },
          { label: '行动', detail: '商品状态从已预订切换为已售出，退出公开集市' },
          { label: '反思', detail: '成交结果进入下一次定价与信任评估的样本' }
        ]
      });
      store.addNotification({
        agentId: 'ops',
        title: '交易已完成',
        body: '「' + order.title + '」已从公开集市归档。',
        href: '#/orders'
      });
      this.closeModal();
      this.refresh(true);
      this.toast('交易完成，好物继续被使用', 'success');
    },

    editProfile() {
      const profile = store.getState().profile;
      this.openModal(
        `<div class="modal-eyebrow">${icon('user')} PROFILE</div>
         <h2 class="modal-title">编辑资料</h2>
         <p class="modal-subtitle">昵称会同步到你发布的所有商品。</p>
         <label class="modal-field"><span>昵称</span><input id="profile-name-input" maxlength="12" value="${esc(
           profile.name
         )}"></label>
         <label class="modal-field"><span>学院与年级</span><input id="profile-major-input" maxlength="40" value="${esc(
           profile.major
         )}"></label>
         <label class="modal-field"><span>一句话介绍</span><textarea id="profile-bio-input" rows="3" maxlength="80">${esc(
           profile.bio
         )}</textarea></label>
         <div class="modal-actions">
           <button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>
           <button type="button" class="btn btn-primary" data-action="save-profile">保存资料</button>
         </div>`,
        { label: '编辑资料', size: 'modal-sm' }
      );
    },

    saveProfile() {
      const nameEl = document.getElementById('profile-name-input');
      const majorEl = document.getElementById('profile-major-input');
      const bioEl = document.getElementById('profile-bio-input');
      const name = nameEl ? nameEl.value.trim() : '';
      if (!name) {
        this.toast('昵称不能为空', 'warn');
        return;
      }
      store.updateProfile({
        name: name,
        initial: name.slice(0, 1),
        major: majorEl ? majorEl.value.trim() : '',
        bio: bioEl ? bioEl.value.trim() : ''
      });
      this.closeModal();
      this.refresh(true);
      this.toast('资料已更新', 'success');
    },

    resetDemo() {
      this.openModal(
        `<div class="modal-eyebrow">${icon('refresh')} RESET DEMO</div>
         <h2 class="modal-title">重置演示数据？</h2>
         <p class="modal-subtitle">会恢复初始商品、会话、订单、收藏与 Agent 日志。你上传的图片和发布内容会被清除。</p>
         <div class="modal-actions">
           <button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>
           <button type="button" class="btn btn-danger" data-action="confirm-reset">确认重置</button>
         </div>`,
        { label: '重置演示数据', size: 'modal-sm' }
      );
    },

    confirmReset() {
      store.reset();
      this.ui = {
        category: 'all',
        sort: 'recommend',
        orderTab: 'all',
        listingTab: 'active',
        draft: createDraft(),
        chatDraft: '',
        typingChat: '',
        focusChat: false,
        opsResult: null,
        riskResult: null
      };
      this.closeModal();
      this.closeConsole();
      this.toast('演示数据已恢复', 'success');
      setPath('/');
      this.refresh(false);
    },

    summarizeChat(chatId) {
      const chat = store.getChat(chatId);
      if (!chat) return;
      const product = store.getProduct(chat.productId);
      const summary = agents.summarizeChat(chat, product);
      store.addLog({
        agentId: 'deal',
        title: '总结一段对话',
        summary: summary.summary,
        steps: [
          { label: '感知', detail: '读取 ' + chat.messages.length + ' 条消息与商品上下文' },
          { label: '规划', detail: '提取已确认事项、未决问题与下一步动作' },
          { label: '调用工具', detail: '会话记忆、商品事实、面交提示' },
          { label: '行动', detail: '生成对话摘要与下一步建议' },
          { label: '反思', detail: '摘要只作辅助，不替双方做出交易承诺' }
        ]
      });
      this.openModal(
        `<div class="modal-eyebrow">${ui.agentIcon('deal')} CHAT SUMMARY</div>
         <h2 class="modal-title">${esc(summary.title)}</h2>
         <p class="modal-subtitle">${esc(summary.summary)}</p>
         <div class="summary-highlights">
          ${summary.highlights.map(function (line) { return `<p>${esc(line)}</p>`; }).join('')}
         </div>
         <div class="summary-next">${icon('arrow-right')} ${esc(summary.nextStep)}</div>
         <div class="modal-actions">
           <span class="modal-policy">${icon('lock')} 摘要保留在本地，不会替你发送承诺</span>
           <button type="button" class="btn btn-primary" data-action="close-modal">关闭</button>
         </div>`,
        { label: '对话摘要' }
      );
      this.renderChrome();
    },

    async savePhotoFiles(fileList) {
      const files = Array.from(fileList || []);
      const remaining = 4 - this.ui.draft.photos.length;
      if (!files.length || remaining <= 0) return;
      this.toast('正在压缩图片…', 'default');
      try {
        const images = await Promise.all(files.slice(0, remaining).map((file) => this.compressImage(file)));
        this.ui.draft.photos = this.ui.draft.photos.concat(images.filter(Boolean));
        this.refresh(true);
        this.toast('图片已加入草稿', 'success');
      } catch (err) {
        this.toast('图片处理失败，请重试', 'error');
      }
    },

    compressImage(file) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function () {
          const img = new Image();
          img.onload = function () {
            const max = 900;
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            const width = Math.max(1, Math.round(img.width * scale));
            const height = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.76));
          };
          img.onerror = function () {
            resolve(String(reader.result || ''));
          };
          img.src = String(reader.result || '');
        };
        reader.onerror = function () {
          resolve('');
        };
        reader.readAsDataURL(file);
      });
    },

    updatePublishLive() {
      const draft = this.ui.draft;
      const quality = agents.supplyQuality(draft);
      const titleEl = document.getElementById('preview-title');
      const priceEl = document.getElementById('preview-price');
      const scoreEl = document.getElementById('quality-score');
      const labelEl = document.getElementById('quality-label');
      const issuesEl = document.getElementById('quality-issues');
      if (titleEl) titleEl.textContent = draft.title || '你的下一条闲置';
      if (priceEl) priceEl.textContent = draft.price ? '¥' + draft.price : '待定价';
      if (scoreEl) {
        scoreEl.style.setProperty('--score', quality.score);
        const span = scoreEl.querySelector('span');
        if (span) span.textContent = quality.score;
      }
      if (labelEl) labelEl.textContent = quality.label;
      if (issuesEl) {
        issuesEl.innerHTML = quality.issues.length
          ? quality.issues
              .map(function (issue) {
                return `<div class="quality-issue">${icon('alert')} ${esc(issue)}</div>`;
              })
              .join('')
          : `<div class="quality-issue is-good">${icon('check')} 关键信息完整，可以发布</div>`;
      }
    },

    validatePublish() {
      const draft = this.ui.draft;
      if (!draft.title.trim() || draft.title.trim().length < 2) return '给闲置起个名字吧';
      if (!Number(draft.price) || Number(draft.price) <= 0) return '请填写合理的价格';
      if (Number(draft.price) > 99999) return '价格似乎有点高';
      if (!draft.location.trim()) return '请填写方便面交的地点';
      if (!draft.description.trim() || draft.description.trim().length < 5) return '再多描述几句物品情况吧';

      const publishText = draft.title + ' ' + draft.description;
      // 只有“加vx / vx号 / vx：”这类明确联系方式才拦截，避免误伤 VXE 等商品型号。
      const contactPattern = /(微信|加我|加vx|vx\s*号|vx\s*[:：]|加qq|qq\s*号|qq\s*[:：]|手机号|电话)/i;
      const bannedPattern = /(代考|代写|身份证|香烟)/;
      if (contactPattern.test(publishText)) {
        return '标题或描述里不要留微信/QQ/电话等站外联系方式，请使用站内「聊一聊」';
      }
      if (bannedPattern.test(publishText)) {
        return '标题或描述包含平台不允许的内容，请修改后再发布';
      }
      return '';
    },

    async submitPublish(form) {
      const error = this.validatePublish();
      if (error) {
        this.toast(error, 'warn');
        return;
      }
      const draft = this.ui.draft;
      const product = store.addProduct({
        title: draft.title.trim(),
        description: draft.description.trim(),
        category: draft.category,
        condition: draft.condition,
        price: Number(draft.price),
        originalPrice: Number(draft.originalPrice) || 0,
        location: draft.location.trim(),
        photos: draft.photos,
        tags: ['校内面交'].concat(draft.negotiable ? ['可小刀'] : [])
      });

      store.addLog({
        agentId: 'supply',
        title: '完成一次发布',
        summary: '「' + product.title + '」已上架。供给 Agent 完成信息体检，治理 Agent 完成发布前预检。',
        steps: [
          { label: '感知', detail: '读取最终草稿、图片和卖家确认' },
          { label: '行动', detail: '创建商品并写入公开集市' },
          { label: '反思', detail: '后续浏览与沟通数据将用于改进定价与文案建议' }
        ]
      });
      store.addLog({
        agentId: 'ops',
        title: '发布前预检通过',
        summary: '未发现违禁品、站外联系方式或明显重复内容，商品进入正常展示。',
        steps: [
          { label: '感知', detail: '检查标题、描述、价格与图片' },
          { label: '调用工具', detail: '内容规则、敏感词、重复度检测' },
          { label: '行动', detail: '审核通过并允许进入集市' },
          { label: '反思', detail: '发布后仍会进入持续巡检' }
        ]
      });
      if (store.getState().demandTasks.length) agents.runDemandTasks();

      this.ui.draft = createDraft();
      this.closeModal();
      setPath('/product/' + product.id);
      this.toast('发布成功，供给 Agent 已完成上架体检', 'success');
      await this.runAgentConsole(
        'supply',
        '发布上架',
        [
          { label: '感知', detail: '读取已确认的商品草稿' },
          { label: '规划', detail: '校验信息完整度、价格与内容安全' },
          { label: '调用工具', detail: '商品服务、内容检查、需求匹配' },
          { label: '行动', detail: '创建商品并加入公开集市' },
          { label: '反思', detail: '持续观察浏览与沟通数据，为下一次发布提供建议' }
        ],
        `<div class="console-result-line"><strong>「${esc(product.title)}」已上架</strong><span>发布前预检通过。你可以在「我的发布」里随时管理它。</span></div>
         <div class="console-result-actions"><a href="#/product/${product.id}" class="btn btn-ghost btn-sm" data-action="close-agent-console">查看商品 ${icon(
           'arrow-right'
         )}</a></div>`
      );
      this.refresh(true);
    },

    async sendChat(chatId, text) {
      const message = String(text || '').trim();
      if (!message) return;
      const chat = store.getChat(chatId);
      if (!chat) return;
      const product = store.getProduct(chat.productId);
      if (!product) {
        this.toast('这件商品已经不存在', 'warn');
        return;
      }

      store.sendMessage(chatId, 'me', message);
      this.ui.chatDraft = '';
      this.ui.focusChat = true;
      this.refresh(true);

      const reply = agents.buildDealReply(chat, product, message);
      this.ui.typingChat = chatId;
      this.refresh(true);
      if (this.replyTimers[chatId]) clearTimeout(this.replyTimers[chatId]);
      this.replyTimers[chatId] = setTimeout(() => {
        const storedMessage = store.sendMessage(chatId, 'peer', reply.text);
        if (storedMessage) {
          storedMessage.ai = true;
          store.save();
        }
        store.addLog({
          agentId: 'deal',
          title: '成交 Agent 回复买家',
          summary: '识别「' + reply.intentLabel + '」意图，基于商品事实生成回复；议价底线 ¥' + reply.floor + '。',
          steps: reply.plan
        });
        const currentRoute = parseRoute();
        if (currentRoute.path === '/chat/' + chatId) {
          store.markChatRead(chatId);
          this.ui.typingChat = '';
          this.ui.focusChat = true;
          this.refresh(true);
        } else {
          this.ui.typingChat = '';
          this.renderChrome();
        }
      }, reply.replyDelay);
    },

    onClick(event) {
      if (event.target.classList && event.target.classList.contains('modal-backdrop')) {
        this.closeModal();
        return;
      }

      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (!action) return;

      if (action === 'close-modal') {
        if (!actionEl.matches('a')) event.preventDefault();
        this.closeModal();
        return;
      }
      if (action === 'close-agent-console') {
        if (!actionEl.matches('a')) event.preventDefault();
        this.closeConsole();
        return;
      }
      if (action === 'open-notifications') {
        event.preventDefault();
        this.openNotifications();
        return;
      }
      if (action === 'mark-notifications-read') {
        store.markNotificationsRead();
        this.renderChrome();
        this.openNotifications();
        this.toast('Agent 通知已全部标记为已读');
        return;
      }
      if (action === 'open-notification') {
        const id = actionEl.dataset.id;
        const href = actionEl.dataset.href;
        store.markNotificationRead(id);
        this.closeModal();
        this.renderChrome();
        if (href) setPath(href.replace(/^#/, ''));
        return;
      }
      if (action === 'open-trace') {
        this.openTrace(actionEl.dataset.id);
        return;
      }
      if (action === 'open-agent-info') {
        this.openAgentInfo(actionEl.dataset.id);
        return;
      }
      if (action === 'open-supervisor') {
        this.openSupervisor();
        return;
      }
      if (action === 'open-safety') {
        event.preventDefault();
        this.openSafety();
        return;
      }
      if (action === 'quick-search') {
        this.goSearch(actionEl.dataset.q);
        return;
      }
      if (action === 'select-category') {
        this.ui.category = actionEl.dataset.category;
        this.refresh(true);
        return;
      }
      if (action === 'set-sort') {
        this.ui.sort = actionEl.dataset.sort;
        this.refresh(true);
        return;
      }
      if (action === 'favorite') {
        event.preventDefault();
        const id = actionEl.dataset.id;
        if (!id) return;
        const added = store.toggleFavorite(id);
        this.refresh(true);
        this.toast(added ? '已加入收藏' : '已取消收藏');
        return;
      }
      if (action === 'save-demand') {
        this.saveDemand(actionEl.dataset.q);
        return;
      }
      if (action === 'run-demand-tasks') {
        this.runDemandTasks();
        return;
      }
      if (action === 'run-risk-scan') {
        this.runRiskScan();
        return;
      }
      if (action === 'run-ops') {
        this.runOps();
        return;
      }
      if (action === 'supply-agent') {
        this.supplyAgent();
        return;
      }
      if (action === 'deep-trust') {
        this.deepTrust(actionEl.dataset.id);
        return;
      }
      if (action === 'contact-seller') {
        this.contactSeller(actionEl.dataset.id);
        return;
      }
      if (action === 'buy-product') {
        this.openBuy(actionEl.dataset.id);
        return;
      }
      if (action === 'confirm-buy') {
        this.confirmBuy(actionEl.dataset.id);
        return;
      }
      if (action === 'complete-order') {
        this.completeOrder(actionEl.dataset.id);
        return;
      }
      if (action === 'confirm-complete-order') {
        this.confirmCompleteOrder(actionEl.dataset.id);
        return;
      }
      if (action === 'contact-order-seller') {
        this.contactSeller(actionEl.dataset.product);
        return;
      }
      if (action === 'set-order-tab') {
        this.ui.orderTab = actionEl.dataset.tab;
        this.refresh(true);
        return;
      }
      if (action === 'set-listing-tab') {
        this.ui.listingTab = actionEl.dataset.tab;
        this.refresh(true);
        return;
      }
      if (action === 'mark-sold') {
        this.markSold(actionEl.dataset.id);
        return;
      }
      if (action === 'delete-listing') {
        this.deleteListing(actionEl.dataset.id);
        return;
      }
      if (action === 'add-demo-reviews') {
        const added = store.addDemoReviews();
        this.refresh(true);
        this.toast(added ? '已载入 ' + added + ' 条示例复核线索' : '示例复核线索已经在队列中', added ? 'success' : 'warn');
        return;
      }
      if (action === 'resolve-review') {
        agents.resolveReview(actionEl.dataset.id, actionEl.dataset.decision);
        this.refresh(true);
        this.toast(actionEl.dataset.decision === 'reject' ? '已隐藏该商品' : '已保留商品');
        return;
      }
      if (action === 'edit-profile') {
        this.editProfile();
        return;
      }
      if (action === 'save-profile') {
        this.saveProfile();
        return;
      }
      if (action === 'reset-demo') {
        this.resetDemo();
        return;
      }
      if (action === 'confirm-reset') {
        this.confirmReset();
        return;
      }
      if (action === 'open-photo-picker') {
        const input = document.getElementById('photo-input');
        if (input) input.click();
        return;
      }
      if (action === 'remove-photo') {
        const index = Number(actionEl.dataset.index);
        this.ui.draft.photos.splice(index, 1);
        this.refresh(true);
        return;
      }
      if (action === 'draft-category') {
        this.ui.draft.category = actionEl.dataset.value;
        this.refresh(true);
        return;
      }
      if (action === 'draft-condition') {
        this.ui.draft.condition = actionEl.dataset.value;
        this.refresh(true);
        return;
      }
      if (action === 'chat-suggest') {
        this.ui.chatDraft = actionEl.dataset.text || '';
        this.ui.focusChat = true;
        this.refresh(true);
        return;
      }
      if (action === 'summarize-chat') {
        this.summarizeChat(actionEl.dataset.id);
        return;
      }
    },

    onSubmit(event) {
      const form = event.target.closest('form');
      if (!form) return;
      event.preventDefault();
      const type = form.dataset.form;
      if (type === 'search') {
        const input = form.querySelector('input[name="q"]');
        this.goSearch(input ? input.value : '');
      } else if (type === 'publish') {
        this.submitPublish(form);
      } else if (type === 'chat') {
        const textarea = form.querySelector('textarea[name="message"]');
        this.sendChat(form.dataset.chatId, textarea ? textarea.value : '');
      }
    },

    onInput(event) {
      const target = event.target;
      if (target.matches('[data-draft-field]')) {
        this.ui.draft[target.dataset.draftField] = target.value;
        this.updatePublishLive();
      }
      if (target.matches('[data-chat-input]')) {
        this.ui.chatDraft = target.value;
      }
    },

    onChange(event) {
      const target = event.target;
      if (target.matches('[data-photo-input]')) {
        this.savePhotoFiles(target.files);
        target.value = '';
        return;
      }
      if (target.matches('[data-draft-check]')) {
        this.ui.draft[target.dataset.draftCheck] = target.checked;
      }
    },

    contactSeller(productId) {
      const product = store.getProduct(productId);
      if (!product) {
        this.toast('商品不存在或已被删除', 'warn');
        return;
      }
      if (product.mine) {
        this.toast('这是你发布的商品，去「我的发布」管理吧', 'warn');
        return;
      }
      const chat = store.ensureChat(product);
      setPath('/chat/' + chat.id);
    },

    markSold(productId) {
      const product = store.getProduct(productId);
      if (!product) return;
      this.openModal(
        `<div class="modal-eyebrow">${icon('check')} MARK AS SOLD</div>
         <h2 class="modal-title">标记为已售出？</h2>
         <p class="modal-subtitle">「${esc(product.title)}」会从公开集市移入已售列表。</p>
         <div class="modal-actions">
           <button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>
           <button type="button" class="btn btn-primary" data-action="confirm-mark-sold" data-id="${product.id}">确认售出</button>
         </div>`,
        { label: '标记已售', size: 'modal-sm' }
      );
    },

    deleteListing(productId) {
      const product = store.getProduct(productId);
      if (!product) return;
      this.openModal(
        `<div class="modal-eyebrow">${icon('trash')} DELETE LISTING</div>
         <h2 class="modal-title">删除这件闲置？</h2>
         <p class="modal-subtitle">删除后无法恢复，相关商品会从收藏和集市中移除。</p>
         <div class="modal-actions">
           <button type="button" class="btn btn-ghost" data-action="close-modal">取消</button>
           <button type="button" class="btn btn-danger" data-action="confirm-delete-listing" data-id="${product.id}">确认删除</button>
         </div>`,
        { label: '删除商品', size: 'modal-sm' }
      );
    }
  };

  document.addEventListener('click', function (event) {
    const actionEl = event.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    if (action === 'confirm-mark-sold') {
      event.preventDefault();
      const id = actionEl.dataset.id;
      store.updateProduct(id, { status: 'sold', badge: '已售出' });
      store.addLog({
        agentId: 'ops',
        title: '商品标记为已售出',
        summary: '「' + (store.getProduct(id) ? store.getProduct(id).title : '商品') + '」已从公开陈列出清。',
        steps: [
          { label: '感知', detail: '收到卖家标记已售' },
          { label: '行动', detail: '更新商品状态并停止曝光' },
          { label: '反思', detail: '后续可提醒卖家补充分成交流程' }
        ]
      });
      App.closeModal();
      App.refresh(true);
      App.toast('已标记为售出', 'success');
    }
    if (action === 'confirm-delete-listing') {
      event.preventDefault();
      const id = actionEl.dataset.id;
      store.removeProduct(id);
      App.closeModal();
      App.refresh(true);
      App.toast('已删除这件闲置');
    }
  });

  QH.app = App;
  App.init();
})();
