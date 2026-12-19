import 'server-only';
import { checkBotId } from 'botid/server';
import { headers } from 'next/headers';
import { query, dbConfigured } from './db';
import { ipFrom } from './hosting';

// Bot and abuse checks. A bot check is used only on the admin sign in and setup forms; shopper
// forms (checkout, coupons, order lookup) rely on rate limits so real buyers are never blocked.

// On Cloudflare the check is Turnstile, on Vercel it is BotID. Both are invisible to real
// people. Locally there is nothing to check against. If the check service itself is down the
// form still works and the rate limits below keep protecting it.
const TURNSTILE_SITE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
export const turnstileOn = () => Boolean(TURNSTILE_SITE && process.env.TURNSTILE_SECRET_KEY);

// form: the submitted form. Without it (the 2-step code screen, reached only after the
// first step passed the check) Turnstile has nothing new to check.
export async function looksLikeBot(form) {
  if (turnstileOn()) {
    if (!form) return false;
    const token = String(form.get('cf-turnstile-response') || '');
    if (!token) return true;
    try {
      const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token });
      const ip = await clientIp();
      if (ip && ip !== 'unknown') body.set('remoteip', ip);
      const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(5000) });
      const v = await r.json();
      return !v.success;
    } catch (e) {
      console.error('Bot check unavailable', e?.message);
      return false;
    }
  }
  if (!process.env.VERCEL) return false;
  try {
    const v = await checkBotId();
    return Boolean(v.isBot);
  } catch (e) {
    console.error('Bot check unavailable', e?.message);
    return false;
  }
}

// A hidden field that people never see or fill in. Simple form-filling bots do.
export const HONEYPOT = 'tr_hp_9';
export const trippedHoneypot = (form) => String(form?.get?.(HONEYPOT) || '').length > 0;

export async function clientIp() {
  const h = await headers();
  return ipFrom(h) || 'unknown';
}

// Counts requests per key in a rolling window (stored in Postgres, so it holds across
// all server instances). Returns true when the limit is reached.
export async function rateLimited(key, max, minutes) {
  if (!dbConfigured()) return false;
  const { rows } = await query(
    `select count(*)::int as n from login_attempts where key = $1 and at > now() - ($2 || ' minutes')::interval`,
    [key, String(minutes)],
  );
  if (rows[0].n >= max) return true;
  await query('insert into login_attempts (key) values ($1)', [key]);
  if (Math.random() < 0.05) await query("delete from login_attempts where at < now() - interval '1 day'");
  return false;
}
