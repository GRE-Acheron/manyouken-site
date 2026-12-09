import fs from 'node:fs';
import { execSync } from 'node:child_process';
let sha = (process.env.GITHUB_SHA || '').slice(0, 40);
if (!sha) {
  try { sha = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim(); } catch { sha = 'local'; }
}
const meta = { sha, at: new Date().toISOString() };
fs.writeFileSync('dist/build-meta.json', JSON.stringify(meta, null, 2) + '\n');
console.log('build-meta', JSON.stringify(meta));
