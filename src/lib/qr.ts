export type EccLevel = 'L' | 'M' | 'Q' | 'H';

export const ECC_LEVELS: EccLevel[] = ['L', 'M', 'Q', 'H'];

/** Conservative byte-mode capacities for QR version 40. */
export const QR_BYTE_CAPACITY: Record<EccLevel, number> = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273
};

export interface QrOptions {
  text: string;
  ecc: EccLevel;
  fg: string;
  bg: string;
  margin: number;
  badge: string;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

const HEX_COLOR = /^#([0-9a-fA-F]{6})$/;

export function isEccLevel(value: string): value is EccLevel {
  return ECC_LEVELS.includes(value as EccLevel);
}

export function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value);
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function validateQrText(text: string, ecc: EccLevel = 'M'): ValidationResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: 'empty' };
  }
  const bytes = utf8ByteLength(text);
  if (bytes > QR_BYTE_CAPACITY[ecc]) {
    return { ok: false, error: 'too-long' };
  }
  return { ok: true };
}

export function validateQrOptions(options: QrOptions): ValidationResult {
  if (!isEccLevel(options.ecc)) {
    return { ok: false, error: 'ecc' };
  }
  const textCheck = validateQrText(options.text, options.ecc);
  if (!textCheck.ok) return textCheck;
  if (!isHexColor(options.fg) || !isHexColor(options.bg)) {
    return { ok: false, error: 'color' };
  }
  if (!Number.isInteger(options.margin) || options.margin < 0 || options.margin > 16) {
    return { ok: false, error: 'margin' };
  }
  if (options.badge.length > 18) {
    return { ok: false, error: 'badge' };
  }
  return { ok: true };
}

export function recommendedEccForBadge(badge: string, ecc: EccLevel): EccLevel {
  if (badge.trim() && (ecc === 'L' || ecc === 'M')) return 'H';
  return ecc;
}

export function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const n = hex.slice(1);
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(n.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const a = lum(fg);
  const b = lum(bg);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}
