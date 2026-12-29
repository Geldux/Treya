import 'server-only';
import { checkBotId } from 'botid/server';
import { headers } from 'next/headers';
import { query, tx, dbConfigured } from './db';
import { trustedIp } from './client-ip.mjs';

// Bot and abuse checks. BotID is used only on the admin sign in and setup forms; shopper
// forms (checkout, coupons, order lookup) rely on rate limits so real buyers are never blocked.

// Vercel BotID: an invisible check done by the visitor's browser. Only enforced on Vercel
// (locally there is nothing to check against). If the check service itself is down the
// form still works and the rate limits below keep protecting it.
export async function looksLikeBot() {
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
  return trustedIp(h);
}

// Counts requests per key in a rolling window (stored in Postgres, so it holds across
// all server instances). Returns true when the limit is reached.
export async function rateLimited(key, max, minutes) {
  if (!dbConfigured()) return false;
  const limited = await tx(async (c) => {
    await c.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
    const { rows } = await c.query(
    `select count(*)::int as n from login_attempts where key = $1 and at > now() - ($2 || ' minutes')::interval`,
    [key, String(minutes)],
  );
  if (rows[0].n >= max) return true;
  await c.query('insert into login_attempts (key) values ($1)', [key]);
  return false;
  });
  if (Math.random() < 0.05) await query("delete from login_attempts where at < now() - interval '1 day'");
  return limited;
}
