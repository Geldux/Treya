import 'server-only';
import crypto from 'node:crypto';
import { query, tx } from './db';
import { rowToProduct, rowToOffer, withDefaults } from './content';
import { priceFor, cartTotals, offerLive, shippingFor } from '../pricing';

// Razorpay online payments.
// Keys live only in the hosting settings (environment variables), never in the code or the
// database: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET.
// Prices, discounts, delivery and the total are always worked out here on the server from
// the database. Nothing the browser sends about money is trusted.

const API = (process.env.RAZORPAY_API_URL || 'https://api.razorpay.com').replace(/\/$/, '');
const keyId = () => process.env.RAZORPAY_KEY_ID || '';
const keySecret = () => process.env.RAZORPAY_KEY_SECRET || '';
export const webhookSecret = () => process.env.RAZORPAY_WEBHOOK_SECRET || '';
export const paymentsConfigured = () => /^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId()) && keySecret().length >= 10;
export const testMode = () => keyId().startsWith('rzp_test_');
export const publicKeyId = () => (paymentsConfigured() ? keyId() : '');

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const sameHex = (a, b) => {
  const x = Buffer.from(String(a || ''), 'utf8'); const y = Buffer.from(String(b || ''), 'utf8');
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};
// Checkout's signature: HMAC-SHA256 of "order_id|payment_id" with the key secret.
export const validPaymentSignature = (orderId, paymentId, signature) => sameHex(hmac(keySecret(), `${orderId}|${paymentId}`), signature);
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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) errors.push('Enter a valid email for your receipt.');
  if (!/^[6-9]\d{9}$/.test(c.phone)) errors.push('Enter a 10 digit Indian mobile number.');
  if (c.address.length < 8) errors.push('Enter your full delivery address.');
  if (c.city.length < 2) errors.push('Enter your city.');
  if (c.state.length < 2) errors.push('Enter your state.');
  if (!/^[1-9]\d{5}$/.test(c.pincode)) errors.push('Enter a valid 6 digit PIN code.');
  return { customer: c, errors };
}

// ---- the server's own price for a cart ----
// items: [{ slug, qty }] from the browser. Only slug and quantity are used.
export async function quoteCart(rawItems, couponCode, customer = null) {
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
    query("select key, published from site_content where key in ('settings', 'payments')"),
  ]);
  const doc = (k) => withDefaults(k, docs.rows.find((r) => r.key === k)?.published);
  const settings = doc('settings');
  const payments = doc('payments');
  const products = prods.rows.map(rowToProduct);
  const offers = offs.rows.map(rowToOffer);
  const autoOffers = offers.filter((o) => !o.code);
  const missing = [...wanted.keys()].filter((s) => !products.some((p) => p.slug === s));
  if (missing.length) return { error: 'Some items in your cart are no longer available. Please check your cart.', missing };
  const out = products.filter((p) => p.inStock === false);
  if (out.length) return { error: `${out.map((p) => p.short || p.name).join(', ')} ${out.length > 1 ? 'are' : 'is'} out of stock. Please remove ${out.length > 1 ? 'them' : 'it'} from your cart.` };
  const lines = products.map((p) => ({ slug: p.slug, qty: wanted.get(p.slug), price: priceFor(p, autoOffers).price, name: p.name, short: p.short || '', size: p.size || '', image: p.images?.[0] || '', mrp: p.mrp || null }));
  let coupon = null;
  const code = String(couponCode || '').trim().toUpperCase();
  if (code) {
    coupon = offers.find((o) => o.code === code) || null;
    if (!coupon || !offerLive(coupon)) return { error: 'That discount code is not valid or has ended. Remove it and try again.' };
    if (coupon.maxUses) {
      const { rows } = await query("select count(*)::int as n from orders where coupon_code = $1 and status in ('paid', 'partially_refunded')", [code]);
      if (rows[0].n >= coupon.maxUses) return { error: 'That discount code has been fully used. Remove it and try again.' };
    }
    if (coupon.oncePerCustomer && customer?.phone) {
      const { rows } = await query("select 1 from orders where coupon_code = $1 and customer->>'phone' = $2 and status in ('paid', 'partially_refunded') limit 1", [code, customer.phone]);
      if (rows.length) return { error: 'You have already used this discount code.' };
    }
  }
  const t = cartTotals(lines, coupon);
  if (t.couponError) return { error: t.couponError };
  if (payments.minOrder && t.total < payments.minOrder) return { error: `The smallest order we can take online is ₹ ${Number(payments.minOrder).toLocaleString('en-IN')}.` };
  const shipping = shippingFor(t.total, payments);
  const total = t.total + shipping;
  if (total < 1) return { error: 'This order total is too low to pay online.' };
  if (total > 500000) return { error: 'This order is too large to pay online. Please contact us.' };
  return { lines, subtotal: t.subtotal, discount: t.discount, shipping, total, couponCode: coupon ? code : null, settings, payments };
}

// ---- recording payments (used by both the browser confirmation and the webhook) ----
// Marks an order paid once. Returns the order, or null if no pending order matched.
export async function markPaid(razorpayOrderId, payment) {
  const { rows } = await query(
    `update orders set status = 'paid', razorpay_payment_id = $2, payment_method = $3, paid_at = coalesce(paid_at, now()),
            failure_reason = '', updated_at = now()
      where razorpay_order_id = $1 and amount_paise = $4 and status in ('pending', 'failed', 'abandoned')
      returning id, number, total`,
    [razorpayOrderId, payment.id, String(payment.method || '').slice(0, 30), Number(payment.amount)],
  );
  if (rows[0]) await query('insert into audit_log (actor, action, target) values ($1, $2, $3)', ['Razorpay', 'Order paid', `${rows[0].number} · ₹ ${rows[0].total}`]);
  return rows[0] || null;
}

export async function markFailed(razorpayOrderId, reason) {
  await query("update orders set status = 'failed', failure_reason = $2, updated_at = now() where razorpay_order_id = $1 and status = 'pending'",
    [razorpayOrderId, String(reason || 'Payment failed').slice(0, 200)]);
}

export async function markRefunded(paymentId, refundedPaise) {
  const { rows } = await query(
    `update orders set refunded_paise = least(amount_paise, $2),
            status = case when $2 >= amount_paise then 'refunded' else 'partially_refunded' end, updated_at = now()
      where razorpay_payment_id = $1 and status in ('paid', 'partially_refunded') returning number`,
    [paymentId, Math.max(0, Number(refundedPaise) || 0)],
  );
  if (rows[0]) await query('insert into audit_log (actor, action, target) values ($1, $2, $3)', ['Razorpay', 'Order refunded', rows[0].number]);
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
  await markPaid(order.razorpay_order_id, payment);
  return true;
}

export async function newOrderNumber(client) {
  const { rows } = await client.query("select nextval('order_number_seq') as n");
  return `TR${rows[0].n}`;
}
export { tx };
