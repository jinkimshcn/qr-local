import JsBarcode from 'jsbarcode';
import type { BarcodeFormat } from './barcode';

export interface BarcodeDrawOptions {
  format: BarcodeFormat;
  value: string;
  width: number;
  height: number;
  displayValue: boolean;
  fg: string;
  bg: string;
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
