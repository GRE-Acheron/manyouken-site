import {points,delta} from './points.js';
import {canTap,tap} from './nfc.js';
import {enableWallet,savedLink} from './wallet.js';
import {langs} from './lang.js';
const root=document.querySelector('#app');
const $=s=>document.querySelector(s);
const params=new URLSearchParams(location.hash.slice(1));
if(params.has('ticket')){
  const key=params.get('ticket');
  history.replaceState(null,'','/');
  sessionStorage.removeItem('counter');
  try{
    const r=await fetch('/ticket',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});
    if(!r.ok)throw Error();
    const result=await r.json();
    if(!/^[a-f0-9]{64}$/.test(result.token))throw Error();
    sessionStorage.counter=result.token;
    sessionStorage.fromAdmin='yes';
  }catch{
    root.textContent='入口已过期或连接中断，请回到后台「更多」重新打开会员收银。';
    throw Error('Trial unavailable');
  }
}
let role=params.has('staff');
if(role){
  sessionStorage.removeItem('fromAdmin');
  sessionStorage.setItem('counter',params.get('staff'));
  history.replaceState(null,'','/');
}
const staff=!location.hash&&sessionStorage.getItem('counter');
let language=localStorage.lang||navigator.language;
if (!langs[language]) language=langs[language.split('-')[0]]?language.split('-')[0]:'ja';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=id=>String(id).padStart(6,'0');
const yen=n=>'¥'+n.toLocaleString('ja-JP');
const stamp=t=>new Date(t).toLocaleDateString(staff?'zh-CN':language,{timeZone:'Asia/Tokyo'});
const event=(type,L)=>L[{'earn':5,'gift':6,'use':7,'adjust':8,'undo':9}[type]];
const money=(label,name,value='',min=0)=>`<label>${label}<input id="${name}" name="${name}" type="number" min="${min}" max="9999999" required inputmode="numeric" value="${value}"></label>`;
const field=(label,name,value='',extra='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`;
const profile=(a={})=>field('称呼','name',a.name,'maxlength="64" required')+field('读音（选填）','kana',a.kana,'maxlength="64"');
const notes=(a={})=>field('联系方式（客人自愿提供时填写）','contact',a.contact,'maxlength="120"')+field('店内备注','note',a.note,'maxlength="300"');
const gift=field('赠点（不计消费）','gift',0,'inputmode="decimal" min="0" step="0.1" type="number"');
const button=label=>`<button class="primary wide">${label}</button>`;
let seq=0;
let pending=false;
let current;
let noticeTimer;
function msg(text){
  clearTimeout(noticeTimer);$('#msg').textContent=text;
  noticeTimer=setTimeout(()=>$('#msg').textContent='',4200);
}
async function post(url,data){
  const body=JSON.stringify(data);
  const headers={'Content-Type':'application/json',...(staff?{Authorization:'Bearer '+staff}:{})};
  // Only retry reads and writes carrying the same ledger request ID.
  for(let attempt=0; ;attempt++){
    let resp,result;
    try{
      resp=await fetch('/'+url,{method:'POST',headers,body,signal:AbortSignal.timeout(12000)});
      if(resp.status>=500||resp.status===404)throw Error();
      result=await resp.json();
    }catch{
      if(!attempt&&(url!=='claim'||data.proof)&&(url!=='save'||data.request)){
        await new Promise(resolve=>setTimeout(resolve,500));
        continue;
      }
      throw Error(url==='save'?'保存结果未确认，请保持原内容重试，勿重新开单':'连接中断，请刷新重试');
    }
    if(!resp.ok){
      const error=new Error(result.error||'请重试');
      error.status=resp.status;
      error.uncertain=Boolean(attempt);
      throw error;
    }
    return result;
  }
}
function card(a,L){
  return `<article class="card"><img src="/mark.png" alt=""><small>MANYOKEN<span>${esc(L[1])}</span></small><div><strong>${esc(a.name)}</strong><small>No. ${num(a.id)}</small></div></article>`;
}
function historyList(rows,L){
  return rows.map(x=>`<div class="line"><span>${event(x.kind,L)}<br><small>${stamp(x.at)}${staff?' · #'+x.id+' '+esc(x.memo):''}</small></span><b>${x.units>0?'+':''}${delta(x.units)} pt</b></div>`).join('')||`<p>${L[14]}</p>`;
}
function header(){
  return '<header><div><div class="brand">万葉軒</div><div class="cap">MEMBERS　/　收银模拟</div></div><button id="home">返回待机</button></header>';
}
function draw(html){
  seq++;root.innerHTML=header()+html;
  $('#home').onclick=home;
  window.scrollTo(0,0);
}
async function home(){
  current=null;
  draw(`<p class="sub">仅限本机演练 · 使用虚构资料</p><h1>会员收银</h1><button id="endTrial">${sessionStorage.fromAdmin?'退出试用并返回后台':'退出试用'}</button>
    <form class="box" id="search"><button id="camera" class="wide primary" type="button">扫描会员码</button>${canTap()?'<button id="tapCard" class="wide" type="button">读取 NFC 卡</button>':''}<label for="scan">会员码、卡号、会员编号或称呼</label>
      <div class="row"><input id="scan" autocomplete="off" maxlength="120" placeholder="扫码或输入"><button class="primary">查找</button></div></form>
    <div class="grid"><section class="box"><h2 id="heading">最近开卡</h2><div id="results"></div></section>
    <section><div class="box"><div class="cap">WELCOME</div><h2>初次来店</h2><p class="sub">只需称呼和初次消费金额。电子卡免费。</p><button id="create" class="primary wide">新建会员</button></div>
    <details><summary>本机试用方法</summary><p>先新建一位虚构会员。点击「模拟顾客领取」，在新标签页领取电子卡。回到收银台，可按编号或称呼找到会员。</p><p>实体卡绑定和查卡均可扫描卡背二维码。没有样卡时可用模拟卡号 TEST-001。卡费由现有收银系统处理。</p><p>试用资料保存在本机，关闭服务后无法查卡。二维码仅供本机测试。</p></details></section></div>`);
  $('#create').onclick=openForm;
  $('#search').onsubmit=e=>{e.preventDefault();find($('#scan').value.trim())};
  if($('#tapCard'))$('#tapCard').onclick=()=>tap({accept:code=>find(code)});
  $('#camera').onclick=async e=>{
    const button=e.currentTarget;
    button.disabled=true;
    try{
      const {scanCard}=await import('./scanner.js');
      if(button.isConnected)scanCard(code=>{ $('#scan').value=code;find(code) });
    }catch{msg('未能打开扫码，请按编号查找')}
    finally{button.disabled=false}
  };
  if(matchMedia('(pointer:fine)').matches)$('#scan').focus();
  await find('');
}
async function find(q){
  const n=++seq;
  $('#heading').textContent='查找中…';
  $('#results').replaceChildren();
  try{
    if(/^(MYK-[a-f0-9]{24}|WYX-T1-[A-F0-9]{32})$/.test(q)){
      const member=await post('lookup',{code:q});
      if(n!==seq)return;
      if(member)return show(member);
      $('#heading').textContent='未找到匹配的会员，请核对卡片是否已补发或挂失';
      return;
    }
    const list=await post('find',{q});
    if(n!==seq)return;
    if(q && list.length===1 && (/^\d+$/.test(q)||q.startsWith('MYK-')||list[0].uid===q.toUpperCase()))return load(list[0].id);
    $('#heading').textContent=q?'查询结果':'最近开卡';
    $('#results').innerHTML=list.map(a=>`<button class="list" data-id="${a.id}"><span>${esc(a.name)} <small>${esc(a.kana)}</small><br><small>No. ${num(a.id)}</small></span><b>${points(a.balance)} pt</b></button>`).join('')||
      '<p class="sub">'+(q?'未找到匹配的会员':'暂无试用会员')+'</p>';
    document.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>load(+el.dataset.id));
  }catch(e){if(n===seq){$('#heading').textContent='查询未完成';msg(e.message)}}
}
async function load(id,notice=''){
  const n=++seq;
  try{const a=await post('member',{id});if(seq===n)show(a,notice);}catch(e){if(seq===n){if($('#heading'))$('#heading').textContent='读取未完成，请重试';msg(e.message)}}
}
function openForm(){
  draw(`<section class="guest"><h1>新建会员</h1><form class="box" data-op="open">${profile()}${money('初次消费（日元，可为 0）','paid',0)}
    <details><summary>开卡赠点与备注</summary>${gift}${notes()}</details>${button('确认开卡')}</form></section>`);
  $('[name=name]').focus();
}
function show(a,receipt=''){
  current=a;
  const kind=a.kind==='edition'?'典藏卡 · '+esc(a.serial):'常规卡';
  const last=a.history.find(x=>x.id===a.undo);
  draw(`<div class="row"><div><small>No. ${num(a.id)}　${esc(a.kana)}</small><h1 class="memberName">${esc(a.name)}</h1></div><div><div class="number">${points(a.balance)} pt</div><small>可用积分</small></div></div>
    ${receipt?`<div class="hint receipt" role="status">${esc(receipt)}</div>`:''}
    <div class="grid"><section><div class="box">
    <form data-op="earn">${money('本次实付金额（日元）','amount','',1)}<div class="preview" id="preview"></div>${button('确认积分')}</form>
    <form data-op="use">${money('兑换数量 · 每份 7 点','qty',1,1)}<div class="preview" id="cost"></div>${button('确认兑换')}</form></div>
    <details><summary>撤回与调点</summary>
    ${last?`<form data-op="undo"><p>上一笔 · #${last.id} ${event(last.kind,langs['zh-CN'])} ${delta(last.units)} pt</p><button class="warn wide">撤回这笔记录</button></form>`:''}
    <form data-op="adjust">${field('调整点数（扣除请输入负数）','units','','type="number" step="0.1" required')}${field('调整原因','memo','','required maxlength="160"')}${button('记录调整')}</form></details></section>
    <section>
    ${a.claim?`<div class="box center"><h2>领取电子卡</h2><img class="qr" src="${a.qr}" alt="领卡二维码"><p class="sub">一次有效 · 10 分钟内领取 · 仅限本机</p><a class="btn" target="_blank" rel="noopener" href="/#claim=${a.claim}">模拟顾客领取</a><button id="refresh">刷新</button></div>`:''}
    <div class="box"><h2>店内记录</h2><div class="line"><span>累计消费</span><b>${yen(a.spent)}</b></div><div class="line"><span>消费次数</span><b>${a.visits}</b></div><div class="line"><span>电子卡</span>${a.linked?'已领取':'未领取'}</div>
    <div class="line"><span>${a.uid?kind:'实体卡'}</span><span>${esc(a.uid?.startsWith('WYX-')?'卡号末尾 · '+a.uid.slice(-6):a.uid)||'未绑定'}</span></div>
    ${a.note?`<p>${esc(a.note)}</p>`:''}</div>
    <details><summary>领卡、补卡与挂失</summary>
    <form data-op="reissue"><button class="wide">重新生成领卡码</button><p class="sub">旧电子卡立即失效，积分保留。</p></form>
    <form data-op="bind"><label>实体卡<select name="kind"><option value="standard">常规卡 · 暂定 300 日元</option><option value="edition">典藏卡 · 赠予</option></select></label>
    ${field('典藏编号','serial','','maxlength="24"')}
    <button class="wide" id="scanPlastic" type="button">扫描实体卡背面</button><p id="plasticNote" class="sub" role="status"></p>
    ${canTap()?'<div class="tap-actions"><button type="button" id="writeTag">写空白试用卡</button><button type="button" id="readTag">读已写入卡</button></div><p id="tagNote" class="sub" role="status">仅使用空白测试卡。写入后请再读一次核对。</p>':''}
    ${field('模拟实体卡号','uid','','maxlength="48" placeholder="例：TEST-001"')}
    ${gift}${button('绑定实体卡')}</form>
    ${a.uid?'<form data-op="loss"><button class="warn wide">挂失当前实体卡</button></form>':''}</details>
    <details><summary>会员资料</summary><form data-op="profile">${profile(a)}${notes(a)}${button('保存资料')}</form></details>
    <details><summary>最近 30 笔记录</summary>${historyList(a.history,langs['zh-CN'])}</details>
    </section></div><button class="wide" id="reload">刷新会员资料</button>`);
  const bind=$('[data-op=bind]'),{kind:choice,serial,uid}=bind.elements;
  const updateKind=()=>{
    serial.required=choice.value==='edition';
    serial.disabled=!serial.required;
    serial.parentElement.hidden=!serial.required;
  };
  choice.onchange=updateKind;updateKind();
  const resetCard=()=>{
    delete bind.card;
    uid.value='';
    uid.parentElement.hidden=canTap();
    $('#plasticNote').textContent='';
    if($('#tagNote'))$('#tagNote').textContent='';
  };
  $('#scanPlastic').onclick=async e=>{
    if(!serial.reportValidity())return;
    resetCard();
    const button=e.currentTarget;
    button.disabled=true;
    try{
      const {scanCard}=await import('./scanner.js');
      if(button.isConnected)scanCard(code=>{
        bind.card=code;
        uid.parentElement.hidden=true;
        $('#plasticNote').textContent='已扫描 · 卡号末尾 '+code.slice(-6)+'，请核对后绑定。';
      },true);
    }catch{msg('未能打开扫码，请重试')}
    finally{button.disabled=false}
  };
  if(canTap()){
    uid.parentElement.hidden=true;
    const collect=write=>{
      if(!serial.reportValidity())return;
      if(write&&!confirm('只使用空白试用卡。写入的编号仅限试用，不能用于正式卡。继续？'))return;
      resetCard();
      $('#tagNote').textContent='尚未读取卡片。可重新读卡。';
      tap({write,accept:code=>{
        bind.card=code;
        $('#tagNote').textContent='已读试用卡 · '+code.slice(-6)+'，请核对会员后确认绑定。';
      }});
    };
    $('#readTag').onclick=()=>collect(false);
    $('#writeTag').onclick=()=>collect(true);
  }
  $('#reload').onclick=()=>load(a.id);
  if($('#refresh'))$('#refresh').onclick=()=>load(a.id);
  const preview=()=>{
    const paid=+$('#amount').value,used=+$('#qty').value*7000;
    $('#preview').textContent=paid>0?'本次 +'+delta(paid)+' pt　入账后 '+points(a.balance+paid)+' pt':'';
    $('#cost').textContent=used>a.balance?'积分不足':'扣除 '+points(used)+' pt　剩余 '+points(a.balance-used)+' pt';
    $('[data-op=use] button').disabled=used>a.balance||used<=0;
  };
  $('#amount').oninput=$('#qty').oninput=preview;
  preview();
  if(!a.claim&&!receipt&&matchMedia('(pointer:fine)').matches)$('#amount').focus({preventScroll:true});
}
const receiptPrefix='manyoken.pending.';
function reconcile(request,form){
  const dialog=document.createElement('dialog');
  dialog.className='scanner';
  dialog.innerHTML='<h2>上一笔结果未确认</h2><p role="status">请联网核对，勿重复开卡或记账。核对不会补记金额。</p><button class="primary wide">核对结果</button>';
  dialog.oncancel=e=>e.preventDefault();
  document.body.append(dialog);
  const status=dialog.querySelector('p'),btn=dialog.querySelector('button');
  btn.onclick=async()=>{
    btn.disabled=true;
    try{
      const result=await post('resolve',{request});
      const label={open:'开卡',earn:'消费',use:'兑换',undo:'撤回',loss:'挂失',bind:'绑卡',reissue:'补卡',adjust:'调点',profile:'修改资料'};
      const amount=result.paid?' '+yen(result.paid):result.qty?' '+result.qty+' 份':result.units?' '+delta(result.units)+' pt':'';
      dialog.querySelector('h2').textContent=result.committed?'已保存，请勿重复录入':'未保存';
      status.textContent=result.committed?'会员 '+num(result.id)+' · '+label[result.op]+amount+(result.gift?'，赠 '+points(result.gift)+' pt':''):'这笔操作未入账，迟到的请求也不会生效。请核对后重新提交。';
      btn.textContent=result.committed?'查看会员记录':'返回收银台';
      btn.onclick=async()=>{
        btn.disabled=true;
        let saved;
        try{if(result.committed)saved=await post("member",{id:result.id})}
        catch(error){btn.disabled=false;status.textContent="已保存，请勿重复录入。"+error.message;return}
        localStorage.removeItem(receiptPrefix+request);
        dialog.close();dialog.remove();
        if(form){delete form.request;delete form.lastBody}
        const next=Object.keys(localStorage).find(k=>k.startsWith(receiptPrefix));
        if(next)return reconcile(next.slice(receiptPrefix.length));
        if(result.committed)show(saved,'已核对先前操作，请勿重复录入');
      };
    }catch(error){
      if(error.status===403){
        status.textContent='登录已过期，请重新进入会员收银后核对。';
        btn.textContent='退出并重新登录';
        btn.onclick=()=>{sessionStorage.removeItem('counter');if(sessionStorage.fromAdmin)history.back();else location.replace('/')};
      }else status.textContent='未收到回复。请检查网络，恢复后再点核对。';
    }finally{btn.disabled=false}
  };
  dialog.showModal();
}
const confirmText={undo:'撤回上一笔并保留更正记录？',adjust:'确认手动调点？',loss:'挂失后，旧实体卡不能再使用。继续？',reissue:'原电子卡和旧领卡码将失效。继续？'};
root.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target,op=f.dataset.op;
  if(!op||pending)return;
  const data={op,...Object.fromEntries(new FormData(f))};
  if(current)Object.assign(data,{id:current.id,rev:current.rev});
  if(op==='bind'){
    if(f.card)data.uid=f.card;
    else if(canTap()||!data.uid.trim()||/^WYX-/i.test(data.uid.trim()))return msg(canTap()?'请先扫描或读取实体卡':'请先扫描实体卡或填写模拟卡号');
  }
  if(op==='undo')data.target=current.undo;
  if(op==='earn')data.paid=+data.amount;
  for(const k of ['paid','qty'])if(k in data)data[k]=+data[k];
  for(const k of ['gift','units'])if(k in data)data[k]=Math.round(+data[k]*10)*100;
  const prompt=op==='bind'?
    '为 '+current.name+'（No. '+num(current.id)+'）绑定'+(data.kind==='edition'?'典藏卡 '+data.serial:'常规卡')+
    '，卡号末尾 '+data.uid.slice(-6)+(data.gift?'，赠 '+points(data.gift)+' pt':'')+'？'+(current.uid?'原实体卡将停用。':''):
    op==='use'?'兑换 '+data.qty+' 份，扣除 '+data.qty*7+' pt？':confirmText[op];
  if(prompt&&!confirm(prompt))return;
  if(op==='earn'){
    const last=current.history[0];
    if(last?.kind==='earn'&&last.paid===data.paid&&Date.now()-last.at<120000&&
       !confirm('这位会员刚记过同样的金额 '+yen(data.paid)+'。确认是另一笔消费？'))return;
  }
  const body=JSON.stringify(data);
  if(f.lastBody!==body){f.lastBody=body;f.request=crypto.randomUUID();}
  data.request=f.request;
  try{localStorage.setItem(receiptPrefix+data.request,'1')}
  catch{return msg('无法保存核对编号，请启用浏览器存储后再操作')}
  pending=true;
  const controls=[...root.querySelectorAll('button:enabled,input:enabled,select:enabled')];
  controls.forEach(el=>el.disabled=true);
  try{
    const a=await post('save',data);
    localStorage.removeItem(receiptPrefix+data.request);
    show(a,a.replayed?'这笔操作已经保存，未重复入账':op==='bind'?'实体卡已绑定':op==='loss'?'实体卡已挂失，积分保留':op==='earn'?'已记录 '+yen(data.paid)+'　+'+delta(data.paid)+' pt':op==='use'?'已兑换 '+data.qty+' 份':'已保存');
  }catch(e){
    if(!e.uncertain&&[400,403,413].includes(e.status)){
      localStorage.removeItem(receiptPrefix+data.request);
      msg(e.message);
    }else reconcile(data.request,f);
  }
  finally{pending=false;controls.forEach(el=>el.disabled=false);}
});
async function guest(){
  const n=++seq;
  const L=langs[language];
  document.documentElement.lang=language;
  root.className='guest';
  root.innerHTML=`<header><div><div class="brand">万葉軒</div><small>${L[15]}</small></div><select id="lang" aria-label="Language">${Object.entries(langs).map(([k,v])=>`<option value="${k}" ${language===k?'selected':''}>${v[0]}</option>`).join('')}</select></header><div id="view"></div>`;
  $('#lang').onchange=e=>{language=localStorage.lang=e.target.value;guest()};
  const view=$('#view');
  const bad=()=>view.innerHTML='<p class="box">'+L[12]+'</p>';
  if(params.has('claim')){
    view.innerHTML='<div class="box center"><h1>'+L[1]+'</h1><button id="claim" class="primary wide">'+L[10]+'</button></div>';
    $('#claim').onclick=async e=>{
      e.target.disabled=true;$('#lang').disabled=true;
      try{
        const proof=sessionStorage.claimProof||(sessionStorage.claimProof=crypto.randomUUID());
        const {key}=await post('claim',{key:params.get('claim'),proof});
        sessionStorage.removeItem('claimProof');
        location.replace('/#card='+key);
      }catch(error){if(error.status===400)bad();else{e.target.disabled=false;msg(L[13])}$('#lang').disabled=false;}
    };
    return;
  }
  if(!params.has('card'))return savedLink(view,language)||bad();
  try{
    const a=await post('card',{key:params.get('card')});
    if(n!==seq)return;
    view.innerHTML=card(a,L)+`<section class="box center"><small>${L[2]}</small><div class="number">${points(a.balance)} pt</div><img class="qr" src="${a.qr}" alt="QR"><p>${L[3]}</p><small>${L[11]}</small></section>
      <section class="box"><h2>${L[4]}</h2>${historyList(a.history,L)}</section><button class="wide" id="refresh">${L[13]}</button>`;
    enableWallet(view.querySelector('section.center'),language,params.get('card'),num(a.id),L[15]);
    $('#refresh').onclick=guest;
  }catch{bad();}
}
window.addEventListener('hashchange',()=>location.reload());
root.addEventListener('click',async e=>{
  if(e.target.id==='endTrial'){
    if(location.protocol==='https:'){
      try{await post('end',{});}catch{ /* Local access still ends if offline. */ }
    }
    sessionStorage.removeItem('counter');
    root.replaceChildren();
    if(sessionStorage.fromAdmin&&history.length>1){
      sessionStorage.removeItem('fromAdmin');
      history.back();
    }else location.replace('/');
  }
});
window.addEventListener('pageshow',e=>{
  if(e.persisted&&staff&&sessionStorage.counter!==staff)location.reload();
});
if(staff){
  home();
  const previous=Object.keys(localStorage).find(k=>k.startsWith(receiptPrefix));
  if(previous)reconcile(previous.slice(receiptPrefix.length));
}else guest();
