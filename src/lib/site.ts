export const SITE_ORIGIN = 'https://jinkimshcn.github.io/qr-local';
export const APP_NAME = 'QRLocal';
export const LANG_KEY = 'qrlocal-lang';
export const TABS = ['qr', 'structured', 'barcode', 'bulk', 'scan'] as const;
export type TabId = (typeof TABS)[number];
export type Lang = 'en' | 'ko';

export const STORE_STARTER = {
  en: 'https://jinkim6.gumroad.com/l/2027-free-b2b-deal-tracker-starter',
  ko: 'https://jinkim6.gumroad.com/l/2027-kr-free-b2b-deal-tracker-starter'
} as const;

export const STORE_CAMPAIGN = 'b2b_starter_free';

export const SISTER_LINKS = [
  { href: 'https://jinkimshcn.github.io/sheetfix-local/', label: 'SheetFix Local', slug: 'sheetfix-local' },
  { href: 'https://jinkimshcn.github.io/devclean-local/', label: 'DevClean Local', slug: 'devclean-local' },
  { href: 'https://jinkimshcn.github.io/imgclean-local/', label: 'ImgClean Local', slug: 'imgclean-local' },
  { href: 'https://jinkimshcn.github.io/pdf-local/', label: 'PDF Local', slug: 'pdf-local' },
  { href: 'https://jinkimshcn.github.io/kbeauty-local/', label: 'K-Beauty Local', slug: 'kbeauty-local' }
] as const;

export const CSP_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'";

export function utmContent(lang: Lang): 'en' | 'kr' {
  return lang === 'ko' ? 'kr' : 'en';
}

export function withUtm(
  href: string,
  lang: Lang,
  medium: 'footer_cta' | 'result_cta' | 'sister_cta',
  campaign: string
): string {
  const url = new URL(href);
  url.searchParams.set('utm_source', 'qr-local');
  url.searchParams.set('utm_medium', medium);
  url.searchParams.set('utm_campaign', campaign);
  url.searchParams.set('utm_content', utmContent(lang));
  return url.toString();
}

export function storeProductHref(lang: Lang): string {
  return STORE_STARTER[lang];
}

export function storeFooterHref(lang: Lang): string {
  return withUtm(storeProductHref(lang), lang, 'footer_cta', STORE_CAMPAIGN);
}

export function storeResultHref(lang: Lang): string {
  return withUtm(storeProductHref(lang), lang, 'result_cta', STORE_CAMPAIGN);
}

export function sisterHref(href: string, lang: Lang, campaign: string): string {
  return withUtm(href, lang, 'sister_cta', campaign);
}

export function isBareStoreHome(href: string): boolean {
  try {
    const url = new URL(href);
    if (url.hostname !== 'jinkim6.gumroad.com') return false;
    return url.pathname === '/' || url.pathname === '';
  } catch {
    return false;
  }
}
