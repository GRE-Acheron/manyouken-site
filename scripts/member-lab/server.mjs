import http from 'node:http';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {randomBytes} from 'node:crypto';
import {readFileSync,mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {existsSync,writeFileSync,rmSync} from 'node:fs';
import QRCode from 'qrcode';
import {openBook} from './book.mjs';

export async function serve(file,port=0){
  const book=openBook(file);
  const staff=randomBytes(32).toString('hex');
  const files=new Map([['/','index.html'],['/app.js','app.js'],['/points.js','points.js'],['/style.css','style.css'],['/lang.js','lang.js'],['/wallet.js','wallet.js'],['/scanner.js','scanner.js'],['/nfc.js','nfc.js'],['/card.css','card.css'],['/waves.svg','waves.svg'],
    ['/jsQR.js',pathToFileURL(createRequire(import.meta.url).resolve('jsqr')).href],
    ['/paper.jpg','../../public/brand/paper-mountains.jpg'],['/mark.png','../../public/brand/wordmark-vertical.png'],
    ['/hills.svg','../../public/brand/tea-hills.svg']]);
  const mime={js:'text/javascript',css:'text/css',html:'text/html',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml'};
  let origin;
  const server=http.createServer(async(req,res)=>{
    const send=(status,data,type='application/json')=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
        'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});
      res.end(type==='application/json'?JSON.stringify(data):data);
    };
    try{
      if('http://'+req.headers.host!==origin || (req.headers.origin && req.headers.origin!==origin))return send(403,{});
      const path=req.url;
      if(req.method==='GET' && files.has(path)){
        const f=files.get(path);
        return send(200,readFileSync(new URL(f,import.meta.url)),mime[f.split('.').pop()]);
      }
      if(req.method!=='POST'||req.headers['content-type']!=='application/json')return send(404,{});
      const parts=[];let size=0;
      for await(const part of req){size+=part.length;if(size>8192)return send(413,{});parts.push(part);}
      const data=JSON.parse(Buffer.concat(parts).toString());
      const qr=value=>QRCode.toDataURL(value,{margin:2,width:240,errorCorrectionLevel:'M'});
      if(path==='/claim')return send(200,{key:book.claim(data.key,data.proof)});
      if(path==='/card'){
        const a=book.view(data.key);
        return send(200,{...a,qr:await qr(a.code)});
      }
      if(req.headers.authorization!=='Bearer '+staff)return send(403,{error:'请从启动窗口重新进入收银台'});
      if(path==='/resolve')return send(200,book.resolve(data.request));
      if(path==='/find')return send(200,book.search(data.q));
      if(path!=='/lookup'&&path!=='/save'&&path!=='/member')return send(404,{});
      const a=path==='/lookup'?book.lookup(data.code):path==='/member'?book.detail(data.id):book.apply(data);
      if(a?.claim)a.qr=await qr(origin+'/#claim='+a.claim);
      return send(200,a);
    }catch(e){
      const msg=e.message==='invalid'||/[\u4e00-\u9fff]/.test(e.message)?e.message:'请重试或重新打开本机试用版';
      send(400,{error:msg});
    }
  });
  server.on('close',()=>book.close());
  await new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',ok));
  origin='http://127.0.0.1:'+server.address().port;
  return {server,origin,staff};
}
async function openCounter(url){
  const chrome = [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
    .filter(Boolean).map(dir=>join(dir,'Google','Chrome','Application','chrome.exe')).find(f=>existsSync(f));
  const proc=chrome ? spawn(chrome,['--new-window',url],{detached:true,stdio:'ignore'})
    : spawn('explorer.exe',[url],{detached:true,stdio:'ignore'});
  await new Promise((ok,fail)=>proc.once('spawn',ok).once('error',fail));
  proc.unref();
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=join(homedir(),'ManyoukenDev','member-lab');
  mkdirSync(dir,{recursive:true});
  const address=join(dir,'session.txt');
  const launch=process.argv.includes('--open')&&process.platform==='win32';
  try{
    let url;
    try{
      const {origin,staff}=await serve(join(dir,'trial.sqlite'),43980);
      url=origin+'/#staff='+staff;
      writeFileSync(address,url,{mode:0o600});
      process.on('exit',()=>{try{if(readFileSync(address,'utf8')===url)rmSync(address);}catch{}});
      console.log('万葉軒 · 本机试用中。请保留此窗口，关闭窗口即停止服务。');
    }catch(e){
      if(e.code!=='EADDRINUSE')throw e;
      url=readFileSync(address,'utf8');
      if(!/^http:\/\/127\.0\.0\.1:43980\/#staff=[0-9a-f]{64}$/.test(url))throw Error('收银链接无效');
      const response=await fetch('http://127.0.0.1:43980/find',{method:'POST',redirect:'error',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+url.split('=')[1]},body:'{"q":""}',signal:AbortSignal.timeout(3000)});
      if(!response.ok)throw Error('原试用窗口已失效，请关闭后再启动。');
    }
    console.log('如浏览器没有打开，请将下方整行复制到地址栏。链接仅供本机使用。\n'+url);
    if(launch)await openCounter(url);
  }catch(e){console.error('启动异常：',e.message);process.exitCode=1;}
}
