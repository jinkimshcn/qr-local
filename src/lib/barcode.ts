export type BarcodeFormat = 'CODE128' | 'EAN13' | 'UPC' | 'CODE39' | 'ITF14';

export const BARCODE_FORMATS: BarcodeFormat[] = ['CODE128', 'EAN13', 'UPC', 'CODE39', 'ITF14'];

export interface BarcodeValidation {
  ok: boolean;
  error?: string;
  normalized?: string;
  checkDigit?: string;
  expectedCheckDigit?: string;
}

const CODE39_RE = /^[0-9A-Z\-. $/+%]+$/;
const CODE128_RE = /^[\x20-\x7E]+$/;

export function gs1CheckDigit(digits: string): string {
  const body = digits.replace(/\D/g, '');
  let sum = 0;
  const reversed = body.split('').reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    const n = Number(reversed[i]);
    sum += i % 2 === 0 ? n * 3 : n;
  }
  return String((10 - (sum % 10)) % 10);
}

function onlyDigits(value: string): string {
  return value.replace(/\s+/g, '');
}

function validateGs1(value: string, bodyLength: number, formatName: string): BarcodeValidation {
  const raw = onlyDigits(value);
  if (!/^\d+$/.test(raw)) {
    return { ok: false, error: `${formatName}-digits` };
  }
  if (raw.length === bodyLength) {
    const checkDigit = gs1CheckDigit(raw);
    return { ok: true, normalized: raw + checkDigit, checkDigit, expectedCheckDigit: checkDigit };
  }
  if (raw.length === bodyLength + 1) {
    const body = raw.slice(0, bodyLength);
    const given = raw.slice(bodyLength);
    const expected = gs1CheckDigit(body);
    if (given !== expected) {
      return { ok: false, error: `${formatName}-checksum`, checkDigit: given, expectedCheckDigit: expected };
    }
    return { ok: true, normalized: raw, checkDigit: given, expectedCheckDigit: expected };
  }
  return { ok: false, error: `${formatName}-length` };
}

export function validateBarcode(format: BarcodeFormat, value: string): BarcodeValidation {
  const text = value.trim();
  if (!text) return { ok: false, error: 'empty' };

  if (format === 'EAN13') return validateGs1(text, 12, 'ean13');
  if (format === 'UPC') return validateGs1(text, 11, 'upc');
  if (format === 'ITF14') return validateGs1(text, 13, 'itf14');

  if (format === 'CODE39') {
    const normalized = text.toUpperCase();
    if (!CODE39_RE.test(normalized)) return { ok: false, error: 'code39-charset' };
    if (normalized.length > 48) return { ok: false, error: 'code39-length' };
    return { ok: true, normalized };
  }

  if (!CODE128_RE.test(text)) return { ok: false, error: 'code128-charset' };
  if (text.length > 80) return { ok: false, error: 'code128-length' };
  return { ok: true, normalized: text };
}

export function jsBarcodeFormat(format: BarcodeFormat): string {
  return format;
}

export function isBarcodeFormat(value: string): value is BarcodeFormat {
  return BARCODE_FORMATS.includes(value as BarcodeFormat);
}
