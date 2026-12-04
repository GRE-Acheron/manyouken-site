import site from '../data/site.json';
import ja from '../i18n/ja.json';
import en from '../i18n/en.json';
import zhCN from '../i18n/zh-CN.json';
import zhTW from '../i18n/zh-TW.json';
import ko from '../i18n/ko.json';
import de from '../i18n/de.json';
import fr from '../i18n/fr.json';
import es from '../i18n/es.json';
import ru from '../i18n/ru.json';

export type Lang = 'ja' | 'en' | 'zh-CN' | 'zh-TW' | 'ko' | 'de' | 'fr' | 'es' | 'ru';

export type Dict = Record<string, string | null>;
/** 任何带语言键的对象（菜品名/说明/店铺文案等） */
export type I18nText = Partial<Record<Lang, string | null>>;

export interface LanguageMeta {
  code: Lang;
  path: string;
  htmlLang: string;
  label: string;
  ogLocale?: string;
  primary?: boolean;
}

export const LANGUAGES = site.languages as LanguageMeta[];
export const DEFAULT_LANG = site.defaultLang as Lang;
export const STORAGE_KEY = site.storageKey;

const DICTS: Record<Lang, Dict> = {
  ja,
  en,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  ko,
  de,
  fr,
  es,
  ru,
};

/** 回退链：自身 → en → ja（ja 是权威源，永远不会缺） */
const FALLBACK: Record<Lang, Lang[]> = {
  ja: ['ja'],
  en: ['en', 'ja'],
  'zh-CN': ['zh-CN', 'zh-TW', 'en', 'ja'],
  'zh-TW': ['zh-TW', 'zh-CN', 'en', 'ja'],
  ko: ['ko', 'en', 'ja'],
  de: ['de', 'en', 'ja'],
  fr: ['fr', 'en', 'ja'],
  es: ['es', 'en', 'ja'],
  ru: ['ru', 'en', 'ja'],
};

const LOCALES: Record<Lang, string> = {
  ja: 'ja-JP',
  en: 'en-US',
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  ko: 'ko-KR',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  ru: 'ru-RU',
};

/** 纯语言键取文案；缺失回退，最终回退 key 本身（便于发现漏翻） */
export function t(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  for (const l of FALLBACK[lang]) {
    const v = DICTS[l]?.[key];
    if (typeof v === 'string' && v) {
      return vars ? v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : v;
    }
  }
  return key;
}

/** 取带语言键的数据字段 */
export function tx(obj: I18nText | undefined | null, lang: Lang, fallback = ''): string {
  if (!obj) return fallback;
  for (const l of FALLBACK[lang]) {
    const v = obj[l];
    if (typeof v === 'string' && v) return v;
  }
  return fallback;
}

export function isLang(v: string): v is Lang {
  return LANGUAGES.some((l) => l.code === v);
}

export function metaOf(lang: Lang): LanguageMeta {
  return LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0]!;
}

/** URL 前缀，如 zh-CN → /zh-cn */
export function prefixOf(lang: Lang): string {
  return '/' + metaOf(lang).path;
}

/** 生成站内链接：route 以 / 开头，返回 /<lang>/<route> 并保证结尾斜杠 */
export function href(lang: Lang, route = '/'): string {
  const clean = route.replace(/^\/+|\/+$/g, '');
  return clean ? `${prefixOf(lang)}/${clean}/` : `${prefixOf(lang)}/`;
}

/** 从 pathname 解析当前语言；未命中返回 null */
export function langFromPath(pathname: string): Lang | null {
  const seg = pathname.split('/').filter(Boolean)[0] ?? '';
  const hit = LANGUAGES.find((l) => l.path === seg.toLowerCase());
  return hit ? hit.code : null;
}

/** 同一页面在 9 种语言下的地址（hreflang / 语言切换用） */
export function alternates(route = '/'): Array<{ lang: Lang; href: string }> {
  return LANGUAGES.map((l) => ({ lang: l.code, href: href(l.code, route) }));
}

/** 价格格式化：ja 用「1,500円」，其他用「¥1,500」（按各语言千分位习惯） */
export function formatPrice(price: number, lang: Lang): string {
  const num = new Intl.NumberFormat(LOCALES[lang]).format(price);
  return lang === 'ja' ? `${num}円` : `¥${num}`;
}

/** 仅数字（用于大字价格排版） */
export function formatNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang]).format(n);
}

export function currencySymbol(lang: Lang): string {
  return lang === 'ja' ? '円' : '¥';
}

/** 日期格式化（页脚年份等） */
export function formatDate(d: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}
