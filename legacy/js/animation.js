/**
 * 万葉軒 - 开场动画 v4
 * "叶片飘落·万葉軒显现"
 *
 * 时序：
 *   0ms       叶片开始飘落（stagger 100~400ms）
 *   ~1800ms   店名中央浮现（opacity 0→1, scale 0.92→1）
 *   ~3200ms   overlay 整体淡出
 *   ~4200ms   移除 overlay，触发页面入场动画
 *
 * 技术：WAAPI 驱动叶片飘落 + 纯 CSS 店名浮现/淡出
 */

const LEAF_SHOWN_KEY = 'manyoken_leaf_shown';

/* === 叶片尺寸规格 === */
const LEAF_SIZES = {
  xl: { px: 200, color: '#4F5E35', veinSide: '#3F4C2A', sideVeins: 4, bodyOpacity: 0.70, mainVeinWidth: 1.0, mainVeinOpacity: 0.25, sideVeinWidth: 0.4, sideVeinOpacity: 0.15, blurBase: 0, blurMotion: 0.5 },
  md: { px: 120, color: '#6B7A48', veinSide: '#556338', sideVeins: 3, bodyOpacity: 0.55, mainVeinWidth: 0.8, mainVeinOpacity: 0.22, sideVeinWidth: 0.35, sideVeinOpacity: 0.12, blurBase: 0.3, blurMotion: 1.0 },
  sm: { px: 70,  color: '#7A8C55', veinSide: '#617043', sideVeins: 2, bodyOpacity: 0.42, mainVeinWidth: 0.6, mainVeinOpacity: 0.18, sideVeinWidth: 0.25, sideVeinOpacity: 0.10, blurBase: 1.0, blurMotion: 1.5 }
};

/* === 叶片基准配置表（运行时添加随机偏移） === */
const LEAF_CONFIGS = [
  { id: 1, size: 'xl', side: 'left',  startXBase: 25, startYBase: 15, delayBase: 0,   durationBase: 1800, baseAngleBase: -25 },
  { id: 2, size: 'sm', side: 'left',  startXBase: 35, startYBase: 30, delayBase: 100, durationBase: 1400, baseAngleBase: -28 },
  { id: 3, size: 'xl', side: 'right', startXBase: 72, startYBase: 12, delayBase: 150, durationBase: 1700, baseAngleBase:  25 },
  { id: 4, size: 'md', side: 'left',  startXBase: 20, startYBase: 40, delayBase: 200, durationBase: 1600, baseAngleBase: -22 },
  { id: 5, size: 'sm', side: 'right', startXBase: 65, startYBase: 28, delayBase: 250, durationBase: 1300, baseAngleBase:  30 },
  { id: 6, size: 'md', side: 'right', startXBase: 78, startYBase: 42, delayBase: 350, durationBase: 1500, baseAngleBase:  22 },
  { id: 7, size: 'sm', side: 'right', startXBase: 70, startYBase: 48, delayBase: 300, durationBase: 1400, baseAngleBase:  32 },
  { id: 8, size: 'sm', side: 'left',  startXBase: 30, startYBase: 45, delayBase: 400, durationBase: 1200, baseAngleBase: -30 }
];

/* === 初始化入口 === */
function initLeafAnimation() {
  const overlay = document.getElementById('leaf-overlay');
  if (!overlay) return false;

  // 同一 session 内已播放过则跳过
  if (sessionStorage.getItem(LEAF_SHOWN_KEY)) {
    overlay.remove();
    return false;
  }

  // 检测 reduced motion
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    overlay.classList.add('reduced-motion');
    const reducedTimer = setTimeout(function() { finishLeaf(overlay); }, 3500);
    overlay._timers = [reducedTimer];
    return true;
  }

  // 为每片叶子创建 SVG 并启动 WAAPI 飘落
  var brandEl = overlay.querySelector('.leaf-brand');
  LEAF_CONFIGS.forEach(function(config) {
    // 参数化随机偏移（在约束范围内）
    var startXMax = config.side === 'left' ? 45 : 90;
    var startXMin = config.side === 'left' ? 10 : 55;
    var startX = clamp(config.startXBase + randRange(-10, 10), startXMin, startXMax);
    var startY = clamp(config.startYBase + randRange(-15, 15), 5, 50);
    var delay = clamp(config.delayBase + randRange(-50, 50), 0, 400);
    var duration = clamp(config.durationBase + randRange(-200, 200), 1200, 1800);
    var baseAngle = config.side === 'left'
      ? clamp(config.baseAngleBase + randRange(-5, 5), -35, -20)
      : clamp(config.baseAngleBase + randRange(-5, 5), 20, 35);

    // 运行时配置（带随机偏移）
    var runtimeConfig = {
      id: config.id,
      size: config.size,
      side: config.side,
      startX: startX,
      startY: startY,
      delay: delay,
      duration: duration,
      baseAngle: baseAngle
    };

    var leafEl = createLeafSVG(runtimeConfig);
    overlay.insertBefore(leafEl, brandEl);

    // 生成关键帧
    var keyframes = config.side === 'left'
      ? generateLeftKeyframes(runtimeConfig)
      : generateRightKeyframes(runtimeConfig);

    // WAAPI 动画
    leafEl.animate(keyframes, {
      duration: runtimeConfig.duration,
      delay: runtimeConfig.delay,
      easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
      fill: 'forwards'
    });
  });

  // Step 2: 店名浮现（~1800ms）
  var brandTimer = setTimeout(function() {
    var brand = overlay.querySelector('.leaf-brand');
    if (brand) brand.classList.add('visible');
  }, 1800);

  // Step 3: 整体淡出（~3200ms）
  var fadeTimer = setTimeout(function() {
    fadeOutLeaf(overlay);
  }, 3200);

  // SKIP 按钮
  var skipBtn = document.getElementById('leaf-skip');
  if (skipBtn) {
    skipBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      // 清除定时器
      clearTimeout(brandTimer);
      clearTimeout(fadeTimer);
      // 取消所有 WAAPI 动画
      overlay.querySelectorAll('.leaf').forEach(function(el) {
        el.getAnimations().forEach(function(a) { a.cancel(); });
      });
      fadeOutLeaf(overlay);
    });
  }

  overlay._timers = [brandTimer, fadeTimer];
  return true;
}

/* === 创建叶片 SVG === */
function createLeafSVG(config) {
  var sizeInfo = LEAF_SIZES[config.size];
  var isMobile = window.innerWidth <= 768;
  var scale = isMobile ? getMobileScale(config.size) : 1;
  var px = sizeInfo.px * scale;

  // 微变体：贝塞尔控制点偏移 ±3~5
  var v1 = randRange(-4, 4);
  var v2 = randRange(-4, 4);
  var v3 = randRange(-3, 3);
  var v4 = randRange(-3, 3);

  // 标准叶形 path（viewBox 0 0 60 100）
  var pathD = [
    'M30 5',
    'C' + (10 + v1) + ' ' + (18 + v2) + ',',
    (2 + v3) + ' ' + (52 + v4) + ',',
    '18 ' + (82 - Math.abs(v1)) + '',
    'C24 ' + (92 - Math.abs(v3)) + ',',
    '28 97, 30 98',
    'C32 97,',
    '36 ' + (92 - Math.abs(v3)) + ',',
    '42 ' + (82 - Math.abs(v1)) + '',
    'C' + (58 - v3) + ' ' + (52 + v4) + ',',
    (50 - v1) + ' ' + (18 - v2) + ',',
    '30 5Z'
  ].join(' ');

  // 主脉
  var mainVein = 'M30 12 Q29 55 30 95';

  // 侧脉
  var sideVeins = generateSideVeins(sizeInfo.sideVeins);

  // 构建 SVG
  var ns = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 60 100');
  svg.setAttribute('width', px);
  svg.setAttribute('height', Math.round(px * 100 / 60));
  svg.setAttribute('class', 'leaf leaf--' + config.size);
  svg.style.left = config.startX + 'vw';
  svg.style.top = config.startY + 'vh';
  svg.style.transform = 'rotate(' + config.baseAngle + 'deg)';
  svg.style.transformOrigin = 'center center';

  // 叶形
  var path = document.createElementNS(ns, 'path');
  path.setAttribute('d', pathD);
  path.setAttribute('fill', sizeInfo.color);
  path.setAttribute('opacity', String(sizeInfo.bodyOpacity + randRange(-0.05, 0.05)));
  svg.appendChild(path);

  // 主脉
  var veinMain = document.createElementNS(ns, 'path');
  veinMain.setAttribute('d', mainVein);
  veinMain.setAttribute('stroke', '#3A4725');
  veinMain.setAttribute('stroke-width', String(sizeInfo.mainVeinWidth));
  veinMain.setAttribute('fill', 'none');
  veinMain.setAttribute('opacity', String(sizeInfo.mainVeinOpacity));
  svg.appendChild(veinMain);

  // 侧脉
  sideVeins.forEach(function(vd) {
    var vein = document.createElementNS(ns, 'path');
    vein.setAttribute('d', vd);
    vein.setAttribute('stroke', sizeInfo.veinSide);
    vein.setAttribute('stroke-width', String(sizeInfo.sideVeinWidth));
    vein.setAttribute('fill', 'none');
    vein.setAttribute('opacity', String(sizeInfo.sideVeinOpacity));
    svg.appendChild(vein);
  });

  return svg;
}

/* === 生成侧脉路径 === */
function generateSideVeins(count) {
  var veins = [];
  var spacing = 70 / (count + 1); // 叶脉区域 12~82
  for (var i = 0; i < count; i++) {
    var y = 20 + spacing * (i + 1);
    // 左侧脉
    veins.push('M30 ' + y + ' Q' + (22 + randRange(-1, 1)) + ' ' + (y + 8) + ' ' + (16 + randRange(-2, 2)) + ' ' + (y + 14 + randRange(-2, 2)));
    // 右侧脉
    veins.push('M30 ' + y + ' Q' + (38 + randRange(-1, 1)) + ' ' + (y + 8) + ' ' + (44 + randRange(-2, 2)) + ' ' + (y + 14 + randRange(-2, 2)));
  }
  return veins;
}

/* === 生成左飘关键帧 === */
function generateLeftKeyframes(config) {
  var swingAmp = 13;
  var swingFreq = 2.2;
  var baseAngle = config.baseAngle;
  var sizeInfo = LEAF_SIZES[config.size];
  var blurBase = sizeInfo.blurBase;
  var blurMotion = sizeInfo.blurMotion;

  function blurAt(t) {
    return blurBase + blurMotion * Math.pow(Math.max(0, t - 0.5), 2) * 4;
  }

  return [
    { offset: 0,    transform: 'translate(0, 0) rotate(' + (baseAngle + swing(swingAmp, swingFreq, 0)) + 'deg)', opacity: 1,    filter: 'blur(' + blurAt(0).toFixed(1) + 'px)' },
    { offset: 0.25, transform: 'translate(-12vw, 22vh) rotate(' + (baseAngle - 7 + swing(swingAmp, swingFreq, 0.25)) + 'deg)', opacity: 1,    filter: 'blur(' + blurAt(0.25).toFixed(1) + 'px)' },
    { offset: 0.50, transform: 'translate(-30vw, 55vh) rotate(' + (baseAngle + 7 + swing(swingAmp, swingFreq, 0.5)) + 'deg)', opacity: 0.95, filter: 'blur(' + blurAt(0.50).toFixed(1) + 'px)' },
    { offset: 0.75, transform: 'translate(-48vw, 82vh) rotate(' + (baseAngle - 13 + swing(swingAmp, swingFreq, 0.75)) + 'deg)', opacity: 0.6,  filter: 'blur(' + blurAt(0.75).toFixed(1) + 'px)' },
    { offset: 0.90, transform: 'translate(-58vw, 100vh) rotate(' + (baseAngle - 20 + swing(swingAmp, swingFreq, 0.9)) + 'deg)', opacity: 0.2,  filter: 'blur(' + blurAt(0.90).toFixed(1) + 'px)' },
    { offset: 1.0,  transform: 'translate(-65vw, 115vh) rotate(' + (baseAngle - 25 + swing(swingAmp, swingFreq, 1.0)) + 'deg)', opacity: 0,    filter: 'blur(' + blurAt(1.0).toFixed(1) + 'px)' }
  ];
}

/* === 生成右飘关键帧（镜像） === */
function generateRightKeyframes(config) {
  var swingAmp = 13;
  var swingFreq = 2.2;
  var baseAngle = config.baseAngle;
  var sizeInfo = LEAF_SIZES[config.size];
  var blurBase = sizeInfo.blurBase;
  var blurMotion = sizeInfo.blurMotion;

  function blurAt(t) {
    return blurBase + blurMotion * Math.pow(Math.max(0, t - 0.5), 2) * 4;
  }

  return [
    { offset: 0,    transform: 'translate(0, 0) rotate(' + (baseAngle + swing(swingAmp, swingFreq, 0)) + 'deg)', opacity: 1,    filter: 'blur(' + blurAt(0).toFixed(1) + 'px)' },
    { offset: 0.25, transform: 'translate(12vw, 22vh) rotate(' + (baseAngle + 7 + swing(swingAmp, swingFreq, 0.25)) + 'deg)', opacity: 1,    filter: 'blur(' + blurAt(0.25).toFixed(1) + 'px)' },
    { offset: 0.50, transform: 'translate(30vw, 55vh) rotate(' + (baseAngle - 7 + swing(swingAmp, swingFreq, 0.5)) + 'deg)', opacity: 0.95, filter: 'blur(' + blurAt(0.50).toFixed(1) + 'px)' },
    { offset: 0.75, transform: 'translate(48vw, 82vh) rotate(' + (baseAngle + 13 + swing(swingAmp, swingFreq, 0.75)) + 'deg)', opacity: 0.6,  filter: 'blur(' + blurAt(0.75).toFixed(1) + 'px)' },
    { offset: 0.90, transform: 'translate(58vw, 100vh) rotate(' + (baseAngle + 20 + swing(swingAmp, swingFreq, 0.9)) + 'deg)', opacity: 0.2,  filter: 'blur(' + blurAt(0.90).toFixed(1) + 'px)' },
    { offset: 1.0,  transform: 'translate(65vw, 115vh) rotate(' + (baseAngle + 25 + swing(swingAmp, swingFreq, 1.0)) + 'deg)', opacity: 0,    filter: 'blur(' + blurAt(1.0).toFixed(1) + 'px)' }
  ];
}

/**
 * 摇摆函数
 * rotation(t) = amp × sin(2π × freq × t) × (1 - 0.4×t)
 * 振幅随时间衰减
 */
function swing(amp, freq, t) {
  return amp * Math.sin(2 * Math.PI * freq * t) * (1 - 0.4 * t);
}

/* === 整体淡出 === */
function fadeOutLeaf(overlay) {
  overlay.classList.add('fade-out');
  setTimeout(function() { finishLeaf(overlay); }, 950);
}

/* === 完成：移除 overlay，激活页面 === */
function finishLeaf(overlay) {
  sessionStorage.setItem(LEAF_SHOWN_KEY, 'true');
  overlay.remove();
  showPageContent();
}

/* === 页面内容入场 === */
function showPageContent() {
  document.querySelectorAll('.page-enter').forEach(function(el, index) {
    setTimeout(function() {
      el.classList.add('visible');
    }, index * 150);
  });
  if (typeof initRevealObserver === 'function') {
    initRevealObserver();
  }
}

/* === 工具函数 === */
function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function getMobileScale(size) {
  var scales = { xl: 0.7, md: 0.71, sm: 0.71 };
  return scales[size] || 0.7;
}
