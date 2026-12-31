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
  tab: 'home', quickQuery:'',
  dishes: [],
  categories: [],
  query: '',
  filterCat: '',
  editing: null,
  editLang: 'ja',
  lang: 'ja',
  i18n: null,
  i18nQuery: '',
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
  const data = await res.json().catch(() => null);
  if (data == null) throw new Error('未收到有效回复，请重新核对保存状态');
  if (!res.ok) throw Object.assign(new Error(data.message ?? data.error ?? `HTTP ${res.status}`), {status:res.status});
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
        <p class="login__sub">门店管理</p>
        <div class="field">
          <label for="passphrase">门店口令</label>
          <input class="input" id="passphrase" type="password" autocomplete="off"
                 autocapitalize="characters" spellcheck="false" required
                 placeholder="请输入门店口令" />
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
      if (['/guide/','/assets/'].includes(next)) {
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
  ['home','首页','M3 10 12 3l9 7v11h-6v-7H9v7H3Z'],
  ['dishes','菜品','M3 17h18M5 17a7 7 0 0 1 14 0M12 10V7M10 7h4M4 20h16'],
  ['schedule','工作清单','M9 6h12M9 12h12M9 18h12M2 5l2 2 3-4M2 11l2 2 3-4M2 17l2 2 3-4'],
  ['todos','待办','M9 4H5v17h14V4h-4M9 3h6v4H9zM8 14l3 3 5-6'],
  ['inventory','物资','M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10M8 5l9 4'],
  ['more','更多','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z']
];

const MORE = [
  ['calendar','日历与长期事务'],['publish','核对发布'],
  ['store','店铺资料'],['services','服务设置'],['i18n','多语言文案'],['qr','二维码']
];

function renderMore() {
  return `<section class="card more-menu"><h2 class="h2">更多</h2>
    <button id="member-trial" type="button">会员收银（试用）</button>
    ${MORE.map(([id,label])=>`<button data-tab="${id}">${label}</button>`).join('')}
    <a href="/assets/" target="_blank" rel="noopener">资产台账</a>
    <a href="/guide/" target="_blank" rel="noopener">更新说明</a>
  </section>`;
}

function navigation() {
  const current=MORE.some(([id])=>id===state.tab)?'more':state.tab;
  return `<nav class="tabs" aria-label="主导航">${TABS.map(([id,label,path])=>
    `<button class="tab" data-tab="${id}" ${current===id?'aria-current="page"':''}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${label}</button>`).join('')}</nav>`;
}

function renderShell() {
  const inner = state.editing ? renderEditor() : renderTab();
  const section=MORE.find(([id])=>id===state.tab);
  app.innerHTML = `
    <div class="topbar">
      <p class="topbar__title">万葉軒</p>
      ${section?`<button class="btn ghost btn--sm" data-tab="more">‹ 更多</button>`:''}
      <button class="btn btn--ghost btn--sm" id="logout">退出</button>
    </div>
    ${state.editing?'':navigation()}
    <main class="main">${inner}</main>`;

  app.querySelectorAll('[data-tab]').forEach((el) =>
    el.addEventListener('click', () => {
      if (app.querySelector('[data-busy="1"]')) return toast('正在保存，请稍候');
      if (state.tab==='i18n' && hasCopyEdits() && !confirm('有未保存的文案，离开将放弃修改。继续？')) return;
      const target=el.dataset.tab;
      state.navSeq=(state.navSeq||0)+1;
      if (target!==state.tab) window.scrollTo(0,0);
      if (target==='home'||target==='dishes') {
        if (target==='home' && state.tab!=='home') state.quickQuery='';
        refreshListView(target);
        return;
      }
      state.tab = el.dataset.tab;
      if (state.tab==='i18n') {
        state.i18n=null;
        state.i18nError=false;
        state.i18nQuery='';
        state.i18nStart=true;
      }
      if (state.tab==='inventory') state.stockView=el.dataset.stockView||'all';
      if (state.tab === 'calendar') state.calLoaded = false;
      state.editing = null;
      if (state.tab === 'store' || state.tab === 'services') {
        loadSettings(state.tab);
        return;
      }
      if (state.tab === 'todos') return refreshTodos();
      if (state.tab === 'schedule') {
        state.auditDate = auditDate();
        state.followToday = true;
        refreshAudit();
        return;
      }
      if (state.tab === 'shifts') { refreshShifts(); return; }
      if (state.tab === 'members') { refreshMembers(); return; }
      render();
    }));

  app.querySelector('#member-trial')?.addEventListener('click',async e=>{
    const btn=e.currentTarget;
    btn.disabled=true;
    try{
      const result=await api('/member-trial',{method:'POST',body:'{}'});
      if(btn.isConnected) location.assign('https://manyouken-member-preview-b73d6.zmy2118673613.workers.dev/#ticket='+result.ticket);
    }catch{toast('会员试用暂时无法连接，请稍后重试');}
    finally{btn.disabled=false;}
  });
  if (state.tab === 'shifts') bindShifts();
  if (state.tab === 'members') bindMembers();
  if (state.tab === 'handbook') bindHandbook();
  if (state.tab === 'todos') bindTodos();
  if (state.tab === 'schedule') bindSchedule();
  if (state.tab === 'calendar') bindCalendar();
  if (state.tab === 'inventory') {
    const root = document.querySelector('#inventory');
    import('./inventory.js').then(m=>m.mount(root,{api,esc,toast},'',state.stockView||'all')).catch(()=>{
      if (root?.isConnected) root.textContent='库存模块未能加载，请重新点击库存。';
    });
  }

  document.getElementById('logout').addEventListener('click', async () => {
    if (state.editing?._bufferLoaded && !confirm('退出将清除本标签页未保存的输入，继续退出？')) return;
    await api('/logout', { method: 'POST' });
    try {
      for (const key of Object.keys(sessionStorage)) if (key.startsWith(bufferPrefix)) sessionStorage.removeItem(key);
    } catch {}
    state.editing = null;
    state.todoUndo = state.auditUndo = null;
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
  if (state.tab==='home') return renderHome();
  if (state.tab==='more') return renderMore();
  if (state.tab === 'dishes') return renderDishes();
  if (state.tab === 'store') return renderStore();
  if (state.tab === 'services') return renderServices();
  if (state.tab === 'i18n') return renderI18n();
  if (state.tab === 'shifts') return renderShifts();
  if (state.tab === 'members') return renderMembers();
  if (state.tab === 'handbook') return renderHandbook();
  if (state.tab === 'todos') return renderTodos();
  if (state.tab === 'schedule') return renderSchedule();
  if (state.tab === 'inventory') return '<section id="inventory">正在加载库存…</section>';
  if (state.tab === 'calendar') return renderCalendar();
  if (state.tab === 'qr') return renderQr();
  if (state.tab === 'publish') return renderPublish();
  return '';
}

async function refreshListView(target=state.tab) {
  const user = state.user;
  const tab = state.tab;
  const editor = state.editing;
  const request=state.navSeq=(state.navSeq||0)+1;
  const active=()=>user===state.user && tab===state.tab && editor===state.editing && request===state.navSeq;
  try {
    if (target==='home') {
      await loadHome(active);
    } else {
      const [cats,tags]=await Promise.all([
        api('/categories'),api('/tags'),refreshDishes(active)
      ]);
      if (!active()) return;
      if (!Array.isArray(cats.categories) || !Array.isArray(tags.groups)) throw Error('分类或标签未读取');
      state.categories=cats.categories;
      state.tagGroups=tags.groups;
    }
    if (!active()) return;
    state.tab = target;
    render();
  } catch (e) {
    if (active()) {
      if (tab===target) {
        state.listError = true;
        const warning = document.getElementById('list-warning');
        if (warning) warning.hidden = false;
      }
      toast(target==='dishes'?'菜品或分类暂时无法读取，请重试':'首页暂时无法刷新，请重试');
    }
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.user && !state.editing && ['home','dishes'].includes(state.tab)
      && !document.querySelector('[data-busy="1"]') && !['q','quick-query'].includes(document.activeElement?.id)) refreshListView();
});

function quickResults(query) {
  if (state.listError) return '';
  const needle=query.trim().toLowerCase();
  const rows=state.dishes.filter(d=>d.visible && d.editVersion && ['available','sold_out'].includes(d.status)
    && (needle ? [d.id,...Object.values(d.name||{})].some(n=>String(n).toLowerCase().includes(needle)) : d.status==='sold_out'||d.pending));
  if (!rows.length) return needle?'<p>未找到可切换的菜品</p>':'';
  return rows.slice(0,8).map(d=>`<div class="home-dish"><span>${esc(d.name?.['zh-CN']||d.name?.ja||d.id)}
      <small>${esc(d.name?.ja||d.id)} · ${money(d.price)}${d.pending?' · 待发布':''}</small></span>
      <button type="button" class="quick-stock" data-quick-status="${esc(d.id)}">${d.status==='sold_out'?'恢复在售':'标售罄'}</button></div>`).join('')+
      (rows.length>8?'<p>还有更多结果，请细化搜索或查看菜品。</p>':'');
}

function workPreview(tab,label,rows) {
  const pending=rows?.filter(t=>!t.done);
  return `<button class="work-preview card" data-tab="${tab}">
    <strong>${label}<span>${pending?pending.length+' 项':'重试'} ›</span></strong>
    ${pending?.length?pending.slice(0,3).map(t=>`<span class="work-line">${esc(tab==='todos'?t.title:pickText(t.title))}</span>`).join(''):
      `<small>${!rows?'暂时无法读取':tab==='schedule'&&!rows.length?'未设置工作':'已全部处理'}</small>`}
    </button>`;
}

function renderHome() {
  const today=auditDate();
  const tasks=state.auditDate===today?state.audit:null;
  const pendingCount=state.dishes.filter(d=>d.pending).length+state.deletedDrafts;
  const sold=state.soldOut;
  const pendingIds=new Set(state.dishes.filter(d=>d.pending).map(d=>d.id));
  return `
    <section class="overview" aria-label="营业概览">
      <div class="overview-title"><strong>营业概览</strong><small>${today} · 日本时间</small>
        <button type="button" data-tab="home">刷新</button>
      </div>
      ${deadlineBanner()}
      <div class="work-grid">${workPreview('todos','待办',state.todos)}${workPreview('schedule','今日工作',tasks)}</div>
      ${!tasks?'<p role="alert">今日清单未能读取，点“今日工作”重试。</p>':''}
      <div class="stock-shortcuts">
        <button data-tab="inventory">查找物品</button>
        <button data-tab="inventory" data-stock-view="low">待处理 <b id="buy-count">${esc(state.stockCounts?.needed??'…')}</b></button>
        <button data-tab="inventory" data-stock-view="watch">需注意 <b id="watch-count">${esc(state.stockCounts?.watch??'…')}</b></button>
      </div>
    </section>
    <section class="card home-stock">
      <div class="overview-title"><strong>快捷售罄</strong>
        <button type="button" id="show-sold" aria-expanded="${!!state.showSold}" aria-controls="sold-list">已发布售罄 ${sold?sold.length:'未读取'} ▾</button>
      </div>
      <p id="list-warning" role="alert" ${state.listError?'':'hidden'}>菜品刷新失败，请刷新首页后再操作。</p>
      ${!sold?'<p role="alert">暂时无法核实顾客看到的售罄状态。</p>':''}
      <div id="sold-list" ${state.showSold?'':'hidden'}>
        ${sold?.length?sold.map(d=>`<div>${esc(d.name||d.id)}${pendingIds.has(d.id)?' · 另有草稿':''}</div>`).join(''):sold?'目前没有已发布的售罄菜品':'暂时无法读取'}
      </div>
      <input type="search" class="input" id="quick-query" ${state.listError?'disabled':''} aria-label="快捷售罄搜索" placeholder="输入中文或日文菜名" value="${esc(state.quickQuery)}">
      <div id="quick-results">${quickResults(state.quickQuery)}</div>
      <div class="release-row"><small>发布后顾客才能看到改动</small>
      <button class="btn btn--sm review-link" data-tab="publish">核对发布${!state.listError&&pendingCount?' · '+pendingCount+' 道草稿':''}</button></div>
    </section>`;
}

function renderDishes() {
  const pendingCount=state.dishes.filter(d=>d.pending).length+state.deletedDrafts;
  const cats = state.categories;
  const list = state.dishes.filter((d) => {
    if (state.filterCat && d.cat !== state.filterCat) return false;
    if (!state.query) return true;
    const needle = state.query.toLowerCase();
    return Object.values(d.name ?? {}).some((v) => v && String(v).toLowerCase().includes(needle)) || d.id.includes(needle);
  });

  return `
    <div class="release-row dish-head"><strong>菜品管理</strong>
      <button class="btn btn--sm review-link" data-tab="publish">核对发布${pendingCount?' · '+pendingCount+' 道草稿':''}</button>
    </div>
    <p id="list-warning" role="alert" ${state.listError?'':'hidden'}>未能刷新，以下是上次读取的内容。</p>
    ${state.deletedDrafts?`<details class="card" id="removed-list">
      <summary>待删除 · ${state.deletedDrafts} 道（提交发布前可恢复）</summary>
      ${(state.removed??[]).map(item=>`<p>${esc(item.name)}　<button class="btn btn--sm" data-restore="${esc(item.id)}" data-version="${esc(item.editVersion)}">恢复到草稿</button></p>`).join('')}
    </details>`:''}
    ${readBuffer('') ? '<p>本页有未确认的新菜内容，点「新增」可找回。</p>' : ''}
    <div class="field">
      <input class="input" id="q" placeholder="按菜名 / id 搜索" value="${esc(state.query)}" />
    </div>
    <div class="row" style="margin-bottom:12px">
      <select class="select" id="filter-cat">
        <option value="">全部分类 (${state.dishes.length})</option>
        ${cats.map((c) => `<option value="${c.id}" ${state.filterCat === c.id ? 'selected' : ''}>${esc(c.name?.['zh-CN'] ?? c.name?.ja ?? c.id)} (${state.dishes.filter((d) => d.cat === c.id).length})</option>`).join('')}
      </select>
      ${state.user?.canPublish ? '<button class="btn" id="new-dish" style="flex:0 0 auto">＋ 新增</button>' : ''}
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
              ${d.pending ? '<span class="pill draft-label">待发布</span>' : ''}
              ${d.visible === false ? '<span class="pill pill--hidden">隐藏</span>' : ''}
            </div>
          </div>
          <div class="dish__price">${money(d.price)}
            ${d.visible && ['available','sold_out'].includes(d.status) && d.editVersion ?
              `<button type="button" class="quick-stock" data-quick-status="${esc(d.id)}">${d.status === 'sold_out' ? '恢复在售' : '标售罄'}</button>` : ''}
          </div>
          ${state.user?.canDeleteDish ? `<button class="dish__del" type="button" data-del="${esc(d.id)}" title="删除这道菜">✕</button>` : ''}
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
  // API details use SQLite 0/1, while the list and new dishes use booleans.
  const visible = d.visible !== 0 && d.visible !== false;
  // 历史脏数据里 name/desc/ingredients/count 可能是字符串，读之前先归一
  d.name = mapOf(d.name);
  d.desc = mapOf(d.desc);
  d.ingredients = mapOf(d.ingredients);
  d.count = mapOf(d.count);
  const name = d.name[lang] ?? '';
  const desc = d.desc?.[lang] ?? '';
  const ingRaw = d.ingredients?.[lang];
  const ing = Array.isArray(ingRaw) ? ingRaw.join('、') : String(ingRaw ?? '');
  const alRaw = d.allergens;
  const allergens = Array.isArray(alRaw) ? alRaw.join('、') : (alRaw ?? '');

  const backup = readBuffer(d.id);
  return `
    <div class="editor-head">
      <button class="btn btn--ghost btn--sm" id="back">← 一覧</button>
      <h2>${esc(d.name?.ja ?? d.id)}</h2>
    </div>
    <div id="save-notice" role="status"></div>
    ${backup && !d._bufferLoaded ? `<div class="card" id="saved-local">
      <p>本标签页留有未确认的输入。未自动提交。</p>
      ${backup.version === d.editVersion ?
        '<button class="btn btn--sm" id="resume-dish">恢复填写</button>' :
        '<p>后台版本已变化，仅供对照，不能直接覆盖。</p>'}
      <details><summary>查看暂存内容</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(bufferText(backup.fields))}</pre></details>
      <button class="btn btn--ghost btn--sm" id="discard-local">清除暂存</button>
    </div>` : ''}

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
          <input class="input" id="f-oldprice" type="number" inputmode="numeric" value="${d.oldPrice ?? ''}" />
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
            <option value="true" ${visible ? 'selected' : ''}>显示</option>
            <option value="false" ${!visible ? 'selected' : ''}>隐藏（前台不显示）</option>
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
        <label>材料（${LANG_LABEL[lang]}）— 可分行填写</label>
        <textarea class="textarea" id="f-ing" rows="${ing.includes('\n') ? 7 : 2}">${esc(ing)}</textarea>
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

    ${d.publishedAt && d.editVersion?.startsWith('d:') ? `
      <details class="card">
        <summary>恢复已发布内容</summary>
        ${JSON.stringify(d.images??[])!==JSON.stringify(d.publishedImages??[]) ?
        '<button class="btn btn--sm" data-revert="photo">只恢复已发布配图</button>' : ''}
        <button class="btn btn--ghost btn--sm" data-revert="draft">撤回这道菜的全部草稿</button>
      </details>` : ''}
    <div class="sticky-actions">
      <button class="btn" id="save" style="flex:1">保存</button>
      ${state.user?.canDeleteDish ? `<button class="btn btn--danger btn--sm" id="del">删除</button>` : ''}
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
  return new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tokyo'}).format(new Date());
}

function rolloverWorkday() {
  if (document.hidden || !state.user || state.editing || !state.auditDate) return;
  const today = auditDate();
  if (state.auditDate === today) return;
  if (state.tab === 'schedule' && state.followToday && !state.auditLoading) {
    if (document.querySelector('[data-audit]:disabled, [data-audit-add]:disabled') ||
        [...document.querySelectorAll('[data-audit-new], [data-frequency]')].some(el=>el.value)) return;
    state.auditDate = today;
    refreshAudit();
  } else if (['home','dishes'].includes(state.tab) && !document.querySelector('[data-busy="1"], #q:focus, #quick-query:focus')) {
    refreshListView();
  }
}
setInterval(rolloverWorkday, 30000);
document.addEventListener('visibilitychange', () => {
  if (state.tab === 'schedule') rolloverWorkday();
});

async function readAudit(date) {
  const res = await api('/audit?date=' + date);
  if (res.date !== date || !Array.isArray(res.items)) throw Error('清单数据不完整');
  return res.items;
}

const weekdays = '日一二三四五六';

async function refreshTodos() {
  const user = state.user;
  const seq = state.todoSeq = (state.todoSeq || 0)+1;
  state.todos = null;
  state.todoLoading = true;
  render();
  const rows = await api('/todos').then(r=>r.items).catch(()=>null);
  if (seq !== state.todoSeq || state.tab !== 'todos' || user !== state.user) return;
  state.todos = rows;
  state.todoLoading = false;
  render();
}

// Suggestions only fill the draft. They do not create calendar entries or change stock.
const todoTemplates = ['进货下单','确认到货','制作点心','制作甜点','清洁冰箱','清洁排风扇'];

function renderTodos() {
  if (!state.todos) return state.todoLoading ? '正在读取待办…' :
    '<p role="alert">待办读取失败</p><button class="btn" id="todo-retry">重新读取</button>';
  const rows = done => state.todos.filter(t=>!!t.done===done).map(t=>
    `<div class="audit__item${done?' is-done':''}" data-id="${esc(t.id)}">
      <input type="checkbox" aria-label="${esc(t.title)}" ${done?'checked':''}>
      <span class="audit__label"><span class="todo-name">${esc(t.title)}</span>
      ${t.category?`<small class="todo-info">${esc([['核心','常用','低频'][t.priority],t.category].filter(Boolean).join(' · '))}</small>`:''}</span>
      <button class="btn ghost btn--sm" data-edit>编辑</button>
      <button class="audit__del" aria-label="移除待办" data-remove>✕</button>
    </div>`).join('');
  const completed = rows(true);
  return `<section class="card" id="todos"><h2 class="h2">待办</h2>
    ${state.todoUndo?`<p>已移除「${esc(state.todoUndo.title)}」 <button class="btn btn--sm" id="undo-todo">撤销</button></p>`:''}
    <form class="todo-editor">
      <div class="audit__add"><input class="input" maxlength="200" required placeholder="添加待办" aria-label="新待办"><button class="btn" type="submit">添加</button></div>
      <div class="todo-templates" role="group" aria-label="快速模板">
        <span class="muted">快速模板</span>
        <div class="tpl-chips">${todoTemplates.map(title=>`<button type="button" class="tpl-chip" data-template="${esc(title)}">${esc(title)}</button>`).join('')}</div>
      </div>
    </form>
    ${rows(false)||'<p>暂无待办</p>'}
    ${completed ? '<details><summary>已完成 · 可取消勾选恢复</summary>'+completed+'</details>' : ''}
  </section>`;
}

function bindTodos() {
  document.querySelector('#todo-retry')?.addEventListener('click',refreshTodos);
  const root = document.querySelector('#todos');
  if (!root) return;
  const input = root.querySelector('form input');
  const key=bufferPrefix+'todo-input';
  let draft={};
  try { draft=JSON.parse(sessionStorage.getItem(key)||'{}'); } catch {}
  input.value=draft.title || '';
  function keepInput() {
    if (draft.title!==input.value) draft={title:input.value,requestId:crypto.randomUUID()};
    try {
      if (draft.title) sessionStorage.setItem(key,JSON.stringify(draft));
      else sessionStorage.removeItem(key);
    } catch {}
  }
  input.oninput=keepInput;
  input.onfocus=()=>input.form.classList.add('editing');
  root.addEventListener('click',e=>{
    if (!input.form.contains(e.target)) input.form.classList.remove('editing');
  });
  root.querySelectorAll('[data-template]').forEach(btn=>{
    btn.onclick=()=>{
      const title=btn.dataset.template;
      const draft=input.value.trim();
      if (draft && draft!==title && !todoTemplates.includes(draft) &&
          !window.confirm('用模板替换正在输入的内容？')) return;
      input.value=title;
      keepInput();
      input.focus();
      input.setSelectionRange(title.length,title.length);
    };
  });
  async function save(method,id,body) {
    if (root.dataset.busy) return;
    root.dataset.busy='1';
    const item = body?.restore ? state.todoUndo : state.todos.find(t=>t.id===id);
    if (item) body={...body,base:{title:item.title,done:Number(item.done)}};
    const controls = root.querySelectorAll('button,input');
    controls.forEach(c=>c.disabled=true);
    try {
      await api('/todos'+(id?'/'+encodeURIComponent(id):''),{method,body:JSON.stringify(body)});
      if (!root.isConnected) return;
      if (!id) { input.value=''; keepInput(); }
      if (body?.restore) state.todoUndo=null;
      if (method==='DELETE' && id.startsWith('todo-')) state.todoUndo=item;
      await refreshTodos();
    } catch(error) {
      if (!root.isConnected) return;
      if (error.status===409) {
        if (body?.restore) state.todoUndo=null;
        await refreshTodos();
      }
      toast(error.status ? error.message : '未收到保存确认，请联网后再试');
    } finally {
      delete root.dataset.busy;
      controls.forEach(c=>c.disabled=false);
    }
  }
  root.querySelector('#undo-todo')?.addEventListener('click',()=>save('PATCH',state.todoUndo.id,{restore:true}));
  root.querySelector('form').onsubmit = e=>{
    e.preventDefault();
    keepInput();
    if (input.value.trim()) save('POST','',{title:input.value.trim(),requestId:draft.requestId});
  };
  root.querySelectorAll('[data-id]').forEach(row=>{
    const id = row.dataset.id;
    row.querySelector('input').onchange = e=>{
      const done = e.target.checked;
      e.target.checked = !done;
      save('PATCH',id,{done});
    };
    row.querySelector('[data-edit]').onclick = ()=>{
      const title = window.prompt('编辑待办',row.querySelector('.todo-name').textContent)?.trim();
      if (title) save('PATCH',id,{title});
    };
    row.querySelector('[data-remove]').onclick = ()=>{
      if (window.confirm(id.startsWith('stock-')&&!row.querySelector('input').checked?'移除待办并将物品改为“需注意”？':'移除这条待办？')) save('DELETE',id);
    };
  });
}

function renderSchedule() {
  const date = state.auditDate ?? auditDate();
  if (!state.audit) return `<div class="card"><h2 class="h2">工作清单</h2>
    <p>${esc(date)} · ${state.auditLoading ? '正在读取…' : '读取失败，尚未确认完成情况。'}</p>
    ${state.auditLoading ? '' : '<button class="btn" id="audit-retry">重新读取</button>'}</div>`;
  const items = state.audit;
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
              <span class="audit__label">${esc(pickText(it.title))}${it.weekday != null ? ' · 每周'+weekdays[it.weekday] : ''}</span>
              ${canEdit ? `<button class="audit__del" type="button" data-audit-del="${esc(it.id)}" title="删除事项">✕</button>` : ''}
            </label>`).join('')
          : '<p class="muted">暂无事项</p>'}
        ${canEdit
          ? `<select class="input" aria-label="重复频率" data-frequency="${phase.id}">
            <option value="">每天</option>${[1,2,3,4,5,6,0].map(d=>`<option value="${d}">每周${weekdays[d]}</option>`).join('')}</select>
            <div class="audit__add"><input class="input" data-audit-new="${esc(phase.id)}" placeholder="新增事项…" />
             <button class="btn ghost btn--sm" data-audit-add="${esc(phase.id)}">添加</button></div>`
          : ''}
      </div>`;
  }).join('');

  return `<h2 class="h2">工作清单</h2>
    <p class="muted" style="margin-bottom:6px">每天按日本日期重新勾选。每周工作只在指定星期显示。临时事项请记到待办。</p>
    <div class="row" style="align-items:center;margin-bottom:14px">
      <input class="input" type="date" id="audit-date" value="${esc(date)}" style="max-width:190px" />
      <span class="muted" id="audit-progress" style="margin-left:auto">完成 ${doneCount} / ${total}</span>
    </div>
    ${state.auditUndo ? `<p>已移除「${esc(state.auditUndo.title)}」 <button class="btn btn--sm" id="undo-audit">撤销</button></p>` : ''}
    <div class="audit">${columns}</div>
    ${canEdit ? '<p class="muted" style="margin-top:10px">可勾选完成、添加或删减事项。</p>' : ''}`;
}

async function refreshAudit() {
  const date = state.auditDate ?? auditDate();
  const user = state.user;
  const seq = state.auditSeq = (state.auditSeq || 0) + 1;
  state.audit = null;
  state.auditLoading = true;
  render();
  const items = await readAudit(date).catch(() => null);
  if (seq !== state.auditSeq || state.tab !== 'schedule' || state.user !== user) return;
  state.auditLoading = false;
  state.audit = items;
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
  document.getElementById('audit-retry')?.addEventListener('click', refreshAudit);
  document.getElementById('audit-date')?.addEventListener('change', (event) => {
    state.auditDate = event.target.value || auditDate();
    state.followToday = state.auditDate === auditDate();
    refreshAudit();
  });

  document.querySelectorAll('[data-audit]').forEach((box) => {
    box.addEventListener('change', async () => {
      const itemId = box.dataset.audit;
      const done = box.checked;
      const date = state.auditDate;
      const seq = state.auditSeq;
      box.disabled = true;
      box.closest('.audit__item')?.classList.toggle('is-done', done);
      try {
        await api('/audit', {
          method: 'PATCH',
          body: JSON.stringify({ date, itemId, done }),
        });
        if (date !== state.auditDate || seq !== state.auditSeq || state.tab !== "schedule") return;
        const row = (state.audit ?? []).find((it) => it.id === itemId);
        if (row) row.done = done;
        box.disabled = false;
        const progress = document.getElementById('audit-progress');
        if (progress) progress.textContent = '完成 ' + state.audit.filter(it=>it.done).length + ' / ' + state.audit.length;
        const column = box.closest('.audit__col');
        if (column && row) {
          const group = state.audit.filter(it => it.phase === row.phase);
          column.querySelector('.row .muted').textContent = group.filter(it => it.done).length + '/' + group.length;
        }
      } catch (error) {
        box.disabled = false;
        box.checked = !done;
        box.closest('.audit__item')?.classList.toggle('is-done', !done);
        toast(error.message);
      }
    });
  });

  document.getElementById('undo-audit')?.addEventListener('click',async event=>{
    const item=state.auditUndo;
    const button=event.currentTarget;
    button.disabled=true;
    try {
      await api('/audit/items/'+encodeURIComponent(item.id),{method:'PATCH',body:JSON.stringify({restore:item.token})});
      state.auditUndo=null;
      if (button.isConnected) await refreshAudit();
      toast('已恢复原有工作安排');
    } catch(error) {button.disabled=false;toast(error.message);}
  });
  document.querySelectorAll('[data-audit-add]').forEach((btn) => {
    const phase=btn.dataset.auditAdd;
    const input=document.querySelector(`[data-audit-new="${phase}"]`);
    const frequency=document.querySelector(`[data-frequency="${phase}"]`);
    const key=bufferPrefix+'audit:'+phase;
    let draft={};
    try {draft=JSON.parse(sessionStorage.getItem(key)||'{}');} catch {}
    input.value=draft.title||'';
    frequency.value=draft.frequency||'';
    function keepInput(){
      if (input.value!==draft.title || frequency.value!==draft.frequency)
        draft={title:input.value,frequency:frequency.value,requestId:crypto.randomUUID()};
      try {
        if (input.value) sessionStorage.setItem(key,JSON.stringify(draft));
        else sessionStorage.removeItem(key);
      } catch {}
    }
    input.oninput=frequency.onchange=keepInput;
    btn.addEventListener('click', async () => {
      keepInput();
      const title = input.value.trim();
      if (!title) return toast('请填写事项名称');
      try {
        btn.disabled = input.disabled = frequency.disabled = true;
        const value = frequency.value;
        const weekday = value === '' ? null : Number(value);
        await api('/audit/items', { method: 'POST', body: JSON.stringify({ phase, title, weekday, requestId:draft.requestId }) });
        input.value = '';
        keepInput();
        if (btn.isConnected) await refreshAudit();
        toast(weekday === null ? '已添加每日工作' : '已添加到每周'+weekdays[weekday]);
      } catch (error) { toast(error.status ? error.message : '未收到保存确认，请联网后再试'); } finally { btn.disabled = input.disabled = frequency.disabled = false; }
    });
  });

  document.querySelectorAll('[data-audit-del]').forEach((btn) => {
    btn.addEventListener('click', async (event) => {
      event.preventDefault();
      if (!window.confirm('删除这条事项？历史记录会保留。')) return;
      try {
        const id=btn.dataset.auditDel;
        const title=pickText(state.audit.find(it=>it.id===id)?.title);
        const result=await api('/audit/items/' + encodeURIComponent(id), { method: 'DELETE' });
        if (!btn.isConnected) return;
        state.auditUndo={id,title,token:result.token};
        await refreshAudit();
        toast('已移除，可撤销');
      } catch (error) { toast(error.message); }
    });
  });
}

/* ---------------------------------- 店铺 / 服务 / 文案 / 分类 / 账号 / 发布 ---------------------------------- */

async function loadSettings(tab) {
  const user = state.user;
  const id = state.settingsRequest = (state.settingsRequest || 0) + 1;
  state[tab] = null;
  state.settingsLoading = true;
  render();
  const data = await api('/' + tab).catch(() => null);
  if (state.tab !== tab || user !== state.user || state.settingsRequest !== id) return;
  state.settingsLoading = false;
  const value = data?.data;
  if (tab === 'store' ? value?.hours && value?.brand : Array.isArray(value?.items)) state[tab] = value;
  render();
}

function settingsNotice() {
  return state.settingsLoading ? '<p role="status">正在读取设置…</p>' :
    '<div class="card"><p role="alert">未能读取设置，已暂停保存。可返回菜品继续操作。</p><button class="btn" id="settings-retry">重新读取</button></div>';
}

function renderStore() {
  if (!state.store) return settingsNotice();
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
    <p class="stock-note">这里仅保存后台资料。官网电话、营业时间、地址和链接需单独更新，菜单发布不会同步这些内容。</p>
    <div class="sticky-actions"><button class="btn" id="save-store" style="flex:1">保存后台资料</button></div>`;
}

function renderServices() {
  if (!state.services) return settingsNotice();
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
    <p class="stock-note">这里只记录服务设置。官网的服务展示需单独更新，不随菜单发布。</p>
    <div class="sticky-actions"><button class="btn" id="save-services" style="flex:1">保存后台设置</button></div>`;
}

function renderI18n() {
  const data = state.i18n?.data ?? {};
  // These old dictionary entries are no longer rendered on the public site.
  const retired = new Set(['hero.lunch_badge', 'seo.home_desc', 'lunch.note', 'store.reservation_note']);
  const entries = Object.entries(data).filter(([k]) => !retired.has(k));
  return `
    <div class="row" style="margin-bottom:10px">
      <select class="select" id="i18n-lang">
        ${LANGS.map((l) => `<option value="${l}" ${state.lang === l ? 'selected' : ''}>${LANG_LABEL[l]}</option>`).join('')}
      </select>
      <input class="input" id="i18n-q" placeholder="按 key 或文案筛选" value="${esc(state.i18nQuery)}" />
    </div>
    ${!state.i18n?(state.i18nError?'<p role="alert">文案读取失败</p><button id="i18n-retry" class="btn">重试</button>':'<p>正在读取文案…</p>'):`
    <div class="card">
      ${entries.map(([k, v]) => `
        <div class="field">
          <label>${esc(k)}</label>
          <input class="input" data-i18n-key="${esc(k)}" value="${esc(v ?? '')}" />
        </div>`).join('')}
    </div>
    <div class="sticky-actions"><button class="btn" id="save-i18n" style="flex:1">保存</button></div>`}`;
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

async function fillPublishPending(inProgress) {
  const box = document.getElementById('pub-pending');
  if (!box) return;
  try {
    const h = await api('/health');
    const total = Number(h.drafts);
    const removed = Number(h.deletedDrafts);
    if (!Number.isInteger(total) || !Number.isInteger(removed)) throw Error();
    box.textContent = total
      ? `共 ${total} 道菜有草稿，其中 ${removed} 道待删除。` +
        (inProgress ? '正在发布，确认后请再核对剩余草稿。' : '这些草稿尚未上线。')
      : '暂无菜品草稿。分类和文案改动不计入此处。';
  } catch {
    box.textContent = '暂时无法读取草稿数量，请在提交前核对发布清单。';
  }
}

function renderPublish() {
  return `
    <div class="card">
      <p>发布菜单和多语言文案后会自动重建网站。确认上线前保留草稿，期间的新修改需另行发布。</p>
      <p class="muted">上线状态只对应最近一次提交。店铺和服务设置不包含在本次发布中。</p>
      <p id="pub-pending" class="stock-note" role="status">正在读取草稿数量…</p>
      <button class="btn" id="publish" disabled>核对发布清单</button>
      <div id="publish-result" class="muted" style="margin-top:12px"></div>
      <div id="build-status" class="build-status" style="margin-top:10px"></div>
    </div>
    <div class="card">
      <p class="muted">最近的改动 · 日本时间</p>
      <div id="revisions" class="muted">加载中…</div>
    </div>`;
}

/* ---------------------------------- 事件绑定 ---------------------------------- */

function bindTab() {
  document.getElementById('quick-query')?.addEventListener('input',event=>{
    state.quickQuery=event.target.value;
    document.getElementById('quick-results').innerHTML=quickResults(state.quickQuery);
  });
  document.getElementById('settings-retry')?.addEventListener('click', () => loadSettings(state.tab));
  document.getElementById('show-sold')?.addEventListener('click', e => {
    state.showSold = !state.showSold;
    e.currentTarget.setAttribute('aria-expanded',String(state.showSold));
    document.getElementById('sold-list').hidden = !state.showSold;
  });
  bindQr();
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
      if (event.target.closest('.dish__del, [data-quick-status]')) return;
      openDish(el.dataset.id);
    }));

  app.querySelectorAll('[data-restore]').forEach(btn=>btn.onclick=async()=>{
    btn.disabled=true;
    try {
      await api('/dishes/'+encodeURIComponent(btn.dataset.restore)+'/restore',{
        method:'POST',headers:{'x-dish-version':btn.dataset.version}
      });
      toast('已恢复到草稿，顾客菜单未变');
      await refreshListView();
    } catch(error) {btn.disabled=false;toast(error.message);}
  });
  app.querySelectorAll('.dish__del').forEach((btn) =>
    btn.addEventListener('click', async (event) => {
      event.stopPropagation();
      event.preventDefault();
      const id = btn.dataset.del;
      const dish = state.dishes.find(d=>d.id===id);
      if (!dish?.editVersion) return toast('请刷新菜品列表');
      /* 不用 window.confirm：部分浏览器会屏蔽原生弹窗（点了毫无反应），改成按钮二次确认 */
      if (btn.dataset.armed !== '1') {
        btn.dataset.armed = '1';
        btn.classList.add('is-armed');
        btn.textContent = '确认';
        toast(`再点一次将「${dish.name?.['zh-CN'] || dish.name?.ja || id}」移到待删除`);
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
        const r = await api(`/dishes/${encodeURIComponent(id)}`, { method: 'DELETE', headers:{'x-dish-version':dish.editVersion} });
        await refreshDishes();
        render();
        toast(r && r.needsPublish ? '已移至待删除，提交发布前可恢复' : '已删除');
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

// One tab only. Never queue a background write or store photos, sessions or credentials.
const bufferPrefix = 'mnk.dish.input.';
const bufferKey = id => bufferPrefix + (id || ':new');
function readBuffer(id) {
  try {return JSON.parse(sessionStorage.getItem(bufferKey(id)));} catch {return null;}
}
function clearBuffer(id) {
  try {sessionStorage.removeItem(bufferKey(id));} catch {}
}
function bufferText(d) {
  return [d.cat, d.subcat, d.price+' 円',d.status,...LANGS.map(l=>
    [LANG_LABEL[l],d.name?.[l],d.count?.[l],d.desc?.[l],d.ingredients?.[l]].filter(Boolean).join('  ')
  ),(d.allergens||[]).join('、')].filter(Boolean).join('\n');
}
function rememberDish(d) {
  if (!d || (document.getElementById('saved-local') && !d._bufferLoaded)) return false;
  const fields={};
  for (const key of ['cat','subcat','price','oldPrice','status','visible','sort','count','name','desc','ingredients','allergens','tags','filterTagIds']) fields[key]=d[key];
  try {
    sessionStorage.setItem(bufferKey(d.id),JSON.stringify({version:d.editVersion,lang:state.editLang,fields,key:d._createKey}));
    d._bufferLoaded=true;
    return true;
  } catch {return false;}
}
function bindEditor() {
  const d = state.editing;
  const backup = readBuffer(d.id);
  document.getElementById('resume-dish')?.addEventListener('click',()=>{
    if (!backup || backup.version !== d.editVersion) return;
    Object.assign(d,backup.fields,{_createKey:backup.key,_bufferLoaded:true});
    state.editLang = backup.lang;
    render();
  });
  document.getElementById('discard-local')?.addEventListener('click',()=>{
    if (!confirm('只清除本标签页暂存的输入？后台草稿不会改变。')) return;
    clearBuffer(d.id);
    document.getElementById('saved-local')?.remove();
  });
  app.querySelector('main').addEventListener('input',event=>{
    if (event.target.type==='file') return;
    if (!document.getElementById('saved-local')) {
      if (rememberDish(collectDish({...d}))) d._bufferLoaded=true;
      else document.getElementById('save-notice').textContent='此浏览器无法暂存输入，请保存后再离开。';
    }
  });
  document.getElementById('back').addEventListener('click', () => { state.editing = null; render(); });

  app.querySelectorAll('[data-lang]').forEach((el) =>
    el.addEventListener('click', () => {
      collectDish();
      state.editLang = el.dataset.lang;
      render();
    }));

  document.getElementById('f-cat').addEventListener('change', () => {
    collectDish();
    state.editing.subcat = '';
    rememberDish(state.editing);
    render();
  });

  const applyPhoto = (editor, data) => {
    if (editor !== state.editing) return;
    collectDish();
    editor.editVersion = data.editVersion;
    editor.images = data.images ?? [];
    if (editor._bufferLoaded) rememberDish(editor);
    render();
  };
  app.querySelectorAll('[data-revert]').forEach(button=>button.onclick=async()=>{
    const scope=button.dataset.revert;
    const warning=scope==='photo' ? '只把草稿配图恢复到已发布版本？价格和文字不变。' :
      '撤回这道菜全部未发布的改动，包括已保存的草稿、当前输入和照片？其他菜品不受影响。';
    if (!confirm(warning)) return;
    const controls=[...app.querySelectorAll('main :enabled')];
    controls.forEach(el=>el.disabled=true);
    try {
      const result=await api('/dishes/'+encodeURIComponent(d.id)+'/revert',{
        method:'POST',headers:editHeaders(),body:JSON.stringify({scope,publishedAt:d.publishedAt})
      });
      if (!button.isConnected) return;
      if (scope==='photo') {
        applyPhoto(d,result);
        toast('已恢复配图，其他修改保留');
      } else {
        clearBuffer(d.id);
        state.editing=null;
        await refreshListView();
        toast('已撤回这道菜的草稿');
      }
    } catch (error) {toast(error.message);}
    finally { controls.forEach(el=>el.disabled=false); }
  });
  app.querySelectorAll('[data-del-img]').forEach((el) =>
    el.addEventListener('click', async () => {
      if (isNewDish) { toast('先保存一次，再删照片'); return; }
      const index = Number(el.dataset.delImg);
      if (!confirm('确定删除这张照片？')) return;
      try {
        const editor = state.editing;
        const data = await api(`/dishes/${editor.id}/image/${index}`, { headers: editHeaders(), method: 'DELETE' });
        applyPhoto(editor, data);
        toast('已删除');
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
      const editor = state.editing;
      const data = await api(`/dishes/${editor.id}/image`, { headers: editHeaders(), method: 'POST', body: form });
      applyPhoto(editor, data);
      toast('照片已替换');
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
          const el = document.getElementById(inputId);
          const before = el?.value;
          const r = await api('/translate', {
            method: 'POST',
            body: JSON.stringify({ text, to: target }),
          });
          if (!mtBtn.isConnected || state.editing !== editing || state.editLang !== target) return;
          if (el && el.value === before && r.text) el.value = r.text;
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
      const r = await api(`/dishes/${state.editing.id}`, { method: 'DELETE', headers:editHeaders() });
      await refreshDishes();
      state.editing = null;
      toast(r.needsPublish ? '已移至待删除，提交发布前可恢复' : '已删除');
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

function collectDish(d = state.editing) {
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
  if (val('f-count') || d.count[lang] != null) d.count[lang] = val('f-count') || null;

  d.name = mapOf(d.name);
  d.name[lang] = val('f-name');

  d.desc = mapOf(d.desc);
  d.desc[lang] = val('f-desc');

  d.ingredients = mapOf(d.ingredients);
  d.ingredients[lang] = val('f-ing');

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

function editHeaders() {
  const version = state.editing?.editVersion;
  return version ? { 'x-dish-version': version } : {};
}

async function saveDish() {
  const button = document.getElementById('save');
  if (!button || button.disabled) return;
  const controls = [...app.querySelectorAll('main :enabled')];
  let savedId;
  try {
    const editor = collectDish();
    if (editor.isNew && document.getElementById('saved-local')) return toast('请先恢复填写或清除暂存，避免重复新增');
    if (editor.isNew) editor._createKey ??= crypto.randomUUID();
    rememberDish(editor);
    const { _createKey, _bufferLoaded, publishedAt, publishedImages, ...payload } = editor;
    controls.forEach(el => { el.disabled = true; });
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
      const created = await api('/dishes', { method: 'POST', headers:{'x-create-id':_createKey}, body: JSON.stringify(body) });
      savedId = created.id;
    } else {
      const res = await api(`/dishes/${payload.id}`, { headers: editHeaders(), method: 'PATCH', body: JSON.stringify(payload) });
      savedId = res.id ?? payload.id;
    }
    if (!button.isConnected) return;
    if (editor._bufferLoaded) clearBuffer(payload.id);
    const fresh = await api('/dishes/' + savedId);
    if (!button.isConnected) return;
    state.editing = fresh.dish ?? fresh;
    await refreshDishes().catch(() => { state.listError = true; });
    if (!button.isConnected) return;
    render();
    toast(state.listError ? '草稿已保存，列表暂未刷新' : '草稿已保存，核对发布后顾客才能看到');
  } catch (error) {
    if (savedId && button.isConnected) {
      // A successful POST must not leave a retryable new-dish form on screen.
      state.editing = null;
      render();
      void refreshListView();
      toast('草稿已保存，详情读取失败，请从列表重新打开');
    } else if (button.isConnected) {
      const msg = error.status ? error.message : '未收到保存确认，请联网后重试。';
      const note = document.getElementById('save-notice');
      note.textContent = msg + (readBuffer(state.editing.id) ? ' 本标签页保留了暂存内容。' : ' 请保留当前页面。');
      toast(msg);
    }
  } finally {
    controls.forEach(el => { el.disabled = false; });
  }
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
  if (!dish?.editVersion) return;
  const next = dish.status === 'sold_out' ? 'available' : 'sold_out';
  btn.disabled = true;
  try {
    const saved = await api('/dishes/' + encodeURIComponent(dish.id), {
      method: 'PATCH', headers: {'x-dish-version':dish.editVersion}, body: JSON.stringify({status: next})
    });
    Object.assign(dish, {status:next, pending:true, editVersion:'d:'+saved.savedAt});
    if (state.user && ['home','dishes'].includes(state.tab) && !state.editing) render();
    toast(STATUS[next] + '已存草稿，核对发布后顾客才能看到');
  } catch (error) {
    btn.disabled = false;
    btn.dataset.busy = '';
    toast(error.message);
    if (btn.isConnected) {
      await refreshDishes().catch(() => {});
      if (btn.isConnected) render();
    }
  }
});

async function bootstrap() {
  state.tab = 'home';
  state.quickQuery='';
  state.editing = null;
  state.showSold = false;
  state.templatesLoaded=false;
  state.eventTemplates=[];
  state.filterCat='';
  state.query='';
  await refreshListView('home');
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
async function refreshDishes(active=()=>true) {
  const user=state.user;
  const data=await api('/dishes');
  if (state.user!==user || !active()) return;
  if (!Array.isArray(data.items)) throw Error('读取菜品失败');
  state.deletedDrafts=Number(data.deletedDrafts||0);
  state.removed=data.removed ?? [];
  state.listError=false;
  state.dishes=data.items;
}

async function loadHome(active) {
  const date = auditDate();
  const user = state.user;
  const request = state.stockRequest = (state.stockRequest||0)+1;
  state.stockCounts = null;
  api('/inventory?summary').catch(()=>({needed:'重试',watch:'重试'})).then(counts=>{
    if (state.user!==user || request!==state.stockRequest) return;
    state.stockCounts=counts;
    for (const [id,value] of [['buy-count',counts.needed],['watch-count',counts.watch]]) {
      const el=document.getElementById(id);
      if (el) el.textContent=value;
    }
  });
  const [deadlines, todos, live, audit] = await Promise.all([
    api('/deadlines').then(r=>r.items).catch(()=>null),
    api("/todos").then(r=>r.items).catch(()=>null),
    api('/public/menu?lang=zh-CN').catch(() => null),
    readAudit(date).catch(() => null)
  ]);
  if (!active()) return;
  // Read drafts after the public menu has checked the latest publication.
  await refreshDishes(active).catch(()=>{
    if (!active()) return;
    state.listError=true;
    state.dishes=[];
    state.deletedDrafts=0;
  });
  if (!active()) return;
  state.soldOut=Array.isArray(live?.items)?live.items.filter(d=>d.status==='sold_out'):null;
  state.auditDate=date;
  state.audit=audit;
  state.deadlines=deadlines;
  state.todos=todos;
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
      btn.disabled=true;
      btn.dataset.busy='1';
      await api('/store', { method:'PATCH', body:JSON.stringify({base:state.store,value:draft}) });
      if (!btn.isConnected) return;
      state.store = draft;
      toast('已保存后台资料，官网未更新');
    } catch (error) { toast(error.message); }
    finally { btn.disabled=false; delete btn.dataset.busy; }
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
      btn.disabled=true;
      btn.dataset.busy='1';
      await api('/services', { method:'PATCH', body:JSON.stringify({base:state.services,value:draft}) });
      if (!btn.isConnected) return;
      state.services = draft;
      toast('已保存后台设置，官网未更新');
    } catch (error) { toast(error.message); }
    finally { btn.disabled=false; delete btn.dataset.busy; }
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

function reviewChanges(changes) {
  const dialog = document.createElement('dialog');
  dialog.className = 'release-review';
  const older = changes.filter(c=>c.stale);
  const describe = ([price,status,visible]) => [money(price), STATUS[status], visible ? '' : '隐藏'].filter(Boolean).join(' · ');
  dialog.innerHTML = `<h2>确认整份菜单发布</h2>
    <p>包含 ${changes.length} 道菜的草稿，其中删除 ${changes.filter(c=>c.deleted).length} 道。分类和多语言文案也会一并提交。</p>
    <div class="release-list">${changes.map(c => {
      const before = c.before && describe(c.before);
      const after = describe(c.after);
      const summary = c.deleted ? '删除' : !before ? '新增 · '+after : before===after ? '资料变动或重复保存 · '+after : before+' → '+after;
      const fields = c.fields?.length ? '<br>改动项：'+esc(c.fields.join('、')) : '';
      return `<p>${c.stale ? '<strong>旧稿早于线上版本</strong><br>' : ''}<b>${esc(c.name)}</b> · ${esc(c.id)}<br>${esc(summary)}${fields}</p>`;
    }).join('')}</div>
    ${older.length ? '<label class="older-check"><input form="release-confirm" type="checkbox" required>已核对 '+older.length+' 份旧稿，确认用旧稿覆盖对应的线上内容</label>' : ''}
    <form method="dialog" id="release-confirm" class="row"><button class="btn btn--ghost" value="cancel" formnovalidate autofocus>返回检查</button>
    <button class="btn" value="publish">确认提交</button></form>`;
  document.body.appendChild(dialog);
  return new Promise(resolve => {
    dialog.onclose = () => { dialog.remove(); resolve(dialog.returnValue === 'publish'); };
    dialog.showModal();
  });
}

function revisionRow(it) {
  const actions = {
    'draft.save':'保存菜品草稿', publish:'发布上线', 'dish.image.replace':'更换照片',
    'dish.image.delete':'移除照片', 'i18n.save':'保存多语言文案', 'settings.save':'保存后台设置',
    'handbook.update':'更新手册', 'schedule.done':'完成日程', 'schedule.undo':'撤回日程'
  };
  const raw = String(it.at ?? '');
  const date = new Date(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(raw) ? raw.replace(' ', 'T') + 'Z' : raw);
  const time = Number.isFinite(date.getTime()) ? date.toLocaleString('sv-SE', {
    timeZone:'Asia/Tokyo', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'
  }) : raw;
  const actor = ({manager:'门店账号',staff:'店员',system:'系统'})[it.by_role] ?? it.by_role;
  const dish = it.entity === 'dish' && state.dishes.find(d => d.id === it.entity_id);
  const target = dish?.name?.['zh-CN'] || dish?.name?.ja || it.entity_id;
  return `<div class="rev-row"><b>${esc(actions[it.action] ?? it.action)}</b>${target ? ' · ' + esc(target) : ''}<br>${esc(time)} · ${esc(actor)}</div>`;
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
      if (!btn.isConnected) return;
      void fillPublishPending(!!res?.pending);
      if (!res || !res.ok) {
        btn.disabled = true;
        if (tries < 20) timer = setTimeout(() => poll(tries + 1), 15000);
        if (statusBox) statusBox.innerHTML = `<span class="muted">无法读取构建状态：${esc(res?.error ?? '未知')}</span>`;
        return;
      }
      pending = res.pending;
      btn.textContent = pending?.retry ? '核对后重新提交' : pending ? '等待上线确认' : '核对发布清单';
      btn.disabled = submitting || !!(pending && !pending.retry) || !state.user?.canPublish;
      if (res.upToDate && out && !submitting && !out.dataset.failed) {
        out.textContent = '';
      }
      if (statusBox) {
        const ok = !!res.upToDate;
        statusBox.innerHTML = `<span class="dot ${ok ? 'is-ok' : 'is-run'}"></span><strong>${ok ? '上次提交已上线' : pending ? '等待确认' : '版本未确认'}</strong>
          <span class="muted"> ${esc(res.hint ?? '')}</span>
          ${!ok && res.deployed?.sha ? `<span class="muted"> · 线上版本 ${esc(String(res.deployed.sha).slice(0, 7))}</span>` : ''}`;
      }
      if (pending && !pending.retry && tries < 23) timer = setTimeout(() => poll(tries + 1), 15000);
    } catch { /* 忽略 */ }
  };

  // 最近改动（必须给出结果，不能一直“加载中”）
  (async () => {
    const box = document.getElementById('revisions');
    if (!box) return;
    try {
      const res = await api('/revisions');
      const items = res?.items ?? [];
      box.innerHTML = items.length
        ? items.slice(0, 12).map(revisionRow).join('')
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
      const replace = pending?.id;
      const preview = await api('/publish/preview', { method:'POST', body:JSON.stringify({replace}) });
      if (!preview.review || !btn.isConnected) throw new Error('发布状态已更新，请重新核对');
      if (!await reviewChanges(preview.changes)) { if (out) out.textContent='未提交'; return; }
      const r = await api('/publish', { method:'POST', body:JSON.stringify({replace,review:preview.review,confirmOlder:preview.changes.some(c=>c.stale)}) });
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

function deadlineDays(row) {
  return (Date.parse(row.due)-Date.parse(auditDate()))/86400000;
}

function deadlineStatus(row) {
  const days = deadlineDays(row);
  return days < 0 ? '逾期 '+(-days)+' 天' : days === 0 ? '今天到期' : '还有 '+days+' 天';
}

function deadlineBanner() {
  const due = state.deadlines?.filter(r=>!r.closed && deadlineDays(r)<=r.lead);
  const label = !due ? '长期事务读取失败，点击重试' : due.length ?
    '长期事务 '+due.length+' 项提醒 · '+due[0].title+' · '+deadlineStatus(due[0]) : '';
  return label ? `<button class="deadline-banner" data-tab="calendar">${esc(label)} ›</button>` : '';
}

function deadlinePanel() {
  if (!state.deadlines) return '<p role="alert">长期事务读取失败，尚未确认到期情况。<button class="btn" data-cal-retry>重试</button></p>';
  const active = state.deadlines.filter(r=>!r.closed);
  const cancelled = state.deadlines.filter(r=>r.closed===2);
  const history = state.deadlines.flatMap(r=>r.history).sort((a,b)=>b.finished.localeCompare(a.finished));
  return `<section class="card deadlines">
    <div class="row"><strong>长期事务与证照</strong><button class="btn btn--sm" id="deadline-add">新增事务</button></div>
    <p class="muted">日本日期 · 到期前在营业概览提醒，逾期继续显示。</p>
    ${active.length>3?'<details><summary>查看全部 '+active.length+' 项</summary>':''}
    ${active.map(r=>`<article>
      <strong>${esc(r.title)}</strong> · <span class="${deadlineDays(r)<=r.lead?'due-now':''}">${deadlineStatus(r)}</span>
      <p>${esc(r.due)} 到期 · 提前 ${r.lead} 天提醒 · ${r.months?'每 '+r.months+' 个月':'手动指定日期'}</p>
      ${r.note?'<p>'+esc(r.note)+'</p>':''}
      <button class="btn ghost btn--sm" data-plan-edit="${esc(r.id)}">编辑</button>
      <button class="btn btn--sm" data-plan-done="${esc(r.id)}">登记完成</button>
    </article>`).join('') || '<p>暂无未完成的长期事务</p>'}
    ${active.length>3?'</details>':''}
    <details><summary>完成记录（${history.length}）</summary>
    ${history.map(h=>`<article><strong>${esc(h.title)}</strong> · ${esc(h.finished)} 完成
      <p>原定 ${esc(h.due)} · ${h.next?'下次 '+esc(h.next):'已结束'}</p>
      <p>${esc(h.note)}</p><p>${esc(h.proof)}</p></article>`).join('')}</details>
    ${cancelled.length ? `<details><summary>已取消（${cancelled.length}）</summary>
      ${cancelled.map(r=>`<p>${esc(r.title)} · 原定 ${esc(r.due)}</p>`).join('')}</details>` : ''}
    <dialog id="plan-dialog"></dialog></section>`;
}

function nextDeadline(row) {
  if (!row.months) return '';
  const date = new Date(row.due);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth()+row.months);
  const last = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  date.setUTCDate(Math.min(day,last));
  return date.toISOString().slice(0,10);
}

function openPlan(row={}, finish=false) {
  const dialog = document.querySelector('#plan-dialog');
  dialog.innerHTML = `<form>
    <h2 class="h2">${finish?'登记完成 · '+esc(row.title):row.id?'编辑长期事务':'新增长期事务'}</h2>
    ${finish?`
      <label>实际完成日<input class="input" required type="date" name="finished" max="${auditDate()}" value="${auditDate()}"></label>
      <label>结果与凭证存放位置<textarea class="input" name="proof" maxlength="500"></textarea></label>
      <label>下次到期日（请核对）<input class="input" type="date" name="next" required value="${nextDeadline(row)}"></label>
      <label><input type="checkbox" name="close"> 本次完成后结束，不再提醒</label>`:`
      <label>事务名称<input class="input" required name="title" maxlength="100" value="${esc(row.title)}"></label>
      <label>到期日<input class="input" required type="date" name="due" value="${esc(row.due)}"></label>
      <label>提前多少天提醒<input class="input" required type="number" name="lead" min="0" max="365" value="${row.lead??30}"></label>
      <label>间隔月数（0 为手动指定）<input class="input" required type="number" min="0" max="120" name="months" value="${row.months??0}"></label>
      <small>证照和检查请按文件填日期。内部工作可填 3 表示每季度，按原到期日推算，完成时再确认。</small>
      <label>联系人、电话或备注<textarea class="input" maxlength="500" name="note">${esc(row.note)}</textarea></label>`}
    <p role="alert"></p><button class="btn" type="submit">保存</button>
    <button class="btn ghost" type="button">返回</button>
    ${row.id&&!finish?'<button type="button" id="plan-cancel" class="btn ghost">取消事务</button>':''}</form>`;
  const form = dialog.querySelector('form');
  if (finish) form.elements.close.onchange = e=>form.elements.next.disabled=e.target.checked;
  form.querySelector('[type=button]').onclick=()=>dialog.close();
  form.querySelector('#plan-cancel')?.addEventListener('click',()=>{
    if (confirm('取消这项事务并停止提醒？以往完成记录会保留。')) save({action:'cancel',version:row.version});
  });
  form.onsubmit = async e=>{
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const body = finish ? {...data,action:'finish',close:!!data.close,version:row.version} :
      {...data,lead:Number(data.lead),months:Number(data.months),version:row.version};
    save(body);
  };
  async function save(body) {
    const buttons = form.querySelectorAll('button');
    buttons.forEach(b=>b.disabled=true);
    dialog.oncancel=e=>e.preventDefault();
    try {
      await api('/deadlines'+(row.id?'/'+encodeURIComponent(row.id):''),{
        method:row.id&&!body.action?'PATCH':'POST',body:JSON.stringify(body)
      });
      if (!dialog.isConnected) return;
      dialog.close();
      state.calLoaded = false;
      render();
    } catch(error) {
      form.querySelector('[role=alert]').textContent=error.message;
      buttons.forEach(b=>b.disabled=false);
      dialog.oncancel=null;
    }
  }
  dialog.oncancel=null;
  dialog.showModal();
}

function renderCalendar() {
  const cursor = state.calCursor ?? (state.calCursor = new Date(auditDate()+'T12:00:00'));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  if (state.calLoaded !== year) return '<p>正在读取日历和长期事务…</p>';
  const map = calendarMap(state.events ?? [], year, month);
  const dueDates = new Set((state.deadlines??[]).filter(r=>!r.closed).map(r=>r.due));
  const cells = monthGrid(year, month);
  const today = auditDate();

  return (
    deadlinePanel() +
    (state.events ? '' : '<p role="alert">普通日程读取失败<button class="btn" data-cal-retry>重试</button></p>') +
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
        '<div class="cal__date' + (key === today ? ' is-today' : '') + '">' + d.getDate() + (dueDates.has(key)?'<span class="due-now" title="长期事务到期"> ●</span>':'') + '</div>' +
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
  document.querySelectorAll('[data-cal-retry]').forEach(btn=>btn.onclick=()=>{state.calLoaded=false;render();});
  document.querySelector('#deadline-add')?.addEventListener('click',()=>openPlan());
  document.querySelectorAll('[data-plan-edit],[data-plan-done]').forEach(btn=>{
    btn.onclick=()=>openPlan(state.deadlines.find(r=>r.id===(btn.dataset.planEdit||btn.dataset.planDone)),!!btn.dataset.planDone);
  });
  const cursor = () => (state.calCursor ?? (state.calCursor = new Date(auditDate()+'T12:00:00')));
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
  const reload = async () => {
    if (state.tab !== 'calendar') return;
    state.calLoaded=false;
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
    state.calCursor = new Date(auditDate()+'T12:00:00');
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
      box.dataset.key=crypto.randomUUID();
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
    payload.key=box.dataset.key;
    payload.base=state.events?.find(ev=>ev.id===box.dataset.id);
    const saveBtn=document.getElementById('ev-save');
    saveBtn.disabled=true;
    try {
      if (box.dataset.id) await api('/events/' + box.dataset.id, { method: 'PATCH', body: JSON.stringify(payload) });
      else await api('/events', { method: 'POST', body: JSON.stringify(payload) });
      toast('已保存');
      box.style.display = 'none';
      if (box.isConnected) await reload();
    } catch (error) {
      toast(error.message);
    } finally {saveBtn.disabled=false;}
  });

  document.getElementById('ev-del')?.addEventListener('click', async () => {
    const box = document.getElementById('cal-editor');
    if (!box.dataset.id) return;
    try {
      if (!confirm('删除这条日程及其重复安排？')) return;
      const base=state.events?.find(ev=>ev.id===box.dataset.id);
      await api('/events/' + box.dataset.id, { method: 'DELETE', body:JSON.stringify({base}) });
      toast('已删除');
      box.style.display = 'none';
      if (box.isConnected) await reload();
    } catch (error) {
      toast(error.message);
    }
  });

  const year = cursor().getFullYear();
  if (state.calLoaded !== year) {
    const user = state.user;
    const seq = state.calSeq = (state.calSeq || 0)+1;
    Promise.all([
      api('/events?from='+year+'-01-01&to='+year+'-12-31').then(r=>r.items.filter(e=>e.start_date)).catch(()=>null),
      api('/deadlines').then(r=>r.items).catch(()=>null)
    ]).then(([events,deadlines])=>{
      if (state.user!==user || state.tab!=='calendar' || state.calSeq!==seq) return;
      state.events=events;
      state.deadlines=deadlines;
      state.calLoaded=year;
      render();
    });
  }
}


function hasCopyEdits() {
  return [...app.querySelectorAll('[data-i18n-key]')].some(el=>el.value!==state.i18n?.data?.[el.dataset.i18nKey]);
}

function bindI18n() {
  const langSel=document.getElementById('i18n-lang');
  if (!langSel) return;
  const q=document.getElementById('i18n-q');
  const save=document.getElementById('save-i18n');
  const inputs=[...app.querySelectorAll('[data-i18n-key]')];
  const current=state.i18n;
  const dirty=()=>inputs.filter(el=>el.value!==current.data[el.dataset.i18nKey]);
  const load=async lang=>{
    state.lang=lang;
    state.i18n=null;
    state.i18nError=false;
    const seq=state.langSeq=(state.langSeq||0)+1;
    const user=state.user;
    render();
    const res=await api('/i18n/'+lang).catch(()=>null);
    if (state.tab!=='i18n'||state.user!==user||seq!==state.langSeq) return;
    if (res?.lang===lang && res.data && Object.keys(res.data).length) state.i18n={lang,data:res.data};
    else state.i18nError=true;
    render();
  };
  langSel.onchange=()=>{
    if (dirty().length && !confirm('当前语言有未保存的修改，切换后会放弃。继续？')) {
      langSel.value=state.lang;
      return;
    }
    state.i18nQuery='';
    load(langSel.value);
  };
  document.getElementById('i18n-retry')?.addEventListener('click',()=>load(state.lang));
  if (state.i18nStart) {state.i18nStart=false; load(state.lang); return;}
  if (!current) return;
  q.oninput=()=>{
    state.i18nQuery=q.value;
    const needle=q.value.trim().toLowerCase();
    for (const el of inputs) el.closest('.field').hidden=![el.dataset.i18nKey,el.value].some(v=>v.toLowerCase().includes(needle));
  };
  q.oninput();
  save.onclick=async()=>{
    const changes=Object.fromEntries(dirty().map(el=>[el.dataset.i18nKey,el.value]));
    if (!Object.keys(changes).length) return toast('没有改动');
    const base=Object.fromEntries(Object.keys(changes).map(k=>[k,current.data[k]]));
    const lang=current.lang;
    save.dataset.busy='1';
    const controls=[langSel,save,...inputs];
    controls.forEach(el=>el.disabled=true);
    try {
      const result=await api('/i18n/'+lang,{method:'PATCH',body:JSON.stringify({lang,base,changes})});
      if (!save.isConnected) return;
      state.i18n={lang,data:result.data};
      render();
      toast('文案已保存，核对发布后顾客才能看到');
    } catch (error) {toast(error.message);}
    finally {controls.forEach(el=>el.disabled=false);delete save.dataset.busy;}
  };
}
