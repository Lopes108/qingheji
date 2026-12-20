# 青禾集 · 需求规格说明书（spec.md）

> 版本 v1.0 ｜ 最后更新 2026-12-20
> 本文件是 Vibe Coding 开发的起点：先定规格，再用 AI 编程工具分步实现。

## 1. 产品定位

**一句话定位**：为高校校内师生提供一个带"五个智能体"辅助的校园闲置交易平台，让好物在校园里再遇见一次。

- **目标用户**：本校有闲置物品要转手、或想低价淘到靠谱好物的在校学生。
- **核心痛点**：
  1. 发布难——卖家填信息门槛高，描述/定价/地点靠自己硬凑；
  2. 找不到——买家只会用关键词硬搜，说不清"500 元以内的拍立得"；
  3. 不敢买——缺价格与信任参考，怕买贵、怕踩坑；
  4. 管不住——重复、过期、违规信息靠人工巡检，管不过来。
- **选题方向**：校园服务（二手闲置）。

## 2. 核心功能与亮点

| 序号 | 功能名称 | 类型 | 说明 |
| --- | --- | --- | --- |
| F1 | 账号注册 / 登录 | 核心 | 用户名密码注册登录，HMAC 签名 token 鉴权，区分用户身份 |
| F2 | 商品发布与增删改查 | 核心 | 卖家发布商品，支持分类、价格、成色、图片；本人可改可删 |
| F3 | 搜索筛选与下单流转 | 核心 | 关键词搜索、分类/价格排序；买家下单 → 预订 → 完成，商品自动归档 |
| F4 | 收藏与消息 | 核心 | 收藏商品、卖家/买家会话、未读角标 |
| F5 | 五个智能体工作台 | 亮点 | 供给/需求/成交/信任/治理五个 Agent 协同，感知→规划→调用工具→行动→反思，可审计行动轨迹 |

## 3. 数据模型

### 3.1 users（用户）
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 自增主键 |
| username | TEXT UNIQUE | 用户名，3–20 位字母数字下划线 |
| password_hash | TEXT | scrypt 哈希，绝不存明文 |
| salt | TEXT | 随机盐 |
| role | TEXT | user / admin |
| created_at | TEXT | ISO 时间 |

### 3.2 products（商品）
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | TEXT PK | 商品 id |
| owner_id | INTEGER FK | 发布者，用于数据隔离 |
| title / category / price | TEXT/TEXT/REAL | 标题、分类、价格 |
| condition / description / location | TEXT | 成色、描述、面交地点 |
| status | TEXT | active / reserved / sold |
| payload | TEXT | 完整商品 JSON（含前端展示字段） |
| created_at | TEXT | ISO 时间 |

### 3.3 orders（订单）
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | TEXT PK | 订单 id |
| buyer_id | INTEGER FK | 买家 |
| product_id | TEXT FK | 关联商品 |
| status | TEXT | reserved / completed / cancelled |
| created_at / updated_at | TEXT | 时间戳 |

### 3.4 favorites（收藏）
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| user_id | INTEGER FK | 用户 |
| product_id | TEXT FK | 商品 |
| created_at | TEXT | 收藏时间，主键 (user_id, product_id) |

## 4. 接口契约（HTTP）

| 方法 | 路径 | 鉴权 | 说明 | 成功 | 失败 |
| --- | --- | --- | --- | --- | --- |
| GET | `/health` | 否 | 健康检查 | 200 `{status:"ok", ...统计}` | — |
| POST | `/api/auth/register` | 否 | 注册 | 201 `{token,user}` | 400 |
| POST | `/api/auth/login` | 否 | 登录 | 200 `{token,user}` | 401 |
| GET | `/api/auth/me` | 是 | 当前用户 | 200 `{user}` | 401 |
| GET | `/api/products?category=&q=&sort=` | 否 | 商品列表/筛选 | 200 `{products,count}` | — |
| GET | `/api/products/:id` | 否 | 商品详情 | 200 `{product}` | 404 |
| POST | `/api/products` | 是 | 发布商品 | 201 `{product}` | 400/401 |
| PATCH | `/api/products/:id` | 是(本人) | 修改商品 | 200 `{product}` | 403/404 |
| DELETE | `/api/products/:id` | 是(本人) | 删除商品 | 200 `{ok}` | 403/404 |
| GET | `/api/orders` | 是 | 我的订单 | 200 `{orders}` | 401 |
| POST | `/api/orders` | 是 | 下单 | 201 `{order,existed}` | 401/404/409 |
| POST | `/api/orders/:id/complete` | 是(本人) | 完成订单 | 200 `{order}` | 403/404 |
| GET | `/api/favorites` | 是 | 我的收藏 | 200 `{favorites}` | 401 |
| POST | `/api/favorites/:id` | 是 | 切换收藏 | 200 `{favorited}` | 401/404 |

统一错误格式：`{ ok:false, error:<code>, message:<说明> }`；统一成功格式含 `ok:true`。

## 5. 验收标准

- `/health` 返回 200 且 `status:ok`；
- 注册登录后可用 token 访问受保护接口，未登录返回 401；
- 商品列表支持分类、关键词、价格排序；非本人修改/删除返回 403；
- 下单后商品状态变 reserved，完成后变 sold，且只影响本人订单；
- 收藏可增删，按用户隔离；
- 至少 5 条自动化测试全部通过，并接入 CI；
- 数据库持久化：服务重启后商品/订单/用户数据仍在。

## 6. 可验证小任务清单（≥6）

| # | 小任务 | 验收标准 | 完成情况 |
| --- | --- | --- | --- |
| 1 | 搭建零依赖 Node 服务与 `/health` | curl 返回 status:ok | ✅ |
| 2 | SQLite 建表 + 种子数据 | 启动后 2 用户 8 商品 | ✅ |
| 3 | 注册/登录/HMAC token 鉴权 | 登录拿 token，/me 校验通过 | ✅ |
| 4 | 商品 CRUD + 按 owner 隔离 | 他人改商品被 403 拒绝 | ✅ |
| 5 | 订单状态流转（reserved→sold） | 下单、完成接口测试通过 | ✅ |
| 6 | 收藏增删 + 用户隔离 | 收藏列表按用户返回 | ✅ |
| 7 | 前端接入账号栏与后端同步 | 登录后头像显示、操作写库 | ✅ |
| 8 | 自动化测试 + GitHub Actions | 5 条测试通过，CI 自动运行 | ✅ |

## 7. 技术栈

- 前端：原生 HTML5 / CSS3 / JavaScript（ES6+），无构建步骤
- 后端：Node.js 内置 `http` + `node:sqlite`（零第三方依赖）
- 数据库：SQLite（WAL 模式，文件持久化）
- 鉴权：scrypt 密码哈希 + HMAC-SHA256 签名 token
- 测试：Node 内置 `node:test` + `assert`
- CI/CD：GitHub Actions
- 部署：阿里云 ECS（或任意可运行 Node 22 的静态/云主机）
