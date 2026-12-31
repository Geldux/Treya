import 'server-only';
import crypto from 'node:crypto';
import { query, tx } from './db';
import { rowToProduct, rowToOffer, withDefaults } from './content';
import { revalidateTag } from 'next/cache';
import { priceFor, cartTotals, offerLive, shippingFor, available, maxFor, withPrepaid, prepaidSaving, codCheck } from '../pricing';
import { orderTax, financialYear } from '../tax';
import { stateCode, STATE_NAMES } from '../india';
import { SITE_TAG } from './content';
import { logError } from '@/lib/server/log';
import { testMode, testOrders, stockAllowed, gatewayModeAllowed } from './payment-mode.mjs';
export { testMode, testOrders };

// Razorpay online payments.
// Keys live only in the hosting settings (environment variables), never in the code or the
// database: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET.
// Prices, discounts, delivery and the total are always worked out here on the server from
// the database. Nothing the browser sends about money is trusted.

const API = (process.env.RAZORPAY_API_URL || 'https://api.razorpay.com').replace(/\/$/, '');
const keyId = () => process.env.RAZORPAY_KEY_ID || '';
const keySecret = () => process.env.RAZORPAY_KEY_SECRET || '';
export const webhookSecret = () => process.env.RAZORPAY_WEBHOOK_SECRET || '';
export const paymentsConfigured = () => gatewayModeAllowed() && keySecret().length >= 10 && Boolean(webhookSecret());
export const publicKeyId = () => (paymentsConfigured() ? keyId() : '');

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const sameHex = (a, b) => {
  const x = Buffer.from(String(a || ''), 'utf8'); const y = Buffer.from(String(b || ''), 'utf8');
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};
// Checkout's signature: HMAC-SHA256 of "order_id|payment_id" with the key secret.
export const validPaymentSignature = (orderId, paymentId, signature) => paymentsConfigured() && sameHex(hmac(keySecret(), `${orderId}|${paymentId}`), signature);
// Webhook signature: HMAC-SHA256 of the raw request body with the webhook secret.
export const validWebhookSignature = (rawBody, signature) => Boolean(webhookSecret()) && sameHex(hmac(webhookSecret(), rawBody), signature);

async function razorpay(method, path, body) {
  const res = await fetch(`${API}/v1${path}`, {
    method,
    headers: { Authorization: `Basic ${Buffer.from(`${keyId()}:${keySecret()}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`RAZORPAY_${res.status}: ${data?.error?.description || 'request failed'}`);
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}
export const fetchPayment = (id) => razorpay('GET', `/payments/${encodeURIComponent(id)}`);
export const capturePayment = (id, amount) => razorpay('POST', `/payments/${encodeURIComponent(id)}/capture`, { amount, currency: 'INR' });
export const createRazorpayOrder = (amount, receipt, notes) => razorpay('POST', '/orders', { amount, currency: 'INR', receipt, notes });
export const refundPayment = (id, amount, notes) => razorpay('POST', `/payments/${encodeURIComponent(id)}/refund`, { amount, speed: 'normal', notes });

// ---- customer details ----
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export function checkCustomer(raw = {}) {
  const c = {
    name: clean(raw.name, 80), email: clean(raw.email, 120).toLowerCase(),
    phone: String(raw.phone ?? '').replace(/[^\d+]/g, '').replace(/^(\+?91)(?=\d{10}$)/, '').slice(0, 15),
    address: clean(raw.address, 200), landmark: clean(raw.landmark, 100), city: clean(raw.city, 60),
    state: clean(raw.state, 60), pincode: String(raw.pincode ?? '').replace(/\D/g, '').slice(0, 6),
  };
  const errors = [];
  if (c.name.length < 2) errors.push('Enter your full name.');
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) errors.push('Check your email address, or leave it empty.');
  if (!/^[6-9]\d{9}$/.test(c.phone)) errors.push('Enter a 10 digit Indian mobile number.');
  if (c.address.length < 8) errors.push('Enter your full delivery address.');
  if (c.city.length < 2) errors.push('Enter your city.');
  if (!STATE_NAMES.includes(c.state)) errors.push('Choose your state.');
  if (!/^[1-9]\d{5}$/.test(c.pincode)) errors.push('Enter a valid 6 digit PIN code.');
  return { customer: c, errors };
}

// ---- the server's own price for a cart ----
// items: [{ slug, qty }] from the browser. Only slug and quantity are used.
// method is 'online' (Razorpay, may get the online payment discount) or 'cod' (cash on delivery).
export async function quoteCart(rawItems, couponCode, customer = null, method = 'online') {
  const wanted = new Map();
  for (const i of Array.isArray(rawItems) ? rawItems.slice(0, 50) : []) {
    const slug = String(i?.slug || '');
    const qty = Math.floor(Number(i?.qty));
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !(qty >= 1)) continue;
    wanted.set(slug, Math.min(20, (wanted.get(slug) || 0) + qty));
  }
  if (!wanted.size) return { error: 'Your cart is empty.' };
  const [prods, offs, docs] = await Promise.all([
    query("select * from products where status = 'live' and slug = any($1)", [[...wanted.keys()]]),
    query('select * from offers where active and (ends_at is null or ends_at > now())'),
    query("select key, published from site_content where key in ('settings', 'payments', 'tax')"),
  ]);
  const doc = (k) => withDefaults(k, docs.rows.find((r) => r.key === k)?.published);
  const settings = doc('settings');
  const payments = doc('payments');
  const taxDoc = doc('tax');
  const products = prods.rows.map(rowToProduct);
  const offers = offs.rows.map(rowToOffer);
  const autoOffers = offers.filter((o) => !o.code);
  const missing = [...wanted.keys()].filter((s) => !products.some((p) => p.slug === s));
  if (missing.length) return { error: 'Some items in your cart are no longer available. Please check your cart.', missing };
  const out = products.filter((p) => !available(p));
  if (out.length) return { error: `${out.map((p) => p.short || p.name).join(', ')} ${out.length > 1 ? 'are' : 'is'} out of stock. Please remove ${out.length > 1 ? 'them' : 'it'} from your cart.`, outOfStock: out.map((p) => p.slug) };
  const short = products.find((p) => p.trackStock && wanted.get(p.slug) > (p.stock || 0));
  if (short) return { error: `Only ${short.stock} of ${short.short || short.name} left. Please lower the quantity in your cart.`, limit: { slug: short.slug, max: short.stock } };
  const capped = products.find((p) => wanted.get(p.slug) > maxFor(p));
  if (capped) return { error: `You can buy up to ${maxFor(capped)} of ${capped.short || capped.name} in one order.`, limit: { slug: capped.slug, max: maxFor(capped) } };
  const listLines = products.map((p) => ({ slug: p.slug, qty: wanted.get(p.slug), price: priceFor(p, autoOffers).price, name: p.name, short: p.short || '', size: p.size || '', image: p.images?.[0] || '', mrp: p.mrp || null, gstRate: p.gstRate ?? '', hsn: p.hsn || '', sku: p.sku || '' }));
  const priced = withPrepaid(listLines, payments, method);
  const prepaid = prepaidSaving(priced);
  const lines = priced.map(({ listPrice, ...l }) => l);
  let coupon = null;
  const code = String(couponCode || '').trim().toUpperCase();
  if (code) {
    coupon = offers.find((o) => o.code === code) || null;
    if (!coupon || !offerLive(coupon)) return { error: 'That discount code is not valid or has ended. Remove it and try again.' };
    if (coupon.maxUses) {
      const { rows } = await query("select count(*)::int as n from orders where coupon_code = $1 and status in ('paid', 'partially_refunded', 'cod') and test = $2", [code, testOrders(method)]);
      if (rows[0].n >= coupon.maxUses) return { error: 'That discount code has been fully used. Remove it and try again.' };
    }
    if (coupon.oncePerCustomer && customer?.phone) {
      const { rows } = await query("select 1 from orders where coupon_code = $1 and customer->>'phone' = $2 and status in ('paid', 'partially_refunded', 'cod') and test = $3 limit 1", [code, customer.phone, testOrders(method)]);
      if (rows.length) return { error: 'You have already used this discount code.' };
    }
  }
  const t = cartTotals(lines, coupon);
  if (t.couponError) return { error: t.couponError };
  if (payments.minOrder && t.total < payments.minOrder) return { error: `The smallest order we can take online is ₹ ${Number(payments.minOrder).toLocaleString('en-IN')}.` };
  const shipping = shippingFor(t.total, payments);
  const buyerState = customer?.state || '';
  const gst = orderTax({ lines, discount: t.discount, discountSlugs: coupon?.productSlugs || [], shipping, tax: taxDoc, buyerState });
  const total = gst.total;
  if (method === 'cod') {
    const cod = codCheck(payments, total, products);
    if (!cod.ok) return { error: cod.reason };
  }
  if (total < 1) return { error: 'This order total is too low to pay online.' };
  if (total > 500000) return { error: 'This order is too large to pay online. Please contact us.' };
  // A copy of the seller's GST details as they were when the order was placed, so the
  // invoice never changes later.
  const tax = {
    ...gst,
    seller: taxDoc.enabled ? { legalName: taxDoc.legalName, gstin: taxDoc.gstin, address: taxDoc.address, state: taxDoc.state, stateCode: stateCode(taxDoc.state) } : null,
    buyerState, buyerStateCode: stateCode(buyerState),
  };
  return { lines, subtotal: t.subtotal, discount: t.discount, shipping, total, tax, couponCode: coupon ? code : null, settings, payments, prepaid };
}

// ---- recording payments (used by both the browser confirmation and the webhook) ----
// Marks an order paid once. Returns the order, or null if no pending order matched.
export async function markPaid(razorpayOrderId, payment) {
  if (!paymentsConfigured() || payment?.order_id !== razorpayOrderId || payment.currency !== 'INR' || payment.status !== 'captured' || !/^pay_[A-Za-z0-9]+$/.test(payment.id || '')) return null;
  const result = await tx(async (c) => {
    const { rows } = await c.query('select * from orders where razorpay_order_id = $1 for update', [razorpayOrderId]);
    const o = rows[0];
    if (!o || o.amount_paise !== Number(payment.amount) || o.test !== testMode()) return null;
    if (o.razorpay_payment_id && o.razorpay_payment_id !== payment.id) return null;
    if (['pending', 'failed', 'abandoned'].includes(o.status)) {
      const r = await c.query(`update orders set status = 'paid', razorpay_payment_id = $2, payment_method = $3, paid_at = coalesce(paid_at, now()), failure_reason = '', updated_at = now() where id = $1 returning paid_at`, [o.id, payment.id, String(payment.method || '').slice(0, 30)]);
      o.status = 'paid'; o.paid_at = r.rows[0].paid_at;
      await c.query('insert into audit_log (actor, action, target) values ($1, $2, $3)', ['Razorpay', 'Order paid', `${o.number} · ₹ ${o.total}`]);
    } else if (!['paid', 'partially_refunded', 'refunded'].includes(o.status)) return null;
    const soldOut = await finishPaid(c, o);
    return { order: o, soldOut };
  });
  if (result?.soldOut) refreshShop();
  return result?.order || null;
}

// Takes the sold items off the stock count (for products that count stock).
// Returns true if any product ran out, so the shop pages can be refreshed.
// strict is for cash on delivery: the order is refused, and nothing is saved, when another
// shopper took the last items a moment earlier. Paid orders are kept, since the money has
// already been paid; they take what is left and are marked so the shop checks its stock.
export async function takeStock(c, order, { strict = false } = {}) {
  if (!stockAllowed(order)) return false;
  let soldOut = false;
  let short = false;
  const taken = [];
  // Products are always locked in the same order, so two orders cannot block each other.
  for (const l of [...(order.items || [])].sort((x, y) => String(x.slug).localeCompare(String(y.slug)))) {
    const { rows: [p] } = await c.query(
      "select coalesce((data->>'stock')::int, 0) as stock from products where slug = $1 and coalesce((data->>'trackStock')::boolean, false) for update", [l.slug]);
    if (!p) continue;
    const have = Math.max(0, p.stock);
    if (have < l.qty) {
      if (strict) { const e = new Error('OUT_OF_STOCK'); e.item = l; throw e; }
      short = true;
    }
    const qty = Math.min(have, l.qty);
    await c.query(
      `update products set data = jsonb_set(data, '{stock}', to_jsonb($2::int)), version = version + 1, updated_at = now() where slug = $1`,
      [l.slug, have - qty]);
    taken.push({ slug: l.slug, qty });
    if (have - qty <= 0) soldOut = true;
  }
  await c.query('update orders set stock_taken = true, stock_lines = $2, inventory_review = $3 where id = $1', [order.id, JSON.stringify(taken), short]);
  if (short) await c.query('insert into audit_log (actor, action, target) values ($1, $2, $3)', ['Website', 'Stock was short for a paid order', order.number || '']);
  return soldOut;
}
export async function returnStock(c, order) {
  // Give back only what was really taken. Older orders have no record, so their items are used.
  for (const l of (Array.isArray(order.stock_lines) ? order.stock_lines : order.items || [])) {
    await c.query(
      `update products set data = jsonb_set(data, '{stock}', to_jsonb(coalesce((data->>'stock')::int, 0) + $2::int)), version = version + 1, updated_at = now()
        where slug = $1 and coalesce((data->>'trackStock')::boolean, false)`, [l.slug, l.qty]);
  }
  await c.query('update orders set stock_taken = false, stock_lines = null where id = $1', [order.id]);
}
export function refreshShop() {
  try { revalidateTag(SITE_TAG, 'max'); } catch (e) { logError('refresh shop pages', e); }
}

// Invoice numbers run in order within each Indian financial year: TRY/26-27/0001.
// Orders paid with Razorpay test keys are numbered on their own (TEST/26-27/0001), so
// testing never leaves gaps in the real invoice numbers.
async function assignInvoice(c, orderId, paidAt, test) {
  const { rows: d } = await c.query("select published from site_content where key = 'tax'");
  const prefix = test ? 'TEST' : (withDefaults('tax', d[0]?.published).invoicePrefix || '');
  const fy = financialYear(paidAt || new Date());
  const { rows } = await c.query(
    'insert into invoice_counters (fy, last) values ($1, 1) on conflict (fy) do update set last = invoice_counters.last + 1 returning last', [test ? `test-${fy}` : fy]);
  const number = [prefix, fy, String(rows[0].last).padStart(4, '0')].filter(Boolean).join('/');
  await c.query('update orders set invoice_number = $2, invoiced_at = now() where id = $1 and invoice_number is null', [orderId, number]);
  return number;
}

async function finishPaid(c, o) {
  let soldOut = false;
  if (stockAllowed(o) && !o.stock_taken && !o.inventory_review && o.status === 'paid' && o.fulfilment !== 'cancelled') soldOut = await takeStock(c, o);
  if (!o.invoice_number) await assignInvoice(c, o.id, o.paid_at, o.test);
  return soldOut;
}

export async function afterPaid(orderId) {
  const soldOut = await tx(async (c) => {
    const { rows } = await c.query("select id, number, items, status, fulfilment, stock_taken, invoice_number, paid_at, test, inventory_review from orders where id = $1 for update", [orderId]);
    const o = rows[0];
    if (!o || !['paid', 'partially_refunded', 'refunded'].includes(o.status)) return false;
    return finishPaid(c, o);
  });
  if (soldOut) refreshShop();
}

export async function markFailed(razorpayOrderId, reason) {
  await query("update orders set status = 'failed', failure_reason = $2, updated_at = now() where razorpay_order_id = $1 and status = 'pending' and test = $3",
    [razorpayOrderId, String(reason || 'Payment failed').slice(0, 200), testMode()]);
}

// refundedPaise is the total refunded so far on the payment, as Razorpay reports it. The
// saved figure only ever goes up, so a late or repeated notice cannot lower or double it.
export async function markRefunded(paymentId, refundedPaise, { log = true } = {}) {
  const total = Math.round(Number(refundedPaise) || 0);
  if (total <= 0) return;
  const { rows } = await query(
    `update orders set refunded_paise = least(amount_paise, $2),
            status = case when $2 >= amount_paise then 'refunded' else 'partially_refunded' end,
            refund_pending_total = case when $2 >= refund_pending_total then null else refund_pending_total end, updated_at = now()
      where razorpay_payment_id = $1 and status in ('paid', 'partially_refunded') and refunded_paise < least(amount_paise, $2) and test = $3 returning number`,
    [paymentId, total, testMode()],
  );
  if (log && rows[0]) await query('insert into audit_log (actor, action, target) values ($1, $2, $3)', ['Razorpay', 'Order refunded', rows[0].number]);
}

// A payment that is only "authorized" is captured so the money is collected.
// Returns true when the payment is captured (or already was) for the right order and amount.
export async function settlePayment(order, payment) {
  if (payment.order_id !== order.razorpay_order_id || Number(payment.amount) !== order.amount_paise || payment.currency !== 'INR') return false;
  if (payment.status === 'authorized') {
    try { payment = await capturePayment(payment.id, order.amount_paise); } catch (e) {
      if (!/already been captured/i.test(e?.data?.error?.description || '')) throw e;
      payment = await fetchPayment(payment.id);
    }
  }
  if (payment.status !== 'captured') return false;
  return Boolean(await markPaid(order.razorpay_order_id, payment));
}

export async function newOrderNumber(client) {
  const { rows } = await client.query("select nextval('order_number_seq') as n");
  return `TR${rows[0].n}`;
}
export { tx };
