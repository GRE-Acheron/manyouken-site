# 万葉軒（MANYOKEN）官网重制方案 v1

> 状态：**待确认**。本文只做方案，不改线上代码。
> 基线仓库：`https://github.com/GRE-Acheron/manyouken-site`（已克隆到本地 `manyouken-site/`）
> 线上预览：`https://manyoken-homepage-yc6z.vercel.app`
> 价格依据：`官网及其文件/图片文件/菜单/新菜单/` 6 张照片（2026-12-05 00:40 拍摄，最新菜单实物）

---

## 0. 结论摘要（先看这 8 条）

1. **仓库是纯静态多页站**（`index.html` / `menu.html` / `dish.html` + 4 个 CSS/JS），无构建工具、无 `package.json`。数据全写死在 `js/dish-data.js`（135 项 × 5 语言，140KB），UI 文案在 `js/i18n.js`（436 行）。
2. **必须重建的 4 个根问题**：① 120 行 JS 开场叶片动画（`#leaf-overlay` + `js/animation.js` + `css/animation.css`）→ 全删；② 数据层与视图耦合、价格格式混乱（40 种写法，`¥1650` / `¥1,650` 混用）；③ 只有 5 语言、`data-i18n` 覆盖不全；④ 111/135 道菜是 `[Placeholder: ...]` 占位图，5 条图片字段被写成字符串 `"null"`。
3. **价格已按新菜单重排**：食品类 72 项可直接换新价（见 §2 对照表），但**饮品 69 项、コース 3 款、飲茶宴 1 款的新价不在现有照片里**——这是唯一硬缺口，见 §2.3。
4. **新菜单有结构性变化**：ランチセット 从 5 款变 8 款（新增蒸し鶏肉麺/两款ご飯セット）；新增 `蒸し鶏肉麺`、`名物ワンタンスープ(10個)`、`極上メンマ`、`王さんのマーボー豆腐`；`蟹味噌入り海老の焼売` 在新菜单中已消失。
5. **技术栈建议**：改用 **Astro 静态预渲染**（A 方案，推荐）——每语言独立 URL、JSON-LD/sitemap 天然正确、默认零客户端 JS，首屏 LCP 可控在 1.5s 内。保底 B 方案是继续纯静态手写多页。**这项要你拍板**。
6. **9 语言用「路径分语言」**（`/ja/ /en/ /zh-cn/ /zh-tw/ /ko/ /de/ /fr/ /es/ /ru/`）+ hreflang + 根路径按浏览器语言跳转；不再用现在的"单页 + localStorage 换文案"（那套对 SEO 无效）。
7. **菜品详情不再开 `dish.html?id=` 独立页**，改为菜单页内弹层——否则 9 语言 × 135 菜 = 1215 个静态页，纯负担。
8. **视觉照名片执行**：宣纸白 `#F7F5F0→#F3EFEA` + 铅灰等高线纹 + 炭黑 `#1C1C1B` + 嫩茶芽绿 `#8FB339` 点睛；`万葉軒` 做成 SVG 字标（书法体字形从名片描摹，避免加载整套中文毛笔字体）；Splash 一律不要。

---

## 1. 现状盘点

### 1.1 文件与职责

| 文件 | 现状 | 判定 |
|---|---|---|
| `index.html`（369 行） | 首屏 `hero__bg--placeholder` 无图；理念区 3 段；店铺信息含 Google Maps iframe | 结构可保留，视觉全换 |
| `menu.html`（277 行） | 按 `MENU_CATEGORIES` 渲染，尾部重定义 `setLang` 做 monkey patch | 重写渲染层 |
| `dish.html`（238 行） | `?id=` 读 `getDishById` | **取消**，改弹层 |
| `css/style.css`（32.8KB） | `:root` 是旧版"木色+暗金"（`--accent-gold:#B8860B`、`--leaf-dark:#4F5E35`） | 整体替换 |
| `css/animation.css` + `js/animation.js` | 开场叶片遮罩动画 | **删除** |
| `js/i18n.js`（436 行） | 扁平 key + `data-i18n`；`info.seats_label` 里 `ja` 键重复定义 | 重写为 JSON |
| `js/dish-data.js`（1699 行） | `MENU_CATEGORIES` + `DISH_DATA`(135) + `ALL_YOU_CAN_DRINK` | **拆成数据文件** |
| `js/common.js` / `sidebar.js` | 图片判定、揭示动画、侧栏 | 部分并入组件 |
| `assets/logo*.svg` | 旧字标 | 重绘 |
| `素材库/菜单/菜品信息.md`、`素材库/反馈/批评与改进建议.md` | 旧菜单表 + 食べログ 20 条差评分析 | 留作 `docs/reference/` |

### 1.2 数据结构现状

```
MENU_CATEGORIES = {
  set(5), tea-party(1), staple{noodle5,rice3,congee2},
  dimsum{steam11,pan2,deep6}, dish(23), dessert(5),
  beverage{softdrink6,beer3,sour10,highball8,shochu4,sake4,
           premium-whisky3,world-whisky4,umeshu2,shaoxing5,
           baijiu3,wine11,chinese-tea6}, course(3)
}
DISH_DATA 项 = { id, cat, subcat, price, priceNote, img, tags,
                 name{ja,en,zh-CN,zh-TW,ru}, desc{...}, ingredients{...} }
```
问题清单：
- `img` 里 5 条是字符串 `"null"`（`chashu-chahan`/`kaisen-chahan`/`wa-course`/`shin-course`）和 `"null, // 待补充实拍图"`（`kani-miso-shumai`）→ 渲染成坏图。
- `price` 是字符串且格式 40 种；无「税込/税抜」统一策略（菜单实物写 `All price is tax included`）。
- 无 `status` 字段 → 无法表达 `sold_out` / `off_hours`。
- 无 `sort` / `visible` / `updatedAt` → 无法做后台与增量更新。
- 多语言只 5 种、且部分描述各语言篇幅不一致（生硬直译）。

### 1.3 店铺信息现状 vs 用户新口径

| 项目 | 数据层现值 | 需改成 |
|---|---|---|
| 席数 | 40 席（カウンター6 / テーブル34） | 约 34 席（吧台 6、前厅桌 6、内厅 V 区 8+12、葉区 14），拼桌极限约 40 |
| 営業時間 | 月・水〜日 11:00–23:00（L.O. 22:30 / 周末 22:00） | **待确认**（菜单实物印的是：平日 17:00–22:30，土日祝 11:00–22:30，ランチ平日 11:00–14:00） |
| 吸烟 | 未明确 | 全席禁煙 + 后门附近吸烟处 |
| 予約 | 站内无 | 保持无表单，外链 Airレジ 等 |
| 電話 | 03-6661-2268 | 保持不变（核对 GBP） |

---

## 2. 价格盘点与替换

### 2.1 已确认可直接替换（旧 → 新，单位：円・税込）

**ランチセット**（新菜单：平日 11:00–14:00，含点心 2 个 + 甜品）

| id | 菜品（ja） | 旧 | 新 |
|---|---|---|---|
| lunch-set-1 | 名物醤油海老入りワンタン麺セット | 1500 | **1650** |
| lunch-set-2 | 名物塩海老入りワンタン麺セット | 1500 | **1650** |
| lunch-set-3 | 国産豚角煮麺セット | 1500 | **1750** |
| lunch-set-4 | 香港伝統牛バラ麺セット | 1500 | **1750** |
| lunch-set-5 | 担々麺セット | 1500 | **1650** |
| *(新)* | 蒸し鶏肉麺セット | — | **1500** |
| *(新)* | 国産銘柄豚角煮ご飯セット | — | **1750** |
| *(新)* | 香港伝統牛バラご飯セット | — | **1750** |

**麺・粥・飯**

| id | 菜品 | 旧 | 新 |
|---|---|---|---|
| wantan-men-shoyu | 名物醤油海老ワンタン麺 | 1000 | **1250** |
| wantan-men-shio | 名物塩海老ワンタン麺 | 1000 | **1250** |
| buta-kakuni-men | 国産豚角煮麺 | 1100 | **1250** |
| gyu-bara-men | 香港伝統牛バラ麺 | 1100 | **1350** |
| tantan-men | 万葉軒担々麺 | 1000 | **1250** |
| *(新)* | 蒸し鶏肉麺 | — | **1100** |
| gyu-bara-gohan | 香港伝統牛バラご飯（ワンタンスープ付） | 1100 | **1350** |
| chashu-chahan | チャーシュー炒飯（夕食のみ） | 1100 | **1350** |
| kaisen-chahan | 海鮮炒飯（夕食のみ） | 1300 | **1500** |
| kaisen-okayu | 海鮮お粥（夕食のみ） | 1100 | **1350** |
| buta-okayu | 国産銘柄豚のピータン入りお粥（夕食のみ） | 900 | **1100** |
| *(新)* | 名物ワンタンスープ（10個）醤油・塩 | — | **1100** |

**蒸点心（2 個入）**

| id | 菜品 | 旧 | 新 |
|---|---|---|---|
| ebi-mushi | 海老の蒸し餃子 | 550 | **680** |
| nira-ebi-mushi | 海老とニラの蒸し餃子 | 550 | **680** |
| kani-mushi | 蟹蒸し餃子 | 600 | **680** |
| buta-ebi-shumai | 豚肉と海老の焼売 | 550 | **680** |
| shoronpo | 小籠包（ジョーロンポー） | 600 | **750** |
| fukahire-shoronpo | ふかひれ入り小籠包 | 900 | **1080** |
| char-siu-man | チャーシューまん | 650 | **780** |
| spareribs | 骨付きスペアリブの豆鼓蒸し | 1000 | **1250** |
| yakusho-mushi | 海老と豚肉の薬膳蒸し（林さんのおすすめ） | 1100 | **1350** |
| chimaki | 蓮の葉ちまき | 900 | **1150** |
| kani-miso-shumai | 蟹味噌入り海老の焼売 | 600 | **新菜单已无，下架** |

**焼点心（2 個入）/ 揚点心**

| id | 菜品 | 旧 | 新 |
|---|---|---|---|
| daikon-mochi | 大根餅 | 550 | **680** |
| yaki-gyoza | 焼きニラ海老餃子 | 550 | **680** |
| ebi-age-harumaki | 海老の湯葉春巻（2 本） | 600 | **750** |
| harumaki | 五目揚げ春巻（2 本） | 550 | **680** |
| ebi-puri-harumaki | 海老入りプリプリ春巻（2 本） | 600 | **750** |
| age-wonton | 名物揚げワンタン（5 個） | 700 | **850** |
| age-gyoza | 揚げ海老餃子（2 個） | 550 | **750** |
| ensui-gyoza | 香港風五目もち（2 個） | 550 | **680** |

**逸品料理**

| id | 菜品 | 旧 | 新 |
|---|---|---|---|
| zensai | 前菜の盛り合わせ | 1650 | **1850** |
| mushi-tori | 蒸し鶏の冷菜 | 900 | **1100** |
| shisentori | 鶏肉と彩野菜の四川風仕立て | 1300 | **1500** |
| piitan | ピータン | 850 | **950** |
| chashu | 自家製チャーシュー | 1100 | **1300** |
| zasai | ザーサイ | 550 | **750** |
| kurage | クラゲのコリコリ冷菜 | 1000 | **1000（未变）** |
| buroxtukori | ブロッコリーの蟹肉あんかけ | 1600 | **1750** |
| yasai | 中国季節野菜の炒めもの | 1200 | **1350** |
| ikaitame | イカと彩野菜のピリ辛炒め | 1500 | **1650** |
| xo-sauce | 海の幸XO醤仕上げ | 2200 | **2400** |
| mayunezu | 海老レモン風味マヨネーズ | 1500 | **1750** |
| ebichiri | 海老のチリソース煮 | 1500 | **1750** |
| ebi-tamago | 海老と玉子の炒め | 1500 | **1750** ⚠ |
| gyu-bara | 香港伝統牛バラ | 1300 | **1500** |
| wagyu | 和牛と彩り野菜のオイスターソース仕立て | 3200 | **3650** |
| gyu-kosho | 牛肉の黒胡椒炒め | 1800 | **1980** |
| buta-kakuni | 国産豚角煮 | 1300 | **1500** |
| zubuta | 国産銘柄酢豚（黒酢/甘酢） | 1750 | **1950** |
| fukahire | 特大ふかひれ姿煮込み | 8800 | **8800（未变）** |
| awabi | アワビとキノコうま煮 | 5800 | **6500** |
| fukahiresuupu | ふかひれスープ（1 人前） | 1300 | **1500** |
| umisuupu | 海の幸スープ（1 人前） | 980 | **1100** |
| *(新)* | 極上メンマ | — | **780** |
| *(新)* | 王さんのマーボー豆腐 | — | **1500** |
| *(新)* | 海老と彩野菜の四川風仕立て | — | **1100** ⚠ 读数待复核 |

**デザート**

| id | 菜品 | 旧 | 新 |
|---|---|---|---|
| annin-tofu | 杏仁豆腐 | 650 | **750** |
| mango-pudding | マンゴープリン | 650 | **750** |
| coconut | ココナッツミルク タピオカ入り | 500 | **550** |
| goma-dango | 黒ゴマ餡白ゴマ団子（2 個） | 780 | **850** |
| custard-man | 揚げカスタード饅頭（2 個） | 650 | **850** |

### 2.2 读数方式与可信度

菜单照片是斜拍、部分页为竖排文字。上表所有价格都经过「原图 + 旋转 90° + 2 倍放大裁剪」二次核对，已纠正 3 处初读错误（`海老と玉子の炒め`、`香港伝統牛バラ`、`極上メンマ` 的品名）。标 ⚠ 的两项仍需第三次裁剪复核。

### 2.3 缺口（必须补，否则做不到「全部更新」）

| 缺什么 | 数量 | 后果 | 需要你做什么 |
|---|---|---|---|
| **饮品全表新价** | 69 项（软饮/啤酒/サワー/ハイボール/焼酎/日本酒/威士忌/梅酒/紹興酒/白酒/葡萄酒/中国茶） | 饮品页整章只能沿用旧价 | 拍新菜单饮品页，或给一版价目表（Excel/文字都行） |
| **コース 3 款新价** | 【和】/【真】/【華】（旧 4200/5200/6200） | コース 页无价 | 同上 |
| **万葉軒飲茶宴 新价** | 1（旧 ¥1,950） | 首页/点心页主推位无价 | 同上 |
| **小份麺（100g）加价选项** | 1（旧 ¥1,300） | 少一个转化点 | 确认是否还提供、加价多少 |
| **お通し/チャージ** | 疑似「平日晚 17:00 后 ¥300」 | 影响「价格透明」口碑 | 确认是否上线写明 |

> 说明：`飲茶宴` 那一角在照片里正好被页面裁掉，确认不是读错、是照片没拍到。

---

## 3. 视觉方案（对齐名片）

### 3.1 Design Token

```css
:root{
  /* 纸 */
  --paper-0:#F7F5F0; --paper-1:#F3EFEA; --paper-2:#EFEAE2;
  /* 墨 */
  --ink-0:#1C1C1B; --ink-1:#575550; --ink-2:#8C8881;
  /* 线 / 纹 */
  --line:#E5E1D8; --wave-1:#DCDAD3; --wave-2:#CFCBC2;
  /* 点睛 */
  --leaf:#8FB339; --leaf-deep:#7DA32E;
  /* 状态 */
  --state-soldout:#B84A39; --state-offhours:#9E7B3B;
  /* 版式 */
  --fs-display:clamp(44px,6vw,72px); --fs-h2:clamp(26px,3vw,34px);
  --fs-body:16px; --lh-body:1.9; --track:.02em;
  --max-w:1200px; --hair:1px solid var(--line);
}
```
克制原则：**不用阴影**（最多 `0 1px 0 rgba(28,28,27,.06)`）、圆角 2px、动效只出现在 hover 与入场。

### 3.2 字体策略（性能关键）

| 用途 | 方案 |
|---|---|
| 「万葉軒」字标 | **SVG path**（从名片描摹 3 个字形，含飞白）+ 「軒」右下嫩绿叶片独立 SVG，可做 hover 呼吸 |
| 日/中标题 | `Noto Serif JP` / `Shippori Mincho` 子集化 woff2（只打包实际用到的字符，预计 1 文件 ≤60KB） |
| UI/价格数字 | `Inter` + `Noto Sans JP` 子集，`font-variant-numeric: tabular-nums` 让价格列对齐 |
| 禁用 | 整包中文字体（`Ma Shan Zheng` 等全量 3–8MB）——除非只用于 3 个字的 `font-display:swap` 兜底 |

### 3.3 Hero 首屏（零动画）

```
┌──────────────────────────────────────────────┐
│ [SVG 字标]                        言語切替 ▾ │  ← 固定细线导航，滚动不变形
│                                              │
│   万葉軒                      ┌─────────────┐│
│   ワンタン麺 &                │  静物／店内  ││
│   香港飲茶 Dining（竖排）     │  4:5 克制留白││
│                              └─────────────┘│
│   一食入魂の真心を込めて、                   │
│   幸せと満足を届ける。                        │
│                                              │
│   [ランチ 11:00–14:00] [コース・点心] [店舗案内]│ ← 三大场景入口
│ ~~~~~~~~~~~~~~~~ 铅灰等高线 ~~~~~~~~~~~~~~~~~~ │
└──────────────────────────────────────────────┘
```
两种版式，默认 A：
- **A 纯纹样版（默认上线）**：无照片，全版式 + 静态 SVG 等高线，LCP 只靠文字，最快最稳。
- **B 静物版**：右侧放 1 张店内/菜品图（`preload` + `fetchpriority=high`），需先有合格实拍。

### 3.4 版面节奏

首页 6 板块，留白优先：
1. Hero（上）
2. 一食入魂 理念（3 短句 + 细线框，来自现有 `philosophy__scene`，文案重写）
3. 看板メニュー 精选 6 道（卡片：竖排菜名 + 价格 + 状态签；点击进菜单页对应分类）
4. 三场景消费引导（ランチ / ディナー・宴会コース / 飲茶・点心），每块给时间 + 价格带 + CTA
5. 店舗案内（地址/交通/席数/禁烟/服务标签开关模块）
6. 页脚（外部预约 Airレジ、Tabelog、Google マップ、営業時間表、SNS）

### 3.5 纹样组件

`sine-wave.svg` 一个母版做 3 个变体（Hero 下缘 / 板块过渡 / 页脚），通过 `opacity .35–.5` + `mask-image` 控制浓淡；**不做视差**（避免抖动与性能损耗）。

---

## 4. 技术栈选型（需你拍板）

| | A 方案：Astro 静态（推荐） | B 方案：纯静态手写多页 |
|---|---|---|
| 多语言 URL | 内置 `[lang]` 路由，9×5=45 页一次生成 | 45 个 HTML 手写/脚本生成 |
| SEO | sitemap/hreflang/JSON-LD 由组件产出，零漂移 | 全靠手工，易漏 |
| 首屏 | 默认 0 客户端 JS，只有菜单筛选是岛 | 需自己控制 |
| 维护 | `menu.json` 改一处，45 页同步 | 改数据也要跑脚本 |
| 依赖 | 需 Node 构建（本地/CI），产物仍是纯静态 | 无构建，扔 FTP 都能跑 |
| 风险 | 你和店方要接受 `pnpm build` 这一步 | 数据一致性靠自写脚本 |

我建议 **A**：因为你要的「9 语言 + 每语言 SEO + 数据层可替换」三件事，B 方案会以"手写 45 个页面/脚本生成"的形式全部还给你。

---

## 5. 数据结构设计（schema v1，面向未来云后台）

### 5.1 文件划分

```
src/data/menu.json        # 菜单 + 菜品（唯一价格真源）
src/data/store.json       # 店铺 NAP / 营业时间 / 席数 / 交通
src/data/services.json    # 店内サービス・設備案内（可开关）
src/data/site.json        # 域名 / OG / 分析 ID / 外部链接
src/data/schema/menu.schema.json   # JSON Schema，构建前校验
```

### 5.2 单个菜品对象

```jsonc
{
  "id": "wantan-men-shoyu",          // 稳定 slug，= 旧 id，不改，保证外链不断
  "cat": "staple",
  "subcat": "noodle",
  "sort": 10,
  "visible": true,
  "price": 1250,                      // 整数日元，税込；渲染时按语言格式化
  "priceNote": null,                  // "税抜" / "小份 100g −200" 之类的补充
  "status": "available",              // available | sold_out | off_hours
  "statusNote": null,                 // off_hours 时的自定义说明，9 语言
  "availability": {                   // 可选；不填 = 全天供应
    "service": "lunch",               // lunch | dinner | all
    "days": [1,2,3,4,5],
    "from": "11:00", "to": "14:00"
  },
  "count": { "ja": "2個", "en": "2 pcs" },   // 数量说明规范化，避免写进菜名
  "name":  { "ja": "…", "en": "…", "zh-CN": "…", "zh-TW": "…", "ko": "…", "de": "…", "fr": "…", "es": "…", "ru": "…" },
  "desc":  { /* 同上 9 语言 */ },
  "ingredients": { /* 同上 9 语言（从旧 5 语言继承 + 补 4） */ },
  "allergens": ["shrimp", "pork", "gluten"],
  "tags": ["signature", "spicy"],
  "images": [
    { "src": "/img/dishes/wantan-men-shoyu-960.webp",
      "w": 960, "h": 720,
      "alt": { /* 9 语言 */ } }
  ],
  "updatedAt": "2026-12-05T00:00:00+09:00"
}
```

要点：
- **价格一律整数**，显示交给 `Intl.NumberFormat(lang,{style:'currency',currency:'JPY'})`；非日语统一显示 `¥1,250`，日语显示 `1,250円`（可配置）。
- **状态三态**，`available` 不显示任何标签；`sold_out` 用朱砂印章样式（`本日完売` / `Sold out` / `售罄`）；`off_hours` 用秋香金细边 + `statusNote`（如「夕食のみ」/ `Dinner only`）。
- **数量移入 `count`**：现在「（2個）」「（2本）」混在菜名里，导致 9 语言翻译时容易串；抽出来后可统一显示位置。
- **`allergens` 新增**：日本餐饮站的高价值信息，也是 GBP/Tabelog 常问项。

### 5.3 `services.json`（可开关模块）

```jsonc
{
  "title": { "ja": "店内サービス・設備案内", "en": "Services & Facilities", /* … */ },
  "items": [
    { "id": "paper-apron",  "enabled": true,  "icon": "apron",   "label": { "ja": "紙エプロン", "en": "Paper aprons", /* … */ } },
    { "id": "kids-tableware","enabled": true, "icon": "kids",    "label": { … } },
    { "id": "counter-solo", "enabled": true,  "icon": "counter", "label": { … } },
    { "id": "cashless",     "enabled": true,  "icon": "card",    "label": { … } },
    { "id": "non-smoking",  "enabled": true,  "icon": "nosmoke", "label": { … } },
    { "id": "luggage-basket","enabled": false,"icon": "basket",  "label": { … } },
    { "id": "seasoning",    "enabled": true,  "icon": "pepper",  "label": { … } }
  ]
}
```
`enabled:false` 只影响显示，不删配置——店方以后改一行就能上线。

### 5.4 面向未来的「云后台」接口

```ts
// src/lib/source.ts
export async function getMenu(): Promise<MenuDoc> {
  if (import.meta.env.MENU_SOURCE === 'api') {
    const r = await fetch(import.meta.env.MENU_API_URL + '/menu', { headers: { ... } });
    return MenuSchema.parse(await r.json());
  }
  return MenuSchema.parse(menuJson);
}
```
- 结构 = 将来 `/api/menu` 的响应结构，前端零改动切源。
- 预留字段：`schemaVersion`、`updatedAt`、`sort`、`visible` —— 后台做「排序/隐藏/售罄」的最小集合。
- 不做的：站内预约、会员、库存。预约按钮永远外链（Airレジ / Tabelog / 电话）。

---

## 6. 9 语言架构

| 项 | 决定 |
|---|---|
| URL | `/ja/`（默认，`x-default`）、`/en/`、`/zh-cn/`、`/zh-tw/`、`/ko/`、`/de/`、`/fr/`、`/es/`、`/ru/` |
| 根路径 `/` | 按 `Accept-Language` → `navigator.language` → 落到对应语言；用户手动选过的（localStorage `manyoken_lang`）优先 |
| 切换器 | 9 项下拉，切换后**跳转到同页对应语言 URL**（不再原地换文案），并写 localStorage |
| hreflang | 每页输出 9 条 + `x-default` |
| UI 文案 | `src/i18n/{lang}.json`，命名空间 `nav/hero/about/menu/store/service/course/footer/status/common` |
| 菜品文案 | 跟数据走（`name/desc/ingredients/count/alt` 各 9 语言），便于店方整表替换 |
| 漏翻策略 | 构建期校验，缺键即 **build fail**；不做运行时回退到日语（避免上线后出现混语） |
| 校验脚本 | `scripts/validate-i18n.mjs`：9 语言键集对齐、菜品 9 语言非空、无 `null`/`Placeholder`/`TODO`、价格整数、`status` 枚举合法、无重复 id |

翻译来源：现有 5 语言直接继承（含人工润色过的描述），新增 `ko/de/fr/es` 由我按日文原文重译，术语表先定（点心名、火候词、套餐名的统一译法），避免四种语言各译一套。

---

## 7. 目录改动计划

### 7.1 删除

```
js/animation.js            ← 开场动画逻辑
css/animation.css          ← 开场动画样式
index.html / menu.html / dish.html 中的 #leaf-overlay 块与 initAnimation 调用
docs/animation-*.md        ← 移入 docs/archive/
js/dish-data.js            ← 拆分为 src/data/menu.json（保留在 docs/archive/ 备查）
```

### 7.2 迁移

| 旧 | 新 |
|---|---|
| `js/dish-data.js` 的 `DISH_DATA` | `src/data/menu.json`（脚本 `scripts/migrate-menu.mjs` 转换：价格→整数、5 语言保留、补 4 语言占位、`img` 从 `"null"` 修正为 `[]`、数量抽到 `count`） |
| `js/i18n.js` 的 `translations` | `src/i18n/*.json`（9 份，脚本拆分） |
| `css/style.css` | `src/styles/tokens.css` + `base.css` + `components/*.css` |
| `assets/logo*.svg` | 新 `public/logo.svg`（SVG 字标）+ `logo-horizontal.svg` + `favicon.svg` |
| `素材库/` | `docs/reference/menu-old.md`、`docs/reference/tabelog-reviews.md`（只读参考） |

### 7.3 新增（目标结构）

```
manyouken-site/
├─ astro.config.mjs
├─ package.json
├─ public/
│  ├─ robots.txt                 # 由脚本生成带 sitemap 行
│  ├─ img/hero/…                 # 首屏图（webp + avif）
│  ├─ img/dishes/…               # 菜品图 960/1440
│  ├─ fonts/*.woff2              # 子集化，仅 2–3 个文件
│  └─ og/og-ja.jpg, og-en.jpg
├─ src/
│  ├─ data/{menu,store,services,site}.json + schema/menu.schema.json
│  ├─ i18n/{ja,en,zh-CN,zh-TW,ko,de,fr,es,ru}.json + utils.ts
│  ├─ lib/source.ts, seo.ts, jsonld.ts, format.ts
│  ├─ layouts/Base.astro
│  ├─ components/{Header,LangSwitcher,Hero,DishCard,DishDialog,StatusBadge,
│  │              SectionTitle,ServiceTags,StoreInfo,Footer,WaveBg}.astro
│  ├─ pages/
│  │  ├─ index.astro              # 语言探测后跳转
│  │  └─ [lang]/{index,menu,store,course}.astro
│  └─ styles/{tokens,base,components}.css
├─ scripts/{migrate-menu,validate-i18n,optimize-images,gen-sitemap}.mjs
├─ vercel.json                    # 旧域名 301 + 缓存头
└─ docs/{rebuild-plan-v1.md, deploy.md, content-checklist.md}
```

页面数：4 页 × 9 语言 = **36 页**（原来的 `dish.html` 由弹层取代，不生成 1215 个菜品页）。菜单页支持 `?cat=dimsum#steam` 深链，等价于旧 `dish.html?id=` 的可分享性。

### 7.4 图片管线

- 现有 **24 张真实图** → `optimize-images.mjs` 转 webp+avif（960 / 1440 两档），文件名 slug 化。
- **111 项无图** → 不再渲染 `[Placeholder: …]`。两条路：① 默认「文字菜单」布局（菜名 + 价格 + 状态，纯排版），② 卡片用统一和纸纹样 + 菜名首字。**建议按分类决定**：点心/饮品用文字表格（更雅、更省流量），逸品/麺用图文卡。
- 首屏图片 `preload` + `fetchpriority="high"`；其余 `loading="lazy"` + 明确 `width/height` 防 CLS。

---

## 8. 页面与转化路径

| 页面 | 目标 | 关键内容 |
|---|---|---|
| `/ja/` 首页 | 3 秒内传达「香港点心 + 云吞面」并分流 | Hero、精选 6 道、三场景、店舗案内摘要、预约外链 |
| `/[lang]/menu` | 完整菜单 + 状态可见 | 分类锚点导航（セット/点心三态/麺粥飯/逸品/甜品/饮品/コース）、状态筛（售罄隐藏开关）、弹层详情、价格税込说明 |
| `/[lang]/course` | 宴会/聚餐转化 | 【和】【真】【華】+ 飲茶宴，含人数/时间/预约方式（外链 Airレジ）+「お通し」说明（若确认） |
| `/[lang]/store` | 到店 | 地址（日本橋DOLL-3 1F）、人形町駅 A5 徒歩 1 分（DAISO 右 15m）、席数明细、全席禁煙 + 後門喫煙、服务开关模块、Google マップ、電話、テイクアウト |

转化约束：**站内无预约表单**；所有 CTA 指向外部（Airレジ / Tabelog / tel:）。首页每个 CTA 都标注「外部サイトへ移動します」类提示。

---

## 9. SEO / 元数据

- 每语言独立 `title` / `description` / `canonical` / `og:*` / `twitter:card`。
- JSON-LD：
  - `Restaurant`：`name`（万葉軒 / MANYOKEN）、`address`（東京都中央区日本橋人形町3-7-10 日本橋DOLL-3 1F）、`geo`、`telephone` +81-3-6661-2268、`openingHoursSpecification`（含ランチ时段）、`servesCuisine`（香港料理・飲茶・ワンタン麺）、`priceRange`（¥1,000–¥6,000）、`sameAs`（Tabelog/Google/IG）、`hasMenu`、`acceptsReservations: false` + `potentialAction` 指向外部预约。
  - `Menu` + `MenuSection` + `MenuItem`（`offers: {price, priceCurrency:'JPY'}`），状态用 `availability`/`itemCondition` 无法表达时改在文案里写，不硬凑 schema。
  - `BreadcrumbList`。
- `sitemap.xml`（36 URL + 9 alternates）、`robots.txt`（Allow + Sitemap + 屏蔽 `/api`, `/preview`）。
- GBP 一致性清单：店名写法、地址（含「日本橋DOLL-3 1F」）、電話、営業時間、席数——四处必须与 Google 商家资料逐字一致，写进 `docs/content-checklist.md` 逐项打勾。

---

## 10. 部署与合规

- **环境变量**：`SITE_URL`（canonical 用）、`MENU_SOURCE=json|api`、`MENU_API_URL`（预留）、`ANALYTICS_ID`（可选，默认不加第三方）。
- **本地运行**：`pnpm i` → `pnpm dev`；构建检查 `pnpm build && pnpm lint:data`。
- **构建检查清单**（写进 `docs/deploy.md`）：validate-i18n 通过、36 页全 200、9 语言切换不串、`sitemap.xml` 含 36 条、Lighthouse Performance ≥ 95 / Accessibility ≥ 95 / SEO 100、LCP < 2.0s（移动 4G）、无 console 报错、无占位串。
- **旧地址跳转**：`vercel.json` 里 `redirects`：`manyoken-homepage-yc6z.vercel.app/*` → 正式域 301（保留路径）。
- **商用合规提示（会写进 deploy.md 显著位置）**：
  - Vercel **Hobby 明令禁止商业用途**，餐厅官网属商业用途 → 用 Vercel **Pro**，或 Cloudflare Pages / Netlify 等允许商用的方案（签约前自行核对当期条款）。
  - 域名注册商、托管账号、GitHub 仓库 **都应归店方名义**（店方邮箱注册），避免个人账号绑定公司资产。
  - 图片/字体的授权：菜品与店内照为店方自有；字体只用 SIL OFL 的 Noto / Inter / Shippori，不用商业字库。

---

## 11. 实施阶段与验收

| 阶段 | 内容 | 产出 | 验收 |
|---|---|---|---|
| **P0 数据层**（1 步） | 迁移脚本 `dish-data.js → menu.json`；按 §2 换价；`status`/`count`/`sort`/`allergens` 落地；`schema.json` + 校验脚本；修 5 条 `"null"` 图片 | `menu.json` + `validate-i18n` 全绿 + 旧→新价格对照报告 | 135 项结构合法；食品类价格与新菜单 100% 一致 |
| **P1 设计系统** | tokens / 字体子集 / SVG 等高线 / 字标重绘 / Base 布局 / Header / Footer；**删除 Splash** | 可跑的首页骨架 | 首屏无动画、无遮罩；LCP < 1.5s；字标与名片一致 |
| **P2 页面** | Hero A 版、6 板块首页、菜单页（分类+状态+弹层）、コース、店舗案内、服务开关 | 4 页 × ja 可跑 | 状态标签三态正确；服务项改 `enabled` 即时生效 |
| **P3 9 语言** | 补 4 语言、9 份 UI 文案、`[lang]` 路由、hreflang、切换器跳转、localStorage | 36 页静态产物 | 9 语言零漏翻；切换后 URL 与内容一致；`<html lang>` 正确 |
| **P4 SEO/部署** | JSON-LD、sitemap、robots、OG、301、deploy.md、content-checklist | 上线包 + 文档 | 结构化数据 Rich Results 测试通过；清单全勾 |

每阶段结束我会跑构建 + 自测再给你看，不会一次性丢一堆代码过来。

---

## 12. 需要你确认的事项（2026-12-05 已全部确认）

| # | 事项 | 结论（2026-12-05，店方确认） |
|---|---|---|
| 1 | 技术栈 | **选 A：Astro + 静态输出** |
| 2 | 饮品 / コース / 飲茶宴 新价 | **饮品价无变化、コース价无变化、飲茶宴无变化**（飲茶宴按旧菜单 ¥1,950） |
| 3 | 营业时间口径 | **以店方为准：平日 11:00–23:00、周末 11:00–22:00，闭店前 30 分钟最后点单**；菜品级额外时限以新菜单为准（ランチセット平日 11:00–14:00、点心炒饭/お粥等「夕食のご提供」写作 off_hours） |
| 4 | お通し / チャージ | **站内不写**。放大复核确认菜单上该处实为「営業時間」说明块，此前是误读，菜单无服务费条目 |
| 5 | 席数表述 | **保守着写：約34席（カウンター6・テーブル28）**，不写拼桌极限 40 席、不写 V 区/葉区 |
| 6 | 外部链接 | **暂无**，后续提供或由后台手动填入（`store.json > links` 全 null，填了就自动出现） |
| 7 | 域名 / 托管 | 域名未定，**做完再买**；托管扣费绑店长私人信用卡 → 正式商用须用允许商用的付费方案（见 §10） |
| 8 | 商品结构 | **确认无错**：`蟹味噌入り海老の焼売` 下架，`極上メンマ`/`王さんのマーボー豆腐`/`蒸し鶏肉麺`/`名物ワンタンスープ`/`海老と彩野菜の四川風仕立て`/ランチセット追加 3 款 上架 |

**仍需店长上线前最后核对（不阻塞开发）**

- 火曜定休是否维持（现 `hours.closedDays: ["tuesday"]`）
- 郵便番号与緯度経度（JSON-LD 的 `postalCode` / `geo` 目前缺，填上才能满分）
- 「海老と彩野菜の四川風仕立て ¥1,100」与「鶏肉と彩野菜 ¥1,500」价差反常，照片边缘略糊，复核一次
- 外部链接（预约 / Tabelog / Google 商家 / Instagram）
