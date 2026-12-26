import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  isHexColor,
  recommendedEccForBadge,
  utf8ByteLength,
  validateQrOptions,
  validateQrText
} from '../src/lib/qr';

describe('QR validators', () => {
  it('rejects empty payloads', () => {
    expect(validateQrText('   ').ok).toBe(false);
  });

  it('accepts a URL within capacity', () => {
    expect(validateQrText('https://example.com/never-expires', 'M')).toEqual({ ok: true });
  });

  it('rejects payloads beyond the selected ECC capacity', () => {
    const text = 'a'.repeat(1300);
    expect(validateQrText(text, 'H').ok).toBe(false);
    expect(validateQrText(text, 'L').ok).toBe(true);
  });

  it('counts UTF-8 bytes for Hangul', () => {
    expect(utf8ByteLength('한글')).toBe(6);
  });

  it('validates colors, margin, and badge length', () => {
    expect(isHexColor('#0b0d11')).toBe(true);
    expect(isHexColor('black')).toBe(false);
    expect(
      validateQrOptions({
        text: 'QRLocal',
        ecc: 'H',
        fg: '#111111',
        bg: '#ffffff',
        margin: 4,
        badge: 'LOCAL'
      }).ok
    ).toBe(true);
    expect(
      validateQrOptions({
        text: 'QRLocal',
        ecc: 'H',
        fg: '#111111',
        bg: '#ffffff',
        margin: 99,
        badge: ''
      }).error
    ).toBe('margin');
  });

  it('raises ECC when a center badge is present', () => {
    expect(recommendedEccForBadge('QR', 'M')).toBe('H');
    expect(recommendedEccForBadge('', 'M')).toBe('M');
  });

  it('computes contrast for dark-on-light codes', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeGreaterThan(10);
  });
});
