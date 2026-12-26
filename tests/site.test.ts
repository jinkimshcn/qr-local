import { describe, expect, it } from 'vitest';
import {
  SISTER_LINKS,
  STORE_HOME,
  sisterHref,
  storeFooterHref,
  storeResultHref,
  withUtm
} from '../src/lib/site';

describe('sister links and UTM', () => {
  it('lists all five sister tools including K-Beauty Local', () => {
    expect(SISTER_LINKS.map((item) => item.label)).toEqual([
      'SheetFix Local',
      'DevClean Local',
      'ImgClean Local',
      'PDF Local',
      'K-Beauty Local'
    ]);
    expect(SISTER_LINKS.some((item) => item.href === 'https://jinkimshcn.github.io/kbeauty-local/')).toBe(true);
  });

  it('adds footer store UTM parameters', () => {
    const href = storeFooterHref('en');
    const url = new URL(href);
    expect(url.origin + url.pathname.replace(/\/$/, '')).toBe(STORE_HOME);
    expect(url.searchParams.get('utm_source')).toBe('qr-local');
    expect(url.searchParams.get('utm_medium')).toBe('footer_cta');
    expect(url.searchParams.get('utm_campaign')).toBe('store_home');
    expect(url.searchParams.get('utm_content')).toBe('en');
  });

  it('uses kr content and result_cta for Korean result links', () => {
    const href = storeResultHref('ko', 'bulk_csv');
    const url = new URL(href);
    expect(url.searchParams.get('utm_medium')).toBe('result_cta');
    expect(url.searchParams.get('utm_campaign')).toBe('bulk_csv');
    expect(url.searchParams.get('utm_content')).toBe('kr');
  });

  it('tags sister-tool hops without adding affiliate params', () => {
    const href = sisterHref('https://jinkimshcn.github.io/sheetfix-local/', 'en', 'bulk_csv');
    const url = new URL(href);
    expect(url.searchParams.get('utm_source')).toBe('qr-local');
    expect(url.searchParams.get('utm_medium')).toBe('sister_cta');
    expect(url.searchParams.get('utm_campaign')).toBe('bulk_csv');
    expect(href).not.toMatch(/coupang|amazon|affiliate/i);
  });

  it('keeps existing query strings intact', () => {
    const href = withUtm('https://example.com/tool?lang=en', 'en', 'sister_cta', 'footer');
    expect(new URL(href).searchParams.get('lang')).toBe('en');
  });
});
