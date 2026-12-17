import 'server-only';
import { query, dbConfigured } from './db';
import { withDefaults } from './content';
import { afterPaid } from './payments';
import { orderTax } from '../tax';
import { stateCode } from '../india';

const INVOICED = ['paid', 'partially_refunded', 'refunded'];

async function finish(order) {
  if (!order || !INVOICED.includes(order.status)) return null;
  // An order paid before invoices existed, or whose numbering stopped half way, gets its number now.
  if (!order.invoice_number) {
    await afterPaid(order.id);
    const { rows } = await query('select invoice_number, invoiced_at from orders where id = $1', [order.id]);
    Object.assign(order, rows[0]);
    if (!order.invoice_number) return null;
  }
  const { rows } = await query("select key, published from site_content where key in ('settings', 'tax')");
  const doc = (k) => withDefaults(k, rows.find((r) => r.key === k)?.published);
  const settings = doc('settings');
  const taxDoc = doc('tax');
  const tax = order.tax || {
    ...orderTax({ lines: order.items, discount: order.discount, shipping: order.shipping, tax: { enabled: false } }),
    seller: null, buyerState: order.customer?.state || '', buyerStateCode: stateCode(order.customer?.state || ''),
  };
  return { order, tax, settings, note: taxDoc.invoiceNote || '' };
}

const COLS = `id, number, status, items, subtotal, discount, shipping, total, amount_paise, coupon_code, customer, created_at, paid_at,
  payment_method, razorpay_payment_id, refunded_paise, tax, invoice_number, invoiced_at, test`;

// For the customer: only with the order's private link, and only once it is paid.
export async function invoiceForCustomer(number, token) {
  if (!dbConfigured() || !/^TR\d{1,10}$/.test(number) || !/^[\w-]{20,60}$/.test(token)) return null;
  const { rows } = await query(`select ${COLS} from orders where number = $1 and view_token = $2`, [number, token]);
  return finish(rows[0]);
}

// For the team (the caller checks the sign in).
export async function invoiceForAdmin(id) {
  if (!dbConfigured() || !/^[0-9a-f-]{36}$/i.test(String(id))) return null;
  const { rows } = await query(`select ${COLS} from orders where id = $1`, [id]);
  return finish(rows[0]);
}
