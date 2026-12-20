/* 青禾集 · 演示数据
 * 所有商品、人物与对话均为虚构，仅用于产品原型展示。
 */
window.QH = window.QH || {};

(function () {
  const now = Date.now();
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  const categories = [
    { id: 'all', name: '全部', en: 'ALL', icon: 'sparkles' },
    { id: 'digital', name: '数码', en: 'DIGITAL', icon: 'camera' },
    { id: 'books', name: '图书', en: 'BOOKS', icon: 'book' },
    { id: 'transport', name: '代步', en: 'MOBILITY', icon: 'bike' },
    { id: 'dorm', name: '宿舍', en: 'DORM', icon: 'lamp' },
    { id: 'fashion', name: '穿搭', en: 'STYLE', icon: 'shirt' },
    { id: 'sports', name: '运动', en: 'SPORTS', icon: 'racket' },
    { id: 'other', name: '其他', en: 'OTHERS', icon: 'guitar' }
  ];

  const categoryNames = categories.reduce(function (map, item) {
    map[item.id] = item.name;
    return map;
  }, {});

  const categoryIcons = categories.reduce(function (map, item) {
    map[item.id] = item.icon;
    return map;
  }, {});

  const categoryChecklists = {
    digital: [
      '核对型号、序列号和激活状态',
      '检查屏幕、镜头、按键与接口',
      '现场测试充电、蓝牙和主要功能',
      '确认原装配件、包装与保修情况'
    ],
    books: [
      '检查封面、书脊和缺页情况',
      '确认笔记、划线是否影响阅读',
      '核对版次、册数和随附资料',
      '确认是否包含答案册或真题'
    ],
    transport: [
      '检查车架、轮胎和刹车状态',
      '试骑并测试变速与车锁',
      '核对车架号与购买凭证',
      '确认是否包含车筐、车锁等配件'
    ],
    dorm: [
      '现场通电或充电测试功能',
      '检查外观、关节与易损部件',
      '确认尺寸适合宿舍空间',
      '清点配件、充电线和说明书'
    ],
    fashion: [
      '核对尺码、版型和实际颜色',
      '检查领口、袖口和拉链磨损',
      '确认吊牌、备用扣和清洗状态',
      '现场试穿并检查面料瑕疵'
    ],
    sports: [
      '检查拍框、拍线或球体状态',
      '确认握把、拍套等配件',
      '现场试用并感受重量手感',
      '核对品牌与型号是否一致'
    ],
    other: [
      '检查主体外观和主要功能',
      '确认配件、琴包或工具齐全',
      '现场试用并询问使用历史',
      '核对购买记录和维修情况'
    ]
  };

  const products = [
    {
      id: 'p1001',
      title: '富士 instax mini 11 拍立得',
      category: 'digital',
      price: 320,
      originalPrice: 599,
      condition: '九成新',
      description:
        '去年生日买的，快门次数不多，成像很稳定。附赠一张相纸和原装手腕带，毕业前想转给喜欢记录生活的同学。可以当面验机，镜头和相纸仓都很干净。',
      location: '三食堂门口',
      distance: '0.3km',
      createdAt: now - 12 * MIN,
      views: 238,
      wants: 46,
      tags: ['可小刀', '含相纸', '当面验机'],
      highlights: ['镜头无划痕', '闪光灯正常', '含手腕带'],
      badge: '今日上新',
      status: 'active',
      mine: false,
      art: 'camera',
      artCode: 'INSTAX / 01',
      tone: 'peach',
      marketBand: [280, 420],
      seller: {
        name: '林小满',
        initial: '满',
        tone: 'peach',
        tag: '回复超快 · 校园认证',
        joined: '2024 年加入'
      }
    },
    {
      id: 'p1002',
      title: '高等数学 同济第七版 上下册',
      category: 'books',
      price: 18,
      originalPrice: 68,
      condition: '八成新',
      description:
        '大一用过的教材，笔记都写在便利贴上，已经取下来了。书页完整，没有缺页，适合准备补考或者提前预习的同学。可以送一份自己整理的知识点提纲。',
      location: '图书馆东门',
      distance: '0.2km',
      createdAt: now - 1 * HOUR,
      views: 126,
      wants: 23,
      tags: ['学习资料', '含提纲', '可自提'],
      highlights: ['无缺页', '笔记已清理', '赠知识点提纲'],
      badge: '半价出',
      status: 'active',
      mine: false,
      art: 'books',
      artCode: 'MATH / 02',
      tone: 'butter',
      marketBand: [12, 30],
      seller: {
        name: '周予安',
        initial: '予',
        tone: 'sky',
        tag: '图书馆常驻',
        joined: '2023 年加入'
      }
    },
    {
      id: 'p1003',
      title: '捷安特 Escape 通勤自行车',
      category: 'transport',
      price: 260,
      originalPrice: 899,
      condition: '九成新',
      description:
        '骑了一学期，车况很好，刚上过链条油。带车锁和车筐，刹车灵敏。毕业搬宿舍带不走，希望新主人继续好好骑它。支持在操场边试骑。',
      location: '五号宿舍楼下',
      distance: '0.6km',
      createdAt: now - 2 * HOUR,
      views: 356,
      wants: 58,
      tags: ['送车锁', '可试骑', '刚保养'],
      highlights: ['刹车灵敏', '刚上链条油', '含车筐车锁'],
      badge: '',
      status: 'active',
      mine: false,
      art: 'bike',
      artCode: 'ESCAPE / 03',
      tone: 'mint',
      marketBand: [220, 360],
      seller: {
        name: '陈屿',
        initial: '屿',
        tone: 'mint',
        tag: '实名认证',
        joined: '2023 年加入'
      }
    },
    {
      id: 'p1004',
      title: '宿舍护眼小台灯 三档调光',
      category: 'dorm',
      price: 25,
      originalPrice: 79,
      condition: '几乎全新',
      description:
        'USB 充电款，充一次可以用三四天。光线柔和不刺眼，灯杆可以弯折，床上看书画画都方便。搬宿舍闲置出，充电线会一起给你。',
      location: '七号宿舍楼下',
      distance: '0.2km',
      createdAt: now - 3 * HOUR,
      views: 92,
      wants: 17,
      tags: ['USB充电', '三档调光', '可自提'],
      highlights: ['续航约 3 天', '灯杆可弯折', '含充电线'],
      badge: '手慢无',
      status: 'active',
      mine: false,
      art: 'lamp',
      artCode: 'LIGHT / 04',
      tone: 'peach',
      marketBand: [18, 45],
      seller: {
        name: '苏晓',
        initial: '晓',
        tone: 'rose',
        tag: '同栋可送',
        joined: '2024 年加入'
      }
    },
    {
      id: 'p1005',
      title: 'Marshall Emberton 蓝牙音箱',
      category: 'digital',
      price: 480,
      originalPrice: 1299,
      condition: '九成新',
      description:
        '音质很棒，低音结实，外观没有磕碰。原装充电线还在，包装盒也在。想换更大的音箱所以出掉，可以在操场边试听，满意再带走。',
      location: '西区操场',
      distance: '0.8km',
      createdAt: now - 5 * HOUR,
      views: 284,
      wants: 39,
      tags: ['可试听', '带原包装', '正品'],
      highlights: ['无磕碰', '原装充电线', '包装盒齐全'],
      badge: '',
      status: 'active',
      mine: false,
      art: 'speaker',
      artCode: 'MARSHALL / 05',
      tone: 'lilac',
      marketBand: [400, 650],
      seller: {
        name: '陆野',
        initial: '野',
        tone: 'lilac',
        tag: '音乐社成员',
        joined: '2022 年加入'
      }
    },
    {
      id: 'p1006',
      title: '23 寸尤克里里 附琴包和教程',
      category: 'other',
      price: 150,
      originalPrice: 399,
      condition: '八成新',
      description:
        '大一社团招新时买的，后来一直放在宿舍。琴弦刚换过，音准没问题，新手入门完全够用。琴包、背带、拨片和一本入门教程一起送。',
      location: '大学生活动中心',
      distance: '0.5km',
      createdAt: now - 9 * HOUR,
      views: 167,
      wants: 28,
      tags: ['送配件', '刚换琴弦', '新手友好'],
      highlights: ['琴弦刚换', '附琴包背带', '送入门教程'],
      badge: '',
      status: 'active',
      mine: false,
      art: 'ukulele',
      artCode: 'UKULELE / 06',
      tone: 'sand',
      marketBand: [100, 220],
      seller: {
        name: '许棠',
        initial: '棠',
        tone: 'sand',
        tag: '社团闲置',
        joined: '2024 年加入'
      }
    },
    {
      id: 'p1007',
      title: '北面三合一冲锋衣 男款 L',
      category: 'fashion',
      price: 280,
      originalPrice: 1299,
      condition: '九成新',
      description:
        '专柜入的，只穿过几次，没有污渍和破损。内胆可以拆，春秋冬都能穿。尺码偏大，175 左右的同学穿比较合适，建议先试穿再决定。',
      location: '南门快递站',
      distance: '1.1km',
      createdAt: now - 1 * DAY,
      views: 201,
      wants: 22,
      tags: ['正品', '可试穿', '三合一'],
      highlights: ['内胆可拆', '无污渍破损', '专柜购入'],
      badge: '',
      status: 'active',
      mine: false,
      art: 'jacket',
      artCode: 'THE NORTH FACE / 07',
      tone: 'moss',
      marketBand: [220, 420],
      seller: {
        name: '江迟',
        initial: '迟',
        tone: 'moss',
        tag: '实名认证',
        joined: '2023 年加入'
      }
    },
    {
      id: 'p1008',
      title: '尤尼克斯羽毛球拍一对 送球',
      category: 'sports',
      price: 60,
      originalPrice: 240,
      condition: '八成新',
      description:
        '体育课买的对拍，打过五六次。拍线完好，手柄有一点使用痕迹。附送三只训练球和拍套，适合平时约球，可以到体育馆试手感。',
      location: '体育馆北门',
      distance: '0.4km',
      createdAt: now - 1 * DAY - 4 * HOUR,
      views: 143,
      wants: 19,
      tags: ['送羽毛球', '一对', '可试打'],
      highlights: ['拍线完好', '附三只球', '含拍套'],
      badge: '',
      status: 'active',
      mine: false,
      art: 'racket',
      artCode: 'YONEX / 08',
      tone: 'sky',
      marketBand: [40, 100],
      seller: {
        name: '顾然',
        initial: '然',
        tone: 'sky',
        tag: '体育馆常客',
        joined: '2023 年加入'
      }
    },
    {
      id: 'p1009',
      title: 'iPad 9 64G 深空灰 + 一代笔',
      category: 'digital',
      price: 1450,
      originalPrice: 2499,
      condition: '九成新',
      description:
        '自用学习平板，屏幕没有划痕，一直贴膜带壳。电池健康，看网课和记笔记都很流畅。配一支一代 Apple Pencil，可以当面试用。',
      location: '一食堂二楼',
      distance: '0.3km',
      createdAt: now - 2 * DAY,
      views: 512,
      wants: 71,
      tags: ['含手写笔', '可验机', '带保护壳'],
      highlights: ['屏幕无划痕', '电池健康', '含一代 Pencil'],
      badge: '人气好物',
      status: 'active',
      mine: false,
      art: 'tablet',
      artCode: 'IPAD / 09',
      tone: 'sky',
      marketBand: [1250, 1700],
      seller: {
        name: '沈知',
        initial: '知',
        tone: 'sky',
        tag: '数码爱好者',
        joined: '2022 年加入'
      }
    },
    {
      id: 'p1010',
      title: '宿舍折叠小桌板 原木色',
      category: 'dorm',
      price: 45,
      originalPrice: 89,
      condition: '八成新',
      description:
        '床上书桌，桌面很稳，可以放电脑和书。桌腿可折叠，不占地方。因为换了上铺床架用不上，低价出给需要的同学，六号宿舍楼下自提。',
      location: '六号宿舍楼下',
      distance: '就在附近',
      createdAt: now - 30 * MIN,
      views: 31,
      wants: 4,
      tags: ['可折叠', '原木色', '自提'],
      highlights: ['桌面稳固', '桌腿可折叠', '上铺适用'],
      badge: '刚刚发布',
      status: 'active',
      mine: true,
      art: 'desk',
      artCode: 'DESK / 10',
      tone: 'sand',
      marketBand: [30, 60],
      seller: {
        name: '阿禾',
        initial: '禾',
        tone: 'mint',
        tag: '刚刚加入',
        joined: '2024 年加入'
      }
    }
  ];

  const chats = [
    {
      id: 'c_p1001',
      productId: 'p1001',
      peerName: '林小满',
      peerInitial: '满',
      peerTone: 'peach',
      unread: 1,
      dealAgent: true,
      updatedAt: now - 6 * MIN,
      messages: [
        {
          id: 'm1',
          from: 'me',
          text: '同学你好，拍立得还在吗？',
          at: now - 54 * MIN
        },
        {
          id: 'm2',
          from: 'peer',
          text: '在的～机器功能都正常，附一张相纸。你什么时候方便看呀？',
          at: now - 50 * MIN
        },
        {
          id: 'm3',
          from: 'me',
          text: '明天下午可以吗？我在三食堂附近。',
          at: now - 20 * MIN
        },
        {
          id: 'm4',
          from: 'peer',
          text: '可以呀，明天下午四点三食堂门口见？',
          at: now - 6 * MIN
        }
      ]
    },
    {
      id: 'c_p1002',
      productId: 'p1002',
      peerName: '周予安',
      peerInitial: '予',
      peerTone: 'sky',
      unread: 0,
      dealAgent: true,
      updatedAt: now - 2 * HOUR,
      messages: [
        {
          id: 'm5',
          from: 'me',
          text: '在的，书页完整吗？',
          at: now - 2 * HOUR - 12 * MIN
        },
        {
          id: 'm6',
          from: 'peer',
          text: '完整的，笔记都取下来了，可以带到图书馆门口给你看。',
          at: now - 2 * HOUR
        }
      ]
    }
  ];

  const reviews = [
    {
      id: 'r1',
      title: '全新 iPhone 15 Pro 256G',
      price: 999,
      seller: '匿名用户',
      reason: '价格显著低于市场价，描述中包含站外联系方式',
      severity: 'high',
      status: 'pending',
      source: '发布预检'
    },
    {
      id: 'r2',
      title: '高等数学 同济第七版',
      price: 18,
      seller: '周予安',
      reason: '图片与标题疑似重复发布 3 次',
      severity: 'medium',
      status: 'pending',
      source: '重复发布检测'
    }
  ];

  const profile = {
    name: '阿禾',
    initial: '禾',
    tone: 'mint',
    school: '南京大学 · 仙林校区',
    major: '新闻传播学院 · 2023 级',
    credit: '信用极好',
    joined: '2024 年 9 月加入',
    bio: '认真生活，也认真处理每一件闲置。'
  };

  QH.data = {
    categories: categories,
    categoryNames: categoryNames,
    categoryIcons: categoryIcons,
    categoryChecklists: categoryChecklists,
    products: products,
    chats: chats,
    reviews: reviews,
    profile: profile,
    hotKeywords: ['拍立得', '通勤自行车', '考研书', '宿舍台灯', '羽毛球拍'],
    agentMeta: [
      {
        id: 'supply',
        index: '01',
        name: '供给 Agent',
        en: 'SUPPLY',
        icon: 'wand',
        tone: 'sand',
        tagline: '把一个模糊的上架意图，推进成可发布的好商品。',
        description:
          '它会观察图片和草稿、规划缺失字段、调用定价与内容检查工具，并直接填写草稿。发布权始终交还给卖家。',
        tools: ['视觉识别', '价格知识库', '文案生成', '上架预检'],
        autonomy: 'L2 · 可填写草稿',
        metric: '发布质量'
      },
      {
        id: 'demand',
        index: '02',
        name: '需求 Agent',
        en: 'DEMAND',
        icon: 'compass',
        tone: 'sky',
        tagline: '不只返回结果，而是替你持续完成一次找货任务。',
        description:
          '解析预算、场景和属性，执行混合检索；没有结果时会放宽条件，也可以保存为长期找货任务，等待新商品出现。',
        tools: ['意图解析', '混合检索', '相似商品', '上新监听'],
        autonomy: 'L2 · 可创建任务',
        metric: '搜索成功率'
      },
      {
        id: 'deal',
        index: '03',
        name: '成交 Agent',
        en: 'DEAL',
        icon: 'chat',
        tone: 'mint',
        tagline: '让对话从「还在吗」推进到一次确定的面交。',
        description:
          '基于商品事实回答高频问题，记录卖家底线，处理预约与议价，并在风险出现时立即转人工。',
        tools: ['商品事实库', '议价策略', '状态机', '人工接管'],
        autonomy: 'L1 · 托管需授权',
        metric: '响应与成交'
      },
      {
        id: 'trust',
        index: '04',
        name: '信任 Agent',
        en: 'TRUST',
        icon: 'shield',
        tone: 'lilac',
        tagline: '把「有点担心」变成一份有证据的交易简报。',
        description:
          '围绕具体商品调查价格、图文一致性、卖家履约和风险信号，生成估价、验货清单与需要人工复核的工单。',
        tools: ['行情检索', '风险规则', '验货清单', '人工复核'],
        autonomy: 'L1 · 建议与标记',
        metric: '交易信任'
      },
      {
        id: 'ops',
        index: '05',
        name: '治理 Agent',
        en: 'OPS',
        icon: 'scan',
        tone: 'rose',
        tagline: '让每一条供给保持真实、合规，并且足够新鲜。',
        description:
          '在发布前审核图文，在发布后巡检重复、失效和过期商品，自动处理低风险动作，把高风险内容交给人工。',
        tools: ['图文审核', '重复检测', '生命周期', '举报分诊'],
        autonomy: 'L2 · 可执行可逆动作',
        metric: '供给健康度'
      }
    ]
  };
})();
