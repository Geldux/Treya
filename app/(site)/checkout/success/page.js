import Link from 'next/link';
import { query, dbConfigured } from '@/lib/server/db';
import { getSite } from '@/lib/server/content';
import { afterPaid } from '@/lib/server/payments';
import { inr } from '@/components/format';
import ClearCart from '@/components/ClearCart';
import AutoRefresh from '@/components/AutoRefresh';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your order', robots: { index: false, follow: false } };

const STEP = { new: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
const PAID = ['paid', 'partially_refunded', 'refunded'];

// Shows one order, only to someone holding its private link (number + random token).
export default async function OrderPage({ searchParams }) {
  const sp = await searchParams;
  const number = String(sp?.o || '').slice(0, 20);
  const token = String(sp?.t || '').slice(0, 60);
  const { payments } = await getSite();
  let order = null;
  if (dbConfigured() && /^TR\d{1,10}$/.test(number) && /^[\w-]{20,60}$/.test(token)) {
    const { rows } = await query(
      `select id, number, status, fulfilment, items, subtotal, discount, shipping, total, coupon_code, customer, created_at, tax_paise,
              invoice_number, courier, tracking_number, tracking_url, refunded_paise, tax, prepaid_discount, test, inventory_review
         from orders where number = $1 and view_token = $2`, [number, token]);
    order = rows[0] || null;
    if (order && PAID.includes(order.status) && !order.invoice_number) {
      await afterPaid(order.id).catch(() => {});
      const r = await query('select invoice_number from orders where id = $1', [order.id]);
      order.invoice_number = r.rows[0]?.invoice_number || null;
    }
  }
  if (!order) {
    return <div className="container co-done"><h1>Order not found</h1><p>This link is not valid. You can look up your order with its number and your mobile number.</p><Link href="/order-status/" className="btn btn-primary">Find my order</Link></div>;
  }
  const paid = PAID.includes(order.status);
  const cod = order.status === 'cod';
  const placed = paid || cod;
  const q = `o=${encodeURIComponent(order.number)}&t=${encodeURIComponent(token)}`;
  const fresh = Date.now() - new Date(order.created_at).getTime() < 30 * 60_000;
  const steps = ['new', 'packed', 'shipped', 'delivered'];
  const at = steps.indexOf(order.fulfilment);
  return (
    <div className="container co-done">
      {placed && fresh && <ClearCart />}
      {!paid && order.status === 'pending' && <AutoRefresh seconds={4} times={15} />}
      <h1>{placed ? (fresh ? payments.successTitle : `Order ${order.number}`) : order.status === 'pending' ? 'We are confirming your payment' : 'This order was not paid'}</h1>
      <p>{order.test ? 'This is a test order. No real money or shipment is involved.' : order.inventory_review ? 'Your payment was received. Our team is checking stock before dispatch.' : cod ? ((fresh && payments.codSuccessText) || `Please keep ${inr(order.total)} ready to pay in cash or UPI when your order arrives.`) : paid ? ((fresh && payments.successText) || 'Here is where your order is.') : order.status === 'pending'
        ? 'This usually takes a few seconds and this page updates by itself. If money left your account, your order is safe and will be confirmed shortly.'
        : 'The payment for this order did not go through. If your account shows a debit, check your order status or contact support before paying again. You can place the order again from your cart.'}</p>

      {placed && order.fulfilment !== 'cancelled' && (
        <ol className="track" aria-label="Order progress">
          {steps.map((s, i) => <li key={s} className={i <= at ? 'is-done' : ''}>{STEP[s]}</li>)}
        </ol>
      )}
      {placed && order.fulfilment === 'cancelled' && <p className="co-error">This order was cancelled.{order.refunded_paise > 0 ? ` ${inr(order.refunded_paise / 100)} has been refunded to you.` : ''}</p>}
      {order.tracking_number && (
        <div className="co-card track-card">
          <p><b>Shipped{order.courier ? ` with ${order.courier}` : ''}</b></p>
          <p>Tracking number {order.tracking_number}</p>
          {order.tracking_url && <a className="btn btn-outline btn-sm" href={order.tracking_url} target="_blank" rel="noopener noreferrer">Track your parcel</a>}
        </div>
      )}

      <div className="co-card">
        <p><b>Order {order.number}</b></p>
        {order.items.map((l) => <div className="cart-row" key={l.slug}><span>{l.qty} × {l.short || l.name}</span><span>{inr(l.price * l.qty)}</span></div>)}
        {order.discount > 0 && <div className="cart-row"><span>Code {order.coupon_code}</span><span>− {inr(order.discount)}</span></div>}
        <div className="cart-row"><span>Delivery</span><span>{order.shipping ? inr(order.shipping) : 'Free'}</span></div>
        {order.tax?.enabled && !order.tax?.inclusive && <div className="cart-row"><span>GST</span><span>{inr(order.tax_paise / 100)}</span></div>}
        <div className="cart-row strong"><span>{paid ? 'Paid' : cod ? 'To pay on delivery' : 'Total'}</span><span>{inr(order.total)}</span></div>
        {order.prepaid_discount > 0 && <p className="note">You saved {inr(order.prepaid_discount)} by paying online.</p>}
        {order.tax?.enabled && order.tax?.inclusive && order.tax_paise > 0 && <p className="note">Includes {inr(order.tax_paise / 100)} GST</p>}
        <p className="note">Delivering to {order.customer.name}, {order.customer.city} {order.customer.pincode}</p>
        {paid && order.invoice_number && <Link href={`/invoice/?${q}`} className="btn btn-dark btn-sm">View invoice {order.invoice_number}</Link>}
      </div>
      <p className="note">Keep this page’s link to check your order later, or find it any time with your order number and mobile number.</p>
      <Link href="/collections/all-products/" className="btn btn-outline">Continue shopping</Link>
    </div>
  );
}
