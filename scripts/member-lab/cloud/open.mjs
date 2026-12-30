import {login,origin} from './client.mjs';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {once} from 'node:events';
try{
  const token=await login('trial1');
  if(!/^[0-9a-f]{64}$/.test(token))throw Error();
  const url=origin+'/#staff='+token;
  const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
  const useChrome=existsSync(chrome);
  const child=spawn(useChrome?chrome:'explorer.exe',useChrome?['--new-window',url]:[url],{detached:true,stdio:'ignore'});
  await once(child,'spawn');
  child.unref();
}catch{
 console.error('云端收银台未打开，请确认网络连接，并使用原来这台电脑。');
 process.exitCode=1;
}
