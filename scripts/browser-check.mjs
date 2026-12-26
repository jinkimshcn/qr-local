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

await page.goto(`${origin}/qr-local/?lang=en&tab=qr`, { waitUntil: 'networkidle' });
await page.waitForSelector('#qr-canvas');
const badge = await page.locator('#privacy-badge').textContent();
if (!badge?.includes('100% Local')) throw new Error('privacy badge missing');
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

await page.click('#tab-scan');
const decoded = await page.evaluate(async (dataUrl) => {
  const blob = await (await fetch(dataUrl)).blob();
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

await page.goto(`${origin}/qr-local/guides/free-static-qr-code-never-expires.html`, { waitUntil: 'networkidle' });
const title = await page.title();
if (!title.includes('Static QR')) throw new Error(`guide title: ${title}`);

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
console.log('browser check passed: 0 console errors, 0 external requests');
