import {createHmac} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export const origin='https://manyouken-preview-79ac.zmy2118673613.workers.dev';
export async function launchUrl(){
 const {ADMIN_PASSPHRASE:key}=JSON.parse(readFileSync(homedir()+'/ManyoukenDev/store-preview-79ac/secrets.json','utf8'));
 const response=await fetch(origin+'/preview',{redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('试用站未就绪');
 const stamp=String(Date.parse(response.headers.get('date')));
 return origin+'/preview#'+stamp+'.'+createHmac('sha256',key).update(stamp).digest('hex');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
 const url=await launchUrl();
 spawn(existsSync(chrome)?chrome:'explorer.exe',existsSync(chrome)?['--new-window',url]:[url],{detached:true,stdio:'ignore'}).unref();
}
