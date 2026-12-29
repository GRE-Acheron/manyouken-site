/* 生成 dist/build-meta.json：记录这次构建对应的 commit 与时间。
   发布页用它判断"线上版本是否已更新到最近一次发布"。 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const out = 'dist/build-meta.json';

function sha() {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return process.env.GITHUB_SHA || '';
  }
}

// 只有本次实际构建的内容与发布清单相同，才允许 Worker 确认。
function releaseId() {
  const path = 'src/data/release.json';
  if (!fs.existsSync(path)) return null;
  const { id, hashes } = JSON.parse(fs.readFileSync(path,'utf8'));
  if (!hashes?.['src/data/menu.json']) return null;
  for (const [file, expected] of Object.entries(hashes)) {
    if (!/^src\/(?:data\/menu|i18n\/[a-zA-Z-]+)\.json$/.test(file)) return null;
    const content = fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
    if (createHash('sha256').update(content).digest('hex') !== expected) return null;
  }
  return id;
}

const meta = {
  releaseId: releaseId(),
  sha: sha(),
  at: new Date().toISOString(),
  actor: 'build',
};

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync(out, JSON.stringify(meta, null, 2) + '\n', 'utf8');
console.log('build-meta ->', out, meta.sha.slice(0, 7));
