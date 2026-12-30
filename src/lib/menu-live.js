import { readMenu } from './menu-snapshot.js';

// A missing field means no change. Explicit null means use the store logo.
export function updateMedia(card, item) {
  const src = item.src;
  if (src !== null && typeof src !== 'string') return;
  const figure = card.querySelector('.dish-card__media');
  const img = figure?.querySelector('img');
  if (!img) return;
  const photo = Boolean(src?.trim()) && !/placeholder/i.test(src);
  const next = photo ? src : '/brand/wordmark-vertical.png';
  if (img.getAttribute('src') === next && img.classList.contains('dish-card__logo') === !photo) return;
  card.classList.toggle('dish-card--media', photo);
  figure.classList.toggle('dish-card__media--empty', !photo);
  img.classList.toggle('dish-card__logo', !photo);
  if (photo) {
    figure.removeAttribute('aria-hidden');
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.alt = card.querySelector('.dish-card__name')?.textContent.trim() || '';
  } else {
    figure.setAttribute('aria-hidden', 'true');
    img.width = 318;
    img.height = 781;
    img.alt = '';
  }
  img.setAttribute('src', next);
}

export async function refreshMenu(lang) {
  let byId;
  try {
    byId = await readMenu(lang);
  } catch {
    return; // Keep static cards on network or parsing errors.
  }
  if (!byId.size) return;

  const yen = (n) => Number(n).toLocaleString(lang);

  const paint = (card, it) => {
    // 菜名与数量：只在接口给到「非空字符串」时覆盖，绝不写入对象
    const nameEl = card.querySelector('.dish-card__name');
    if (nameEl && typeof it.name === 'string' && it.name.trim()) {
      const textNode = Array.from(nameEl.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim());
      if (textNode) textNode.textContent = it.name;
      else nameEl.textContent = it.name;
      const button = card.querySelector('[data-dish-id]');
      const hint = button?.querySelector('.visually-hidden')?.textContent;
      if (hint) button.setAttribute('aria-label', it.name + ' — ' + hint);
    }
    let countEl = card.querySelector('.dish-card__count');
    if (nameEl && !countEl && typeof it.countText === 'string' && it.countText) {
      countEl = document.createElement('span');
      countEl.className = 'dish-card__count';
      nameEl.append(' ', countEl);
    }
    if (countEl && typeof it.countText === 'string') {
      if (it.countText) countEl.textContent = it.countText;
      else countEl.remove();
    }
    // 价格
    const priceEl = card.querySelector('.dish-card__price');
    if (priceEl && Number.isSafeInteger(it.price) && it.price > 0) {
      if (lang === 'ja') {
        priceEl.innerHTML = `${yen(it.price)}<span class="dish-card__unit">円</span>`;
      } else {
        priceEl.innerHTML = `<span class="dish-card__unit">¥</span>${yen(it.price)}`;
      }
    }

    // 售罄 / 时段外
    let badge = card.querySelector('.badge--status');
    const label = it.statusLabel;
    if (typeof label === 'string' && label) {
      if (!badge) {
        badge = document.createElement('p');
        badge.className = 'badge badge--status';
        const anchor = card.querySelector('.dish-card__desc');
        const body = card.querySelector('.dish-card__body');
        if (body) body.insertBefore(badge, anchor ?? null);
      }
      badge.textContent = label;
    } else if (badge && label === '') {
      badge.remove();
    }

    // 说明
    let descEl = card.querySelector('.dish-card__desc');
    if (!descEl && card.dataset.showDesc === 'yes' && typeof it.desc === 'string' && it.desc) {
      descEl = document.createElement('p');
      descEl.className = 'dish-card__desc';
      const body = card.querySelector('.dish-card__body');
      body.insertBefore(descEl, body.querySelector('.yumcha-details'));
    }
    if (descEl && typeof it.desc === 'string') {
      if (it.desc) descEl.textContent = it.desc;
      else descEl.remove();
    }

    updateMedia(card, it);
    document.dispatchEvent(new CustomEvent('menu:card-updated', {
      detail: {
        id: it.id, price: priceEl?.textContent, status: it.statusLabel,
        name: it.name, desc: it.desc, count: it.countText, src: it.src
      }
    }));
  };

  for (const card of document.querySelectorAll('.dish-card')) {
    const id = card.querySelector('[data-dish-id]')?.getAttribute('data-dish-id');
    const item = id && byId.get(id);
    if (!item) continue;
    try {
      paint(card, item);
    } catch {
      console.warn('Menu card update skipped', id);
    }
  }
}
