import fs from 'node:fs';
import path from 'node:path';

// Check local assets with Linux-style case sensitivity, even on Windows.
export function imageIssue(root, src) {
  if (/^https?:\/\//i.test(src)) return null;
  try {
    const file = decodeURIComponent(src.split(/[?#]/)[0]);
    if (!file.startsWith('/') || file.includes('\\')) return '图片路径应从 / 开始';
    let dir = root;
    for (const part of file.slice(1).split('/')) {
      if (!part || !fs.readdirSync(dir).includes(part)) return '找不到图片，请核对文件名和大小写';
      dir = path.join(dir, part);
    }
    const stat = fs.statSync(dir);
    return stat.isFile() && stat.size > 0 ? null : '图片为空或不是文件';
  } catch {
    return '图片路径无效或不可读';
  }
}
