'use server';
import crypto from 'node:crypto';
import { query, dbConfigured } from './db';
import { rateLimited, clientIp } from './guard';
import { codRisk } from './risk';
import {
  paymentsConfigured, publicKeyId, testOrders, checkCustomer, quoteCart, createRazorpayOrder, fetchPayment,
  validPaymentSignature, settlePayment, markFailed, newOrderNumber, tx, takeStock, refreshShop, StockUnavailable,
} from './payments';

const ORDER_ID = /^order_[A-Za-z0-9]{6,40}$/;
const PAYMENT_ID = /^pay_[A-Za-z0-9]{6,40}$/;

// Step 1: the customer has filled in their details. The server prices the cart itself,
// saves the order, and asks Razorpay for a matching payment order.
export async function startCheckout(input) {
  if (!dbConfigured() || !paymentsConfigured()) return { error: 'Online payment is not available right now.' };
  const ip = await clientIp();
  if (await rateLimited(`checkout:${ip}`, 10, 15)) return { error: 'Too many tries. Please wait a few minutes and try again.' };

  const { customer, errors } = checkCustomer(input?.customer);
  if (errors.length) return { error: errors[0], errors };
  const q = await quoteCart(input?.items, input?.couponCode, customer, 'online');
  if (q.error) return { error: q.error, missing: q.missing, limit: q.limit, outOfStock: q.outOfStock };
  if (q.payments.onlinePayments === false) return { error: 'Online payment is switched off right now.' };

  const token = crypto.randomBytes(18).toString('base64url');
  const amount = q.total * 100;
  const order = await tx(async (c) => {
    const number = await newOrderNumber(c);
    const { rows } = await c.query(
      `insert into orders (number, view_token, customer, items, subtotal, discount, shipping, total, amount_paise, coupon_code, ip, tax, tax_paise, test, prepaid_discount)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id, number`,
      [number, token, customer, JSON.stringify(q.lines), q.subtotal, q.discount, q.shipping, q.total, amount, q.couponCode, ip, q.tax, q.tax.taxTotal, testOrders(), q.prepaid || 0]);
    return rows[0];
  });
  let rzp;
  try {
    rzp = await createRazorpayOrder(amount, order.number, { treya_order: order.number });
  } catch (e) {
    console.error('Razorpay order failed', e?.message);
    await query("update orders set status = 'failed', failure_reason = 'Could not start payment', updated_at = now() where id = $1", [order.id]);
    return { error: 'We could not start the payment. Please try again in a minute.' };
  }
  if (rzp.amount !== amount || rzp.currency !== 'INR' || !ORDER_ID.test(rzp.id || '')) {
    await query("update orders set status = 'failed', failure_reason = 'Invalid gateway order', updated_at = now() where id = $1", [order.id]);
    return { error: 'We could not start the payment. Please try again.' };
  }
  await query('update orders set razorpay_order_id = $2, updated_at = now() where id = $1', [order.id, rzp.id]);
  return {
    ok: true, key: publicKeyId(), razorpayOrderId: rzp.id, amount, number: order.number, token,
    totals: { subtotal: q.subtotal, discount: q.discount, shipping: q.shipping, total: q.total, tax: q.tax.taxTotal },
    brand: q.settings.brandName || 'Treya',
    prefill: { name: customer.name, email: customer.email, contact: `+91${customer.phone}` },
  };
}

// Cash on delivery: the server prices the cart the same way, saves the order as waiting for
// cash, and takes the items off the stock count. The customer pays the courier on delivery,
// and the admin marks it delivered, which counts it as paid and gives it an invoice number.
export async function placeCodOrder(input) {
  if (!dbConfigured()) return { error: 'Ordering is not available right now.' };
  // Shoppers are never turned away by a bot guess. Rate limits stop floods, and a filled
  // hidden field only adds a note for the team to check before shipping.
  const trap = String(input?.company_site || '').length > 0;
  const ip = await clientIp();
  if (await rateLimited(`cod:${ip}`, 5, 30)) return { error: 'Too many orders in a short time. Please wait a little and try again.' };
  const { customer, errors } = checkCustomer(input?.customer);
  if (errors.length) return { error: errors[0], errors };
  if (await rateLimited(`cod-phone:${customer.phone}`, 3, 60)) return { error: 'Several orders were just placed with this mobile number. Please wait a little or contact us.' };
  const q = await quoteCart(input?.items, input?.couponCode, customer, 'cod');
  if (q.error) return { error: q.error, missing: q.missing, limit: q.limit, outOfStock: q.outOfStock };
  const token = crypto.randomBytes(18).toString('base64url');
  const risk = await codRisk(customer, ip, q.total);
  if (trap) risk.push('A hidden form field was filled, which bots often do');
  let result;
  try { result = await tx(async (c) => {
    const number = await newOrderNumber(c);
    const { rows } = await c.query(
      `insert into orders (number, view_token, customer, items, subtotal, discount, shipping, total, amount_paise, coupon_code, ip, tax, tax_paise, test, status, payment_method, risk)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'cod','cod',$15) returning id, number, items, test, stock_taken`,
      // Orders placed on a preview link are marked as tests, so they stay out of real sales.
      [number, token, customer, JSON.stringify(q.lines), q.subtotal, q.discount, q.shipping, q.total, q.total * 100, q.couponCode, ip, q.tax, q.tax.taxTotal, testOrders(), JSON.stringify(risk)]);
    const out = await takeStock(c, rows[0]);
    await c.query('insert into audit_log (actor, action, target) values ($1, $2, $3)', ['Website', 'Cash on delivery order', `${rows[0].number} · ₹ ${q.total}`]);
    return { order: rows[0], soldOut: out };
  }); } catch (e) {
    if (e instanceof StockUnavailable) return { error: 'Stock changed while placing your order. Please refresh your cart.' };
    throw e;
  }
  if (result.soldOut) refreshShop();
  return { ok: true, number: result.order.number, token };
}

// Step 2: Razorpay's checkout says the payment went through. The signature proves the
// message came from Razorpay; the server then reads the payment from Razorpay itself and
// checks the order and amount before marking the order paid.
export async function confirmPayment(input) {
  if (!dbConfigured() || !paymentsConfigured()) return { error: 'Payment verification is unavailable. Check order status or contact support before retrying.' };
  const orderId = String(input?.razorpay_order_id || '');
  const paymentId = String(input?.razorpay_payment_id || '');
  const signature = String(input?.razorpay_signature || '');
  if (!ORDER_ID.test(orderId) || !PAYMENT_ID.test(paymentId) || !/^[a-f0-9]{64}$/.test(signature)) return { error: 'We could not confirm this payment.' };
  if (await rateLimited(`confirm:${await clientIp()}`, 30, 15)) return { error: 'Too many tries. Please wait a few minutes.' };
  if (!validPaymentSignature(orderId, paymentId, signature)) return { error: 'We could not confirm this payment.' };
  const { rows } = await query('select id, number, view_token, status, amount_paise, razorpay_order_id, razorpay_payment_id, test from orders where razorpay_order_id = $1', [orderId]);
  const order = rows[0];
  if (!order || order.test !== testOrders()) return { error: 'We could not find this order.' };
  if (['paid','partially_refunded','refunded'].includes(order.status)) return order.razorpay_payment_id === paymentId ? { ok: true, number: order.number, token: order.view_token } : { error: 'We could not confirm this payment.' };
  try {
    const payment = await fetchPayment(paymentId);
    const done = await settlePayment(order, payment);
    // If Razorpay is still finishing the payment, the webhook will mark it paid shortly.
    return { ok: true, number: order.number, token: order.view_token, pending: !done };
  } catch (e) {
    console.error('Payment check failed', e?.message);
    return { ok: true, number: order.number, token: order.view_token, pending: true };
  }
}

// The customer closed the payment window or the payment failed in the checkout.
export async function reportPaymentProblem(input) {
  const orderId = String(input?.razorpay_order_id || '');
  const token = String(input?.token || '');
  if (!ORDER_ID.test(orderId) || !/^[A-Za-z0-9_-]{24}$/.test(token)) return { ok: false };
  if (await rateLimited(`fail:${await clientIp()}`, 30, 15)) return { ok: false };
  // Only noted as failed; a later successful payment for the same order still marks it paid.
  await query("update orders set status = 'failed', failure_reason = $3, updated_at = now() where razorpay_order_id = $1 and view_token = $2 and status = 'pending'", [orderId, token, String(input?.reason || 'Payment not completed').slice(0, 200)]);
  return { ok: true };
}
