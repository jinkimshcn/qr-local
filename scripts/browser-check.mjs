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

const server = await serve();
const { port } = server.address();
const origin = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const page = await browser.newPage();
const consoleErrors = [];
const external = [];
const cookies = [];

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
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__longTasks.push(Math.round(entry.duration));
    }).observe({ type: 'longtask', buffered: true });
  } catch {
    // Long Task API is Chromium-only; skip if unavailable.
  }
});

await page.goto(`${origin}/qr-local/?lang=en&tab=qr`, { waitUntil: 'networkidle' });
await page.waitForSelector('#qr-canvas');
await page.waitForFunction(() => Boolean(document.getElementById('qr-payload')?.textContent));
const badge = await page.locator('#privacy-badge').textContent();
if (!badge?.includes('100% Local')) throw new Error('privacy badge missing');

const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
if (!csp?.includes("connect-src 'none'")) throw new Error(`CSP missing connect-src none: ${csp}`);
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

const sisterLabels = await page.locator('#footer-links a').allTextContents();
for (const label of ['SheetFix Local', 'DevClean Local', 'ImgClean Local', 'PDF Local', 'K-Beauty Local', 'Gumroad Store']) {
  if (!sisterLabels.includes(label)) throw new Error(`footer missing ${label}: ${sisterLabels.join(', ')}`);
}
const storeHref = await page.locator('#footer-links a', { hasText: 'Gumroad Store' }).getAttribute('href');
if (!storeHref?.includes('utm_source=qr-local') || !storeHref.includes('utm_medium=footer_cta') || !storeHref.includes('utm_campaign=store_home')) {
  throw new Error(`store UTM missing: ${storeHref}`);
}

const longTasks = await page.evaluate(() => window.__longTasks || []);
if (longTasks.some((duration) => duration > 50)) {
  throw new Error(`long tasks on load: ${longTasks.join(', ')}`);
}
await page.fill('#qr-text', 'https://example.com/qrlocal-roundtrip');
await page.waitForTimeout(250);
const qrPng = await page.locator('#qr-canvas').evaluate((canvas) => canvas.toDataURL('image/png'));

await page.click('#tab-structured');
await page.click('[data-kind="vcard"]');
await page.waitForTimeout(200);

await page.click('#tab-barcode');
await page.fill('#barcode-value', '590123412345');
await page.selectOption('#barcode-format', 'EAN13');
await page.waitForTimeout(200);
const barcodeStatus = await page.locator('#barcode-status').textContent();
if (!barcodeStatus?.toLowerCase().includes('check')) throw new Error(`barcode status: ${barcodeStatus}`);

await page.click('#tab-bulk');
await page.click('#bulk-sample');
await page.waitForSelector('.bulk-item');
await page.waitForSelector('#bulk-next:not([hidden])');
const sheetfixCta = await page.locator('#cta-sheetfix').getAttribute('href');
const devcleanCta = await page.locator('#cta-devclean').getAttribute('href');
const resultStore = await page.locator('#cta-store-result').getAttribute('href');
if (!sheetfixCta?.includes('sheetfix-local') || !devcleanCta?.includes('devclean-local')) {
  throw new Error(`bulk sister CTA missing: ${sheetfixCta} ${devcleanCta}`);
}
if (!resultStore?.includes('utm_medium=result_cta')) throw new Error(`result store UTM missing: ${resultStore}`);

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

await page.click('#lang-ko');
const krBadge = await page.locator('#privacy-badge').textContent();
if (!krBadge?.includes('100% 로컬')) throw new Error('Korean badge missing');

cookies.push(...(await page.context().cookies()));

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${origin}/qr-local/?lang=en&tab=qr`, { waitUntil: 'networkidle' });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
if (overflow) throw new Error('mobile horizontal overflow');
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

await page.goto(`${origin}/qr-local/sitemap.xml`, { waitUntil: 'networkidle' });
const sitemap = await page.content();
const locCount = (sitemap.match(/<loc>/g) || []).length;
if (locCount !== 13) throw new Error(`sitemap urls: ${locCount}`);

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
console.log('browser check passed: 0 console errors, 0 external requests, 0 cookies');
