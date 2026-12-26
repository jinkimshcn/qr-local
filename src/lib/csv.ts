export const BULK_MAX_ROWS = 200;

export interface BulkRow {
  label: string;
  content: string;
  line: number;
}

export interface CsvParseResult {
  ok: boolean;
  error?: string;
  rows: BulkRow[];
  truncated: boolean;
}

function parseCsvRecords(text: string): string[][] {
  const records: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;
  const source = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (char === '\n') {
      row.push(field);
      records.push(row);
      row = [];
      field = '';
      continue;
    }
    if (char === '\r') continue;
    field += char;
  }
  if (inQuotes) {
    throw new Error('unclosed-quote');
  }
  if (field.length || row.length) {
    row.push(field);
    records.push(row);
  }
  return records;
}

function looksLikeHeader(row: string[]): boolean {
  if (row.length < 2) return false;
  const a = row[0].trim().toLowerCase();
  const b = row[1].trim().toLowerCase();
  return (a === 'label' || a === 'name' || a === 'title') && (b === 'content' || b === 'text' || b === 'url' || b === 'value');
}

export function parseBulkCsv(text: string, maxRows = BULK_MAX_ROWS): CsvParseResult {
  if (!text.trim()) {
    return { ok: false, error: 'empty', rows: [], truncated: false };
  }
  let records: string[][];
  try {
    records = parseCsvRecords(text);
  } catch {
    return { ok: false, error: 'unclosed-quote', rows: [], truncated: false };
  }

  const usable = records.filter((row) => row.some((cell) => cell.trim()));
  if (!usable.length) {
    return { ok: false, error: 'empty', rows: [], truncated: false };
  }

  let start = 0;
  if (looksLikeHeader(usable[0])) start = 1;

  const rows: BulkRow[] = [];
  for (let i = start; i < usable.length; i += 1) {
    const record = usable[i];
    const singleColumn = record.length === 1;
    const label = singleColumn ? '' : (record[0] || '').trim();
    const content = (singleColumn ? record[0] : record[1] || '').trim();
    if (!content) {
      return { ok: false, error: 'missing-content', rows: [], truncated: false };
    }
    rows.push({
      label: label || `qr-${String(rows.length + 1).padStart(3, '0')}`,
      content,
      line: i + 1
    });
  }

  if (!rows.length) {
    return { ok: false, error: 'empty', rows: [], truncated: false };
  }

  const truncated = rows.length > maxRows;
  return {
    ok: true,
    rows: rows.slice(0, maxRows),
    truncated
  };
}

export function safeFileStem(label: string, index: number): string {
  const cleaned = label
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  const stem = cleaned || `qr-${String(index + 1).padStart(3, '0')}`;
  return `${String(index + 1).padStart(3, '0')}-${stem}`;
}

export function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function buildManifestCsv(rows: Array<BulkRow & { file: string }>): string {
  const lines = ['label,content,file'];
  for (const row of rows) {
    lines.push([escapeCsvField(row.label), escapeCsvField(row.content), escapeCsvField(row.file)].join(','));
  }
  return `${lines.join('\n')}\n`;
}

export const SAMPLE_BULK_CSV = `label,content
Lobby Wi-Fi,WIFI:T:WPA;S:QRLocal-Guest;P:localonly1;H:false;;
Front desk,https://example.com/desk
Badge A-104,EMP-A-104
Support,mailto:help@example.com
`;
