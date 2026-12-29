import './styles.css';
import { GUIDES } from './guides-data';
import { errorMessage, t, type StringKey } from './i18n';
import { isBarcodeFormat, validateBarcode, type BarcodeFormat } from './lib/barcode';
import { SAMPLE_BULK_CSV } from './lib/csv';
import { downloadBlob, downloadText } from './lib/download';
import { describePayload } from './lib/payload';
import { contrastRatio, validateQrOptions, type EccLevel, type QrOptions } from './lib/qr';
import { drawQrToCanvas, qrToPngBlob, qrToSvg } from './lib/render-qr';
import {
  LANG_KEY,
  SISTER_LINKS,
  TABS,
  sisterHref,
  storeFooterHref,
  storeResultHref,
  type Lang,
  type TabId
} from './lib/site';
import { encodeStructured, type StructuredKind } from './lib/structured';
import { yieldToMain } from './lib/yield';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

type BulkPreviewItem = {
  label: string;
  content: string;
  line: number;
  file: string;
  dataUrl: string;
};

let lang: Lang = 'ko';
let tab: TabId = 'qr';
let kind: StructuredKind = 'wifi';
let bulkItems: BulkPreviewItem[] = [];
let lastDecoded = '';
let announceTimer = 0;
let barcodeModule: Promise<typeof import('./lib/render-barcode')> | null = null;
let zipModule: Promise<typeof import('./lib/zip')> | null = null;

function isLang(value: string | null): value is Lang {
  return value === 'en' || value === 'ko';
}

function isTab(value: string | null): value is TabId {
  return Boolean(value && (TABS as readonly string[]).includes(value));
}

function readLang(): Lang {
  const params = new URLSearchParams(location.search);
  const fromQuery = params.get('lang');
  if (isLang(fromQuery)) return fromQuery;
  const stored = localStorage.getItem(LANG_KEY);
  if (isLang(stored)) return stored;
  return 'ko';
}

function readTab(): TabId {
  const fromQuery = new URLSearchParams(location.search).get('tab');
  return isTab(fromQuery) ? fromQuery : 'qr';
}

function syncUrl(): void {
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  url.searchParams.set('tab', tab);
  history.replaceState(null, '', url);
  localStorage.setItem(LANG_KEY, lang);
}

function applyI18n(): void {
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n as StringKey;
    if (key) node.textContent = t(lang, key);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((node) => {
    const key = node.dataset.i18nAria as StringKey;
    if (key) node.setAttribute('aria-label', t(lang, key));
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((node) => {
    const key = node.dataset.i18nPlaceholder as StringKey;
    if (key) node.placeholder = t(lang, key);
  });
  $('lang-en').setAttribute('aria-pressed', String(lang === 'en'));
  $('lang-ko').setAttribute('aria-pressed', String(lang === 'ko'));
}

function announce(message: string, tone: 'ok' | 'error' | 'warn' | '' = ''): void {
  window.clearTimeout(announceTimer);
  if (!message || message === '…') return;
  announceTimer = window.setTimeout(() => {
    const polite = $('live-polite');
    const alert = $('live-alert');
    if (tone === 'error') {
      polite.textContent = '';
      alert.textContent = message;
      return;
    }
    alert.textContent = '';
    polite.textContent = message;
  }, 350);
}

function setStatus(id: string, message: string, tone: 'ok' | 'error' | 'warn' | '' = ''): void {
  const node = $(id);
  node.textContent = message;
  node.className = `status${tone ? ` ${tone}` : ''}`;
  if (tone === 'error' || tone === 'warn' || (tone === 'ok' && message)) announce(message, tone);
}

function loadBarcode() {
  barcodeModule ??= import('./lib/render-barcode');
  return barcodeModule;
}

function loadZip() {
  zipModule ??= import('./lib/zip');
  return zipModule;
}

async function setTab(next: TabId): Promise<void> {
  tab = next;
  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((button) => {
    const selected = button.dataset.tab === tab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  document.querySelectorAll<HTMLElement>('[data-panel]').forEach((panel) => {
    const active = panel.dataset.panel === tab;
    panel.classList.toggle('active', active);
    panel.hidden = !active;
  });
  syncUrl();
  fitQrCanvas($('qr-canvas') as HTMLCanvasElement);
  fitQrCanvas($('structured-canvas') as HTMLCanvasElement);
  await renderActiveTab();
}

function setKind(next: StructuredKind): void {
  kind = next;
  document.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
  });
  document.querySelectorAll<HTMLElement>('[data-kind-form]').forEach((form) => {
    form.hidden = form.dataset.kindForm !== kind;
  });
  void renderStructured();
}

function qrStyle(): Omit<QrOptions, 'text'> {
  return {
    ecc: ($('qr-ecc') as HTMLSelectElement).value as EccLevel,
    fg: ($('qr-fg') as HTMLInputElement).value,
    bg: ($('qr-bg') as HTMLInputElement).value,
    margin: Number(($('qr-margin') as HTMLInputElement).value),
    badge: ($('qr-badge') as HTMLInputElement).value
  };
}

function currentQrOptions(): QrOptions {
  return { text: ($('qr-text') as HTMLTextAreaElement).value, ...qrStyle() };
}

const SAMPLE_QR_TEXT = 'https://example.com/qrlocal-example';
const SAMPLE_VCARD = {
  name: 'Sample Contact',
  phone: '+1 555 0100',
  email: 'hello@example.com',
  org: 'Example Studio',
  url: 'https://example.com/card'
};
const SAMPLE_WIFI = {
  ssid: 'QRLocal-Guest',
  password: 'localonly1'
};
const SAMPLE_BARCODE = 'QRLocal-128';

function revealOutput(id: string): void {
  $(id).scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
}

function setQrPreviewState(state: 'ready' | 'empty' | 'error'): void {
  const canvas = $('qr-canvas') as HTMLCanvasElement;
  const empty = $('qr-empty');
  const ready = $('qr-ready');
  const isEmpty = state !== 'ready';
  canvas.hidden = isEmpty;
  empty.hidden = !isEmpty;
  ready.hidden = state !== 'ready';
  if (state === 'empty') empty.textContent = t(lang, 'previewEmpty');
  if (state === 'error') empty.textContent = t(lang, 'errorEmpty');
}

function fitQrCanvas(canvas: HTMLCanvasElement): void {
  const size = Math.min(240, canvas.parentElement?.clientWidth || 240);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
}

async function renderQr(): Promise<void> {
  const options = currentQrOptions();
  const checked = validateQrOptions(options);
  $('qr-payload').textContent = options.text;
  if (!checked.ok) {
    const empty = checked.error === 'empty';
    setQrPreviewState(empty ? 'empty' : 'error');
    if (empty) $('qr-payload').textContent = '';
    setStatus('qr-status', empty ? t(lang, 'emptyPreview') : errorMessage(lang, checked.error), empty ? '' : 'error');
    return;
  }
  try {
    const canvas = $('qr-canvas') as HTMLCanvasElement;
    await drawQrToCanvas(canvas, options, 512);
    fitQrCanvas(canvas);
    setQrPreviewState('ready');
    const contrast = contrastRatio(options.fg, options.bg);
    if (contrast < 3) setStatus('qr-status', t(lang, 'lowContrast'), 'warn');
    else setStatus('qr-status', '', 'ok');
  } catch {
    setQrPreviewState('error');
    setStatus('qr-status', errorMessage(lang, 'empty'), 'error');
  }
}

function loadQrExample(): void {
  ($('qr-text') as HTMLTextAreaElement).value = SAMPLE_QR_TEXT;
  void renderQr().then(() => {
    setStatus('qr-status', t(lang, 'exampleLoaded'), 'ok');
    revealOutput('qr-preview-card');
  });
}

function loadVcardExample(): void {
  setKind('vcard');
  ($('vcard-name') as HTMLInputElement).value = SAMPLE_VCARD.name;
  ($('vcard-phone') as HTMLInputElement).value = SAMPLE_VCARD.phone;
  ($('vcard-email') as HTMLInputElement).value = SAMPLE_VCARD.email;
  ($('vcard-org') as HTMLInputElement).value = SAMPLE_VCARD.org;
  ($('vcard-url') as HTMLInputElement).value = SAMPLE_VCARD.url;
  void renderStructured().then(() => {
    setStatus('structured-status', t(lang, 'exampleLoaded'), 'ok');
    revealOutput('structured-preview-card');
  });
}

function loadWifiExample(): void {
  setKind('wifi');
  ($('wifi-ssid') as HTMLInputElement).value = SAMPLE_WIFI.ssid;
  ($('wifi-password') as HTMLInputElement).value = SAMPLE_WIFI.password;
  ($('wifi-auth') as HTMLSelectElement).value = 'WPA';
  ($('wifi-hidden') as HTMLInputElement).checked = false;
  void renderStructured().then(() => {
    setStatus('structured-status', t(lang, 'exampleLoaded'), 'ok');
    revealOutput('structured-preview-card');
  });
}

function loadBarcodeExample(): void {
  ($('barcode-format') as HTMLSelectElement).value = 'CODE128';
  ($('barcode-value') as HTMLInputElement).value = SAMPLE_BARCODE;
  void renderBarcode().then(() => {
    setStatus('barcode-status', t(lang, 'exampleLoaded'), 'ok');
    revealOutput('barcode-preview-card');
  });
}

function structuredData() {
  if (kind === 'wifi') {
    return {
      ssid: ($('wifi-ssid') as HTMLInputElement).value,
      password: ($('wifi-password') as HTMLInputElement).value,
      auth: ($('wifi-auth') as HTMLSelectElement).value as 'WPA' | 'WEP' | 'nopass',
      hidden: ($('wifi-hidden') as HTMLInputElement).checked
    };
  }
  if (kind === 'vcard') {
    return {
      name: ($('vcard-name') as HTMLInputElement).value,
      phone: ($('vcard-phone') as HTMLInputElement).value,
      email: ($('vcard-email') as HTMLInputElement).value,
      org: ($('vcard-org') as HTMLInputElement).value,
      url: ($('vcard-url') as HTMLInputElement).value
    };
  }
  if (kind === 'sms') {
    return {
      phone: ($('sms-phone') as HTMLInputElement).value,
      message: ($('sms-message') as HTMLTextAreaElement).value
    };
  }
  if (kind === 'email') {
    return {
      to: ($('email-to') as HTMLInputElement).value,
      subject: ($('email-subject') as HTMLInputElement).value,
      body: ($('email-body') as HTMLTextAreaElement).value
    };
  }
  return {
    title: ($('cal-title') as HTMLInputElement).value,
    start: ($('cal-start') as HTMLInputElement).value,
    end: ($('cal-end') as HTMLInputElement).value,
    location: ($('cal-location') as HTMLInputElement).value,
    description: ($('cal-description') as HTMLTextAreaElement).value
  };
}

async function renderStructured(): Promise<QrOptions | null> {
  const encoded = encodeStructured(kind, structuredData());
  if (!encoded.ok || !encoded.payload) {
    $('structured-payload').textContent = '';
    $('structured-ready').hidden = true;
    setStatus('structured-status', errorMessage(lang, encoded.error), 'error');
    return null;
  }
  const options: QrOptions = {
    text: encoded.payload,
    ecc: 'M',
    fg: '#111111',
    bg: '#ffffff',
    margin: 4,
    badge: ''
  };
  $('structured-payload').textContent = encoded.payload;
  const canvas = $('structured-canvas') as HTMLCanvasElement;
  await drawQrToCanvas(canvas, options, 512);
  fitQrCanvas(canvas);
  $('structured-ready').hidden = false;
  setStatus('structured-status', '', 'ok');
  return options;
}

function barcodeOptions() {
  const format = ($('barcode-format') as HTMLSelectElement).value;
  const value = ($('barcode-value') as HTMLInputElement).value;
  return {
    format: (isBarcodeFormat(format) ? format : 'CODE128') as BarcodeFormat,
    value,
    width: Number(($('barcode-width') as HTMLInputElement).value) || 2,
    height: Number(($('barcode-height') as HTMLInputElement).value) || 100,
    displayValue: ($('barcode-text') as HTMLInputElement).checked,
    fg: ($('barcode-fg') as HTMLInputElement).value,
    bg: '#ffffff'
  };
}

async function renderBarcode(): Promise<string | null> {
  const options = barcodeOptions();
  const checked = validateBarcode(options.format, options.value);
  if (!checked.ok || !checked.normalized) {
    setStatus('barcode-status', errorMessage(lang, checked.error, checked.expectedCheckDigit), 'error');
    return null;
  }
  try {
    const { drawBarcodeToCanvas } = await loadBarcode();
    drawBarcodeToCanvas($('barcode-canvas') as HTMLCanvasElement, { ...options, value: checked.normalized });
    const appended = checked.normalized !== options.value.trim() && checked.checkDigit;
    setStatus(
      'barcode-status',
      appended ? `${t(lang, 'checksumFixed')}: ${checked.checkDigit}` : t(lang, 'checksumOk'),
      'ok'
    );
    return checked.normalized;
  } catch {
    setStatus('barcode-status', t(lang, 'errorBarcode'), 'error');
    return null;
  }
}

function updateBulkNextStep(visible: boolean): void {
  const next = $('bulk-next');
  next.hidden = !visible;
  ($('cta-sheetfix') as HTMLAnchorElement).href = sisterHref(
    'https://jinkimshcn.github.io/sheetfix-local/',
    lang,
    'bulk_csv'
  );
  ($('cta-devclean') as HTMLAnchorElement).href = sisterHref(
    'https://jinkimshcn.github.io/devclean-local/',
    lang,
    'bulk_csv'
  );
  ($('cta-store-result') as HTMLAnchorElement).href = storeResultHref(lang);
}

async function renderBulk(): Promise<void> {
  const csv = ($('bulk-csv') as HTMLTextAreaElement).value;
  const grid = $('bulk-grid');
  grid.replaceChildren();
  bulkItems = [];
  updateBulkNextStep(false);
  if (!csv.trim()) {
    setStatus('bulk-status', t(lang, 'emptyPreview'));
    return;
  }
  setStatus('bulk-status', '…');
  const { generateBulkPreview } = await loadZip();
  const preview = await generateBulkPreview(csv, {
    ecc: 'M',
    fg: '#111111',
    bg: '#ffffff',
    margin: 4
  });
  if (!preview.ok) {
    setStatus('bulk-status', errorMessage(lang, preview.error), 'error');
    return;
  }
  bulkItems = preview.items;
  for (const item of preview.items) {
    const card = document.createElement('div');
    card.className = 'bulk-item';
    const img = document.createElement('img');
    img.src = item.dataUrl;
    img.alt = item.label;
    const label = document.createElement('span');
    label.textContent = item.label;
    card.append(img, label);
    grid.append(card);
  }
  const extra = preview.truncated ? ` · ${t(lang, 'truncated')}` : '';
  setStatus('bulk-status', `${preview.items.length} ${t(lang, 'rowsReady')}${extra}`, preview.truncated ? 'warn' : 'ok');
  updateBulkNextStep(preview.items.length > 0);
}

async function handleScanFile(file: Blob): Promise<void> {
  const preview = $('scan-preview') as HTMLImageElement;
  const url = URL.createObjectURL(file);
  preview.src = url;
  preview.hidden = false;
  setStatus('scan-status', '…');
  try {
    const { decodeImageFile } = await import('./lib/decode');
    const hit = await decodeImageFile(file);
    if (!hit) {
      lastDecoded = '';
      $('scan-payload').textContent = '';
      ($('scan-open') as HTMLAnchorElement).hidden = true;
      setStatus('scan-status', t(lang, 'errorScan'), 'error');
      return;
    }
    lastDecoded = hit.text;
    const described = describePayload(hit.text);
    $('scan-payload').textContent = `${hit.format}\n${described.fields.map((field) => `${field.label}: ${field.value}`).join('\n')}\n\n${hit.text}`;
    const open = $('scan-open') as HTMLAnchorElement;
    if (described.openUrl) {
      open.href = described.openUrl;
      open.hidden = false;
    } else {
      open.hidden = true;
    }
    setStatus('scan-status', hit.format, 'ok');
  } catch {
    setStatus('scan-status', t(lang, 'errorScan'), 'error');
  }
}

async function renderActiveTab(): Promise<void> {
  if (tab === 'qr') await renderQr();
  else if (tab === 'structured') await renderStructured();
  else if (tab === 'barcode') await renderBarcode();
  else if (tab === 'bulk' && ($('bulk-csv') as HTMLTextAreaElement).value.trim()) await renderBulk();
}

function fillGuides(): void {
  const list = $('guide-list');
  list.replaceChildren();
  for (const guide of GUIDES.filter((item) => item.lang === lang)) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = `./guides/${guide.slug}.html`;
    const title = document.createElement('span');
    title.textContent = guide.title;
    const detail = document.createElement('small');
    detail.textContent = guide.description;
    link.append(title, detail);
    li.append(link);
    list.append(li);
  }
}

function fillFooter(): void {
  const footer = $('footer-links');
  footer.replaceChildren();
  const sister = document.createElement('span');
  sister.textContent = `${t(lang, 'sister')}:`;
  footer.append(sister);
  for (const item of SISTER_LINKS) {
    const link = document.createElement('a');
    link.href = sisterHref(item.href, lang, 'footer');
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = item.label;
    footer.append(link);
  }
  const store = document.createElement('a');
  store.id = 'cta-store-footer';
  store.href = storeFooterHref(lang);
  store.target = '_blank';
  store.rel = 'noopener noreferrer';
  store.textContent = t(lang, 'store');
  footer.append(store);
  updateBulkNextStep(bulkItems.length > 0);
}

function defaultDateTimeLocal(offsetMinutes: number): string {
  const date = new Date(Date.now() + offsetMinutes * 60000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function bindTabs(): void {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  tabs.forEach((button) => {
    button.addEventListener('click', () => void setTab(button.dataset.tab as TabId));
    button.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(button);
      let next = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      const target = tabs[next];
      target.focus();
      void setTab(target.dataset.tab as TabId);
    });
  });
}

function bind(): void {
  bindTabs();
  $('lang-en').addEventListener('click', () => {
    lang = 'en';
    applyI18n();
    fillGuides();
    fillFooter();
    syncUrl();
    void renderActiveTab();
    if (!($('qr-text') as HTMLTextAreaElement).value.trim()) setQrPreviewState('empty');
  });
  $('lang-ko').addEventListener('click', () => {
    lang = 'ko';
    applyI18n();
    fillGuides();
    fillFooter();
    syncUrl();
    void renderActiveTab();
    if (!($('qr-text') as HTMLTextAreaElement).value.trim()) setQrPreviewState('empty');
  });

  ['qr-text', 'qr-ecc', 'qr-fg', 'qr-bg', 'qr-margin', 'qr-badge'].forEach((id) => {
    $(id).addEventListener('input', () => void renderQr());
  });
  $('qr-example').addEventListener('click', () => loadQrExample());
  $('vcard-example').addEventListener('click', () => loadVcardExample());
  $('wifi-example').addEventListener('click', () => loadWifiExample());
  $('barcode-example').addEventListener('click', () => loadBarcodeExample());
  $('qr-png').addEventListener('click', async () => {
    const options = currentQrOptions();
    if (!validateQrOptions(options).ok) return;
    downloadBlob(await qrToPngBlob(options, 1024), 'qrlocal.png');
  });
  $('qr-svg').addEventListener('click', async () => {
    const options = currentQrOptions();
    if (!validateQrOptions(options).ok) return;
    downloadText(await qrToSvg(options), 'qrlocal.svg', 'image/svg+xml');
  });

  document.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach((button) => {
    button.addEventListener('click', () => setKind(button.dataset.kind as StructuredKind));
  });
  document.querySelectorAll('#panel-structured input, #panel-structured select, #panel-structured textarea').forEach((node) => {
    node.addEventListener('input', () => void renderStructured());
  });
  $('structured-png').addEventListener('click', async () => {
    const options = await renderStructured();
    if (!options) return;
    downloadBlob(await qrToPngBlob(options, 1024), `qrlocal-${kind}.png`);
  });
  $('structured-svg').addEventListener('click', async () => {
    const options = await renderStructured();
    if (!options) return;
    downloadText(await qrToSvg(options), `qrlocal-${kind}.svg`, 'image/svg+xml');
  });

  ['barcode-format', 'barcode-value', 'barcode-width', 'barcode-height', 'barcode-fg', 'barcode-text'].forEach((id) => {
    $(id).addEventListener('input', () => void renderBarcode());
  });
  $('barcode-png').addEventListener('click', async () => {
    const normalized = await renderBarcode();
    if (!normalized) return;
    const { barcodeToPngBlob } = await loadBarcode();
    downloadBlob(await barcodeToPngBlob({ ...barcodeOptions(), value: normalized }), 'qrlocal-barcode.png');
  });
  $('barcode-svg').addEventListener('click', async () => {
    const normalized = await renderBarcode();
    if (!normalized) return;
    const { barcodeToSvg } = await loadBarcode();
    downloadText(barcodeToSvg({ ...barcodeOptions(), value: normalized }), 'qrlocal-barcode.svg', 'image/svg+xml');
  });

  let bulkTimer = 0;
  $('bulk-csv').addEventListener('input', () => {
    window.clearTimeout(bulkTimer);
    bulkTimer = window.setTimeout(() => void renderBulk(), 250);
  });
  $('bulk-file').addEventListener('change', async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    ($('bulk-csv') as HTMLTextAreaElement).value = await file.text();
    await renderBulk();
  });
  $('bulk-sample').addEventListener('click', () => {
    ($('bulk-csv') as HTMLTextAreaElement).value = SAMPLE_BULK_CSV;
    void renderBulk().then(() => revealOutput('bulk-preview-card'));
  });
  $('bulk-zip').addEventListener('click', async () => {
    if (!bulkItems.length) await renderBulk();
    if (!bulkItems.length) return;
    const { buildBulkZip } = await loadZip();
    const zip = await buildBulkZip(bulkItems, { ecc: 'M', fg: '#111111', bg: '#ffffff', margin: 4 });
    downloadBlob(zip, 'qrlocal-bulk.zip');
    updateBulkNextStep(true);
  });

  const drop = $('scan-drop');
  drop.addEventListener('dragover', (event) => {
    event.preventDefault();
    drop.classList.add('drag');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    drop.classList.remove('drag');
    const file = event.dataTransfer?.files[0];
    if (file) void handleScanFile(file);
  });
  $('scan-file').addEventListener('change', (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) void handleScanFile(file);
  });
  window.addEventListener('resize', () => {
    fitQrCanvas($('qr-canvas') as HTMLCanvasElement);
    fitQrCanvas($('structured-canvas') as HTMLCanvasElement);
  });
  window.addEventListener('paste', (event) => {
    if (tab !== 'scan') return;
    const file = [...(event.clipboardData?.items || [])]
      .find((item) => item.type.startsWith('image/'))
      ?.getAsFile();
    if (file) void handleScanFile(file);
  });
  $('scan-copy').addEventListener('click', async () => {
    if (!lastDecoded) return;
    await navigator.clipboard.writeText(lastDecoded);
    setStatus('scan-status', t(lang, 'copied'), 'ok');
  });
}

async function init(): Promise<void> {
  lang = readLang();
  tab = readTab();
  ($('cal-start') as HTMLInputElement).value = defaultDateTimeLocal(60);
  ($('cal-end') as HTMLInputElement).value = defaultDateTimeLocal(120);
  applyI18n();
  fillGuides();
  fillFooter();
  bind();
  await yieldToMain();
  await setTab(tab);
}

void init();
