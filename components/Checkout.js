'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useSite, useStore } from './Providers';
import { useCartLines } from './useCartLines';
import { CartLines } from './CartDrawer';
import { inr } from './format';
import { shippingFor } from '@/lib/pricing';
import { startCheckout, confirmPayment, reportPaymentProblem } from '@/lib/server/checkout-actions';

const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
const SAVED = 'treya-checkout-details-v1';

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
  const { settings, payments, paymentsReady } = useSite();
  const { items, coupon, clear } = useStore();
  const { lines, subtotal, discount, total } = useCartLines();
  const [c, setC] = useState({ name: '', email: '', phone: '', address: '', landmark: '', city: '', state: '', pincode: '' });
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const trap = useRef(null);
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(SAVED) || 'null'); if (s) setC((x) => ({ ...x, ...s })); } catch {} }, []);
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }));
  const shipping = shippingFor(total, payments);
  const online = paymentsReady && payments?.onlinePayments !== false;

  if (!lines.length) return <div className="co-empty"><p>Your cart is empty.</p><Link href="/collections/all-products/" className="btn btn-dark">Shop products</Link></div>;
  if (!online) return <div className="co-empty"><p>Checkout is not open right now. Please contact us to order.</p><Link href="/cart/" className="btn btn-outline">Back to cart</Link></div>;

  const pay = async (e) => {
    e.preventDefault();
    setErr(''); setBusy('Preparing your payment…');
    try { localStorage.setItem(SAVED, JSON.stringify(c)); } catch {}
    const [ready, res] = await Promise.all([
      loadRazorpay(),
      startCheckout({ items: items.map(({ slug, qty }) => ({ slug, qty })), couponCode: coupon?.code || '', customer: c, company_site: trap.current?.value || '' })
        .catch(() => ({ error: 'We could not start the payment. Please check your connection and try again.' })),
    ]);
    if (res.error) { setBusy(''); setErr(res.error); return; }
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

  return (
    <form className="co" onSubmit={pay} noValidate={false}>
      <section className="co-card">
        <h2>Delivery details</h2>
        <input ref={trap} type="text" name="company_site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="co-hp" defaultValue="" />
        <Field label="Full name" name="name" value={c.name} onChange={set} autoComplete="name" required minLength={2} maxLength={80} />
        <div className="co-row">
          <Field label="Mobile number" name="phone" value={c.phone} onChange={set} type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="(\+?91)?[6-9][0-9]{9}" maxLength={14} />
          <Field label="Email (for your receipt)" name="email" value={c.email} onChange={set} type="email" autoComplete="email" required maxLength={120} />
        </div>
        <Field label="House, street and area" name="address" value={c.address} onChange={set} autoComplete="street-address" required minLength={8} maxLength={200} />
        <Field label="Landmark (optional)" name="landmark" value={c.landmark} onChange={set} maxLength={100} />
        <div className="co-row co-row--3">
          <Field label="City" name="city" value={c.city} onChange={set} autoComplete="address-level2" required maxLength={60} />
          <label className="co-field"><span>State</span>
            <select name="state" value={c.state} onChange={(e) => set('state', e.target.value)} required autoComplete="address-level1">
              <option value="">Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <Field label="PIN code" name="pincode" value={c.pincode} onChange={set} inputMode="numeric" autoComplete="postal-code" required pattern="[1-9][0-9]{5}" maxLength={6} />
        </div>
      </section>
      <aside className="co-card co-summary">
        <h2>Order summary</h2>
        <div><CartLines /></div>
        <div className="cart-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
        {discount > 0 && <div className="cart-row"><span>Code {coupon?.code}</span><span>− {inr(discount)}</span></div>}
        <div className="cart-row"><span>Delivery</span><span>{shipping ? inr(shipping) : 'Free'}</span></div>
        <div className="cart-row strong" style={{ fontSize: 18 }}><span>Total</span><span>{inr(total + shipping)}</span></div>
        {err && <p className="co-error" role="alert">{err}</p>}
        <button className="btn btn-primary btn-block" disabled={!!busy}>{busy || `${payments.payButtonLabel || 'Pay securely'} ${inr(total + shipping)}`}</button>
        <p className="co-secure">Payments are processed by Razorpay. Your card and UPI details never reach this site.</p>
        {payments.checkoutNote && <p className="note">{payments.checkoutNote}</p>}
        <Link href="/cart/" className="link-btn">Edit cart</Link>
      </aside>
    </form>
  );
}
