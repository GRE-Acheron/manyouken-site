/* 生成 dist/build-meta.json：记录这次构建对应的 commit 与时间。
   发布页用它判断"线上版本是否已更新到最近一次发布"。 */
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

const meta = {
  sha: sha(),
  at: new Date().toISOString(),
  actor: 'build',
};

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync(out, JSON.stringify(meta, null, 2) + '\n', 'utf8');
console.log('build-meta ->', out, meta.sha.slice(0, 7));
