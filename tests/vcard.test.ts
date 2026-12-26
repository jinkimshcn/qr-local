import { describe, expect, it } from 'vitest';
import { encodeCalendar, encodeEmail, encodeSms, encodeStructured } from '../src/lib/structured';
import { encodeVCard, parseVCard, validateVCard } from '../src/lib/vcard';

describe('vCard and structured payloads', () => {
  it('encodes a vCard 3.0 contact', () => {
    const payload = encodeVCard({
      name: 'Jin Kim',
      phone: '+82 10-1234-5678',
      email: 'jin@example.com',
      org: 'QRLocal',
      url: 'https://example.com'
    });
    expect(payload).toContain('BEGIN:VCARD');
    expect(payload).toContain('FN:Jin Kim');
    expect(payload).toContain('TEL:+82 10-1234-5678');
    expect(payload).toContain('EMAIL:jin@example.com');
    expect(payload).toContain('END:VCARD');
    expect(parseVCard(payload).value?.name).toBe('Jin Kim');
  });

  it('escapes vCard punctuation', () => {
    const payload = encodeVCard({
      name: 'Kim; Jin, A',
      phone: '',
      email: '',
      org: 'Ops; Lab',
      url: ''
    });
    expect(payload).toContain('FN:Kim\\; Jin\\, A');
    expect(payload).toContain('ORG:Ops\\; Lab');
  });

  it('rejects invalid email and URL values', () => {
    expect(validateVCard({ name: 'A', phone: '', email: 'not-an-email', org: '', url: '' }).error).toBe('email');
    expect(validateVCard({ name: 'A', phone: '', email: '', org: '', url: 'javascript:alert(1)' }).error).toBe('url');
  });

  it('encodes SMS, email, and calendar templates', () => {
    expect(encodeSms({ phone: '+15551212', message: 'Hello' }).payload).toBe('SMSTO:+15551212:Hello');
    expect(encodeEmail({ to: 'desk@example.com', subject: 'Hi', body: 'See you' }).payload).toBe(
      'mailto:desk@example.com?subject=Hi&body=See+you'
    );
    const calendar = encodeCalendar({
      title: 'Standup',
      start: '2026-12-25T09:00:00Z',
      end: '2026-12-25T09:30:00Z',
      location: 'Room 2',
      description: 'Daily sync'
    });
    expect(calendar.ok).toBe(true);
    expect(calendar.payload).toContain('BEGIN:VEVENT');
    expect(calendar.payload).toContain('SUMMARY:Standup');
    expect(calendar.payload).toContain('DTSTART:20261225T090000Z');
  });

  it('routes structured encoding by kind', () => {
    const result = encodeStructured('wifi', {
      ssid: 'Office',
      password: 'password1',
      auth: 'WPA',
      hidden: false
    });
    expect(result.payload).toMatch(/^WIFI:/);
  });
});
