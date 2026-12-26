export interface VCardInput {
  name: string;
  phone: string;
  email: string;
  org: string;
  url: string;
}

export interface StructuredResult {
  ok: boolean;
  error?: string;
  payload?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+0-9().\-\s]{3,32}$/;

export function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function unescapeVCard(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

export function splitName(fullName: string): { family: string; given: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { family: '', given: '' };
  if (parts.length === 1) return { family: parts[0], given: '' };
  return { family: parts[parts.length - 1], given: parts.slice(0, -1).join(' ') };
}

export function validateVCard(input: VCardInput): StructuredResult {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'name' };
  if (input.email.trim() && !EMAIL_RE.test(input.email.trim())) {
    return { ok: false, error: 'email' };
  }
  if (input.phone.trim() && !PHONE_RE.test(input.phone.trim())) {
    return { ok: false, error: 'phone' };
  }
  if (input.url.trim()) {
    try {
      const parsed = new URL(input.url.trim());
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return { ok: false, error: 'url' };
      }
    } catch {
      return { ok: false, error: 'url' };
    }
  }
  return { ok: true };
}

export function encodeVCard(input: VCardInput): string {
  const checked = validateVCard(input);
  if (!checked.ok) throw new Error(checked.error || 'invalid-vcard');
  const name = input.name.trim();
  const { family, given } = splitName(name);
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCard(family)};${escapeVCard(given)};;;`,
    `FN:${escapeVCard(name)}`
  ];
  if (input.org.trim()) lines.push(`ORG:${escapeVCard(input.org.trim())}`);
  if (input.phone.trim()) lines.push(`TEL:${escapeVCard(input.phone.trim())}`);
  if (input.email.trim()) lines.push(`EMAIL:${escapeVCard(input.email.trim())}`);
  if (input.url.trim()) lines.push(`URL:${escapeVCard(input.url.trim())}`);
  lines.push('END:VCARD');
  return lines.join('\n');
}

export function parseVCard(payload: string): { ok: boolean; value?: VCardInput; error?: string } {
  const text = payload.replace(/\r\n/g, '\n').trim();
  if (!/^BEGIN:VCARD/i.test(text) || !/END:VCARD$/i.test(text)) {
    return { ok: false, error: 'format' };
  }
  const fields = new Map<string, string>();
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    const key = line.slice(0, idx).split(';')[0].toUpperCase();
    fields.set(key, unescapeVCard(line.slice(idx + 1)));
  }
  const value: VCardInput = {
    name: fields.get('FN') || [fields.get('N')?.split(';')[1], fields.get('N')?.split(';')[0]].filter(Boolean).join(' '),
    phone: fields.get('TEL') || '',
    email: fields.get('EMAIL') || '',
    org: fields.get('ORG') || '',
    url: fields.get('URL') || ''
  };
  const checked = validateVCard(value);
  if (!checked.ok) return { ok: false, error: checked.error };
  return { ok: true, value };
}
