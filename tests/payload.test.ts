import { describe, expect, it } from 'vitest';
import { describePayload, isSafeOpenUrl } from '../src/lib/payload';
import { classifyPayload } from '../src/lib/structured';

describe('Decoded payload helpers', () => {
  it('classifies common QR payload types', () => {
    expect(classifyPayload('WIFI:T:WPA;S:A;P:password1;;')).toBe('wifi');
    expect(classifyPayload('BEGIN:VCARD\nFN:A\nEND:VCARD')).toBe('vcard');
    expect(classifyPayload('https://example.com')).toBe('url');
    expect(classifyPayload('plain text')).toBe('text');
  });

  it('describes Wi-Fi payloads and blocks unsafe open URLs', () => {
    const described = describePayload('WIFI:T:WPA;S:Cafe;P:secret123;;');
    expect(described.kind).toBe('wifi');
    expect(described.fields.find((field) => field.label === 'SSID')?.value).toBe('Cafe');
    expect(isSafeOpenUrl('https://example.com')).toBe(true);
    expect(isSafeOpenUrl('javascript:alert(1)')).toBe(false);
  });
});
