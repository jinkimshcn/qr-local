import JSZip from 'jszip';
import { buildManifestCsv, parseBulkCsv, safeFileStem, type BulkRow } from './csv';
import { qrToPngBlob, qrToPngDataUrl } from './render-qr';
import type { QrOptions } from './qr';
import { yieldToMain } from './yield';

export interface BulkPreviewItem extends BulkRow {
  file: string;
  dataUrl: string;
}

export async function generateBulkPreview(
  csvText: string,
  style: Omit<QrOptions, 'text' | 'badge'>
): Promise<{ ok: boolean; error?: string; truncated: boolean; items: BulkPreviewItem[] }> {
  const parsed = parseBulkCsv(csvText);
  if (!parsed.ok) return { ok: false, error: parsed.error, truncated: false, items: [] };
  const items: BulkPreviewItem[] = [];
  let deadline = performance.now() + 50;
  for (let i = 0; i < parsed.rows.length; i += 1) {
    const row = parsed.rows[i];
    const file = `${safeFileStem(row.label, i)}.png`;
    const dataUrl = await qrToPngDataUrl({ ...style, text: row.content, badge: '' }, 512);
    items.push({ ...row, file, dataUrl });
    if (performance.now() >= deadline) {
      await yieldToMain();
      deadline = performance.now() + 50;
    }
  }
  return { ok: true, truncated: parsed.truncated, items };
}

export async function buildBulkZip(
  items: BulkPreviewItem[],
  style: Omit<QrOptions, 'text' | 'badge'>
): Promise<Blob> {
  const zip = new JSZip();
  const manifestRows = [];
  let deadline = performance.now() + 50;
  for (const item of items) {
    const blob = await qrToPngBlob({ ...style, text: item.content, badge: '' }, 1024);
    zip.file(item.file, blob);
    manifestRows.push(item);
    if (performance.now() >= deadline) {
      await yieldToMain();
      deadline = performance.now() + 50;
    }
  }
  zip.file('manifest.csv', buildManifestCsv(manifestRows));
  return zip.generateAsync({ type: 'blob' });
}
