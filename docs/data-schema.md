# 数据层字段说明书（Schema v1）

> 面向：店长（日后自己改价、改售罄）、未来的云端管理端开发者。
> 文件位置：`src/data/`、`src/i18n/`。全部为纯 JSON，不依赖任何框架，可被后端直接读取。

校验命令：

```bash
npm run data:validate         # 普通模式：缺新语言只算 warning
npm run data:validate:strict  # 严格模式：ko/de/fr/es 未翻完就报错（上线前用）
```

---

## 1. `src/data/menu.json` — 菜单主数据

顶层：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `schemaVersion` | number | 固定 `1`，结构变动时 +1 |
| `updatedAt` | string | `YYYY-MM-DD` |
| `currency` | string | `JPY` |
| `taxIncluded` | boolean | `true`＝表示价格已含税 |
| `sourceOfTruth` | string | 价格依据说明（现在是「店内现行菜单（2026-12）」） |
| `categories[]` | array | 分类与子分类（含 9 语言标题） |
| `items[]` | array | 全部菜品（含饮品），**142 项** |

### `items[]` 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | ✅ | 稳定唯一 key（小写字母/数字/连字符）。**改名不改 id**，否则收藏、外链、后台绑定全断 |
| `cat` | ✅ | 分类 id，必须是 `categories[].id` 之一 |
| `subcat` | staple/dimsum 必填 | 子分类 id，必须是该分类 `subs[].id` 之一 |
| `sort` | ✅ | 排序权重，步进 10（10/20/30…），插入新菜取中间值 |
| `visible` | ✅ | `false` 时站内不显示，但数据保留（下架/暂停供应用这个，别删） |
| `price` | ✅ | 含税价，**整数日元**（1500 而不是 `"¥1,500"`；千分位由前端渲染） |
| `oldPrice` | | 改价前价格，仅存档对账 |
| `priceNote` | | 追加说明，如 `+300円`（小份/加料） |
| `status` | ✅ | `available`（默认，不显示徽标）/ `sold_out`（朱砂红「本日完売」）/ `off_hours`（秋香金「提供時間外」） |
| `statusNote` | | 状态补充说明，9 语言。例：`off_hours` 时写「夕食のみ」 |
| `availability` | | 供应条件：`lunch` / `dinner` / `weekdayOnly` / `weekendOnly` / `from`（HH:MM）/ `to` / `season` |
| `count` | | 份量文案，9 语言全量（如 ja「2個」/ en「2 pieces」），不要塞进 `name` |
| `name` | ✅ | 菜名，9 语言 |
| `desc` | ✅ | 说明，9 语言（饮品可留空字符串） |
| `ingredients` | ✅ | 配料，9 语言 |
| `allergens` | ✅ | 过敏原代号数组：`shrimp` `crab` `pork` `egg` `wheat` `soy` `peanut` `sesame` `dairy` `fish` `shellfish` `nuts` |
| `images[]` | ✅ | `{ src, alt(9语言), width?, height? }`；**空数组＝占位图**，别写 `"null"` 或 `[Placeholder]` 文本 |
| `tags` | ✅ | 标签，现有：`signature` / `lunch` / `dinner` / `takeout` / `dinner_only` |
| `updatedAt` | | 该条最后修改日 |

### 日常操作对照

| 想做这件事 | 怎么改 |
| --- | --- |
| 调价 | 改 `price`，把旧值填进 `oldPrice`，改 `updatedAt` |
| 今天卖完了 | `status` → `sold_out`；次日改回 `available` |
| 只在晚餐供应 | `status: "off_hours"` + `availability.dinner: true` + `statusNote` |
| 春季限定下架 | `visible: false`（别删，明年直接打开） |
| 新增一道菜 | 复制相邻条目 → 换 `id`/`sort`/文案 → `visible: true` |
| 换菜品图 | `images: [{ "src": "/images/dishes/xxx.webp", "alt": {…9 语言…} }]` |

---

## 2. `src/data/store.json` — 店铺信息

9 语言全量。要点：

- `hours.weekday` = `{ open: "11:00", close: "23:00", lastOrder: "22:30" }`；`hours.weekend` = `{ "11:00", "22:00", "21:30" }`（闭店前 30 分钟最后点单）
- `hours.closedDays: ["tuesday"]` — **待店长上线前最后确认**
- `seats`：`total: 34 = counter(6) + table(28)`（保守口径，不写拼桌极限 40）
- `smoking`：全席禁烟 + 后门附近吸烟处
- `links`：`reservation` / `tabelog` / `googleMaps` / `googleBusinessProfile` / `instagram`，**目前全为 null**，拿到后填 URL 即自动出现在页面上
- `reviewNotes`：给店长看的待核事项（不上站）

---

## 3. `src/data/services.json` — 店内服务・设施

```json
{ "id": "paper-apron", "enabled": true, "icon": "apron",
  "label": { "ja": "紙エプロンあり", "en": "…", "…": "9 语言" } }
```

- `enabled: false` → 该标签**完全不渲染**（不占位、不出现在 HTML 里）。
- 当前：`luggage-basket`（荷物カゴ）为 `false`，其余 6 项 `true`。
- 加一项服务：追加对象 + `icon`（现有 `apron`/`kids`/`counter`/`card`/`nosmoke`/`basket`/`pepper`）。

---

## 4. `src/data/site.json` — 站点与语言配置

- `languages[]`：9 种，`path` 即 URL 前缀（`/ja/` `/en/` `/zh-cn/` …），`htmlLang` 供 `<html lang>`，`ogLocale` 供 OG。
- `defaultLang: "ja"`；根路径 `/` 会做语言识别后重定向。
- `storageKey: "manyoken_lang"`：手动选择记在 localStorage。
- `siteUrl`：**待新域名确定后填**（canonical / sitemap / OG 都依赖它，未填时校验只报 warning）。
- `analytics`：默认关闭；开了才注入统计脚本。
- `legacyDomains`：旧预览地址，用于 301 跳转配置。

---

## 5. `src/i18n/<lang>.json` — 界面文案（非菜品）

30 个 key：导航、Hero、理念、店铺信息标签、页脚、通用按钮。**9 个文件 key 集必须完全一致**（校验器强制）。ja 为权威源；ko/de/fr/es 目前为同构空壳，`null` 表示未翻译，页面回退到 en 而不是显示空白。

---

## 6. 未来接云端后端要遵守的三条

1. **价格只在 `price` 字段**，前端所有位置都由它渲染，绝不在 HTML/文案里硬编码金额。
2. **`id` 是唯一业务主键**，后端表结构照抄即可；`sort` 由后台可拖拽排序。
3. 状态字段只有三值，`sold_out`/`off_hours` 的**文案在 `statusNote`**，后端只需切状态，不用管翻译。
