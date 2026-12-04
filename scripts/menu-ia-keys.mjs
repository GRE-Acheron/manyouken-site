/**
 * 補助スクリプト：お品書きの階層化に伴う文言キーの追加と、
 * 「看板メニュー」→「お品書き」への呼称統一（9 言語ぶん、冪等）。
 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'src', 'i18n');

const NAV_MENU = {
  ja: 'お品書き',
  en: 'Menu',
  'zh-CN': '菜单',
  'zh-TW': '菜單',
  ko: '메뉴',
  de: 'Speisekarte',
  fr: 'Carte',
  es: 'Carta',
  ru: 'Меню',
};

const CTA_MENU = {
  ja: 'お品書きを見る',
  en: 'View the menu',
  'zh-CN': '查看菜单',
  'zh-TW': '查看菜單',
  ko: '메뉴 보기',
  de: 'Speisekarte ansehen',
  fr: 'Voir la carte',
  es: 'Ver la carta',
  ru: 'Смотреть меню',
};

const NEW = {
  'menu.pick': {
    ja: '分類から選ぶ',
    en: 'Choose a section',
    'zh-CN': '按分类查看',
    'zh-TW': '按分類查看',
    ko: '분류에서 고르기',
    de: 'Rubrik wählen',
    fr: 'Choisir une rubrique',
    es: 'Elegir una sección',
    ru: 'Выбрать раздел',
  },
  'menu.subs': {
    ja: '種類',
    en: 'Kinds',
    'zh-CN': '种类',
    'zh-TW': '種類',
    ko: '종류',
    de: 'Arten',
    fr: 'Variétés',
    es: 'Variedades',
    ru: 'Виды',
  },
  'menu.back': {
    ja: 'お品書きに戻る',
    en: 'Back to the menu',
    'zh-CN': '返回菜单',
    'zh-TW': '返回菜單',
    ko: '메뉴로 돌아가기',
    de: 'Zurück zur Speisekarte',
    fr: 'Retour à la carte',
    es: 'Volver a la carta',
    ru: 'Назад к меню',
  },
  'menu.item_total': {
    ja: 'この分類に {n} 品',
    en: '{n} items in this section',
    'zh-CN': '本分类共 {n} 道',
    'zh-TW': '本分類共 {n} 道',
    ko: '이 분류에 {n}가지',
    de: '{n} Gerichte in dieser Rubrik',
    fr: '{n} plats dans cette rubrique',
    es: '{n} platos en esta sección',
    ru: 'Блюд в разделе: {n}',
  },
  'menu.note': {
    ja: '分類をひらくと、材料とアレルゲンをご覧いただけます。',
    en: 'Open a section to see ingredients and allergens.',
    'zh-CN': '点开任意分类，可查看材料与过敏原。',
    'zh-TW': '點開任意分類，可查看材料與過敏原。',
    ko: '분류를 열면 재료와 알레르기 정보를 볼 수 있습니다.',
    de: 'In jeder Rubrik finden Sie Zutaten und Allergene.',
    fr: 'Ouvrez une rubrique pour voir les ingrédients et allergènes.',
    es: 'Abra una sección para ver ingredientes y alérgenos.',
    ru: 'Откройте раздел, чтобы увидеть состав и аллергены.',
  },
};

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'menu.json');

for (const file of files) {
  const lang = file.replace('.json', '');
  const full = path.join(DIR, file);
  const dict = JSON.parse(fs.readFileSync(full, 'utf8'));

  dict['nav.menu'] = NAV_MENU[lang] ?? dict['nav.menu'];
  dict['hero.cta_menu'] = CTA_MENU[lang] ?? dict['hero.cta_menu'];

  for (const [key, table] of Object.entries(NEW)) {
    dict[key] = table[lang] ?? table.en;
  }

  // キー順を安定させる（アルファベット順）
  const sorted = {};
  for (const key of Object.keys(dict).sort()) sorted[key] = dict[key];

  fs.writeFileSync(full, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  console.log(lang, Object.keys(sorted).length, 'keys');
}
