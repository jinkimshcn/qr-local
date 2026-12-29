# QRLocal benchmark

Research date: 2026-12-29. Live baseline: https://jinkimshcn.github.io/qr-local/

This note compares QRLocal with popular free QR generators that do the same job: paste content, get a static or downloadable code, including vCard / business-card payloads. Competitor names and URLs appear here for research only. Product UI copy, layout, icons, and assets stay original.

## Competitors

| Tool | URL | Why it is in the set |
| --- | --- | --- |
| QRCode Monkey | https://www.qrcode-monkey.com/ | Long-running free static generator; URL, text, Wi-Fi, vCard; no account for basic use |
| The QR Code Generator | https://www.the-qrcode-generator.com/ | High-visibility free static generator with contact/vCard types and a live preview |
| QR Code Generator (QRCG) | https://www.qr-code-generator.com/ | Well-known free static URL / vCard / Wi-Fi generator |
| goQR.me | https://goqr.me/ | Classic free generator with live preview, vCard, and no-registration downloads |
| ME-QR | https://me-qr.com/ | Highest-traffic free QR site in recent public traffic comparisons; type chips and a first-screen generator |

## Comparison

| Dimension | What popular tools do well | What QRLocal lacked on the live baseline |
| --- | --- | --- |
| First-screen message | A benefit headline plus a one-line subhead: free, fast, no account, or never-expires static codes. The brand name is secondary. | `h1` was the product name. The subhead described features, not the visitor outcome. |
| First action | Type chips, a paste/URL field, and a preview sit in the first viewport. Several tools prefill a sample URL so a code is already visible. | The URL field was present, but error-correction, colors, quiet zone, and badge sat between the field and the result. On 390×844 the preview was entirely below the fold. |
| Examples / sample data | Prefill, placeholder hints such as a sample URL, or type templates. One click or zero clicks produces a real code. | The QR field started with `https://example.com`, but there was no explicit “try an example” control. Bulk CSV already had a sample button; the main QR and vCard paths did not. |
| Trust signals | Free / no-signup / never-expires claims sit next to the generator. Privacy notes appear near the input on tools that keep data local or unstored. | QRLocal’s strongest differentiator — 100% local, zero uploads — lived in a small header badge and a second network badge. The hero did not repeat it. |
| Result presentation | Preview is a first-class panel: large code, download beside it, empty or placeholder state before input. | Desktop preview was solid. Mobile required scrolling past styling controls. Empty content showed a terse status line rather than a designed empty preview. |
| Mobile 390×844 | Compact header, horizontal type chips, input then preview without a long settings stack. | Header stacked into three rows. Tabs wrapped. Settings filled the first screen. Preview appeared only after a scroll. |
| Visual polish | Clear hierarchy, generous preview, collapsed advanced options, obvious primary buttons. | Dark theme was consistent, but the first screen read like a settings form. Spacing and tap targets were already acceptable; hierarchy was the gap. |

## Patterns worth adopting (structure only)

1. Benefit headline in the first three seconds, with the brand as a kicker.
2. One obvious first action: paste field plus a sample/example control that yields a real code immediately.
3. Live preview treated as the result, visible without scrolling on desktop and reachable on the first mobile screen.
4. Advanced styling collapsed until asked for.
5. Trust chips near the headline: local-only, no signup, static / never expires.
6. Compact mobile chrome and horizontally scrollable tool tabs.
7. Designed empty and error states in the preview, not only a status string.

## What we changed

Mapped to the findings above:

- Replaced the brand-only `h1` with a benefit headline and a short subhead in KR and EN.
- Added a trust row under the hero (local processing, no signup, static codes that do not expire) while keeping the existing header privacy badge.
- Added **Try an example** on the URL/text QR panel. It fills a sample URL and redraws the preview immediately.
- Added **Try a sample card** on the vCard form so the business-card path has the same one-click result.
- Kept **Try an example** next to the input as a ghost button, and moved the single filled download CTA into the preview panel.
- Collapsed style / error-correction controls.
- Reordered the mobile layout so the preview follows the first action instead of sitting under the full settings stack.
- After an example result appears, the preview scrolls into view so the code and download buttons share one screen.
- Tightened the mobile header, made tool tabs a single scrollable row, kept Korean copy on `word-break: keep-all`, and stopped action rows from leaving a single orphaned button.
- Left Gumroad CTA count, UTM mapping, language behavior, sister links, CSP, and local-only runtime unchanged.

## Guardrails kept

- Browser-local runtime, CSP `connect-src 'none'`, no third-party fonts or CDNs.
- Existing KR default, `?lang=en`, Gumroad starter URLs, sister-tool links, canonical / robots / sitemap / GSC meta.
- No competitor names, logos, screenshots, or marketing sentences in the product UI.
