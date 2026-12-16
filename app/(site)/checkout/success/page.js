import Link from 'next/link';
import { query, dbConfigured } from '@/lib/server/db';
import { getSite } from '@/lib/server/content';
import { inr } from '@/components/format';
import ClearCart from '@/components/ClearCart';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order confirmed', robots: { index: false, follow: false } };

// Shows one order, only to someone holding its private link (number + random token).
export default async function Success({ searchParams }) {
  const sp = await searchParams;
  const number = String(sp?.o || '').slice(0, 20);
  const token = String(sp?.t || '').slice(0, 60);
  const { payments } = await getSite();
  let order = null;
  if (dbConfigured() && /^TR\d+$/.test(number) && token.length >= 20) {
    const { rows } = await query('select number, status, items, subtotal, discount, shipping, total, coupon_code, customer, created_at from orders where number = $1 and view_token = $2', [number, token]);
    order = rows[0] || null;
  }
  if (!order) {
    return <div className="container co-done"><h1>Order not found</h1><p>This link is not valid. If you have paid, please check your email for the receipt or contact us.</p><Link href="/" className="btn btn-primary">Back to home</Link></div>;
  }
  const paid = order.status === 'paid';
  return (
    <div className="container co-done">
      <ClearCart />
      <h1>{paid ? payments.successTitle : 'We are confirming your payment'}</h1>
      <p>{paid ? payments.successText : 'This usually takes a few seconds. Refresh this page in a moment. If money left your account, your order is safe and will be confirmed shortly.'}</p>
      <div className="co-card">
        <p><b>Order {order.number}</b></p>
        {order.items.map((l) => <div className="cart-row" key={l.slug}><span>{l.qty} × {l.short || l.name}</span><span>{inr(l.price * l.qty)}</span></div>)}
        {order.discount > 0 && <div className="cart-row"><span>Code {order.coupon_code}</span><span>− {inr(order.discount)}</span></div>}
        <div className="cart-row"><span>Delivery</span><span>{order.shipping ? inr(order.shipping) : 'Free'}</span></div>
        <div className="cart-row strong"><span>{paid ? 'Paid' : 'Total'}</span><span>{inr(order.total)}</span></div>
        <p className="note">Delivering to {order.customer.name}, {order.customer.city} {order.customer.pincode}</p>
      </div>
      <Link href="/collections/all-products/" className="btn btn-outline">Continue shopping</Link>
    </div>
  );
}
