/**
 * 万葉軒 - 多语言切换系统
 *
 * 支持语言：
 *   ja    - 日本語
 *   en    - English
 *   zh-CN - 中文（简体）
 *   zh-TW - 中文（繁体）
 *   ru    - русский язык
 */

const translations = {
  // ===== 导航栏 =====
  "nav.brand": {
    "ja": "万葉軒",
    "en": "MANYOKEN",
    "zh-CN": "万叶轩",
    "zh-TW": "萬葉軒",
    "ru": "МАНЬЁКЭН"
  },
  "nav.about": {
    "ja": "私たちの想い",
    "en": "Our Philosophy",
    "zh-CN": "我们的理念",
    "zh-TW": "我們的理念",
    "ru": "Наша философия"
  },
  "nav.menu": {
    "ja": "お品書き",
    "en": "Menu",
    "zh-CN": "菜品简介",
    "zh-TW": "菜品簡介",
    "ru": "Меню"
  },
  "nav.business": {
    "ja": "店舗情報",
    "en": "Visit Us",
    "zh-CN": "店铺信息",
    "zh-TW": "店铺資訊",
    "ru": "Посещение"
  },

  // ===== 首页 Hero =====
  "hero.title": {
    "ja": "一葉の間に",
    "en": "Through the Leaf",
    "zh-CN": "一叶之间",
    "zh-TW": "一葉之間",
    "ru": "Сквозь лист"
  },
  "hero.subtitle": {
    "ja": "伝統の技法で紡ぐ、港式点心と中国料理",
    "en": "Traditional Techniques, Authentic Dim Sum & Chinese Cuisine",
    "zh-CN": "以传统技法精心制作的港式点心与中国料理",
    "zh-TW": "以傳統技法精心製作的港式點心中國料理",
    "ru": "Традиционные техники, аутентичные димсамы и китайская кухня"
  },
  "hero.desc": {
    "ja": "伝統的な技法で一つひとつ丁寧に作り上げる点心と中国料理。温かい雰囲気の中で、本物の味と心地よいひとときをお届けします。",
    "en": "Dim sum and Chinese cuisine, carefully crafted one by one using traditional techniques. Just one minute from Ningyocho Station, we serve authentic flavors in a warm and inviting atmosphere.",
    "zh-CN": "在温馨的氛围中，为您呈现正宗的味道与惬意的体验。",
    "zh-TW": "在溫馨的氛圍中，為您呈現正宗的味道與愜意的體驗。",
    "ru": "Димсамы и китайская кухня, бережно приготовленные по традиционным рецептам. Всего минута от станции Нингётё — аутентичные вкусы в тёплой и уютной атмосфере."
  },

  // ===== 菜品分类 =====
  "menu.dimsum": {
    "ja": "点心",
    "en": "Dim Sum",
    "zh-CN": "点心",
    "zh-TW": "點心",
    "ru": "Димсам"
  },
  "menu.noodle": {
    "ja": "麺類",
    "en": "Noodles",
    "zh-CN": "面类",
    "zh-TW": "麵類",
    "ru": "Лапша"
  },
  "menu.course": {
    "ja": "コース",
    "en": "Courses",
    "zh-CN": "套餐",
    "zh-TW": "套餐",
    "ru": "Сеты"
  },
  "menu.a_la_carte": {
    "ja": "逸品料理",
    "en": "A la Carte",
    "zh-CN": "精选单品",
    "zh-TW": "精選料理",
    "ru": "А-ля-карт"
  },
  "menu.dessert": {
    "ja": "デザート",
    "en": "Desserts",
    "zh-CN": "甜品",
    "zh-TW": "甜點",
    "ru": "Десерты"
  },
  "menu.rice": {
    "ja": "ご飯・お粥",
    "en": "Rice & Congee",
    "zh-CN": "饭・粥",
    "zh-TW": "飯・粥",
    "ru": "Рис и каша"
  },
  "menu.drink": {
    "ja": "ドリンク",
    "en": "Drinks",
    "zh-CN": "饮品",
    "zh-TW": "飲品",
    "ru": "Напитки"
  },
  "menu.alcohol": {
    "ja": "お酒",
    "en": "Alcohol",
    "zh-CN": "酒类",
    "zh-TW": "酒類",
    "ru": "Алкоголь"
  },

  // ===== 商务信息 =====
  "info.address_label": {
    "ja": "住所",
    "en": "Address",
    "zh-CN": "地址",
    "zh-TW": "地址",
    "ru": "Адрес"
  },
  "info.address": {
    "ja": "東京都中央区日本橋人形町3-7-10 日本橋DOLL-3 1F",
    "en": "Nihombashi DOLL-3 1F, 3-7-10 Nihombashi Ningyocho, Chuo-ku, Tokyo",
    "zh-CN": "东京都中央区日本桥人形町3-7-10 日本桥DOLL-3 1F",
    "zh-TW": "東京都中央區日本橋人形町3-7-10 日本橋DOLL-3 1F",
    "ru": "Nihombashi DOLL-3 1F, 3-7-10 Nihombashi Ningyocho, Chuo-ku, Tokyo"
  },
  "info.hours_label": {
    "ja": "営業時間",
    "en": "Hours",
    "zh-CN": "营业时间",
    "zh-TW": "營業時間",
    "ru": "Часы работы"
  },
  "info.hours": {
    "ja": "月・水〜日 11:00〜23:00（L.O. 平日：22:30/周末：22:00）<br>火曜定休",
    "en": "Mon, Wed-Sun 11:00-23:00 (Last Order weekdays：22:30/weekends：22:00)<br>Closed on Tuesdays",
    "zh-CN": "周一、周三至周日 11:00-23:00（最后点单 周一至周五：22:30/周末：22:00）<br>周二休息",
    "zh-TW": "週一、週三至週日 11:00-23:00（最後點單 周一至周五：22:30/周末：22:00）<br>週二休息",
    "ru": "Понедельник, среда по воскресенье 11:00-23:00 (Последний заказ: понедельник-пятница 22:30 / выходные дни 22:00)<br>Вторник выходной"
  },
  "info.tel_label": {
    "ja": "電話番号",
    "en": "Phone",
    "zh-CN": "电话",
    "zh-TW": "電話",
    "ru": "Телефон"
  },
  "info.tel": {
    "ja": "03-6661-2268",
    "en": "03-6661-2268",
    "zh-CN": "03-6661-2268",
    "zh-TW": "03-6661-2268",
    "ru": "03-6661-2268"
  },
  "info.access_label": {
    "ja": "アクセス",
    "en": "Access",
    "zh-CN": "交通",
    "zh-TW": "交通",
    "ru": "Как добраться"
  },
  "info.access": {
    "ja": "都営浅草線 / 東京メトロ日比谷線「人形町駅」A5出口 徒歩1分<br>東京メトロ半蔵門線「水天宮前駅」8出口 徒歩5分",
    "en": "Toei Asakusa Line / Tokyo Metro Hibiya Line \"Ningyocho Sta.\" Exit A5, 1 min walk<br>Tokyo Metro Hanzomon Line \"Suitengumae Sta.\" Exit 8, 5 min walk",
    "zh-CN": "都营浅草线 / 东京Metro日比谷线「人形町站」A5出口 步行1分钟<br>东京Metro半藏门线「水天宫前站」8出口 步行5分钟",
    "zh-TW": "都營淺草線 / 東京Metro日比谷線「人形町站」A5出口 步行1分鐘<br>東京Metro半藏門線「水天宮前站」8出口 步行5分鐘",
    "ru": "Линия Асакуса / Линия Хибия ст. «Нингётё» Выход A5, 1 мин пешком<br>Линия Хандзомон ст. «Суйтэнгумае» Выход 8, 5 мин пешком"
  },
  "info.seats_label": {
    "ja": "施設",
    "ja": "施設",
    "en": "Facilities",
    "zh-CN": "设施",
    "zh-TW": "設施",
    "ru": "Удобства"
  },
  "info.seats": {
    "ja": "総席数40席（カウンター6席 / テーブル席34席）<br>半個室あり / 店内禁煙（裏口付近に喫煙スペースあり）<br>お手洗いあり",
    "en": "40 seats (Counter 6 / Tables 34)<br>Semi-private rooms available / No smoking inside (Smoking area near back entrance)<br>Restroom available",
    "zh-CN": "总座位40席（吧台6席 / 桌席34席）<br>有半包间 / 店内禁烟（后门附近设有吸烟区）<br>有洗手间",
    "zh-TW": "總座位40席（吧台6席 / 桌席34席）<br>有半包間 / 店內禁煙（後門附近設有吸煙區）<br>有洗手間",
    "ru": "40 мест (6 за барной стойкой / 34 за столиками)<br>Полу-частные залы / Внутри не для курящих (зона для курения у заднего входа)<br>Туалет"
  },
  "info.takeout_label": {
    "ja": "テイクアウト",
    "en": "Takeout",
    "zh-CN": "到店自提",
    "zh-TW": "外帶",
    "ru": "С собой"
  },
  "info.takeout": {
    "ja": "お電話でご注文ください。ご注文後に来店してお受け取りいただけます。",
    "en": "Please order by phone. You can pick up your order at the restaurant after placing it.",
    "zh-CN": "请电话订餐，下单后到店取餐。",
    "zh-TW": "請電話訂餐，下單後到店取餐。",
    "ru": "Заказывайте по телефону. Заберите заказ в ресторане после оформления."
  },

  // ===== 通用 =====
  "common.learn_more": {
    "ja": "詳しく見る",
    "en": "Learn More",
    "zh-CN": "了解更多",
    "zh-TW": "瞭解更多",
    "ru": "Подробнее"
  },
  "common.view_menu": {
    "ja": "お品書きを見る",
    "en": "View Menu",
    "zh-CN": "查看菜单",
    "zh-TW": "查看菜單",
    "ru": "Смотреть меню"
  },
  "common.back_home": {
    "ja": "ホームへ",
    "en": "Home",
    "zh-CN": "返回首页",
    "zh-TW": "返回首頁",
    "ru": "На главную"
  },
  "common.back": {
    "ja": "戻る",
    "en": "Back",
    "zh-CN": "返回",
    "zh-TW": "返回",
    "ru": "Назад"
  },
  "featured.title": {
    "ja": "看板の一品",
    "en": "Signature Dishes",
    "zh-CN": "招牌推荐",
    "zh-TW": "招牌推薦",
    "ru": "Фирменные блюда"
  },
  "hero.hint": {
    "ja": "タップして入る",
    "en": "Tap to Enter",
    "zh-CN": "点击进入",
    "zh-TW": "點擊進入",
    "ru": "Нажмите для входа"
  },

  // ===== 我们的理念 — 三段式场景 =====
  "about.title": {
    "ja": "私たちの想い",
    "en": "Our Philosophy",
    "zh-CN": "我们的理念",
    "zh-TW": "我們的理念",
    "ru": "Наша философия"
  },
  "about.scene1_title": {
    "ja": "伝統",
    "en": "Tradition",
    "zh-CN": "传统",
    "zh-TW": "傳統",
    "ru": "Традиция"
  },
   "about.scene1_body": {
    "ja": "万葉軒は、人形町の路地裏にひっそりと佇む香港飲茶ダイニングです。<br>伝統的な技法で一つひとつ丁寧に作り上げる点心と中国料理を、<br>温かい空間でお届けします。",
    "en": "Manyoken is a Hong Kong dim sum dining quietly nestled in the backstreets of Ningyocho.<br>We serve dim sum and Chinese cuisine, carefully crafted one by one using traditional techniques,<br>in a warm and inviting space.",
    "zh-CN": "港式点心，讲究全在一双手。<br>每一件点心，都是对传统的坚守。<br>忠实于实感，经得起时间与细品。",
    "zh-TW": "港式點心，講究全在一雙手。<br>每一件點心，都是對傳統的堅守。<br>忠實於實感，經得起時間與細品。",
    "ru": "Маньёкэн — это гонконгский димсам-ресторан, тихо расположенный в переулках Нингётё.<br>Мы подаём димсамы и китайскую кухню, бережно приготовленные по традиционным рецептам,<br>в тёплой и уютной атмосфере."
  },
  "about.scene1_sub": {
    "ja": "Traditional",
    "en": "Traditional",
    "zh-CN": "Traditional",
    "zh-TW": "Traditional",
    "ru": "Traditional"
  },
  "about.scene2_title": {
    "ja": "匠心",
    "en": "Craftsmanship",
    "zh-CN": "匠心",
    "zh-TW": "匠心",
    "ru": "Мастерство"
  },
    "about.scene2_body": {
    "ja": "一つひとつ、手作りで。<br>雲吞の肉餡、薬膳の濃厚なスープ、春巻のパリッとした皮<br>——細部へのこだわりが、本物の味を生み出す。",
    "en": "Every piece is handmade.<br>The wonton meat filling, the rich herbal broth, the crisp pastry of spring rolls<br>— our devotion to detail gives birth to true flavor.",
    "zh-CN": "每一件都留有手心的余温。<br>云吞的肉馅、药膳的醇羹、春卷的酥皮<br>——对细节的执着，诞生出真正的味道",
    "zh-TW": "每一件都留有手心的餘溫。<br>雲吞的肉餡、藥膳的醇羹、春捲的酥皮<br>——對細節的執著，誕生出真正的味道",
    "ru": "Каждое блюдо делается вручную.<br>Мясная начинка в вонтоне, насыщенный травяной бульон, хрустящая оболочка спринг-ролла<br>— внимание к деталям рождает настоящий вкус."
  },
  "about.scene2_sub": {
    "ja": "Craftsmanship",
    "en": "Craftsmanship",
    "zh-CN": "Craftsmanship",
    "zh-TW": "Craftsmanship",
    "ru": "Craftsmanship"
  },
  "about.scene3_title": {
    "ja": "一葉の間に",
    "en": "Through the Leaf",
    "zh-CN": "一叶之间",
    "zh-TW": "一葉之間",
    "ru": "Сквозь лист"
  },
    "about.scene3_sub": {
    "ja": "万千世界、一葉の間に。",
    "en": "One leaf lifted — and the world reveals itself.",
    "zh-CN": "万千之大，一叶之间",
    "zh-TW": "萬千之大，一葉之間",
    "ru": "Один лист взмыл — и мир раскрывается."
  },
};

/**
 * 语言名称映射（用于显示当前语言）
 * 必须在 updateLangButtons 之前定义
 */
const langNames = {
  'ja': '日本語',
  'en': 'English',
  'zh-CN': '中文(简体)',
  'zh-TW': '中文(繁體)',
  'ru': 'русский'
};

/**
 * 获取当前语言
 */
function getCurrentLang() {
  return localStorage.getItem('manyoken_lang') || 'ja';
}

/**
 * 设置语言
 */
function setLang(lang) {
  localStorage.setItem('manyoken_lang', lang);
  applyTranslations(lang);
  updateLangButtons(lang);
}

/**
 * 获取翻译文本
 */
function t(key, lang) {
  lang = lang || getCurrentLang();
  if (translations[key] && translations[key][lang]) {
    return translations[key][lang];
  }
  // 回退到日语
  if (translations[key] && translations[key]['ja']) {
    return translations[key]['ja'];
  }
  return `[${key}]`;
}

/**
 * 应用所有翻译到页面
 */
function applyTranslations(lang) {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const translation = t(key, lang);
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.placeholder = translation;
    } else {
      el.innerHTML = translation;
    }
  });
  // 更新页面lang属性
  document.documentElement.lang = lang === 'zh-CN' ? 'zh-CN' : lang === 'zh-TW' ? 'zh-TW' : lang;
  // 动态更新页面标题（仅首页，菜品详情页由自身 JS 控制）
  const dishPage = document.getElementById('dish-name');
  if (!dishPage) {
    const brand = t('nav.brand', lang);
    const title = t('hero.title', lang);
    document.title = brand + ' - ' + title;
  }
}

/**
 * 更新语言按钮的激活状态 + 更新当前语言显示文字
 */
function updateLangButtons(lang) {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
  // 更新下拉按钮上显示的语言名
  const currentEls = document.querySelectorAll('.lang-current');
  currentEls.forEach(el => {
    el.textContent = langNames[lang] || lang;
  });
}

/**
 * 初始化语言切换
 */
function initLang() {
  const lang = getCurrentLang();
  applyTranslations(lang);
  updateLangButtons(lang);

  // 绑定所有语言按钮的点击事件
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setLang(btn.dataset.lang);
      // 关闭下拉菜单
      document.querySelectorAll('.lang-dropdown').forEach(dd => dd.classList.remove('open'));
    });
  });

  // 语言下拉菜单切换
  document.querySelectorAll('.lang-toggle').forEach(toggle => {
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const dropdown = toggle.nextElementSibling;
      if (dropdown && dropdown.classList.contains('lang-dropdown')) {
        dropdown.classList.toggle('open');
      }
    });
  });

  // 点击外部关闭所有下拉
  document.addEventListener('click', () => {
    document.querySelectorAll('.lang-dropdown').forEach(dd => dd.classList.remove('open'));
  });
}
