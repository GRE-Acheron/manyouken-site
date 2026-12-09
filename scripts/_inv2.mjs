import fs from 'node:fs';
import path from 'node:path';
const walk=(dir,acc=[])=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name); if(e.isDirectory()) walk(p,acc); else acc.push(p);} return acc;};
const files=walk('.');
const sizes={};
for(const f of files){const kb=fs.statSync(f).size; sizes[f]=kb;}
const sum=(pred)=>files.filter(pred).reduce((n,f)=>n+sizes[f],0);
const local=files.filter(f=>!f.startsWith('.git\\')&&!f.includes('node_modules'));
console.log('local files(no git/node_modules)', local.length);
for (const [name,pred] of [
 ['src astro', f=>/^src\\.*\.astro$/.test(f)],
 ['worker ts', f=>/^worker\\.*\.ts$/.test(f)],
 ['admin js/css/html', f=>/^admin\\.*/.test(f)],
 ['scripts', f=>/^scripts\\.*/.test(f)],
 ['public', f=>/^public\\.*/.test(f)],
 ['docs', f=>/^docs\\.*/.test(f)],
 ['dist', f=>/^dist\\.*/.test(f)],
]) console.log(name, files.filter(pred).length, 'files', (sum(pred)/1048576).toFixed(1)+'MB');
const code=files.filter(f=>/^(src|worker|admin|scripts|server)\\.*\.(astro|ts|js|mjs|css|html)$/.test(f));
console.log('code files', code.length, 'lines', code.reduce((n,f)=>n+fs.readFileSync(f,'utf8').split('\n').length,0));
console.log('menu.json KB', Math.round(sizes['src\\data\\menu.json']/1024));
console.log('public images dirs', fs.readdirSync('public/images').join(','));
for (const d of fs.readdirSync('public/images')) { const p=path.join('public/images',d); const n=fs.statSync(p).isDirectory()?fs.readdirSync(p).length:0; console.log('  ', d, n); }
console.log('brand', fs.readdirSync('public/brand').join(', '));
console.log('signs', fs.readdirSync('public/signs').join(', '));
console.log('docs files', fs.readdirSync('docs').filter(f=>fs.statSync(path.join('docs',f)).isFile()).join(', '));
console.log('docs dirs', fs.readdirSync('docs').filter(f=>fs.statSync(path.join('docs',f)).isDirectory()).join(', '));
