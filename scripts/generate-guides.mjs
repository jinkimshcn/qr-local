import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDES } from '../src/guides-data.ts';
import { CSP_POLICY, SISTER_LINKS, sisterHref, storeFooterHref } from '../src/lib/site.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://jinkimshcn.github.io/qr-local';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pageUrl(slug) {
  return `${origin}/guides/${slug}.html`;
}

function renderGuide(guide) {
  const pair = GUIDES.find((item) => item.slug === guide.pair);
  const related = GUIDES.filter((item) => item.lang === guide.lang && item.slug !== guide.slug).slice(0, 3);
  const home = `../?lang=${guide.lang}`;
  const tool = `../?tab=${guide.tab}&lang=${guide.lang}`;
  const langSwitch = pair
    ? `<a class="lang-btn" href="./${pair.slug}.html">${pair.lang === 'ko' ? '한국어' : 'English'}</a>`
    : '';
  const faqJson = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: guide.lang,
    url: pageUrl(guide.slug),
    mainEntity: guide.faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a }
    }))
  };
  const privacy =
    guide.lang === 'ko'
      ? '100% 로컬 처리 · 만료 없는 정적 QR · 서버 전송 0건'
      : '100% Local · Static QR Never Expires · Zero Server Uploads';

  return `<!DOCTYPE html>
<html lang="${guide.lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${escapeHtml(guide.title)} · QRLocal</title>
    <meta name="description" content="${escapeHtml(guide.description)}" />
    <meta name="robots" content="index,follow" />
    <meta http-equiv="Content-Security-Policy" content="${CSP_POLICY}" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <meta name="theme-color" content="#0b0d11" />
    <link rel="canonical" href="${pageUrl(guide.slug)}" />
    <link rel="alternate" hreflang="${guide.lang}" href="${pageUrl(guide.slug)}" />
    <link rel="alternate" hreflang="${pair?.lang || 'en'}" href="${pageUrl(pair?.slug || guide.slug)}" />
    <link rel="alternate" hreflang="x-default" href="${pageUrl(guide.lang === 'en' ? guide.slug : pair?.slug || guide.slug)}" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${pageUrl(guide.slug)}" />
    <meta property="og:title" content="QRLocal" />
    <meta property="og:description" content="${escapeHtml(guide.description)}" />
    <meta property="og:locale" content="${guide.lang === 'ko' ? 'ko_KR' : 'en_US'}" />
    <meta property="og:image" content="${origin}/og.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(guide.title)}" />
    <meta name="twitter:description" content="${escapeHtml(guide.description)}" />
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="../src/styles.css" />
    <script type="application/ld+json">${JSON.stringify(faqJson)}</script>
  </head>
  <body class="guide-page">
    <a class="skip" href="#guide-main">${guide.lang === 'ko' ? '가이드로 건너뛰기' : 'Skip to guide'}</a>
    <header class="topbar">
      <div class="wrap topbar-inner">
        <div class="brand-block">
          <a class="brand" href="${home}">QRLocal</a>
          <div class="privacy">${privacy}</div>
        </div>
        <div class="top-actions">
          <span class="badge">${guide.lang === 'ko' ? '실행 중 네트워크 요청 없음' : 'No runtime network calls'}</span>
          ${langSwitch}
        </div>
      </div>
    </header>
    <main class="wrap" id="guide-main" tabindex="-1">
      <article class="landing">
        <p class="landing-kicker">${escapeHtml(guide.kicker)}</p>
        <h1>${escapeHtml(guide.title)}</h1>
        <p class="landing-lead">${escapeHtml(guide.lead)}</p>
        <p class="landing-actions">
          <a class="btn btn-primary jump-btn" href="${tool}">${escapeHtml(guide.cta)}</a>
          <a class="btn" href="${home}">QRLocal</a>
        </p>
        <section>
          <h2>${guide.lang === 'ko' ? '자주 생기는 원인' : 'Top 3 root causes'}</h2>
          <div class="cause-grid">
            ${guide.causes
              .map(
                (cause, index) => `<article class="cause-card">
              <h3>${escapeHtml(cause.title)}</h3>
              <p>${escapeHtml(cause.body)}</p>
              <p class="cause-index">${guide.lang === 'ko' ? '원인' : 'Cause'} ${index + 1}</p>
            </article>`
              )
              .join('\n')}
          </div>
        </section>
        <section>
          <h2>${guide.lang === 'ko' ? '로컬에서 처리하는 방법' : 'How to do this locally'}</h2>
          <ol class="steps">
            ${guide.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('\n')}
          </ol>
        </section>
        <section class="faq">
          <h2>FAQ</h2>
          ${guide.faqs
            .map(
              (item) => `<details>
            <summary>${escapeHtml(item.q)}</summary>
            <p>${escapeHtml(item.a)}</p>
          </details>`
            )
            .join('\n')}
        </section>
        <nav class="related-guides" aria-label="${guide.lang === 'ko' ? '관련 가이드' : 'Related guides'}">
          <h2>${guide.lang === 'ko' ? '관련 가이드' : 'Related guides'}</h2>
          <ul>
            ${related.map((item) => `<li><a href="./${item.slug}.html">${escapeHtml(item.title)}</a></li>`).join('\n')}
            <li><a href="${home}">${guide.lang === 'ko' ? 'QRLocal 홈' : 'Back to QRLocal home'}</a></li>
          </ul>
        </nav>
      </article>
    </main>
    <footer class="footer">
      <div class="wrap">
        ${guide.lang === 'ko' ? 'QRLocal은 내용, 이미지, CSV를 서버로 보내지 않습니다.' : 'QRLocal never uploads payloads, images, or CSV files.'}
        <nav class="footer-links" aria-label="${guide.lang === 'ko' ? '같은 로컬 도구' : 'Sister local tools'}">
        ${SISTER_LINKS.map(
          (item) =>
            `<a href="${sisterHref(item.href, guide.lang, 'footer')}" target="_blank" rel="noopener noreferrer">${item.label}</a>`
        ).join('\n        ')}
        <a href="${storeFooterHref(guide.lang)}" target="_blank" rel="noopener noreferrer">${guide.lang === 'ko' ? '무료 B2B 딜 트래커 스타터 ($0+)' : 'Free B2B deal tracker starter ($0+)'}</a>
        </nav>
      </div>
    </footer>
  </body>
</html>
`;
}

mkdirSync(resolve(root, 'guides'), { recursive: true });
mkdirSync(resolve(root, 'public'), { recursive: true });

for (const guide of GUIDES) {
  writeFileSync(resolve(root, 'guides', `${guide.slug}.html`), renderGuide(guide));
}

const urls = [`${origin}/`, ...GUIDES.map((guide) => pageUrl(guide.slug))];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`;
writeFileSync(resolve(root, 'public', 'sitemap.xml'), sitemap);
writeFileSync(
  resolve(root, 'public', 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`
);

console.log(`Generated ${GUIDES.length} guides, sitemap, and robots.txt`);
