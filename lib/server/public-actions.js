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

// Finds an order from its number and the mobile number used at checkout, and returns the
// order's private page. Limited to 8 tries per 15 minutes so numbers can't be guessed.
export async function findOrder(input) {
  if (!dbConfigured()) return { error: 'Order lookup is not available right now.' };
  if (String(input?.company_site || '')) return { error: 'We could not find that order.' };
  const number = String(input?.number || '').trim().toUpperCase().replace(/\s/g, '');
  const phone = String(input?.phone || '').replace(/[^\d]/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (!/^TR\d{1,10}$/.test(number) || !/^[6-9]\d{9}$/.test(phone)) return { error: 'Check the order number (like TR1001) and your 10 digit mobile number.' };
  if (await looksLikeBot()) return { error: 'We could not check that. Please refresh the page and try again.' };
  if (await rateLimited(`lookup:${await clientIp()}`, 8, 15)) return { error: 'Too many tries. Please wait a few minutes and try again.' };
  const { rows } = await query("select number, view_token from orders where number = $1 and customer->>'phone' = $2 and status <> 'abandoned'", [number, phone]);
  if (!rows[0]) return { error: 'We could not find an order with that number and mobile number.' };
  return { url: `/checkout/success/?o=${encodeURIComponent(rows[0].number)}&t=${encodeURIComponent(rows[0].view_token)}` };
}
