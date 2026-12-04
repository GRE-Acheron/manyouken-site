/**
 * 迁移脚本：旧 js/dish-data.js → 新 src/data/menu.json（schema v1）
 *
 * 运行：node scripts/migrate-menu.mjs
 * 产出：src/data/menu.json、docs/price-update-report.md
 *
 * 规则：
 *  1. id 一律保持不变（外链/深链不断）
 *  2. 价格转为整数日元（税込），按 NEW_PRICES 换新价；未列出的保持原价
 *  3. 移除 REMOVE_IDS；新增 NEW_ITEMS
 *  4. 图片：[Placeholder…] / "null" 一律归零为 []
 *  5. 数量说明（2個/2本/5個/10個/1人前）从菜名抽出到 count
 *  6. 补齐 status / visible / sort / allergens / updatedAt 字段
 *  7. 9 语言：保留现有 5 语言，ko/de/fr/es 留空待 P3 补全
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'js', 'dish-data.js');
const OUT_DATA = path.join(ROOT, 'src', 'data', 'menu.json');
const OUT_REPORT = path.join(ROOT, 'docs', 'price-update-report.md');

const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];
const LEGACY_LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ru'];
const TODAY = '2026-12-05';

/* ============ 1. 新价格（来自 2026-12-05 拍摄的新菜单实物） ============ */
const NEW_PRICES = {
  // ランチセット（含点心2個+デザート）
  'lunch-set-1': 1650,
  'lunch-set-2': 1650,
  'lunch-set-3': 1750,
  'lunch-set-4': 1750,
  'lunch-set-5': 1650,
  // 蒸点心（2個入）
  'ebi-mushi': 680,
  'nira-ebi-mushi': 680,
  'kani-mushi': 680,
  'buta-ebi-shumai': 680,
  'shoronpo': 750,
  'fukahire-shoronpo': 1080,
  'char-siu-man': 780,
  'spareribs': 1250,
  'yakusho-mushi': 1350,
  'chimaki': 1150,
  // 焼点心
  'daikon-mochi': 680,
  'yaki-gyoza': 680,
  // 揚点心
  'ebi-age-harumaki': 750,
  'harumaki': 680,
  'ebi-puri-harumaki': 750,
  'age-wonton': 850,
  'age-gyoza': 750,
  'ensui-gyoza': 680,
  // 麺・粥・飯
  'wantan-men-shoyu': 1250,
  'wantan-men-shio': 1250,
  'buta-kakuni-men': 1250,
  'gyu-bara-men': 1350,
  'tantan-men': 1250,
  'gyu-bara-gohan': 1350,
  'chashu-chahan': 1350,
  'kaisen-chahan': 1500,
  'kaisen-okayu': 1350,
  'buta-okayu': 1100,
  // 逸品料理
  'zensai': 1850,
  'mushi-tori': 1100,
  'shisentori': 1500,
  'piitan': 950,
  'chashu': 1300,
  'zasai': 750,
  'kurage': 1000,
  'buroxtukori': 1750,
  'yasai': 1350,
  'ikaitame': 1650,
  'xo-sauce': 2400,
  'mayunezu': 1750,
  'ebichiri': 1750,
  'ebi-tamago': 1750,
  'gyu-bara': 1500,
  'wagyu': 3650,
  'gyu-kosho': 1980,
  'buta-kakuni': 1500,
  'zubuta': 1950,
  'fukahire': 8800,
  'awabi': 6500,
  'fukahiresuupu': 1500,
  'umisuupu': 1100,
  // デザート
  'annin-tofu': 750,
  'mango-pudding': 750,
  'coconut': 550,
  'goma-dango': 850,
  'custard-man': 850,
  // 茶宴 / コース / 飲品：按店方确认"无变化"，保持原价
  'tea-party-premium': 1950,
  'wa-course': 4200,
  'shin-course': 5200,
  'hana-course': 6200
};

/* ============ 2. 新菜单已下架 ============ */
const REMOVE_IDS = ['kani-miso-shumai'];

/* ============ 3. 新菜单新增 ============ */
const NEW_ITEMS = [
  {
    id: 'lunch-set-mushi-tori',
    cat: 'set',
    subcat: null,
    price: 1500,
    tags: ['ランチセット', '麺セット', '鶏'],
    name: {
      ja: '蒸し鶏肉麺セット',
      en: 'Lunch Set - Steamed Chicken Noodle Set',
      'zh-CN': '蒸鸡面套餐',
      'zh-TW': '蒸雞麵套餐',
      ru: 'Ланч-сет с лапшой и курицей на пару'
    },
    desc: {
      ja: 'しっとり蒸し上げた鶏肉をのせた、やさしい味わいの一杯。点心2種とデザート付き。',
      en: 'A gentle bowl topped with moist steamed chicken. Comes with two dim sums and a dessert.',
      'zh-CN': '铺上嫩蒸鸡肉的一碗清润面食，附两种点心与甜品。',
      'zh-TW': '鋪上嫩蒸雞肉的一碗清潤麵食，附兩種點心與甜點。',
      ru: 'Лёгкая лапша с нежной курицей на пару. В комплекте два димсама и десерт.'
    },
    ingredients: {
      ja: '蒸し鶏、細麺、チンゲン菜、鶏スープ、点心2種、デザート',
      en: 'Steamed chicken, thin noodles, bok choy, chicken broth, 2 dim sums, dessert',
      'zh-CN': '蒸鸡、细面、小白菜、鸡汤、两种点心、甜品',
      'zh-TW': '蒸雞、細麵、小白菜、雞湯、兩種點心、甜點',
      ru: 'Курица на пару, тонкая лапша, пак-чой, куриный бульон, 2 димсама, десерт'
    }
  },
  {
    id: 'lunch-set-kakuni-gohan',
    cat: 'set',
    subcat: null,
    price: 1750,
    tags: ['ランチセット', 'ご飯もの', '豚'],
    name: {
      ja: '国産銘柄豚角煮ご飯セット',
      en: 'Lunch Set - Braised Japanese Pork Rice Set',
      'zh-CN': '国产名牌猪角煮盖饭套餐',
      'zh-TW': '國產名牌豬角煮蓋飯套餐',
      ru: 'Ланч-сет с рисом и тушёной свининой'
    },
    desc: {
      ja: '国産銘柄豚の角煮をご飯にのせた、食べごたえのあるセット。点心2種とデザート付き。',
      en: 'A satisfying set of braised Japanese brand pork over rice. Comes with two dim sums and a dessert.',
      'zh-CN': '国产名牌猪角煮盖饭，份量扎实。附两种点心与甜品。',
      'zh-TW': '國產名牌豬角煮蓋飯，份量紮實。附兩種點心與甜點。',
      ru: 'Сытный сет: тушёная свинина на рисе. В комплекте два димсама и десерт.'
    },
    ingredients: {
      ja: '国産銘柄豚角煮、ご飯、青菜、点心2種、デザート',
      en: 'Braised Japanese brand pork, rice, greens, 2 dim sums, dessert',
      'zh-CN': '国产名牌猪角煮、米饭、青菜、两种点心、甜品',
      'zh-TW': '國產名牌豬角煮、米飯、青菜、兩種點心、甜點',
      ru: 'Тушёная свинина, рис, зелень, 2 димсама, десерт'
    }
  },
  {
    id: 'lunch-set-gyu-bara-gohan',
    cat: 'set',
    subcat: null,
    price: 1750,
    tags: ['ランチセット', 'ご飯もの', '牛'],
    name: {
      ja: '香港伝統牛バラご飯セット',
      en: 'Lunch Set - Hong Kong Traditional Beef Brisket Rice Set',
      'zh-CN': '香港传统牛腩盖饭套餐',
      'zh-TW': '香港傳統牛腩蓋飯套餐',
      ru: 'Ланч-сет с рисом и говяжьей грудинкой по-гонконгски'
    },
    desc: {
      ja: '香港伝統の製法でじっくり煮込んだ牛バラをご飯にのせたセット。点心2種とデザート付き。',
      en: 'Beef brisket slow-cooked the traditional Hong Kong way, served over rice. Comes with two dim sums and a dessert.',
      'zh-CN': '以香港传统做法慢炖的牛腩盖饭。附两种点心与甜品。',
      'zh-TW': '以香港傳統做法慢燉的牛腩蓋飯。附兩種點心與甜點。',
      ru: 'Говяжья грудинка, томлённая по гонконгской традиции, на рисе. В комплекте два димсама и десерт.'
    },
    ingredients: {
      ja: '牛バラ、ご飯、青菜、点心2種、デザート',
      en: 'Beef brisket, rice, greens, 2 dim sums, dessert',
      'zh-CN': '牛腩、米饭、青菜、两种点心、甜品',
      'zh-TW': '牛腩、米飯、青菜、兩種點心、甜點',
      ru: 'Говяжья грудинка, рис, зелень, 2 димсама, десерт'
    }
  },
  {
    id: 'men-mushi-tori',
    cat: 'staple',
    subcat: 'noodle',
    price: 1100,
    tags: ['麺', '鶏'],
    name: {
      ja: '蒸し鶏肉麺',
      en: 'Steamed Chicken Noodles',
      'zh-CN': '蒸鸡面',
      'zh-TW': '蒸雞麵',
      ru: 'Лапша с курицей на пару'
    },
    desc: {
      ja: 'しっとりと蒸し上げた鶏肉をのせた、澄んだスープの一杯。',
      en: 'Clear-broth noodles topped with moist steamed chicken.',
      'zh-CN': '清澈汤底配嫩蒸鸡肉的一碗面。',
      'zh-TW': '清澈湯底配嫩蒸雞肉的一碗麵。',
      ru: 'Лапша в прозрачном бульоне с нежной курицей на пару.'
    },
    ingredients: {
      ja: '蒸し鶏、細麺、チンゲン菜、鶏スープ',
      en: 'Steamed chicken, thin noodles, bok choy, chicken broth',
      'zh-CN': '蒸鸡、细面、小白菜、鸡汤',
      'zh-TW': '蒸雞、細麵、小白菜、雞湯',
      ru: 'Курица на пару, тонкая лапша, пак-чой, куриный бульон'
    }
  },
  {
    id: 'wantan-soup',
    cat: 'staple',
    subcat: 'soup',
    price: 1100,
    tags: ['スープ', 'ワンタン', '名物'],
    name: {
      ja: '名物ワンタンスープ',
      en: 'Signature Wonton Soup',
      'zh-CN': '招牌云吞汤',
      'zh-TW': '招牌雲吞湯',
      ru: 'Фирменный суп с вонтонами'
    },
    desc: {
      ja: '皮も餡も手作りの海老ワンタンを10個。醤油・塩からお選びいただけます。',
      en: 'Ten handmade shrimp wontons, skin and filling made in-house. Choose soy sauce or salt broth.',
      'zh-CN': '皮与馅皆手工制作的虾仁云吞十只，可选酱油或盐味汤底。',
      'zh-TW': '皮與餡皆手工製作的蝦仁雲吞十只，可選醬油或鹽味湯底。',
      ru: 'Десять вонтонов с креветкой ручной работы. На выбор соевый или солевой бульон.'
    },
    ingredients: {
      ja: '海老ワンタン10個、スープ、チンゲン菜、ねぎ',
      en: '10 shrimp wontons, broth, bok choy, scallion',
      'zh-CN': '虾仁云吞十只、汤底、小白菜、葱',
      'zh-TW': '蝦仁雲吞十只、湯底、小白菜、蔥',
      ru: '10 вонтонов с креветкой, бульон, пак-чой, зелёный лук'
    }
  },
  {
    id: 'menma',
    cat: 'dish',
    subcat: null,
    price: 780,
    tags: ['前菜', 'メンマ'],
    name: {
      ja: '極上メンマ',
      en: 'Premium Menma (Bamboo Shoots)',
      'zh-CN': '上品笋干',
      'zh-TW': '上品筍乾',
      ru: 'Мэмма премиум (бамбуковые побеги)'
    },
    desc: {
      ja: '食感と香りにこだわった極上のメンマ。箸休めに。',
      en: 'Premium seasoned bamboo shoots, chosen for texture and aroma.',
      'zh-CN': '讲究口感与香气的上品笋干，佐餐小菜。',
      'zh-TW': '講究口感與香氣的上品筍乾，佐餐小菜。',
      ru: 'Бамбуковые побеги премиум-класса — текстура и аромат.'
    },
    ingredients: {
      ja: 'メンマ、ごま油、醤油',
      en: 'Bamboo shoots, sesame oil, soy sauce',
      'zh-CN': '笋干、香油、酱油',
      'zh-TW': '筍乾、香油、醬油',
      ru: 'Бамбуковые побеги, кунжутное масло, соевый соус'
    }
  },
  {
    id: 'mabo-tofu',
    cat: 'dish',
    subcat: null,
    price: 1500,
    tags: ['豆腐', '辛味'],
    name: {
      ja: '王さんのマーボー豆腐',
      en: "Wang's Mapo Tofu",
      'zh-CN': '王氏麻婆豆腐',
      'zh-TW': '王氏麻婆豆腐',
      ru: 'Мапо-тофу по-вански'
    },
    desc: {
      ja: '店主こだわりの麻婆豆腐。痺れと辛さのバランスをお楽しみください。',
      en: 'Our chef\'s mapo tofu — a balance of numbing heat and spice.',
      'zh-CN': '店主坚持的麻婆豆腐，麻与辣的平衡。',
      'zh-TW': '店主堅持的麻婆豆腐，麻與辣的平衡。',
      ru: 'Мапо-тофу от шефа: баланс жгучей остроты и аромата.'
    },
    ingredients: {
      ja: '豆腐、挽肉、豆板醤、花椒、ねぎ',
      en: 'Tofu, minced meat, doubanjiang, Sichuan pepper, scallion',
      'zh-CN': '豆腐、肉末、豆瓣酱、花椒、葱',
      'zh-TW': '豆腐、肉末、豆瓣醬、花椒、蔥',
      ru: 'Тофу, фарш, доубаньцзян, сычуаньский перец, лук'
    }
  },
  {
    id: 'ebi-yasai-shisen',
    cat: 'dish',
    subcat: null,
    price: 1100,
    tags: ['海老', '野菜'],
    name: {
      ja: '海老と彩野菜の四川風仕立て',
      en: 'Shrimp and Colorful Vegetables, Sichuan Style',
      'zh-CN': '川味虾仁彩蔬',
      'zh-TW': '川味蝦仁彩蔬',
      ru: 'Креветки с овощами по-сычуаньски'
    },
    desc: {
      ja: '海老と彩り野菜を四川風に仕上げた一品。',
      en: 'Shrimp and colorful vegetables finished Sichuan style.',
      'zh-CN': '虾仁与彩蔬以川味炒制。',
      'zh-TW': '蝦仁與彩蔬以川味炒製。',
      ru: 'Креветки и овощи в сычуаньском стиле.'
    },
    ingredients: {
      ja: '海老、パプリカ、ブロッコリー、四川風調味料',
      en: 'Shrimp, bell pepper, broccoli, Sichuan seasoning',
      'zh-CN': '虾仁、彩椒、西兰花、川味调料',
      'zh-TW': '蝦仁、彩椒、花椰菜、川味調料',
      ru: 'Креветки, болгарский перец, брокколи, сычуаньские специи'
    }
  }
];

/* ============ 3.5 数量说明（新菜单「（2個）」「（2本）」统一进 count 字段） ============ */
const cnt = (n, kind = 'ko') => {
  const zhUnit = kind === 'hon' ? ['条', '條'] : ['个', '個'];
  return {
    ja: `${n}${kind === 'hon' ? '本' : '個'}`,
    en: `${n} pcs`,
    'zh-CN': `${n}${zhUnit[0]}`,
    'zh-TW': `${n}${zhUnit[1]}`,
    ko: `${n}개`,
    de: `${n} Stück`,
    fr: `${n} pièces`,
    es: `${n} uds.`,
    ru: `${n} шт.`
  };
};

const COUNT_MAP = {
  // 蒸点心（2個入）
  'ebi-mushi': cnt(2),
  'nira-ebi-mushi': cnt(2),
  'kani-mushi': cnt(2),
  'buta-ebi-shumai': cnt(2),
  shoronpo: cnt(2),
  'fukahire-shoronpo': cnt(2),
  'char-siu-man': cnt(2),
  // 焼点心（2個入）
  'daikon-mochi': cnt(2),
  'yaki-gyoza': cnt(2),
  // 揚点心
  'ebi-age-harumaki': cnt(2, 'hon'),
  harumaki: cnt(2, 'hon'),
  'ebi-puri-harumaki': cnt(2, 'hon'),
  'age-wonton': cnt(5),
  'age-gyoza': cnt(2),
  'ensui-gyoza': cnt(2),
  // 名物ワンタンスープ（10個）
  'wantan-soup': cnt(10),
  // デザート
  'goma-dango': cnt(2),
  'custard-man': cnt(2)
};

/* ============ 4. 分类文案调整（对齐新菜单用词） ============ */
const CAT_TEXT = {
  set: {
    name: { ja: 'ランチセット', en: 'Lunch Set', 'zh-CN': '午间套餐', 'zh-TW': '午間套餐', ru: 'Обеденный сет' },
    note: {
      ja: '※平日 11:00〜14:00 のみ／点心2種・デザート付き',
      en: '* Weekdays 11:00-14:00 only / includes 2 dim sums and dessert',
      'zh-CN': '* 仅限平日 11:00–14:00／附两种点心与甜品',
      'zh-TW': '* 僅限平日 11:00–14:00／附兩種點心與甜點',
      ru: '* Только по будням 11:00–14:00 / два димсама и десерт'
    }
  },
  'tea-party': {
    name: { ja: '飲茶宴', en: 'Yum Cha Course', 'zh-CN': '饮茶宴', 'zh-TW': '飲茶宴', ru: 'Чайный сет' },
    note: {
      ja: '※点心5種＋デザート／平日のご提供',
      en: '* 5 dim sums + dessert / weekdays',
      'zh-CN': '* 五种点心＋甜品／平日供应',
      'zh-TW': '* 五種點心＋甜點／平日供應',
      ru: '* 5 димсамов + десерт / по будням'
    }
  },
  staple: {
    name: { ja: '麺・粥・飯', en: 'Noodles, Congee & Rice', 'zh-CN': '面・粥・饭', 'zh-TW': '麵・粥・飯', ru: 'Лапша, каша, рис' },
    note: null
  },
  dimsum: {
    name: { ja: '点心', en: 'Dim Sum', 'zh-CN': '点心', 'zh-TW': '點心', ru: 'Димсамы' },
    note: null
  },
  dish: {
    name: { ja: '逸品料理', en: 'À la Carte', 'zh-CN': '逸品料理', 'zh-TW': '逸品料理', ru: 'А-ля карт' },
    note: null
  },
  dessert: {
    name: { ja: 'デザート', en: 'Dessert', 'zh-CN': '甜品', 'zh-TW': '甜點', ru: 'Десерты' },
    note: null
  },
  beverage: {
    name: { ja: 'ドリンク', en: 'Drinks', 'zh-CN': '饮品', 'zh-TW': '飲品', ru: 'Напитки' },
    note: {
      ja: '※開封済みのボトルは最終ご来店日から半年間、店舗で無償保存いたします。',
      en: '* Opened bottles can be stored in-store free of charge for up to 6 months from your last visit.',
      'zh-CN': '* 开封的酒瓶可在店内免费保存，自最后到店日起最长半年。',
      'zh-TW': '* 開封的酒瓶可在店內免費保存，自最後到店日起最長半年。',
      ru: '* Открытые бутылки хранятся бесплатно до 6 месяцев с последнего визита.'
    }
  },
  course: {
    name: { ja: 'コース', en: 'Course Menu', 'zh-CN': '套餐', 'zh-TW': '套餐', ru: 'Курсовое меню' },
    note: {
      ja: '※要予約（お電話または店頭にて）',
      en: '* Reservation required (by phone or in person)',
      'zh-CN': '* 需预约（电话或到店）',
      'zh-TW': '* 需預約（電話或到店）',
      ru: '* По бронированию (по телефону или в ресторане)'
    }
  }
};

const SUB_NEW = {
  staple: [{ id: 'soup', name: { ja: 'スープ', en: 'Soup', 'zh-CN': '汤品', 'zh-TW': '湯品', ru: 'Суп' } }]
};

/* ============ 5. 工具函数 ============ */
const toInt = (v) => {
  if (typeof v === 'number') return v;
  const m = String(v).match(/[\d,]+/);
  return m ? Number(m[0].replace(/,/g, '')) : null;
};

const COUNT_RE = /[（(]\s*(\d+\s*(?:個|本|人前)|[^)）]{0,6}人前)\s*[)）]/;

function extractCount(jaName) {
  const m = jaName.match(/[（(]\s*(\d+)\s*(個|本)\s*[)）]/);
  if (!m) return { name: jaName.trim(), count: null };
  const label = `${m[1]}個`;
  return { name: jaName.replace(m[0], '').trim(), count: { ja: label, en: `${m[1]} pcs` } };
}

function padLangs(obj) {
  const out = {};
  for (const l of LANGS) out[l] = obj?.[l] ?? null;
  return out;
}

function normalizeImage(img, name) {
  if (!img || typeof img !== 'string') return [];
  const s = img.trim();
  if (!s || s === 'null' || s.startsWith('null') || s.includes('[Placeholder')) return [];
  return [{ src: s.replace(/^\.?\//, '/'), alt: padLangs(name) }];
}

/* ============ 6. 读取旧数据 ============ */
const src = fs.readFileSync(SRC, 'utf8');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(
  src + '\n;globalThis.__M={DISH_DATA,MENU_CATEGORIES,ALL_YOU_CAN_DRINK};',
  ctx
);
const { DISH_DATA, MENU_CATEGORIES, ALL_YOU_CAN_DRINK } = ctx.__M;

/* ============ 7. 转换 ============ */
const removed = [];
const items = [];
let order = 0;

for (const d of DISH_DATA) {
  if (REMOVE_IDS.includes(d.id)) {
    removed.push({ id: d.id, name: d.name?.ja, price: toInt(d.price) });
    continue;
  }
  order += 10;
  const oldPrice = toInt(d.price);
  const newPrice = NEW_PRICES[d.id] ?? oldPrice;
  const { name: jaName, count } = extractCount(d.name?.ja ?? '');
  const name = padLangs({ ...d.name, ja: jaName });
  if (count) {
    // 非日语名称里的「（2个）」类残留一并清理
    for (const l of LANGS) {
      if (name[l]) name[l] = name[l].replace(/[（(]\s*\d+\s*(個|个|個入|pcs|шт\.?)[^)）]*[)）]/g, '').trim();
    }
  }
  items.push({
    id: d.id,
    cat: d.cat,
    subcat: d.subcat ?? null,
    sort: order,
    visible: true,
    price: newPrice,
    oldPrice,
    priceNote: null,
    status: 'available',
    statusNote: null,
    availability: null,
    count: COUNT_MAP[d.id] ? padLangs(COUNT_MAP[d.id]) : count ? padLangs(count) : null,
    name,
    desc: padLangs(d.desc),
    ingredients: padLangs(d.ingredients),
    allergens: [],
    tags: Array.isArray(d.tags) ? d.tags : [],
    images: normalizeImage(d.img, name),
    updatedAt: TODAY
  });
}

for (const n of NEW_ITEMS) {
  order += 10;
  items.push({
    id: n.id,
    cat: n.cat,
    subcat: n.subcat ?? null,
    sort: order,
    visible: true,
    price: n.price,
    oldPrice: null,
    priceNote: null,
    status: 'available',
    statusNote: null,
    availability: null,
    count: COUNT_MAP[n.id] ? padLangs(COUNT_MAP[n.id]) : null,
    name: padLangs(n.name),
    desc: padLangs(n.desc),
    ingredients: padLangs(n.ingredients),
    allergens: [],
    tags: n.tags ?? [],
    images: [],
    updatedAt: TODAY
  });
}

// 分类
const categories = MENU_CATEGORIES.map((c) => {
  const patch = CAT_TEXT[c.id] ?? {};
  const subs = (c.subs ?? []).map((s) => ({
    id: s.id,
    name: padLangs(s.name)
  }));
  for (const extra of SUB_NEW[c.id] ?? []) subs.push({ id: extra.id, name: padLangs(extra.name) });
  return {
    id: c.id,
    name: padLangs(patch.name ?? c.name),
    note: padLangs(patch.note ?? c.note),
    subs
  };
});

const doc = {
  schemaVersion: 1,
  updatedAt: TODAY,
  languages: LANGS,
  legacyLanguages: LEGACY_LANGS,
  currency: 'JPY',
  taxIncluded: true,
  allYouCanDrink: ALL_YOU_CAN_DRINK
    ? { price: toInt(ALL_YOU_CAN_DRINK.price), durationMin: 120, note: ALL_YOU_CAN_DRINK.duration }
    : null,
  categories,
  items
};

fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
fs.writeFileSync(OUT_DATA, JSON.stringify(doc, null, 2) + '\n', 'utf8');

/* ============ 8. 报告 ============ */
const changed = items.filter((i) => i.oldPrice !== null && i.oldPrice !== i.price);
const samePrice = items.filter((i) => i.oldPrice !== null && i.oldPrice === i.price && i.cat !== 'beverage');
const added = items.filter((i) => i.oldPrice === null);
const withImg = items.filter((i) => i.images.length > 0);
const needLang = items.filter((i) =>
  ['ko', 'de', 'fr', 'es'].some((l) => !i.name[l] || !i.desc[l] || !i.ingredients[l])
);

const fmt = (n) => (n === null ? '—' : `¥${n.toLocaleString('en-US')}`);
const lines = [];
lines.push('# 价格更新报告（自动生成）');
lines.push('');
lines.push(`生成时间：${new Date().toISOString()}　数据源：\`js/dish-data.js\` → \`src/data/menu.json\``);
lines.push(`价格依据：2026-12-05 新菜单实物照片（\`官网及其文件/图片文件/菜单/新菜单/\`）`);
lines.push('');
lines.push('## 汇总');
lines.push('');
lines.push('| 项 | 数量 |');
lines.push('|---|---|');
lines.push(`| 菜品总数（迁移后） | ${items.length} |`);
lines.push(`| 改价 | ${changed.length} |`);
lines.push(`| 价格未变（食品类） | ${samePrice.length} |`);
lines.push(`| 新增 | ${added.length} |`);
lines.push(`| 下架 | ${removed.length} |`);
lines.push(`| 有实拍图 | ${withImg.length} |`);
lines.push(`| 缺 ko/de/fr/es 文案 | ${needLang.length} |`);
lines.push('');
lines.push('## 改价明细');
lines.push('');
lines.push('| id | 菜品（ja） | 旧价 | 新价 | 差 |');
lines.push('|---|---|---|---|---|');
for (const i of changed) {
  const d = i.price - i.oldPrice;
  lines.push(`| \`${i.id}\` | ${i.name.ja} | ${fmt(i.oldPrice)} | ${fmt(i.price)} | ${d > 0 ? '+' : ''}${d} |`);
}
lines.push('');
lines.push('## 新增');
lines.push('');
lines.push('| id | 菜品（ja） | 价格 |');
lines.push('|---|---|---|');
for (const i of added) lines.push(`| \`${i.id}\` | ${i.name.ja} | ${fmt(i.price)} |`);
lines.push('');
lines.push('## 下架');
lines.push('');
lines.push('| id | 菜品（ja） | 原价 |');
lines.push('|---|---|---|');
for (const r of removed) lines.push(`| \`${r.id}\` | ${r.name} | ${fmt(r.price)} |`);
lines.push('');
lines.push('## 价格未变的食品项');
lines.push('');
lines.push(samePrice.map((i) => `- \`${i.id}\` ${i.name.ja} ${fmt(i.price)}`).join('\n') || '（无）');
lines.push('');
lines.push('## 待办');
lines.push('');
lines.push('- ko / de / fr / es 四种语言的菜名、描述、配料尚缺，P3 阶段补全');
lines.push('- `allergens` 尚未填写（P0 之后按菜逐个标注）');
lines.push('- 无实拍图的菜品：`images: []`，页面用文字版式呈现，不再出现占位串');
lines.push('');

fs.mkdirSync(path.dirname(OUT_REPORT), { recursive: true });
fs.writeFileSync(OUT_REPORT, lines.join('\n'), 'utf8');

console.log(`items=${items.length} changed=${changed.length} added=${added.length} removed=${removed.length} noImg=${items.length - withImg.length} needLang=${needLang.length}`);
