// jsQR is loaded on demand and all pixels stay in the browser.
let decoder;
const canvas=document.createElement('canvas');
const ctx=canvas.getContext('2d',{willReadFrequently:true});
function read(source,w,h,limit=1000,crop=1){
  if(!w||!h)return;
  const scale=Math.min(1,limit/Math.max(w,h))/crop;
  canvas.width=Math.round(w*scale);
  canvas.height=Math.round(h*scale);
  ctx.drawImage(source,w*(1-crop)/2,h*(1-crop)/2,w*crop,h*crop,0,0,canvas.width,canvas.height);
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
  return window.jsQR(frame.data,frame.width,frame.height,{inversionAttempts:'dontInvert'})?.data;
}
export function scanCard(found,physicalOnly=false){
  const panel=document.createElement('dialog');
  panel.className='scanner';
  panel.innerHTML='<h2>扫描会员码</h2><video muted playsinline autoplay></video><p role="status">请允许使用相机，或选择会员码图片。</p><input type="file" accept="image/*" hidden><button class="wide">选择会员码图片</button><button class="wide">取消</button>';
  if(physicalOnly)panel.querySelector('h2').textContent='扫描实体卡背面二维码';
  document.body.append(panel);
  const video=panel.querySelector('video'),note=panel.querySelector('p'),file=panel.querySelector('input');
  let stream,timer,closed=false,manual=false;
  const stop=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());video.srcObject=null;canvas.width=0};
  const visibility=()=>{if(document.hidden&&!manual)close()};
  function close(){
    closed=true;stop();panel.close();panel.remove();
    removeEventListener('pagehide',close);
    document.removeEventListener('visibilitychange',visibility);
  }
  function detect(code){
    if(closed)return;
    if(/^WYX-T1-[A-F0-9]{32}$/.test(code)||(!physicalOnly&&/^MYK-[0-9a-f]{24}$/.test(code))){
      close();found(code);return true;
    }
    if(code||manual)note.textContent=physicalOnly?'请扫描实体试用卡背面的二维码，不能绑定电子会员码。':'请扫描电子会员码或实体卡背面的二维码。';
  }
  let frame=0;
  const next=()=>{
    if(closed||manual)return;
    if(video.readyState>=2&&detect(read(video,video.videoWidth,video.videoHeight,frame++%2?640:1000,frame%3?1:0.75)))return;
    timer=setTimeout(next,200);
  };
  panel.oncancel=e=>{e.preventDefault();close()};
  panel.querySelector('button:last-child').onclick=close;
  panel.querySelector('button').onclick=()=>{manual=true;stop();video.hidden=true;file.click()};
  file.onchange=async()=>{
    if(!file.files[0])return;
    let bitmap;
    try{
      await decoder;
      try{bitmap=await createImageBitmap(file.files[0])}
      catch{
        bitmap=new Image();
        bitmap.src=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result);
          reader.onerror=reader.onabort=()=>reject(reader.error);
          reader.readAsDataURL(file.files[0]);
        });
        await bitmap.decode();
      }
      if(!closed){
        manual=true;
        const decode=(limit,crop)=>read(bitmap,bitmap.width,bitmap.height,limit,crop);
        detect(decode(1280)||decode(800)||decode(600,0.8));
      }
    }catch{note.textContent='图片无法识别，请换一张或手动查找。'}
    finally{bitmap?.close?.();file.value='';canvas.width=0}
  };
  panel.showModal();
  addEventListener('pagehide',close);
  document.addEventListener('visibilitychange',visibility);
  decoder??=import('/jsQR.js').catch(e=>{decoder=null;throw e});
  decoder.then(async()=>{
    if(closed||manual)return;
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if(closed||manual)return stop();
    video.srcObject=stream;
    await video.play();
    note.textContent='将会员码放在画面中央';
    next();
  }).catch(()=>{
    stop();video.hidden=true;
    note.textContent='相机不可用，可选择会员码图片，或取消后按编号查找。';
  });
}
