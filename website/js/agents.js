/* 青禾集 · Agent 逻辑层
 * 这是一个运行在浏览器里的确定性 Agent 演示引擎：
 * 每个 Agent 都按「感知 → 规划 → 调用工具 → 行动 → 反思」完成任务。
 * 真实上线时，这里的规则可以替换成模型推理与真实业务工具。
 */
window.QH = window.QH || {};

(function () {
  const CATEGORY_RULES = {
    digital: ['拍立得', '相机', 'ipad', '平板', '音箱', '耳机', 'kindle', '键盘', '手机', '数码', '蓝牙', '电脑'],
    books: ['书', '教材', '高数', '数学', '考研', '真题', '阅读', '课本', '笔记'],
    transport: ['自行车', '单车', '骑行', '捷安特', '代步', '电动车', '滑板'],
    dorm: ['台灯', '桌', '宿舍', '床', '收纳', '风扇', '灯', '置物'],
    fashion: ['衣', '外套', '冲锋衣', '鞋', '包', '穿搭', '卫衣', '裤', '帽'],
    sports: ['羽毛球', '球拍', '运动', '健身', '篮球', '网球', '瑜伽'],
    other: ['尤克里里', '吉他', '琴', '乐器', '其他', '摆件']
  };

  const ATTRIBUTES = [
    '静音',
    '折叠',
    '轻便',
    '九成新',
    '八成新',
    '几乎全新',
    '全新',
    '可试听',
    '可试穿',
    '可试骑',
    '面交',
    '可小刀',
    '自提',
    '带配件',
    '护眼',
    '原木'
  ];

  const STOP_WORDS = /(我想|想要|想找|想收|求购|收一个|找一个|有没有|帮我|一个|一件|一台|一把|的|了|吗|呢|呀|吧|以内|以下|左右|预算|价格|元|块|￥|¥|rmb)/gi;

  const DEAL_FLOORS = {};

  function getAllProducts() {
    return QH.store.getState().products;
  }

  function parseQuery(query) {
    const text = String(query || '').trim();
    const normalized = text.toLowerCase();
    let category = '';
    let categoryHits = 0;

    Object.keys(CATEGORY_RULES).forEach(function (key) {
      const hits = CATEGORY_RULES[key].filter(function (word) {
        return normalized.indexOf(word.toLowerCase()) > -1;
      }).length;
      if (hits > categoryHits) {
        category = key;
        categoryHits = hits;
      }
    });

    let budget = 0;
    const budgetPatterns = [
      /(\d{2,6})\s*(?:元|块)?\s*(?:以内|以下|内)/i,
      /预算\s*(?:是|在|为)?\s*(\d{2,6})/i,
      /(\d{2,6})\s*(?:元|块)/i
    ];
    for (let i = 0; i < budgetPatterns.length; i += 1) {
      const match = text.match(budgetPatterns[i]);
      if (match) {
        budget = Number(match[1]);
        break;
      }
    }

    const attributes = ATTRIBUTES.filter(function (attribute) {
      return normalized.indexOf(attribute.toLowerCase()) > -1;
    });

    const condition = attributes.find(function (attribute) {
      return /新/.test(attribute);
    }) || '';

    return {
      text: text,
      category: category,
      categoryName: category ? QH.data.categoryNames[category] : '',
      budget: budget,
      attributes: attributes,
      condition: condition
    };
  }

  function queryTokens(query, parsed) {
    const cleaned = String(query || '')
      .replace(/\d+/g, ' ')
      .replace(STOP_WORDS, ' ')
      .replace(/[，。！？、；：,.!?;:（）()【】[\]“”"']/g, ' ')
      .trim();
    const chunks = cleaned.split(/\s+/).filter(Boolean);
    const set = new Set(parsed.attributes || []);
    chunks.forEach(function (chunk) {
      if (chunk.length >= 2) {
        set.add(chunk);
        for (let i = 0; i < chunk.length - 1; i += 1) {
          const bigram = chunk.slice(i, i + 2);
          if (/^[\u4e00-\u9fa5]{2}$/.test(bigram)) set.add(bigram);
        }
      }
    });
    return Array.from(set);
  }

  function scoreProduct(product, tokens, parsed) {
    const title = (product.title || '').toLowerCase();
    const description = (product.description || '').toLowerCase();
    const tags = (product.tags || []).join(' ').toLowerCase();
    const highlights = (product.highlights || []).join(' ').toLowerCase();
    let score = 0;
    let textHits = 0;

    tokens.forEach(function (token) {
      const word = token.toLowerCase();
      if (!word) return;
      if (title.indexOf(word) > -1) {
        score += 8;
        textHits += 1;
      } else if (tags.indexOf(word) > -1 || highlights.indexOf(word) > -1) {
        score += 5;
        textHits += 1;
      } else if (description.indexOf(word) > -1) {
        score += 2;
        textHits += 1;
      }
    });

    if (parsed.category && product.category === parsed.category) {
      score += 12;
    }
    if (parsed.budget && Number(product.price) <= parsed.budget) {
      score += 5;
    }
    if (parsed.attributes.length) {
      const attrHits = parsed.attributes.filter(function (attribute) {
        return title.indexOf(attribute) > -1 || tags.indexOf(attribute) > -1;
      }).length;
      score += attrHits * 3;
    }
    score += Math.min(4, Number(product.wants || 0) / 22);
    return { score: score, textHits: textHits };
  }

  function searchPass(query, parsed, options) {
    const opts = options || {};
    let tokens = queryTokens(query, parsed);
    if (tokens.length === 1 && parsed.categoryName && tokens[0] === parsed.categoryName) {
      tokens = [];
    }
    const products = getAllProducts().filter(function (product) {
      return product.status === 'active';
    });
    let pool = products;
    if (parsed.category && !opts.dropCategory) {
      pool = pool.filter(function (product) {
        return product.category === parsed.category;
      });
    }
    if (parsed.budget && !opts.dropBudget) {
      pool = pool.filter(function (product) {
        return Number(product.price) <= parsed.budget * (opts.budgetMultiplier || 1);
      });
    }

    const ranked = pool
      .map(function (product) {
        const match = scoreProduct(product, tokens, parsed);
        return { product: product, score: match.score, textHits: match.textHits };
      })
      .filter(function (item) {
        if (!tokens.length) return true;
        return item.textHits > 0;
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return Number(b.product.wants) - Number(a.product.wants);
      });

    return ranked.map(function (item) {
      const reasons = [];
      if (parsed.category && item.product.category === parsed.category) reasons.push(parsed.categoryName);
      if (parsed.budget && Number(item.product.price) <= parsed.budget) reasons.push('预算内');
      if (parsed.attributes.length) {
        parsed.attributes.forEach(function (attribute) {
          if (
            item.product.title.indexOf(attribute) > -1 ||
            (item.product.tags || []).indexOf(attribute) > -1
          ) {
            reasons.push(attribute);
          }
        });
      }
      if (!reasons.length) reasons.push(item.product.condition);
      return Object.assign({}, item.product, {
        matchScore: item.score,
        matchReason: Array.from(new Set(reasons)).slice(0, 3)
      });
    });
  }

  function search(query, options) {
    const parsed = parseQuery(query);
    const opts = options || {};
    let results = searchPass(query, parsed, {});
    const relaxed = [];

    if (!results.length && parsed.budget) {
      results = searchPass(query, parsed, { budgetMultiplier: 1.4 });
      if (results.length) relaxed.push('把预算放宽到 ¥' + Math.round(parsed.budget * 1.4));
    }
    if (!results.length && parsed.category) {
      results = searchPass(query, parsed, { dropCategory: true, budgetMultiplier: 1.4 });
      if (results.length) relaxed.push('扩展到相邻分类');
    }
    if (!results.length && parsed.attributes.length) {
      results = searchPass(query, parsed, { dropCategory: true, dropBudget: true });
      if (results.length) relaxed.push('暂时忽略部分筛选条件');
    }
    if (!results.length) {
      results = searchPass(query, Object.assign({}, parsed, { category: '', budget: 0, attributes: [] }), {
        dropCategory: true,
        dropBudget: true
      }).slice(0, 4);
      if (results.length) relaxed.push('为你推荐其他在售好物');
    }

    results = results.slice(0, opts.limit || 24);
    const trace = [
      {
        label: '解析需求',
        detail:
          (parsed.categoryName ? parsed.categoryName + ' · ' : '') +
          (parsed.budget ? '预算 ≤ ¥' + parsed.budget : '未限定预算') +
          (parsed.attributes.length ? ' · ' + parsed.attributes.join('、') : '')
      },
      {
        label: '执行混合检索',
        detail: '关键词命中 + 分类过滤 + 价格约束 + 相似供给'
      },
      {
        label: '重排候选',
        detail: '综合相关性、热度、成色与距离，已排除失效商品'
      },
      {
        label: '形成结果',
        detail:
          results.length +
          ' 件候选' +
          (relaxed.length ? '；' + relaxed.join('，') : '；全部满足当前条件')
      }
    ];

    return {
      parsed: parsed,
      results: results,
      relaxed: relaxed,
      trace: trace
    };
  }

  function createDemandTask(query) {
    const result = search(query);
    const task = QH.store.addDemandTask(
      query,
      result.parsed,
      result.results.map(function (product) {
        return product.id;
      })
    );
    QH.store.addLog({
      agentId: 'demand',
      title: '创建找货任务',
      summary:
        '已保存「' +
        query +
        '」并在 ' +
        result.results.length +
        ' 件现有供给中建立匹配。需求 Agent 会持续监听新商品。',
      steps: result.trace
    });
    QH.store.addNotification({
      agentId: 'demand',
      title: '找货任务已建立',
      body: '正在为你留意「' + query + '」，有新的匹配会通知你。',
      href: '#/agents'
    });
    return { task: task, result: result };
  }

  function runDemandTasks() {
    const state = QH.store.getState();
    const activeTasks = state.demandTasks.filter(function (task) {
      return task.status === 'active';
    });
    if (!activeTasks.length) return { count: 0, tasks: [] };

    let newMatchCount = 0;
    const results = activeTasks.map(function (task) {
      const searchResult = search(task.query);
      const ids = searchResult.results.map(function (product) {
        return product.id;
      });
      const previous = task.matchIds || [];
      const newIds = ids.filter(function (id) {
        return previous.indexOf(id) === -1;
      });
      newMatchCount += newIds.length;
      QH.store.updateDemandTask(task.id, {
        matchIds: ids,
        lastRunAt: Date.now(),
        runs: (task.runs || 1) + 1
      });
      return { task: task, result: searchResult, newIds: newIds };
    });

    QH.store.addLog({
      agentId: 'demand',
      title: '巡检找货任务',
      summary:
        '检查 ' +
        activeTasks.length +
        ' 个持续需求，发现 ' +
        newMatchCount +
        ' 个新匹配。Agent 已完成过滤、重排与通知判断。',
      steps: [
        { label: '感知', detail: '读取 ' + activeTasks.length + ' 个活跃找货任务' },
        { label: '规划', detail: '重新执行检索策略，对比上一次结果集' },
        { label: '调用工具', detail: '商品索引、价格过滤、相似度排序' },
        { label: '行动', detail: '更新匹配结果并生成 ' + newMatchCount + ' 条新提醒' },
        { label: '反思', detail: '无新匹配时保持静默，避免打扰用户' }
      ]
    });

    if (newMatchCount) {
      QH.store.addNotification({
        agentId: 'demand',
        title: '找货任务有新匹配',
        body: '需求 Agent 在巡检中发现了新的候选商品。',
        href: '#/agents'
      });
    }

    return { count: activeTasks.length, newMatchCount: newMatchCount, tasks: results };
  }

  function buildDealReply(chat, product, userText) {
    const text = String(userText || '');
    const lower = text.toLowerCase();
    const price = Number(product.price) || 0;
    const floor = Math.max(1, Math.ceil(price * 0.9));
    DEAL_FLOORS[product.id] = floor;

    let intent = 'general';
    if (/便宜|少点|少一点|刀|优惠|最低|价格|多少钱/.test(lower)) intent = 'price';
    else if (/成色|新吗|划痕|磨损|坏|功能|好用/.test(lower)) intent = 'condition';
    else if (/配件|相纸|充电|包装|盒|琴包|齐全/.test(lower)) intent = 'accessory';
    else if (/面交|地点|哪里|什么时候|时间|几点|明天|今天|约/.test(lower)) intent = 'meetup';
    else if (/还在|在吗|出了吗|卖掉|还在吗/.test(lower)) intent = 'availability';

    let reply = '';
    if (intent === 'price') {
      const numbers = text.match(/\d{2,5}/g);
      if (numbers && numbers.length) {
        const offer = Number(numbers[0]);
        if (offer >= floor) {
          reply =
            '这个价格可以，¥' +
            offer +
            ' 成交。' +
            product.location +
            '面交，你可以先来看实物再决定。';
        } else {
          reply =
            '最低我这边可以到 ¥' +
            floor +
            '，再低就有点舍不得啦。成色和功能你可以当面检查，满意再带走。';
        }
      } else {
        reply =
          '可以小刀一点点～我这边最低能到 ¥' +
          floor +
          '，' +
          product.location +
          '面交时可以慢慢看实物。';
      }
    } else if (intent === 'condition') {
      reply =
        '目前是「' +
        product.condition +
        '」，' +
        (product.highlights && product.highlights.length
          ? product.highlights.slice(0, 2).join('，')
          : '外观和功能都按描述') +
        '。建议面交时当面检查，有问题可以直接不交易。';
    } else if (intent === 'accessory') {
      reply =
        (product.tags && product.tags.length
          ? '随附：' + product.tags.filter(function (tag) { return tag !== '可小刀'; }).join('、') + '。'
          : '配件以商品描述为准，我可以面交时全部带给你看。') +
        '还有什么想确认的可以直接问我。';
    } else if (intent === 'meetup') {
      reply =
        '可以约明天下午 4:00，在' +
        product.location +
        '见面。你如果时间不方便，也可以告诉我另一个校内地点，我尽量配合。';
    } else if (intent === 'availability') {
      reply =
        '在的，这件还在～目前是' +
        product.condition +
        '，价格 ¥' +
        price +
        '。你想先了解成色，还是直接约时间看实物？';
    } else {
      reply =
        '在的，你想了解成色、配件，还是直接约个时间在' +
        product.location +
        '看看实物？我都可以。';
    }

    const plan = [
      { label: '感知', detail: '识别买家意图：' + intentLabel(intent) },
      {
        label: '规划',
        detail: '读取商品事实，检查卖家议价底线 ¥' + floor + ' 与可面交地点'
      },
      {
        label: '调用工具',
        detail: '商品资料库 / 卖家策略 / 对话状态机 / 风险检测'
      },
      { label: '行动', detail: '生成并发送一条基于事实的回复' },
      {
        label: '反思',
        detail: intent === 'meetup' ? '已推进到面交阶段，等待买家确认时间' : '未出现站外支付或安全风险'
      }
    ];

    return {
      text: reply,
      intent: intent,
      intentLabel: intentLabel(intent),
      floor: floor,
      plan: plan,
      replyDelay: 1000 + Math.random() * 500
    };
  }

  function intentLabel(intent) {
    const map = {
      price: '议价',
      condition: '成色确认',
      accessory: '配件确认',
      meetup: '预约面交',
      availability: '库存确认',
      general: '一般咨询'
    };
    return map[intent] || '一般咨询';
  }

  function summarizeChat(chat, product) {
    const messages = chat.messages || [];
    const mine = messages.filter(function (message) {
      return message.from === 'me';
    }).length;
    const lines = messages.slice(-6).map(function (message) {
      return (message.from === 'me' ? '我：' : chat.peerName + '：') + message.text;
    });
    return {
      title: '对话摘要',
      summary:
        '你们围绕「' +
        (product ? product.title : '该商品') +
        '」进行了 ' +
        messages.length +
        ' 轮沟通，其中你发送了 ' +
        mine +
        ' 条消息。' +
        (product ? '当前商品价格 ¥' + product.price + '，面交地点为' + product.location + '。' : ''),
      highlights: lines,
      nextStep:
        '建议下一步：确认具体面交时间，并当面检查 ' +
        (product && product.category && QH.data.categoryChecklists[product.category]
          ? QH.data.categoryChecklists[product.category][0]
          : '商品状态') +
        '。'
    };
  }

  function supplyQuality(draft) {
    const title = String(draft.title || '').trim();
    const description = String(draft.description || '').trim();
    const photos = draft.photos || [];
    const price = Number(draft.price) || 0;
    const location = String(draft.location || '').trim();
    const category = draft.category || '';
    const issues = [];

    let score = 0;
    score += Math.min(20, title.length * 2.6);
    score += Math.min(20, description.length * 0.55);
    score += photos.length ? Math.min(20, 8 + photos.length * 4) : 0;
    score += price > 0 ? 20 : 0;
    score += location ? 10 : 0;
    score += category ? 10 : 0;

    if (title.length < 5) issues.push('标题太短，补充品牌、品类和成色会更容易被搜到');
    if (description.length < 25) issues.push('描述不足 25 字，买家还要额外追问');
    if (!photos.length) issues.push('建议至少上传 1 张实拍图，提高可信度');
    if (!price) issues.push('还没有填写售价');
    if (!location) issues.push('缺少面交地点');
    if (price && price > 5000) issues.push('价格较高，建议补充购买凭证与验货方式');

    return {
      score: Math.round(Math.min(100, score)),
      issues: issues,
      label: score >= 80 ? '信息完整' : score >= 55 ? '还差一点' : '需要完善'
    };
  }

  function enhanceDraft(draft) {
    const category = draft.category || 'digital';
    const categoryName = QH.data.categoryNames[category] || '闲置';
    const condition = draft.condition || '九成新';
    const basePrices = {
      digital: 360,
      books: 30,
      transport: 280,
      dorm: 70,
      fashion: 220,
      sports: 90,
      other: 120
    };
    const conditionFactor = {
      全新: 1.2,
      几乎全新: 1.08,
      九成新: 0.92,
      八成新: 0.75,
      有使用痕迹: 0.58
    };
    const suggestedPrice = Math.max(
      1,
      Math.round(((basePrices[category] || 100) * (conditionFactor[condition] || 0.9)) / 5) * 5
    );
    const fallbackTitles = {
      digital: '自用数码好物 · 支持当面验机',
      books: '专业教材与资料 · 书页完整',
      transport: '校园通勤代步 · 可当面试骑',
      dorm: '宿舍实用好物 · 自提可小刀',
      fashion: '日常穿搭单品 · 可当面试穿',
      sports: '运动装备 · 可约场试用',
      other: '兴趣好物 · 支持当面查看'
    };
    const tagsMap = {
      digital: ['可当面验机', '校内面交'],
      books: ['学习资料', '可自提'],
      transport: ['可试骑', '校内面交'],
      dorm: ['宿舍好物', '可自提'],
      fashion: ['可试穿', '校内面交'],
      sports: ['可试用', '校内面交'],
      other: ['兴趣好物', '校内面交']
    };
    const fields = {};
    const changes = [];

    if (!String(draft.title || '').trim()) {
      fields.title = fallbackTitles[category];
      changes.push('补全标题');
    }
    if (String(draft.description || '').trim().length < 25) {
      fields.description =
        '自用' +
        (fields.title || draft.title || categoryName) +
        '，目前为' +
        condition +
        '。外观和功能以实物为准，欢迎当面检查后再决定。' +
        (draft.location ? '可在' + draft.location + '面交，' : '校内面交，') +
        '时间可以再约，诚心想要可以小刀。';
      changes.push('重写描述');
    }
    if (!Number(draft.price)) {
      fields.price = suggestedPrice;
      changes.push('给出参考价');
    }
    if (!String(draft.location || '').trim()) {
      fields.location = '三食堂门口';
      changes.push('补全面交地点');
    }
    if (!(draft.tags || []).length) {
      fields.tags = tagsMap[category] || ['校内面交'];
      changes.push('添加标签');
    }

    const merged = Object.assign({}, draft, fields);
    const quality = supplyQuality(merged);
    return {
      fields: fields,
      suggestions: {
        price: suggestedPrice,
        priceRange: [Math.round(suggestedPrice * 0.85), Math.round(suggestedPrice * 1.18)]
      },
      quality: quality,
      changes: changes,
      trace: [
        {
          label: '感知',
          detail: '读取标题、描述、分类、成色、图片与价格字段'
        },
        {
          label: '规划',
          detail: '识别 ' + (changes.length ? changes.length + ' 个缺失项' : '信息已较完整') + '，准备补全与上架体检'
        },
        {
          label: '调用工具',
          detail: '价格知识库、品类标签库、内容完整度检查'
        },
        {
          label: '行动',
          detail: changes.length ? changes.join('、') + '，并生成上架质量分' : '生成质量分与价格参考，不改动已有事实'
        },
        {
          label: '反思',
          detail: 'AI 只填写草稿，不虚构品牌与瑕疵，发布前仍需卖家确认'
        }
      ]
    };
  }

  function trustReport(product) {
    const band = product.marketBand || [
      Math.round(product.price * 0.82),
      Math.round(product.price * 1.2)
    ];
    const low = band[0];
    const high = band[1];
    const midpoint = (low + high) / 2;
    const diff = ((product.price - midpoint) / midpoint) * 100;
    const signals = [];
    let score = 82;

    if (product.seller.tag.indexOf('认证') > -1) score += 6;
    if ((product.description || '').length > 80) score += 4;
    if ((product.tags || []).length >= 3) score += 3;
    if ((product.wants || 0) >= 30) score += 2;
    if (product.price < low) {
      score -= 12;
      signals.push({ level: 'warn', text: '价格低于同类区间，建议核实来源与成色' });
    } else if (product.price > high) {
      score -= 5;
      signals.push({ level: 'info', text: '价格略高于同类区间，可以适当议价' });
    } else {
      signals.push({ level: 'good', text: '价格位于同类成交区间内' });
    }
    if (!product.cover) {
      signals.push({ level: 'info', text: '当前展示为分类插画，建议向卖家索要实拍图' });
    }
    if ((product.tags || []).indexOf('可小刀') > -1) {
      signals.push({ level: 'info', text: '卖家标明可小刀，存在友好议价空间' });
    }
    if (product.seller.tag.indexOf('回复超快') > -1) {
      signals.push({ level: 'good', text: '卖家历史响应速度较快' });
    }

    score = Math.max(58, Math.min(98, score));
    const position =
      product.price < low
        ? '低于区间'
        : product.price > high
          ? '高于区间'
          : diff < -8
            ? '中低位'
            : diff > 8
              ? '中高位'
              : '中位';

    const checklist = (QH.data.categoryChecklists[product.category] || []).slice(0, 4);

    return {
      score: score,
      verdict: score >= 85 ? '可放心沟通' : '建议当面核验',
      band: band,
      bandText: '¥' + low + ' – ¥' + high,
      comparisonText:
        position +
        ' · ' +
        (diff >= 0 ? '高于' : '低于') +
        '同类中位价 ' +
        Math.abs(Math.round(diff)) +
        '%',
      signals: signals,
      checklist: checklist,
      sampleCount: 6 + (Number(product.wants) % 7),
      sellerNote: product.seller.tag
    };
  }

  function deepTrustScan(product) {
    const report = trustReport(product);
    const log = QH.store.addLog({
      agentId: 'trust',
      title: '深度核查「' + product.title + '」',
      summary:
        '完成价格、卖家与图文信息核查，信任评分 ' +
        report.score +
        '。' +
        (report.signals.filter(function (signal) { return signal.level === 'warn'; }).length
          ? '存在需要提醒买家的风险信号。'
          : '未发现高风险信号。'),
      steps: [
        { label: '感知', detail: '读取商品图片、描述、卖家资料与价格' },
        {
          label: '规划',
          detail: '确定价格合理性、卖家可靠性、图文一致性三项调查'
        },
        {
          label: '调用工具',
          detail: '同类行情、卖家历史、风险规则、品类验货清单'
        },
        {
          label: '行动',
          detail:
            '生成价格区间 ' +
            report.bandText +
            '，整理 ' +
            report.checklist.length +
            ' 项验货建议'
        },
        {
          label: '反思',
          detail: '风险提示只作为建议呈现，不直接对卖家作出处罚判断'
        }
      ]
    });
    QH.store.getState().meta.lastTrustScan = Date.now();
    QH.store.save();
    QH.store.addNotification({
      agentId: 'trust',
      title: '交易参谋已更新',
      body: '「' + product.title + '」的信任评分与验货清单已生成。',
      href: '#/product/' + product.id
    });
    return { report: report, log: log };
  }

  function inspectGovernance() {
    const state = QH.store.getState();
    const pending = state.reviews.filter(function (review) {
      return review.status === 'pending';
    });
    const active = state.products.filter(function (product) {
      return product.status === 'active';
    });
    const findings = [];

    pending.forEach(function (review) {
      findings.push({
        id: review.id,
        type: review.severity === 'high' ? 'high' : 'medium',
        title: review.title,
        detail: review.reason,
        action: review.severity === 'high' ? '需要人工复核' : '建议要求卖家修改'
      });
    });

    const duplicateMap = {};
    active.forEach(function (product) {
      const key = product.title.replace(/\s/g, '').toLowerCase();
      duplicateMap[key] = duplicateMap[key] || [];
      duplicateMap[key].push(product);
    });
    Object.keys(duplicateMap).forEach(function (key) {
      if (duplicateMap[key].length > 1) {
        findings.push({
          id: 'dup_' + key.slice(0, 8),
          type: 'medium',
          title: duplicateMap[key][0].title,
          detail: '发现 ' + duplicateMap[key].length + ' 条标题高度相似的在售商品',
          action: '建议合并或提醒卖家'
        });
      }
    });

    active.forEach(function (product) {
      const age = Date.now() - Number(product.createdAt);
      if (age > 30 * 24 * 60 * 60 * 1000) {
        findings.push({
          id: 'stale_' + product.id,
          type: 'low',
          title: product.title,
          detail: '上架超过 30 天，可能已经失效',
          action: '可发送状态确认提醒'
        });
      }
    });

    state.meta.lastOpsRun = Date.now();
    QH.store.save();
    const log = QH.store.addLog({
      agentId: 'ops',
      title: '执行治理巡检',
      summary:
        '扫描 ' +
        active.length +
        ' 件在售商品与 ' +
        pending.length +
        ' 条待处理线索，形成 ' +
        findings.length +
        ' 条治理建议。高风险动作已保留人工确认。',
      steps: [
        { label: '感知', detail: '读取在售商品、待审线索和举报记录' },
        { label: '规划', detail: '按价格异常、重复发布、过期供给、内容风险四类巡检' },
        { label: '调用工具', detail: '商品库、相似度检测、内容规则、生命周期规则' },
        { label: '行动', detail: '生成 ' + findings.length + ' 条可执行治理建议' },
        { label: '反思', detail: '低风险提醒可自动执行，高风险必须人工复核' }
      ]
    });
    QH.store.addNotification({
      agentId: 'ops',
      title: '治理巡检完成',
      body: '本轮形成 ' + findings.length + ' 条治理建议，等待你处理。',
      href: '#/agents'
    });
    return { findings: findings, pendingCount: pending.length, log: log };
  }

  function resolveReview(reviewId, action) {
    const nextStatus = action === 'approve' ? 'approved' : 'rejected';
    const review = QH.store.updateReview(reviewId, { status: nextStatus, resolvedAt: Date.now() });
    QH.store.addLog({
      agentId: 'ops',
      title: (action === 'approve' ? '通过复核：' : '驳回并隐藏：') + (review ? review.title : reviewId),
      summary:
        action === 'approve'
          ? '人工判断风险可控，保留商品并记录复核结果。'
          : '人工确认存在风险，商品不进入公开集市。',
      steps: [
        { label: '感知', detail: '读取人工复核意见' },
        { label: '行动', detail: action === 'approve' ? '保留商品并关闭工单' : '隐藏商品并关闭工单' },
        { label: '反思', detail: '将本次判断记录为治理 Agent 的校准样本' }
      ]
    });
    return review;
  }

  function runRiskScan() {
    const products = getAllProducts().filter(function (product) {
      return product.status === 'active';
    });
    const flagged = [];
    products.forEach(function (product) {
      const report = trustReport(product);
      const warnCount = report.signals.filter(function (signal) {
        return signal.level === 'warn';
      }).length;
      if (warnCount > 0 || report.score < 80) {
        flagged.push({ product: product, report: report });
      }
    });
    QH.store.getState().meta.lastTrustScan = Date.now();
    QH.store.save();
    const log = QH.store.addLog({
      agentId: 'trust',
      title: '完成全站交易风险扫描',
      summary:
        '检查 ' +
        products.length +
        ' 件在售商品的行情与卖家信号，标记 ' +
        flagged.length +
        ' 件需要额外关注。',
      steps: [
        { label: '感知', detail: '读取在售商品、卖家标签与价格区间' },
        { label: '规划', detail: '按价格偏离、信息完整度、卖家可信度评估' },
        { label: '调用工具', detail: '行情知识库、风险规则、卖家历史' },
        { label: '行动', detail: '为 ' + flagged.length + ' 件商品生成关注标记' },
        { label: '反思', detail: '风险提示不直接下架商品，保留人工复核' }
      ]
    });
    QH.store.addNotification({
      agentId: 'trust',
      title: '风险扫描完成',
      body: '已完成 ' + products.length + ' 件在售商品的交易信号检查。',
      href: '#/agents'
    });
    return { products: products.length, flagged: flagged, log: log };
  }

  QH.agents = {
    parseQuery: parseQuery,
    search: search,
    createDemandTask: createDemandTask,
    runDemandTasks: runDemandTasks,
    buildDealReply: buildDealReply,
    summarizeChat: summarizeChat,
    supplyQuality: supplyQuality,
    enhanceDraft: enhanceDraft,
    trustReport: trustReport,
    deepTrustScan: deepTrustScan,
    inspectGovernance: inspectGovernance,
    resolveReview: resolveReview,
    runRiskScan: runRiskScan
  };
})();
