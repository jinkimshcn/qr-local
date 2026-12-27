# QRLocal

100% browser-local QR code, barcode, and bulk CSV-to-QR studio. Static codes never expire. Nothing is uploaded.

Live site: [https://jinkimshcn.github.io/qr-local/](https://jinkimshcn.github.io/qr-local/)

**100% Local · Static QR Never Expires · Zero Server Uploads**  
**100% 로컬 처리 · 만료 없는 정적 QR · 서버 전송 0건**

## Tools

- URL & Text QR (`?tab=qr`)
- Wi-Fi, vCard, SMS, Email, Calendar QR (`?tab=structured`)
- Barcode generator (`?tab=barcode`)
- Bulk CSV → QR ZIP (`?tab=bulk`)
- Offline QR & barcode decoder (`?tab=scan`)

Korean is the default language. Language is stored in `localStorage` and synced with `?lang=en|ko`.

## Develop

```bash
npm install
npm test
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

All QR, barcode, ZIP, and decode work stays in the browser. Runtime pages make no third-party network calls.
