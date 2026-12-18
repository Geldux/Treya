'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useSite, useStore } from './Providers';
import { useCartLines } from './useCartLines';
import { CartLines } from './CartDrawer';
import { inr } from './format';
import { shippingFor } from '@/lib/pricing';
import { orderTax } from '@/lib/tax';
import { STATE_NAMES } from '@/lib/india';
import { CouponBox } from './CartView';
import { startCheckout, confirmPayment, reportPaymentProblem } from '@/lib/server/checkout-actions';

const SAVED = 'treya-checkout-details-v1';
const EMPTY = { name: '', email: '', phone: '', address: '', landmark: '', city: '', state: '', pincode: '' };
// The same checks the server makes, so a returning customer can pay in one tap.
const complete = (c) => c.name.trim().length >= 2 && /^(\+?91)?[6-9]\d{9}$/.test(c.phone.replace(/[\s-]/g, '')) && c.address.trim().length >= 8
  && c.city.trim().length >= 2 && STATE_NAMES.includes(c.state) && /^[1-9]\d{5}$/.test(c.pincode) && (!c.email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email));

// Razorpay's own checkout window, loaded only on this page.
function loadRazorpay() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve(Boolean(window.Razorpay));
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

function Field({ label, name, value, onChange, ...rest }) {
  return (
    <label className="co-field">
      <span>{label}</span>
      <input name={name} value={value} onChange={(e) => onChange(name, e.target.value)} {...rest} />
    </label>
  );
}

export default function Checkout() {
  const router = useRouter();
  const { payments, paymentsReady, tax, hasCoupons } = useSite();
  const { items, coupon, clear, setQty } = useStore();
  const { lines, subtotal, discount, total } = useCartLines();
  const [c, setC] = useState(EMPTY);
  const [editing, setEditing] = useState(true);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const trap = useRef(null);
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED) || 'null');
      if (s) { const next = { ...EMPTY, ...s }; setC(next); if (complete(next)) setEditing(false); }
    } catch {}
  }, []);
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }));
  const online = paymentsReady && payments?.onlinePayments !== false;
  // Load Razorpay's window in the background as soon as checkout opens, so Pay opens it at once.
  useEffect(() => { if (online && lines.length) loadRazorpay(); }, [online, lines.length]);
  const shipping = shippingFor(total, payments);
  const gst = orderTax({
    lines: lines.map((l) => ({ slug: l.slug, qty: l.qty, price: l.price, gstRate: l.product.gstRate })),
    discount, discountSlugs: coupon?.productSlugs || [], shipping, tax, buyerState: c.state,
  });

  if (!lines.length) return <div className="co-empty"><p>Your cart is empty.</p><Link href="/collections/all-products/" className="btn btn-dark">Shop products</Link></div>;
  if (!online) return <div className="co-empty"><p>Checkout is not open right now. Please contact us to order.</p><Link href="/cart/" className="btn btn-outline">Back to cart</Link></div>;

  const pay = async (e) => {
    e.preventDefault();
    if (!complete(c)) { setEditing(true); setErr('Please check your delivery details.'); return; }
    setErr(''); setBusy('Preparing your payment…');
    try { localStorage.setItem(SAVED, JSON.stringify(c)); } catch {}
    const [ready, res] = await Promise.all([
      loadRazorpay(),
      startCheckout({ items: items.map(({ slug, qty }) => ({ slug, qty })), couponCode: coupon?.code || '', customer: c, company_site: trap.current?.value || '' })
        .catch(() => ({ error: 'We could not start the payment. Please check your connection and try again.' })),
    ]);
    if (res.error) {
      setBusy(''); setErr(res.error);
      if (res.limit) setQty(res.limit.slug, res.limit.max);
      if (res.errors?.length) setEditing(true);
      return;
    }
    if (!ready) { setBusy(''); setErr('The payment window could not load. Please check your connection and try again.'); return; }
    const rzp = new window.Razorpay({
      key: res.key,
      order_id: res.razorpayOrderId,
      amount: res.amount,
      currency: 'INR',
      name: res.brand,
      description: `Order ${res.number}`,
      prefill: res.prefill,
      notes: { treya_order: res.number },
      theme: { color: '#15400b' },
      retry: { enabled: true },
      modal: {
        confirm_close: true,
        ondismiss: () => { setBusy(''); reportPaymentProblem({ razorpay_order_id: res.razorpayOrderId, reason: 'Payment window closed' }).catch(() => {}); },
      },
      handler: async (r) => {
        setBusy('Confirming your payment…');
        const done = await confirmPayment(r).catch(() => null);
        if (done?.ok) {
          clear();
          router.replace(`/checkout/success/?o=${encodeURIComponent(done.number)}&t=${encodeURIComponent(done.token)}`);
        } else {
          router.replace(`/checkout/failed/?o=${encodeURIComponent(res.number)}`);
        }
      },
    });
    rzp.on('payment.failed', (r) => {
      reportPaymentProblem({ razorpay_order_id: res.razorpayOrderId, reason: r?.error?.description || 'Payment failed' }).catch(() => {});
    });
    setBusy('');
    rzp.open();
  };

  const toPay = gst.total;
  return (
    <form className="co" onSubmit={pay}>
      <section className="co-card">
        <input ref={trap} type="text" name="company_site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="co-hp" defaultValue="" />
        {!editing ? (
          <>
            <div className="co-head"><h2>Deliver to</h2><button type="button" className="link-btn" onClick={() => setEditing(true)}>Change</button></div>
            <p className="co-address">
              <b>{c.name}</b><br />
              {c.address}{c.landmark ? `, ${c.landmark}` : ''}<br />
              {c.city}, {c.state} {c.pincode}<br />
              {c.phone}{c.email ? ` · ${c.email}` : ''}
            </p>
          </>
        ) : (
          <>
            <h2>Delivery details</h2>
            <Field label="Full name" name="name" value={c.name} onChange={set} autoComplete="name" required minLength={2} maxLength={80} />
            <div className="co-row">
              <Field label="Mobile number" name="phone" value={c.phone} onChange={set} type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="(\+?91)?[6-9][0-9]{9}" maxLength={14} />
              <Field label="Email (optional)" name="email" value={c.email} onChange={set} type="email" autoComplete="email" maxLength={120} />
            </div>
            <Field label="House, street and area" name="address" value={c.address} onChange={set} autoComplete="street-address" required minLength={8} maxLength={200} />
            <Field label="Landmark (optional)" name="landmark" value={c.landmark} onChange={set} maxLength={100} />
            <div className="co-row co-row--3">
              <Field label="PIN code" name="pincode" value={c.pincode} onChange={set} inputMode="numeric" autoComplete="postal-code" required pattern="[1-9][0-9]{5}" maxLength={6} />
              <Field label="City" name="city" value={c.city} onChange={set} autoComplete="address-level2" required maxLength={60} />
              <label className="co-field"><span>State</span>
                <select name="state" value={c.state} onChange={(e) => set('state', e.target.value)} required autoComplete="address-level1">
                  <option value="">Choose</option>{STATE_NAMES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <p className="note">We save these on this device so your next order takes one tap.</p>
          </>
        )}
      </section>
      <aside className="co-card co-summary">
        <h2>Order summary</h2>
        <div><CartLines /></div>
        {hasCoupons && <CouponBox />}
        <div className="cart-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
        {discount > 0 && <div className="cart-row"><span>Code {coupon?.code}</span><span>− {inr(discount)}</span></div>}
        <div className="cart-row"><span>Delivery</span><span>{shipping ? inr(shipping) : 'Free'}</span></div>
        {gst.enabled && !gst.inclusive && <div className="cart-row"><span>GST</span><span>{inr(Math.round(gst.taxTotal) / 100)}</span></div>}
        <div className="cart-row strong" style={{ fontSize: 18 }}><span>Total</span><span>{inr(toPay)}</span></div>
        {gst.enabled && gst.inclusive && gst.taxTotal > 0 && <p className="note co-taxnote">Includes {inr(Math.round(gst.taxTotal) / 100)} GST</p>}
        {err && <p className="co-error" role="alert">{err}</p>}
        <button className="btn btn-primary btn-block co-pay" disabled={!!busy}>{busy || `${payments.payButtonLabel || 'Pay securely'} ${inr(toPay)}`}</button>
        <p className="co-secure">UPI, cards, net banking and wallets through Razorpay. Your card and UPI details never reach this site.</p>
        {payments.checkoutNote && <p className="note">{payments.checkoutNote}</p>}
        <Link href="/cart/" className="link-btn">Edit cart</Link>
      </aside>
      <div className="co-paybar">
        <div><span className="note">Total</span><b>{inr(toPay)}</b>{discount > 0 && <span className="co-paybar__save">You save {inr(discount)}</span>}</div>
        <button className="btn btn-primary" disabled={!!busy}>{busy ? 'Please wait' : (payments.payButtonLabel || 'Pay securely')}</button>
      </div>
    </form>
  );
}
