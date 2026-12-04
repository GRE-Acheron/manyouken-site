# 万葉軒 官网重制 · 交付总报告（全量清单版）

> 交付日期：2026-12-05
> 仓库：https://github.com/GRE-Acheron/manyouken-site （17 commits，392 个受版本控制文件）
> 本地位置：`C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site`

---

# 一、所有线上地址

## 1.1 顾客看的官网（Cloudflare Workers）

基准域名：`https://manyouken-site.zmy2118673613.workers.dev`

| 地址 | 内容 | 实测 |
| --- | --- | --- |
| `/` | 按浏览器语言自动跳转 | 302 → `/ja/` |
| `/ja/` | 日文首页 | 200 · 345KB |
| `/en/` | 英文首页 | 200 · 368KB |
| `/zh-cn/` | 简体中文首页 ⚠ 全小写 | 200 · 341KB |
| `/zh-tw/` | 繁体中文首页 | 200 · 341KB |
| `/ko/` | 韩文首页 | 200 · 336KB |
| `/de/` | 德文首页 | 200 · 347KB |
| `/fr/` | 法文首页 | 200 · 347KB |
| `/es/` | 西文首页 | 200 · 347KB |
| `/ru/` | 俄文首页 | 200 · 366KB |
| `/{lang}/menu/` | 菜单（默认落午餐套装） | 200 |
| `/{lang}/menu/{cat}/` | 8 个一级分类：`set` `tea-party` `staple` `dimsum` `dish` `dessert` `beverage` `course` | 200 |
| `/{lang}/menu/{cat}/` 内的子分类 | 小类以按钮条呈现，同页切换展示，**不单独生成地址**（避免 9×20 个页面） | 同页 200 |
| `/{lang}/store/` | 店铺情报（含可缩放 Google 地图） | 200 |
| `/404.html`、任意错误路径 | 404 页 | 404 |
| `/robots.txt` | `Disallow: /` | 200 |
| `/_assets/*.css` | 构建产物 | 200 · `immutable` 一年 |

示例完整地址：
- `https://manyouken-site.zmy2118673613.workers.dev/ja/menu/dimsum/`（内含 蒸/焼/揚げ 三个小类）
- `https://manyouken-site.zmy2118673613.workers.dev/zh-cn/menu/course/`
- `https://manyouken-site.zmy2118673613.workers.dev/ja/store/`

## 1.2 店长/店员用的后台（Render）

| 地址 | 说明 |
| --- | --- |
| `https://manyouken-admin.onrender.com/admin/` | 后台主入口（手机建议加到主屏幕） |
| `https://manyouken-admin.onrender.com/admin/manifest.webmanifest` | PWA 清单（standalone） |
| `https://manyouken-admin.onrender.com/admin/icon-192.png` | 桌面图标 192 |
| `https://manyouken-admin.onrender.com/api/health` | 健康检查 `{"ok":true,"dishes":142}` |
| `https://manyouken-admin.onrender.com/{lang}/` | ⚠ 后台服务同时也发着官网（休眠会卡，**二维码千万别用这个**） |

> 免费实例 15 分钟无访问休眠，首访 30~50 秒唤醒；唤醒后秒级。

## 1.3 控制台 / 管理链接

| 平台 | 地址 | 用途 |
| --- | --- | --- |
| GitHub 仓库 | https://github.com/GRE-Acheron/manyouken-site | 代码与内容母本 |
| GitHub Commit 记录 | https://github.com/GRE-Acheron/manyouken-site/commits/main | 每次「发布」都会新增一条 |
| Cloudflare Workers 控制台 | https://dash.cloudflare.com/?to=/:account/workers-and-pages | 看构建日志、绑域名 |
| 该 Worker 详情 | Cloudflare → Workers & Pages → `manyouken-site` | Versions / Builds / Custom Domains |
| Render 控制台 | https://dashboard.render.com/web/srv-dc9i4161egvs7396smug | 环境变量、日志、手动 Deploy |
| 线上内容源（可直接看） | `https://raw.githubusercontent.com/GRE-Acheron/manyouken-site/main/src/data/menu.json` | 142 项菜品全量数据 |

## 1.4 印刷物料（本地文件，可直接交印厂）

二维码 `manyouken-site/deliverables/qr/`（300dpi，四周 4 模块静区）：

| 文件 | 像素 | 尺寸 | 指向 |
| --- | --- | --- | --- |
| `qr-root-auto-10cm.png` | 1181² | 10×10cm | 根地址，按手机语言自动跳转（**推荐印这个**） |
| `qr-root-auto-5cm.png` | 591² | 5×5cm | 同上，小尺寸 |
| `qr-ja-10cm.png` / `qr-ja-5cm.png` | 1181² / 591² | 10/5cm | 固定日文首页 |
| `qr-zh-cn-10cm.png` / `qr-zh-cn-5cm.png` | 1181² / 591² | 10/5cm | 固定中文首页 |

店内标识 `manyouken-site/public/signs/`（每款三比例，2 倍分辨率）：

| 文件 | 输出像素 | 用途 |
| --- | --- | --- |
| `restroom-9x16.png` | 2160×3840 | 卫生间竖版立牌 |
| `restroom-4x3.png` | 2880×2160 | 卫生间横版 |
| `restroom-16x9.png` | 3840×2160 | 卫生间屏幕/横幅 |
| `smoking-9x16.png` / `-4x3` / `-16x9` | 同上 | 吸烟处（请随手关门） |

重新生成：`node scripts/signs/render.mjs`（源 `scripts/signs/signs.html`，改字改色都在这里）；二维码：`node scripts/make-qr.mjs`（改 `base` 变量即可换域名）。

---

# 二、账号与口令

| 项目 | 值 | 备注 |
| --- | --- | --- |
| 店长合言葉 | `MANYOUKEN2026` | 可发布、可看全部页签 |
| 店员合言葉 | `MYK2026` | 只能改，不能发布 |
| 登录有效期 | 365 天 | Cookie `mnk_sess`，httpOnly |
| 大小写 | 不敏感 | 首尾空格自动去除，**中间不能有空格** |
| Render 服务名 | `manyouken-admin`（ID `srv-dc9i4161egvs7396smug`） | Free 实例 |
| GitHub 仓库 | `GRE-Acheron/manyouken-site`，分支 `main` | — |
| Cloudflare Worker 名 | `manyouken-site` | 账号子域 `zmy2118673613` |

**Render 环境变量（已配置）**

| 键 | 值 |
| --- | --- |
| `GITHUB_TOKEN` | fine-grained PAT，仅此仓库 `Contents: Read and write` |
| `GITHUB_REPO` | `GRE-Acheron/manyouken-site` |
| `GITHUB_BRANCH` | `main` |
| `ADMIN_PHRASE` | `MANYOUKEN2026` |
| `STAFF_PHRASE` | `MYK2026` |
| `DEPLOY_HOOK_URL` | 未设（Cloudflare 靠 GitHub commit 自动构建，不需要） |
| `PORT` | Render 自动注入，代码读 `process.env.PORT` |

> 缺 `GITHUB_TOKEN` 或 `GITHUB_REPO` 时，发布只会写本地 JSON 并**静默跳过** GitHub 提交，不报错——这是最容易踩的坑。

---

# 三、本地绝对路径索引

根目录 `C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site\`

| 你要改的东西 | 路径 |
| --- | --- |
| 菜品/价格/图片/状态 | `src\data\menu.json` |
| 店铺信息 | `src\data\store.json` |
| 服务开关 | `src\data\services.json` |
| 站点 SEO / 语言表 | `src\data\site.json` |
| 9 语言文案 | `src\i18n\{ja,en,zh-CN,zh-TW,ko,de,fr,es,ru}.json` |
| 菜品实拍（19 张） | `public\images\dish\*.jpg` |
| 环境实拍（4 张） | `public\images\place\{facade,interior,interior-2,table}.jpg` |
| 品牌字标/图标 | `public\brand\wordmark-vertical.png`、`icon-512.png`、`apple-touch-icon.png`、`leaf.png` |
| 字体来源（在线） | Google Fonts：`Shippori Mincho`、`Noto Sans JP`、`Noto Sans`、`Noto Sans KR` |
| 后台界面 | `admin\{index.html,app.js,style.css,manifest.webmanifest,icon-*.png}` |
| 后端 | `server\{index.mjs,db.mjs,auth.mjs,publish.mjs,github.mjs,translate.mjs,qr.mjs}` |
| 数据库（运行时） | `server\data\app.db`（WAL） |
| 部署配置 | `wrangler.jsonc`、`.nvmrc`、`public\_headers` |
| 脚本 | `scripts\{validate-data,migrate-menu,migrate-i18n,translate-dishes,make-qr,shoot,admin-shot,qr-shot}.mjs`、`scripts\signs\{signs.html,render.mjs}` |
| 文档 | `docs\{final-report,admin-backend,deploy-static,data-schema,price-update-report,rebuild-plan-v1}.md` |
| 截图存档 | `docs\shots\*.png`（桌面/手机 × 首页/菜单/店铺/弹层/后台） |
| 旧站归档 | `legacy\`（index.html / css / js / assets / assets-source / 素材库） |

---

# 四、源码目录（受版本控制，已排除 legacy 与截图）

```
admin/            app.js 34KB · style.css 9KB · index.html · manifest.webmanifest · icon-192/512 · apple-touch-icon
public/           brand/(字标、图标、叶标、和纸纹理) · images/dish/(19) · images/place/(4) · signs/(6) · robots.txt · _headers
src/
  components/     ContourField · DishCard · DishDialog · DishRow · LangSwitcher · LeafMark · Logo
                  PageTop · SideRail · SiteFooter · SiteHeader · SiteTopbar
  data/           menu.json 258KB · menu.schema.json · services.json · site.json · store.json 10KB
  i18n/           9 个语言 JSON（每语言 104+ 键）
  layouts/        Base.astro
  lib/            i18n.ts · menu.ts · seo.ts
  pages/          404.astro · index.astro(语言跳转) · [lang]/(index·menu·[cat]·store)
  styles/         tokens.css · base.css · rail.css
server/           index.mjs 12KB · db.mjs 10KB · publish.mjs 5KB · github.mjs 4KB · translate.mjs · auth.mjs · qr.mjs · data/app.db
scripts/          13 个构建/迁移/截图/二维码脚本
docs/             6 份文档 + price-check/ + shots/
根目录            astro.config.mjs · package.json · pnpm-lock.yaml · tsconfig.json · wrangler.jsonc · .nvmrc · README.md
```

---

# 五、数据规格

**菜品（142 项）**：`set 8 · tea-party 1 · staple 12 · dimsum 18 · dish 26 · dessert 5 · beverage 69 · course 3`

单条字段：
`id`（主键，勿改）· `cat` · `subcat` · `sort`（10 步进）· `visible` · `price`（整数日元）· `oldPrice` · `status`（`available`/`sold_out`/`off_hours`）· `statusNote` · `availability` · `count`（如「2個」）· `name{9}` · `desc{9}` · `ingredients{9}` · `allergens[]` · `images[{src,width,height}]` · `tags[]` · `updatedAt`

**翻译覆盖度**：名称 9 语言全覆盖；描述 ja/en/zh-CN/zh-TW/ru 全覆盖，ko/de/fr/es 已补 26 条，**其余 116 条留空**（前台不显示，不回落英语）。

---

# 六、命令清单

```powershell
cd C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site

# 构建
node node_modules\astro\bin\astro.mjs build        # 101 页，约 1 秒
node scripts\validate-data.mjs                      # 数据校验（期望 ERROR 0）

# 本地预览（服务的是 dist/，改完源码要重新 build）
node node_modules\astro\bin\astro.mjs preview --port 4321 --host 127.0.0.1

# 本地起后台
node server\index.mjs                               # http://127.0.0.1:8080/admin/

# 只改 JSON 后强制发布到 GitHub
node server\publish.mjs

# 重新生成二维码 / 店内标识
node scripts\make-qr.mjs
node scripts\signs\render.mjs

# 截图（桌面 1440 / 笔记本 1280 / 平板 768 / 手机 390）
node scripts\shoot.mjs [--full] [--only=home,menu] [--lang=ja]
node scripts\admin-shot.mjs

# 部署到 Cloudflare（一般不用手动，GitHub 有 commit 会自动构建）
pnpm build; npx wrangler deploy
```

环境变量（本地）：`ASTRO_TELEMETRY_DISABLED=1`（沙箱下必须，否则 Astro 写遥测目录被拒）。

---

# 七、质量数据

| 指标 | 数值 |
| --- | --- |
| 页面数 | 101（9 语言 × (首页 + 菜单入口 + 8 分类 + 店铺) + 404 + 语言跳转页） |
| 构建耗时 | 1.0 秒 |
| CSS 总量 | 约 39KB |
| 单页体积 | 336~368KB（含内联字体声明，图走懒加载） |
| 构建产物 | `dist/` |
| 线上首字节 | 热缓存 29~76ms，冷 300~460ms |
| 缓存头 | HTML `max-age=0, must-revalidate`；`/_assets/*` `immutable` 一年 |
| 搜索可见性 | 全站 noindex（robots + meta + x-robots-tag） |
| 数据校验 | ERROR 0 / WARNING 2（外链未填、siteUrl 未设） |
| 无障碍/降级 | 无 JS 时内容可见；`prefers-reduced-motion` 关闭动画；跳转链接与 `aria-current` 齐全 |

---

# 八、运维事实（写给未来的你）

1. **发布链路**：后台改 → 点「发布」→ 写 JSON → commit 到 GitHub → Cloudflare 自动重建（约 1 分钟）→ 顾客看到新版。
2. **Render 数据库是临时的**：每次重新部署会重新 seed，内容来自 GitHub 的 JSON，所以「发布过的一定不丢」；**没点发布的改动会丢**。
3. **图片已改为上传即 commit 到 GitHub**，因此不会因 Render 重启变裂图。
4. **后台加锁**：只有合言葉，没有账号体系与限流（你确认不加）。知道口令的人都能改，口令泄露就换环境变量。
5. **备份**：仓库本身就是备份（GitHub + 你的本地 OneDrive 双份）。图片与 JSON 都在 git 里。
6. **域名换了之后要动的地方**：Cloudflare → Worker → Custom Domains 绑定；`src/data/site.json` 的 `siteUrl`；`scripts/make-qr.mjs` 的 `base`；后台「二维码」页默认地址；重新生成二维码与标识。
7. **Vercel 与本项目无关**：`manyoken-homepage-yc6z.vercel.app` 是原始需求里旧的预览站，不是我们的部署。

---

# 九、仍未完成

1. 域名（等你买）→ 绑 Worker，改 canonical/siteUrl/二维码
2. 116 条菜品描述（后台手打或点机翻）
3. 外部链接：食べログ / Google 商家 / 预约入口（后台「店铺」页）
4. 店员口令分发（`MYK2026`）
5. sitemap.xml（noindex 模式下无意义，域名定了再决定要不要开）
