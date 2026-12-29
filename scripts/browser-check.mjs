import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const dist = resolve('dist');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json'
};

const KR_RESULT =
  'https://jinkim6.gumroad.com/l/2027-kr-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=result_cta&utm_campaign=b2b_starter_free&utm_content=kr';
const KR_FOOTER =
  'https://jinkim6.gumroad.com/l/2027-kr-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=footer_cta&utm_campaign=b2b_starter_free&utm_content=kr';
const EN_RESULT =
  'https://jinkim6.gumroad.com/l/2027-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=result_cta&utm_campaign=b2b_starter_free&utm_content=en';
const EN_FOOTER =
  'https://jinkim6.gumroad.com/l/2027-free-b2b-deal-tracker-starter?utm_source=qr-local&utm_medium=footer_cta&utm_campaign=b2b_starter_free&utm_content=en';
const KR_RESULT_COPY = '무료 B2B 딜 트래커 스타터 받기 ($0+)';
const KR_FOOTER_COPY = '무료 B2B 딜 트래커 스타터 ($0+)';
const EN_RESULT_COPY = 'Get the free B2B deal tracker starter ($0+)';
const EN_FOOTER_COPY = 'Free B2B deal tracker starter ($0+)';
const SISTERS = ['SheetFix Local', 'DevClean Local', 'ImgClean Local', 'PDF Local', 'K-Beauty Local'];

function serve() {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      const prefix = '/qr-local';
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === prefix) pathname = `${prefix}/`;
      if (pathname.startsWith(`${prefix}/`)) pathname = pathname.slice(prefix.length) || '/';
      let file = join(dist, pathname);
      if (pathname.endsWith('/')) file = join(file, 'index.html');
      if (!existsSync(file) || statSync(file).isDirectory()) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
      res.end(readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolveServer(server));
  });
}

function isBareStoreHome(href) {
  try {
    const url = new URL(href);
    return url.hostname === 'jinkim6.gumroad.com' && (url.pathname === '/' || url.pathname === '');
  } catch {
    return false;
  }
}

async function collectHomeState(page) {
  return page.evaluate(() => {
    const hrefs = [...document.querySelectorAll('a[href]')].map((node) => node.href);
    return {
      hrefs,
      footer: document.getElementById('cta-store-footer')?.getAttribute('href') || '',
      footerCopy: document.getElementById('cta-store-footer')?.textContent || '',
      result: document.getElementById('cta-store-result')?.getAttribute('href') || '',
      resultCopy: document.getElementById('cta-store-result')?.textContent || '',
      sisterLabels: [...document.querySelectorAll('#footer-links a')].map((node) => node.textContent || ''),
      htmlLang: document.documentElement.lang,
      badge: document.getElementById('privacy-badge')?.textContent || ''
    };
  });
}

function assertStarterState(state, lang) {
  const footer = lang === 'en' ? EN_FOOTER : KR_FOOTER;
  const result = lang === 'en' ? EN_RESULT : KR_RESULT;
  const footerCopy = lang === 'en' ? EN_FOOTER_COPY : KR_FOOTER_COPY;
  const resultCopy = lang === 'en' ? EN_RESULT_COPY : KR_RESULT_COPY;
  if (state.footer !== footer) throw new Error(`${lang} footer href: ${state.footer}`);
  if (state.result !== result) throw new Error(`${lang} result href: ${state.result}`);
  if (state.footerCopy !== footerCopy) throw new Error(`${lang} footer copy: ${state.footerCopy}`);
  if (state.resultCopy !== resultCopy) throw new Error(`${lang} result copy: ${state.resultCopy}`);
  for (const label of SISTERS) {
    if (!state.sisterLabels.includes(label)) throw new Error(`footer missing ${label}: ${state.sisterLabels.join(', ')}`);
  }
  const storeHome = state.hrefs.filter((href) => isBareStoreHome(href));
  if (storeHome.length) throw new Error(`store-home links: ${storeHome.join(', ')}`);
  if (state.hrefs.some((href) => /coupang|amazon|affiliate/i.test(href))) {
    throw new Error('affiliate link found');
  }
}

async function measureCls(page) {
  return page.evaluate(() => window.__cls || 0);
}

const server = await serve();
const { port } = server.address();
const origin = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const consoleErrors = [];
const external = [];
const cookies = [];
const clsReport = {};

async function openPage(viewport) {
  const context = await browser.newContext({ viewport, locale: 'en-US' });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(String(error)));
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('blob:') && !url.startsWith('data:')) {
      external.push(url);
    }
  });
  await page.addInitScript(() => {
    window.__longTasks = [];
    window.__cls = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__longTasks.push(Math.round(entry.duration));
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      // Long Task API is Chromium-only; skip if unavailable.
    }
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      // Layout Instability API may be unavailable.
    }
  });
  return { context, page };
}

async function verifyHome({ viewport, path, lang, label }) {
  const { context, page } = await openPage(viewport);
  const response = await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
  if (!response || response.status() !== 200) throw new Error(`${label} HTTP ${response?.status()}`);
  await page.waitForSelector('#qr-canvas');
  await page.waitForFunction(() => Boolean(document.getElementById('qr-payload')?.textContent));
  await page.waitForTimeout(400);

  const html = await page.content();
  for (const slug of ['sheetfix-local', 'devclean-local', 'imgclean-local', 'pdf-local', 'kbeauty-local']) {
    if (!html.includes(slug)) throw new Error(`${label} missing sister ${slug} in rendered HTML`);
  }
  if (!html.includes('cta-store-footer') || !html.includes('cta-store-result')) {
    throw new Error(`${label} missing Gumroad CTA in rendered HTML`);
  }

  const state = await collectHomeState(page);
  assertStarterState(state, lang);
  if (lang === 'ko' && !state.badge.includes('100% 로컬')) throw new Error(`${label} Korean badge missing`);
  if (lang === 'en' && !state.badge.includes('100% Local')) throw new Error(`${label} English badge missing`);

  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  if (!csp?.includes("connect-src 'none'")) throw new Error(`CSP missing connect-src none: ${csp}`);

  const longTasks = await page.evaluate(() => window.__longTasks || []);
  if (longTasks.some((duration) => duration > 50)) {
    throw new Error(`${label} long tasks on load: ${longTasks.join(', ')}`);
  }
  const cls = await measureCls(page);
  clsReport[label] = Number(cls.toFixed(4));
  if (cls > 0.02) throw new Error(`${label} CLS ${cls}`);

  if (viewport.width === 390) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    if (overflow) throw new Error(`${label} mobile horizontal overflow`);
    const headerH = await page.locator('.topbar').evaluate((node) => node.getBoundingClientRect().height);
    if (headerH > 80) throw new Error(`${label} mobile header ${headerH}px`);
    const headerLines = await page.evaluate(() => {
      const brand = document.querySelector('.brand')?.getBoundingClientRect();
      const lang = document.querySelector('.top-actions')?.getBoundingClientRect();
      const privacy = document.getElementById('privacy-badge')?.getBoundingClientRect();
      if (!brand || !lang || !privacy) return 99;
      const sameRow = brand.top < lang.bottom && lang.top < brand.bottom;
      const privacyBelow = privacy.top >= Math.max(brand.bottom, lang.bottom) - 2;
      const privacyOneLine = privacy.height <= 24;
      return sameRow && privacyBelow && privacyOneLine ? 2 : 3;
    });
    if (headerLines > 2) throw new Error(`${label} mobile header is more than 2 lines`);
    const chipCount = await page.locator('.trust-row li').count();
    if (chipCount > 3) throw new Error(`${label} trust chips: ${chipCount}`);
    if (await page.locator('.hero .badge, .hero-kicker, [data-i18n="noNetwork"]').count()) {
      throw new Error(`${label} extra hero trust badge still present`);
    }
    const badgeGap = await page.evaluate(() => {
      const badge = document.getElementById('privacy-badge');
      if (!badge) return 0;
      const range = document.createRange();
      range.selectNodeContents(badge);
      const text = range.getBoundingClientRect();
      return Math.min(badge.getBoundingClientRect().left, innerWidth - badge.getBoundingClientRect().right, innerWidth - text.right);
    });
    if (badgeGap < 16) throw new Error(`${label} header badge right gap ${badgeGap}px`);
    const canvasTop = await page.locator('#qr-canvas').evaluate((node) => node.getBoundingClientRect().top);
    if (canvasTop >= 844) throw new Error(`${label} QR preview starts below the first screen: ${canvasTop}`);
  }

  cookies.push(...(await context.cookies()));
  await context.close();
}

await verifyHome({
  viewport: { width: 1280, height: 800 },
  path: '/qr-local/',
  lang: 'ko',
  label: 'desktop-kr-default'
});
await verifyHome({
  viewport: { width: 1280, height: 800 },
  path: '/qr-local/?lang=en',
  lang: 'en',
  label: 'desktop-en'
});
await verifyHome({
  viewport: { width: 390, height: 844 },
  path: '/qr-local/',
  lang: 'ko',
  label: 'mobile-kr-default'
});
await verifyHome({
  viewport: { width: 390, height: 844 },
  path: '/qr-local/?lang=en',
  lang: 'en',
  label: 'mobile-en'
});

const { context, page } = await openPage({ width: 1280, height: 800 });
const homeResponse = await page.goto(`${origin}/qr-local/?lang=en&tab=qr`, { waitUntil: 'networkidle' });
if (!homeResponse || homeResponse.status() !== 200) throw new Error(`home HTTP ${homeResponse?.status()}`);
await page.waitForSelector('#qr-canvas');
await page.waitForFunction(() => Boolean(document.getElementById('qr-payload')?.textContent));

const referrer = await page.locator('meta[name="referrer"]').getAttribute('content');
if (referrer !== 'strict-origin-when-cross-origin') throw new Error(`referrer policy: ${referrer}`);
const robots = await page.locator('meta[name="robots"]').getAttribute('content');
if (robots !== 'index,follow') throw new Error(`robots: ${robots}`);
const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
if (canonical !== 'https://jinkimshcn.github.io/qr-local/') throw new Error(`canonical: ${canonical}`);
const gsc = await page.locator('meta[name="google-site-verification"]').getAttribute('content');
if (!gsc) throw new Error('google-site-verification missing');
const skipTarget = await page.locator('#tool').getAttribute('tabindex');
if (skipTarget !== '-1') throw new Error('skip target missing tabindex=-1');
if ((await page.locator('nav').count()) < 1) throw new Error('nav landmark missing');
if ((await page.locator('[aria-live="polite"]').count()) < 1) throw new Error('aria-live polite missing');
if ((await page.locator('[role="alert"]').count()) < 1) throw new Error('role=alert missing');

assertStarterState(await collectHomeState(page), 'en');

await page.click('#lang-ko');
await page.waitForTimeout(150);
assertStarterState(await collectHomeState(page), 'ko');
await page.click('#lang-en');
await page.waitForTimeout(150);
assertStarterState(await collectHomeState(page), 'en');
const langCls = await measureCls(page);
clsReport['desktop-en-lang-toggle'] = Number(langCls.toFixed(4));
if (langCls > 0.02) throw new Error(`desktop-en-lang-toggle CLS ${langCls}`);

await page.fill('#qr-text', '');
await page.waitForSelector('#qr-empty:not([hidden])');
const emptyCopy = await page.locator('#qr-empty').textContent();
if (!emptyCopy) throw new Error('empty preview copy missing');

await page.click('#qr-example');
await page.waitForFunction(() => (document.getElementById('qr-payload')?.textContent || '').includes('qrlocal-example'));
const exampleReady = await page.locator('#qr-ready').isVisible();
if (!exampleReady) throw new Error('example button did not restore the ready preview');
const exampleCls = await measureCls(page);
clsReport['desktop-en-example'] = Number(exampleCls.toFixed(4));
if (exampleCls > 0.02) throw new Error(`desktop-en-example CLS ${exampleCls}`);
const desktopScroll = await page.evaluate(() => ({
  scrollY: window.scrollY,
  h1Top: document.querySelector('.hero h1')?.getBoundingClientRect().top ?? -1
}));
if (desktopScroll.scrollY > 1) throw new Error(`desktop example scrolled ${desktopScroll.scrollY}px`);
if (desktopScroll.h1Top < 64) throw new Error(`desktop example cut the H1: ${desktopScroll.h1Top}`);
const exampleCanvas = await page.locator('#qr-canvas').evaluate((canvas) => canvas.toDataURL('image/png'));
if (!exampleCanvas.startsWith('data:image/png')) throw new Error('example button did not draw a QR');

async function assertNoHangul(label) {
  const text = await page.evaluate(() => document.body.innerText);
  const hit = text.match(/[\uAC00-\uD7A3\u3131-\u318E]/);
  if (hit) throw new Error(`${label} EN visible text contains Hangul: ${hit[0]}`);
}

async function assertResultActionsVisible(previewId, actionId, label) {
  await page.locator(`#${previewId}`).scrollIntoViewIfNeeded();
  const previewBox = await page.locator(`#${previewId}`).boundingBox();
  const actionBox = await page.locator(`#${actionId}`).boundingBox();
  const viewport = page.viewportSize();
  if (!previewBox || !actionBox || !viewport) throw new Error(`${label} missing result geometry`);
  const previewVisible = previewBox.y < viewport.height && previewBox.y + Math.min(previewBox.height, 80) > 0;
  const actionVisible = actionBox.y >= 0 && actionBox.y + actionBox.height <= viewport.height + 1;
  if (!previewVisible || !actionVisible) {
    throw new Error(`${label} result and action are not on one screen`);
  }
}

await assertNoHangul('qr-example');
await assertResultActionsVisible('qr-preview-card', 'qr-png', 'desktop-en-qr');

await page.fill('#qr-text', 'https://example.com/qrlocal-roundtrip');
await page.waitForTimeout(250);
const qrPng = await page.locator('#qr-canvas').evaluate((canvas) => canvas.toDataURL('image/png'));

await page.click('#tab-structured');
await page.waitForFunction(() => (document.getElementById('structured-payload')?.textContent || '').includes('QRLocal-Guest'));
await assertNoHangul('structured-wifi');
await page.click('[data-kind="vcard"]');
await page.waitForFunction(() => (document.getElementById('structured-payload')?.textContent || '').includes('Jin Kim'));
await assertNoHangul('structured-vcard');
await page.waitForTimeout(200);

await page.click('#tab-barcode');
await assertNoHangul('barcode-default');
await page.fill('#barcode-value', '590123412345');
await page.selectOption('#barcode-format', 'EAN13');
await page.waitForTimeout(200);
const barcodeStatus = await page.locator('#barcode-status').textContent();
if (!barcodeStatus?.toLowerCase().includes('check')) throw new Error(`barcode status: ${barcodeStatus}`);

await page.click('#tab-bulk');
await page.fill('#bulk-csv', 'label,content\nLobby Wi-Fi,WIFI:T:WPA;S:QRLocal-Guest;P:localonly1;H:false;;\nFront desk,https://example.com/desk\n');
await page.waitForSelector('.bulk-item');
await page.waitForSelector('#bulk-next:not([hidden])');
await assertNoHangul('bulk-filled');
const sheetfixCta = await page.locator('#cta-sheetfix').getAttribute('href');
const devcleanCta = await page.locator('#cta-devclean').getAttribute('href');
const resultStore = await page.locator('#cta-store-result').getAttribute('href');
if (!sheetfixCta?.includes('sheetfix-local') || !devcleanCta?.includes('devclean-local')) {
  throw new Error(`bulk sister CTA missing: ${sheetfixCta} ${devcleanCta}`);
}
if (resultStore !== EN_RESULT) throw new Error(`result store URL: ${resultStore}`);

await page.click('#lang-ko');
await page.waitForTimeout(150);
if ((await page.locator('#cta-store-result').getAttribute('href')) !== KR_RESULT) {
  throw new Error('KR toggle did not switch result CTA href');
}
if ((await page.locator('#cta-store-result').textContent()) !== KR_RESULT_COPY) {
  throw new Error('KR toggle did not switch result CTA copy');
}

await page.click('#tab-scan');
const decoded = await page.evaluate(async (dataUrl) => {
  const comma = dataUrl.indexOf(',');
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: 'image/png' });
  const file = new File([blob], 'roundtrip.png', { type: 'image/png' });
  const input = document.getElementById('scan-file');
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 800));
  return document.getElementById('scan-payload')?.textContent || '';
}, qrPng);
if (!decoded.includes('https://example.com/qrlocal-roundtrip')) {
  throw new Error(`decode roundtrip failed: ${decoded}`);
}

await page.setViewportSize({ width: 1280, height: 800 });
await page.goto(`${origin}/qr-local/?lang=en&tab=qr`, { waitUntil: 'networkidle' });
await page.waitForSelector('#qr-canvas');
const firstScreenPrimaries = await page.locator('.btn-primary').evaluateAll((nodes) =>
  nodes.filter((node) => {
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const panel = node.closest('[data-panel]');
    if (panel && panel.hasAttribute('hidden')) return false;
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.top < 800 && rect.bottom > 0;
  }).length
);
if (firstScreenPrimaries !== 1) throw new Error(`first screen primary CTA count: ${firstScreenPrimaries}`);
if (await page.locator('.hero-kicker').count()) throw new Error('duplicated brand kicker still present');
const exampleButtons = await page.locator('#qr-example, #vcard-example, #wifi-example, #barcode-example, #bulk-sample').count();
if (exampleButtons !== 1) throw new Error(`example entry points: ${exampleButtons}`);
if (await page.locator('[data-i18n="noNetwork"]').count()) throw new Error('extra gray network badge still present');

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${origin}/qr-local/?lang=en&tab=qr`, { waitUntil: 'networkidle' });
await page.click('#qr-example');
await page.waitForFunction(() => (document.getElementById('qr-payload')?.textContent || '').includes('qrlocal-example'));
const mobileExampleCls = await measureCls(page);
clsReport['mobile-en-example'] = Number(mobileExampleCls.toFixed(4));
if (mobileExampleCls > 0.02) throw new Error(`mobile-en-example CLS ${mobileExampleCls}`);
await assertResultActionsVisible('qr-preview-card', 'qr-png', 'mobile-en-qr');
const headerClearance = await page.evaluate(() => {
  const header = document.querySelector('.topbar')?.getBoundingClientRect();
  const card = document.getElementById('qr-preview-card')?.getBoundingClientRect();
  if (!header || !card) return -1;
  return card.top - header.bottom;
});
if (headerClearance < -1) throw new Error(`mobile result card covered by sticky header: ${headerClearance}`);
await assertNoHangul('mobile-qr-example');
const undersized = await page.evaluate(() => {
  const nodes = [...document.querySelectorAll('button, .btn, .tab, .file-btn, .kind-btn, .footer a')];
  return nodes
    .filter((node) => {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && (rect.height < 44 || rect.width < 44);
    })
    .map((node) => `${node.tagName}#${node.id || node.className}:${Math.round(node.getBoundingClientRect().width)}x${Math.round(node.getBoundingClientRect().height)}`);
});
if (undersized.length) throw new Error(`touch targets under 44px: ${undersized.join(', ')}`);

await page.goto(`${origin}/qr-local/guides/free-static-qr-code-never-expires.html`, { waitUntil: 'networkidle' });
const title = await page.title();
if (!title.includes('Static QR')) throw new Error(`guide title: ${title}`);
const guideCsp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
if (!guideCsp?.includes("connect-src 'none'")) throw new Error('guide CSP missing');
const guideSkip = await page.locator('#guide-main').getAttribute('tabindex');
if (guideSkip !== '-1') throw new Error('guide skip target missing tabindex=-1');
const guideSisters = await page.locator('footer a').allTextContents();
if (!guideSisters.includes('K-Beauty Local')) throw new Error('guide footer missing K-Beauty Local');
const guideStore = await page.locator('footer a[href*="gumroad.com"]').getAttribute('href');
if (guideStore !== EN_FOOTER) throw new Error(`guide store URL: ${guideStore}`);

await page.goto(`${origin}/qr-local/sitemap.xml`, { waitUntil: 'networkidle' });
const sitemap = await page.content();
const locCount = (sitemap.match(/<loc>/g) || []).length;
if (locCount !== 13) throw new Error(`sitemap urls: ${locCount}`);

cookies.push(...(await context.cookies()));
await context.close();
await browser.close();
server.close();

if (consoleErrors.length) {
  console.error(consoleErrors);
  throw new Error(`console errors: ${consoleErrors.length}`);
}
if (external.length) {
  console.error(external);
  throw new Error(`external requests: ${external.length}`);
}
if (cookies.length) {
  console.error(cookies);
  throw new Error(`cookies: ${cookies.length}`);
}
console.log(
  `browser check passed: 0 console errors, 0 external requests, 0 cookies, CLS ${JSON.stringify(clsReport)}`
);
