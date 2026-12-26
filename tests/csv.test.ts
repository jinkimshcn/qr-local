import { describe, expect, it } from 'vitest';
import { buildManifestCsv, parseBulkCsv, safeFileStem, SAMPLE_BULK_CSV } from '../src/lib/csv';

describe('Bulk CSV parser', () => {
  it('parses a headered label,content file', () => {
    const result = parseBulkCsv(SAMPLE_BULK_CSV);
    expect(result.ok).toBe(true);
    expect(result.rows).toHaveLength(4);
    expect(result.rows[0]).toMatchObject({ label: 'Lobby Wi-Fi', content: 'WIFI:T:WPA;S:QRLocal-Guest;P:localonly1;H:false;;' });
  });

  it('keeps quoted commas and escaped quotes', () => {
    const result = parseBulkCsv('label,content\n"Desk, front","Say ""hello"""\n');
    expect(result.rows[0]).toMatchObject({ label: 'Desk, front', content: 'Say "hello"' });
  });

  it('accepts rows without a header and fills missing labels', () => {
    const result = parseBulkCsv('https://a.example\nBadge,https://b.example\n');
    expect(result.rows[0].label).toBe('qr-001');
    expect(result.rows[0].content).toBe('https://a.example');
    expect(result.rows[1].label).toBe('Badge');
  });

  it('caps output at 200 rows and reports truncation', () => {
    const lines = ['label,content'];
    for (let i = 0; i < 205; i += 1) lines.push(`item-${i},https://example.com/${i}`);
    const result = parseBulkCsv(lines.join('\n'));
    expect(result.ok).toBe(true);
    expect(result.rows).toHaveLength(200);
    expect(result.truncated).toBe(true);
  });

  it('rejects empty content and unclosed quotes', () => {
    expect(parseBulkCsv('label,content\nOnlyLabel,\n').error).toBe('missing-content');
    expect(parseBulkCsv('label,content\n"broken,value\n').error).toBe('unclosed-quote');
  });

  it('builds a ZIP manifest and safe file stems', () => {
    expect(safeFileStem('Lobby Wi-Fi', 0)).toBe('001-Lobby-Wi-Fi');
    const csv = buildManifestCsv([
      { label: 'A,1', content: 'https://example.com', file: '001-A-1.png', line: 2 }
    ]);
    expect(csv).toContain('"A,1"');
    expect(csv.startsWith('label,content,file\n')).toBe(true);
  });
});
