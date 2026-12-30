const levels = {low:'快完了/已用完',watch:'需注意',ok:'还很足'};
const rank = ['核心','常用','低频'];
const category = i=>i.card.category || (i.kind==='supply'?'耗材':'其他');
const task = i=>i.card.action==='custom'?i.card.custom.split('{物品}').join(i.name):(i.card.action==='make'?'制作':'购买')+i.name;
const priority = i=>i.card.priority??1;
const sortOrder = {watch:0,low:1,unknown:2,ok:3};
const norm = value=>value.normalize('NFKC').toLowerCase().replace(/\s/g,'');
const selectOptions = (list,esc)=>list.map(s=>'<option value="'+esc(s)+'">'+esc(s)+'</option>').join('');

export async function mount(root,{api,esc,toast},query='',view='all',group='') {
  root.innerHTML='<p>正在读取物资…</p>';
  const save=body=>api('/inventory',{method:'POST',body:JSON.stringify(body)});
  let data;
  try {
    data=await api('/inventory');
    if (!Array.isArray(data.items)) throw Error();
  } catch {
    root.innerHTML='<p role="alert">物资暂时无法读取</p><button class="btn">重试</button>';
    root.querySelector('button').onclick=()=>mount(root,{api,esc,toast},query,view,group);
    return;
  }
  if (!root.isConnected) return;
  const {items,locations}=data;
  const places=i=>locations.filter(p=>i.card.spots.includes(p.id)||i.at[p.id]).map(p=>p.name);
  const visible=()=>items.filter(i=>!i.card.hidden);
  const categories=[...new Set(visible().map(category))];
  const choices=[...new Set([...categories,'酒水','饮料','点心','甜点','调味料','原料','耗材','其他'])];
  const busy=new Set();
  const find=s=>root.querySelector(s);
  root.innerHTML=`<section class="card">
    <div class="row"><strong>物资检查</strong><button class="btn ghost btn--sm" data-reload>刷新</button></div>
    <input class="input" type="search" placeholder="搜物品、品类或柜位" value="${esc(query)}">
    <select class="select" aria-label="品类" data-category><option value="">全部品类</option>${selectOptions(categories,esc)}</select>
    <div class="stock-tabs">
      <button data-view="all">全部</button><button data-view="watch"></button><button data-view="low"></button>
    </div>
    <div class="row"><button class="btn ghost btn--sm" data-item>＋ 物品</button>
    <button class="btn ghost btn--sm" data-place>＋ 位置</button>
    <button class="btn ghost btn--sm" data-copy>复制待办</button></div>
    <p class="muted">点“快完了/已用完”生成待办。核心优先，同级先看需注意。</p>
    <div id="stock-list"></div>
    <details id="removed"><summary>已移除物品</summary><div></div></details>
    <dialog></dialog></section>`;
  const dialog=find('dialog');
  const search=find('[type=search]');
  const picker=find('[data-category]');
  picker.value=categories.includes(group)?group:'';
  const reload=()=>mount(root,{api,esc,toast},search.value,view,picker.value);
  find('[data-reload]').onclick=reload;
  const filtered=()=>visible().filter(i=>(!picker.value||category(i)===picker.value) &&
    [i.name,i.card.hint,category(i),...places(i)].some(n=>norm(n||'').includes(norm(search.value))));
  function counts() {
    const all=filtered();
    for (const [key,label] of [['all','全部'],['watch','需注意'],['low','待处理']]) {
      const btn=find('[data-view='+key+']');
      btn.textContent=label+' '+all.filter(i=>key==='all'||i.mark===key).length;
      btn.setAttribute('aria-pressed',String(view===key));
    }
    find('[data-copy]').hidden=view!=='low'||!all.some(i=>i.mark==='low');
  }
  const note=i=>i.card.buy?'按'+i.card.buy+'买'+(i.card.pack?' · 每'+i.card.buy+' '+i.card.pack+i.unit:''):'';
  function draw(row,i) {
    row.innerHTML=`<div class="row"><strong>${esc(i.name)}</strong><small class="level-${priority(i)}">${rank[priority(i)]} · ${esc(category(i))}</small>
      <button data-edit>设置</button></div>
      <p class="stock-where">${esc([...places(i),i.card.hint].filter(Boolean).join(' · '))}</p>
      <p class="stock-task">${i.mark==='low'?'已列入待办 · ':''}${esc(i.pendingTitle||task(i))}${note(i)?' · '+esc(note(i)):''}</p>
      <div class="stock-actions">${Object.entries(levels).map(([key,label])=>`<button data-mark="${key}" aria-pressed="${i.mark===key}">${label}</button>`).join('')}</div>`;
    row.querySelector('[data-edit]').onclick=()=>open(i);
    row.querySelectorAll('[data-mark]').forEach(btn=>btn.onclick=()=>change(i,btn.dataset.mark));
    if (busy.has(i.id)) row.querySelectorAll('button').forEach(b=>b.disabled=true);
  }
  function list() {
    counts();
    const rows=filtered().filter(i=>view==='all'||i.mark===view).sort((a,b)=>
      priority(a)-priority(b)||sortOrder[a.mark]-sortOrder[b.mark]||category(a).localeCompare(category(b),'zh'));
    const box=find('#stock-list');
    box.innerHTML=rows.length?'':'<p>当前没有匹配的物品</p>';
    for (const i of rows) {
      const row=document.createElement('article');
      row.dataset.id=i.id;
      box.append(row);
      draw(row,i);
    }
    const removed=items.filter(i=>i.card.hidden);
    find('#removed').hidden=!removed.length;
    find('#removed div').innerHTML=removed.map(i=>`<p>${esc(i.name)} <button class="btn ghost btn--sm" data-restore="${esc(i.id)}">恢复</button></p>`).join('');
    root.querySelectorAll('[data-restore]').forEach(btn=>btn.onclick=()=>change(removed.find(i=>i.id===btn.dataset.restore),'restore'));
  }
  async function change(i,mark) {
    if (i.mark===mark||busy.has(i.id)) return;
    if (i.mark==='low' && mark==='watch' && !confirm('撤销这条待办，改为需注意？')) return;
    if (i.mark==='low' && mark==='ok' && !confirm('同时将关联待办标为完成？')) return;
    busy.add(i.id);
    const row=()=>[...root.querySelectorAll('article')].find(r=>r.dataset.id===i.id);
    if (row()) draw(row(),i);
    try {
      const result=await save({op:'mark',item:i.id,rev:i.rev,mark});
      if (!dialog.isConnected) return;
      if (mark==='hide'||mark==='restore') { dialog.close();await reload();return; }
      i.mark=mark;i.rev=result.rev;i.pendingTitle=result.task;
      toast(result.task?'已加入待办 · '+result.task:i.name+' · '+levels[mark]);
    } catch(e) {toast(e.message);}
    finally {
      busy.delete(i.id);
      if (dialog.isConnected) {
        if (view!=='all') list();
        else { counts();if (row()) draw(row(),i); }
      }
    }
  }
  search.oninput=list;
  picker.onchange=list;
  root.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>{view=btn.dataset.view;list();});
  find('[data-copy]').onclick=async()=>{
    const text=filtered().filter(i=>i.mark==='low').sort((a,b)=>priority(a)-priority(b))
      .map(i=>[i.pendingTitle||task(i),note(i)].filter(Boolean).join(' · ')).join('\n');
    try {await navigator.clipboard.writeText(text);toast('已复制当前待处理清单');}
    catch {window.prompt('复制待办',text);}
  };
  find('[data-place]').onclick=()=>open(null,true);
  find('[data-item]').onclick=()=>open();
  list();
  function open(i,location=false) {
    const c=i?.card;
    dialog.innerHTML=`<form>
      <strong>${location?'新增位置':i?esc(i.name):'新增物品'}</strong>
      ${location?'<label>位置名称<input class="input" name="name" required maxlength="60"></label>':`
      ${i?'':'<label>物品名称（同类同设置可每行一种，最多 20 行）<textarea class="input" name="name" required rows="2"></textarea></label>'}
      <label>品类（可自填）<input list="stock-types" class="input" name="category" required maxlength="30" value="${esc(i?category(i):picker.value)}"></label>
      <datalist id="stock-types">${selectOptions(choices,esc)}</datalist>
      <label>重要程度<select name="priority" class="select">${rank.map((r,k)=>`<option value="${k}">${r}</option>`).join('')}</select></label>
      <label>生成待办<select name="action" class="select"><option value="buy">购买</option><option value="make">制作</option><option value="custom">自定义</option></select></label>
      <label data-custom>待办内容（可用 {物品} 代入名称）<input class="input" name="custom" maxlength="120" value="${esc(c?.custom)}"></label>
      ${i?'':'<small>默认制作点心、甜点和豆瓣酱，其余采购。可手动指定。</small>'}
      <label>常放位置（可多选）</label>
      <div class="stock-spots">${locations.map(p=>`<label><input type="checkbox" name="spots" value="${esc(p.id)}" ${c?.spots.includes(p.id)?'checked':''}> ${esc(p.name)}</label>`).join('')}</div>
      <label>找物提示 / 别名<input class="input" name="hint" value="${esc(c?.hint)}" maxlength="120"></label>
      <details><summary>采购包装（选填）</summary>
      <label>日常单位<input class="input" name="unit" value="${esc(i?.unit)}" maxlength="10" placeholder="卷"></label>
      <label>采购单位<input class="input" name="buy" value="${esc(c?.buy)}" maxlength="12" placeholder="包"></label>
      <label>每包规格<input class="input" type="number" name="pack" min="0.001" step="0.001" value="${c?.pack||''}"></label></details>`}
      <p role="alert"></p><button type="submit" class="btn">保存</button> <button type="button" class="btn ghost">返回</button>
      ${i?'<button type="button" class="btn ghost" data-hide>移除物品</button>':''}
    </form>`;
    const form=dialog.querySelector('form'), f=form.elements;
    if (!location) {
      f.priority.value=String(i?priority(i):1);
      let manual=!!i;
      const custom=()=>{
        find('[data-custom]').hidden=f.action.value!=='custom';
        f.custom.required=f.action.value==='custom';
      };
      const suggest=()=>{
        if (!manual) f.action.value=['点心','甜点','甜品'].includes(f.category.value.trim())||
          f.name.value.trim()==='豆瓣酱'?'make':'buy';
        custom();
      };
      f.action.value=c?.action||'buy';
      f.action.onchange=()=>{manual=true;f.action.dataset.manual='1';custom();};
      f.category.oninput=suggest;
      if (!i) f.name.oninput=suggest;
      if (i && c.mode==='count') f.unit.readOnly=true;
      suggest();
    }
    form.querySelector('[type=button]').onclick=()=>dialog.close();
    find('[data-hide]')?.addEventListener('click',()=>{
      if (i.mark==='low') {form.querySelector('[role=alert]').textContent='先处理或撤销关联待办，再移除。';return;}
      if (confirm('移除“'+i.name+'”？可在列表底部恢复。')) change(i,'hide');
    });
    form.onsubmit=async e=>{
      e.preventDefault();
      const fields=new FormData(form);
      const names=String(fields.get('name')||'').split(/\r?\n/).filter(n=>n.trim());
      if (names.length>1 && !confirm('用相同设置登记 '+names.length+' 行，同名跳过。确认？')) return;
      const body=location?{op:'location',name:fields.get('name')}:
        {...Object.fromEntries(fields),op:'card',item:i?.id,rev:i?.rev,mode:c?.mode||'simple',
          kind:i?.kind||(f.category.value.trim()==='耗材'?'supply':'ingredient'),unit:f.unit.value.trim()||'件',
          autoAction:!i&&!f.action.dataset.manual,priority:Number(f.priority.value),spots:fields.getAll('spots'),threshold:i?.threshold||0,pack:Number(f.pack.value)};
      const buttons=form.querySelectorAll('button');
      buttons.forEach(b=>b.disabled=true);
      dialog.oncancel=e=>e.preventDefault();
      try {
        const result=await save(body);
        if (!dialog.isConnected) return;
        dialog.close();
        await mount(root,{api,esc,toast},i?search.value:'',i?view:'all',i?picker.value:'');
        toast(result.added?'已登记 '+result.added+' 种，跳过 '+result.skipped.length+' 种':'已保存');
      } catch(e) {
        form.querySelector('[role=alert]').textContent=e.message;
        buttons.forEach(b=>b.disabled=false);
      } finally {dialog.oncancel=null;}
    };
    dialog.showModal();
  }
}
