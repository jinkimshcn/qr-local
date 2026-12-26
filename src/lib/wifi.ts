export type WifiAuth = 'WPA' | 'WEP' | 'nopass';

export interface WifiInput {
  ssid: string;
  password: string;
  auth: WifiAuth;
  hidden: boolean;
}

export interface WifiParseResult {
  ok: boolean;
  error?: string;
  value?: WifiInput;
}

const AUTH_VALUES: WifiAuth[] = ['WPA', 'WEP', 'nopass'];

export function isWifiAuth(value: string): value is WifiAuth {
  return AUTH_VALUES.includes(value as WifiAuth);
}

export function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function unescapeWifiField(value: string): string {
  return value.replace(/\\([\\;,:"])/g, '$1');
}

export function validateWifi(input: WifiInput): WifiParseResult {
  const ssid = input.ssid.trim();
  if (!ssid) return { ok: false, error: 'ssid' };
  if (ssid.length > 32) return { ok: false, error: 'ssid-length' };
  if (!isWifiAuth(input.auth)) return { ok: false, error: 'auth' };
  if (input.auth !== 'nopass') {
    if (!input.password) return { ok: false, error: 'password' };
    if (input.auth === 'WPA' && (input.password.length < 8 || input.password.length > 63)) {
      return { ok: false, error: 'wpa-length' };
    }
    if (input.auth === 'WEP' && ![5, 10, 13, 26].includes(input.password.length)) {
      return { ok: false, error: 'wep-length' };
    }
  }
  return {
    ok: true,
    value: {
      ssid,
      password: input.auth === 'nopass' ? '' : input.password,
      auth: input.auth,
      hidden: Boolean(input.hidden)
    }
  };
}

export function encodeWifi(input: WifiInput): string {
  const checked = validateWifi(input);
  if (!checked.ok || !checked.value) {
    throw new Error(checked.error || 'invalid-wifi');
  }
  const wifi = checked.value;
  const parts = [
    `T:${wifi.auth}`,
    `S:${escapeWifiField(wifi.ssid)}`,
    wifi.auth === 'nopass' ? '' : `P:${escapeWifiField(wifi.password)}`,
    wifi.hidden ? 'H:true' : ''
  ].filter(Boolean);
  return `WIFI:${parts.join(';')};;`;
}

function splitWifiFields(body: string): string[] {
  const fields: string[] = [];
  let current = '';
  let escaped = false;
  for (const char of body) {
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }
    if (char === '\\') {
      current += char;
      escaped = true;
      continue;
    }
    if (char === ';') {
      if (current) fields.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  if (current) fields.push(current);
  return fields;
}

export function parseWifi(payload: string): WifiParseResult {
  const text = payload.trim();
  if (!/^WIFI:/i.test(text)) return { ok: false, error: 'prefix' };
  const body = text.replace(/^WIFI:/i, '').replace(/;+$/, '');
  const map = new Map<string, string>();
  for (const field of splitWifiFields(body)) {
    const idx = field.indexOf(':');
    if (idx <= 0) continue;
    map.set(field.slice(0, idx).toUpperCase(), unescapeWifiField(field.slice(idx + 1)));
  }
  const ssid = map.get('S') || '';
  const authRaw = (map.get('T') || 'WPA').toUpperCase();
  const auth: WifiAuth = authRaw === 'NOPASS' || authRaw === 'NONE' ? 'nopass' : authRaw === 'WEP' ? 'WEP' : 'WPA';
  const hidden = /^(true|1|yes)$/i.test(map.get('H') || '');
  return validateWifi({
    ssid,
    password: map.get('P') || '',
    auth,
    hidden
  });
}
