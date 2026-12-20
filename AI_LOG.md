# AI_LOG.md · Vibe Coding 过程记录

> 记录 AI 编程工具的迭代过程、提示词、输出与我的处理，以及一次被测试捕获的"AI 翻车"。
> 本实训使用 AI 编程工具分步生成代码，所有关键改动均经过人工审阅与测试验证。

## 迭代总览

| 轮次 | 目标 | AI 产出 | 我的处理 |
| --- | --- | --- | --- |
| 第 1 轮 | 后端骨架 + 数据库 | 生成 Express + SQLite 方案 | **修改**：放弃 Express，改为零依赖原生 http + node:sqlite |
| 第 2 轮 | 商品 CRUD + 鉴权 | 生成路由与 token 校验 | **采纳为主，修改**：补上数据隔离（owner 校验） |
| 第 3 轮 | 自动化测试 | 生成 5 条 node:test 用例 | **采纳**，并修掉一个测试清理 bug（见翻车记录） |
| 第 4 轮 | 前端账号层 | 生成登录浮层与同步包装 | **修改**：改为非侵入式包装，不动原 5600 行业务代码 |

---

## 第 1 轮：后端技术选型

**提示词**
> 我要给一个校园闲置交易网站做后端，要求：前端 + 后端接口 + 持久化存储，密钥不进仓库。环境是 Windows，npm 网络不通。请给出一个零第三方依赖、能在 Node 22 上直接跑的方案，包含用户表、商品表、订单表、收藏表。

**AI 输出摘要**
AI 最初给出的是 Express + better-sqlite3 的标准方案，需要 `npm install`。

**我的处理：修改 + 放弃**
我识别出"npm 网络不通"这个硬约束——实测 `npm view express version` 报 ECONNRESET。于是放弃 Express 方案，改用 Node 内置的 `node:sqlite`（实测 `new DatabaseSync(':memory:')` 可用）与原生 `http` 模块。理由：零依赖意味着本地和 CI 都不会因装包失败，答辩现场更稳。这是本轮最重要的判断与修正。

---

## 第 2 轮：商品接口与鉴权

**提示词**
> 基于上面的零依赖方案，写商品 CRUD 接口，要求：登录用户才能发布/修改/删除商品，并且只能改自己的商品，未登录返回 401，越权返回 403。用 HMAC 签名做 token。

**AI 输出摘要**
AI 生成了 `/api/products` 系列路由和 token 签名校验，但初版 `updateProduct` 只按 id 查商品，没有校验 `owner_id`。

**我的处理：修改**
我补上了数据隔离逻辑：`updateProduct(id, ownerId, patch)` 与 `deleteProduct(id, ownerId)` 都先查 `owner_id`，不匹配返回 `forbidden`。这正是任务书要求的"基本权限控制与数据隔离"，AI 初版遗漏了，我人工补上并写了专门的越权测试（`其他用户不能修改商品`）。

---

## 第 3 轮：自动化测试 —— ⚠️ AI 翻车记录

**提示词**
> 用 node:test 写覆盖核心流程的自动化测试，健康检查、注册登录、商品 CRUD、订单流转，用临时数据库别污染真实数据。

**AI 输出摘要**
AI 生成了 5 条测试，逻辑正确，测试结尾用 `fs.rmSync(tmp, {recursive:true, force:true})` 清理临时目录。

**翻车现象（被测试捕获）**
首次运行 `npm test`，结果是 **5 条测试全部通过，但整个测试进程判定失败**（6 个条目里 1 个 hookFailed）：

```
not ok 6 - api.test.js
failureType: 'hookFailed'
error: "EBUSY: resource busy or locked, unlink '...\\test.db'"
```

**排查过程**
1. 看到 5 条业务测试全绿、只在 `test.after` 清理阶段报 EBUSY，判断不是业务逻辑问题；
2. 定位到 Windows 文件锁机制：SQLite 连接 `db` 在 `test.after` 执行时仍处于打开状态，占用了 `test.db`，导致 `rmSync` 无法删除；
3. 这是 AI 生成代码时的环境盲区——它按 Linux 习惯写清理逻辑，没考虑 Windows 的文件锁。

**解决方式（人工修正）**
在 `test.after` 中先关闭数据库连接，再删除临时目录：

```js
test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  store.db.close(); // Windows 上必须先关闭连接，否则 db 文件被锁无法删除
  fs.rmSync(tmp, { recursive: true, force: true });
});
```

重新运行后：**5 条测试全部通过，0 失败**。修复前后的输出截图见报告第 5 章。

**结论**
AI 能快速生成测试骨架，但跨平台边界（Windows 文件锁）需要人工判断。这也是"先测后改"的价值——测试真的抓到了问题，而不是走形式。

---

## 第 4 轮：前端接入后端

**提示词**
> 前端是一套 5600 行的原生 JS 原型，全部用 localStorage。在不改动原有业务代码的前提下，接入后端登录和商品同步，要求后端不可用时页面仍能工作。

**AI 输出摘要**
AI 提出直接修改 `store.js` 内部所有读写方法改为异步调用 API。

**我的处理：修改**
我否定了"内部全改异步"的方案——那会破坏 5600 行同步调用链，风险极高。改为新建一个独立的 `auth.js` 作为非侵入式包装层：
- 提供登录/注册浮层与 token 管理；
- 用"包装器"模式覆盖 `store.addProduct/createOrder/completeOrder/toggleFavorite`，在保留原同步行为的同时异步同步到后端；
- 后端不可用时 `catch` 静默降级，页面照常工作。

这样既满足"演示账号登录、数据隔离、持久化"的硬要求，又零风险保护了原有原型。

---

## 提示词使用原则（我的总结）

1. 给**明确约束**（零依赖、Windows、网络不通）比给宽泛需求更有效；
2. AI 输出必须**人工审阅**，尤其是权限、跨平台这类容易被忽略的边界；
3. **测试是照妖镜**——第 3 轮的翻车就是靠测试发现的，不是靠肉眼；
4. 面对大规模既有代码，优先**外围包装**而非内部重写。
