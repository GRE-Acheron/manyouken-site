const labels={
  ja:['会員証を画像で保存','この端末にカードを記憶','この端末から削除','保存した会員証を開く','保存できない場合はコードをスクリーンショットしてください。'],
  'zh-CN':['保存会员码图片','在此设备记住会员卡','从此设备移除','打开已保存的会员卡','如无法下载，请截取二维码。'],
  'zh-TW':['儲存會員碼圖片','在此裝置記住會員卡','從此裝置移除','開啟已儲存的會員卡','若無法下載，請截取二維碼。'],
  en:['Save card image','Remember card on this device','Forget on this device','Open saved card','If the download fails, take a screenshot of the code.'],
  ko:['회원증 이미지 저장','이 기기에 회원증 저장','이 기기에서 삭제','저장된 회원증 열기','다운로드가 안 되면 QR 코드를 캡처해 주세요.'],
  de:['Karte als Bild speichern','Auf diesem Gerät merken','Von diesem Gerät entfernen','Gespeicherte Karte öffnen','Falls der Download fehlschlägt, machen Sie einen Screenshot des Codes.'],
  fr:['Enregistrer l’image','Mémoriser sur cet appareil','Retirer de cet appareil','Ouvrir la carte enregistrée','Si le téléchargement échoue, faites une capture du code.'],
  es:['Guardar imagen','Recordar en este dispositivo','Quitar de este dispositivo','Abrir tarjeta guardada','Si no se descarga, haz una captura del código.'],
  ru:['Сохранить изображение','Запомнить на устройстве','Удалить с устройства','Открыть сохранённую карту','Если загрузка не удалась, сделайте снимок кода.']
};
const slot='manyoken.savedCard';
function saved(){
  try{
    const key=localStorage.getItem(slot);
    if(/^[a-f0-9]{48}$/.test(key))return key;
  }catch{}
}
export function savedLink(view,lang){
  const key=saved();
  if(!key)return false;
  const L=labels[lang];
  view.innerHTML='<a class="btn primary wide" href="/#card='+key+'">'+L[3]+'</a><button class="wide">'+L[2]+'</button>';
  view.querySelector('button').onclick=()=>{localStorage.removeItem(slot);location.reload()};
  return true;
}
export function enableWallet(section,lang,key,id,demo){
  const L=labels[lang];
  section.insertAdjacentHTML('beforeend','<button id="download" class="primary wide">'+L[0]+'</button><button id="remember" class="wide"></button><small role="status"></small>');
  const remember=section.querySelector('#remember'),notice=section.querySelector('[role=status]');
  const update=()=>remember.textContent=L[saved()===key?2:1];
  update();
  remember.onclick=()=>{
    try{
      if(saved()===key)localStorage.removeItem(slot);
      else localStorage.setItem(slot,key);
      update();
    }catch{notice.textContent=L[4]}
  };
  section.querySelector('#download').onclick=async()=>{
    try{
      const image=section.querySelector('.qr');
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=800;canvas.height=1000;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#203c33';ctx.fillRect(0,0,800,1000);
      ctx.fillStyle='#f8f2de';ctx.textAlign='center';ctx.font='56px serif';
      ctx.fillText('万 葉 軒',400,96);
      ctx.font='26px sans-serif';ctx.fillText('MANYOKEN     /     '+demo,400,148);
      ctx.fillStyle='white';ctx.fillRect(60,196,680,680);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(image,96,232,608,608);
      ctx.fillStyle='#f8f2de';ctx.font='34px monospace';ctx.fillText('No. '+id,400,948);
      const link=document.createElement('a');
      link.download='Manyoken-'+id+'.png';
      link.href=canvas.toDataURL('image/png');
      document.body.append(link);link.click();link.remove();
      notice.textContent=L[4];
    }catch{notice.textContent=L[4]}
  };
}
