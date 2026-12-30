import {homedir} from 'node:os';
import {readFileSync} from 'node:fs';
export const origin='https://manyouken-member-preview-b73d6.zmy2118673613.workers.dev';
export async function post(path,data={},token=''){
 const res=await fetch(origin+'/'+path,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error(path+' '+res.status);
 return res.json();
}
export async function login(expected){
 const key=readFileSync(homedir()+'/ManyoukenDev/manyouken-member-preview-b73d6/staff.key','utf8');
 const s=await post('session',{},key);
 if(expected && s.store!==expected)throw Error('Wrong store');
 return s.token;
}
