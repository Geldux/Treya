'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useStore, useSite } from './Providers';
import { CartLines } from './CartDrawer';
import { useCartLines } from './useCartLines';
import { inr } from './format';
import { checkCoupon } from '@/lib/server/public-actions';
import { whatsappOrderHref } from '@/lib/order';
import CouponOffers from './CouponOffers';
import { checkoutOpen } from '@/lib/pricing';

export function CouponBox() {
  const { coupon, setCoupon } = useStore();
  const { couponError, discount } = useCartLines();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (coupon) {
    return (
      <div className="coupon">
        <p><b>{coupon.code}</b> {discount > 0 ? `applied, you save ${inr(discount)}` : ''}</p>
        {couponError && <p className="note" role="alert">{couponError}</p>}
        <button type="button" className="link-btn" onClick={() => setCoupon(null)}>Remove code</button>
        <CouponOffers />
      </div>
    );
  }
  return (
    <form className="coupon" onSubmit={async (e) => {
      e.preventDefault();
      if (!code.trim()) return;
      setBusy(true); setMsg('');
      const res = await checkCoupon(code).catch(() => ({ error: 'Could not check the code. Please try again.' }));
      setBusy(false);
      if (res.offer) { setCoupon(res.offer); setCode(''); } else setMsg(res.error);
    }}>
      <CouponOffers />
      <label htmlFor="coupon">Have a code?</label>
      <div className="coupon__row">
        <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter code" autoCapitalize="characters" maxLength={24} />
        <button className="btn btn-outline btn-sm" disabled={busy}>{busy ? 'Checking' : 'Apply'}</button>
      </div>
      {msg && <p className="note" role="alert">{msg}</p>}
    </form>
  );
}

export default function CartView() {
  const { clear, coupon } = useStore();
  const { settings, payments, paymentsReady, hasCoupons } = useSite();
  const { lines, subtotal, discount, total } = useCartLines();
  const online = checkoutOpen(payments, paymentsReady, lines.map((l) => l.product));
  if (!lines.length) return <div style={{ textAlign: 'center', padding: '40px 0', display: 'grid', gap: 14, justifyItems: 'center' }}><p>Your cart is empty.</p><Link href="/collections/all-products/" className="btn btn-dark">Shop products</Link></div>;
  return (
    <div style={{ display: 'grid', gap: 18, maxWidth: 640 }}>
      <div><CartLines /></div>
      {hasCoupons && <CouponBox />}
      <div className="cart-row" style={{ fontSize: 16 }}><span>Subtotal</span><span>{inr(subtotal)}</span></div>
      {discount > 0 && <div className="cart-row" style={{ fontSize: 16 }}><span>Code discount</span><span>− {inr(discount)}</span></div>}
      <div className="cart-row strong" style={{ fontSize: 18 }}><span>Total</span><span>{inr(total)}</span></div>
      {online && <Link href="/checkout/" className="btn btn-primary btn-block">{settings.checkoutLabel || 'Checkout'}</Link>}
      {(() => {
        const wa = whatsappOrderHref(settings, payments, lines.filter((l) => l.product.inStock !== false), { subtotal, discount, total }, coupon);
        if (wa) return <a className={`btn btn-block ${online ? 'btn-outline' : 'btn-primary'}`} href={wa} target="_blank" rel="noopener noreferrer">{payments.whatsappOrderLabel || 'Order on WhatsApp'}</a>;
        return online ? null : <button className="btn btn-primary btn-block" disabled aria-disabled="true" style={{ opacity: 0.6, cursor: 'not-allowed' }}>{settings.checkoutLabel || 'Checkout'}</button>;
      })()}
      {settings.paymentNote && <p className="note">{settings.paymentNote}</p>}
      <button className="btn btn-outline" onClick={clear}>Clear cart</button>
    </div>
  );
}
