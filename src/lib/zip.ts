import JSZip from 'jszip';
import { buildManifestCsv, parseBulkCsv, safeFileStem, type BulkRow } from './csv';
import { qrToPngBlob } from './render';
import type { QrOptions } from './qr';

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
  for (let i = 0; i < parsed.rows.length; i += 1) {
    const row = parsed.rows[i];
    const file = `${safeFileStem(row.label, i)}.png`;
    const blob = await qrToPngBlob({ ...style, text: row.content, badge: '' }, 512);
    const dataUrl = await blobToDataUrl(blob);
    items.push({ ...row, file, dataUrl });
  }
  return { ok: true, truncated: parsed.truncated, items };
}

export async function buildBulkZip(
  items: BulkPreviewItem[],
  style: Omit<QrOptions, 'text' | 'badge'>
): Promise<Blob> {
  const zip = new JSZip();
  const manifestRows = [];
  for (const item of items) {
    const blob = await qrToPngBlob({ ...style, text: item.content, badge: '' }, 1024);
    zip.file(item.file, blob);
    manifestRows.push(item);
  }
  zip.file('manifest.csv', buildManifestCsv(manifestRows));
  return zip.generateAsync({ type: 'blob' });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
