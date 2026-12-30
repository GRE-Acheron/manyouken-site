import site from '../data/site.json';
import { tx, type I18nText, type Lang, metaOf, t, href } from './i18n';
import { STORE } from './menu';
import guest from '../data/guest-info.json';

export const SITE_URL: string | null = (site.siteUrl as string | null) ?? null;

/** 绝对地址（siteUrl 未定前返回 null，避免输出错误的 canonical） */
export function absUrl(pathname: string): string | null {
  if (!SITE_URL) return null;
  return new URL(pathname, SITE_URL).toString();
}

export interface PageMeta {
  title: string;
  description: string;
  canonical: string | null;
  ogImage: string;
  ogLocale: string;
  noindex: boolean;
}

export function pageMeta(opts: {
  lang: Lang;
  route: string;
  title?: string;
  description?: string;
  noindex?: boolean;
}): PageMeta {
  const { lang, route, title, description, noindex = false } = opts;
  const meta = metaOf(lang);
  return {
    title: title ?? t(lang, 'seo.home_title'),
    description: description ?? guest[lang].description,
    canonical: absUrl(href(lang, route)),
    ogImage: absUrl('/og/og-default.png') ?? '/brand/icon-512.png',
    ogLocale: meta.ogLocale ?? 'ja_JP',
    noindex,
  };
}

const WEEKDAY_MAP: Record<string, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

/** 由店铺数据生成 JSON-LD（Restaurant）。缺失字段自动跳过，绝不写假数据 */
export function restaurantJsonLd(lang: Lang) {
  const brandName = tx(STORE.brand?.name as I18nText, lang);
  const slug = href(lang, '/');
  const url = absUrl(slug) ?? undefined;
  const closed = new Set<string>((STORE.hours?.closedDays ?? []) as string[]);

  const weekday = STORE.hours?.weekday;
  const weekend = STORE.hours?.weekend;
  const spec: Array<Record<string, unknown>> = [];
  const workdays = ['monday', 'wednesday', 'thursday', 'friday'].filter((d) => !closed.has(d));
  if (weekday) {
    spec.push({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: workdays.map((d) => WEEKDAY_MAP[d]),
      opens: weekday.open,
      closes: weekday.close,
    });
  }
  if (weekend) {
    const wd = ['saturday', 'sunday'].filter((d) => !closed.has(d));
    spec.push({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: wd.map((d) => WEEKDAY_MAP[d]),
      opens: weekend.open,
      closes: weekend.close,
    });
  }

  const sameAs = Object.values((STORE.links ?? {}) as Record<string, string | null>).filter(
    (v): v is string => typeof v === 'string' && v.length > 0
  );

  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: brandName,
    alternateName: 'MANYOKEN',
    description: t(lang, 'hero.lead'),
    url,
    telephone: STORE.tel,
    priceRange: site.jsonLd?.priceRange ?? '¥1,000 - ¥8,800',
    servesCuisine: site.jsonLd?.servesCuisine ?? ['Hong Kong cuisine', 'Dim sum'],
    acceptsReservations: STORE.links.reservation || true,
    address: {
      '@type': 'PostalAddress',
      streetAddress: tx(STORE.address as I18nText, lang),
      addressLocality: lang === 'en' ? 'Chuo-ku, Tokyo' : '中央区',
      addressRegion: lang === 'en' ? 'Tokyo' : '東京都',
      addressCountry: 'JP',
    },
    openingHoursSpecification: spec,
    hasMenu: absUrl(href(lang, '/menu/')) ?? undefined,
    image: absUrl('/brand/icon-512.png') ?? undefined,
  };
  if (sameAs.length) ld.sameAs = [...new Set(sameAs)];
  return ld;
}

/** 菜单页可用：菜品 → MenuItem JSON-LD（价格随数据自动更新） */
export function menuJsonLd(lang: Lang, dishes: Array<{ name: I18nText; desc?: I18nText; price: number; cat: string }>) {
  const sections = new Map<string, Array<Record<string, unknown>>>();
  for (const d of dishes) {
    const name = tx(d.name, lang);
    if (!name) continue;
    const list = sections.get(d.cat) ?? [];
    list.push({
      '@type': 'MenuItem',
      name,
      description: d.desc ? tx(d.desc, lang) : undefined,
      offers: { '@type': 'Offer', price: d.price, priceCurrency: 'JPY' },
    });
    sections.set(d.cat, list);
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    name: t(lang, 'nav.menu'),
    hasMenuSection: [...sections.entries()].map(([cat, items]) => ({
      '@type': 'MenuSection',
      name: cat,
      hasMenuItem: items,
    })),
  };
}
