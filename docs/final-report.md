# 万葉軒 官网重制 · 交付总报告

> 时间：2026-12-05 ／ 仓库：`github.com/GRE-Acheron/manyouken-site`
> 线上：`https://manyouken-site.zmy2118673613.workers.dev` ／ 后台：`https://manyouken-admin.onrender.com/admin/`

---

## 一、交付物清单

### 1. 官网（Astro 静态站）

- 9 语言：`ja` `en` `zh-cn` `zh-tw` `ko` `de` `fr` `es` `ru`，路径形如 `/ja/`、`/zh-cn/menu/dimsum/`
- 页面结构：`/{lang}/` 首页 · `/{lang}/menu/`（默认落午餐，吸顶一级分类） · `/{lang}/menu/{cat}/` 分类内页 · `/{lang}/menu/{cat}/{sub}/` 子分类 · `/{lang}/store/` 店铺情报 · `404`
- 共 **101 页**，构建约 1 秒，产物约 350~400KB/页
- Hero：和纸底 + 程序化生成的「抖动山水等高线」（左宽右收） + 毛笔字标 + 叶标 + 标语
- 左侧可收缩侧栏（桌面）+ 顶栏（logo 左、语言切换右），手机端抽屉 + 左下角显眼伸缩块
- 菜品卡片：竖版 3:4 图 + 名称/价格；点击出详情弹层（虚化背景、圆角、留白、9 语言说明、材料、过敏原）
- 无任何开场动画；`prefers-reduced-motion` 自动降级

### 2. 数据层

| 文件 | 内容 |
| --- | --- |
| `src/data/menu.json` | 142 道菜 × 9 语言名称/说明/材料 + 价格/原价/状态/排序/图片 |
| `src/data/store.json` | 店铺信息（地址、电话、营业时间、座位、禁烟、外链） |
| `src/data/services.json` | 店内服务与设备显示开关 |
| `src/data/site.json` | 语言表、SEO 参数、JSON-LD 配置 |
| `src/i18n/*.json` | 9 个语言文件、每语言 104+ 键站点文案 |

价格以新菜单为准全部更新（含 8 个午餐套餐 1,500~1,750、点心全面 +130~250、逸品与甜品同理）；下架 `蟹味噌入り海老の焼売`；新增 8 项。校验器 `scripts/validate-data.mjs`：**ERROR 0**。

### 3. 后台（Node + SQLite）

- 地址 `/admin/`，合言葉登录：店长 `MANYOUKEN2026`（可发布）／店员 `MYK2026`
- 页签：菜品 · 店铺 · 服务 · 文案 · 二维码；发布仅店长可见
- 菜品编辑：9 语言切换、机翻（日语原文 → 目标语言）、价格/原价/状态/排序/显隐、照片上传删除
- 图片上传后自动 commit 到 GitHub，避免 Render 临时盘重启丢图
- 二维码生成：5/10/15/20cm，300dpi，带 4 模块静区，直接可印
- 手机可「添加到主屏幕」当 App 用（`manifest.webmanifest` + `display: standalone`）

### 4. 部署链路

```
手机后台改 → 点「发布」
  → 写回 src/data/*.json + src/i18n/*.json
  → 自动 commit 到 GitHub main
  → Cloudflare Workers 自动重建（约 1 分钟）
  → 顾客看到的 CDN 站点更新
```

- 官网：Cloudflare Workers 静态资源，全球边缘缓存，热缓存 TTFB **29~76ms**，不再休眠
- 后台：Render 免费实例（15 分钟空闲休眠，首访 30~50 秒唤醒）
- 全站 `noindex`（robots.txt + meta + x-robots-tag），只靠店内二维码进入

### 5. 印刷物料

- `public/signs/restroom-{9x16,4x3,16x9}.png` 卫生间指示（左箭头）
- `public/signs/smoking-{9x16,4x3,16x9}.png` 吸烟处（请随手关门）
- `deliverables/qr/qr-{ja,zh-cn,root-auto}-{5cm,10cm}.png` 二维码（300dpi）
- 源文件在 `scripts/signs/signs.html`，改字改尺寸都从这里渲染（`node scripts/signs/render.mjs`）

### 6. 文档

| 文档 | 内容 |
| --- | --- |
| `docs/rebuild-plan-v1.md` | 重制方案、数据结构、目录改动、分阶段验收 |
| `docs/data-schema.md` | 菜品/店铺字段说明书（店长向） |
| `docs/price-update-report.md` | 旧价 → 新价逐条对照 |
| `docs/admin-backend.md` | 后台运行手册（登录、发布、手机安装、Render 部署、备份） |
| `docs/deploy-static.md` | Cloudflare 部署步骤与常见坑 |
| `docs/final-report.md` | 本文件 |
| `docs/shots/` | 各断点截图（桌面/手机 × 首页/菜单/店铺/弹层/后台） |

---

## 二、需求对照

| 原始要求 | 状态 |
| --- | --- |
| 基于现有仓库重构、保留业务骨架 | ✅ |
| 最新价格全面更新、数据层抽离 | ✅ 142 项 / 0 ERROR |
| 删除开场动画、首屏秒开 | ✅ 无任何遮罩动画 |
| 清理占位文案、统一菜品数量与配料 | ✅ 单位/数量由 `count` 生成，9 语言一致 |
| 强化三类消费场景引导 | ✅ 首页午餐/晚餐コース/点心三块 + 直达分类 |
| 网页不设预约表单 | ✅ 只有外部入口占位（链接待填） |
| 新中式 × 和纸美术体系 | ✅ 色彩/字体/细线/留白/叶色点缀全部落地 |
| 名片 logo 重绘、左上角可点回首页 | ✅ 从名片抠出字标 + 手绘叶标 |
| 9 语言、自动识别、本地记忆 | ✅ 含新增 4 语言完整 UI 文案 |
| 菜品状态 sold_out / off_hours | ✅ 数据驱动，9 语言自然表达 |
| 店内服务可开关模块 | ✅ `services.json` + 后台开关 |
| SEO/OG/JSON-LD/sitemap | ⏳ 结构化数据已内置；现按要求全站 noindex，sitemap 待域名 |
| 部署说明与商用合规提示 | ✅ `docs/deploy-static.md`（含 Vercel Hobby 不可商用说明） |
| （追加）真后端 + 手机编辑 | ✅ 已上线 |
| （追加）店内二维码 | ✅ 多尺寸 300dpi 已生成 |

---

## 三、仍需你处理

1. **域名**（`manyoken.jp` 等）：买好后绑到 Worker 自定义域，我再统一改 canonical / `site.json` / 二维码
2. **116 条菜品描述**：后台手打，或逐条点「机翻日语 → 当前语言」
3. **店员口令**：把 `MYK2026` 告诉员工，店长口令自己保管
4. **外部链接**：食べログ / Google 商家 / 预约入口有了就填进后台「店铺」
5. **图片备份意识**：图片已自动进仓库；但仍建议每周 `git pull` 一份到本地

---

## 四、关键数字

- 构建：101 页 / 1.0 秒 ／ CSS 约 39KB ／ 首页 350~400KB
- 菜品：142 项（午餐 8、茶宴 1、主食 12、点心 18、逸品 26、甜品 5、饮品 69、套餐 3）
- 语言：9 ／ 文案键：104+ ／ 代码提交：40+ commits
- 线上：CDN 29~76ms，404 正确返回，9 语言全部 200
