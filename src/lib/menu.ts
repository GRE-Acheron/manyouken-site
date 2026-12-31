import menuData from '../data/menu.json';
import storeData from '../data/store.json';
import servicesData from '../data/services.json';
import type { I18nText, Lang } from './i18n';
import { tx } from './i18n';

export type DishStatus = 'available' | 'sold_out' | 'off_hours';

export interface MenuImage {
  src: string;
  alt: I18nText;
  width?: number;
  height?: number;
}

export interface Availability {
  lunch?: boolean;
  dinner?: boolean;
  weekdayOnly?: boolean;
  weekendOnly?: boolean;
  from?: string;
  to?: string;
  season?: string;
}

export interface CategorySub {
  id: string;
  sort?: number;
  name: I18nText;
}

export interface Category {
  id: string;
  sort: number;
  visible?: boolean;
  name: I18nText;
  note?: I18nText | string;
  subs: CategorySub[];
}

export interface Dish {
  id: string;
  cat: string;
  subcat?: string | null;
  sort: number;
  visible: boolean;
  price: number;
  oldPrice?: number | null;
  priceNote?: string | null;
  status: DishStatus;
  statusNote?: I18nText | null;
  availability?: Availability | null;
  count?: I18nText | null;
  name: I18nText;
  desc: I18nText;
  ingredients: I18nText;
  allergens: string[];
  images: MenuImage[];
  tags: string[];
  updatedAt?: string;
}

export interface CategoryMeta {
  id: string;
  title: I18nText;
  subs: CategorySub[];
}

export const MENU_CATEGORIES = menuData.categories as Category[];
const asTextMap = (value: unknown): I18nText => {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as I18nText;
  if (typeof value === 'string' && value) return { ja: value } as I18nText;
  return {} as I18nText;
};

const asStringList = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map((v) => String(v)).filter(Boolean);
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>)
      .flatMap((v) => String(v).split(/[、,，]/))
      .map((v) => v.trim())
      .filter(Boolean);
  }
  if (typeof value === 'string' && value) {
    return value.split(/[、,，]/).map((v) => v.trim()).filter(Boolean);
  }
  return [];
};

/** 数据里可能混入字符串/对象形式的旧字段，这里统一成前端能用的形状 */
function normalizeDish(raw: Record<string, unknown>): Dish {
  return {
    ...(raw as unknown as Dish),
    name: asTextMap(raw.name),
    desc: asTextMap(raw.desc),
    ingredients: asTextMap(raw.ingredients),
    count: raw.count ? asTextMap(raw.count) : undefined,
    allergens: asStringList(raw.allergens),
    tags: asStringList(raw.tags),
    images: Array.isArray(raw.images) ? (raw.images as MenuImage[]) : [],
  };
}

export const DISHES = (menuData.items as unknown as Record<string, unknown>[]).map(normalizeDish);
export const MENU_META = {
  updatedAt: menuData.updatedAt,
  taxIncluded: menuData.taxIncluded,
  currency: menuData.currency,
};

export const STORE = storeData as unknown as Record<string, any>;
export const SERVICES = servicesData as unknown as {
  title: I18nText;
  intro?: I18nText;
  items: Array<{ id: string; enabled: boolean; icon: string; label: I18nText }>;
};

/* ---------------- 查询 ---------------- */


function pickLang(map: Record<string, string> | undefined, lang: Lang): string {
  if (!map) return '';
  const own = String(map[lang] ?? '').trim();
  if (own) return own;
  // 未翻译的语言回落到日语基准（后台保存时会自动机翻补齐）
  return String(map.ja ?? map.en ?? '').trim();
}

export function visibleDishes(): Dish[] {
  return DISHES.filter((d) => d.visible !== false);
}

export function dishesByCat(cat: string): Dish[] {
  return visibleDishes()
    .filter((d) => d.cat === cat)
    .sort((a, b) => a.sort - b.sort);
}

export function dishesBySub(cat: string, subcat: string): Dish[] {
  return dishesByCat(cat).filter((d) => d.subcat === subcat);
}

export function dishById(id: string): Dish | undefined {
  return DISHES.find((d) => d.id === id);
}

export function categoriesWithItems(): Array<Category & { items: Dish[] }> {
  return MENU_CATEGORIES.filter((c) => c.visible !== false)
    .slice()
    .sort((a, b) => a.sort - b.sort)
    .map((c) => ({ ...c, items: dishesByCat(c.id) }))
    .filter((c) => c.items.length > 0);
}

/**
 * 看板商品：优先取数据里打了「名物 / 看板商品 / signature」标签的，
 * 不足时用「有实拍图 + 属于点心/逸品/面类」的条目补齐，保证首页不留空段。
 */
const SIGNATURE_TAGS = ['名物', '看板商品', 'signature', 'recommended'];

export function signatureDishes(limit = 6): Dish[] {
  const all = visibleDishes().sort((a, b) => a.sort - b.sort);
  const isSig = (d: Dish) => d.tags.some((tag) => SIGNATURE_TAGS.includes(tag));
  const hasImg = (d: Dish) => (d.images?.length ?? 0) > 0;
  const score = (d: Dish) => (isSig(d) ? 2 : 0) + (hasImg(d) ? 1 : 0);

  return all
    .filter((d) => isSig(d) || hasImg(d))
    .sort((a, b) => score(b) - score(a) || a.sort - b.sort)
    .slice(0, limit);
}

/** 按标签取（lunch / dinner / takeout / dinner_only …） */
export function dishesByTag(tag: string): Dish[] {
  return visibleDishes()
    .filter((d) => d.tags.includes(tag))
    .sort((a, b) => a.sort - b.sort);
}

/** 首个可用图片；没有则返回 null（走占位图组件，绝不输出坏图） */
export function primaryImage(dish: Dish): MenuImage | null {
  const img = dish.images?.[0];
  if (!img || !img.src) return null;
  return img;
}

export function hasRealImage(dish: Dish): boolean {
  const img = primaryImage(dish);
  return !!img && !/placeholder/i.test(img.src);
}

/* ---------------- 展示辅助 ---------------- */

/** 状态徽标文案 key */
export function statusKey(dish: Dish): 'status.sold_out' | 'status.off_hours' | null {
  if (dish.status === 'sold_out') return 'status.sold_out';
  if (dish.status === 'off_hours') return 'status.off_hours';
  return null;
}

/** 供应时段说明（off_hours 时用，如只晚餐 / 只周末） */
export function availabilityNote(dish: Dish, lang: Lang): string {
  const a = dish.availability;
  if (!a) return '';
  if (a.season) return tx({ [lang]: a.season }, lang);
  if (a.dinner && !a.lunch) return 'dinner-only';
  if (a.weekendOnly) return 'weekend-only';
  if (a.weekdayOnly) return 'weekday-only';
  if (a.from && a.to) return `${a.from}–${a.to}`;
  return '';
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map((v) => String(v)).join('、');
  return '';
}

export function dishLabel(dish: Dish, lang: Lang): string {
  return pickLang(dish.name, lang) || tx(dish.name, lang);
}

export function dishCount(dish: Dish, lang: Lang): string {
  return dish.count ? tx(dish.count, lang) : '';
}

/** 分类下实际条目数（用于「n 品」说明，杜绝文案与实际不符） */
export function countOfCat(cat: string): number {
  return dishesByCat(cat).length;
}

export function totalDishCount(): number {
  return visibleDishes().length;
}

const seals: Record<string,string> = {
  set:'昼膳', 'tea-party':'飲茶', course:'宴席', dimsum:'点心',
  dessert:'甘味', dish:'一品', staple:'主食', beverage:'飲物',
};
export const dishSeal = (category:string) => seals[category] ?? '万葉';
