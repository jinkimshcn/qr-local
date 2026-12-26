import jsQR from 'jsqr';
import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource
} from '@zxing/library';

export interface DecodeHit {
  text: string;
  format: string;
}

function imageDataFromSource(source: CanvasImageSource, width: number, height: number): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(source, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

function toLuminance(data: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const luminances = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    luminances[p] = ((data[i] + 2 * data[i + 1] + data[i + 2]) / 4) & 0xff;
  }
  return luminances;
}

function decodeWithZxing(image: ImageData): DecodeHit | null {
  const reader = new MultiFormatReader();
  const hints = new Map();
  hints.set(DecodeHintType.TRY_HARDER, true);
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.QR_CODE,
    BarcodeFormat.CODE_128,
    BarcodeFormat.EAN_13,
    BarcodeFormat.UPC_A,
    BarcodeFormat.CODE_39,
    BarcodeFormat.ITF
  ]);
  reader.setHints(hints);
  const luminances = toLuminance(image.data, image.width, image.height);
  const source = new RGBLuminanceSource(luminances, image.width, image.height);
  const bitmap = new BinaryBitmap(new HybridBinarizer(source));
  try {
    const result = reader.decode(bitmap);
    return { text: result.getText(), format: BarcodeFormat[result.getBarcodeFormat()] || 'UNKNOWN' };
  } catch {
    try {
      const inverted = new BinaryBitmap(new HybridBinarizer(source.invert()));
      const result = reader.decode(inverted);
      return { text: result.getText(), format: BarcodeFormat[result.getBarcodeFormat()] || 'UNKNOWN' };
    } catch {
      return null;
    }
  }
}

export function decodeImageData(image: ImageData): DecodeHit | null {
  const qr = jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
  if (qr?.data) return { text: qr.data, format: 'QR_CODE' };
  return decodeWithZxing(image);
}

export async function decodeImageFile(file: Blob): Promise<DecodeHit | null> {
  const bitmap = await createImageBitmap(file);
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const image = imageDataFromSource(bitmap, width, height);
  bitmap.close();
  return decodeImageData(image);
}

export async function decodeImageUrl(url: string): Promise<DecodeHit | null> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  return decodeImageData(imageDataFromSource(image, width, height));
}
