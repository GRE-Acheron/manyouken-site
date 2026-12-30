export function menuIndex(data) {
  const items = new Map();
  if (data?.ok !== true || !Array.isArray(data.items)) return items;
  for (const item of data.items) {
    if (typeof item?.id !== 'string' || !item.id.trim()) continue;
    // Ambiguous IDs keep their static card.
    items.set(item.id, items.has(item.id) ? null : item);
  }
  return items;
}

// Page lifetime only. Filters and cards must see the same release.
export function createMenuReader(fetcher, pageRelease = () => undefined) {
  const reads = new Map();
  async function read(lang) {
    const response = await fetcher('/api/public/menu?lang=' + encodeURIComponent(lang), {
      headers: { accept: 'application/json' },
    });
    if (!response.ok) return new Map();
    const data = await response.json();
    // Old and new edges can coexist while a release or rollback propagates.
    const expected = pageRelease();
    if (expected !== undefined && expected !== (data?.releaseId ?? '')) return new Map();
    return menuIndex(data);
  }
  return lang => {
    if (!reads.has(lang)) reads.set(lang, read(lang));
    return reads.get(lang);
  };
}

export const readMenu = createMenuReader(
  (url, options) => fetch(url, options),
  () => typeof document === 'undefined' ? undefined : document.querySelector('[data-menu-release]')?.dataset.menuRelease
);
