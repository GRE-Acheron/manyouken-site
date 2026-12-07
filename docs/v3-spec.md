# 万葉軒 v3 设计稿：单环境（Cloudflare Workers）+ 双阶段发布 + 六大后台模块

> 版本：v3-spec-draft-1 ／ 2026-12-07
> 唯一仓库：`GRE-Acheron/manyouken-site` ／ 唯一生产：`https://manyouken-site.zmy2118673613.workers.dev`
> 状态：**设计稿，等你确认后写代码**

---

# 零、生产环境唯一性锁定

| 项 | 锁定值 | 处置 |
| --- | --- | --- |
| 生产站点 | `https://manyouken-site.zmy2118673613.workers.dev` | 唯一 |
| 后台入口 | 同域 `/admin/`（**不再用 onrender.com**） | 迁移后废弃 |
| 数据仓库 | `GRE-Acheron/manyouken-site` · `main` | 唯一 |
| 废弃 | `manyoken-homepage-yc6z.vercel.app`、`manyouken-admin.onrender.com` | 代码内不引用；二维码已确认只用 Workers 域名 |
| 禁止 | Vercel CLI / `vercel.json` / 任何 `*.vercel.app`、`*.onrender.com` 硬编码 | 加 CI 检查（见 §7.4） |

**必须先讲清一个硬事实**：现在的后台是 **Render 上的 Node 进程（fastify + node:sqlite）**，Cloudflare **Workers 跑不了它**（Workers 不是 Node 容器：没有原生 SQLite、没有长驻进程、不能写本地磁盘）。

所以「单环境」只有两条路，必须选一条：

| 方案 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| **A（推荐）** | 后台 API 重写为 **Workers + D1 + R2**，与官网同一个 Worker，同域 `/api/*`、`/admin/*` | 真单环境、零休眠、无 CORS、免费额度足够（D1 5GB / R2 10GB） | 需把 `fastify` 路由改成 Worker fetch 路由，`node:sqlite` 改 D1 语法，约 1.5～2 天工作量 |
| B | 官网留在 Workers，后台仍留 Render（`admin.manyoken.jp` 反代） | 改动小（1 天内） | 违反你的「单环境」要求，且仍有休眠 |

**本设计稿按方案 A 写。** 若你选 B，§2 换回 Node 版即可，其余章节不变。

---

# 一、断联根因诊断

你描述的现象是「只有保存没有发布、改完关掉就全没了」。逐条核对代码，**根因有 5 个，前 3 个是设计缺陷，后 2 个是环境问题**：

| # | 根因 | 证据（代码位置） | 表现 |
| --- | --- | --- | --- |
| **1** | **「保存」和「发布」是两个独立动作**，且发布在另一个页签 | `admin/app.js` 菜品编辑页只有一个 `保存` 按钮 → `PATCH /api/dishes/:id`；发布是顶部第 5 个页签，调 `POST /api/publish` | 用户以为保存就上线了；实际只写进了 Render 的数据库 |
| **2** | **店员口令看不到发布按钮** | `admin/app.js`：`TABS.filter(([id]) => id !== 'publish' \|\| state.user?.canPublish)`，`MYK2026` 的 `canPublish=false` | 用店员口令登录→界面只有保存；改完永远不上线，且**没有任何提示说明为什么** |
| **3** | **没有草稿概念，也没有「未发布」状态** | 数据库没有 `dirty`/`draft` 字段；`revisions` 只记日志不承载差异 | 刷新后以为改动丢了（其实在 Render 库里），点发布才进 GitHub；中途 Render 重启就真丢 |
| 4 | **Render 免费实例休眠 + 临时磁盘** | 无持久盘，重启执行 `seedIfEmpty()` 从 JSON 重新导入 | 关闭后台 → Render 休眠 → 再次打开看到的是「上一次发布的内容」，主观上等于「改动蒸发了」 |
| 5 | **PWA 与浏览器缓存可能给到旧版后台** | `admin/app.js` 无版本号；没有 Service Worker，但 HTTP 缓存仍可能命中旧文件 | 你看到的界面可能不是我最新推的版本（例如「发布」按钮的位置） |

**结论**：不是前后端"断联"，而是「保存 ≠ 发布」这个模型没被界面表达清楚，外加 Render 重启把未发布内容清掉。修复方案见 §3。

顺带确认：**图片上传已经在发布链路里**（上传即 commit 到 GitHub），这条没问题。

---

# 二、单环境架构（方案 A）

```
                    ┌─────────────────────────────────────────┐
浏览器/手机 PWA  ──▶ │  Cloudflare Worker  manyouken-site       │
                    │                                          │
                    │  /admin/*       后台 SPA（静态资源）      │
                    │  /api/*         后台 API（Hono 风格路由） │
                    │  /{lang}/**     官网静态页（dist/）       │
                    └───────┬───────────────┬──────────────────┘
                            │               │
                     D1 (SQLite)        GitHub REST API
                   dishes/drafts/         commit src/data/*.json
                   tags/schedules/        → 触发 Worker 自动构建
                   handbook/inventory
                   members/shifts
                            │
                        R2 (图片)  ← 菜品照片、员工手册附件
```

**为什么这样最省心**

- 同域 → 没有 CORS、没有跨站 Cookie 问题，手机端最稳
- D1 就是 SQLite 方言，现有 17 张表的 DDL 基本平移
- 图片进 R2，不再依赖任何"临时磁盘"
- 发布 = 一次 GitHub commit → Workers Builds 自动重建 → 官网更新（现有链路不变）

**迁移清单（Node → Worker）**

| 现在 | 之后 |
| --- | --- |
| `server/index.mjs` fastify 路由 | `worker/index.ts` 单文件路由表（`GET/POST/PATCH/DELETE` + 中间件） |
| `node:sqlite` `DatabaseSync` | `c.env.DB.prepare(...).bind(...).run()/all()` |
| `@fastify/cookie` | 自签 `HttpOnly; SameSite=Lax; Secure` Cookie（HMAC 签名） |
| `@fastify/multipart` | `request.formData()` + R2 `put()` |
| `@fastify/static` | Workers Static Assets（现有 `wrangler.jsonc` 已配） |
| `scrypt` 哈希 | WebCrypto `PBKDF2-SHA256`（Workers 不支持 scrypt） |
| `server/publish.mjs` | Worker 内 `publishToGitHub()`（Git Tree API，已写好可直接搬） |

---

# 三、双阶段流程（保存草稿 → 发布上线）

## 3.1 数据模型上的两种状态

```sql
-- 菜品内容：一份"当前线上"、一份"草稿"
dishes_published(id TEXT PRIMARY KEY, doc TEXT NOT NULL, updated_at TEXT)
dishes_draft     (id TEXT PRIMARY KEY, doc TEXT NOT NULL, updated_at TEXT, updated_by TEXT,
                  deleted INTEGER DEFAULT 0)          -- deleted=1 表示草稿里删了
```

- **保存草稿**：写 `dishes_draft`，`dirty=1`
- **发布**：把 `dishes_draft` 全量合并进 `dishes_published` → 生成 `src/data/menu.json` → GitHub commit → 清 `dirty`
- **撤销草稿**：`dishes_draft` 清空/回滚至 published
- 任何草稿变更都**立即落 D1**，关掉手机再进来照样在

## 3.2 界面上的三个可见信号（缺一不可）

1. **顶部常驻状态条**：`● 已发布（commit 7f3a9c1 · 12:40）` 或 `● 有 3 项未发布`（琥珀色角标）
2. **编辑页底部双按钮**：`保存草稿`（次要样式）+ `保存并发布`（茶色主按钮，仅店长可见；店员点了弹出「需店长口令」）
3. **发布页**：变更清单（新增/修改/删除各几条）→ `发布上线` → 成功卡片显示 **commit hash + 时间 + 「在官网验证」按钮（直达生产域名对应页面）**

## 3.3 零静默失败（按你的要求写死）

`POST /api/publish` 的返回约定：

```jsonc
// 成功
{ "ok": true, "commit": "7f3a9c1…", "branch": "main", "files": 13,
  "committedAt": "2026-12-07T10:40:12Z",
  "verifyUrl": "https://manyouken-site.zmy2118673613.workers.dev/ja/menu/" }
// 失败（HTTP 400/401/409/502 均带 code + 人话）
{ "ok": false, "code": "GITHUB_TOKEN_MISSING",
  "message": "没有配置 GITHUB_TOKEN，无法写入仓库。请在 Cloudflare → Worker → Settings → Variables 添加后重试。",
  "detail": "env.GITHUB_TOKEN === undefined" }
```

错误码表（每条都要在后台弹中文提示）：

| code | HTTP | 触发 |
| --- | --- | --- |
| `AUTH_REQUIRED` | 401 | 未登录/会话过期 |
| `STAFF_FORBIDDEN` | 403 | 店员点了发布 |
| `GITHUB_TOKEN_MISSING` / `GITHUB_REPO_MISSING` | 400 | 环境变量缺失 |
| `GITHUB_AUTH_FAILED` | 401 | Token 无效/过期（附 GitHub 原始 message） |
| `GITHUB_SCOPE_INSUFFICIENT` | 403 | Token 没有 `Contents: Read and write` |
| `GITHUB_CONFLICT` | 409 | 远端有新 commit，自动重试 1 次后仍失败 |
| `GITHUB_RATE_LIMITED` | 429 | 附 `reset` 时间 |
| `PUBLISH_TIMEOUT` | 504 | 15 秒内未完成 |
| `D1_ERROR` | 500 | 写库失败（附 SQL 错误码） |

**「未配置就静默跳过」这条老逻辑必须删除**——这是之前最容易踩的坑。

## 3.4 本地草稿保护（防手滑）

- 编辑页每次输入 800ms 防抖写入 `localStorage['mnk_draft_<id>']`
- 重新打开同一菜品时若本地草稿与服务器草稿不一致 → 顶部黄条「检测到未保存的本地修改，恢复 / 丢弃」
- 发布成功后清除对应 localStorage 键

---

# 四、分类自动延顺 ID 规则

## 4.1 规则

```
新 ID = <分类前缀>-<三位序号>       例：dimsum-019、noodle-008
```

| 分类（cat） | 前缀 | 现有最大序号 | 下一个 |
| --- | --- | --- | --- |
| `set` 午餐套装 | `set` | 8 | `set-009` |
| `tea-party` 茶宴 | `tea-party` | 1 | `tea-party-002` |
| `staple` 主食 | `noodle` / `rice` / `congee` / `soup`（按子类） | noodle 5 · rice 3 · congee 2 · soup 1 | `noodle-006` 等 |
| `dimsum` 点心 | `steam` / `pan` / `deep`（按子类） | steam 11 · pan 2 · deep 6 | `steam-012` 等 |
| `dish` 逸品 | `dish` | 26 | `dish-027` |
| `dessert` 甜品 | `dessert` | 5 | `dessert-006` |
| `beverage` 饮品 | 子类前缀：`soft`/`beer`/`sour`/`highball`/`shochu`/`sake`/`whisky`/`wine`/`umeshu`/`shaoxing`/`baijiu`/`tea` | 各 2~11 | 递增 |
| `course` 套餐 | `course` | 3 | `course-004` |

## 4.2 防撞号（三道保险）

1. **取历史最大**：新建时扫描 `dishes_published ∪ dishes_draft ∪ revisions 里出现过的所有 id`，取同前缀的最大数字 + 1（即使中间有删除也不会回填空号）
2. **遍历排重**：生成后对全库精确查重，撞了就 +1 再试，最多 999 次
3. **数据库唯一约束**：`dishes_draft.id` 与 `dishes_published.id` 均为主键，最终兜底

## 4.3 后台交互

- 新增菜品：**移除手填 ID 输入框**，改为只读预览 `新 ID：dimsum-019（选择分类后自动生成）`
- 选了分类但还没选子类时，显示 `steam / pan / deep` 三选一，选完立即出 ID
- 已有菜品：ID 只读展示，不可改（改名会断历史与图片引用）

---

# 五、完整数据 Schema

## 5.1 内容域（现有 + 新增 tags）

```sql
categories      (id, sort, name JSON, note JSON, visible)
subcategories   (id, cat, sort, name JSON)
dishes_published(id, cat, subcat, sort, visible, price, old_price, status,
                 count_value, count_unit, tags JSON, images JSON,
                 name JSON, name_kana JSON, desc JSON, ingredients JSON,
                 allergens JSON, availability JSON, updated_at)
dishes_draft    (…同上字段…, deleted, updated_by, updated_at)

-- 标签：独立于分类，多语言名
tags            (id, sort, name JSON, color, icon, visible)   -- 预置 4 条见下
dish_tags       (dish_id, tag_id, PRIMARY KEY(dish_id, tag_id))
```

预置标签（`tags`）：

| id | 日 | 中 | 英 |
| --- | --- | --- | --- |
| `hot` | 温かい | 热食 | Hot |
| `cold` | 冷たい | 冷食 | Cold |
| `quick` | すぐ出る | 快速制作 | Quick |
| `signature` | 当店秘伝 | 本店秘制 | House Special |

> 注意：现有 `menu.json` 里已有的 `tags` 字段是自由字符串（`名物` 等），迁移时**映射为 `dish_tags` 关联**，分类（`cat`/`subcat`）绝不复用此字段——按你要求两者彻底隔离。

## 5.2 文案域

```sql
copies          (key TEXT PRIMARY KEY, lang TEXT, value TEXT, updated_at,
                 PRIMARY KEY(key, lang))
-- 即现有 src/i18n/*.json 的逐键落库版；发布时按语言重组回 9 个 JSON
copy_groups     (group TEXT PRIMARY KEY, sort, label JSON)   -- 后台分组：hero / nav / scene / seo / store…
```

## 5.3 日程本

```sql
schedule_templates (id, sort, title JSON, icon, default_time)
-- 预置：购买食材 / 制作（泡茶・做甜点・包点心）/ 购买耗材 / 清洁
schedules       (id, date TEXT, template_id, title TEXT, note TEXT,
                 done INTEGER DEFAULT 0, done_by TEXT, done_at TEXT, created_by)
```

## 5.4 员工手册

```sql
handbook        (id, sort, parent_id, title JSON, body JSON, updated_at, updated_by, visible)
-- 预置两组：チラシ技術（传单派发与地推规范） / 摆盘技術（出品标准与器皿搭配）
handbook_media  (id, handbook_id, r2_key, mime, bytes)   -- 可挂图
```

## 5.5 库存联动

```sql
inventory_items (id, kind TEXT,          -- ingredient | dish | supply
                 ref_id TEXT,             -- 关联 dishes_published.id 或自由食材名
                 name JSON, unit TEXT, qty REAL, threshold REAL,
                 auto_soldout INTEGER DEFAULT 1,   -- 归零自动置售罄
                 updated_at, updated_by)
inventory_log   (id, item_id, delta REAL, reason TEXT, qty_after REAL, at TEXT, by_user)
```

联动规则（写死在 Worker 里，可后台关）：
`qty <= 0 且 auto_soldout=1` → 对应菜品 `status='sold_out'`、`statusNote='本日完売'`；`qty > 0` 恢复 `available`（原本手工标售罄的不动，加 `manual_override` 标记区分）。

## 5.6 记名（常客 / 礼品核销）

```sql
members         (id, name, name_kana, phone, note, tags JSON, created_at, created_by, visit_count, last_visit)
member_events   (id, member_id, kind TEXT,        -- visit | gift | coupon | loan
                 title TEXT, qty INTEGER, amount INTEGER,
                 issued_at, redeemed_at, redeemed_by, note)
```

## 5.7 排班与工薪（店长专属）

```sql
staff           (id, name, name_kana, role TEXT,  -- manager | staff
                 hourly_wage INTEGER,             -- 敏感字段
                 active INTEGER DEFAULT 1, joined_at)
shifts          (id, staff_id, date TEXT, start TEXT, end TEXT,
                 break_min INTEGER DEFAULT 0, actual_min INTEGER, note)
payroll_periods (id, ym TEXT, closed INTEGER DEFAULT 0, closed_at, closed_by)
payroll_lines   (id, period_id, staff_id, work_min INTEGER, hourly_wage INTEGER,
                 gross INTEGER, deductions INTEGER, net INTEGER, computed_at)
```

## 5.8 系统域

```sql
settings        (key TEXT PRIMARY KEY, value TEXT)   -- robots_enabled / production_origin / github_repo / branch …
sessions        (id, role, created_at, expires_at, ip, ua)
revisions       (id, at TEXT, by_role TEXT, action TEXT, entity TEXT, entity_id TEXT,
                 diff TEXT, commit TEXT)
media           (id, r2_key, src, mime, bytes, created_at, by_role)
```

---

# 六、双角色权限矩阵

`admin` = 店长（`MANYOUKEN2026`）／`staff` = 店员（`MYK2026`）

| 功能 | 店长 | 店员 | 后端拦截 |
| --- | :-: | :-: | --- |
| 菜品 查看 | ✅ | ✅ | — |
| 菜品 增/改/删 草稿 | ✅ | ✅ | — |
| **发布上线** | ✅ | ❌ | `requireRole('admin')` |
| 售罄开关 / 库存数调整 | ✅ | ✅ | — |
| 库存阈值与联动规则设置 | ✅ | ❌ | admin |
| 文案修改 | ✅ | ❌ | admin |
| 分类管理 | ✅ | ❌ | admin |
| 二维码生成 | ✅ | ✅ | — |
| 环境健康检查/配置查看 | ✅ | ⚠ 只读（不显示 Token） | admin 写 |
| 日程本 查看/勾选完成 | ✅ | ✅（限本人） | — |
| 日程本 新建模板 | ✅ | ❌ | admin |
| 员工手册 查看 | ✅ | ✅ | — |
| 员工手册 编辑 | ✅ | ❌ | admin |
| 记名 查看 | ✅ | ✅ | — |
| 记名 新增/核销 | ✅ | ✅ | — |
| 记名 编辑工薪相关？ | ✅ | ❌ | admin |
| 排班 查看本人 | ✅ | ✅ | `staff_id = me` |
| 排班 查看全部/编辑 | ✅ | ❌ | admin |
| **时薪设置** | ✅ | ❌ | admin（字段级：店员响应中剔除 `hourly_wage`） |
| **薪资报表** | ✅ | ❌ | admin |
| 账号/合言葉管理 | ✅ | ❌ | admin |

**实现方式**：单一 `requireRole(min)` 中间件 + 响应裁剪 `redactSensitive(payload, role)`。店员越权访问返回 `403 STAFF_FORBIDDEN`，界面同时隐藏入口（双重防线）。

---

# 七、六模块接口清单

| 模块 | 接口 |
| --- | --- |
| 文案 | `GET /api/copies?lang=` · `PATCH /api/copies` · `GET /api/copies/groups` |
| 日程本 | `GET/POST /api/schedules?date=` · `PATCH /api/schedules/:id`（勾选）· `POST /api/schedules/reset?date=` · `GET/POST /api/schedule-templates` |
| 员工手册 | `GET/POST /api/handbook` · `PATCH/DELETE /api/handbook/:id` · `POST /api/handbook/:id/media`（R2） |
| 库存 | `GET /api/inventory` · `PATCH /api/inventory/:id`（改 qty/threshold）· `POST /api/inventory/:id/adjust`（±）· `GET /api/inventory/log` |
| 记名 | `GET/POST /api/members` · `PATCH/DELETE /api/members/:id` · `POST /api/members/:id/events` · `PATCH /api/members/:id/events/:eid`（核销） |
| 排班工薪 | `GET/POST /api/staff`（admin）· `GET/POST /api/shifts` · `PATCH /api/shifts/:id` · `POST /api/payroll/:ym/compute`（admin）· `GET /api/payroll/:ym`（admin） |

## 7.4 环境健康指示灯 + 域名守卫

`GET /api/health` 返回（首页顶部显示小圆点：绿=正常、黄=有未发布、红=错误）：

```jsonc
{ "ok": true, "role": "admin",
  "repo": "GRE-Acheron/manyouken-site", "branch": "main",
  "productionOrigin": "https://manyouken-site.zmy2118673613.workers.dev",
  "dirty": 3, "lastCommit": "7f3a9c1", "lastPublishAt": "2026-12-07T10:40:12Z",
  "githubConfigured": true, "dbOk": true }
```

守卫（CI 脚本 `scripts/guard-origin.mjs`，构建前跑，命中即失败）：
- 仓库内出现 `vercel.app` / `onrender.com` 字符串（排除 `docs/`、`legacy/`）
- 二维码脚本的 `base` 不等于 `settings.production_origin`

## 7.5 路径大小写与 robots

- Worker 路由前置中间件：`/zh-CN/**`(以及任意大小写变体) → **308** 到规范小写 `/zh-cn/**`（`lang` 段统一小写、其余保持）
- `robots.txt` 由 Worker 动态生成：`settings.robots_enabled=1` → `Allow: /` + `Sitemap:`；`=0` → `Disallow: /`
- 后台「设置」页一个开关：**允许搜索引擎收录（正式版）**，默认**关**（店内二维码模式）；上线到自定义域名后建议开

## 7.6 二维码

- 统一从 `settings.production_origin` 取域名（默认 Workers 域名，绑定自定义域后可一键切）
- 生成接口 `GET /api/qr?cm=10&lang=ja|auto`，前端四档尺寸按钮
- 仓库里的 `deliverables/qr/*.png` 由 `scripts/make-qr.mjs` 重新生成，脚本读同一个 `production_origin`

---

# 八、前端视觉与交互

## 8.1 手机图片裁切修复

现状问题：卡片 `aspect-ratio:3/4` + `object-fit:cover`；375–430px 下列宽仅 ~330px，4:3 原图被裁掉 40% 以上。

修法：
- 卡片图容器改为 `aspect-ratio: 3/4`，`object-fit: cover`，`object-position: 50% 45%`（重心偏上，菜品主体不被切）
- 手机端（≤430px）容器改 `aspect-ratio: 4/5`（更接近竖拍原图），并对 4:3 素材用 `object-fit: cover` + `--focus` 变量按菜品设置焦点（默认居中，后台可调「构图重心：上/中/下」）
- Hero 与详情弹层：`max-height: 62dvh`，`object-fit: contain`（详情页看图优先，不裁）
- 新增后台字段 `images[i].focus`（`top|center|bottom`），默认 `center`

## 8.2 独立 tags（前端展示）

- 卡片上最多显示 2 个标签（细边框小徽章，`--tea-600` 文字、`--paper-50` 底）
- 详情弹层显示全部标签
- 筛选器按 `dish_tags` 过滤，**绝不与分类混用**

## 8.3 右下角吉祥物 + 「不知道吃什么？」

造型：一枚 **SVG 墨绿小汤勺 + 两片茶叶**（呼应 logo 叶片），约 56px，右下 `bottom: 1.25rem; right: 1.25rem`，`z-index` 低于伸缩块，避开底栏；空闲 6 秒做一次 4px 呼吸动画（`prefers-reduced-motion` 关闭）。

点击 → 从底部升起筛选抽屉（纸色 + 顶部圆角 12px）：

| 条件组 | 选项 |
| --- | --- |
| 想吃 | 热食 / 冷食 / 无所谓 |
| 赶时间 | 快速制作（15 秒内出）/ 慢慢吃 |
| 想试招牌 | 本店秘制 |
| 主食偏好 | 面 / 饭 / 粥 / 点心 / 饮品 |
| 预算 | ≤1,200円 / 1,200–1,800円 / ≥1,800円 |

- 条件实时求交集，结果以卡片流出（最多 6 条，可「再看 6 个」）
- **强制过滤**：`status != available`（售罄/时段外一律不出现）
- 结果卡片可点开详情弹层，底部「去点单页看全部」

---

# 九、分阶段执行与验收

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| **P0** | 设计稿确认（本文档） | 你点头 |
| **P1** | Worker 化：D1 建表 + 迁移脚本 + 认证（PBKDF2/Cookie）+ `/api/health` | `curl` 五个接口全通；旧 JSON 能一键导入 D1 |
| **P2** | 双阶段：drafts 表 + 保存/发布/撤销 + 状态条 + 错误码 | 断网发布→看到中文错误；发布成功→显示 commit 并可点验证 |
| **P3** | 自动 ID + 菜品编辑页（9 语言、tags、focus、图片） | 新建点心自动得 `steam-012`；连建 3 个不撞号 |
| **P4** | 六模块（文案/日程/手册/库存/记名/排班工薪）+ 权限矩阵 | 用 `MYK2026` 登录，发布按钮、时薪、报表全部 403 且不可见 |
| **P5** | 前端：图片裁切、tags 徽章、吉祥物筛选器、大小写归一、robots 开关 | iPhone 390px 截图逐项比对；`/zh-CN/` 308 |
| **P6** | 迁移旧数据、关闭 Render、守卫脚本、文档更新 | `onrender.com` 从代码与二维码中彻底消失 |

---

# 十、需要你拍板的 4 件事

1. **方案 A（Workers + D1）还是要 B（后台留 Render）**？我强烈建议 A，否则"单环境"做不到。
2. **旧数据迁移方式**：D1 建好后，从现有 GitHub JSON 一键导入（推荐），还是从 Render 的库 dump？
3. **`tags` 是否替换现有 `menu.json` 里的自由字符串标签**（`名物`/`看板商品` 等）？我建议：映射进新 `tags` 表，前端仍显示「名物」这类既有标签，只是改为可后台管理。
4. **排班工薪的精度**：工时按「分钟」还是「0.5 小时」四舍五入？含不含深夜加成（22:00 后 +25%）？
