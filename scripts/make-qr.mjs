import QRCode from 'qrcode';
import fs from 'node:fs';

const dir = 'deliverables/qr';
fs.mkdirSync(dir, { recursive: true });

const base = 'https://manyouken-site.zmy2118673613.workers.dev';
const targets = [
  { name: 'ja', url: `${base}/ja/` },
  { name: 'zh-cn', url: `${base}/zh-cn/` },
  { name: 'root-auto', url: `${base}/` },
];
const sizes = [
  { label: '5cm', px: 591 },
  { label: '10cm', px: 1181 },
];

for (const t of targets) {
  for (const s of sizes) {
    const file = `${dir}/qr-${t.name}-${s.label}.png`;
    await QRCode.toFile(file, t.url, {
      width: s.px,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: { dark: '#1C1C1B', light: '#FFFFFF' },
    });
    console.log(`${file}  ${s.px}px  ${(fs.statSync(file).size / 1024).toFixed(0)}KB  → ${t.url}`);
  }
}
