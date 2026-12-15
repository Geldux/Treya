import 'server-only';
import crypto from 'node:crypto';

// Standard 6 digit codes that change every 30 seconds (RFC 6238), as used by
// Google Authenticator, Microsoft Authenticator and similar apps.
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function newSecret() {
  const bytes = crypto.randomBytes(20);
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i + 5 <= bits.length; i += 5) out += ALPHA[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}

function decode(secret) {
  let bits = '';
  for (const c of secret.replace(/=+$/, '').toUpperCase()) {
    const v = ALPHA.indexOf(c);
    if (v < 0) continue;
    bits += v.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function codeAt(secret, counter) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', decode(secret)).update(buf).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}

export function verifyCode(secret, code, now = Date.now()) {
  const c = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(c)) return false;
  const t = Math.floor(now / 30000);
  let ok = false;
  for (const w of [-1, 0, 1]) {
    const a = Buffer.from(codeAt(secret, t + w)); const b = Buffer.from(c);
    if (crypto.timingSafeEqual(a, b)) ok = true;
  }
  return ok;
}

export const otpauthUrl = (secret, email) =>
  `otpauth://totp/${encodeURIComponent('Treya admin')}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent('Treya admin')}&digits=6&period=30`;

export const _codeAt = codeAt; // for tests
