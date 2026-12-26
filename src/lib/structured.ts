import { encodeVCard, validateVCard, type VCardInput } from './vcard';
import { encodeWifi, validateWifi, type WifiInput } from './wifi';

export type StructuredKind = 'wifi' | 'vcard' | 'sms' | 'email' | 'calendar';

export interface SmsInput {
  phone: string;
  message: string;
}

export interface EmailInput {
  to: string;
  subject: string;
  body: string;
}

export interface CalendarInput {
  title: string;
  start: string;
  end: string;
  location: string;
  description: string;
}

export interface StructuredEncodeResult {
  ok: boolean;
  error?: string;
  payload?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+0-9().\-\s]{3,32}$/;

function encodeMailtoPart(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, '+');
}

export function encodeSms(input: SmsInput): StructuredEncodeResult {
  const phone = input.phone.trim();
  if (!phone) return { ok: false, error: 'phone' };
  if (!PHONE_RE.test(phone)) return { ok: false, error: 'phone-format' };
  const message = input.message.replace(/\r\n/g, '\n');
  return { ok: true, payload: `SMSTO:${phone}:${message}` };
}

export function encodeEmail(input: EmailInput): StructuredEncodeResult {
  const to = input.to.trim();
  if (!to) return { ok: false, error: 'email' };
  if (!EMAIL_RE.test(to)) return { ok: false, error: 'email-format' };
  const params: string[] = [];
  if (input.subject) params.push(`subject=${encodeMailtoPart(input.subject)}`);
  if (input.body) params.push(`body=${encodeMailtoPart(input.body)}`);
  const payload = params.length ? `mailto:${to}?${params.join('&')}` : `mailto:${to}`;
  return { ok: true, payload };
}

function toIcsStamp(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function encodeCalendar(input: CalendarInput): StructuredEncodeResult {
  const title = input.title.trim();
  if (!title) return { ok: false, error: 'title' };
  const start = toIcsStamp(input.start);
  if (!start) return { ok: false, error: 'start' };
  const end = input.end.trim() ? toIcsStamp(input.end) : start;
  if (!end) return { ok: false, error: 'end' };
  if (end < start) return { ok: false, error: 'range' };
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//QRLocal//EN',
    'BEGIN:VEVENT',
    `SUMMARY:${escapeIcs(title)}`,
    `DTSTART:${start}`,
    `DTEND:${end}`
  ];
  if (input.location.trim()) lines.push(`LOCATION:${escapeIcs(input.location.trim())}`);
  if (input.description.trim()) lines.push(`DESCRIPTION:${escapeIcs(input.description.trim())}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return { ok: true, payload: lines.join('\n') };
}

export function encodeStructured(
  kind: StructuredKind,
  data: WifiInput | VCardInput | SmsInput | EmailInput | CalendarInput
): StructuredEncodeResult {
  try {
    if (kind === 'wifi') {
      const wifi = data as WifiInput;
      const checked = validateWifi(wifi);
      if (!checked.ok) return { ok: false, error: checked.error };
      return { ok: true, payload: encodeWifi(wifi) };
    }
    if (kind === 'vcard') {
      const card = data as VCardInput;
      const checked = validateVCard(card);
      if (!checked.ok) return { ok: false, error: checked.error };
      return { ok: true, payload: encodeVCard(card) };
    }
    if (kind === 'sms') return encodeSms(data as SmsInput);
    if (kind === 'email') return encodeEmail(data as EmailInput);
    return encodeCalendar(data as CalendarInput);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'encode' };
  }
}

export function classifyPayload(payload: string): StructuredKind | 'url' | 'text' {
  const text = payload.trim();
  if (/^WIFI:/i.test(text)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(text)) return 'vcard';
  if (/^SMSTO:/i.test(text) || /^sms:/i.test(text)) return 'sms';
  if (/^mailto:/i.test(text) || /^MATMSG:/i.test(text)) return 'email';
  if (/BEGIN:VEVENT/i.test(text) || /^BEGIN:VCALENDAR/i.test(text)) return 'calendar';
  if (/^https?:\/\//i.test(text)) return 'url';
  return 'text';
}
