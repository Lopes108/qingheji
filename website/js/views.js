/* 青禾集 · 页面视图 */
window.QH = window.QH || {};

(function () {
  const data = QH.data;
  const store = QH.store;
  const agents = QH.agents;
  const ui = QH.ui;
  const icon = ui.icon;
  const esc = ui.esc;

  function state() {
    return store.getState();
  }

  function appUi() {
    return QH.app.ui;
  }

  function currentAgentStatus(agentId, s) {
    const pendingReviews = s.reviews.filter(function (review) {
      return review.status === 'pending';
    }).length;
    const activeTasks = s.demandTasks.filter(function (task) {
      return task.status === 'active';
    }).length;
    if (agentId === 'demand') {
      return activeTasks ? { text: activeTasks + ' 个任务监听中', tone: 'live' } : { text: '待命中', tone: 'idle' };
    }
    if (agentId === 'deal') {
      return { text: '托管 ' + s.chats.length + ' 段会话', tone: 'live' };
    }
    if (agentId === 'ops') {
      return pendingReviews
        ? { text: pendingReviews + ' 条待复核', tone: 'warn' }
        : { text: '巡检正常', tone: 'live' };
    }
    if (agentId === 'trust') {
      return { text: s.meta.lastTrustScan ? '刚完成风险扫描' : '持续监测中', tone: 'live' };
    }
    return { text: '等待下一次发布', tone: 'idle' };
  }

  function latestLog(agentId) {
    return state().logs.find(function (log) {
      return log.agentId === agentId;
    });
  }

  function categoryArt(category) {
    const map = {
      digital: 'camera',
      books: 'books',
      transport: 'bike',
      dorm: 'lamp',
      fashion: 'jacket',
      sports: 'racket',
      other: 'ukulele'
    };
    return map[category] || 'camera';
  }

  function categoryTone(category) {
    const map = {
      digital: 'peach',
      books: 'butter',
      transport: 'mint',
      dorm: 'sand',
      fashion: 'moss',
      sports: 'sky',
      other: 'sand'
    };
    return map[category] || 'sand';
  }

  function distanceValue(product) {
    if (!product.distance) return 99;
    if (product.distance.indexOf('附近') > -1) return 0.05;
    const value = parseFloat(product.distance);
    return Number.isFinite(value) ? value : 99;
  }

  function sortedProducts(products, sort) {
    const list = products.slice();
    if (sort === 'latest') {
      list.sort(function (a, b) {
        return Number(b.createdAt) - Number(a.createdAt);
      });
    } else if (sort === 'price') {
      list.sort(function (a, b) {
        return Number(a.price) - Number(b.price);
      });
    } else if (sort === 'nearby') {
      list.sort(function (a, b) {
        return distanceValue(a) - distanceValue(b);
      });
    } else {
      list.sort(function (a, b) {
        const scoreA = Number(a.wants) * 2 + Number(a.views) / 20;
        const scoreB = Number(b.wants) * 2 + Number(b.views) / 20;
        return scoreB - scoreA;
      });
    }
    return list;
  }

  function home() {
    const s = state();
    const current = appUi();
    const category = current.category || 'all';
    const sort = current.sort || 'recommend';
    let products = s.products.filter(function (product) {
      return product.status === 'active' || product.status === 'reserved';
    });
    if (category !== 'all') {
      products = products.filter(function (product) {
        return product.category === category;
      });
    }
    products = sortedProducts(products, sort);

    const activeTasks = s.demandTasks.filter(function (task) {
      return task.status === 'active';
    });
    const pendingReviews = s.reviews.filter(function (review) {
      return review.status === 'pending';
    });
    const p1 = store.getProduct('p1001');
    const p3 = store.getProduct('p1003');
    const p5 = store.getProduct('p1005');
    const featured = [p1, p3, p5].filter(Boolean);
    const statusMap = {};
    data.agentMeta.forEach(function (agent) {
      statusMap[agent.id] = currentAgentStatus(agent.id, s);
    });

    const sortOptions = [
      ['recommend', '为你推荐'],
      ['latest', '最新上架'],
      ['price', '价格从低到高'],
      ['nearby', '离我最近']
    ];

    return `
      <section class="home-hero container">
        <div class="hero-copy">
          <div class="eyebrow hero-eyebrow">
            <span class="live-dot"></span>
            广东第二师范学院 · 花都校区
            <span class="eyebrow-slash">/</span>
            CAMPUS CIRCULATION
          </div>
          <h1 class="hero-title">
            让闲置，<br>
            <span class="serif-em">在校园里</span>再遇见。
          </h1>
          <p class="hero-lead">
            一个由五个智能体协作维护的校园集市。从认真写一条闲置，到把它交到下一位同学手里。
          </p>

          <form class="hero-search" data-form="search" role="search">
            <span class="hero-search-icon">${icon('search')}</span>
            <input type="search" name="q" placeholder="试试：500 元以内、宿舍能用的静音小风扇" autocomplete="off" aria-label="搜索校园好物">
            <button type="submit" class="btn btn-primary hero-search-btn">
              帮你找 ${icon('arrow-up-right')}
            </button>
          </form>

          <div class="hero-hot">
            <span class="hot-label">大家在找</span>
            ${data.hotKeywords
              .map(function (keyword) {
                return `<button type="button" class="hot-chip" data-action="quick-search" data-q="${esc(
                  keyword
                )}">${esc(keyword)}</button>`;
              })
              .join('')}
          </div>

          <div class="hero-stats">
            <div class="hero-stat">
              <strong>1,286</strong>
              <span>件好物继续流转</span>
            </div>
            <div class="hero-stat">
              <strong>5</strong>
              <span>个 Agent 在线协作</span>
            </div>
            <div class="hero-stat">
              <strong>${products.length}</strong>
              <span>件好物正在等待</span>
            </div>
          </div>
        </div>

        <div class="hero-stage" aria-hidden="true">
          <div class="stage-orbit orbit-one"></div>
          <div class="stage-orbit orbit-two"></div>
          <div class="stage-grid"></div>

          ${featured[0] ? `
            <a class="stage-card stage-card-main" href="#/product/${featured[0].id}">
              ${QH.art.render(featured[0], { badge: false })}
              <span class="stage-caption"><span>01 / INSTAX</span><span>¥${featured[0].price}</span></span>
            </a>` : ''}
          ${featured[1] ? `
            <a class="stage-card stage-card-small" href="#/product/${featured[1].id}">
              ${QH.art.render(featured[1], { badge: false })}
              <span class="stage-caption"><span>02 / ESCAPE</span><span>¥${featured[1].price}</span></span>
            </a>` : ''}
          ${featured[2] ? `
            <a class="stage-card stage-card-mini" href="#/product/${featured[2].id}">
              ${QH.art.render(featured[2], { badge: false })}
            </a>` : ''}

          <div class="live-agent-panel">
            <div class="live-panel-top">
              <span><span class="live-dot"></span> AGENT TEAM</span>
              <span class="live-label">LIVE</span>
            </div>
            <div class="live-panel-title">五个 Agent，<br>各管一件事。</div>
            <div class="live-agent-stack">
              ${data.agentMeta
                .map(function (agent) {
                  return `<span class="stack-avatar tone-${agent.tone}" title="${esc(agent.name)}">${icon(
                    agent.icon
                  )}</span>`;
                })
                .join('')}
            </div>
            <div class="live-panel-task">
              <span>当前焦点</span>
              <strong>${pendingReviews.length ? pendingReviews.length + ' 条内容等待人工复核' : activeTasks.length ? activeTasks.length + ' 个找货任务正在监听' : '保持集市健康运转'}</strong>
            </div>
            <a href="#/agents" class="live-panel-link">打开 Agent 工作台 ${icon('arrow-up-right')}</a>
          </div>

          <span class="stage-sticker">5 AGENTS<br>ONLINE</span>
          <span class="stage-note">工作日内平均 9 分钟响应</span>
        </div>
      </section>

      <section class="container category-section">
        <div class="category-rail" role="group" aria-label="商品分类">
          ${data.categories
            .map(function (cat) {
              return `<button type="button" class="category-pill ${category === cat.id ? 'is-active' : ''}"
                data-action="select-category" data-category="${cat.id}">
                ${icon(cat.icon)}
                <span>${cat.name}</span>
              </button>`;
            })
            .join('')}
        </div>
      </section>

      <section class="container market-layout">
        <div class="market-main">
          <div class="section-heading">
            <div>
              <div class="eyebrow">FRESH FROM CAMPUS</div>
              <h2>今日集市 <sup>${products.length}</sup></h2>
            </div>
            <div class="heading-note">每一件都来自同校同学</div>
          </div>

          <div class="market-toolbar">
            <div class="sort-tabs" role="group" aria-label="排序">
              ${sortOptions
                .map(function (option) {
                  return `<button type="button" class="sort-tab ${sort === option[0] ? 'is-active' : ''}"
                    data-action="set-sort" data-sort="${option[0]}">${option[1]}</button>`;
                })
                .join('')}
            </div>
            <span class="toolbar-count">${products.length} 件在售</span>
          </div>

          ${products.length
            ? `<div class="product-grid">${products.map(ui.productCard).join('')}</div>`
            : ui.emptyState(
                'search',
                '这个分类暂时还空着',
                '换一个分类看看，或者把你的闲置发布上来，成为第一个摊主。',
                '<a href="#/publish" class="btn btn-primary">去发布闲置</a>'
              )}
        </div>

        <aside class="market-aside">
          <div class="agent-os-card">
            <div class="os-card-head">
              <div class="os-brand">
                <span class="os-cpu">${icon('cpu')}</span>
                <span>AGENT OS</span>
              </div>
              <span class="live-pill">LIVE</span>
            </div>
            <h3>五个 Agent，<br>正在各自岗位上。</h3>
            <p class="os-intro">模型只是大脑。真正让事情发生的，是它们对工具、记忆和行动边界的使用。</p>

            <div class="agent-status-list">
              ${data.agentMeta
                .map(function (agent) {
                  const status = statusMap[agent.id];
                  return `<a class="agent-status-row" href="#/agents">
                    ${ui.agentIcon(agent.id)}
                    <span class="agent-status-copy">
                      <strong>${agent.name}</strong>
                      <span>${esc(status.text)}</span>
                    </span>
                    <span class="status-indicator tone-${status.tone}"></span>
                  </a>`;
                })
                .join('')}
            </div>

            <div class="os-focus">
              <div class="eyebrow">NOW WORKING</div>
              <strong>${
                activeTasks.length
                  ? '正在监听「' + esc(activeTasks[0].query) + '」'
                  : pendingReviews.length
                    ? pendingReviews.length + ' 条审核线索等待判断'
                    : '等待同学发出下一条需求'
              }</strong>
              <a href="#/agents">查看任务与轨迹 ${icon('arrow-right')}</a>
            </div>
          </div>

          <div class="impact-card">
            <div class="eyebrow">COMMUNITY IMPACT</div>
            <div class="impact-title">每让一件东西继续被使用，<br>就少一次不必要的购买。</div>
            <div class="impact-main"><strong>312</strong><span>kg</span><small>本月预计减少的闲置浪费</small></div>
            <div class="impact-meter"><span style="width: 68%"></span></div>
            <div class="impact-foot"><span>校园循环指数</span><strong>68 / 100</strong></div>
          </div>

          <div class="safety-card">
            <div class="safety-icon">${icon('shield')}</div>
            <div>
              <strong>只在校内面交</strong>
              <p>先验货，再付款。遇到站外转账和陌生链接，成交 Agent 会提醒你。</p>
            </div>
            <button type="button" class="text-link" data-action="open-safety">安全指南 ${icon('arrow-right')}</button>
          </div>
        </aside>
      </section>

      <section class="container home-endnote">
        <div class="endnote-mark">“</div>
        <p>让每一件物品，都被认真对待。</p>
        <span>同校面交 · 当面验货 · 友好交易</span>
      </section>
    `;
  }

  function searchPage(route) {
    const query = (route.params.get('q') || '').trim();
    const s = state();
    const result = query ? agents.search(query) : null;
    const savedTask = s.demandTasks.find(function (task) {
      return task.query === query && task.status === 'active';
    });
    const parsed = result ? result.parsed : null;

    return `
      <section class="page-hero container search-hero">
        <a class="back-link" href="#/">${icon('arrow-left')} 回到集市</a>
        <div class="eyebrow"><span class="live-dot"></span> DEMAND AGENT / 需求理解</div>
        <h1>把需求说完整，<br><span class="serif-em">剩下的交给它。</span></h1>
        <p>不需要想关键词。说出预算、场景和你在意的事，需求 Agent 会解析条件、检索供给，并在没有结果时自动放宽。</p>

        <form class="agent-search-form" data-form="search" role="search">
          <span class="search-form-icon">${icon('search')}</span>
          <input type="search" name="q" value="${esc(query)}" placeholder="比如：500 以内、宿舍能用、静音的小风扇" autocomplete="off" aria-label="描述你想找的好物" ${query ? '' : 'autofocus'}>
          <button type="submit" class="btn btn-primary">开始找 ${icon('arrow-right')}</button>
        </form>

        <div class="search-examples">
          <span>试试这样问</span>
          ${[
            '500 元以内的拍立得',
            '考研用的数学教材',
            '能折叠的宿舍小桌',
            '九成新的羽毛球拍'
          ]
            .map(function (example) {
              return `<button type="button" class="example-chip" data-action="quick-search" data-q="${esc(
                example
              )}">${esc(example)}</button>`;
            })
            .join('')}
        </div>
      </section>

      ${
        query
          ? `
        <section class="container search-results">
          <div class="agent-run-card">
            <div class="agent-run-head">
              ${ui.agentIcon('demand')}
              <div class="agent-run-title">
                <span class="eyebrow">AGENT RUN / ${ui.fullTime(Date.now())}</span>
                <h2>需求已解析，检索完成。</h2>
              </div>
              <span class="done-pill">${icon('check')} 4 个动作已完成</span>
            </div>

            <div class="parsed-row">
              ${
                parsed.categoryName
                  ? `<span class="parsed-chip"><small>分类</small>${esc(parsed.categoryName)}</span>`
                  : ''
              }
              ${
                parsed.budget
                  ? `<span class="parsed-chip"><small>预算</small>≤ ¥${parsed.budget}</span>`
                  : ''
              }
              ${
                parsed.condition
                  ? `<span class="parsed-chip"><small>成色</small>${esc(parsed.condition)}</span>`
                  : ''
              }
              ${
                parsed.attributes.length
                  ? parsed.attributes
                      .map(function (attribute) {
                        return `<span class="parsed-chip"><small>在意</small>${esc(attribute)}</span>`;
                      })
                      .join('')
                  : ''
              }
              ${
                !parsed.categoryName && !parsed.budget && !parsed.condition && !parsed.attributes.length
                  ? '<span class="parsed-chip"><small>理解</small>自由描述检索</span>'
                  : ''
              }
            </div>

            <div class="agent-trace">
              ${result.trace
                .map(function (step, index) {
                  return `<div class="trace-item">
                    <span class="trace-index">0${index + 1}</span>
                    <div><strong>${esc(step.label)}</strong><span>${esc(step.detail)}</span></div>
                  </div>`;
                })
                .join('')}
            </div>

            <div class="agent-run-foot">
              <span>${result.relaxed.length ? result.relaxed.join('；') : '所有候选都满足当前条件'}</span>
              ${
                savedTask
                  ? '<span class="saved-state">' + icon('check') + ' 已加入持续找货</span>'
                  : `<button type="button" class="btn btn-ghost" data-action="save-demand" data-q="${esc(
                      query
                    )}">${icon('bell')} 保存为找货任务</button>`
              }
            </div>
          </div>

          <div class="result-heading">
            <div>
              <div class="eyebrow">CURATED BY DEMAND AGENT</div>
              <h2>为「${esc(query)}」找到 ${result.results.length} 件</h2>
            </div>
            <span class="result-note">已自动排除已售与失效商品</span>
          </div>

          ${
            result.results.length
              ? `<div class="product-grid search-grid">${result.results
                  .map(function (product) {
                    return `<div class="result-card-wrap">
                      ${ui.productCard(product)}
                      <div class="match-reason">${ui.icon('sparkles')} 匹配：${ui.matchReasonTags(
                        product.matchReason
                      )}</div>
                    </div>`;
                  })
                  .join('')}</div>`
              : ui.emptyState(
                  'search',
                  '暂时没有完全匹配的好物',
                  '可以保存为找货任务，需求 Agent 会在新商品出现时提醒你。',
                  `<button type="button" class="btn btn-primary" data-action="save-demand" data-q="${esc(
                    query
                  )}">保存找货需求</button>`
                )
          }

          <div class="search-bottom-note">
            <span>${icon('compass')} 需求 Agent 不仅会检索，还可以跨会话保存目标、持续监听上新。</span>
            <a href="#/agents">查看所有 Agent 任务 ${icon('arrow-right')}</a>
          </div>
        </section>
      `
          : `
        <section class="container search-landing">
          <div class="search-landing-grid">
            <div class="search-guide">
              <div class="eyebrow">WHAT IT CAN UNDERSTAND</div>
              <h2>它在听的，不只是关键词。</h2>
              <div class="understand-grid">
                <div class="understand-card">
                  <span class="understand-index">01</span>
                  <strong>预算与取舍</strong>
                  <p>“500 以内”“越便宜越好”都会被转成价格约束，并在结果不足时说明放宽了什么。</p>
                </div>
                <div class="understand-card">
                  <span class="understand-index">02</span>
                  <strong>场景与属性</strong>
                  <p>“宿舍能用”“静音”“可折叠”会被拆成可检索的属性，而不是整句匹配。</p>
                </div>
                <div class="understand-card">
                  <span class="understand-index">03</span>
                  <strong>持续的目标</strong>
                  <p>没有合适的？保存为找货任务，下一次有新商品上架时再告诉你。</p>
                </div>
              </div>
            </div>

            <div class="search-history-card">
              <div class="panel-heading">
                <h3>最近的搜索</h3>
                <span>${s.searches.length} 条</span>
              </div>
              ${
                s.searches.length
                  ? `<div class="recent-searches">${s.searches
                      .map(function (item) {
                        return `<button type="button" class="recent-search" data-action="quick-search" data-q="${esc(
                          item
                        )}">${icon('search')} ${esc(item)} ${icon('arrow-up-right')}</button>`;
                      })
                      .join('')}</div>`
                  : `<div class="mini-empty">还没有搜索记录。试着描述一个真实的需求。</div>`
              }

              <div class="panel-heading task-heading">
                <h3>正在监听</h3>
                <span>${s.demandTasks.filter(function (task) { return task.status === 'active'; }).length} 个</span>
              </div>
              ${
                s.demandTasks.length
                  ? `<div class="mini-task-list">${s.demandTasks
                      .slice(0, 3)
                      .map(function (task) {
                        return `<div class="mini-task">
                          <span class="mini-task-dot"></span>
                          <div><strong>${esc(task.query)}</strong><span>${task.matchIds.length} 件匹配 · 已巡检 ${
                          task.runs
                        } 次</span></div>
                        <a href="#/agents">查看</a>
                      </div>`;
                      })
                      .join('')}</div>`
                  : `<div class="mini-empty">在搜索结果页可以把一次搜索保存为长期找货任务。</div>`
              }

              <a class="full-link" href="#/agents">进入 Agent 工作台 ${icon('arrow-right')}</a>
            </div>
          </div>
        </section>
      `
      }
    `;
  }

  function productPage(route) {
    const id = route.segments[1];
    const product = store.getProduct(id);
    if (!product) return notFound();
    const s = state();
    const categoryName = data.categoryNames[product.category] || '其他';
    const report = agents.trustReport(product);
    const favorite = store.isFavorite(product.id);
    const similar = s.products
      .filter(function (item) {
        return item.category === product.category && item.id !== product.id && item.status === 'active';
      })
      .slice(0, 3);
    const status = ui.statusText(product);
    const isMine = !!product.mine;

    return `
      <section class="container detail-page">
        <div class="breadcrumb">
          <a href="#/">集市</a>
          ${ui.icon('chevron-right')}
          <a href="#/search?q=${encodeURIComponent(categoryName)}">${esc(categoryName)}</a>
          ${ui.icon('chevron-right')}
          <span>${esc(product.title)}</span>
        </div>

        <div class="detail-grid">
          <div class="detail-media">
            <div class="detail-art">
              ${QH.art.render(product, { className: 'art-detail' })}
            </div>
            <div class="detail-media-foot">
              <span>${ui.icon('camera')} 分类视觉由青禾集生成</span>
              <span>编号 ${esc(product.artCode)}</span>
            </div>
          </div>

          <div class="detail-info">
            <div class="detail-topline">
              <span class="chip chip-dark">${esc(categoryName)}</span>
              <span class="status-pill status-${product.status}">${esc(status)}</span>
              <span class="detail-distance">${ui.icon('map-pin')} ${esc(product.location)}</span>
            </div>
            <h1>${esc(product.title)}</h1>
            <div class="detail-price-row">
              <div class="detail-price"><span>¥</span>${product.price}</div>
              ${product.originalPrice ? `<div class="detail-original">原价 ¥${product.originalPrice}</div>` : ''}
              <div class="detail-wants">${ui.icon('heart')} ${product.wants} 人想要</div>
            </div>

            <div class="tag-row">
              ${ui.conditionChip(product)}
              ${(product.tags || [])
                .map(function (tag) {
                  return `<span class="chip chip-line">${esc(tag)}</span>`;
                })
                .join('')}
            </div>

            <div class="detail-highlights">
              ${(product.highlights || [])
                .map(function (highlight) {
                  return `<span>${ui.icon('check')} ${esc(highlight)}</span>`;
                })
                .join('')}
            </div>

            <div class="seller-card">
              ${ui.avatar(product.seller, 'avatar-lg')}
              <div class="seller-copy">
                <div class="seller-name-line"><strong>${esc(product.seller.name)}</strong><span class="verified">${ui.icon('check')} 已认证</span></div>
                <p>${esc(product.seller.tag)} · ${esc(product.seller.joined)}</p>
              </div>
              <div class="seller-response">
                <span class="live-dot"></span>
                <span>通常几分钟内回复</span>
              </div>
            </div>

            <div class="detail-actions">
              <button type="button" class="btn btn-icon ${favorite ? 'is-favorite' : ''}" data-action="favorite" data-id="${product.id}" aria-label="${favorite ? '取消收藏' : '收藏'}">
                ${icon('heart')} <span>${favorite ? '已收藏' : '收藏'}</span>
              </button>
              ${
                isMine
                  ? `<a href="#/listings" class="btn btn-primary btn-grow">${icon('sliders')} 管理我的发布</a>`
                  : `<button type="button" class="btn btn-ghost btn-grow" data-action="contact-seller" data-id="${product.id}">${icon('chat')} 聊一聊</button>
                     <button type="button" class="btn btn-primary btn-grow" data-action="buy-product" data-id="${product.id}" ${product.status !== 'active' ? 'disabled' : ''}>${product.status === 'active' ? '我想要' : status}</button>`
              }
            </div>

            <div class="detail-disclosure">
              ${ui.icon('shield')} 交易前先验货，再付款。青禾集不会要求你在站外转账。
            </div>
          </div>
        </div>

        <div class="detail-lower">
          <div class="detail-description">
            <div class="section-heading compact">
              <div><div class="eyebrow">ABOUT THIS OBJECT</div><h2>物品描述</h2></div>
            </div>
            <p class="description-text">${esc(product.description)}</p>
            <div class="info-grid">
              <div class="info-tile">
                ${icon('map-pin')}
                <div><span>面交地点</span><strong>${esc(product.location)}</strong></div>
              </div>
              <div class="info-tile">
                ${icon('clock')}
                <div><span>发布时间</span><strong>${ui.timeAgo(product.createdAt)}</strong></div>
              </div>
              <div class="info-tile">
                ${icon('eye')}
                <div><span>浏览与想要</span><strong>${product.views} 次浏览 · ${product.wants} 人想要</strong></div>
              </div>
            </div>
          </div>

          <div class="trust-card">
            <div class="trust-head">
              <div class="trust-title">
                ${ui.agentIcon('trust')}
                <div><div class="eyebrow">TRUST AGENT</div><h3>交易参谋已完成核查</h3></div>
              </div>
              <span class="trust-verdict">${esc(report.verdict)}</span>
            </div>
            <div class="trust-main">
              <div class="trust-score" style="--score:${report.score}">
                <div class="score-inner"><strong>${report.score}</strong><span>信任评分</span></div>
              </div>
              <div class="trust-summary">
                <span class="trust-label">同类合理区间</span>
                <strong>${report.bandText}</strong>
                <p>${esc(report.comparisonText)}</p>
                <div class="trust-signals">
                  ${report.signals
                    .slice(0, 3)
                    .map(function (signal) {
                      return `<span class="signal signal-${signal.level}">${signal.level === 'warn' ? ui.icon('alert') : signal.level === 'good' ? ui.icon('check') : ui.icon('eye')} ${esc(signal.text)}</span>`;
                    })
                    .join('')}
                </div>
              </div>
            </div>
            <div class="checklist">
              <div class="checklist-head"><span>面交时重点检查</span><span>${report.sampleCount} 条同类样本</span></div>
              ${report.checklist
                .map(function (item, index) {
                  return `<div class="checklist-row"><span>0${index + 1}</span><p>${esc(item)}</p></div>`;
                })
                .join('')}
            </div>
            <button type="button" class="btn btn-ghost btn-full" data-action="deep-trust" data-id="${product.id}">${icon('refresh')} 让 Agent 重新核查</button>
          </div>
        </div>

        ${
          similar.length
            ? `<section class="similar-section">
                <div class="section-heading">
                  <div><div class="eyebrow">MORE FROM THIS CORNER</div><h2>你可能也喜欢</h2></div>
                  <a href="#/search?q=${encodeURIComponent(categoryName)}" class="text-link">查看同类好物 ${ui.icon('arrow-right')}</a>
                </div>
                <div class="product-grid">${similar.map(ui.productCard).join('')}</div>
              </section>`
            : ''
        }
      </section>
    `;
  }

  function publish() {
    const s = state();
    const current = appUi();
    const draft = current.draft;
    const quality = agents.supplyQuality(draft);
    const previewProduct = {
      id: 'preview',
      title: draft.title || '你的下一条闲置',
      category: draft.category,
      price: Number(draft.price) || 0,
      originalPrice: Number(draft.originalPrice) || 0,
      condition: draft.condition,
      description: draft.description,
      location: draft.location || '校内面交',
      createdAt: Date.now(),
      wants: 0,
      views: 0,
      tags: draft.tags || [],
      art: categoryArt(draft.category),
      artCode: 'DRAFT / PREVIEW',
      tone: categoryTone(draft.category),
      cover: draft.photos[0] || '',
      seller: s.profile,
      badge: '预览'
    };

    return `
      <section class="page-hero container publish-hero">
        <a class="back-link" href="#/">${icon('arrow-left')} 回到集市</a>
        <div class="eyebrow"><span class="live-dot"></span> SUPPLY AGENT / 发布工作台</div>
        <h1>把一个上架意图，<br><span class="serif-em">推进成一件好商品。</span></h1>
        <p>供给 Agent 会观察你填写的字段，规划缺失信息，调用定价和内容检查工具。最后按下发布的，始终是你。</p>
      </section>

      <section class="container publish-layout">
        <form class="publish-form" data-form="publish" novalidate>
          <section class="form-section">
            <div class="form-section-head">
              <span class="form-index">01</span>
              <div><h2>物品照片</h2><p>实拍图比插画更容易获得信任</p></div>
              <span class="form-counter">${draft.photos.length} / 4</span>
            </div>
            <div class="photo-grid">
              ${draft.photos
                .map(function (photo, index) {
                  return `<div class="photo-item">
                    <img src="${photo}" alt="已上传图片 ${index + 1}">
                    <button type="button" class="photo-remove" data-action="remove-photo" data-index="${index}" aria-label="移除图片">${icon('close')}</button>
                    ${index === 0 ? '<span class="cover-tag">封面</span>' : ''}
                  </div>`;
                })
                .join('')}
              ${
                draft.photos.length < 4
                  ? `<button type="button" class="photo-add" data-action="open-photo-picker">
                      ${icon('plus')}
                      <span>添加图片</span>
                      <small>最多 4 张</small>
                    </button>`
                  : ''
              }
            </div>
            <input id="photo-input" type="file" accept="image/*" multiple hidden data-photo-input>
            <p class="form-hint">不上传也可以发布，系统会使用分类视觉；图片只保存在你的浏览器。</p>
          </section>

          <section class="form-section">
            <div class="form-section-head">
              <span class="form-index">02</span>
              <div><h2>基本信息</h2><p>把物品讲清楚，减少来回沟通</p></div>
            </div>

            <label class="field">
              <span class="field-label">标题 <small>最多 30 字</small></span>
              <input type="text" name="title" maxlength="30" value="${esc(draft.title)}" placeholder="例如：富士拍立得 mini 11，九成新" data-draft-field="title">
            </label>

            <label class="field">
              <span class="field-label">物品描述 <small>最多 300 字</small></span>
              <textarea name="description" rows="5" maxlength="300" placeholder="说说使用时间、成色、转手原因和随附配件…" data-draft-field="description">${esc(
                draft.description
              )}</textarea>
            </label>

            <div class="field">
              <span class="field-label">分类</span>
              <div class="choice-grid">
                ${data.categories
                  .filter(function (cat) { return cat.id !== 'all'; })
                  .map(function (cat) {
                    return `<button type="button" class="choice-card ${draft.category === cat.id ? 'is-active' : ''}" data-action="draft-category" data-value="${cat.id}">
                      <span class="choice-icon tone-${cat.tone || categoryTone(cat.id)}">${icon(cat.icon)}</span>
                      ${cat.name}
                    </button>`;
                  })
                  .join('')}
              </div>
            </div>

            <div class="field">
              <span class="field-label">成色</span>
              <div class="chip-options">
                ${['全新', '几乎全新', '九成新', '八成新', '有使用痕迹']
                  .map(function (condition) {
                    return `<button type="button" class="filter-chip ${draft.condition === condition ? 'is-active' : ''}" data-action="draft-condition" data-value="${condition}">${condition}</button>`;
                  })
                  .join('')}
              </div>
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-head">
              <span class="form-index">03</span>
              <div><h2>价格与交易</h2><p>合理定价，更快遇见新主人</p></div>
            </div>

            <div class="price-fields">
              <label class="field">
                <span class="field-label">售价 <em>必填</em></span>
                <div class="money-field"><span>¥</span><input type="number" min="0" name="price" value="${esc(draft.price)}" placeholder="0" data-draft-field="price"></div>
              </label>
              <label class="field">
                <span class="field-label">原价 <small>选填</small></span>
                <div class="money-field muted"><span>¥</span><input type="number" min="0" name="originalPrice" value="${esc(draft.originalPrice)}" placeholder="可不填" data-draft-field="originalPrice"></div>
              </label>
            </div>

            <label class="field">
              <span class="field-label">面交地点 <em>必填</em></span>
              <div class="location-field">${icon('map-pin')}<input type="text" name="location" maxlength="30" value="${esc(draft.location)}" placeholder="例如：三食堂门口、七号宿舍楼下" data-draft-field="location"></div>
            </label>

            <label class="checkbox-row">
              <input type="checkbox" data-draft-check="negotiable" ${draft.negotiable ? 'checked' : ''}>
              <span class="checkbox-box">${icon('check')}</span>
              <span><strong>接受小刀</strong><small>允许同学友好议价，Agent 会据此调整沟通策略</small></span>
            </label>
          </section>

          <div class="publish-submit-row">
            <div><strong>准备好了吗？</strong><span>发布后可随时在「我的发布」中管理</span></div>
            <button type="submit" class="btn btn-primary btn-lg">发布闲置 ${icon('arrow-up-right')}</button>
          </div>
        </form>

        <aside class="publish-aside">
          <div class="preview-card">
            <div class="preview-label">${icon('eye')} 发布预览</div>
            <div class="preview-art">
              ${QH.art.render(previewProduct, { badge: false, className: 'art-preview' })}
            </div>
            <div class="preview-copy">
              <span class="eyebrow">${esc(data.categoryNames[draft.category] || '未分类')} / ${esc(draft.condition)}</span>
              <h3 id="preview-title">${esc(draft.title || '你的下一条闲置')}</h3>
              <div class="preview-bottom">
                <strong id="preview-price">${draft.price ? '¥' + esc(draft.price) : '待定价'}</strong>
                <span>${ui.timeAgo(Date.now())}</span>
              </div>
            </div>
          </div>

          <div class="quality-card">
            <div class="quality-head">
              <div>
                <div class="eyebrow">SUPPLY AGENT</div>
                <h3>上架完成度</h3>
              </div>
              <div class="quality-score" id="quality-score" style="--score:${quality.score}">
                <span>${quality.score}</span>
              </div>
            </div>
            <div class="quality-label" id="quality-label">${esc(quality.label)}</div>
            <div class="quality-issues" id="quality-issues">
              ${
                quality.issues.length
                  ? quality.issues
                      .map(function (issue) {
                        return `<div class="quality-issue">${icon('alert')} ${esc(issue)}</div>`;
                      })
                      .join('')
                  : `<div class="quality-issue is-good">${icon('check')} 关键信息完整，可以发布</div>`
              }
            </div>
            <button type="button" class="btn btn-dark btn-full" data-action="supply-agent">
              ${icon('wand')} 让 Agent 补全并检查
            </button>
            <p class="agent-disclosure">Agent 只填写草稿，不虚构品牌、配件和瑕疵。发布前由你确认。</p>
          </div>

          <div class="publish-tip-card">
            <span>${icon('leaf')}</span>
            <p><strong>一条好描述，能省下 6 轮追问。</strong>写清使用时长、转手原因、瑕疵与配件，买家会更快做决定。</p>
          </div>
        </aside>
      </section>
    `;
  }

  function messages(route) {
    const s = state();
    const activeId = route.path.startsWith('/chat/') ? route.segments[1] : '';
    const chats = s.chats.slice().sort(function (a, b) {
      return b.updatedAt - a.updatedAt;
    });
    const activeChat = activeId ? store.getChat(activeId) : null;
    const activeProduct = activeChat ? store.getProduct(activeChat.productId) : null;
    if (activeChat) store.markChatRead(activeChat.id);

    return `
      <section class="container messages-page ${activeChat ? 'has-active-chat' : ''}">
        <aside class="chat-sidebar ${activeChat ? 'mobile-hidden' : ''}">
          <div class="chat-sidebar-head">
            <div>
              <div class="eyebrow">CONVERSATIONS</div>
              <h1>消息 <sup>${chats.length}</sup></h1>
            </div>
            <a href="#/agents" class="mini-agent-link">${icon('chat')} 成交 Agent</a>
          </div>

          <div class="chat-list">
            ${chats
              .map(function (chat) {
                const product = store.getProduct(chat.productId);
                const last = chat.messages[chat.messages.length - 1];
                return `<a class="chat-list-item ${activeChat && activeChat.id === chat.id ? 'is-active' : ''}" href="#/chat/${chat.id}">
                  <div class="chat-avatar-wrap">
                    ${ui.avatar({ initial: chat.peerInitial, tone: chat.peerTone }, 'avatar-md')}
                    ${chat.unread ? `<span class="unread-badge">${chat.unread}</span>` : ''}
                  </div>
                  <div class="chat-list-copy">
                    <div class="chat-list-top"><strong>${esc(chat.peerName)}</strong><span>${ui.timeAgo(chat.updatedAt)}</span></div>
                    <p>${last ? (last.from === 'me' ? '我：' : '') + esc(last.text) : '开始聊聊这件好物吧'}</p>
                    <div class="chat-list-product">
                      <span class="mini-cat tone-${product ? product.tone : 'sand'}">${icon(
                        data.categoryIcons[product ? product.category : 'other'] || 'package'
                      )}</span>
                      <span>${esc(product ? product.title : '商品已下架')}</span>
                      ${product ? `<b>¥${product.price}</b>` : ''}
                    </div>
                  </div>
                </a>`;
              })
              .join('')}
          </div>

          <div class="chat-side-note">
            ${icon('shield')}
            <p>请在校内公共场所面交，先验货再付款。成交 Agent 会在检测到风险时停止自动回复。</p>
          </div>
        </aside>

        <div class="chat-workspace">
          ${
            activeChat
              ? chatPane(activeChat, activeProduct)
              : `<div class="chat-empty">
                  ${ui.icon('chat', 'chat-empty-icon')}
                  <h2>选择一段对话</h2>
                  <p>消息会保存在本机。对方开启成交 Agent 后，高频问题会由卖家授权的智能体先回复。</p>
                  <a href="#/" class="btn btn-ghost">去集市看看</a>
                </div>`
          }
        </div>
      </section>
    `;
  }

  function chatPane(chat, product) {
    const current = appUi();
    const typing = current.typingChat === chat.id;
    const suggestions = ['配件都还在吗？', '可以约明天下午面交吗？', '成色和描述一致吗？'];
    let lastTime = 0;
    const messagesHtml = (chat.messages || [])
      .map(function (message) {
        const showTime = message.at - lastTime > 10 * 60 * 1000;
        lastTime = message.at;
        return `${showTime ? `<div class="message-time">${ui.clock(message.at)}</div>` : ''}
          <div class="message-row ${message.from === 'me' ? 'is-me' : ''}">
            ${message.from === 'me' ? '' : ui.avatar({ initial: chat.peerInitial, tone: chat.peerTone }, 'avatar-sm')}
            <div class="message-bubble-wrap">
              <div class="message-bubble">${esc(message.text)}</div>
              ${message.ai ? `<span class="ai-message-tag">${ui.icon('sparkles')} 成交 Agent 生成 · 卖家授权</span>` : ''}
            </div>
            ${message.from === 'me' ? '<span class="my-bubble-avatar">我</span>' : ''}
          </div>`;
      })
      .join('');

    return `
      <div class="chat-pane">
        <div class="chat-pane-head">
          <a class="mobile-back" href="#/messages" aria-label="返回消息列表">${icon('arrow-left')}</a>
          ${ui.avatar({ initial: chat.peerInitial, tone: chat.peerTone }, 'avatar-md')}
          <div class="chat-peer">
            <strong>${esc(chat.peerName)}</strong>
            <span><span class="live-dot"></span> ${chat.dealAgent ? '已开启成交 Agent 托管' : '在线'}</span>
          </div>
          <div class="chat-head-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-action="summarize-chat" data-id="${chat.id}">${icon('sparkles')} 总结对话</button>
          </div>
        </div>

        ${
          product
            ? `<a class="chat-product-strip" href="#/product/${product.id}">
                <span class="mini-cat tone-${product.tone}">${icon(data.categoryIcons[product.category] || 'package')}</span>
                <div><strong>${esc(product.title)}</strong><span>${esc(product.location)} · ${esc(product.condition)}</span></div>
                <b>¥${product.price}</b>
                ${icon('chevron-right')}
              </a>`
            : `<div class="chat-product-strip is-missing">这件商品已被删除，但你们仍可继续对话。</div>`
        }

        <div class="chat-agent-strip">
          <span class="agent-strip-icon">${ui.agentIcon('deal')}</span>
          <div><strong>成交 Agent 正在协助这段对话</strong><span>已自动回复 ${state().meta.dealReplies} 次 · 事实问答由卖家授权 · 议价不会突破卖家底线</span></div>
          <span class="agent-strip-state"><span class="live-dot"></span> 托管中</span>
        </div>

        <div class="chat-messages" id="chat-messages">
          <div class="message-date">今天</div>
          ${messagesHtml || '<div class="mini-empty">还没有消息，先打个招呼吧。</div>'}
          ${
            typing
              ? `<div class="message-row">
                  ${ui.avatar({ initial: chat.peerInitial, tone: chat.peerTone }, 'avatar-sm')}
                  <div class="typing-bubble"><span></span><span></span><span></span><em>成交 Agent 正在回复</em></div>
                </div>`
              : ''
          }
        </div>

        <div class="chat-suggestions">
          <span>Agent 建议你问</span>
          ${suggestions
            .map(function (suggestion) {
              return `<button type="button" class="suggestion-chip" data-action="chat-suggest" data-text="${esc(
                suggestion
              )}">${esc(suggestion)}</button>`;
            })
            .join('')}
        </div>

        <form class="chat-composer" data-form="chat" data-chat-id="${chat.id}">
          <textarea name="message" rows="1" maxlength="200" placeholder="说点什么…" data-chat-input aria-label="输入消息">${esc(
            current.chatDraft || ''
          )}</textarea>
          <button type="submit" class="send-button" aria-label="发送消息">${icon('send')}</button>
        </form>
      </div>
    `;
  }

  function orders() {
    const s = state();
    const current = appUi();
    const tab = current.orderTab || 'all';
    const all = s.orders;
    const filtered = all.filter(function (order) {
      return tab === 'all' || order.status === tab;
    });
    const pending = all.filter(function (order) {
      return order.status === 'pending';
    }).length;
    const completed = all.filter(function (order) {
      return order.status === 'completed';
    }).length;
    const tabs = [
      ['all', '全部', all.length],
      ['pending', '待面交', pending],
      ['completed', '已完成', completed]
    ];

    return `
      <section class="page-hero container slim-hero orders-hero">
        <div class="eyebrow">MY ORDERS / 交易记录</div>
        <h1>每一次交易，<br><span class="serif-em">都是一次信任。</span></h1>
        <p>订单记录你与卖家的面交约定。确认拿到物品、完成付款后，再让它进入「已完成」。</p>
        <div class="order-summary">
          <div><strong>${pending}</strong><span>待面交</span></div>
          <div><strong>${completed}</strong><span>已完成</span></div>
          <div><strong>${all.length}</strong><span>全部订单</span></div>
        </div>
      </section>

      <section class="container orders-page">
        <div class="page-tabs">
          ${tabs
            .map(function (item) {
              return `<button type="button" class="page-tab ${tab === item[0] ? 'is-active' : ''}" data-action="set-order-tab" data-tab="${item[0]}">${item[1]} <span>${item[2]}</span></button>`;
            })
            .join('')}
        </div>

        ${
          filtered.length
            ? `<div class="order-list">${filtered
                .map(function (order) {
                  const product = store.getProduct(order.productId);
                  const statusText = order.status === 'pending' ? '待面交' : '已完成';
                  return `<article class="order-card">
                    <div class="order-card-head">
                      <span>订单 ${esc(String(order.id).slice(-6).toUpperCase())}</span>
                      <span class="status-pill status-${order.status}">${statusText}</span>
                    </div>
                    <div class="order-card-main">
                      <a class="order-art" href="${product ? '#/product/' + product.id : '#/orders'}">
                        ${
                          product
                            ? QH.art.render(product, { badge: false })
                            : `<div class="order-art-fallback">${icon('package')}</div>`
                        }
                      </a>
                      <div class="order-copy">
                        <span class="eyebrow">${esc(order.condition || '闲置好物')} · ${esc(order.location || '校内面交')}</span>
                        <h2>${esc(order.title)}</h2>
                        <div class="order-price-row"><strong>¥${order.price}</strong><span>${ui.timeAgo(order.createdAt)}预订</span></div>
                        <p class="order-seller">卖家：${esc(order.sellerName)} ${order.completedAt ? '· 完成于 ' + ui.fullTime(order.completedAt) : ''}</p>
                      </div>
                    </div>
                    <div class="order-actions">
                      <button type="button" class="btn btn-ghost" data-action="contact-order-seller" data-product="${order.productId}">${icon('chat')} 联系卖家</button>
                      ${
                        order.status === 'pending'
                          ? `<button type="button" class="btn btn-primary" data-action="complete-order" data-id="${order.id}">${icon('check')} 我已拿到</button>`
                          : `<span class="order-complete-label">${icon('check')} 交易已完成</span>`
                      }
                    </div>
                  </article>`;
                })
                .join('')}</div>`
            : ui.emptyState(
                'package',
                tab === 'completed' ? '还没有完成的订单' : '还没有预订记录',
                '在集市遇到喜欢的好物，点「我想要」就能生成预订记录，再和卖家约时间面交。',
                '<a href="#/" class="btn btn-primary">去集市看看</a>'
              )
        }

        <div class="list-note">${icon('shield')} 如果卖家要求站外付款或发送验证码，请立即停止交易并联系平台。</div>
      </section>
    `;
  }

  function favorites() {
    const s = state();
    const products = s.favorites
      .map(function (id) {
        return store.getProduct(id);
      })
      .filter(Boolean);
    return `
      <section class="page-hero container slim-hero">
        <div class="eyebrow">SAVED FOR LATER</div>
        <h1>心动收藏，<br><span class="serif-em">先留住再决定。</span></h1>
        <p>${products.length} 件好物被你收进了口袋。喜欢的话，不妨让成交 Agent 先帮你问问。</p>
      </section>

      <section class="container favorites-page">
        ${
          products.length
            ? `<div class="list-toolbar"><span>全部收藏 <b>${products.length}</b></span><a href="#/" class="text-link">继续逛集市 ${icon('arrow-right')}</a></div>
               <div class="product-grid">${products.map(ui.productCard).join('')}</div>`
            : ui.emptyState(
                'heart',
                '收藏夹还是空的',
                '逛集市时点一下商品右上角的小爱心，把心动好物留在这里。',
                '<a href="#/" class="btn btn-primary">去发现好物</a>'
              )
        }
      </section>
    `;
  }

  function listings() {
    const s = state();
    const current = appUi();
    const tab = current.listingTab || 'active';
    const mine = s.products.filter(function (product) {
      return product.mine;
    });
    const active = mine.filter(function (product) {
      return product.status === 'active' || product.status === 'reserved';
    });
    const sold = mine.filter(function (product) {
      return product.status === 'sold';
    });
    const list = tab === 'active' ? active : sold;

    return `
      <section class="page-hero container slim-hero">
        <div class="eyebrow">MY LITTLE STALL</div>
        <h1>我的小摊，<br><span class="serif-em">认真对待每一件闲置。</span></h1>
        <p>在售、预订与已售都在这里管理。治理 Agent 会帮你关注过期和失效的供给。</p>
      </section>

      <section class="container listings-page">
        <div class="page-tabs">
          <button type="button" class="page-tab ${tab === 'active' ? 'is-active' : ''}" data-action="set-listing-tab" data-tab="active">在售 <span>${active.length}</span></button>
          <button type="button" class="page-tab ${tab === 'sold' ? 'is-active' : ''}" data-action="set-listing-tab" data-tab="sold">已售 <span>${sold.length}</span></button>
        </div>

        ${
          list.length
            ? `<div class="listing-list">${list
                .map(function (product) {
                  return `<article class="listing-card">
                    <a class="listing-art" href="#/product/${product.id}">${QH.art.render(product, { badge: false })}</a>
                    <div class="listing-copy">
                      <div class="card-kicker"><span>${esc(data.categoryNames[product.category])}</span><span class="kicker-dot"></span><span>${esc(product.condition)}</span></div>
                      <h2><a href="#/product/${product.id}">${esc(product.title)}</a></h2>
                      <div class="listing-meta"><span>¥${product.price}</span><span>${product.views} 次浏览</span><span>${product.wants} 人想要</span><span>${ui.timeAgo(product.createdAt)}发布</span></div>
                      <div class="listing-actions">
                        ${
                          product.status !== 'sold'
                            ? `<button type="button" class="btn btn-ghost btn-sm" data-action="mark-sold" data-id="${product.id}">${icon('check')} 标记已售</button>`
                            : ''
                        }
                        <a href="#/product/${product.id}" class="btn btn-ghost btn-sm">查看详情</a>
                        <button type="button" class="btn btn-text btn-sm danger" data-action="delete-listing" data-id="${product.id}">${icon('trash')} 删除</button>
                      </div>
                    </div>
                    <span class="status-pill status-${product.status}">${ui.statusText(product)}</span>
                  </article>`;
                })
                .join('')}</div>`
            : ui.emptyState(
                'tag',
                tab === 'active' ? '小摊还没有上新' : '还没有卖出的好物',
                tab === 'active'
                  ? '把宿舍里用不上的东西拍下来，让它在校园里继续被使用。'
                  : '完成第一笔校园交易后，这里会留下你的小成就。',
                tab === 'active' ? '<a href="#/publish" class="btn btn-primary">发布第一件</a>' : ''
              )
        }
      </section>
    `;
  }

  function profile() {
    const s = state();
    const stats = store.getStats();
    const activeTask = s.demandTasks.find(function (task) {
      return task.status === 'active';
    });
    const recentLogs = s.logs.slice(0, 4);
    return `
      <section class="container profile-page">
        <div class="profile-hero">
          <div class="profile-orbit"></div>
          <div class="profile-orbit orbit-b"></div>
          <div class="profile-main">
            ${ui.avatar(s.profile, 'avatar-xl')}
            <div class="profile-copy">
              <div class="eyebrow">MY QINGHE / MEMBER</div>
              <h1>${esc(s.profile.name)}</h1>
              <p>${esc(s.profile.school)} · ${esc(s.profile.major)}</p>
              <div class="profile-badges"><span class="verified">${ui.icon('check')} ${esc(s.profile.credit)}</span><span class="chip chip-dark">${esc(s.profile.joined)}</span></div>
              <p class="profile-bio">“${esc(s.profile.bio)}”</p>
            </div>
            <button type="button" class="btn btn-ghost btn-sm profile-edit" data-action="edit-profile">${icon('edit')} 编辑资料</button>
          </div>
          <div class="profile-stats">
            <div><strong>${stats.active}</strong><span>在售</span></div>
            <div><strong>${stats.sold}</strong><span>已卖出</span></div>
            <div><strong>${stats.favorites}</strong><span>收藏</span></div>
            <div><strong>${stats.orders}</strong><span>订单</span></div>
          </div>
        </div>

        <div class="profile-layout">
          <div class="profile-left">
            <div class="profile-section">
              <div class="panel-heading"><h2>我的交易</h2><span>保持小摊清爽</span></div>
              <div class="profile-menu">
                <a href="#/listings" class="profile-menu-item">${ui.agentIcon('supply')}<div><strong>我发布的</strong><span>管理在售与已售好物</span></div><b>${stats.active}</b>${icon('chevron-right')}</a>
                <a href="#/favorites" class="profile-menu-item">${ui.agentIcon('trust')}<div><strong>我的收藏</strong><span>留住心动好物</span></div><b>${stats.favorites}</b>${icon('chevron-right')}</a>
                <a href="#/orders" class="profile-menu-item">${ui.agentIcon('deal')}<div><strong>我的订单</strong><span>查看预订与成交记录</span></div><b>${stats.orders}</b>${icon('chevron-right')}</a>
              </div>
            </div>

            <div class="profile-section">
              <div class="panel-heading"><h2>更多</h2><span>平台与服务</span></div>
              <div class="profile-menu">
                <button type="button" class="profile-menu-item" data-action="open-safety">${ui.agentIcon('ops')}<div><strong>交易安全指南</strong><span>面交、验货与防诈骗</span></div>${icon('chevron-right')}</button>
                <a href="#/agents" class="profile-menu-item">${ui.agentIcon('demand')}<div><strong>Agent 偏好与权限</strong><span>查看每个智能体能做什么</span></div>${icon('chevron-right')}</a>
                <button type="button" class="profile-menu-item danger-text" data-action="reset-demo">${icon('refresh')}<div><strong>重置演示数据</strong><span>恢复初始商品、会话与订单</span></div>${icon('chevron-right')}</button>
              </div>
            </div>
          </div>

          <aside class="profile-right">
            <div class="profile-agent-card">
              <div class="os-card-head"><div class="os-brand"><span class="os-cpu">${icon('cpu')}</span><span>AGENT FOR YOU</span></div><span class="live-pill">LIVE</span></div>
              <h2>它们正在替你留意。</h2>
              ${
                activeTask
                  ? `<div class="for-you-task"><span class="live-dot"></span><div><small>持续找货中</small><strong>${esc(activeTask.query)}</strong><p>已匹配 ${activeTask.matchIds.length} 件 · 巡检 ${activeTask.runs} 次</p></div><a href="#/agents">${icon('arrow-up-right')}</a></div>`
                  : `<div class="for-you-task"><span class="live-dot"></span><div><small>等待需求</small><strong>还没有持续找货任务</strong><p>在搜索页把一次需求交给需求 Agent。</p></div><a href="#/search">${icon('arrow-up-right')}</a></div>`
              }
              <div class="for-you-list">
                <span>${icon('shield')} 信任 Agent 已核查收藏好物</span>
                <span>${icon('scan')} 治理 Agent 正在维持供给健康</span>
                <span>${icon('wand')} 供给 Agent 随时准备帮你写草稿</span>
              </div>
              <a href="#/agents" class="btn btn-cream btn-full">打开 Agent 工作台 ${icon('arrow-right')}</a>
            </div>

            <div class="profile-activity">
              <div class="panel-heading"><h2>最近活动</h2><a href="#/agents">全部轨迹</a></div>
              ${recentLogs
                .map(function (log) {
                  return `<button type="button" class="activity-row" data-action="open-trace" data-id="${log.id}">
                    ${ui.agentIcon(log.agentId)}
                    <div><strong>${esc(log.title)}</strong><span>${esc(log.summary)}</span></div>
                    <time>${ui.timeAgo(log.at)}</time>
                  </button>`;
                })
                .join('')}
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  function agentsPage() {
    const s = state();
    const current = appUi();
    const pendingReviews = s.reviews.filter(function (review) {
      return review.status === 'pending';
    });
    const activeTasks = s.demandTasks.filter(function (task) {
      return task.status === 'active';
    });
    const logs = s.logs.slice(0, 8);
    const avgAutonomy = '2.0';

    return `
      <section class="agents-hero">
        <div class="container agents-hero-inner">
          <div class="agents-hero-copy">
            <div class="eyebrow"><span class="live-dot"></span> AGENT OPERATING SYSTEM</div>
            <h1>不是一个大模型聊天框。<br><span class="serif-em">是一支会做事的队伍。</span></h1>
            <p>五个专职 Agent 共享商品、会话与订单状态，通过工具执行动作，通过反思修正下一步。它们不直接碰钱，也不替代人的最终判断。</p>
            <div class="agents-hero-stats">
              <div><strong>5</strong><span>专职 Agent</span></div>
              <div><strong>${activeTasks.length}</strong><span>活跃任务</span></div>
              <div><strong>${s.logs.length}</strong><span>可追踪轨迹</span></div>
              <div><strong>${pendingReviews.length}</strong><span>待人工复核</span></div>
            </div>
          </div>

          <div class="agent-network">
            <div class="network-grid"></div>
            <div class="supervisor-node">
              <span>${icon('cpu')}</span>
              <strong>总控</strong>
              <small>路由 · 记忆 · 权限 · 人工接管</small>
            </div>
            <div class="agent-node node-supply">${ui.agentIcon('supply')}<span>供给</span></div>
            <div class="agent-node node-demand">${ui.agentIcon('demand')}<span>需求</span></div>
            <div class="agent-node node-deal">${ui.agentIcon('deal')}<span>成交</span></div>
            <div class="agent-node node-trust">${ui.agentIcon('trust')}<span>信任</span></div>
            <div class="agent-node node-ops">${ui.agentIcon('ops')}<span>治理</span></div>
            <div class="network-caption"><span class="live-dot"></span> 共享状态层 · Tool Layer · Policy Engine</div>
          </div>
        </div>
      </section>

      <section class="container agents-body">
        <div class="section-heading">
          <div><div class="eyebrow">SPECIALIST AGENTS</div><h2>五个岗位，各自闭环</h2></div>
          <span class="heading-note">平均自主等级 L${avgAutonomy} · 资金与处罚动作永远保留人工</span>
        </div>

        <div class="agents-grid">
          ${data.agentMeta
            .map(function (agent) {
              const status = currentAgentStatus(agent.id, s);
              const log = latestLog(agent.id);
              let action = '';
              if (agent.id === 'supply') {
                action = '<a href="#/publish" class="btn btn-dark btn-sm">创建一条草稿 ' + icon('arrow-up-right') + '</a>';
              } else if (agent.id === 'demand') {
                action = '<button type="button" class="btn btn-dark btn-sm" data-action="run-demand-tasks">' + icon('play') + ' 巡检找货任务</button>';
              } else if (agent.id === 'deal') {
                action = s.chats.length
                  ? '<a href="#/chat/' + s.chats[0].id + '" class="btn btn-dark btn-sm">进入托管会话 ' + icon('arrow-right') + '</a>'
                  : '<a href="#/messages" class="btn btn-dark btn-sm">查看消息 ' + icon('arrow-right') + '</a>';
              } else if (agent.id === 'trust') {
                action = '<button type="button" class="btn btn-dark btn-sm" data-action="run-risk-scan">' + icon('scan') + ' 全站风险扫描</button>';
              } else if (agent.id === 'ops') {
                action = '<button type="button" class="btn btn-dark btn-sm" data-action="run-ops">' + icon('play') + ' 运行治理巡检</button>';
              }

              return `<article class="agent-card agent-${agent.id}">
                <div class="agent-card-top">
                  <span class="agent-number">${agent.index}</span>
                  <span class="runtime-status"><span class="status-indicator tone-${status.tone}"></span>${esc(status.text)}</span>
                </div>
                <div class="agent-card-head">
                  ${ui.agentIcon(agent.id, 'agent-icon-lg')}
                  <div><span class="eyebrow">${agent.en}</span><h3>${agent.name}</h3></div>
                </div>
                <p class="agent-tagline">${esc(agent.tagline)}</p>
                <p class="agent-description">${esc(agent.description)}</p>
                <div class="agent-tools">${agent.tools.map(function (tool) { return `<span>${esc(tool)}</span>`; }).join('')}</div>
                <div class="agent-card-meta">
                  <span>${icon('lock')} ${esc(agent.autonomy)}</span>
                  <span>${log ? ui.timeAgo(log.at) + ' 工作过' : '等待第一次任务'}</span>
                </div>
                <div class="agent-card-actions">${action}<button type="button" class="btn btn-text btn-sm" data-action="open-agent-info" data-id="${agent.id}">能力与边界 ${ui.icon('arrow-right')}</button></div>
              </article>`;
            })
            .join('')}
          <article class="agent-card agent-card-supervisor">
            <div class="agent-card-top">
              <span class="agent-number">∞</span>
              <span class="runtime-status"><span class="status-indicator tone-live"></span>共享状态运行中</span>
            </div>
            <div class="agent-card-head">
              <span class="agent-icon agent-icon-lg tone-mint">${icon('cpu')}</span>
              <div><span class="eyebrow">SUPERVISOR</span><h3>协作层</h3></div>
            </div>
            <p class="agent-tagline">让五个 Agent 共享状态，而不是互相聊天。</p>
            <p class="agent-description">通过事件总线、结构化产物和权限策略协作。每次工具调用都有轨迹，关键动作永远保留人工确认。</p>
            <div class="agent-tools"><span>任务路由</span><span>共享记忆</span><span>权限策略</span><span>人工接管</span></div>
            <div class="agent-card-meta">
              <span>${icon('lock')} L3 · 只协调，不替代人</span>
              <span>所有动作可追踪</span>
            </div>
            <div class="agent-card-actions">
              <button type="button" class="btn btn-cream btn-sm" data-action="open-supervisor">查看协作规则 ${icon('arrow-right')}</button>
            </div>
          </article>
        </div>

        <div class="agent-workspace-grid">
          <div class="agent-workspace-main">
            <div class="section-heading compact">
              <div><div class="eyebrow">LIVE TASKS</div><h2>正在运行的任务</h2></div>
              <a href="#/search" class="text-link">新建找货任务 ${icon('arrow-right')}</a>
            </div>

            ${
              activeTasks.length
                ? `<div class="tasks-card">${activeTasks
                    .map(function (task) {
                      return `<div class="demand-task">
                        <span class="task-agent">${ui.agentIcon('demand')}</span>
                        <div class="task-copy">
                          <div class="task-head"><strong>${esc(task.query)}</strong><span class="live-pill">监听中</span></div>
                          <p>匹配 ${task.matchIds.length} 件 · 已执行 ${task.runs} 次 · 最近巡检 ${ui.timeAgo(task.lastRunAt)}</p>
                          <div class="task-chips">
                            ${task.parsed.categoryName ? `<span>${esc(task.parsed.categoryName)}</span>` : ''}
                            ${task.parsed.budget ? `<span>≤ ¥${task.parsed.budget}</span>` : ''}
                            ${task.parsed.attributes.map(function (attr) { return `<span>${esc(attr)}</span>`; }).join('')}
                          </div>
                        </div>
                        <button type="button" class="btn btn-ghost btn-sm" data-action="run-demand-tasks">${icon('refresh')} 巡检</button>
                      </div>`;
                    })
                    .join('')}</div>`
                : `<div class="panel-empty">${icon('compass')} 还没有持续找货任务。去搜索页描述一个需求，然后点击「保存为找货任务」。</div>`
            }

            <div class="section-heading compact section-gap">
              <div><div class="eyebrow">HUMAN REVIEW</div><h2>需要你判断的线索</h2></div>
              <div class="review-head-actions">
                <span class="heading-note">${pendingReviews.length} 条</span>
                <button type="button" class="btn btn-ghost btn-sm" data-action="add-demo-reviews">${icon('plus')} 载入示例</button>
              </div>
            </div>

            <div class="review-list">
              ${
                pendingReviews.length
                  ? pendingReviews
                      .map(function (review) {
                        return `<div class="review-row">
                          <span class="severity severity-${review.severity}">${review.severity === 'high' ? '高风险' : '需复核'}</span>
                          <div class="review-copy"><strong>${esc(review.title)}</strong><p>${esc(review.reason)}</p><span>${esc(review.source)} · 卖家 ${esc(review.seller)}</span></div>
                          <div class="review-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="resolve-review" data-id="${review.id}" data-decision="approve">保留</button><button type="button" class="btn btn-dark btn-sm" data-action="resolve-review" data-id="${review.id}" data-decision="reject">隐藏</button></div>
                        </div>`;
                      })
                      .join('')
                  : '<div class="panel-empty review-empty">' + icon('check') + ' <span>审核队列已经清空。高风险动作仍需人工确认。</span><button type="button" class="btn btn-dark btn-sm" data-action="add-demo-reviews">' + icon('plus') + ' 载入示例线索</button></div>'
              }
            </div>

            ${
              current.riskResult
                ? `<div class="run-result-block">
                    <div class="panel-heading"><h3>信任 Agent 本轮扫描</h3><span>${current.riskResult.products} 件商品</span></div>
                    ${
                      current.riskResult.flagged.length
                        ? current.riskResult.flagged
                            .map(function (item) {
                              return `<a class="risk-row" href="#/product/${item.product.id}"><span>${item.report.score}</span><div><strong>${esc(item.product.title)}</strong><small>${esc(item.report.signals[0] ? item.report.signals[0].text : '')}</small></div>${icon('chevron-right')}</a>`;
                            })
                            .join('')
                        : '<div class="panel-empty">本轮未发现明显风险。</div>'
                    }
                  </div>`
                : ''
            }
          </div>

          <aside class="agent-workspace-side">
            <div class="section-heading compact">
              <div><div class="eyebrow">TRACE LOG</div><h2>行动轨迹</h2></div>
              <span class="heading-note">${s.logs.length}</span>
            </div>
            <div class="trace-list">
              ${logs
                .map(function (log) {
                  return `<button type="button" class="trace-log" data-action="open-trace" data-id="${log.id}">
                    <span class="trace-agent">${ui.agentIcon(log.agentId)}</span>
                    <span class="trace-copy"><strong>${esc(log.title)}</strong><span>${esc(log.summary)}</span><time>${ui.timeAgo(log.at)} · ${log.steps.length} 步</time></span>
                    ${icon('chevron-right')}
                  </button>`;
                })
                .join('')}
            </div>

            <div class="policy-card">
              <div class="eyebrow">POLICY ENGINE</div>
              <h3>Agent 的行动边界</h3>
              <div class="policy-row"><span>${icon('check')}</span><p><strong>可直接执行</strong>生成草稿、检索、回答事实问题、提醒、归档过期商品</p></div>
              <div class="policy-row"><span>${icon('lock')}</span><p><strong>需要授权</strong>发布、议价让价、自动回复托管、隐藏商品</p></div>
              <div class="policy-row is-stop"><span>${icon('alert')}</span><p><strong>永远不交给 Agent</strong>资金转账、最终退款、封号处罚、争议裁决</p></div>
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  function notFound() {
    return `<section class="container not-found">
      ${ui.emptyState(
        'compass',
        '这一页不在地图上',
        '可能是一个已经被带走的链接，也可能只是走错了方向。回到集市看看吧。',
        '<a href="#/" class="btn btn-primary">回到集市</a>'
      )}
    </section>`;
  }

  QH.views = {
    home: home,
    search: searchPage,
    product: productPage,
    publish: publish,
    messages: messages,
    orders: orders,
    favorites: favorites,
    listings: listings,
    profile: profile,
    agents: agentsPage,
    notFound: notFound
  };
})();
