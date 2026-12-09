import fs from 'node:fs';
const meta = { sha: (process.env.GITHUB_SHA || '').slice(0,40) || 'local', at: new Date().toISOString() };
fs.writeFileSync('dist/build-meta.json', JSON.stringify(meta, null, 2) + '\n');
console.log('build-meta', JSON.stringify(meta));
