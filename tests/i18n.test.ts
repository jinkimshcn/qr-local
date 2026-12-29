import { describe, expect, it } from 'vitest';
import { STRINGS } from '../src/i18n';

describe('i18n strings', () => {
  it('keeps English and Korean keys aligned', () => {
    expect(Object.keys(STRINGS.ko).sort()).toEqual(Object.keys(STRINGS.en).sort());
  });

  it('includes first-screen and example copy in both languages', () => {
    for (const lang of ['en', 'ko'] as const) {
      expect(STRINGS[lang].headline.length).toBeGreaterThan(8);
      expect(STRINGS[lang].tagline.length).toBeGreaterThan(12);
      expect(STRINGS[lang].tryExample.length).toBeGreaterThan(3);
      expect(STRINGS[lang].tryExample.length).toBeGreaterThan(3);
      expect(STRINGS[lang].previewEmpty.length).toBeGreaterThan(8);
    }
  });

  it('keeps every English UI string free of Hangul', () => {
    const hangul = /[\uAC00-\uD7A3\u3131-\u318E]/;
    for (const [key, value] of Object.entries(STRINGS.en)) {
      expect(hangul.test(value), key).toBe(false);
    }
  });
});
