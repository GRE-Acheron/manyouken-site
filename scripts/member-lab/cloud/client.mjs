import {homedir} from 'node:os';
import {readFileSync} from 'node:fs';
export const name=process.argv.includes('--smoke')?'manyouken-member-qa-c183a':'manyouken-member-preview-b73d6';
export const origin='https://'+name+'.zmy2118673613.workers.dev';
export async function post(path,data={},token=''){
 const res=await fetch(origin+'/'+path,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error(path+' '+res.status);
 return res.json();
}
export async function login(expected){
 const key=readFileSync(homedir()+'/ManyoukenDev/'+name+'/staff.key','utf8');
 const s=await post('session',{},key);
 if(expected && s.store!==expected)throw Error('Wrong store');
 return s.token;
}
