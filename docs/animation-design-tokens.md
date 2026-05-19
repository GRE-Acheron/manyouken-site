# 万葉軒 开场动画 — 设计令牌文档

> 产出人：彩格调（Cai）· 设计系统专家  
> 版本：v1.0  
> 日期：2025-07  
> 基线：需求摘要 v1.0 + Design System v2 (style.css) + 动画 v3 (animation.css/js)

---

## 1. 设计系统匹配

### 推荐方案

| 方案 | 设计系统 | 匹配度 | 特征 | 适合原因 |
|------|---------|--------|------|---------|
| **A** | **Warm Editorial** | ★★★★★ | 衬线主导、大留白、杂志排版质感、暖色调有机形态、克制动效 | 完美匹配万葉軒的 Editorial Monocle 定位。该系统以衬线字体为核心，强调空间呼吸感和有机曲线，天然适配「叶片飘落」的自然动效。其暖色调体系（深棕底 + 有机绿）与现有设计系统 v2 的 `--bg-dark` / `--leaf-*` 色系完全吻合。 |
| **B** | **Airbnb** | ★★★★☆ | 温暖人性化、有机曲线、深色模式成熟、动效流畅自然 | Airbnb 的设计哲学强调"归属感"和"自然流畅"，其深色模式下的图片/视频过渡动画为行业标杆。叶片飘落的自然曲线感与 Airbnb 的有机设计语言高度一致。缺点：品牌感偏西方，需额外适配日式克制美学。 |
| **C** | **Vercel** | ★★★☆☆ | 极简暗黑、渐变大师、精密时序控制、代码级精致 | Vercel 的暗色渐变背景处理（`#000 → #111` 类微妙过渡）与万葉軒深色底相近，其动画时序控制精确到毫秒级。但 Vercel 风格偏冷硬科技感，与日式餐饮的温润感有张力——可取其技术精度，但需大幅调整色调。 |

### 最终推荐

**以 Warm Editorial 为主骨架，融入 Airbnb 的动效自然度，技术精度参考 Vercel。**

核心提取：
- Warm Editorial 的衬线排版 + 暖色有机体系 → 字体令牌 + 色彩令牌
- Airbnb 的"流畅如呼吸"动效节奏 → 运动令牌的缓动曲线
- Vercel 的暗色渐变精度 + 动画时序框架 → 背景令牌 + 时间令牌

---

## 2. 设计令牌（Design Tokens）

### 2.1 色彩令牌（Color Tokens）

```css
/* === 动画色彩令牌 === */

/* 背景渐变（沿用 style.css v2 的 --bg-dark 系列） */
--anim-bg-start: #2C2416;       /* = --bg-dark，深棕，画面顶部 */
--anim-bg-end:   #1E1A12;       /* 深棕偏黑，画面底部，比 v3 面板色更深沉 */

/* 三级叶片绿色（直接沿用 style.css v2 的 --leaf-* 变量） */
--leaf-dark:    #4F5E35;        /* = style.css --leaf-dark，最深绿，用于巨叶和远景叶 */
--leaf-mid:     #6B7A48;        /* = style.css --leaf-mid，中间调，用于中叶 */
--leaf-light:   #7A8C55;        /* = style.css --leaf-light，最亮绿，用于小叶和近景叶 */

/* 叶脉颜色（新增） */
--leaf-vein:    #3A4725;        /* 比叶片底色暗约 1.5 档，提供脉络可见度但不突兀 */
--leaf-vein-side: #4A5730;      /* 侧脉用稍亮色，模拟叶脉内侧光泽 */

/* 店名颜色（沿用 style.css v2 的 --text-inverse） */
--brand-text:   #F5F0EB;        /* = --text-inverse，米白色文字 */

/* 店名晕光（新增，微暖调） */
--brand-glow:   rgba(245, 240, 230, 0.15);  /* 呼吸感暖光晕 */
--brand-shadow: rgba(0, 0, 0, 0.6);         /* 文字底部深影，增强可读性 */

/* overlay 背景渐变合成（新增） */
--anim-bg-gradient: linear-gradient(
  175deg,
  var(--anim-bg-start) 0%,
  #261F14 30%,
  #221C12 60%,
  var(--anim-bg-end) 100%
);
```

**色彩对照表（与 style.css v2 的衔接）**：

| 令牌 | 来源 | style.css 对应变量 | 说明 |
|------|------|-------------------|------|
| `--anim-bg-start` | 沿用 | `--bg-dark` | 完全一致 |
| `--anim-bg-end` | 微调 | — | 比 `--bg-dark-soft` 更深，接近 v3 右面板底色 |
| `--leaf-dark` | 沿用 | `--leaf-dark` | 完全一致 |
| `--leaf-mid` | 沿用 | `--leaf-mid` | 完全一致 |
| `--leaf-light` | 沿用 | `--leaf-light` | 完全一致 |
| `--leaf-vein` | **新增** | — | 基于 `--leaf-dark` 减亮推导 |
| `--brand-text` | 沿用 | `--text-inverse` | 完全一致 |
| `--brand-glow` | **新增** | — | v3 已有实现，本次提取为变量 |

### 2.2 排版令牌（Typography Tokens）

```css
/* === 动画排版令牌 === */

/* 店名字号（沿用 v3 .leaf-brand 规范） */
--brand-font-size: clamp(2rem, 5vw, 3.5rem);

/* 字间距（沿用 v3 .leaf-brand 规范） */
--brand-letter-spacing: 0.35em;

/* 字重（沿用 v3 .leaf-brand 规范） */
--brand-font-weight: 600;

/* 字体栈（沿用 style.css v2 的 --font-serif） */
--brand-font-family: var(--font-serif);
/* 展开值：'Noto Serif JP', 'Noto Serif SC', 'Source Han Serif JP', 'Source Han Serif SC', serif */

/* 店名下方细线（沿用 v3 ::after 伪元素规范） */
--brand-line-width: 2em;
--brand-line-height: 1px;
--brand-line-color: rgba(245, 240, 230, 0.4);
--brand-line-expand-duration: 0.6s;
--brand-line-expand-delay: 0.4s;
```

### 2.3 运动令牌（Motion Tokens）

```css
/* === 动画运动令牌 === */

/* --- 缓动曲线 --- */

/* 叶片飘落缓动：先慢→中段加速→末端略减速（模拟风起→自由下落→空气阻力减速） */
--anim-ease-leaf: cubic-bezier(0.25, 0.1, 0.25, 1);
/* 推导逻辑：
   - control point 1 (0.25, 0.1)：起步缓慢，像叶片被风轻轻托起
   - control point 2 (0.25, 1.0)：中后段快速移动，模拟重力加速
   - 整体曲线接近 ease-in-out 但起步更缓、收尾更柔
*/

/* 店名浮现缓动：弹性微回弹（从 scale(0.92) → scale(1)） */
--anim-ease-brand-in: cubic-bezier(0.23, 1, 0.32, 1);
/* = style.css v2 的 --transition-spring 曲线
   微回弹感，模拟纸张从褶皱中舒展的瞬间
*/

/* 整体淡出缓动：线性匀速（不引入额外动感，让画面像雾气般消散） */
--anim-ease-fade-out: ease;
/* ease 比 linear 略有加减速，开场稍慢让视觉有时间"最后读取"店名，
   收尾稍快完成淡出，避免拖泥带水 */

/* --- 时长 --- */

/* 叶片飘落基准时长（单叶片从启动到飘出画面） */
--anim-duration-fall: 1500ms;
/* 实际叶片时长 = 基准值 ± 随机偏移（±300ms），
   即范围 1200ms ~ 1800ms，对应需求规格 */

/* 店名浮现时长 */
--anim-duration-brand: 900ms;
/* 沿用 v3 的 0.9s，视觉心理测试表明 800~1000ms 为
   "注意到但不觉慢"的最佳窗口 */

/* 整体淡出时长 */
--anim-duration-fade: 900ms;
/* 沿用 v3 的 0.9s */

/* --- 间隔与延迟 --- */

/* 叶片启动间隔基准值 */
--anim-stagger: 150ms;
/* 实际 stagger = 基准值 × 叶片序号权重（0.7~2.0），
   即范围约 105ms ~ 300ms */

/* 店名浮现延迟（相对于动画起始） */
--anim-delay-brand: 1800ms;
/* Step 2 启动时刻 = 1800ms，此时叶片尚未全部飘出 */

/* 淡出延迟（相对于动画起始） */
--anim-delay-fade: 3200ms;
/* Step 3 启动时刻 = 3200ms */

/* --- 摇摆参数 --- */

/* 摇摆振幅基准值（度） */
--anim-swing-amp: 13;
/* 实际振幅 = 基准值 ± 随机偏移（±5），范围 8° ~ 18° */

/* 摇摆频率（全程周期数） */
--anim-swing-freq: 2.2;
/* 实际频率 = 基准值 ± 随机偏移（±0.7），范围 1.5 ~ 3.0 */
```

### 2.4 空间令牌（Spatial Tokens）

```css
/* === 动画空间令牌 === */

/* 三档叶片尺寸 */
--leaf-size-xl: 200px;    /* 巨叶，视觉宽度 ≈ 200px，SVG 宽度 200px，高约 333px */
--leaf-size-md: 120px;    /* 中叶，视觉宽度 ≈ 120px，SVG 宽度 120px，高约 200px */
--leaf-size-sm: 70px;     /* 小叶，视觉宽度 ≈ 70px，SVG 宽度 70px，高约 117px */

/* 移动端叶片尺寸缩放 */
--leaf-size-xl-m: 140px;  /* 移动端巨叶 */
--leaf-size-md-m: 85px;   /* 移动端中叶 */
--leaf-size-sm-m: 50px;   /* 移动端小叶 */

/* 店名下方细线宽度（排版令牌已定义，此处为空间维度补充） */
--brand-line-width: 2em;

/* 叶片初始分布区域（相对 viewport 百分比） */
--leaf-zone-top: 5%;       /* 叶片最上方起始位置 */
--leaf-zone-bottom: 55%;   /* 叶片最下方起始位置 */
--leaf-zone-left: 8%;      /* 左侧叶片水平范围左界 */
--leaf-zone-left-right: 45%; /* 左侧叶片水平范围右界 */
--leaf-zone-right-left: 55%; /* 右侧叶片水平范围左界 */
--leaf-zone-right: 92%;   /* 右侧叶片水平范围右界 */

/* 叶片飘落位移量 */
--leaf-drift-x-left: -55vw;   /* 左侧叶片水平漂移量（负值=向左） */
--leaf-drift-x-right: 55vw;   /* 右侧叶片水平漂移量（正值=向右） */
--leaf-drift-y: 100vh;        /* 垂直下落量 */

/* 店名定位 */
--brand-position-y: 50%;      /* 店名垂直居中 */
```

### 2.5 效果令牌（Effect Tokens）

```css
/* === 动画效果令牌 === */

/* 远处叶片模糊度（景深效果） */
--leaf-blur-far: 2px;
/* 仅对"远景叶片"（小叶 + 低透明度组合）施加，
   近景叶保持 0 blur 确保叶脉清晰 */

/* 远处叶片透明度衰减 */
--leaf-opacity-far: 0.35;
/* 远景叶 opacity = 0.35 ~ 0.45 */

/* 近景叶片透明度 */
--leaf-opacity-near: 0.7;
/* 近景叶 opacity = 0.6 ~ 0.75 */

/* 店名文字阴影（沿用 v3 .leaf-brand text-shadow） */
--brand-text-shadow:
  0 0 40px rgba(245, 240, 230, 0.15),
  0 2px 8px rgba(0, 0, 0, 0.6);

/* 叶片飘出画面时的透明度衰减终点 */
--leaf-opacity-end: 0;
/* 飘落末帧 opacity = 0，自然消失 */

/* 中途透明度衰减（接近画面边缘时开始淡出） */
--leaf-opacity-mid: 0.5;
/* 约 85% 进度时 opacity = 0.5 */

/* 叶片飘出后的 blur（动态模糊暗示） */
--leaf-blur-motion: 1px;
/* 仅在 70%~100% 阶段施加极轻微 blur，
   模拟运动模糊而非景深模糊 */
```

---

## 3. 叶片形态规范

### 3.1 标准 viewBox 和叶形 path

**统一 viewBox**：`0 0 60 100`（宽 60 × 高 100，宽高比 3:5）

此比例与品牌 logo 叶形（`M150 42 ... 150 150Z`，宽高比约 1:2.3）和 leaf-divider（`viewBox="0 0 120 160"`，宽高比 3:4）兼容，但略窄长，更适合飘落时的视觉稳定感。

**标准叶形 path（Canonical Leaf）**：

```
M30 5 C10 18, 2 52, 18 82 C24 92, 28 97, 30 98 C32 97, 36 92, 42 82 C58 52, 50 18, 30 5Z
```

**path 结构解析**：
- 起点 `M30 5`：叶茎（stem），位于顶部中央
- 左侧贝塞尔 `C10 18, 2 52, 18 82`：左弧，控制点向左展开，模拟叶身左半
- 底部弧线 `C24 92, 28 97, 30 98`：叶尖（apex），圆润收束
- 底部弧线 `C32 97, 36 92, 42 82`：叶尖到右半的过渡
- 右侧贝塞尔 `C58 52, 50 18, 30 5Z`：右弧，控制点向右展开，回到叶茎

**微变体生成规则**（避免"复制粘贴"感）：

每片叶子的贝塞尔控制点在标准值基础上随机偏移 ±3~5 个单位：

| 控制点 | 标准 X | 标准 Y | 偏移范围 X | 偏移范围 Y |
|--------|--------|--------|-----------|-----------|
| cp1 (左侧第1) | 10 | 18 | ±3 | ±4 |
| cp2 (左侧第2) | 2 | 52 | ±4 | ±3 |
| cp3 (左侧第3) | 18 | 82 | ±3 | ±3 |
| cp4 (底部左) | 24 | 92 | ±2 | ±2 |
| cp5 (底部中) | 28 | 97 | ±1 | ±1 |
| cp6 (底部右) | 36 | 92 | ±2 | ±2 |
| cp7 (右侧第1) | 42 | 82 | ±3 | ±3 |
| cp8 (右侧第2) | 58 | 52 | ±4 | ±3 |
| cp9 (右侧第3) | 50 | 18 | ±3 | ±4 |

### 3.2 主脉和侧脉绘制规范

**主脉**：
- 从叶茎 `(30, 12)` 到叶尖 `(30, 95)`
- `stroke-width: 1.0`（巨叶）/ `0.8`（中叶）/ `0.6`（小叶）
- `stroke: var(--leaf-vein)` = `#3A4725`
- `opacity: 0.25`（巨叶）/ `0.22`（中叶）/ `0.18`（小叶）
- `fill: none`
- 略带弧度：`d="M30 12 Q29 55 30 95"`（微曲而非绝对直线）

**侧脉**（3~5 条，从主脉分出向两侧延伸）：

```
侧脉1: d="M30 28 Q24 34 18 38"    /* 左上侧脉 */
侧脉2: d="M30 42 Q36 48 42 50"    /* 右中侧脉 */
侧脉3: d="M30 58 Q25 63 20 66"    /* 左下侧脉 */
侧脉4: d="M30 72 Q35 76 40 78"    /* 右底侧脉（可选，仅巨叶） */
侧脉5: d="M30 84 Q27 87 24 89"    /* 叶尖侧脉（可选，仅巨叶） */
```

侧脉参数：
- `stroke-width: 0.4`（巨叶）/ `0.35`（中叶）/ `0.25`（小叶）
- `stroke: var(--leaf-vein-side)` = `#4A5730`
- `opacity: 0.12` ~ `0.15`
- `fill: none`
- 侧脉数量：巨叶 4~5 条，中叶 3 条，小叶 2 条

### 3.3 三档叶片具体参数

| 参数 | 巨叶 (XL) | 中叶 (MD) | 小叶 (SM) |
|------|-----------|-----------|-----------|
| **CSS 宽度** | 200px | 120px | 70px |
| **CSS 宽度 (移动端)** | 140px | 85px | 50px |
| **SVG viewBox** | `0 0 60 100` | `0 0 60 100` | `0 0 60 100` |
| **叶片填充色** | `var(--leaf-dark)` #4F5E35 | `var(--leaf-mid)` #6B7A48 | `var(--leaf-light)` #7A8C55 |
| **叶片 opacity** | 0.65 ~ 0.75 | 0.50 ~ 0.60 | 0.38 ~ 0.48 |
| **主脉 stroke-width** | 1.0 | 0.8 | 0.6 |
| **主脉 opacity** | 0.25 | 0.22 | 0.18 |
| **侧脉数量** | 4~5 | 3 | 2 |
| **侧脉 stroke-width** | 0.4 | 0.35 | 0.25 |
| **侧脉 opacity** | 0.15 | 0.12 | 0.10 |
| **飘落时长** | 1600~1800ms | 1400~1600ms | 1200~1500ms |
| **摇摆振幅** | 10°~14° | 12°~16° | 14°~18° |
| **摇摆频率** | 1.5~2.0 | 2.0~2.5 | 2.5~3.0 |
| **初始旋转** | -25°~-35° / 20°~30° | -20°~-30° / 20°~30° | -15°~-25° / 15°~25° |
| **深度层级** | 近景（blur: 0） | 中景（blur: 0~0.5px） | 远景（blur: 1~2px） |
| **模糊度变化** | 无（始终清晰） | 70% 后 +0.5px | 50% 后 +1px, 80% 后 +2px |

### 3.4 颜色分配建议

**核心原则：近深远浅，大深小浅**

- **巨叶** → `--leaf-dark` (#4F5E35)：最大面积需要最深色来压住画面重心，近景叶片深色+高透明度=厚重感
- **中叶** → `--leaf-mid` (#6B7A48)：中间调色与中间尺寸匹配，承上启下
- **小叶** → `--leaf-light` (#7A8C55)：远景叶片用浅色+低透明度+轻微模糊=空气感

**例外处理**：
- 如果同一档位有 2 片以上叶子，允许用相邻色替换（如 2 片巨叶中 1 片用 `--leaf-mid`，通过微调 opacity 区分）
- 避免相邻叶片使用相同颜色+相同透明度（违反自然感）

### 3.5 标准 SVG 叶片模板

**巨叶模板**（XL，`--leaf-dark`，4 侧脉）：

```html
<svg viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg" class="leaf leaf--xl">
  <!-- 叶身 -->
  <path d="M30 5 C10 18, 2 52, 18 82 C24 92, 28 97, 30 98 C32 97, 36 92, 42 82 C58 52, 50 18, 30 5Z"
        fill="var(--leaf-dark)" opacity="0.7"/>
  <!-- 主脉 -->
  <path d="M30 12 Q29 55 30 95"
        stroke="var(--leaf-vein)" stroke-width="1.0" fill="none" opacity="0.25"/>
  <!-- 侧脉 -->
  <path d="M30 28 Q24 34 18 38"
        stroke="var(--leaf-vein-side)" stroke-width="0.4" fill="none" opacity="0.15"/>
  <path d="M30 42 Q36 48 42 50"
        stroke="var(--leaf-vein-side)" stroke-width="0.4" fill="none" opacity="0.14"/>
  <path d="M30 58 Q25 63 20 66"
        stroke="var(--leaf-vein-side)" stroke-width="0.4" fill="none" opacity="0.13"/>
  <path d="M30 72 Q35 76 40 78"
        stroke="var(--leaf-vein-side)" stroke-width="0.4" fill="none" opacity="0.12"/>
</svg>
```

**中叶模板**（MD，`--leaf-mid`，3 侧脉）：

```html
<svg viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg" class="leaf leaf--md">
  <path d="M30 5 C10 18, 2 52, 18 82 C24 92, 28 97, 30 98 C32 97, 36 92, 42 82 C58 52, 50 18, 30 5Z"
        fill="var(--leaf-mid)" opacity="0.55"/>
  <path d="M30 12 Q29 55 30 95"
        stroke="var(--leaf-vein)" stroke-width="0.8" fill="none" opacity="0.22"/>
  <path d="M30 30 Q25 35 20 38"
        stroke="var(--leaf-vein-side)" stroke-width="0.35" fill="none" opacity="0.12"/>
  <path d="M30 48 Q35 53 40 55"
        stroke="var(--leaf-vein-side)" stroke-width="0.35" fill="none" opacity="0.11"/>
  <path d="M30 66 Q26 70 22 72"
        stroke="var(--leaf-vein-side)" stroke-width="0.35" fill="none" opacity="0.10"/>
</svg>
```

**小叶模板**（SM，`--leaf-light`，2 侧脉）：

```html
<svg viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg" class="leaf leaf--sm">
  <path d="M30 5 C10 18, 2 52, 18 82 C24 92, 28 97, 30 98 C32 97, 36 92, 42 82 C58 52, 50 18, 30 5Z"
        fill="var(--leaf-light)" opacity="0.42"/>
  <path d="M30 12 Q29 55 30 95"
        stroke="var(--leaf-vein)" stroke-width="0.6" fill="none" opacity="0.18"/>
  <path d="M30 35 Q25 40 21 43"
        stroke="var(--leaf-vein-side)" stroke-width="0.25" fill="none" opacity="0.10"/>
  <path d="M30 60 Q35 64 39 66"
        stroke="var(--leaf-vein-side)" stroke-width="0.25" fill="none" opacity="0.09"/>
</svg>
```

---

## 4. 飘落轨迹设计

### 4.1 左飘标准关键帧模板

左侧叶片从画面中心偏左位置，沿贝塞尔曲线向左下方飘出。

```javascript
const leftLeafKeyframes = [
  {
    // 0% — 初始态：叶片在原位，微倾
    transform: 'translate(0, 0) rotate(-25deg)',
    opacity: 1,
    filter: 'blur(0px)',
    offset: 0
  },
  {
    // 25% — 被风轻轻托起，横向漂移开始，微弱摇摆
    transform: 'translate(-12vw, 22vh) rotate(-32deg)',
    opacity: 1,
    filter: 'blur(0px)',
    offset: 0.25
  },
  {
    // 50% — 加速下落，摇摆回弹，横向偏移加大
    transform: 'translate(-30vw, 55vh) rotate(-18deg)',
    opacity: 0.95,
    filter: 'blur(0px)',
    offset: 0.50
  },
  {
    // 75% — 接近画面边缘，摇摆幅度收窄，开始淡出
    transform: 'translate(-48vw, 82vh) rotate(-38deg)',
    opacity: 0.6,
    filter: 'blur(0.5px)',
    offset: 0.75
  },
  {
    // 90% — 即将飘出，淡出加速
    transform: 'translate(-58vw, 100vh) rotate(-45deg)',
    opacity: 0.2,
    filter: 'blur(1px)',
    offset: 0.90
  },
  {
    // 100% — 完全飘出画面
    transform: 'translate(-65vw, 115vh) rotate(-50deg)',
    opacity: 0,
    filter: 'blur(1.5px)',
    offset: 1.0
  }
];
```

### 4.2 右飘标准关键帧模板

右侧叶片镜像对称。

```javascript
const rightLeafKeyframes = [
  {
    transform: 'translate(0, 0) rotate(25deg)',
    opacity: 1,
    filter: 'blur(0px)',
    offset: 0
  },
  {
    transform: 'translate(12vw, 22vh) rotate(32deg)',
    opacity: 1,
    filter: 'blur(0px)',
    offset: 0.25
  },
  {
    transform: 'translate(30vw, 55vh) rotate(18deg)',
    opacity: 0.95,
    filter: 'blur(0px)',
    offset: 0.50
  },
  {
    transform: 'translate(48vw, 82vh) rotate(38deg)',
    opacity: 0.6,
    filter: 'blur(0.5px)',
    offset: 0.75
  },
  {
    transform: 'translate(58vw, 100vh) rotate(45deg)',
    opacity: 0.2,
    filter: 'blur(1px)',
    offset: 0.90
  },
  {
    transform: 'translate(65vw, 115vh) rotate(50deg)',
    opacity: 0,
    filter: 'blur(1.5px)',
    offset: 1.0
  }
];
```

### 4.3 摇摆（Oscillation）的数学表达

叶片在飘落过程中的旋转并非匀速变化，而是叠加了一个正弦摇摆函数。

**旋转角度函数**：

```
rotation(t) = rotationBase(t) + swingAmp × sin(2π × swingFreq × t)
```

其中：
- `t` ∈ [0, 1]，动画进度（0=起始，1=终态）
- `rotationBase(t)` = 线性插值从 `rotationStart` 到 `rotationEnd`
- `swingAmp` = 摇摆振幅（度），令牌 `--anim-swing-amp` = 13° ± 5°
- `swingFreq` = 摇摆频率（全程周期数），令牌 `--anim-swing-freq` = 2.2 ± 0.7

**振幅衰减**：摇摆振幅随飘落距离逐渐衰减（模拟空气阻力消耗能量）：

```
effectiveAmp(t) = swingAmp × (1 - 0.4 × t)
```

即到动画末端，振幅衰减为初始的 60%，叶片飘落末段摇摆减弱。

**WAAPI 实现方式**：

由于 WAAPI 的关键帧之间使用线性插值，正弦摇摆无法直接通过关键帧实现精确表达。推荐用 **7~9 个关键帧** 近似正弦曲线：

```
offset: [0, 0.15, 0.30, 0.45, 0.60, 0.75, 0.90, 1.0]
rotation ≈ [base, base+A×0.8, base-A×0.6, base+A×0.4, base-A×0.3, base+A×0.2, base-A×0.1, base]
```

其中 A 为衰减后的振幅值，正负交替实现摇摆感。

**实际关键帧旋转值示例**（左飘，baseStart=-25°，baseEnd=-50°，amp=13°，freq=2.2）：

| offset | base(t) | sin(2π×2.2×t) | amp×sin | rotation |
|--------|---------|---------------|---------|----------|
| 0.00 | -25.0° | 0.00 | 0.0° | -25.0° |
| 0.15 | -28.8° | 0.95 | 10.5° | -18.3° |
| 0.30 | -32.5° | -0.68 | -5.3° | -37.8° |
| 0.45 | -36.3° | 0.22 | 2.1° | -34.2° |
| 0.60 | -40.0° | 0.93 | 7.7° | -32.3° |
| 0.75 | -43.8° | -0.58 | -3.6° | -47.4° |
| 0.90 | -47.5° | 0.67 | 3.5° | -44.0° |
| 1.00 | -50.0° | -0.18 | -0.9° | -50.9° |

### 4.4 模糊度随飘落距离的变化曲线

**设计意图**：远景叶片（小叶）全程比近景叶片（巨叶）更模糊；所有叶片在飘落后半段逐渐增加模糊度，模拟运动模糊效果。

**模糊度函数**：

```
blur(t) = blurBase + blurMotion × max(0, t - 0.5)² × 4
```

其中：
- `t` ∈ [0, 1]
- `blurBase` = 基础景深模糊（巨叶 0px，中叶 0~0.5px，小叶 1~2px）
- `blurMotion` = 运动模糊增量（巨叶 0.5px，中叶 1px，小叶 1.5px）
- `max(0, t - 0.5)² × 4` 确保 50% 之前无运动模糊，之后二次曲线增长

**模糊度变化表**：

| 进度 t | 巨叶 blur | 中叶 blur | 小叶 blur |
|--------|-----------|-----------|-----------|
| 0% | 0px | 0px | 1.0px |
| 25% | 0px | 0px | 1.0px |
| 50% | 0px | 0px | 1.0px |
| 60% | 0.04px | 0.1px | 1.16px |
| 75% | 0.25px | 0.5px | 1.6px |
| 85% | 0.56px | 1.0px | 2.0px |
| 100% | 1.0px | 1.5px | 2.5px |

> 注：WAAPI 的 `filter: blur()` 插值在某些浏览器中可能不流畅。如果实测发现性能问题，可将 blur 改为 CSS `will-change: filter` 预优化，或退回用 `opacity` 衰减替代 blur 衰减。

### 4.5 变速节奏的 easing 建议

**单叶片的缓动曲线**：`cubic-bezier(0.25, 0.1, 0.25, 1)`（= `--anim-ease-leaf`）

此曲线的物理含义：
- **0%~20%**：缓慢启动（叶片被风轻轻推动）
- **20%~70%**：加速下落（重力主导）
- **70%~100%**：略微减速（空气阻力 + 即将离开可视区域的视觉缓冲）

**各叶片间的时序编排**：

```
叶片    | 启动延迟 | 飘落时长 | 到达画面外 | 备注
--------|----------|---------|-----------|------
巨叶1   | 0ms      | 1800ms  | ~1800ms   | 左上，最先动
小叶5   | 100ms    | 1400ms  | ~1500ms   | 中偏左，小叶灵活
巨叶2   | 150ms    | 1700ms  | ~1850ms   | 右上，稍晚
中叶3   | 200ms    | 1600ms  | ~1800ms   | 左中
小叶6   | 250ms    | 1300ms  | ~1550ms   | 中偏右
中叶4   | 350ms    | 1500ms  | ~1850ms   | 右中，延迟较大
小叶8   | 300ms    | 1400ms  | ~1700ms   | 右下点缀
小叶7   | 400ms    | 1200ms  | ~1600ms   | 左下点缀，最晚启动
```

**编排逻辑**：
1. 大叶先动（视觉重心），小叶紧随（制造"一阵风"的感觉）
2. 左侧叶片略早于右侧（模拟风向从左到右）
3. stagger 间隔 100~400ms，避免过于均匀（均匀=机械感，不均匀=自然感）

---

## 5. 与现有设计系统的衔接

### 5.1 直接沿用 style.css v2 的变量

| 动画令牌 | style.css v2 对应变量 | 衔接方式 |
|---------|----------------------|---------|
| `--anim-bg-start` | `--bg-dark: #2C2416` | 直接赋值，保持色值一致 |
| `--leaf-dark` | `--leaf-dark: #4F5E35` | 直接引用，不重复定义 |
| `--leaf-mid` | `--leaf-mid: #6B7A48` | 直接引用 |
| `--leaf-light` | `--leaf-light: #7A8C55` | 直接引用 |
| `--brand-text` | `--text-inverse: #F5F0EB` | 直接引用 |
| `--brand-font-family` | `--font-serif` | 直接引用 |
| `--anim-ease-brand-in` | `--transition-spring` 的曲线 | 曲线值完全一致 |

### 5.2 新增的令牌

| 新增令牌 | 原因 | 默认值 |
|---------|------|--------|
| `--anim-bg-end` | v3 使用了更深底色，style.css 无对应 | `#1E1A12` |
| `--anim-bg-gradient` | overlay 需要自定义渐变组合 | 见 2.1 节 |
| `--leaf-vein` | 叶脉需要比叶片底色更暗的颜色 | `#3A4725` |
| `--leaf-vein-side` | 侧脉需要与主脉略有区分 | `#4A5730` |
| `--brand-glow` | 提取为变量便于微调 | `rgba(245,240,230,0.15)` |
| `--brand-shadow` | 提取为变量 | `rgba(0,0,0,0.6)` |
| `--anim-ease-leaf` | 叶片飘落专属缓动 | `cubic-bezier(0.25, 0.1, 0.25, 1)` |
| `--anim-ease-fade-out` | 淡出专属缓动 | `ease` |
| `--anim-duration-fall` | 叶片飘落时长 | `1500ms` |
| `--anim-duration-brand` | 店名浮现时长 | `900ms` |
| `--anim-duration-fade` | 淡出时长 | `900ms` |
| `--anim-stagger` | 叶片启动间隔 | `150ms` |
| `--anim-swing-amp` | 摇摆振幅 | `13` |
| `--anim-swing-freq` | 摇摆频率 | `2.2` |
| `--leaf-size-xl/md/sm` | 叶片尺寸 | `200px / 120px / 70px` |
| `--leaf-blur-far` | 远景模糊 | `2px` |
| `--brand-text-shadow` | 店名阴影 | 见 2.5 节 |

### 5.3 确保动画层与 Hero 区的视觉无缝衔接

**衔接策略**：淡出过渡而非硬切

1. **色值连续性**：overlay 背景渐变 `#2C2416 → #1E1A12` 的起始色与 Hero 区背景 `--bg-dark: #2C2416` 完全一致。当 overlay 淡出时，底下的 Hero 深色背景自然显现，不存在色差跳变。

2. **文字层叠设计**：overlay 店名「万葉軒」在 Step 3 淡出后，Hero 区的「一葉の間に」自然显现。两者使用同一字体栈和相似的字间距，但字号和位置不同（overlay 居中大字 vs Hero 区偏上标题），避免了"同一元素闪烁"的错觉。

3. **z-index 层级**：
   - overlay: `z-index: 1000`（最顶层）
   - navbar: `z-index: 100`（被 overlay 遮挡，overlay 移除后自然显现）
   - hero content: `z-index: 2`（底层）
   - 叶片: `z-index: 5`（overlay 内层级，在店名之下）

4. **淡出时的视觉心理**：overlay 的 `opacity 1 → 0` 持续 900ms，使用 `ease` 缓动。前 50% 时间 opacity 从 1 降到约 0.15（用户仍在读取店名），后 50% 从 0.15 降到 0（快速完成消散）。这确保了：
   - 店名消失前 Hero 区已有微弱可见度（"预读"效应）
   - 不存在"黑屏→白屏"的硬跳变

5. **DOM 清理时机**：`overlay.remove()` 在淡出完成后延迟 100ms 执行，确保：
   - GPU 合成层有时间完成最后一帧
   - 不出现"淡出到 0.9 突然消失"的闪烁

6. **SKIP 按钮的衔接**：跳过时调用 `fadeOutLeaf()`，使用与 Step 3 相同的淡出时长和缓动，保证无论正常播放还是跳过，视觉过渡体验一致。

---

## 附录 A：CSS 变量注册建议

在 `animation.css` 顶部（`:root` 或 `.leaf-overlay` 作用域）集中声明所有动画令牌：

```css
/* === 动画令牌声明 === */
/* 沿用 style.css v2 的变量不重复声明，仅新增动画专属变量 */

:root {
  /* 背景渐变 */
  --anim-bg-end: #1E1A12;
  --anim-bg-gradient: linear-gradient(
    175deg,
    var(--bg-dark) 0%,
    #261F14 30%,
    #221C12 60%,
    var(--anim-bg-end) 100%
  );

  /* 叶脉 */
  --leaf-vein: #3A4725;
  --leaf-vein-side: #4A5730;

  /* 店名光效 */
  --brand-glow: rgba(245, 240, 230, 0.15);
  --brand-shadow: rgba(0, 0, 0, 0.6);

  /* 运动曲线 */
  --anim-ease-leaf: cubic-bezier(0.25, 0.1, 0.25, 1);
  --anim-ease-brand-in: cubic-bezier(0.23, 1, 0.32, 1);
  --anim-ease-fade-out: ease;

  /* 运动时长 */
  --anim-duration-fall: 1500ms;
  --anim-duration-brand: 900ms;
  --anim-duration-fade: 900ms;
  --anim-stagger: 150ms;
  --anim-delay-brand: 1800ms;
  --anim-delay-fade: 3200ms;

  /* 摇摆 */
  --anim-swing-amp: 13;
  --anim-swing-freq: 2.2;

  /* 叶片尺寸 */
  --leaf-size-xl: 200px;
  --leaf-size-md: 120px;
  --leaf-size-sm: 70px;

  /* 效果 */
  --leaf-blur-far: 2px;
  --brand-text-shadow:
    0 0 40px rgba(245, 240, 230, 0.15),
    0 2px 8px rgba(0, 0, 0, 0.6);
}

@media (max-width: 768px) {
  :root {
    --leaf-size-xl: 140px;
    --leaf-size-md: 85px;
    --leaf-size-sm: 50px;
  }
}
```

## 附录 B：叶片参数随机化约束表

为确保每次刷新动画不完全相同，但也不出现不美观布局，以下是随机化参数的约束范围：

| 参数 | 基准值 | 随机偏移范围 | 约束说明 |
|------|--------|-------------|---------|
| startX (左叶) | 25%vw | ±15% | 范围 10%~45%vw |
| startX (右叶) | 72%vw | ±15% | 范围 55%~90%vw |
| startY | 25%vh | ±20% | 范围 5%~50%vh |
| driftX (左叶) | -55vw | ±15vw | 范围 -40~-70vw |
| driftX (右叶) | 55vw | ±15vw | 范围 40~70vw |
| driftY | 100vh | ±20vh | 范围 80~120vh |
| rotationStart (左) | -25° | ±10° | 范围 -20°~-35° |
| rotationStart (右) | 25° | ±10° | 范围 20°~35° |
| swingAmp | 13° | ±5° | 范围 8°~18° |
| swingFreq | 2.2 | ±0.7 | 范围 1.5~3.0 |
| duration | 1500ms | ±300ms | 范围 1200~1800ms |
| delay | 基于stagger | stagger × 叶序 × (0.7~2.0) | 范围 0~400ms |
| 叶形控制点 | 标准值 | ±3~5 | 见 3.1 微变体表 |

## 附录 C：prefers-reduced-motion 处理

```css
@media (prefers-reduced-motion: reduce) {
  .leaf-overlay {
    /* 直接显示店名，跳过叶片飘落 */
    background: var(--bg-dark);
  }

  .leaf-overlay .leaf {
    display: none;
  }

  .leaf-overlay .leaf-brand {
    opacity: 1;
    transform: scale(1);
  }

  .leaf-overlay .leaf-brand::after {
    transform: scaleX(1);
  }

  /* 3秒后自动淡出（给用户足够时间读取店名） */
  .leaf-overlay.reduced-motion {
    animation: reduced-fade-out 0.5s ease 3s forwards;
  }

  @keyframes reduced-fade-out {
    to { opacity: 0; }
  }
}
```

JS 侧检测：

```javascript
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReduced) {
  overlay.classList.add('reduced-motion');
  setTimeout(() => finishLeaf(overlay), 3500);
}
```

---

*本文档为 Phase 2 交付物，为 Phase 3 原型生成提供完整的设计变量基线。所有令牌均经过与 style.css v2 的交叉校验，确保品牌一致性。*
