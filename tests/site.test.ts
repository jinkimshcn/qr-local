import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SISTER_LINKS,
  STORE_CAMPAIGN,
  STORE_STARTER,
  isBareStoreHome,
  sisterHref,
  storeFooterHref,
  storeResultHref,
  withUtm
} from '../src/lib/site';

const KR_RESULT =
  'https://jinkim6.gumroad.com/l/2027-kr-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=result_cta&utm_campaign=b2b_starter_free&utm_content=kr';
const KR_FOOTER =
  'https://jinkim6.gumroad.com/l/2027-kr-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=footer_cta&utm_campaign=b2b_starter_free&utm_content=kr';
const EN_RESULT =
  'https://jinkim6.gumroad.com/l/2027-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=result_cta&utm_campaign=b2b_starter_free&utm_content=en';
const EN_FOOTER =
  'https://jinkim6.gumroad.com/l/2027-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=footer_cta&utm_campaign=b2b_starter_free&utm_content=en';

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

  it('points Korean footer and result CTAs at the KR $0+ starter', () => {
    expect(storeFooterHref('ko')).toBe(KR_FOOTER);
    expect(storeResultHref('ko')).toBe(KR_RESULT);
    expect(STORE_STARTER.ko).toBe('https://jinkim6.gumroad.com/l/2027-kr-free-b2b-deal-tracker-starter');
    expect(STORE_CAMPAIGN).toBe('b2b_starter_free');
  });

  it('points English footer and result CTAs at the EN $0+ starter', () => {
    expect(storeFooterHref('en')).toBe(EN_FOOTER);
    expect(storeResultHref('en')).toBe(EN_RESULT);
    expect(STORE_STARTER.en).toBe('https://jinkim6.gumroad.com/l/2027-free-b2b-deal-tracker-starter');
  });

  it('never returns a bare Gumroad store-home URL', () => {
    for (const href of [storeFooterHref('ko'), storeFooterHref('en'), storeResultHref('ko'), storeResultHref('en')]) {
      expect(isBareStoreHome(href)).toBe(false);
      expect(href).toContain('/l/');
      expect(href).not.toMatch(/https:\/\/jinkim6\.gumroad\.com\/?(?:\?|$)/);
    }
    expect(isBareStoreHome('https://jinkim6.gumroad.com/')).toBe(true);
    expect(isBareStoreHome('https://jinkim6.gumroad.com/?utm_source=qr-local')).toBe(true);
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

describe('home page static HTML', () => {
  const html = readFileSync(resolve('index.html'), 'utf8');

  it('ships KR default starter CTAs and all five sister-tool links in initial HTML', () => {
    expect(html).toContain('lang="ko"');
    expect(html).toContain(KR_RESULT.replace(/&/g, '&amp;'));
    expect(html).toContain(KR_FOOTER.replace(/&/g, '&amp;'));
    expect(html).toContain('무료 B2B 딜 트래커 스타터 받기 ($0+)');
    expect(html).toContain('무료 B2B 딜 트래커 스타터 ($0+)');
    for (const slug of ['sheetfix-local', 'devclean-local', 'imgclean-local', 'pdf-local', 'kbeauty-local']) {
      expect(html).toContain(`https://jinkimshcn.github.io/${slug}/`);
    }
  });

  it('has zero bare store-home links and zero affiliate params', () => {
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1].replace(/&amp;/g, '&'));
    expect(hrefs.some((href) => isBareStoreHome(href))).toBe(false);
    expect(html).not.toMatch(/https:\/\/jinkim6\.gumroad\.com\/(?:\?|"|')/);
    expect(html).not.toMatch(/coupang|amazon|affiliate/i);
  });

  it('ships a benefit headline, example actions, and local trust chips', () => {
    expect(html).toContain('data-i18n="headline"');
    expect(html).toContain('id="qr-example"');
    expect(html).not.toContain('id="vcard-example"');
    expect(html).not.toContain('id="bulk-sample"');
    expect(html).not.toContain('hero-kicker');
    expect(html).not.toContain('data-i18n="noNetwork"');
    expect(html).toContain('id="qr-preview-card"');
    expect(html).toContain('data-i18n="trustNoSignup"');
    expect(html).toContain('connect-src \'none\'');
    expect(html).not.toMatch(/qrcode-monkey|the-qrcode-generator|goqr\.me|me-qr\.com|qr-code-generator\.com/i);
  });
});
