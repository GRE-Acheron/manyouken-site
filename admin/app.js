/* 万葉軒 管理后台（无构建的原生 JS） */

const LANGS = ['ja', 'en', 'zh-CN', 'zh-TW', 'ko', 'de', 'fr', 'es', 'ru'];
const LANG_LABEL = { ja: '日本語', en: 'English', 'zh-CN': '简体中文', 'zh-TW': '繁體中文', ko: '한국어', de: 'Deutsch', fr: 'Français', es: 'Español', ru: 'Русский' };
const STATUS = { available: '在售', sold_out: '售罄', off_hours: '时段外' };

const app = document.getElementById('app');
// 私有仓库中的新图片需等构建上线，预览不可用时保留占位和删除按钮。
app.addEventListener('error', (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.getAttribute('src')?.startsWith('/images/dish/')) return;
  img.title = '照片暂时无法预览，发布后请核对';
  img.alt = img.title;
  img.src = '/brand/wordmark-vertical.png';
}, true);

const state = {
  user: null,
  staff: [],
  shifts: [],
  payroll: [],
  ym: new Date().toISOString().slice(0, 7),
  members: [],
  handbook: [],
  schedule: [],
  tagGroups: [],
  tab: 'dishes',
  dishes: [],
  categories: [],
  query: '',
  filterCat: '',
  editing: null,
  editLang: 'ja',
  lang: 'ja',
  i18n: null,
  i18nQuery: '',
  users: [],
  toastTimer: 0,
};

/* ---------------------------------- 工具 ---------------------------------- */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(path, options = {}) {
  const res = await fetch('/api' + path, {
    credentials: 'same-origin',
    ...options,
    headers: options.body && !(options.body instanceof FormData)
      ? { 'content-type': 'application/json', ...(options.headers ?? {}) }
      : (options.headers ?? {}),
  });
  if (res.status === 401) {
    state.user = null;
    render();
    throw new Error('请先登录');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? data.error ?? `HTTP ${res.status}`);
  return data;
}

function toast(message) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.dataset.show = 'true';
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => (el.dataset.show = 'false'), 2200);
}

const money = (n) => `¥${Number(n ?? 0).toLocaleString('zh-CN')}`;

/* ---------------------------------- 登录 ---------------------------------- */

function renderLogin() {
  app.innerHTML = `
    <div class="login">
      <form class="login__card" id="login-form">
        <p class="login__mark">万葉軒</p>
        <p class="login__sub">内容管理 · CONTENT</p>
        <div class="field">
          <label for="passphrase">合言葉</label>
          <input class="input" id="passphrase" type="password" autocomplete="off"
                 autocapitalize="characters" spellcheck="false" required
                 placeholder="请输入合言葉" />
        </div>
        <button class="btn" style="width:100%" type="submit">进入</button>
      </form>
    </div>`;

  const input = document.getElementById('passphrase');
  input.focus();

  document.getElementById('login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const data = await api('/login', {
        method: 'POST',
        body: JSON.stringify({ passphrase: input.value.trim() }),
      });
      state.user = data.user;
      // 从 /guide/ 被挡下来时会带 ?next=，登录后直接送回原页面
      const next = new URLSearchParams(location.search).get('next');
      if (next && next.startsWith('/')) {
        location.replace(next);
        return;
      }
      await bootstrap();
    } catch (error) {
      input.select();
      toast(error.message);
    }
  });
}

/* ---------------------------------- 布局 ---------------------------------- */

const TABS = [
  ['dishes', '菜品'],
  ['store', '店铺'],
  ['services', '服务'],
  ['i18n', '文案'],
  ['calendar', '日历'],
  ['schedule', '日程审计'],
  ['qr', '二维码'],
  ['publish', '发布'],
];

function renderShell() {
  const inner = state.editing ? renderEditor() : renderTab();
  app.innerHTML = `
    <div class="topbar">
      <p class="topbar__title">万葉軒 管理</p>
      <span class="topbar__user">${esc(state.user.name)}</span>
      <a class="btn btn--ghost btn--sm" href="/assets/" target="_blank" rel="noopener">资产台账</a>
      <a class="btn btn--ghost btn--sm" href="/guide/" target="_blank" rel="noopener">使用指南</a>
      <button class="btn btn--ghost btn--sm" id="logout">退出</button>
    </div>
    ${state.editing ? '' : `<nav class="tabs">${TABS.map(([id, label]) =>
      `<button class="tab" data-tab="${id}" aria-selected="${state.tab === id}">${label}</button>`).join('')}</nav>`}
    <main class="main">${inner}</main>`;

  app.querySelectorAll('[data-tab]').forEach((el) =>
    el.addEventListener('click', () => {
      state.tab = el.dataset.tab;
      state.editing = null;
      if (state.tab === 'shifts') { refreshShifts(); return; }
      if (state.tab === 'members') { refreshMembers(); return; }
      render();
    }));

  if (state.tab === 'shifts') bindShifts();
  if (state.tab === 'members') bindMembers();
  if (state.tab === 'handbook') bindHandbook();
  if (state.tab === 'schedule') bindSchedule();
  if (state.tab === 'calendar') bindCalendar();

  document.getElementById('logout').addEventListener('click', async () => {
    await api('/logout', { method: 'POST' });
    state.user = null;
    render();
  });

  bindTab();
}

function render() {
  if (!state.user) {
    renderLogin();
    return;
  }
  renderShell();
}

/* ---------------------------------- 菜品列表 ---------------------------------- */

function renderTab() {
  if (state.tab === 'dishes') return renderDishes();
  if (state.tab === 'store') return renderStore();
  if (state.tab === 'services') return renderServices();
  if (state.tab === 'i18n') return renderI18n();
  if (state.tab === 'shifts') return renderShifts();
  if (state.tab === 'members') return renderMembers();
  if (state.tab === 'handbook') return renderHandbook();
  if (state.tab === 'schedule') return renderSchedule();
  if (state.tab === 'calendar') return renderCalendar();
  if (state.tab === 'qr') return renderQr();
  if (state.tab === 'publish') return renderPublish();
  return '';
}

function renderDishes() {
  const cats = state.categories;
  const list = state.dishes.filter((d) => {
    if (state.filterCat && d.cat !== state.filterCat) return false;
    if (!state.query) return true;
    const needle = state.query.toLowerCase();
    return Object.values(d.name ?? {}).some((v) => v && String(v).toLowerCase().includes(needle)) || d.id.includes(needle);
  });

  return `
    <div class="field">
      <input class="input" id="q" placeholder="按菜名 / id 搜索" value="${esc(state.query)}" />
    </div>
    <div class="row" style="margin-bottom:12px">
      <select class="select" id="filter-cat">
        <option value="">全部分类 (${state.dishes.length})</option>
        ${cats.map((c) => `<option value="${c.id}" ${state.filterCat === c.id ? 'selected' : ''}>${esc(c.name?.['zh-CN'] ?? c.name?.ja ?? c.id)} (${state.dishes.filter((d) => d.cat === c.id).length})</option>`).join('')}
      </select>
      <button class="btn" id="new-dish" style="flex:0 0 auto">＋ 新增</button>
    </div>
    <div class="list">
      ${list.map((d) => `
        <article class="dish" data-id="${esc(d.id)}">
          <div class="dish__thumb">${d.images?.[0]?.src ? `<img src="${esc(d.images[0].src)}" alt="" loading="lazy" />` : '<img class="dish__thumb-ph" src="/brand/wordmark-vertical.png" alt="" loading="lazy" />'}</div>
          <div>
            <div class="dish__name">${esc(d.name?.ja ?? d.id)}</div>
            <div class="dish__meta">
              ${esc(catName(d.cat))}${d.subcat ? ' / ' + esc(subName(d)) : ''}
              ${d.status !== 'available' ? `<span class="pill ${d.status === 'sold_out' ? 'pill--soldout' : 'pill--off'}">${STATUS[d.status]}</span>` : ''}
              ${d.visible === false ? '<span class="pill pill--hidden">隐藏</span>' : ''}
            </div>
          </div>
          <div class="dish__price">${money(d.price)}</div>
          <button class="dish__del" type="button" data-del="${esc(d.id)}" title="删除这道菜">✕</button>
        </article>`).join('')}
    </div>
    <p class="muted" style="margin-top:14px">${list.length} 条</p>`;
}

const catName = (id) => { const c = state.categories.find((x) => x.id === id); return c?.name?.['zh-CN'] ?? c?.name?.ja ?? id; };
const subName = (dish) => {
  const cat = state.categories.find((c) => c.id === dish.cat);
  const sub = cat?.subs?.find((s) => s.id === dish.subcat);
  return sub?.name?.['zh-CN'] ?? sub?.name?.ja ?? dish.subcat;
};

/* ---------------------------------- 菜品编辑 ---------------------------------- */

function renderEditor() {
  const d = state.editing;
  const lang = state.editLang;
  // 历史脏数据里 name/desc/ingredients/count 可能是字符串，读之前先归一
  d.name = mapOf(d.name);
  d.desc = mapOf(d.desc);
  d.ingredients = mapOf(d.ingredients);
  d.count = mapOf(d.count);
  const name = d.name[lang] ?? '';
  const desc = d.desc?.[lang] ?? '';
  const ingRaw = d.ingredients?.[lang];
  const ing = Array.isArray(ingRaw) ? ingRaw.join('、') : (ingRaw ?? '');
  const alRaw = d.allergens;
  const allergens = Array.isArray(alRaw) ? alRaw.join('、') : (alRaw ?? '');

  return `
    <div class="editor-head">
      <button class="btn btn--ghost btn--sm" id="back">← 一覧</button>
      <h2>${esc(d.name?.ja ?? d.id)}</h2>
    </div>

    <div class="card">
      <div class="row">
        <div class="field" style="flex:1 1 120px">
          <label>id（変更不可）</label>
          <input class="input" value="${esc(d.id)}" disabled />
        </div>
        <div class="field" style="flex:1 1 120px">
          <label>分類</label>
          <select class="select" id="f-cat">
            ${state.categories.map((c) => `<option value="${c.id}" ${d.cat === c.id ? 'selected' : ''}>${esc(c.name?.['zh-CN'] ?? c.name?.ja ?? c.id)}</option>`).join('')}
          </select>
        </div>
        <div class="field" style="flex:1 1 120px">
          <label>小分類</label>
          <select class="select" id="f-subcat">
            <option value="">—</option>
            ${(state.categories.find((c) => c.id === d.cat)?.subs ?? []).map((s) =>
              `<option value="${s.id}" ${d.subcat === s.id ? 'selected' : ''}>${esc(s.name?.['zh-CN'] ?? s.name?.ja ?? s.id)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="row">
        <div class="field" style="flex:1 1 120px">
          <label>价格（日元）</label>
          <input class="input" id="f-price" type="number" inputmode="numeric" value="${Number(d.price ?? 0)}" />
        </div>
        <div class="field" style="flex:1 1 120px">
          <label>原价（可空）</label>
          <input class="input" id="f-oldprice" type="number" inputmode="numeric" value="${d.oldPrice && d.oldPrice !== d.price ? d.oldPrice : ''}" />
        </div>
        <div class="field" style="flex:1 1 120px">
          <label>状态</label>
          <select class="select" id="f-status">
            ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="row">
        <div class="field" style="flex:1 1 120px">
          <label>排序（步进 10）</label>
          <input class="input" id="f-sort" type="number" value="${Number(d.sort ?? 100)}" />
        </div>
        <div class="field" style="flex:1 1 120px">
          <label>表示</label>
          <select class="select" id="f-visible">
            <option value="true" ${d.visible !== false ? 'selected' : ''}>显示</option>
            <option value="false" ${d.visible === false ? 'selected' : ''}>隐藏（前台不显示）</option>
          </select>
        </div>
        <div class="field" style="flex:1 1 120px">
          <label>数量表記（例：2個）</label>
          <input class="input" id="f-count" value="${esc(d.count?.[lang] ?? '')}" />
        </div>
      </div>
    </div>

    <div class="card">
      <div class="langbar">
        ${LANGS.map((l) => `<button data-lang="${l}" aria-pressed="${lang === l}">${LANG_LABEL[l]}</button>`).join('')}
        <button class="btn btn--ghost btn--sm" id="mt" type="button"
          ${lang === 'ja' ? 'disabled title="日语是基准"'
            : `title="把日语机翻成 ${LANG_LABEL[lang]}"`}>机翻日语 → ${LANG_LABEL[lang]}</button>
      </div>
      <div class="field" style="margin-top:10px">
        <label>菜名（${LANG_LABEL[lang]}）</label>
        <input class="input" id="f-name" value="${esc(name)}" />
      </div>
      <div class="field">
        <label>説明（${LANG_LABEL[lang]}）— 留空则前台不显示</label>
        <textarea class="textarea" id="f-desc">${esc(desc)}</textarea>
      </div>
      <div class="field">
        <label>材料（${LANG_LABEL[lang]}）— 用「、」分隔</label>
        <input class="input" id="f-ing" value="${esc(ing)}" />
      </div>
      <div class="field">
        <label>过敏原（用「、」分隔・各语言共用）</label>
        <input class="input" id="f-allergen" value="${esc(allergens)}" />
      </div>
    </div>

    <div class="card">
      <label class="muted">标签（帮客人快速锁定想吃的，可多选）</label>
      <div id="f-tags" class="tagpicks">${renderTagPicks(d)}</div>
    </div>

    <div class="card">
      <label class="muted">照片（一道菜只保留一张，重新上传会替换旧的）</label>
      <div class="thumbs" style="margin-top:8px">
        ${(d.images ?? []).map((img, i) => `
          <div class="thumb">
            <img src="${esc(img.src)}" alt="" />
            <button class="thumb__del" data-del-img="${i}" title="删除">✕</button>
          </div>`).join('')}
        <label class="upload">
          ${(d.images ?? []).length ? '↻ 替换照片' : '＋ 上传照片'}
          <input type="file" id="f-file" accept="image/*" hidden />
        </label>
      </div>
    </div>

    <div class="sticky-actions">
      <button class="btn" id="save" style="flex:1">保存</button>
      <button class="btn btn--danger btn--sm" id="del">删除</button>
    </div>`;
}


function pickText(value, lang = 'zh-CN') {
  if (value == null) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('{')) {
      try {
        const obj = JSON.parse(trimmed);
        return obj[lang] ?? obj['zh-CN'] ?? obj.ja ?? obj.en ?? Object.values(obj)[0] ?? '';
      } catch { return value; }
    }
    return value;
  }
  if (typeof value === 'object') return value[lang] ?? value['zh-CN'] ?? value.ja ?? '';
  return String(value);
}

function mergeText(value, lang, text) {
  let obj = {};
  if (typeof value === 'string' && value.trim().startsWith('{')) {
    try { obj = JSON.parse(value); } catch { obj = {}; }
  } else if (value && typeof value === 'object') {
    obj = { ...value };
  }
  obj[lang] = text;
  return JSON.stringify(obj);
}



/* ---------------------------------- 一键售罄 ---------------------------------- */

function bindQuickStatus() {
  document.querySelectorAll('[data-quick-status]').forEach((btn) => {
    btn.addEventListener('click', async (event) => {
      event.stopPropagation();
      const id = btn.dataset.quickStatus;
      const dish = state.dishes.find((d) => d.id === id);
      const next = dish?.status === 'sold_out' ? 'available' : 'sold_out';
      if (btn.dataset.busy === '1') return;
      btn.dataset.busy = '1';
      try {
        await api('/dishes/' + id, { method: 'PATCH', body: JSON.stringify({ status: next }) });
        await refreshDishes();
        toast(next === 'sold_out' ? '已标为售罄（发布后前台立即生效）' : '已恢复在售');
      } catch (error) {
        toast(error.message);
        btn.dataset.busy = '';
      }
    });
  });
}

/* ---------------------------------- 排班 / 工薪 ---------------------------------- */

const hm = (min) => (min / 60).toFixed(min % 60 === 0 ? 0 : 1);

function renderShifts() {
  const can = state.user?.role === 'manager';
  const staff = state.staff ?? [];
  const shifts = state.shifts ?? [];
  const pay = state.payroll ?? [];
  const ym = state.ym ?? new Date().toISOString().slice(0, 7);

  if (!can) {
    return `<h2 class="h2">排班</h2><p class="muted">仅店长可查看与编辑排班、工资。</p>`;
  }

  const rows = shifts.map((x) => {
    const name = staff.find((st) => st.id === x.staff_id)?.name ?? x.staff_id;
    return `<tr>
      <td>${esc(x.date)}</td>
      <td>${esc(name)}</td>
      <td>${esc(x.start)}–${esc(x.end)}</td>
      <td>${x.break_min ?? 0} 分</td>
      <td><button class="btn btn--ghost btn--sm" data-shift-del="${esc(x.id)}">删</button></td>
    </tr>`;
  }).join('');

  const payRows = pay.map((l) => `<tr>
      <td>${esc(l.name)}</td>
      <td>${hm(l.normalMin)} h</td>
      <td>${hm(l.workMin)} h</td>
      <td>${hm(l.leaveMin)} h</td>
      <td>${hm(l.overtimeMin)} h</td>
      <td>¥${l.hourlyWage.toLocaleString('zh-CN')}</td>
      <td>¥${l.gross.toLocaleString('zh-CN')}</td>
      <td><input class="input" style="width:96px" data-adjust="${esc(l.staffId)}" value="${l.adjust ?? 0}" /></td>
      <td><strong>¥${(l.net ?? 0).toLocaleString('zh-CN')}</strong></td>
    </tr>`).join('');

  return `
    <h2 class="h2">排班 · 工薪</h2>
    <p class="muted" style="margin-bottom:12px">先按日期排班，再看这个月的工时与工资。工资只给店长看。</p>

    <div class="card">
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
        <input class="input" id="sh-date" type="date" value="${esc(ym)}-01" style="width:150px" />
        <select class="input" id="sh-staff" style="width:140px">${staff.map((st) => `<option value="${esc(st.id)}">${esc(st.name)}</option>`).join('')}</select>
        <input class="input" id="sh-start" type="time" value="11:00" style="width:110px" />
        <input class="input" id="sh-end" type="time" value="17:00" style="width:110px" />
        <input class="input" id="sh-break" type="number" value="60" style="width:90px" title="休息分钟" />
        <button class="btn btn--sm" id="sh-add">加排班</button>
      </div>
    </div>

    <div class="card">
      <label class="muted">本月排班</label>
      <table class="table" style="margin-top:8px">
        <thead><tr><th>日期</th><th>员工</th><th>时间</th><th>休息</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="muted">这个月还没有排班</td></tr>'}</tbody>
      </table>
    </div>

    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
        <label class="muted">工薪结算 · ${esc(ym)}</label>
        <div class="row" style="gap:8px">
          <input class="input" id="pay-ym" type="month" value="${esc(ym)}" style="width:150px" />
          <button class="btn btn--sm" id="pay-save">保存结算</button>
        </div>
      </div>
      <table class="table">
        <thead><tr><th>员工</th><th>排班</th><th>实际</th><th>请假</th><th>加班</th><th>时薪</th><th>基本</th><th>微调</th><th>应付</th></tr></thead>
        <tbody>${payRows || '<tr><td colspan="9" class="muted">没有可结算的员工</td></tr>'}</tbody>
      </table>
    </div>`;
}

function bindShifts() {
  document.getElementById('sh-add')?.addEventListener('click', async () => {
    const el = (id) => document.getElementById(id)?.value;
    try {
      await api('/shifts', {
        method: 'POST',
        body: JSON.stringify({
          staffId: el('sh-staff'), date: el('sh-date'), start: el('sh-start'), end: el('sh-end'),
          breakMin: Number(el('sh-break') || 0),
        }),
      });
      await refreshShifts();
      toast('已加排班');
    } catch (error) { toast(error.message); }
  });

  document.querySelectorAll('[data-shift-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/shifts/${btn.dataset.shiftDel}`, { method: 'DELETE' });
        await refreshShifts();
      } catch (error) { toast(error.message); }
    });
  });

  document.getElementById('pay-ym')?.addEventListener('change', async (e) => {
    state.ym = e.target.value;
    await refreshShifts();
  });

  document.getElementById('pay-save')?.addEventListener('click', async () => {
    try {
      state.payroll = (state.payroll ?? []).map((l) => {
        const input = document.querySelector(`[data-adjust="${l.staffId}"]`);
        const adjust = Number(input?.value || 0);
        return { ...l, adjust, net: (l.gross ?? 0) + adjust };
      });
      await api('/payroll', { method: 'POST', body: JSON.stringify({ ym: state.ym, lines: state.payroll }) });
      await refreshShifts();
      toast('已保存结算');
    } catch (error) { toast(error.message); }
  });
}

async function refreshShifts() {
  const ym = state.ym ?? new Date().toISOString().slice(0, 7);
  const [staff, shifts, payroll] = await Promise.all([
    api('/staff').catch(() => ({ items: [] })),
    api(`/shifts?ym=${ym}`).catch(() => ({ items: [] })),
    api(`/payroll?ym=${ym}`).catch(() => ({ lines: [] })),
  ]);
  state.staff = staff.items ?? [];
  state.shifts = shifts.items ?? [];
  state.payroll = payroll.lines ?? [];
  render();
}

/* ---------------------------------- 记名会员 ---------------------------------- */

function renderMembers() {
  const items = state.members ?? [];
  const can = state.user?.role === 'manager';
  return `
    <h2 class="h2">记名会员</h2>
    <p class="muted" style="margin-bottom:14px">常客记一下：口味、忌口、上次点了什么。${can ? '' : '（仅店长可编辑）'}</p>
    ${can ? `
    <div class="card">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <input class="input" id="m-name" placeholder="姓名（必填）" style="flex:1;min-width:120px" />
        <input class="input" id="m-kana" placeholder="读音" style="flex:1;min-width:100px" />
        <input class="input" id="m-phone" placeholder="电话" style="flex:1;min-width:120px" />
      </div>
      <input class="input" id="m-note" placeholder="备注（口味 / 忌口 / 常点）" style="margin-top:8px" />
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn--sm" id="m-add">登记</button></div>
    </div>` : ''}
    ${items.length ? items.map((m) => `
      <div class="card" data-member="${esc(m.id)}">
        <div class="row" style="align-items:baseline;gap:10px">
          <strong>${esc(m.name)}</strong>
          ${m.name_kana ? `<span class="muted">${esc(m.name_kana)}</span>` : ''}
          ${m.phone ? `<span class="muted">${esc(m.phone)}</span>` : ''}
          <span class="muted" style="margin-left:auto">来店 ${m.visit_count ?? 0} 次${m.last_visit ? ` · 最近 ${esc(m.last_visit)}` : ''}</span>
        </div>
        ${m.note ? `<p class="muted" style="margin-top:6px">${esc(m.note)}</p>` : ''}
        ${can ? `<div class="row" style="justify-content:flex-end;gap:8px;margin-top:8px">
          <button class="btn btn--ghost btn--sm" data-member-visit="${esc(m.id)}">+1 来店</button>
          <button class="btn btn--sm" data-member-save="${esc(m.id)}">保存备注</button>
        </div>` : ''}
      </div>`).join('') : '<p class="muted">还没有登记会员。</p>'}`;
}

function bindMembers() {
  const add = document.getElementById('m-add');
  if (add) {
    add.addEventListener('click', async () => {
      const name = document.getElementById('m-name').value.trim();
      if (!name) return toast('请填姓名');
      try {
        await api('/members', {
          method: 'POST',
          body: JSON.stringify({
            name,
            nameKana: document.getElementById('m-kana').value.trim() || null,
            phone: document.getElementById('m-phone').value.trim() || null,
            note: document.getElementById('m-note').value.trim() || null,
          }),
        });
        await refreshMembers();
        toast('已登记');
      } catch (error) { toast(error.message); }
    });
  }
  document.querySelectorAll('[data-member-visit]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/members/${btn.dataset.memberVisit}`, { method: 'PATCH', body: JSON.stringify({ visit: true }) });
        await refreshMembers();
      } catch (error) { toast(error.message); }
    });
  });
  document.querySelectorAll('[data-member-save]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.memberSave;
      const note = document.querySelector(`[data-member="${id}"] .muted:last-of-type`)?.textContent ?? '';
      try {
        await api(`/members/${id}`, { method: 'PATCH', body: JSON.stringify({ note }) });
        toast('已保存');
      } catch (error) { toast(error.message); }
    });
  });
}

async function refreshMembers() {
  state.members = (await api('/members').catch(() => ({ items: [] }))).items;
  state.staff = (await api('/staff').catch(() => ({ items: [] }))).items ?? [];
  state.shifts = (await api(`/shifts?ym=${state.ym ?? new Date().toISOString().slice(0, 7)}`).catch(() => ({ items: [] }))).items ?? [];
  state.payroll = (await api(`/payroll?ym=${state.ym ?? new Date().toISOString().slice(0, 7)}`).catch(() => ({ lines: [] }))).lines ?? [];
  render();
}

/* ---------------------------------- 员工手册 ---------------------------------- */

function renderHandbook() {
  const items = state.handbook ?? [];
  if (!items.length) return '<p class="muted">还没有手册内容。</p>';
  const can = state.user?.role === 'manager';
  return `
    <h2 class="h2">员工手册</h2>
    <p class="muted" style="margin-bottom:14px">${can ? '直接在这里改，写完点保存。' : '仅店长可编辑。'}</p>
    ${items.map((it) => `
      <div class="card" data-hb="${esc(it.id)}">
        <div class="row" style="align-items:center;gap:10px">
          <input class="input" data-hb-title="${esc(it.id)}" value="${esc(pickText(it.title))}" ${can ? '' : 'disabled'} />
        </div>
        <textarea class="textarea" data-hb-body="${esc(it.id)}" style="margin-top:8px;min-height:120px" ${can ? '' : 'disabled'}>${esc(pickText(it.body))}</textarea>
        ${can ? `<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn--sm" data-hb-save="${esc(it.id)}">保存</button></div>` : ''}
      </div>`).join('')}`;
}

/* ---------------------------------- 日程本 ---------------------------------- */

const AUDIT_PHASES = [
  { id: 'open', label: '开店前', hint: '开门之前照着做' },
  { id: 'busy', label: '营业中', hint: '营业过程中要做的事' },
  { id: 'close', label: '闭店前', hint: '打烊前逐项确认' },
];

function auditDate() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

function renderSchedule() {
  const items = state.audit ?? [];
  const date = state.auditDate ?? auditDate();
  const canEdit = !!state.user?.canPublish;
  const total = items.length;
  const doneCount = items.filter((it) => it.done).length;

  const columns = AUDIT_PHASES.map((phase) => {
    const list = items.filter((it) => (it.phase ?? 'open') === phase.id);
    const done = list.filter((it) => it.done).length;
    return `
      <div class="card audit__col">
        <div class="row" style="align-items:baseline">
          <strong>${esc(phase.label)}</strong>
          <span class="muted" style="margin-left:auto">${done}/${list.length}</span>
        </div>
        <p class="muted" style="margin:4px 0 10px">${esc(phase.hint)}</p>
        ${list.length
          ? list.map((it) => `
            <label class="audit__item${it.done ? ' is-done' : ''}">
              <input type="checkbox" data-audit="${esc(it.id)}" ${it.done ? 'checked' : ''} />
              <span class="audit__label">${esc(it.title)}</span>
              ${canEdit ? `<button class="audit__del" type="button" data-audit-del="${esc(it.id)}" title="删除事项">✕</button>` : ''}
            </label>`).join('')
          : '<p class="muted">暂无事项</p>'}
        ${canEdit
          ? `<div class="audit__add"><input class="input" data-audit-new="${esc(phase.id)}" placeholder="新增事项…" />
             <button class="btn ghost btn--sm" data-audit-add="${esc(phase.id)}">添加</button></div>`
          : ''}
      </div>`;
  }).join('');

  return `<h2 class="h2">日程审计</h2>
    <p class="muted" style="margin-bottom:6px">每天零点自动全部归零；勾上的就是当天已完成，只对当天有效。</p>
    <div class="row" style="align-items:center;margin-bottom:14px">
      <input class="input" type="date" id="audit-date" value="${esc(date)}" style="max-width:190px" />
      <span class="muted" style="margin-left:auto">完成 ${doneCount} / ${total}</span>
    </div>
    <div class="audit">${columns}</div>
    ${canEdit ? '<p class="muted" style="margin-top:10px">只有店长能新增或删减事项；店员只能勾选。</p>' : ''}`;
}

async function refreshAudit() {
  const date = state.auditDate ?? auditDate();
  const res = await api('/audit?date=' + date).catch(() => ({ items: [] }));
  state.audit = res.items ?? [];
  render();
}

async function refreshHandbook() {
  state.handbook = (await api('/handbook').catch(() => ({ items: [] }))).items;
  render();
}

function bindHandbook() {
  document.querySelectorAll('[data-hb-save]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.hbSave;
      const title = document.querySelector(`[data-hb-title="${id}"]`).value;
      const body = document.querySelector(`[data-hb-body="${id}"]`).value;
      const cur = (state.handbook ?? []).find((x) => x.id === id) ?? {};
      try {
        await api(`/handbook/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: mergeText(cur.title, 'zh-CN', title),
            body: mergeText(cur.body, 'zh-CN', body),
          }),
        });
        await refreshHandbook();
        toast('已保存');
      } catch (error) { toast(error.message); }
    });
  });
}

function bindSchedule() {
  document.getElementById('audit-date')?.addEventListener('change', (event) => {
    state.auditDate = event.target.value;
    refreshAudit();
  });

  document.querySelectorAll('[data-audit]').forEach((box) => {
    box.addEventListener('change', async () => {
      const itemId = box.dataset.audit;
      const done = box.checked;
      box.closest('.audit__item')?.classList.toggle('is-done', done);
      try {
        await api('/audit', {
          method: 'PATCH',
          body: JSON.stringify({ date: state.auditDate ?? auditDate(), itemId, done }),
        });
        const row = (state.audit ?? []).find((it) => it.id === itemId);
        if (row) row.done = done;
        render();
      } catch (error) {
        box.checked = !done;
        toast(error.message);
      }
    });
  });

  document.querySelectorAll('[data-audit-add]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const phase = btn.dataset.auditAdd;
      const input = document.querySelector(`[data-audit-new="${phase}"]`);
      const title = (input?.value ?? '').trim();
      if (!title) return toast('请填写事项名称');
      try {
        await api('/audit/items', { method: 'POST', body: JSON.stringify({ phase, title }) });
        input.value = '';
        await refreshAudit();
        toast('已添加');
      } catch (error) { toast(error.message); }
    });
  });

  document.querySelectorAll('[data-audit-del]').forEach((btn) => {
    btn.addEventListener('click', async (event) => {
      event.preventDefault();
      if (!window.confirm('删除这条事项？历史记录会保留。')) return;
      try {
        await api('/audit/items/' + encodeURIComponent(btn.dataset.auditDel), { method: 'DELETE' });
        await refreshAudit();
        toast('已删除');
      } catch (error) { toast(error.message); }
    });
  });
}

/* ---------------------------------- 店铺 / 服务 / 文案 / 分类 / 账号 / 发布 ---------------------------------- */

function renderStore() {
  const s = state.store ?? {};
  const hours = s.hours ?? {};
  const rows = [
    ['店名（ja）', 'brand.name.ja', s.brand?.name?.ja],
    ['住所（ja）', 'address.ja', s.address?.ja],
    ['電話', 'telDisplay', s.telDisplay],
    ['平日 開店', 'hours.weekday.open', hours.weekday?.open],
    ['平日 閉店', 'hours.weekday.close', hours.weekday?.close],
    ['平日 L.O.', 'hours.weekday.lastOrder', hours.weekday?.lastOrder],
    ['休日 開店', 'hours.weekend.open', hours.weekend?.open],
    ['休日 閉店', 'hours.weekend.close', hours.weekend?.close],
    ['休日 L.O.', 'hours.weekend.lastOrder', hours.weekend?.lastOrder],
  ];

  return `
    <div class="card">
      <div class="kv">
        ${rows.map(([label, path, value]) => `
          <div class="kv__row">
            <label class="muted">${label}</label>
            <input class="input" data-store-path="${path}" value="${esc(value ?? '')}" />
          </div>`).join('')}
      </div>
      <div class="field" style="margin-top:14px">
        <label>外部链接（Google 地图 / 食べログ / 预约）</label>
        <div class="kv">
          ${['googleMaps', 'tabelog', 'reservation', 'instagram'].map((k) => `
            <div class="kv__row">
              <label class="muted">${k}</label>
              <input class="input" data-link="${k}" value="${esc(s.links?.[k] ?? '')}" placeholder="https://…" />
            </div>`).join('')}
        </div>
      </div>
    </div>
    <div class="sticky-actions"><button class="btn" id="save-store" style="flex:1">保存</button></div>`;
}

function renderServices() {
  const items = state.services?.items ?? [];
  return `
    <div class="card">
      ${items.map((s) => `
        <div class="kv__row" style="margin-bottom:10px">
          <label class="muted">${esc(s.label?.ja ?? s.id)}</label>
          <select class="select" data-service="${s.id}">
            <option value="true" ${s.enabled ? 'selected' : ''}>显示</option>
            <option value="false" ${!s.enabled ? 'selected' : ''}>隐藏</option>
          </select>
        </div>`).join('')}
    </div>
    <div class="sticky-actions"><button class="btn" id="save-services" style="flex:1">保存</button></div>`;
}

function renderI18n() {
  const data = state.i18n?.data ?? {};
  const entries = Object.entries(data).filter(([k, v]) =>
    !state.i18nQuery || k.toLowerCase().includes(state.i18nQuery.toLowerCase()) || String(v).includes(state.i18nQuery));
  return `
    <div class="row" style="margin-bottom:10px">
      <select class="select" id="i18n-lang">
        ${LANGS.map((l) => `<option value="${l}" ${state.lang === l ? 'selected' : ''}>${LANG_LABEL[l]}</option>`).join('')}
      </select>
      <input class="input" id="i18n-q" placeholder="按 key 或文案筛选" value="${esc(state.i18nQuery)}" />
    </div>
    <div class="card">
      ${entries.map(([k, v]) => `
        <div class="field">
          <label>${esc(k)}</label>
          <input class="input" data-i18n-key="${esc(k)}" value="${esc(v ?? '')}" />
        </div>`).join('')}
    </div>
    <div class="sticky-actions"><button class="btn" id="save-i18n" style="flex:1">保存</button></div>`;
}

function renderCategories() {
  return `
    <div class="card">
      <p class="muted">分类名有 9 种语言。这里只改日语 / 中文 / 英语，其余语言请直接改 JSON 的 <code>name</code>。</p>
      ${state.categories.map((c, i) => `
        <div class="card" style="margin-top:12px">
          <div class="row">
            <div class="field"><label>id</label><input class="input" value="${esc(c.id)}" disabled /></div>
            <div class="field"><label>排序</label><input class="input" type="number" data-cat-sort="${i}" value="${c.sort}" /></div>
            <div class="field"><label>表示</label>
              <select class="select" data-cat-visible="${i}">
                <option value="true" ${c.visible !== false ? 'selected' : ''}>表示</option>
                <option value="false" ${c.visible === false ? 'selected' : ''}>隐藏</option>
              </select>
            </div>
          </div>
          ${['ja', 'zh-CN', 'en'].map((l) => `
            <div class="field"><label>名称（${LANG_LABEL[l]}）</label>
              <input class="input" data-cat-name="${i}|${l}" value="${esc(c.name?.[l] ?? '')}" /></div>`).join('')}
        </div>`).join('')}
    </div>
    <div class="sticky-actions"><button class="btn" id="save-cats" style="flex:1">保存</button></div>`;
}

function renderUsers() {
  const canEdit = state.user.role === 'admin';
  return `
    ${canEdit ? `
    <div class="card">
      <p class="muted">新增店长或员工账号（手机上也能操作）。</p>
      <div class="field"><label>名前</label><input class="input" id="u-name" /></div>
      <div class="field"><label>邮箱</label><input class="input" id="u-email" type="email" /></div>
      <div class="field"><label>密码</label><input class="input" id="u-password" type="text" /></div>
      <div class="field"><label>権限</label>
        <select class="select" id="u-role">
          <option value="editor">编辑（只能改内容）</option>
          <option value="admin">管理员（可发布・管账号）</option>
        </select>
      </div>
      <button class="btn" id="add-user">追加</button>
    </div>` : '<p class="muted">账号管理仅管理员可用。</p>'}
    <div class="list">
      ${state.users.map((u) => `
        <div class="card" style="margin:0">
          <strong>${esc(u.name)}</strong>
          <div class="muted">${esc(u.email)} ・ ${u.role === 'admin' ? '管理员' : '编辑'}${u.last_login_at ? ' ・ 最后登录 ' + new Date(u.last_login_at).toLocaleString('zh-CN') : ''}</div>
        </div>`).join('')}
    </div>`;
}

async function fillPublishPending() {
  const box = document.getElementById('pub-pending');
  if (!box) return;
  try {
    const h = await api('/health');
    const n = Number(h.deletedDrafts ?? 0);
    box.style.display = n ? "" : "none";
    if (n > 0) {
      box.style.display = '';
      box.textContent = `有 ${n} 道菜已标记删除，本次发布会一并从网站移除。`;
    }
  } catch {}
}

function renderPublish() {
  return `
    <div class="card">
      <p>发布菜单和多语言文案后会自动重建网站。确认上线前保留草稿，期间的新修改需另行发布。</p>
      <p class="muted">整个链路大约 1～3 分钟。下面会显示提交结果和构建状态，绿灯才算真的上线。</p>
      <p id="pub-pending" class="muted" style="display:none"></p>
      <button class="btn" id="publish" disabled>发布</button>
      <div id="publish-result" class="muted" style="margin-top:12px"></div>
      <div id="build-status" class="build-status" style="margin-top:10px"></div>
    </div>
    <div class="card">
      <p class="muted">最近的改动</p>
      <div id="revisions" class="muted">加载中…</div>
    </div>`;
}

/* ---------------------------------- 事件绑定 ---------------------------------- */

function bindTab() {
  bindQr();
  fillPublishPending();
  const q = document.getElementById('q');
  if (q) {
    q.addEventListener('input', () => {
      state.query = q.value;
      render();
      document.getElementById('q').focus();
      document.getElementById('q').setSelectionRange(q.value.length, q.value.length);
    });
  }

  const filter = document.getElementById('filter-cat');
  if (filter) filter.addEventListener('change', () => { state.filterCat = filter.value; render(); });

  const addDish = document.getElementById('new-dish');
  if (addDish) addDish.addEventListener('click', createDish);

  app.querySelectorAll('.dish').forEach((el) =>
    el.addEventListener('click', (event) => {
      if (event.target.closest('.dish__del')) return;
      openDish(el.dataset.id);
    }));

  app.querySelectorAll('.dish__del').forEach((btn) =>
    btn.addEventListener('click', async (event) => {
      event.stopPropagation();
      event.preventDefault();
      const id = btn.dataset.del;
      /* 不用 window.confirm：部分浏览器会屏蔽原生弹窗（点了毫无反应），改成按钮二次确认 */
      if (btn.dataset.armed !== '1') {
        btn.dataset.armed = '1';
        btn.classList.add('is-armed');
        btn.textContent = '确认';
        toast(`再点一次「确认」即删除「${id}」`);
        clearTimeout(btn._t);
        btn._t = setTimeout(() => {
          btn.dataset.armed = '';
          btn.classList.remove('is-armed');
          btn.textContent = '✕';
        }, 4000);
        return;
      }
      clearTimeout(btn._t);
      btn.disabled = true;
      try {
        const r = await api(`/dishes/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshDishes();
        render();
        toast(r && r.needsPublish ? '已从列表移除（点「发布」后前台才会消失）' : '已删除');
      } catch (err) {
        btn.disabled = false;
        toast('删除失败：' + err.message);
      }
    }));

  if (state.tab === 'store') bindStore();
  if (state.tab === 'services') bindServices();
  if (state.tab === 'i18n') bindI18n();
  if (state.tab === 'categories') bindCategories();
  if (state.tab === 'publish') bindPublish();
  if (state.editing) bindEditor();
}

/* 把当前语言输入框里的值写回 state.editing（切语言 / 返回 / 存盘前调用） */
function syncEditorFields() {
  const d = state.editing;
  if (!d) return;
  const lang = state.editLang ?? 'ja';
  const get = (id) => document.getElementById(id);
  const name = get('f-name');
  const desc = get('f-desc');
  const ing = get('f-ing');
  const al = get('f-allergen');
  if (name) { d.name = { ...(d.name ?? {}) }; d.name[lang] = name.value; }
  if (desc) { d.desc = { ...(d.desc ?? {}) }; d.desc[lang] = desc.value; }
  if (ing) {
    d.ingredients = { ...(d.ingredients ?? {}) };
    d.ingredients[lang] = ing.value.split(/[、,]/).map((x) => x.trim()).filter(Boolean).join('、');
  }
  if (al) d.allergens = al.value.split(/[、,]/).map((x) => x.trim()).filter(Boolean);
}

function bindEditor() {
  document.getElementById('back').addEventListener('click', () => { syncEditorFields(); state.editing = null; render(); });

  app.querySelectorAll('[data-lang]').forEach((el) =>
    el.addEventListener('click', () => {
      syncEditorFields();
      state.editLang = el.dataset.lang;
      render();
    }));

  document.getElementById('f-cat').addEventListener('change', () => {
    state.editing.cat = document.getElementById('f-cat').value;
    state.editing.subcat = '';
    render();
  });

  app.querySelectorAll('[data-del-img]').forEach((el) =>
    el.addEventListener('click', async () => {
      if (isNewDish) { toast('先保存一次，再删照片'); return; }
      const index = Number(el.dataset.delImg);
      if (!confirm('确定删除这张照片？')) return;
      try {
        const data = await api(`/dishes/${state.editing.id}/image/${index}`, { method: 'DELETE' });
        state.editing = { ...state.editing, images: data.images ?? [] };
        toast('已删除');
        render();
      } catch (error) { toast(error.message); }
    }));

  const file = document.getElementById('f-file');
  const isNewDish = Boolean(state.editing?.isNew);
  file?.addEventListener('change', async () => {
    if (isNewDish) { toast('先保存一次，再传照片'); return; }
    const picked = file.files?.[0];
    if (!picked) return;
    const form = new FormData();
    form.append('file', picked);
    toast('上传中…');
    try {
      const data = await api(`/dishes/${state.editing.id}/image`, { method: 'POST', body: form });
      state.editing = { ...state.editing, images: data.images ?? [] };
      toast('照片已替换');
      render();
    } catch (error) { toast(error.message); }
  });

  document.getElementById('save').addEventListener('click', saveDish);

  const mtBtn = document.getElementById('mt');
  if (mtBtn && !mtBtn.disabled) {
    mtBtn.addEventListener('click', async () => {
      const target = state.editLang;
      const editing = state.editing ?? {};
      const jaName = String(editing.name?.ja ?? '').trim();
      const jaDesc = String(editing.desc?.ja ?? '').trim();
      if (!jaName && !jaDesc) return toast('日语内容为空，没有可机翻的文本');
      mtBtn.disabled = true;
      const original = mtBtn.textContent;
      mtBtn.textContent = '机翻中…';
      try {
        for (const [field, text, inputId] of [
          ['name', jaName, 'f-name'],
          ['desc', jaDesc, 'f-desc'],
        ]) {
          if (!text) continue;
          const r = await api('/translate', {
            method: 'POST',
            body: JSON.stringify({ text, to: target }),
          });
          const el = document.getElementById(inputId);
          if (el && r.text) el.value = r.text;
        }
        toast('已机翻，检查后点保存');
      } catch (error) {
        toast('机翻失败：' + error.message);
      } finally {
        mtBtn.disabled = false;
        mtBtn.textContent = original;
      }
    });
  }

  document.querySelectorAll('#del').forEach((btn) => btn.addEventListener('click', async () => {
    if (btn.dataset.armed !== '1') {
      btn.dataset.armed = '1';
      btn.textContent = '再点一次确认';
      btn.classList.add('is-armed');
      toast('已发布的菜点「发布」后前台才会消失');
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.dataset.armed = '';
        btn.textContent = '删除';
        btn.classList.remove('is-armed');
      }, 4000);
      return;
    }
    clearTimeout(btn._t);
    try {
      const r = await api(`/dishes/${state.editing.id}`, { method: 'DELETE' });
      await refreshDishes();
      state.editing = null;
      toast(r.needsPublish ? '已从列表移除（点「发布」后前台才会消失）' : '已删除');
      render();
    } catch (error) { toast('删除失败：' + error.message); }
  }));
}


/* ---- 标签勾选 ---- */
function renderTagPicks(dish) {
  // 保存过明确勾选的草稿优先，空数组也表示用户意图。
  const picked = new Set(dish.filterTagIds ?? [
    ...(Array.isArray(dish.tagIds) ? dish.tagIds : []),
    ...((dish.tags ?? []).map((t) => (typeof t === 'string' ? t : t.id))),
  ]);
  const groups = state.tagGroups ?? [];
  if (!groups.length) return '<p class="muted">标签还没准备好</p>';
  return groups
    .map((g) => {
      const title = g.title?.['zh-CN'] ?? g.title?.ja ?? g.id;
      const chips = (g.tags ?? [])
        .map((t) => {
          const label = t.name?.['zh-CN'] ?? t.name?.ja ?? t.id;
          const on = picked.has(t.id) ? ' checked' : '';
          const cls = g.purpose === 'warn' ? 'tagpick tagpick--warn' : 'tagpick';
          return `<label class="${cls}"><input type="checkbox" value="${esc(t.id)}"${on} /><span>${esc(label)}</span></label>`;
        })
        .join('');
      return `<div class="taggroup"><div class="taggroup__title">${esc(title)}</div><div class="taggroup__chips">${chips}</div></div>`;
    })
    .join('');
}

function collectTags() {
  return [...document.querySelectorAll('#f-tags input:checked')].map((el) => el.value);
}

function mapOf(value, seed) {
  if (value && typeof value === "object" && !Array.isArray(value)) return { ...value };
  if (typeof value === "string" && value) return { ...(seed || {}), ja: value };
  return { ...(seed || {}) };
}

function collectDish() {
  const d = state.editing;
  const lang = state.editLang;
  const val = (id) => document.getElementById(id)?.value ?? '';

  d.cat = val('f-cat');
  d.subcat = val('f-subcat') || null;
  d.price = Number(val('f-price') || 0);
  const old = val('f-oldprice');
  d.oldPrice = old === '' ? null : Number(old);
  d.status = val('f-status');
  d.sort = Number(val('f-sort') || 100);
  d.visible = val('f-visible') !== 'false';

  d.count = mapOf(d.count);
  d.count[lang] = val('f-count') || null;

  d.name = mapOf(d.name);
  d.name[lang] = val('f-name');

  d.desc = mapOf(d.desc);
  d.desc[lang] = val('f-desc');

  d.ingredients = mapOf(d.ingredients);
  d.ingredients[lang] = val('f-ing').split(/[、,]/).map((x) => x.trim()).filter(Boolean).join('、');

  d.allergens = val('f-allergen').split(/[、,]/).map((s) => s.trim()).filter(Boolean);
  if (document.querySelector('#f-tags input[type=checkbox]')) {
    const selected = collectTags();
    const initial = [...document.querySelectorAll('#f-tags input')].filter(el => el.defaultChecked).map(el => el.value);
    if (!d.isNew && JSON.stringify(initial) === JSON.stringify(selected)) return d;
    const known = new Set(state.tagGroups.flatMap(g => (g.tags ?? []).map(t => t.id)));
    d.filterTagIds = selected;
    d.tags = [...new Set([...(d.tags ?? []).filter(t => !known.has(t)), ...d.filterTagIds])];
  }
  return d;
}

async function saveDish() {
  try {
    const payload = collectDish();
    const isNew = Boolean(state.editing?.isNew);
    if (isNew) {
      if (!payload.cat) return toast('请先选择分类');
      if (!Number(payload.price)) return toast('请先填写价格');
      const clean = { ...payload };
      delete clean.id;
      delete clean.isNew;
      delete clean.pending;
      delete clean.doc;
      delete clean.draftDoc;
      const body = { cat: payload.cat, subcat: payload.subcat || null, price: payload.price, doc: clean };
      const created = await api('/dishes', { method: 'POST', body: JSON.stringify(body) });
      const data = await api('/dishes/' + created.id);
      state.editing = data.dish;
    } else {
      const res = await api(`/dishes/${payload.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      /* PATCH 只回 {ok,id,pending,savedAt}，必须重新取一次详情，否则编辑页会被清空 */
      const fresh = await api('/dishes/' + (res.id ?? payload.id));
      state.editing = fresh.dish ?? fresh;
    }
    await refreshDishes();
    toast('已保存');
    render();
  } catch (error) { toast(error.message); }
}

async function createDish() {
  state.editing = {
    id: '', isNew: true,
    cat: state.filterCat || '',
    subcat: '', sort: 999, visible: true,
    price: 0, oldPrice: null, status: 'available', statusNote: '',
    name: {}, desc: {}, ingredients: {}, allergens: [], images: [], tags: [], count: null,
    pending: true,
  };
  state.editLang = 'ja';
  render();
}

async function openDish(id) {
  const data = await api(`/dishes/${id}`);
  state.editing = data.dish;
  state.editLang = 'ja';
  render();
}

document.addEventListener('click', async (event) => {
  const btn = event.target?.closest?.('[data-quick-status]');
  if (!btn) return;
  event.stopPropagation();
  if (btn.dataset.busy === '1') return;
  btn.dataset.busy = '1';
  const dish = state.dishes.find((d) => d.id === btn.dataset.quickStatus);
  const next = dish?.status === 'sold_out' ? 'available' : 'sold_out';
  try {
    await api('/dishes/' + btn.dataset.quickStatus, { method: 'PATCH', body: JSON.stringify({ status: next }) });
    await refreshDishes();
    toast(next === 'sold_out' ? '已标为售罄（发布后前台立即生效）' : '已恢复在售');
  } catch (error) {
    toast(error.message);
    btn.dataset.busy = '';
  }
});

async function bootstrap() {
  const [cats, store, services] = await Promise.all([
    api('/categories'),
    api('/store'),
    api('/services'),
  ]);
  state.categories = cats.categories;
  state.tagGroups = (await api('/tags').catch(() => ({ groups: [] }))).groups;
  state.handbook = (await api('/handbook').catch(() => ({ items: [] }))).items ?? [];
  state.auditDate = state.auditDate ?? auditDate();
    state.audit = (await api('/audit?date=' + state.auditDate).catch(() => ({ items: [] }))).items ?? [];
    state.eventTemplates = (await api('/event-templates').catch(() => ({ items: [] }))).items ?? [];
  state.store = store.data;
  state.services = services.data;
  await refreshDishes();
  if (state.tab === 'i18n') state.i18n = await api(`/i18n/${state.lang}`);
  render();
}

(async function start() {
  try {
    const me = await api('/me');
    state.user = me.user;
    await bootstrap();
  } catch {
    renderLogin();
  }
})();

/* ---------------------------------- 二维码 ---------------------------------- */

function renderQr() {
  const url = state.qrUrl ?? location.origin + '/ja/';
  const sizes = [
    [5, '桌上立牌 / 小贴纸'],
    [10, '收银台立牌'],
    [15, '门口海报'],
    [20, '橱窗贴纸'],
  ];
  return `
    <section class="panel">
      <h2 class="panel__title">店内二维码</h2>
      <p class="hint">
        填最终的网址（每个语言一个地址，中文客人可以印 <code>/zh-CN/</code> 那份）。这里按 300dpi 生成，
        尺寸是<b>真实印刷厘米</b>，拿到打印店直接印，不用再缩放。二维码四周的留白已经按标准留了 4 个模组，
        <b>不要自己再裁掉白边</b>。
      </p>
      <label class="field">
        <span>网址</span>
        <input id="qr-url" value="${esc(url)}" placeholder="https://…/ja/" />
      </label>
      <div class="qr-grid">
        ${sizes
          .map(
            ([cm, use]) => `
          <figure class="qr-card">
            <img id="qr-${cm}" alt="${cm}cm 二维码" />
            <figcaption>
              <b>${cm} × ${cm} cm</b>
              <span>${use}</span>
              <a class="btn btn--ghost btn--sm" id="qr-dl-${cm}" download="manyoken-qr-${cm}cm.png">下载 PNG</a>
            </figcaption>
          </figure>`
          )
          .join('')}
      </div>
    </section>`;
}

function bindQr() {
  const input = document.getElementById('qr-url');
  if (!input) return;
  const draw = () => {
    const url = input.value.trim();
    state.qrUrl = url;
    [5, 10, 15, 20].forEach((cm) => {
      const img = document.getElementById(`qr-${cm}`);
      const dl = document.getElementById(`qr-dl-${cm}`);
      if (!img) return;
      const src = `/api/qr?cm=${cm}&url=${encodeURIComponent(url)}`;
      img.src = src;
      img.title = `${cm}cm`;
      if (dl) dl.href = src;
    });
  };
  input.addEventListener('change', draw);
  input.addEventListener('input', () => {
    clearTimeout(bindQr._t);
    bindQr._t = setTimeout(draw, 500);
  });
  draw();
}

/* 列表刷新（放在模块最外层，避免被块级作用域包住）*/
async function refreshDishes() {
  /* 始终拉全量：筛选只在本地做。
     否则「按分类筛过再保存」会把 state.dishes 缩成单一分类，
     分类下拉里其它分类的计数就会全变成 0。 */
  const data = await api('/dishes');
  state.dishes = data.items ?? data.dishes ?? [];
}

/* ===== 以下四个 bind* 之前被误删，这里按各自 DOM 契约补回（模块顶层）===== */

function setByPath(obj, path, value) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i += 1) {
    cur[keys[i]] = cur[keys[i]] ?? {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
}

function bindStore() {
  const btn = document.getElementById('save-store');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const draft = structuredClone(state.store ?? {});
    document.querySelectorAll('[data-store-path]').forEach((el) => setByPath(draft, el.dataset.storePath, el.value));
    draft.links = draft.links ?? {};
    document.querySelectorAll('[data-link]').forEach((el) => { draft.links[el.dataset.link] = el.value || null; });
    try {
      await api('/store', { method: 'PATCH', body: JSON.stringify(draft) });
      state.store = draft;
      toast('已保存');
    } catch (error) { toast(error.message); }
  });
}

function bindServices() {
  const btn = document.getElementById('save-services');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const draft = structuredClone(state.services ?? {});
    draft.items = (draft.items ?? []).map((item) => {
      const sel = document.querySelector(`[data-service="${item.id}"]`);
      return sel ? { ...item, enabled: sel.value === 'true' } : item;
    });
    try {
      await api('/services', { method: 'PATCH', body: JSON.stringify(draft) });
      state.services = draft;
      toast('已保存');
    } catch (error) { toast(error.message); }
  });
}

function bindCategories() {
  const btn = document.getElementById('save-cats');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const list = structuredClone(state.categories ?? []);
    document.querySelectorAll('[data-cat-sort]').forEach((el) => {
      list[Number(el.dataset.catSort)].sort = Number(el.value) || 999;
    });
    document.querySelectorAll('[data-cat-visible]').forEach((el) => {
      list[Number(el.dataset.catVisible)].visible = el.value === 'true';
    });
    document.querySelectorAll('[data-cat-name]').forEach((el) => {
      const [idx, lang] = el.dataset.catName.split('|');
      const cat = list[Number(idx)];
      cat.name = cat.name ?? {};
      cat.name[lang] = el.value;
    });
    try {
      await api('/categories', { method: 'PATCH', body: JSON.stringify({ categories: list }) });
      state.categories = list;
      toast('已保存');
    } catch (error) { toast(error.message); }
  });
}

function bindPublish() {
  const btn = document.getElementById('publish');
  if (!btn) return;
  const out = document.getElementById('publish-result');
  const statusBox = document.getElementById('build-status');
  let timer = null;

  let pending = null;
  let submitting = false;
  const poll = async (tries = 0) => {
    if (!btn.isConnected) return;
    try {
      const res = await api('/publish/status').catch(err => ({ ok: false, error: err.message }));
      if (!res || !res.ok) {
        if (tries < 20) timer = setTimeout(() => poll(tries + 1), 15000);
        if (statusBox) statusBox.innerHTML = `<span class="muted">无法读取构建状态：${esc(res?.error ?? '未知')}</span>`;
        return;
      }
      pending = res.pending;
      btn.textContent = pending?.retry ? '核对后重新提交' : pending ? '等待上线确认' : '发布';
      btn.disabled = submitting || !!(pending && !pending.retry) || !state.user?.canPublish;
      if (res.upToDate && out && !submitting && !out.dataset.failed) {
        out.textContent = '';
        fillPublishPending();
      }
      if (statusBox) {
        const ok = !!res.upToDate;
        statusBox.innerHTML = `<span class="dot ${ok ? 'is-ok' : 'is-run'}"></span><strong>${ok ? '已上线' : pending ? '等待确认' : '版本未确认'}</strong>
          <span class="muted"> ${esc(res.hint ?? '')}</span>
          ${res.deployed?.sha ? `<span class="muted"> · 线上版本 ${esc(String(res.deployed.sha).slice(0, 7))}</span>` : ''}
          ${res.published?.sha ? `<span class="muted"> · 最近发布 ${esc(String(res.published.sha).slice(0, 7))}</span>` : ''}`;
      }
      if (pending && !pending.retry && tries < 23) timer = setTimeout(() => poll(tries + 1), 15000);
    } catch { /* 忽略 */ }
  };

  // 最近改动（必须给出结果，不能一直“加载中”）
  (async () => {
    const box = document.getElementById('revisions');
    if (!box) return;
    try {
      const res = await api('/revisions').catch(() => null);
      const items = res?.items ?? [];
      box.innerHTML = items.length
        ? items.slice(0, 12).map((it) => {
            const when = String(it.at ?? '').replace('T', ' ').slice(0, 16);
            return `<div class="rev-row"><span class="muted">${esc(when)}</span> · ${esc(it.by_role ?? '')} · ${esc(it.action ?? '')}${it.entity ? ' · ' + esc(it.entity) : ''}${it.entity_id ? ' · ' + esc(it.entity_id) : ''}</div>`;
          }).join('')
        : '<span class="muted">还没有修改记录</span>';
    } catch {
      box.innerHTML = '<span class="muted">读取修改记录失败</span>';
    }
  })();

  if (statusBox) statusBox.innerHTML = '<span class="muted">读取构建状态…</span>';
  poll(0);

  btn.addEventListener('click', async () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (pending && !confirm('请先确认此前构建已失败或停止。继续将用当前草稿替代上次任务。')) { poll(); return; }
    submitting = true;
    btn.disabled = true;
    if (out) { delete out.dataset.failed; out.textContent = '正在校验并提交快照…'; }
    try {
      const r = await api('/publish', { method:'POST', body:JSON.stringify({ replace:pending?.id }) });
      if (out) out.textContent = r.message;
      toast(r.message);
    } catch (error) {
      if (out) { out.dataset.failed = '1'; out.textContent = error.message; }
      toast(error.message);
    } finally {
      submitting = false;
      poll(0);
    }
  });
}

/* ================= 飞书式日历 ================= */
function ymd(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const startPad = first.getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startPad; i += 1) cells.push(null);
  for (let d = 1; d <= days; d += 1) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function calendarMap(list, year, month) {
  const out = new Map();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const add = (date, ev) => {
    const key = ymd(date);
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(ev);
  };
  for (const ev of list) {
    const start = new Date(ev.start_date + 'T00:00:00');
    const end = ev.end_date ? new Date(ev.end_date + 'T00:00:00') : null;
    if (ev.recurrence === 'once') {
      if (start >= monthStart && start <= monthEnd) add(start, ev);
    } else if (ev.recurrence === 'daily' || ev.recurrence === 'weekly') {
      for (let d = new Date(monthStart); d <= monthEnd; d.setDate(d.getDate() + 1)) {
        const cur = new Date(d);
        if (cur < start) continue;
        if (end && cur > end) continue;
        if (ev.recurrence === 'weekly' && cur.getDay() !== Number(ev.weekday)) continue;
        add(cur, ev);
      }
    } else if (ev.recurrence === 'monthly') {
      const md = Number(ev.monthday || start.getDate());
      const cur = new Date(year, month, md);
      if (cur.getMonth() === month && cur >= start && (!end || cur <= end)) add(cur, ev);
    }
  }
  return out;
}

function renderCalendar() {
  const cursor = state.calCursor ?? (state.calCursor = new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const map = calendarMap(state.events ?? [], year, month);
  const cells = monthGrid(year, month);
  const today = ymd(new Date());

  return (
    '<div class="card">' +
    '<div class="row cal-nav" style="align-items:center;gap:10px">' +
    '<button class="btn ghost" id="cal-prev">‹</button>' +
    '<strong style="font-size:18px">' + year + ' 年 ' + (month + 1) + ' 月</strong>' +
    '<button class="btn ghost" id="cal-next">›</button>' +
    '<button class="btn ghost" id="cal-today">今天</button>' +
    '<span class="muted" style="margin-left:auto">点日期加日程；可设一次性 / 每天 / 每周 / 每月</span>' +
    '</div>' +
    '<div class="cal"><div class="cal__head">' +
    ['日', '一', '二', '三', '四', '五', '六'].map((d) => '<div class="cal__hd">' + d + '</div>').join('') +
    '</div><div class="cal__grid">' +
    cells.map((d) => {
      if (!d) return '<div class="cal__cell cal__cell--pad"></div>';
      const key = ymd(d);
      const list = map.get(key) ?? [];
      return (
        '<div class="cal__cell" data-day="' + key + '">' +
        '<div class="cal__date' + (key === today ? ' is-today' : '') + '">' + d.getDate() + '</div>' +
        list.slice(0, 3).map((ev) => '<div class="cal__ev" data-ev="' + esc(ev.id) + '">' + esc(ev.title) + '</div>').join('') +
        (list.length > 3 ? '<div class="cal__more">+' + (list.length - 3) + '</div>' : '') +
        '</div>'
      );
    }).join('') +
    '</div></div></div>' +
    '<div class="card" id="cal-editor" style="display:none">' +
    '<div class="row" style="align-items:center"><strong id="cal-ev-title">新增日程</strong>' +
    '<button class="btn ghost" id="cal-cancel" style="margin-left:auto">取消</button></div>' +
    '<div class="field"><label>标题</label><input class="input" id="ev-title" placeholder="例如：发传单 / 排休 / 供应商送货" /></div>' +
    '<div class="field"><label>常用模板</label><div class="tpl-chips" id="ev-templates">' +
    ((state.eventTemplates ?? []).length
      ? (state.eventTemplates ?? []).map((t) => `<button type="button" class="tpl-chip" data-tpl="${esc(t.id)}">${esc(t.title)}</button>`).join('')
      : '<span class="muted">还没有模板</span>') +
    '</div></div>' +
    '<div class="field"><label>备注</label><input class="input" id="ev-note" placeholder="可留空" /></div>' +
    '<div class="row"><div class="field"><label>开始</label><input class="input" type="date" id="ev-start" /></div>' +
    '<div class="field"><label>截止（可空）</label><input class="input" type="date" id="ev-end" /></div></div>' +
    '<div class="row"><div class="field"><label>重复</label><select class="select" id="ev-recurrence">' +
    '<option value="once">一次性</option><option value="daily">每天</option>' +
    '<option value="weekly">每周</option><option value="monthly">每月</option></select></div></div>' +
    '<div class="sticky-actions"><button class="btn" id="ev-save" style="flex:1">保存日程</button>' +
    '<button class="btn ghost" id="ev-del" style="display:none">删除</button></div></div>'
  );
}

function refreshTemplateChips() {
  const wrap = document.getElementById('ev-templates');
  if (!wrap) return;
  wrap.innerHTML = (state.eventTemplates ?? [])
    .map((t) => '<button type="button" class="tpl-chip" data-tpl="' + esc(t.id) + '">' + esc(t.title) + '</button>')
    .join('');
  wrap.querySelectorAll('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = (state.eventTemplates ?? []).find((t) => t.id === btn.dataset.tpl);
      if (!tpl) return;
      const titleEl = document.getElementById('ev-title');
      const recEl = document.getElementById('ev-recurrence');
      if (titleEl) titleEl.value = tpl.title;
      if (recEl && tpl.recurrence) recEl.value = tpl.recurrence;
      wrap.querySelectorAll('.tpl-chip').forEach((el) => el.classList.toggle('is-active', el === btn));
    });
  });
}

function bindCalendar() {
  const cursor = () => (state.calCursor ?? (state.calCursor = new Date()));
  /* 只拉一次；回调里绝不 render()。
     以前这里是 render()，而 renderShell 又会 bindCalendar()，
     于是 render→请求→render 无限循环，整个后台点一下就卡死。 */
  if (!state.templatesLoaded) {
    api('/event-templates')
      .then((res) => {
        state.eventTemplates = res.items ?? [];
        state.templatesLoaded = true;
        /* 模板按钮是渲染期生成的：数据到齐后只刷新这几个按钮，不整页重绘 */
        if (state.tab === 'calendar') refreshTemplateChips();
      })
      .catch(() => { state.templatesLoaded = true; });
  }
  const fetchEvents = async () => {
    const year = cursor().getFullYear();
    const res = await api('/events?from=' + year + '-01-01&to=' + year + '-12-31').catch(() => ({ items: [] }));
    state.events = (res.items ?? []).filter((e) => e.start_date);
    state.calLoaded = true;
  };
  const reload = async () => {
    await fetchEvents();
    render();
  };

  document.getElementById('cal-prev')?.addEventListener('click', () => {
    const c = cursor();
    state.calCursor = new Date(c.getFullYear(), c.getMonth() - 1, 1);
    render();
  });
  document.getElementById('cal-next')?.addEventListener('click', () => {
    const c = cursor();
    state.calCursor = new Date(c.getFullYear(), c.getMonth() + 1, 1);
    render();
  });
  document.getElementById('cal-today')?.addEventListener('click', () => {
    state.calCursor = new Date();
    render();
  });
  document.querySelectorAll('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = (state.eventTemplates ?? []).find((t) => t.id === btn.dataset.tpl);
      if (!tpl) return;
      const titleEl = document.getElementById('ev-title');
      const recEl = document.getElementById('ev-recurrence');
      if (titleEl) titleEl.value = tpl.title;
      if (recEl && tpl.recurrence) recEl.value = tpl.recurrence;
      document.querySelectorAll('.tpl-chip').forEach((el) => el.classList.toggle('is-active', el === btn));
    });
  });

  document.getElementById('cal-cancel')?.addEventListener('click', () => {
    const box = document.getElementById('cal-editor');
    if (box) box.style.display = 'none';
  });

  document.querySelectorAll('.cal__cell[data-day]').forEach((cell) => {
    cell.addEventListener('click', (event) => {
      const evEl = event.target.closest('.cal__ev');
      const day = cell.dataset.day;
      const box = document.getElementById('cal-editor');
      const titleEl = document.getElementById('ev-title');
      const noteEl = document.getElementById('ev-note');
      const startEl = document.getElementById('ev-start');
      const endEl = document.getElementById('ev-end');
      const recEl = document.getElementById('ev-recurrence');
      const delBtn = document.getElementById('ev-del');
      const head = document.getElementById('cal-ev-title');
      if (!box) return;
      box.style.display = 'block';
      box.dataset.id = '';
      if (evEl) {
        const ev = (state.events ?? []).find((e) => e.id === evEl.dataset.ev);
        box.dataset.id = ev.id;
        head.textContent = '编辑日程';
        titleEl.value = ev.title ?? '';
        noteEl.value = ev.note ?? '';
        startEl.value = ev.start_date ?? day;
        endEl.value = ev.end_date ?? '';
        recEl.value = ev.recurrence ?? 'once';
        delBtn.style.display = '';
      } else {
        head.textContent = '新增日程';
        titleEl.value = '';
        noteEl.value = '';
        startEl.value = day;
        endEl.value = '';
        recEl.value = 'once';
        delBtn.style.display = 'none';
      }
      titleEl.focus();
    });
  });

  document.getElementById('ev-save')?.addEventListener('click', async () => {
    const box = document.getElementById('cal-editor');
    const title = document.getElementById('ev-title').value.trim();
    const startDate = document.getElementById('ev-start').value;
    if (!title || !startDate) {
      toast('标题和开始日期必填');
      return;
    }
    const payload = {
      title,
      note: document.getElementById('ev-note').value.trim(),
      start_date: startDate,
      end_date: document.getElementById('ev-end').value,
      recurrence: document.getElementById('ev-recurrence').value,
    };
    if (payload.recurrence === 'weekly') payload.weekday = new Date(startDate + 'T00:00:00').getDay();
    if (payload.recurrence === 'monthly') payload.monthday = Number(startDate.slice(8, 10));
    try {
      if (box.dataset.id) await api('/events/' + box.dataset.id, { method: 'PATCH', body: JSON.stringify(payload) });
      else await api('/events', { method: 'POST', body: JSON.stringify(payload) });
      toast('已保存');
      box.style.display = 'none';
      await reload();
    } catch (error) {
      toast(error.message);
    }
  });

  document.getElementById('ev-del')?.addEventListener('click', async () => {
    const box = document.getElementById('cal-editor');
    if (!box.dataset.id) return;
    try {
      await api('/events/' + box.dataset.id, { method: 'DELETE' });
      toast('已删除');
      box.style.display = 'none';
      await reload();
    } catch (error) {
      toast(error.message);
    }
  });

  // 首次进入：先取数据再渲染（避免迟到的 render 把已经打开的编辑框冲掉）
  if (!state.calLoaded) {
    if (state.calLoading) return;
    state.calLoading = true;
    fetchEvents()
      .catch(() => { state.events = []; state.calLoaded = true; })
      .finally(() => {
        state.calLoading = false;
        if (state.tab === 'calendar') render();
      });
  }
}


function bindI18n() {
  const langSel = document.getElementById('i18n-lang');
  const qInput = document.getElementById('i18n-q');
  const saveBtn = document.getElementById('save-i18n');
  if (!langSel) return;

  const load = async (lang) => {
    state.lang = lang;
    const res = await api('/i18n/' + lang).catch(() => ({ data: {} }));
    state.i18n = { lang, data: res.data ?? res.value ?? {} };
    render();
  };

  langSel.addEventListener('change', () => { load(langSel.value); });
  qInput?.addEventListener('input', () => {
    state.i18nQuery = qInput.value.trim();
    // 只重画列表，不重新取数据
    const box = qInput.closest('.row')?.nextElementSibling;
    if (box) render();
  });

  saveBtn?.addEventListener('click', async () => {
    const dict = { ...(state.i18n?.data ?? {}) };
    document.querySelectorAll('[data-i18n-key]').forEach((el) => { dict[el.dataset.i18nKey] = el.value; });
    try {
      await api('/i18n/' + (state.lang ?? 'ja'), { method: 'PATCH', body: JSON.stringify({ dict }) });
      state.i18n = { lang: state.lang ?? 'ja', data: dict };
      toast('已保存（发布后前台生效）');
    } catch (error) { toast(error.message); }
  });

  // 首次进入：还没有数据就先取当前语言
  if (!state.i18n?.data || !Object.keys(state.i18n.data).length) load(state.lang ?? 'ja');
}
