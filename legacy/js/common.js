/**
 * 万葉軒 - 公共工具函数
 *
 * 统一图片渲染、滚动触发动画等
 */

/* ===== 图片渲染 ===== */

/**
 * 判断菜品是否有真实图片
 * 真实图片 = 以 assets-source/ 开头或以图片扩展名结尾
 */
function hasRealImage(dish) {
  if (!dish.img) return false;
  if (dish.img.startsWith('assets-source/')) return true;
  if (dish.img.startsWith('http')) return true;
  if (/\.(jpg|jpeg|png|webp|svg|gif)$/i.test(dish.img)) return true;
  return false;
}

/**
 * 渲染菜品图片 HTML
 * @param {Object} dish - 菜品数据对象
 * @param {string} className - 外层容器 CSS 类名
 * @returns {string} HTML 字符串
 */
function renderDishImage(dish, className) {
  if (hasRealImage(dish)) {
    return `<div class="${className}"><img src="${dish.img}" alt="${getDishName(dish, getCurrentLang())}" loading="lazy"></div>`;
  }
  // 占位符
  const placeholderText = dish.img ? dish.img.replace('[Placeholder: ', '').replace(']', '') : '';
  return `<div class="${className} placeholder-img"><span>${placeholderText}</span></div>`;
}

/* ===== 滚动触发动画 ===== */

/**
 * 初始化 IntersectionObserver，让 .reveal 元素进入视口时添加 .visible
 */
function initRevealObserver() {
  const reveals = document.querySelectorAll('.reveal:not(.visible)');
  if (reveals.length === 0) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -40px 0px'
  });

  reveals.forEach(el => observer.observe(el));
}

/* ===== 页脚动态年份 ===== */

/**
 * 初始化页脚年份为当前年份
 */
function initFooterYear() {
  const yearElement = document.getElementById('footer-year');
  if (yearElement) {
    const currentYear = new Date().getFullYear();
    yearElement.textContent = '© ' + currentYear;
  }
}

// 页面加载后初始化页脚年份
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFooterYear);
} else {
  initFooterYear();
}
