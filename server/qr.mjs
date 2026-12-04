import QRCode from 'qrcode';

/**
 * 生成印刷用二维码 PNG。
 *
 * 关键点：二维码本身的模块数由内容长度决定，跟要印多大无关；
 * 要印多大只影响"每个模块多少像素"。所以按 cm + DPI 反算像素，
 * 保证 300dpi 下印出来是准确的物理尺寸、边缘不糊。
 */
export const CM_TO_PX = (cm, dpi = 300) => Math.round((cm / 2.54) * dpi);

/** 最保守的 2 倍放大上限，避免 20cm 时生成 2362px 太慢 */
export async function renderQrPng({
  url,
  cm = 10,
  dpi = 300,
  dark = '#1C1C1B',
  light = '#F7F5F0',
  marginModules = 4,
}) {
  if (!url) throw new Error('缺少 url');
  const target = CM_TO_PX(cm, dpi);

  // 先測出模組數，才能知道「每個模組至少幾個像素」才夠清晰
  const probe = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const modules = probe.modules.size; // 含 quiet zone 前
  const total = modules + marginModules * 2;
  // 每個模組取整數像素，避免掃描時的鋸齒
  const scale = Math.max(2, Math.round(target / total));
  const width = total * scale;

  return QRCode.toBuffer(url, {
    type: 'png',
    errorCorrectionLevel: 'M',
    margin: marginModules,
    scale,
    width,
    color: { dark, light },
  });
}

export async function qrModuleInfo(url) {
  const probe = QRCode.create(url, { errorCorrectionLevel: 'M' });
  return { modules: probe.modules.size, version: probe.version };
}
