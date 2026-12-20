/* 青禾集 · UI 基础组件与格式化工具 */
window.QH = window.QH || {};

(function () {
  const data = QH.data;
  const store = QH.store;

  const ICONS = {
    home:
      '<path d="M3 10.7 12 3l9 7.7"/><path d="M5.5 9.3V21h13V9.3"/><path d="M9.2 21v-6.2h5.6V21"/>',
    search:
      '<circle cx="11" cy="11" r="7"/><path d="m16.2 16.2 4.3 4.3"/>',
    bell:
      '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 7h18s-3 0-3-7"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    heart:
      '<path d="M20.8 4.8a5.4 5.4 0 0 0-7.6 0L12 6l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.6a5.4 5.4 0 0 0 0-7.6Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    'arrow-right': '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
    'arrow-left': '<path d="M20 12H4"/><path d="m10 18-6-6 6-6"/>',
    'arrow-up-right': '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    'chevron-right': '<path d="m9 5 7 7-7 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    alert:
      '<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v4"/><circle cx="12" cy="17" r=".7" fill="currentColor" stroke="none"/>',
    'map-pin':
      '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    tag:
      '<path d="m20.6 13.4-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1"/>',
    eye:
      '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    user:
      '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21c0-4 3.3-6.4 7.5-6.4S19.5 17 19.5 21"/>',
    package:
      '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    refresh:
      '<path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M6.1 9a7 7 0 0 1 11.7-2.6L20 11M4 13l2.2 4.6A7 7 0 0 0 17.9 15"/>',
    trash:
      '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
    edit:
      '<path d="m15 5 4 4"/><path d="M4 20h4.5L20 8.5 15.5 4 4 15.5V20Z"/>',
    sparkles:
      '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
    leaf:
      '<path d="M20 4C9 4 4 9.5 4 16c0 2 1 4 3 4 7 0 13-5 13-16Z"/><path d="M5 20c2-6 7-10 13-13"/>',
    lock:
      '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    shield:
      '<path d="M12 3 4.5 6v5.5c0 5 3.3 8.3 7.5 9.5 4.2-1.2 7.5-4.5 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.5-4.5"/>',
    chat:
      '<path d="M21 12a8.5 8.5 0 0 1-8.5 8.5H4l2-4A8.5 8.5 0 1 1 21 12Z"/><path d="M8 11h.1M12 11h.1M16 11h.1"/>',
    compass:
      '<circle cx="12" cy="12" r="9"/><path d="m15.7 8.3-2 5.4-5.4 2 2-5.4 5.4-2Z"/>',
    scan:
      '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M7 12h10"/>',
    wand:
      '<path d="M4 20 16.5 7.5"/><path d="m14 4 1-2M19 9l2-1M18 3l1.5 1.5M21 6l1.5 1.5"/><path d="m13 6 5 5"/>',
    camera:
      '<path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z"/><circle cx="12" cy="13" r="3.3"/>',
    book:
      '<path d="M4 4.5c3-1.5 5.5-.8 8 1v15c-2.5-1.8-5-2.5-8-1v-15Z"/><path d="M20 4.5c-3-1.5-5.5-.8-8 1v15c2.5-1.8 5-2.5 8-1v-15Z"/>',
    bike:
      '<circle cx="6" cy="17" r="3.4"/><circle cx="18" cy="17" r="3.4"/><path d="M6 17h4l3.5-7H17M10 17l3-5 2 5M14 7h4M9 9h4"/>',
    lamp:
      '<path d="M9 20h6M12 20v-7M8 13h8l3-7H5l3 7Z"/><path d="M12 3v3"/>',
    shirt:
      '<path d="m8 4-5 3 3 5 2-1v9h8v-9l2 1 3-5-5-3-4 3-4-3Z"/>',
    racket:
      '<ellipse cx="9" cy="9" rx="4.5" ry="6" transform="rotate(-35 9 9)"/><path d="m12.5 12.5 6 6M16 17l2-2M14 19l2-2"/>',
    guitar:
      '<path d="M15 9c3-3 5-4 6-3s0 3-3 6l-2-3Z"/><path d="M15 9 5 19c-2 2-3 1-2-1l10-10"/><path d="m8 14 2 2M18 8l1 1"/>',
    grid:
      '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    sliders:
      '<path d="M4 7h8M16 7h4M4 17h3M11 17h9"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    'rotate-ccw':
      '<path d="M3 4v6h6"/><path d="M3.5 10A9 9 0 1 1 5 16"/>',
    'external-link':
      '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    cpu:
      '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M17 9h4M3 15h4M17 15h4"/>'
  };

  function icon(name, className) {
    const body = ICONS[name] || ICONS.sparkles;
    return `<svg class="icon ${className || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function timeAgo(timestamp) {
    const diff = Date.now() - Number(timestamp);
    if (diff < 60 * 1000) return '刚刚';
    if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < 48 * 60 * 60 * 1000) return '昨天';
    const date = new Date(Number(timestamp));
    return date.getMonth() + 1 + ' 月 ' + date.getDate() + ' 日';
  }

  function clock(timestamp) {
    const date = new Date(Number(timestamp));
    return (
      String(date.getHours()).padStart(2, '0') +
      ':' +
      String(date.getMinutes()).padStart(2, '0')
    );
  }

  function fullTime(timestamp) {
    const date = new Date(Number(timestamp));
    return (
      date.getFullYear() +
      '.' +
      String(date.getMonth() + 1).padStart(2, '0') +
      '.' +
      String(date.getDate()).padStart(2, '0') +
      ' ' +
      clock(timestamp)
    );
  }

  function avatar(person, className) {
    const initial = person.initial || (person.name ? person.name.slice(0, 1) : '青');
    const tone = person.tone || 'mint';
    return `<span class="avatar tone-${esc(tone)} ${className || ''}">${esc(initial)}</span>`;
  }

  function agentById(id) {
    return data.agentMeta.find(function (agent) {
      return agent.id === id;
    });
  }

  function agentIcon(id, className) {
    const meta = agentById(id) || data.agentMeta[0];
    return `<span class="agent-icon tone-${meta.tone} ${className || ''}">${icon(meta.icon)}</span>`;
  }

  function conditionChip(product) {
    return `<span class="chip chip-soft">${esc(product.condition)}</span>`;
  }

  function productCard(product) {
    const favorite = store.isFavorite(product.id);
    const categoryName = data.categoryNames[product.category] || '其他';
    const isSold = product.status === 'sold';
    const isReserved = product.status === 'reserved';
    return `
      <article class="product-card ${isSold ? 'is-sold' : ''}" data-product-card="${product.id}">
        <div class="card-media">
          <a href="#/product/${product.id}" class="card-art-link" aria-label="查看 ${esc(product.title)}">
            ${QH.art.render(product)}
          </a>
          <button class="favorite-btn ${favorite ? 'is-active' : ''}" type="button"
            data-action="favorite" data-id="${product.id}"
            aria-label="${favorite ? '取消收藏' : '收藏'} ${esc(product.title)}"
            aria-pressed="${favorite}">
            ${icon('heart')}
          </button>
          ${isSold ? '<span class="sold-mask">已售出</span>' : ''}
          ${isReserved ? '<span class="reserved-mask">已预订</span>' : ''}
        </div>
        <div class="card-body">
          <div class="card-kicker">
            <span>${esc(categoryName)}</span>
            <span class="kicker-dot"></span>
            <span>${esc(product.condition)}</span>
            ${product.distance ? `<span class="card-distance">${esc(product.distance)}</span>` : ''}
          </div>
          <h3 class="card-title"><a href="#/product/${product.id}">${esc(product.title)}</a></h3>
          <div class="card-bottom">
            <div class="card-price">
              <span class="currency">¥</span><strong>${product.price}</strong>
              ${product.originalPrice ? `<del>¥${product.originalPrice}</del>` : ''}
            </div>
            <div class="card-seller">
              ${avatar(product.seller, 'avatar-xs')}
              <span>${esc(product.seller.name)}</span>
              <span class="meta-dot"></span>
              <span>${timeAgo(product.createdAt)}</span>
            </div>
          </div>
        </div>
      </article>`;
  }

  function emptyState(iconName, title, text, actionHtml) {
    return `
      <div class="empty-state">
        <div class="empty-icon">${icon(iconName || 'leaf')}</div>
        <h3>${esc(title)}</h3>
        <p>${esc(text)}</p>
        ${actionHtml || ''}
      </div>`;
  }

  function statusText(product) {
    if (product.status === 'sold') return '已售出';
    if (product.status === 'reserved') return '已预订';
    return '在售中';
  }

  function matchReasonTags(reasons) {
    return (reasons || [])
      .map(function (reason) {
        return `<span class="match-tag">${esc(reason)}</span>`;
      })
      .join('');
  }

  QH.ui = {
    icon: icon,
    esc: esc,
    timeAgo: timeAgo,
    clock: clock,
    fullTime: fullTime,
    avatar: avatar,
    agentById: agentById,
    agentIcon: agentIcon,
    conditionChip: conditionChip,
    productCard: productCard,
    emptyState: emptyState,
    statusText: statusText,
    matchReasonTags: matchReasonTags
  };
})();
