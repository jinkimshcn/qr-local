import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { recommendedEccForBadge, type EccLevel, type QrOptions } from './qr';
import type { BarcodeFormat } from './barcode';

export const QR_PNG_SIZE = 1024;

export interface BarcodeDrawOptions {
  format: BarcodeFormat;
  value: string;
  width: number;
  height: number;
  displayValue: boolean;
  fg: string;
  bg: string;
}

function qrRenderOptions(options: QrOptions, width: number) {
  const ecc = recommendedEccForBadge(options.badge, options.ecc);
  return {
    errorCorrectionLevel: ecc,
    margin: options.margin,
    width,
    color: {
      dark: options.fg,
      light: options.bg
    }
  };
}

function drawBadge(canvas: HTMLCanvasElement, badge: string, fg: string, bg: string): void {
  const text = badge.trim();
  if (!text) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  const box = Math.round(size * 0.22);
  const x = Math.round((size - box) / 2);
  const y = Math.round((size - box) / 2);
  ctx.fillStyle = bg;
  ctx.fillRect(x - 8, y - 8, box + 16, box + 16);
  ctx.fillStyle = fg;
  ctx.fillRect(x, y, box, box);
  ctx.fillStyle = bg;
  ctx.font = `700 ${Math.max(18, Math.round(box * 0.28))}px ui-sans-serif, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 18), size / 2, size / 2, box - 12);
}

function injectSvgBadge(svg: string, badge: string, fg: string, bg: string): string {
  const text = badge.trim();
  if (!text) return svg;
  const view = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  const size = view ? Number(view[1]) : 100;
  const box = size * 0.22;
  const x = (size - box) / 2;
  const y = (size - box) / 2;
  const badgeMarkup =
    `<rect x="${x - 1.2}" y="${y - 1.2}" width="${box + 2.4}" height="${box + 2.4}" fill="${bg}"/>` +
    `<rect x="${x}" y="${y}" width="${box}" height="${box}" fill="${fg}"/>` +
    `<text x="${size / 2}" y="${size / 2}" text-anchor="middle" dominant-baseline="middle" ` +
    `font-family="ui-sans-serif, sans-serif" font-size="${Math.max(3.2, box * 0.28)}" font-weight="700" fill="${bg}">` +
    `${escapeXml(text.slice(0, 18))}</text>`;
  return svg.replace('</svg>', `${badgeMarkup}</svg>`);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function drawQrToCanvas(canvas: HTMLCanvasElement, options: QrOptions, size = QR_PNG_SIZE): Promise<void> {
  await QRCode.toCanvas(canvas, options.text, qrRenderOptions(options, size));
  drawBadge(canvas, options.badge, options.fg, options.bg);
}

export async function qrToPngBlob(options: QrOptions, size = QR_PNG_SIZE): Promise<Blob> {
  const canvas = document.createElement('canvas');
  await drawQrToCanvas(canvas, options, size);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('png');
  return blob;
}

export async function qrToSvg(options: QrOptions): Promise<string> {
  const svg = await QRCode.toString(options.text, {
    type: 'svg',
    ...qrRenderOptions(options, QR_PNG_SIZE)
  });
  return injectSvgBadge(svg, options.badge, options.fg, options.bg);
}

export function drawBarcodeToCanvas(canvas: HTMLCanvasElement, options: BarcodeDrawOptions): void {
  JsBarcode(canvas, options.value, {
    format: options.format,
    width: options.width,
    height: options.height,
    displayValue: options.displayValue,
    lineColor: options.fg,
    background: options.bg,
    margin: 12,
    font: 'ui-monospace, monospace',
    fontSize: 16,
    valid: (valid) => {
      if (!valid) throw new Error('barcode-invalid');
    }
  });
}

export function barcodeToSvg(options: BarcodeDrawOptions): string {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  JsBarcode(svg, options.value, {
    format: options.format,
    width: options.width,
    height: options.height,
    displayValue: options.displayValue,
    lineColor: options.fg,
    background: options.bg,
    margin: 12,
    font: 'ui-monospace, monospace',
    fontSize: 16,
    xmlDocument: document,
    valid: (valid) => {
      if (!valid) throw new Error('barcode-invalid');
    }
  });
  return new XMLSerializer().serializeToString(svg);
}

export async function barcodeToPngBlob(options: BarcodeDrawOptions): Promise<Blob> {
  const canvas = document.createElement('canvas');
  drawBarcodeToCanvas(canvas, options);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('png');
  return blob;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadText(text: string, filename: string, type: string): void {
  downloadBlob(new Blob([text], { type }), filename);
}

export function effectiveEcc(ecc: EccLevel, badge: string): EccLevel {
  return recommendedEccForBadge(badge, ecc);
}
