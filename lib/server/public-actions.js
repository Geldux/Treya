'use server';
import { query, dbConfigured } from './db';
import { rowToOffer } from './content';
import { offerLive } from '../pricing';
import { looksLikeBot, rateLimited, clientIp } from './guard';

// Checks a coupon code typed in the cart. Only the matching offer is returned.
export async function checkCoupon(raw) {
  const code = String(raw || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,24}$/.test(code) || !dbConfigured()) return { error: 'That code is not valid.' };
  // Stops people (or scripts) from guessing codes: a bot check, then 10 tries per 15 minutes.
  if (await looksLikeBot()) return { error: 'We could not check that code. Please refresh the page and try again.' };
  if (await rateLimited(`coupon:${await clientIp()}`, 10, 15)) return { error: 'Too many tries. Please wait a few minutes and try again.' };
  const { rows } = await query('select * from offers where code = $1 and active', [code]);
  const o = rows[0] && rowToOffer(rows[0]);
  if (!o || !offerLive(o)) return { error: 'That code is not valid or has ended.' };
  const { version, updatedAt, ...pub } = o;
  return { offer: pub };
}
