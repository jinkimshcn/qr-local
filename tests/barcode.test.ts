import { describe, expect, it } from 'vitest';
import { gs1CheckDigit, validateBarcode } from '../src/lib/barcode';

describe('Barcode validators', () => {
  it('computes a known EAN-13 check digit', () => {
    expect(gs1CheckDigit('590123412345')).toBe('7');
  });

  it('accepts EAN-13 with or without a check digit', () => {
    expect(validateBarcode('EAN13', '590123412345')).toMatchObject({
      ok: true,
      normalized: '5901234123457',
      checkDigit: '7'
    });
    expect(validateBarcode('EAN13', '5901234123457').ok).toBe(true);
  });

  it('rejects a bad EAN-13 checksum', () => {
    expect(validateBarcode('EAN13', '5901234123450')).toMatchObject({
      ok: false,
      error: 'ean13-checksum',
      expectedCheckDigit: '7'
    });
  });

  it('validates UPC-A and ITF-14 lengths', () => {
    const upc = validateBarcode('UPC', '03600029145');
    expect(upc.ok).toBe(true);
    expect(upc.normalized).toHaveLength(12);
    expect(validateBarcode('UPC', '036000291452').ok).toBe(true);
    expect(validateBarcode('ITF14', '1234567890123').ok).toBe(true);
    expect(validateBarcode('ITF14', '12345').ok).toBe(false);
  });

  it('validates CODE39 and CODE128 character sets', () => {
    expect(validateBarcode('CODE39', 'abc-123').normalized).toBe('ABC-123');
    expect(validateBarcode('CODE39', 'no*star').ok).toBe(false);
    expect(validateBarcode('CODE128', 'QRLocal-128').ok).toBe(true);
    expect(validateBarcode('CODE128', '한글').ok).toBe(false);
  });
});
