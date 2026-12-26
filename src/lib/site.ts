export const SITE_ORIGIN = 'https://jinkimshcn.github.io/qr-local';
export const APP_NAME = 'QRLocal';
export const LANG_KEY = 'qrlocal-lang';
export const TABS = ['qr', 'structured', 'barcode', 'bulk', 'scan'] as const;
export type TabId = (typeof TABS)[number];
export type Lang = 'en' | 'ko';

export const SISTER_LINKS = [
  { href: 'https://jinkimshcn.github.io/sheetfix-local/', label: 'SheetFix Local' },
  { href: 'https://jinkimshcn.github.io/devclean-local/', label: 'DevClean Local' },
  { href: 'https://jinkimshcn.github.io/imgclean-local/', label: 'ImgClean Local' },
  { href: 'https://jinkimshcn.github.io/pdf-local/', label: 'PDF Local' },
  { href: 'https://jinkim6.gumroad.com', label: 'Gumroad Store' }
] as const;
