# 青禾集 · 校园闲置交易平台

> 一个由五个智能体协作驱动的校园闲置交易平台 —— 从开发到上线与 CI/CD 全流程交付。

## 🔗 访问信息

> ⚠️ 以下地址请在完成部署后由提交者填写真实值（不要留示意图或假地址）。

- **系统线上地址**：`https://<你的阿里云ECS公网IP或域名>` （待填）
- **Git 仓库地址**：`https://github.com/Lopes108/qingheji`
- **健康检查**：`https://<线上地址>/health`
- **演示账号**：`demo` / `demo1234`（买家账号，可下单/收藏；另有 `admin` / `admin1234`）
- **种子商品归属**：全部种子商品归 `seed_user` 所有，`demo` 尝试改删会返回 403，用于演示数据隔离

## 一句话定位

为高校校内师生提供一个带"五个智能体"辅助的校园闲置交易平台，解决发布难、找不到、不敢买、管不住四大痛点。

## 核心功能

| 功能 | 说明 |
| --- | --- |
| 账号注册 / 登录 | 用户名密码注册登录，HMAC 签名 token 鉴权 |
| 商品发布与增删改查 | 分类、价格、成色、图片，本人可改可删，按 owner 数据隔离 |
| 搜索筛选与下单流转 | 关键词搜索、分类/价格排序，下单 → 预订 → 完成，商品自动归档 |
| 收藏与消息 | 收藏商品、买卖会话、未读角标与通知中心 |
| **五个智能体工作台（亮点）** | 供给 / 需求 / 成交 / 信任 / 治理五个 Agent 协同，感知→规划→调用工具→行动→反思，行动轨迹可审计 |

## 技术栈

- **前端**：原生 HTML5 / CSS3 / JavaScript（ES6+），无构建步骤
- **后端**：Node.js 内置 `http` + `node:sqlite`，零第三方依赖
- **数据库**：SQLite（WAL 模式，文件持久化）
- **鉴权**：scrypt 密码哈希 + HMAC-SHA256 签名 token
- **测试**：Node 内置 `node:test` + `assert`（5 条）
- **CI/CD**：GitHub Actions（lint → test → build/check → 部署）
- **部署**：阿里云 ECS（Node 22 + Nginx 反向代理 + HTTPS）

> 零第三方依赖是刻意设计：本地和 CI 都不需要 `npm install`，不会因网络问题失败。

## 本地启动

要求 Node.js ≥ 22.5（因使用 `node:sqlite`）。

```bash
cd server
npm start
# 打开 http://127.0.0.1:4188/
```

健康检查：

```bash
curl http://127.0.0.1:4188/health
# {"status":"ok","service":"qingheji-api","users":2,"products":8,"orders":0}
```

首次启动会自动初始化种子数据（2 个用户 + 8 件商品），数据保存在 `server/data/qingheji.db`。

## 运行测试

```bash
cd server
npm test       # 5 条自动化测试
npm run lint   # 语法检查
```

## 目录结构

```
qingheji-repo/
├─ website/                 # 前端（原生静态站点）
│  ├─ index.html
│  ├─ css/styles.css
│  ├─ js/                   # data/art/store/agents/ui/views/app + auth(账号同步层)
│  └─ assets/
├─ server/                  # 后端（零第三方依赖）
│  ├─ index.js              # HTTP 服务与路由
│  ├─ db.js                 # SQLite 数据层与种子数据
│  ├─ test/api.test.js      # 5 条自动化测试
│  ├─ scripts/lint.js       # 零依赖 lint
│  └─ data/                 # SQLite 数据库（.gitignore 已排除）
├─ .github/workflows/ci.yml # GitHub Actions 流水线
├─ spec.md                  # 需求规格
├─ AI_LOG.md                # Vibe Coding 过程记录
├─ .env.example             # 环境变量示例
└─ README.md
```

## 部署到阿里云 ECS

1. 准备一台安装 Node.js 22 的 ECS，安全组放行 80/443。
2. 拉取代码：`git clone https://github.com/Lopes108/qingheji.git && cd qingheji`
3. 配置环境变量：`cp .env.example .env`，修改 `JWT_SECRET` 为随机串，`HOST=0.0.0.0`。
4. 启动服务（推荐用 pm2 或 systemd 守护）：
   ```bash
   cd server && node --no-warnings index.js
   ```
5. Nginx 反向代理 + Let's Encrypt 证书，配置 HTTPS（见下方示例）。
6. 验证：`curl https://<域名>/health` 返回 `status:ok`。

### Nginx 反向代理示例

```nginx
server {
    listen 443 ssl;
    server_name your.domain.com;
    ssl_certificate     /etc/letsencrypt/live/your.domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your.domain.com/privkey.pem;
    location / {
        proxy_pass http://127.0.0.1:4188;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## CI/CD 说明

`.github/workflows/ci.yml` 定义流水线：

- **触发**：push 到任意分支、PR 到 main、手动触发
- **阶段**：检出代码 → 语法检查（lint）→ 自动化测试（test）→ 构建校验（build）→ 部署（仅 main 分支且前面全部通过）
- **失败阻断**：任一阶段失败，后续阶段与部署都不会执行
- **部署**：main 分支通过后在 ECS 上拉取最新代码并重启服务（通过 SSH，密钥存 GitHub Secrets）

所需 GitHub Secrets：`SSH_HOST`、`SSH_USER`、`SSH_KEY`、`DEPLOY_PATH`。未配置时部署阶段会安全跳过，CI 仍能完成检查。

## 安全与运维

- 密钥、数据库口令不进仓库，示例见 `.env.example`；JWT_SECRET 部署时必须替换
- 密码用 scrypt + 随机盐哈希，绝不存明文
- 商品写操作按 `owner_id` 校验，防止越权
- 统一 404/500 JSON 错误响应
- `/health` 提供可用性检查，返回各表计数
- 回滚方式：Git 回退到上一版本 tag 后重启服务；数据库文件定期备份

## 数据与演示

所有商品、人物、对话均为虚构，仅用于课程演示。种子数据见 `server/db.js` 的 `SEED_PRODUCTS`。前端"我的"页面可一键重置演示数据。
