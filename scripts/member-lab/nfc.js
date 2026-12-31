// The card is a lookup reference only. No guest URL, balance or contact details.
const format=/^WYX-T1-[A-F0-9]{32}$/;
export const canTap=()=>window.isSecureContext&&typeof window.NDEFReader==='function';
export function readCode(message){
  const records=message?.records;
  if(records?.length!==1||records[0].recordType!=='text'||!records[0].data)return;
  const record=records[0];
  try{
    const code=new TextDecoder(record.encoding||'utf-8',{fatal:true}).decode(record.data);
    if(format.test(code))return code;
  }catch{return}
}
function newCode(){
  return 'WYX-T1-'+crypto.randomUUID().replaceAll('-','').toUpperCase();
}
export function tap({write=false,expected='',accept}){
  const popup=document.createElement('dialog');
  popup.className='scanner';
  popup.innerHTML='<h2></h2><p role="status"></p><button type="button" class="primary wide" hidden>再次读卡核对</button><button type="button" class="wide">取消</button>';
  document.body.append(popup);
  const title=popup.querySelector('h2'),note=popup.querySelector('p'),verify=popup.querySelector('button');
  const key=write?newCode():expected;
  let controller,timer;
  function stop(){clearTimeout(timer);controller?.abort()}
  function close(){
    stop();popup.close();popup.remove();
    removeEventListener('pagehide',close);
    document.removeEventListener('visibilitychange',hidden);
  }
  function hidden(){if(document.hidden)close()}
  function fail(reason){
    stop();title.textContent='未完成';note.textContent=reason;
    popup.querySelector('button:last-child').textContent='关闭';
  }
  async function start(writing){
    verify.hidden=true;
    title.textContent=writing?'写入空白试用卡':'请贴卡';
    note.textContent=writing?'只靠近一张空白试用卡。已有内容的卡不会覆盖。':'请把万葉軒试用卡贴近手机背面。';
    controller=new AbortController();
    const {signal}=controller;
    timer=setTimeout(()=>fail('等候超时。请重新读卡，原绑定不变。'),25000);
    try{
      const reader=new NDEFReader();
      if(writing){
        await reader.write({records:[{recordType:'text',data:key,lang:'en'}]},{signal,overwrite:false});
        if(signal.aborted)return;
        stop();
        title.textContent='编号已写入，尚未绑定';
        note.textContent='请先移开卡片，点下方按钮后再贴同一张卡。';
        verify.hidden=false;
        return;
      }
      reader.onreadingerror=()=>{if(!signal.aborted)fail('读取失败，请移开后重试。')};
      reader.onreading=event=>{
        if(signal.aborted)return;
        const code=readCode(event.message);
        if(!code)return fail('未识别到万葉軒试用卡。请换卡或使用会员码。');
        if(key&&key!==code)return fail('两次读取的卡片不一致，未绑定。请重新读取刚写入的卡。');
        close();accept(code);
      };
      await reader.scan({signal});
    }catch{
      if(!signal.aborted)fail(writing?'写入未确认。请先读卡核对，勿反复写入。':'无法读取，请检查 NFC 和浏览器权限，或改用会员码。');
    }
  }
  popup.oncancel=e=>{e.preventDefault();close()};
  popup.querySelector('button:last-child').onclick=close;
  verify.onclick=()=>start(false);
  addEventListener('pagehide',close);
  document.addEventListener('visibilitychange',hidden);
  popup.showModal();
  start(write);
}
