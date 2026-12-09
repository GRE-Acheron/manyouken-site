# 万葉軒 数字资产清单（2026-12-10）

> 一句话：一套 **9 语言官网 + 手机可用的中文后台**，代码在 GitHub、内容在 Cloudflare D1、网站跑在 Cloudflare Workers 免费额度上，目前月成本 0 元。
> 本文档是"这个项目现在到底拥有什么"的完整盘点，用于交接、报价、备份与迁移评估。

---

## 1. 线上服务与账号归属

| 项目 | 现状 | 归属 / 备注 |
| --- | --- | --- |
| 正式网址 | `https://manyouken-site.zmy2118673613.workers.dev` | Cloudflare Workers（静态资产 + API 同一域名） |
| 后台入口 | 同域名 `/admin/`，手机可"添加到主屏幕" | 中文界面，店长 / 店员两套权限 |
| 托管平台 | Cloudflare Workers（免费 plan） | 账号 `zmy2118673613@gmail.com`，Account ID `0628bfcf…2467` |
| 数据库 | Cloudflare D1，库名 `manyouken`，ID `a77f904e-b4c0-42dc-991f-40fdc92cff99` | 3.22 MB，30 张表 |
| 代码仓库 | `https://github.com/GRE-Acheron/manyouken-site` | **public**，345 MB，215 次提交，默认分支 `main` |
| 自动部署 | GitHub Actions `Deploy site to Cloudflare Workers` | 推送到 `main` → 构建 → `wrangler deploy` |
| 域名 | **尚未购买** | 文档与二维码默认值里用 `manyoken.jp` 占位 |
| 旧托管 | Render 曾部署过一版（`manyouken-admin.onrender.com`） | 已迁移到 Cloudflare，建议删除旧服务免混淆 |

**登录方式**：后台用口令登录（不是邮箱密码）。管理口令与店员口令写在 Cloudflare 环境变量 `ADMIN_PHRASE` / `STAFF_PHRASE` 里（当前管理口令为 3 个字母，店员口令 3 个字母，均需在 Cloudflare 面板查看或修改）。

---

## 2. 代码资产

仓库根目录 `C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site`。

| 目录 | 内容 | 规模 |
| --- | --- | --- |
| `src/pages/` | 页面路由：首页、菜单（8 分类 + 子分类）、店铺、404，共 9 语言 | 21 个 `.astro` |
| `src/components/` | `DishCard`、`DishRow`、`MenuFilter`（筛选抽屉）、`SideRail`、`SiteTopbar`、`ContourField`（山水底纹）、`Logo`、`PageTop` 等 | 组件化，改版不用重写页面 |
| `src/lib/` | `menu.ts`（取数/排序/筛选）、`i18n.ts`（9 语言取词）、`seo.ts` | — |
| `src/data/` | `menu.json`（339 KB）、`store.json`、`services.json` | 唯一内容源之一 |
| `src/i18n/` | 9 份语言包，各 **114 个键** | 界面文案不写死在组件里 |
| `src/styles/` | `tokens.css`（设计变量）、`base.css`、`rail.css` | 色板/字体/间距集中管理 |
| `worker/` | `index.ts` 单文件后端（1,498 行）+ `schema.sql` + `migrations/` | 全部 API：登录、菜品、发布、日历、日程、二维码、翻译 |
| `admin/` | 后台前端（`index.html` / `app.js` / `style.css`），无框架、无构建 | 手机优先 |
| `scripts/` | 构建后处理、发布、截图、标签迁移等 28 个脚本 | `copy-admin`、`write-build-meta`、`validate-data` |
| `public/` | 图片、品牌、标识牌、robots.txt（111 MB） | 静态直出 |
| `docs/` | 文档与截图（190 个文件，60 MB） | 见第 7 节 |

**代码量**：65 个源码文件（astro/ts/js/mjs/css/html），约 **13,700 行**。

**技术栈**：Astro 7（静态生成）→ 构建产物上传 Cloudflare Workers；后端 Cloudflare Worker（TypeScript，原生 `fetch` 路由）；数据库 D1（SQLite）；无 npm 运行时依赖、无框架、无 CSS 框架。

---

## 3. 内容资产

### 3.1 菜品数据（`src/data/menu.json` + D1 `dishes_published`）

**141 道**，按分类：

| 分类 | 数量 | 说明 |
| --- | --- | --- |
| 午餐套餐 | 8 | 平日 11:00–14:00 限定 |
| 茶宴 | 1 | 万葉軒飲茶宴 ¥1,950（老菜单沿用，需店长最终确认） |
| 面・粥・饭 | 12 | 含 8 个菜（面/饭/粥/汤）分小类 |
| 点心 | 18 | 蒸 10 / 烧 2 / 炸 6 |
| 逸品料理 | 25 | 含两道 6,500/8,800 円的高价菜 |
| 甜品 | 5 | — |
| 饮品 | 69 | 13 个小类（软饮/啤酒/日本酒/威士忌/葡萄酒/绍兴酒/中国茶…） |
| 套餐 | 3 | 和 4,200 / 真 5,200 / 華 6,200 円 |

每条记录包含：9 语言名称、说明、材料、过敏原、价格、原价（可选）、状态（在售/售罄/时段外）、排序、数量表记、图片（可 0–1 张）、标签。

### 3.2 多语言

9 种：`ja / en / zh-CN / zh-TW / ko / de / fr / es / ru`。界面文案 114 键 × 9；菜品名称与说明 **9 语言全覆盖（141/141）**。其中韩/德/法/西的说明为机器翻译，语义可用但需人工校对，这是目前最大的内容欠账。

### 3.3 图片与视觉

| 资产 | 数量 / 位置 |
| --- | --- |
| 菜品照片 | `public/images/dish` 68 张（jpg，长边 1200–1600） |
| 门面 / 店内 | `public/images/place` 4 张 |
| 品牌文件 | `public/brand` 7 个：书法竖排字标、叶片、和纸山纹底图、favicon、iOS 图标 |
| 门店标识牌 | `public/signs` 6 张：洗手间 / 吸烟处 × 9:16、4:3、16:9，均为 2 倍分辨率可直印 |
| 无图占位 | 菜品卡与列表用品牌字标做水印，不再出现"no img" |

### 3.4 店铺与服务数据

- `src/data/store.json`：地址、邮编、电话、营业时间（平日 11:00–23:00 / 周末 11:00–22:00）、L.O.、定休、座位（34 席：吧台 6 + 桌 28）、吸烟政策、交通、外链位（Google 地图 / Tabelog / 预约，现为空待填）。
- `src/data/services.json`：7 条店内服务（纸围裙、儿童餐具、吧台一人可、无现金支付、全席禁烟、白胡椒/鲜姜丝等），可逐条开关。

---

## 4. 后台系统（店长视角）

| 页签 | 能力 |
| --- | --- |
| 菜品 | 141 条列表（搜索/分类筛选/新增/编辑/删除）；9 语言分栏编辑；标签勾选；单张图片上传（自动压缩、替换旧图、自动 commit 到 GitHub） |
| 店铺 | 地址、电话、营业时间、座位、吸烟、外链 |
| 服务 | 7 条服务标签的显示开关 |
| 文案 | 9 语言 × 114 键的界面文案，带搜索 |
| 日历 | 月视图；点日期加事项；一次性/每天/每周/每月重复；常用模板 |
| 日程审计 | 开店前 / 营业中 / 闭店前三栏清单，每天自动归档，勾选仅当天有效；店长可增删项 |
| 二维码 | 按 5/10/15/20 cm 物理尺寸生成 300 dpi PNG，直接送印 |
| 发布 | 一键把改动写回 `src/data/*.json` → commit → 触发构建；页面显示"已上线 / 待发布 / 待删除"状态灯 |

**权限**：店长 = 全功能；店员 = 改内容 + 打勾 + 看日程，不能发布、不能加人、不能看工资。
**安全设计**：删除有两步确认（首点变红"确认"），不依赖浏览器弹窗；会话存 HttpOnly Cookie；口令登录带失败计数。

---

## 5. 数据库资产（D1 `manyouken`，3.22 MB）

30 张表，主要：

| 表 | 行数 | 用途 |
| --- | --- | --- |
| `dishes_published` | 141 | 已上线菜品（含 9 语言 doc JSON） |
| `dishes_draft` | 2 | 未发布改动 / 删除标记 |
| `dish_tags` | 605 | 菜品 ↔ 标签关系（前台筛选读它） |
| `tags` / `tag_groups` | 19 / 6 | 标签与分组（温度/菜型/辣度/出品时间/饮食需求/过敏原） |
| `categories` | 8 | 一级分类 |
| `revisions` | 1,314 | 每次保存的内容快照（谁在何时改了什么） |
| `settings` | 19 | 店铺/服务/二维码默认值等站点设置 |
| `handbook` | 2 | 员工手册条目 |
| `staff` / `shifts` | 2 / 1 | 员工与时薪（排班试用数据） |
| `members` / `inventory_items` | 0 / 0 | 会员、库存：表结构已建，功能未启用 |
| `sessions` | — | 登录会话 |

---

## 6. 自动化与运维

- **构建**：`astro build`（101 页）→ `copy-admin` → `write-build-meta` → `wrangler deploy`，全流程约 2 秒构建 + 10 秒上传。
- **内容更新链路**：后台改 → D1 草稿 → 点发布 → GitHub commit（`content: 管理画面から更新`）→ Actions 构建 → 线上生效，通常 1–3 分钟。
- **图片上传链路**：后台选图 → Worker 压缩 → GitHub Contents API 提交到 `public/images/dish/` → 下次构建生效。
- **前台即时生效**：接口 `/api/public/menu` 覆盖名称/价格/售罄状态，改价不用等构建（60 秒缓存）。

---

## 7. 文档资产（`docs/`）

| 文件 | 用途 |
| --- | --- |
| `rebuild-plan-v1.md` | 整体改版方案（信息架构、视觉系统、9 语言、SEO、验收） |
| `data-schema.md` | 数据结构设计（菜品/店铺/服务/多语言） |
| `price-update-report.md` | 新菜单价格核对报告（逐条旧价→新价） |
| `admin-backend.md` | 后台使用手册（账号、字段约定、发布、备份） |
| `deploy-static.md` | 部署手册（Cloudflare 路线、环境变量、回滚） |
| `pending-fixes.md` | 待办与已知问题 |
| `final-report.md` / `v3-spec.md` | 交付报告与后台规格 |
| `animation-*.md` | 早期动效设计参考（已废弃，留档） |
| `mt-fill.log` / `mt-repair.log` | 机翻补全日志 |
| `docs/shots/` | 190 张界面截图（各版本、桌面/手机、后台各页） |
| `docs/price-check/` | 新菜单实物照片与裁切对照图 |

---

## 8. 本地素材库（`官网及其文件/图片文件`）

| 目录 | 数量 | 说明 |
| --- | --- | --- |
| `菜品图` | 138 张 | 原始出品照片（未压缩） |
| `菜单` | 29 张 | 旧菜单实物照（价格已过时，仅作历史参考） |
| `新菜单` | 6 张 | 2026-12-05 拍摄的新菜单实物（**当前价格的唯一依据**） |
| `店内装潢` | 9 张 | 门面、桌位、吧台 |
| `营业图` | 9 张 | 营业场景 |
| `概念设计图` | 5 张 | 名片（正面/背面）、字体与色彩参考 |
| 合计 | **190 张 / 144 MB** | OneDrive 同步 |

---

## 9. 成本

| 项目 | 现在 | 未来可能 |
| --- | --- | --- |
| Cloudflare Workers / D1 / 静态资产 | ¥0 | 免费额度足够（日请求 10 万）；超量或需定时任务 → Workers Paid $5/月 |
| GitHub 仓库 | ¥0 | public 仓库免费；转 private 也免费 |
| 域名 | 未购买 | `.jp` 约 ¥3,000–4,000/年；`.com` 约 ¥1,200/年 |
| 图片压缩/CDN | ¥0 | 现有图片总量 <130 MB，无需付费图床 |
| 合计 | **¥0/月** | 上线后仅域名年费 |

---

## 10. 数据安全建议

1. **Git 是天然备份**：215 次提交完整记录了每次内容与代码变化，任意时点可回滚。
2. **D1 无自动备份**：建议每周导出一次（`wrangler d1 export manyouken --remote --output backup-YYYYMMDD.sql`），存 OneDrive。
3. **仓库为 public**：所有人可见代码与图片，且仓库体积 345 MB（含历史图片）。建议（a）转为 private；（b）后续把大图移出 Git 改用对象存储，否则 clone 会越来越慢。
4. **口令**：后台口令较短，建议上线正式域名前换成强口令，并开启 Cloudflare Access（邮箱验证码）包一层。

---

## 11. 已知欠账（不影响使用，但清单在此）

| 项 | 状态 |
| --- | --- |
| 域名与 301 | 未购买；购买后需做 `manyoken.jp → workers.dev` 或直接绑自定义域 |
| 韩/德/法/西菜品说明 | 已全部机翻补齐，待人工校对（尤其酒类与套餐措辞） |
| Tabelog / Google 商家 / 预约链接 | 数据字段已留，未填实际 URL |
| 会员 / 库存 / 工资 | 表结构已建，界面未开放（当前需求优先级低） |
| 菜品图片 | 141 道中 86 道无照片（用字标水印占位） |
| 标签数据 | 温度/菜型/过敏原为规则生成，可在后台逐条修正；辣度与"需稍等"已按店方口径确定 |
| 旧菜单照片 | `图片文件/菜单` 下 29 张为旧价，已标注不可作为价格依据 |

---

## 12. 迁移成本（如果将来离开 Cloudflare）

| 迁移目标 | 需要改的东西 |
| --- | --- |
| Vercel/Netlify（静态） | 只需把 `dist/` 部署过去；但后台 API 与 D1 要另找宿主 |
| VPS（自建） | `worker/index.ts` 已用标准 Web API，可包一层 Node 适配器；D1 可导出为 SQLite 文件 |
| 换数据库 | `schema.sql` 为标准 SQLite，可迁 Postgres（需改少量语法） |

整体上**没有用 Cloudflare 专有 SDK**（除 D1 绑定与 R2 未用），迁移成本主要在"把 Worker 换成 Node 服务器"，代码逻辑不用重写。

---

*文档生成于 2026-12-10，数据取自仓库 `2f232db`、线上 Worker `2f232db`、D1 `manyouken`。*
