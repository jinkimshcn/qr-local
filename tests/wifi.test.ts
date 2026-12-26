import { describe, expect, it } from 'vitest';
import { encodeWifi, escapeWifiField, parseWifi, validateWifi } from '../src/lib/wifi';

describe('Wi-Fi QR payloads', () => {
  it('encodes a standard WPA payload', () => {
    expect(
      encodeWifi({
        ssid: 'CafeNet',
        password: 'secret123',
        auth: 'WPA',
        hidden: false
      })
    ).toBe('WIFI:T:WPA;S:CafeNet;P:secret123;;');
  });

  it('escapes reserved Wi-Fi characters', () => {
    expect(escapeWifiField('A;B:C,D"E\\F')).toBe('A\\;B\\:C\\,D\\"E\\\\F');
    const payload = encodeWifi({
      ssid: 'Lab;Net',
      password: 'p@ss:word',
      auth: 'WPA',
      hidden: true
    });
    expect(payload).toContain('S:Lab\\;Net');
    expect(payload).toContain('P:p@ss\\:word');
    expect(payload).toContain('H:true');
  });

  it('round-trips hidden open networks', () => {
    const payload = encodeWifi({
      ssid: 'Guest',
      password: '',
      auth: 'nopass',
      hidden: true
    });
    expect(payload).toBe('WIFI:T:nopass;S:Guest;H:true;;');
    expect(parseWifi(payload)).toMatchObject({
      ok: true,
      value: { ssid: 'Guest', auth: 'nopass', hidden: true, password: '' }
    });
  });

  it('rejects short WPA passwords and empty SSIDs', () => {
    expect(validateWifi({ ssid: '', password: 'secret123', auth: 'WPA', hidden: false }).error).toBe('ssid');
    expect(validateWifi({ ssid: 'Cafe', password: 'short', auth: 'WPA', hidden: false }).error).toBe('wpa-length');
  });
});
