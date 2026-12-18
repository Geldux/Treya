'use client';
import { useState } from 'react';
import { useSite, useStore } from './Providers';
import { offerLive } from '@/lib/pricing';
import { checkCoupon } from '@/lib/server/public-actions';
import { inr } from './format';

// Codes the admin chose to show. Shoppers see the saving but only get it when they tap
// Apply, and the server checks the code again before payment.
export function useShownCoupons(slug) {
  const { coupons = [] } = useSite();
  return coupons.filter((c) => offerLive(c) && (!slug || !c.productSlugs?.length || c.productSlugs.includes(slug)));
}

export function couponText(c, products = []) {
  const amount = c.kind === 'percent' ? `${c.value}% off` : `${inr(c.value)} off`;
  const names = c.productSlugs?.length ? ` on ${c.productSlugs.map((s) => products.find((p) => p.slug === s)?.short || s).join(', ')}` : '';
  const min = c.minOrder ? ` on orders above ${inr(c.minOrder)}` : '';
  return `${amount}${names}${min}`;
}

export default function CouponOffers({ limit }) {
  const { products } = useSite();
  const { coupon, setCoupon } = useStore();
  const shown = useShownCoupons();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const list = shown.filter((c) => c.code !== coupon?.code).slice(0, limit || 6);
  if (!list.length) return null;
  const apply = async (code) => {
    setBusy(code); setMsg('');
    const res = await checkCoupon(code).catch(() => ({ error: 'Could not apply the code. Please try again.' }));
    setBusy('');
    if (res.offer) setCoupon(res.offer); else setMsg(res.error);
  };
  return (
    <div className="offers">
      <p className="offers__title">{coupon ? 'Other offers' : 'Offers for you'}</p>
      {list.map((c) => (
        <div className="offer-row" key={c.code}>
          <span className="offer-code">{c.code}</span>
          <span className="offer-text">{couponText(c, products)}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => apply(c.code)} disabled={!!busy}>{busy === c.code ? 'Applying' : 'Apply'}</button>
        </div>
      ))}
      {msg && <p className="note" role="alert">{msg}</p>}
    </div>
  );
}

// A short line on the product page under the price.
export function ProductCoupons({ slug }) {
  const shown = useShownCoupons(slug);
  const { products } = useSite();
  if (!shown.length) return null;
  const c = shown[0];
  return (
    <p className="pdp__offer">
      <span className="offer-code">{c.code}</span>
      <span>Use this code for {couponText(c, products)}.{shown.length > 1 ? ` ${shown.length - 1} more ${shown.length > 2 ? 'offers' : 'offer'} at checkout.` : ''}</span>
    </p>
  );
}
