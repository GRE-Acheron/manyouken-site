<div align="center">

部署、发布及回退前请阅读[发布与恢复说明](docs/publish-recovery.md)。新建空库前用 `pnpm run seed:build` 生成当前初始化文件。


# 万葉軒 <sub>MANYOKEN</sub>

**ワンタン麺 & 香港飲茶 Dining**

东京 · 日本桥人形町 —— 一间把香港点心与云吞面做成日常的店

*一食入魂の真心を込めて、幸せと満足を届ける。*

[🌐 访问官网](https://manyouken-site.zmy2118673613.workers.dev/ja/) · [🈯 简体中文](https://manyouken-site.zmy2118673613.workers.dev/zh-cn/) · [📋 管理后台](https://manyouken-site.zmy2118673613.workers.dev/admin/)

![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![Cloudflare D1](https://img.shields.io/badge/Cloudflare-D1-F38020?logo=cloudflare&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![i18n](https://img.shields.io/badge/i18n-9%20languages-8FB339)

</div>

![万葉軒官网首页](docs/readme/home-desktop.png)

---

## 这是什么

**万葉軒（MANYOKEN）** 的官方网站与内容管理系统——一套让「小店」也能拥有完整线上门面的方案：

- **顾客端**：九种语言的新中式官网。在手机上就能看菜名、照片、价格、材料与过敏原，按口味筛选菜品，找到店铺路线，扫一眼就知道今天想吃什么。
- **店主端**：一个长在同一个域名下的管理后台（`/admin/`）。手机上改菜名、调价格、标「本日完売」、换照片、改营业时间、发通知——点一下「发布」，一两分钟后九种语言的官网一起更新。
- **不需要**：程序员在场、WordPress 插件、服务器运维、月付 SaaS 订阅。

整套系统运行在 **Cloudflare Workers** 上（静态前台 + API + 数据库），由 **GitHub Actions** 自动构建部署，每月基础设施成本 ≈ 0。

---

## 在线地址

| 入口 | 地址 | 备注 |
| --- | --- | --- |
| 🇯🇵 日本語 | [`/ja/`](https://manyouken-site.zmy2118673613.workers.dev/ja/) | 默认语言 |
| 🇨🇳 简体中文 | [`/zh-cn/`](https://manyouken-site.zmy2118673613.workers.dev/zh-cn/) | |
| 🇹🇼 繁體中文 | [`/zh-tw/`](https://manyouken-site.zmy2118673613.workers.dev/zh-tw/) | |
| 🇬🇧 English | [`/en/`](https://manyouken-site.zmy2118673613.workers.dev/en/) | |
| 🇰🇷 한국어 | [`/ko/`](https://manyouken-site.zmy2118673613.workers.dev/ko/) | |
| 🇩🇪 Deutsch | [`/de/`](https://manyouken-site.zmy2118673613.workers.dev/de/) | |
| 🇫🇷 Français | [`/fr/`](https://manyouken-site.zmy2118673613.workers.dev/fr/) | |
| 🇪🇸 Español | [`/es/`](https://manyouken-site.zmy2118673613.workers.dev/es/) | |
| 🇷🇺 Русский | [`/ru/`](https://manyouken-site.zmy2118673613.workers.dev/ru/) | |
| 🔐 管理后台 | [`/admin/`](https://manyouken-site.zmy2118673613.workers.dev/admin/) | 口令登录，分店长 / 店员两种角色 |

> 当前为 Cloudflare 临时域名；正式域名到位后替换，旧地址做 301。`legacyDomains` 已预留。

---

## 设计语言：新中式 × 和纸雅韵

取自品牌卡片的视觉基因，重建了整套设计系统：

| Token | 色值 | 用途 |
| --- | --- | --- |
| 和纸白 | `#F7F5F0` → `#F3EFEA` | 全局底色，叠加细腻纸纤维噪点 |
| 书法炭黑 | `#1C1C1B` | 标题、菜名、价格 |
| 次级墨灰 | `#575550` / `#8C8881` | 正文 / 辅助说明 |
| 嫩茶芽绿 | `#8FB339` / `#7DA32E` | 仅作点缀：徽标、激活态、重点标签 |
| 茶褐 | `#7C5E3F` → `#573F2A` | 主按钮、交互强调 |
| 朱砂（售罄） | `#B84A39` | `本日完売` / `売り切れ` 印章 |
| 秋香金（时段外） | `#9E7B3B` | `提供時間外` 等限定时段标签 |

- **书法主标**：从名片原稿抠取的「万葉軒」墨迹字标（`public/brand/wordmark-vertical.png`），首屏竖排呈现 + 竖排小字副标。
- **等高线山水**：`ContourField.astro` 以参数化山形绘制的淡墨排线，作为首屏、板块过渡与页脚的背景；颜色、密度、山形均可调。
- **字体**：标题 / 菜名 Shippori Mincho、Noto Serif JP；正文与数字 Noto Sans JP / Inter。
- **零开场动画**：打开即见首屏；动效只保留滚动淡入与克制的 hover 过渡。
- **全站响应式**：桌面左侧栏（可收起）/ 移动端抽屉导航，触控目标、字号、留白单独调校。

---

## 功能一览

### 前台（9 语言全覆盖）

- **菜单体系**：8 大分类、20 个子分类、144 道菜品与饮品（2026-12 时点）
  - ランチセット · 飲茶宴 · 麺・粥・飯 · 点心 · 逸品料理 · デザート · ドリンク · コース
  - 分类 → 子分类 → 菜品卡片 → 详情弹窗（大图、说明、材料、过敏原、价格、状态）
- **菜品状态**：在售不显示；**售罄**（朱砂印章）、**时段外**（秋香金，支持「午市のみ」「夕食のみ」等自然表达）
- **按喜好筛选**（`MenuFilter.astro`）：从右下角「食べ方で探す」打开抽屉，按温度、菜型、辣度、出品时间、**过敏原排除** 实时过滤当前分类——选择「不要虾 / 不要猪肉」只留下能放心吃的菜。
- **运行时内容同步**（`MenuLive.astro`）：后台发布后，已打开的页面也会在约 1 分钟内用最新价格 / 状态覆盖静态内容，不必等重新构建。
- **多语言**：自动识别浏览器语言 → 手动切换（右上角）→ `localStorage` 记住；`zh-CN` / `zh-TW` 大小写自动归一；文案回退顺序 `当前语言 → zh-cn → zh-tw → ja → en`。
- **店铺信息**：地址、交通、营业时间与 L.O.、定休日、座席构成（吧台 6 · 桌席 6 · V 区 8/12 · 叶区 14，约 34 席）、全席禁烟 + 后门吸烟处、无现金支付、服务标签（按后台开关显示）。
- **SEO 基础设施**：多语言 `hreflang`、canonical、Open Graph、Restaurant JSON-LD、`robots.txt`、构建期 sitemap 预留（填写正式域名后启用）。
- **无障碍**：跳过导航、语义化结构、`prefers-reduced-motion`、键盘可达的弹窗与筛选抽屉。

### 后台（原生 JS SPA · 手机优先）

| 模块 | 能做什么 |
| --- | --- |
| 🍜 **菜品** | 搜索 / 分类筛选；新增、编辑、删除（两步确认）；价格、原价、份数、排序、显隐、状态；9 语言名称 / 说明 / 材料；标签；**一菜一图**——上传自动压缩并替换旧图，可预览、可删除；无图菜品自动用品牌字标占位 |
| 🏪 **店铺** | 店名、地址、电话、平日 / 假日营业时间与 L.O.、地图、食べログ、预约、Instagram 链接 |
| 🎁 **服务** | 纸围裙、儿童餐具、吧台一人、无现金支付、禁烟+吸烟区、行李篮、白胡椒/生姜丝等逐项开关 |
| ✍️ **文案** | 九语言 key-value 逐条编辑，改变全站标题、按钮、说明 |
| 🗓️ **日历** | 月视图事件：一次性 / 每天 / 每周 / 每月重复；常用模板（备料、进货、大扫除） |
| ✅ **日程审计** | 开店前 10 项、营业中、闭店前 7 项清单；每天自动归零重新开始，店员只可勾选、店长可增删 |
| 📱 **二维码** | 输入网址即生成 **5 / 10 / 15 / 20 cm · 300 dpi** 的 PNG（已留 4 模块静区），直接送印，不用二次排版 |
| 🚀 **发布** | 一键把后台草稿写回 `src/data/*.json` + `src/i18n/*.json` → GitHub commit → Actions 重建 → `wrangler deploy`；显示线上版本 / 最近发布 SHA，绿灯亮起才算上线 |
| 🧾 **资产台账 / 店长指南** | `/assets/` 仓库图片清单；`/guide/` 店长使用指南（登录后可见） |

- 角色：**店长**（全部权限）/ **店员**（可编辑菜品，不能发布、改设置或看工资）
- 所有改动写入 `revisions` 表可追溯；已发布菜品删除为「待发布删除」，发布后才从前台消失
- 原生 `window.confirm` 被 WebView 屏蔽 → 删除改为页面内二次确认；不使用任何前端框架、无构建步骤，后台资源直接随 Worker 发布

### 翻译体系

| 语言 | 状态 |
| --- | --- |
| 日本語 · 简体中文 · 繁體中文 · English · Русский | 完整 |
| 한국어 · Deutsch · Français · Español | 全量覆盖；菜名 / 说明 / 材料 / 过敏原 / 状态标签均已翻译 |

- 中文菜名保留店铺既定译名，机器翻译不会覆盖；其他语言**以日语为基准**统一校对。
- 高知名度食物（例：小籠包 → *Xiaolongbao*）采用音译；中低知名度菜品在说明里补充「是什么」（例：莲叶粽 = 鸡肉糯米团子），日 / 中页面不啰嗦，印欧语系与韩语按需加注。
- 「国産」在英、德、法、西、俄语的菜名中均直接写明日本产地（Japanese / japanischer / japonais / japonés / японская），不让读者误以为是本地食材；菜品名称与说明以日语原文为基准逐条校对，不用机翻结果覆盖既定译名。
- 后台内置「机翻日语 → 目标语言」快捷按钮（Workers AI 兜底），结果人工可改。

---

## 界面预览

| 前台 · 首页 | 前台 · 菜单（分类 + 菜品卡） |
| --- | --- |
| ![首页](docs/readme/home-desktop.png) | ![菜单](docs/readme/menu.png) |
| **按喜好筛选（过敏原排除）** | **店铺信息** |
| ![筛选](docs/readme/filter.png) | ![店铺](docs/readme/store.png) |
| **管理后台 · 菜品列表** | **管理后台 · 菜品编辑** |
| ![后台列表](docs/readme/admin-list.png) | ![后台编辑](docs/readme/admin-editor.png) |

<p align="center">
  <img src="docs/readme/home-mobile.png" width="260" alt="移动端首页" />
  <br />
  <sub>移动端首页 · 侧栏收起 / 触控优化 / 自动语言切换</sub>
</p>

---

## 架构

```mermaid
flowchart LR
    subgraph 顾客端
      V[访客 · 手机扫码] --> FE[Astro 静态前台<br/>9 语言 · 组件零框架]
    end

    subgraph 店主端
      A[店长 / 店员<br/>手机浏览器 / 添加到主屏幕] --> AD[Admin SPA<br/>/admin/]
    end

    subgraph Cloudflare Workers
      W[Worker · worker/index.ts<br/>静态资源 + API]
      D[(D1 · SQLite<br/>30 张表)]
    end

    GH[GitHub 仓库 main]
    CI[GitHub Actions<br/>validate → build → deploy]

    FE <-->|MenuLive / MenuFilter<br/>/api/public/menu · /api/public/tags| W
    AD <-->|Cookie 会话 API| W
    W <-->|读写草稿 / 设置 / 标签| D
    AD -->|点「发布」| W
    W -->|GitHub API commit<br/>src/data + src/i18n| GH
    GH --> CI
    CI -->|wrangler deploy| W
    W -->|静态资源 ASSETS| FE
```

### 数据流：一次「改价」发生了什么

1. 店员在后台改价 → `PATCH /api/dishes/:id` 写入 **D1 `dishes_draft`**（草稿，前台无变化）。
2. 店长点「发布」→ `POST /api/publish`：把 D1 中的菜品、分类、标签、店铺、服务、文案归一化后写回受版本管理的 `src/data/*.json` 与 `src/i18n/*.json` → 通过 GitHub Git Data API 生成一次 commit 推到 `main`。
3. GitHub Actions 触发：`validate-data` → `astro build`（+ 拷贝后台 + 写 build-meta）→ `wrangler deploy`。
4. 新版本上线（约 1–3 分钟）。**无需重新构建就能生效的**：价格、名称、状态、图片、标签——`MenuLive` 直接从 `/api/public/menu` 取运行数据覆盖页面。
5. 已打开的旧页面在下一次加载时即更新；公开 API 缓存 60 秒。

> 这一设计把「改内容」和「改代码」解耦：店主永远不需要碰 Git，但每一次内容变更都有 commit、有版本、可回滚。

### 技术栈

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 前台 | **Astro 7**（`output: static`，`trailingSlash: always`） | 构建期生成 100+ 页面；零客户端框架，交互用原生 JS / CSS |
| 样式 | 原生 CSS + 设计 token | `tokens.css` / `base.css` / `rail.css`，无 Tailwind |
| 后台 | 原生 JS SPA（`admin/`） | 单页多 Tab，无构建、无依赖；由 Worker 托管，可「添加到主屏幕」 |
| API / 运行时 | **Cloudflare Workers**（TypeScript，`worker/index.ts`） | 鉴权会话、菜品 / 标签 / 设置 / 发布 / 二维码 / 翻译 / 店务工具 |
| 数据库 | **Cloudflare D1**（SQLite，绑定 `DB`） | `schema.sql` 30 张表；`seed.sql` 初始化内容 |
| AI | Workers AI（`env.AI`） | 仅用于可选的机翻兜底 |
| 存储 | GitHub 仓库 `public/images/dish/` | 上传压缩为 1600px JPEG → commit；访问 404 时 Worker 回源 raw.githubusercontent.com |
| CI/CD | GitHub Actions + Wrangler | 推送 `main` 自动校验、构建与部署；未配置密钥时安静跳过 |
| 质量保障 | `validate-data.mjs` · `puppeteer-core` 截图回归 | 数据一致性校验 + 无头浏览器页面报错 / 横向溢出巡检 |

---

## 目录结构

```text
manyouken-site/
├── src/                     # Astro 前台
│   ├── pages/
│   │   ├── index.astro              # 语言根路由（浏览器语言自动分流）
│   │   ├── [lang]/index.astro       # 首页：等高线 Hero · 理念三章 · 招牌 · 服务 · 店铺
│   │   ├── [lang]/store.astro       # 店铺信息 + Google Maps
│   │   ├── [lang]/menu/index.astro  # 菜单总览（8 分类）
│   │   ├── [lang]/menu/[cat]/index.astro  # 分类页（子类 / 筛选 / 弹窗）
│   │   ├── assets/index.astro       # 资产台账（内部）
│   │   └── guide/index.astro        # 店长使用指南（内部）
│   ├── components/          # ContourField · DishCard · DishDialog · MenuFilter · MenuLive
│   │                        # SideRail · SiteTopbar · LangSwitcher · Logo · LeafMark …
│   ├── layouts/Base.astro   # head / SEO / 字体 / 语言初始化 / 导航框架
│   ├── lib/                 # i18n.ts · menu.ts · seo.ts
│   ├── styles/              # tokens.css · base.css · rail.css
│   ├── data/                # menu.json（菜品/分类）· store.json · services.json · site.json
│   └── i18n/                # ja en zh-CN zh-TW ko de fr es ru（9 个 JSON）
├── worker/
│   ├── index.ts             # Worker 全部逻辑（API + 路由 + 发布 + 工具）
│   ├── schema.sql           # D1 表结构（30 表）
│   ├── seed.sql             # 初始内容种子
│   └── migrations/          # 增量 SQL
├── admin/                   # 管理后台（原生 JS SPA · 无构建）
├── public/                  # brand（字标/图标/底纹）· images（菜品/门店）· signs（指示牌）· guide
├── scripts/
│   ├── validate-data.mjs    # 数据校验（CI 必过）
│   ├── copy-admin.mjs       # 复制后台上线
│   ├── write-build-meta.mjs # 写 build-meta.json（线上版本比对）
│   ├── shoot.mjs            # 无头浏览器截图 / 巡检
│   └── signs/               # 指示牌生成器（9:16 · 4:3 · 16:9）
├── docs/                    # 方案、数据结构、报告、截图归档
├── .github/workflows/deploy.yml
├── astro.config.mjs · wrangler.jsonc · package.json · tsconfig.json
└── README.md
```

---

## 快速开始（本地）

环境要求：Node ≥ 22（建议 22 LTS）、pnpm ≥ 10；如需本地 Worker + 后台，需 Cloudflare 账号与 Node 原生兼容的 Wrangler。

```bash
# 安装依赖
pnpm install

# 校验数据（9 语言 key 一致性、菜品结构、价格、排序唯一性等）
pnpm run data:validate

# 构建静态站 → dist/（含 admin/ 与 build-meta.json）
pnpm run build

# 仅本地静态预览前台（无 API / 后台）
pnpm run preview

# 本地运行完整 Worker（前台 + /admin/ + /api/*，读取 wrangler.jsonc 配置）
pnpm run deploy:dev
```

本地开发提示：

- `pnpm run dev` 启动 Astro 开发服务器（前台热更新）。
- 后台登录口令通过 Worker Secret 注入（`ADMIN_PASSPHRASE` 店长 / `STAFF_PASSPHRASE` 店员，可多个以逗号分隔）；**仓库中不含任何真实口令、Token 或账号**。
- 线上 `wrangler deploy` 与 GitHub Actions 二选一，不要两边同时开自动部署。

---

## 部署到 Cloudflare（概要）

1. **D1**：`wrangler d1 create manyouken` → 将输出的 `database_id` 填入 `wrangler.jsonc`；导入 `schema.sql` 与 `seed.sql`。
2. **Secrets**：`ADMIN_PASSPHRASE`、`STAFF_PASSPHRASE`（后台登录）；`GITHUB_TOKEN`（细粒度 PAT，仅本仓库 Contents 读写）、`GITHUB_REPO=GRE-Acheron/manyouken-site`（后台发布提交用）。
3. **首次部署**：`pnpm run build && pnpm run deploy`。
4. **自动部署**：GitHub 仓库 Actions Secrets 配 `CLOUDFLARE_API_TOKEN`（Workers Scripts 编辑权限）与 `CLOUDFLARE_ACCOUNT_ID`；push `main` 即自动构建部署。
5. **域名**：在 Worker 绑定自定义域 → 将域名写入 `src/data/site.json` 的 `siteUrl` → 重新构建（canonical / sitemap / JSON-LD 随之启用）→ 旧预览地址做 301。

> 正式商用请确认托管套餐允许商用（Workers Paid 或相应商业条款），域名、Cloudflare、GitHub 账户与账单归店铺所有。

---

## 内容与运营

- **菜品**：144 道，8 大分类 / 20 子类；55 道已配实拍图，其余以字标占位，可在后台逐张补图。
- **状态**：在售 / 售罄 / 时段外；售罄印章全语言自然表达（本日完売 · 今日售罄 · Sold Out · Ausverkauft · Épuisé · Agotado · Распродано …）。
- **过敏原**：蛋、乳、小麦、荞麦、花生、虾、蟹、猪肉、牛肉、鸡肉、鱼、芝麻、大豆、坚果、贝类、明胶等，支持在筛选抽屉一键排除。
- **资产**：原始素材（名片、菜单原图、照片）不随公开仓库分发；仓库只保留压缩后的站用资源。`docs/asset-inventory.md` 记录素材台账。

---

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [`docs/rebuild-plan-v1.md`](docs/rebuild-plan-v1.md) | 官网重制方案：视觉体系、信息架构、9 语言策略、目录改动计划 |
| [`docs/data-schema.md`](docs/data-schema.md) | 数据结构设计：菜品 / 分类 / 标签 / 状态 / 多语言字段约定、校验规则、8 点确认 |
| [`docs/price-update-report.md`](docs/price-update-report.md) | 新菜单价格盘点报告与逐项差异说明 |
| [`docs/v3-spec.md`](docs/v3-spec.md) | 后台 v3 规格：数据模型、API、页面、权限、发布链路、验证记录 |
| [`docs/asset-inventory.md`](docs/asset-inventory.md) | 资产台账（图片尺寸、体积、引用关系） |
| [`docs/pending-fixes.md`](docs/pending-fixes.md) | 已知待办与修复记录 |
| [`docs/final-report.md`](docs/final-report.md) | 阶段交付总结 |
| `docs/guide-src/店长使用指南.md` | 店长使用指南源稿（线上版 `/guide/`，需登录） |
| `docs/shots/` | 历代截图与回归记录归档 |

---

## 常见问题

<details>
<summary><b>后台点了「发布」，网站多久变？</b></summary>

通常 1–3 分钟。发布页会显示「等待构建」→ 绿点「已上线」。价格、售罄状态、图片、标签等运行数据还会被前台 `MenuLive` 在约 1 分钟内直接覆盖，所以有时比构建完成更快生效；新增菜品或新分类由于需要生成新页面，必须等构建完成。
</details>

<details>
<summary><b>为什么不用 WordPress / SaaS 建站工具？</b></summary>

小店需要的是：零月费、手机可改、九语言、极快的静态首屏、发布可追溯。静态站 + Serverless 后台正好同时满足；没有插件漏洞和升级负担，也不受模板限制。
</details>

<details>
<summary><b>删一道菜为什么前台还在？</b></summary>

已发布的菜品删除是「标记待删除」，需要点一次「发布」才从前台消失——这是为了防止误删。未发布过的草稿删除会立即移除。发布页会显示待删除数量。
</details>

<details>
<summary><b>菜名翻译可以自动改吗？</b></summary>

不可以。中文菜名是店铺既定译名，任何机翻/同步都不会覆盖简繁中文名称；其他语言以日语为基准维护，后台机翻仅作辅助并需人工确认。
</details>

<details>
<summary><b>怎么备份？</b></summary>

仓库本身即内容备份（每次发布都有 commit）；D1 可用 `wrangler d1 export` 导出；上传的菜品图片同样在 GitHub `public/images/dish/`。
</details>

---

## 版权与声明

- **代码与设计**：© 2026 万葉軒（MANYOKEN）官网项目。
- **品牌字标、菜品照片、菜单文案与店铺信息**：版权归万葉軒店铺所有。本仓库公开仅为展示与存档，**不构成任何明示或默示的使用许可**；未经许可请勿复制、抓取或将其用于商业用途。
- 本仓库不含生产密钥；任何凭据请通过 Cloudflare Secrets 管理，请勿写入代码或 Issue。

<div align="center">

*— 一食入魂 —*

</div>
