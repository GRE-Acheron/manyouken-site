import fs from 'node:fs';
const p = 'admin/app.js';
let s = fs.readFileSync(p, 'utf8');
const before = s.length;
// 1) 去掉批量机翻按钮
s = s.replace(/\s*<button type="button" class="btn btn--ghost" id="mt-all">机翻补齐 8 种语言<\/button>/g, '');
// 2) 去掉批量机翻的事件绑定与函数
const cut = s.indexOf("  const fillAll = async () => {");
if (cut > 0) {
  const endMarker = "  $('mt-all')?.addEventListener('click', fillAll);";
  const end = s.indexOf(endMarker, cut);
  if (end > 0) s = s.slice(0, cut) + s.slice(end + endMarker.length + 2);
}
s = s.replace(/\s*\$?\('mt-all'\)\?\.addEventListener\('click', fillAll\);/, '');
// 3) 去掉兜底提示里对 via 的引用（保留 toast 函数本身）
s = s.replace(/\s*if \(r\.via === 'ai'\) toast\('这是兜底机翻，质量一般，建议检查后再保存'\);/, '');
fs.writeFileSync(p, s);
console.log('mt-all removed:', !s.includes('mt-all'), '| size', before, '->', s.length);
