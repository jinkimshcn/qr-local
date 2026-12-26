import { classifyPayload } from './structured';
import { parseVCard } from './vcard';
import { parseWifi } from './wifi';

export interface DecodedPayload {
  raw: string;
  kind: string;
  summary: string;
  fields: Array<{ label: string; value: string }>;
  openUrl?: string;
}

function safeHttpUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
  } catch {
    return undefined;
  }
  return undefined;
}

export function describePayload(raw: string): DecodedPayload {
  const kind = classifyPayload(raw);
  if (kind === 'wifi') {
    const parsed = parseWifi(raw);
    if (parsed.ok && parsed.value) {
      return {
        raw,
        kind,
        summary: parsed.value.ssid,
        fields: [
          { label: 'SSID', value: parsed.value.ssid },
          { label: 'Auth', value: parsed.value.auth },
          { label: 'Password', value: parsed.value.password || '—' },
          { label: 'Hidden', value: parsed.value.hidden ? 'yes' : 'no' }
        ]
      };
    }
  }
  if (kind === 'vcard') {
    const parsed = parseVCard(raw);
    if (parsed.ok && parsed.value) {
      return {
        raw,
        kind,
        summary: parsed.value.name,
        fields: [
          { label: 'Name', value: parsed.value.name },
          { label: 'Phone', value: parsed.value.phone || '—' },
          { label: 'Email', value: parsed.value.email || '—' },
          { label: 'Org', value: parsed.value.org || '—' },
          { label: 'URL', value: parsed.value.url || '—' }
        ],
        openUrl: parsed.value.url ? safeHttpUrl(parsed.value.url) : undefined
      };
    }
  }
  if (kind === 'url') {
    return {
      raw,
      kind,
      summary: raw.trim(),
      fields: [{ label: 'URL', value: raw.trim() }],
      openUrl: safeHttpUrl(raw.trim())
    };
  }
  return {
    raw,
    kind,
    summary: raw.trim().slice(0, 80),
    fields: [{ label: 'Payload', value: raw }]
  };
}

export function isSafeOpenUrl(value: string): boolean {
  return Boolean(safeHttpUrl(value));
}
