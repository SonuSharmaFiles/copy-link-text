import qrcode from 'qrcode-generator';
import type { QrStyle } from '@/types';

/**
 * QR rendering built on `qrcode-generator`. We draw the module matrix ourselves
 * (rather than using the library's HTML output) so we can theme colours, add a
 * quiet-zone margin, and export crisp SVG or PNG.
 */

function build(text: string, ecl: QrStyle['ecl']) {
  // typeNumber 0 = auto-select the smallest version that fits the data.
  const qr = qrcode(0, ecl);
  qr.addData(text);
  qr.make();
  return qr;
}

/** Render a QR code to a standalone SVG string. */
export function qrSvg(text: string, style: QrStyle): string {
  const qr = build(text || ' ', style.ecl);
  const count = qr.getModuleCount();
  const margin = Math.max(0, style.margin);
  const dim = count + margin * 2;

  let path = '';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        path += `M${col + margin},${row + margin}h1v1h-1z`;
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${style.size}" height="${style.size}" shape-rendering="crispEdges">`,
    `<rect width="${dim}" height="${dim}" fill="${style.bg}"/>`,
    `<path d="${path}" fill="${style.fg}"/>`,
    `</svg>`,
  ].join('');
}

/** A data: URI for the SVG, usable directly as an <img src>. */
export function qrSvgDataUri(text: string, style: QrStyle): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg(text, style))}`;
}

/** Rasterize the QR to a PNG Blob at the configured pixel size. */
export function qrPngBlob(text: string, style: QrStyle): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const svg = qrSvgDataUri(text, style);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = style.size;
      canvas.height = style.size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas 2D context unavailable'));
      ctx.drawImage(img, 0, 0, style.size, style.size);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encode failed'))), 'image/png');
    };
    img.onerror = () => reject(new Error('SVG rasterization failed'));
    img.src = svg;
  });
}
