'use client';
import { useEffect, useState } from 'react';
import AddToCart, { BuyNow } from './AddToCart';
import { useSite } from './Providers';
import { priceFor } from '@/lib/pricing';
import { pic } from '@/lib/image';
import { inr } from './format';

// A bar with the price and buy buttons that appears once the main buttons scroll out of view.
export default function StickyBuy({ slug, watch = 'pdp-buy' }) {
  const { products, offers } = useSite();
  const p = products.find((x) => x.slug === slug);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById(watch);
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);
  if (!p) return null;
  const { price, was } = priceFor(p, offers);
  return (
    <div className={`sticky-buy${show ? ' is-visible' : ''}`} aria-hidden={!show} inert={!show ? true : undefined}>
      <img {...pic(p.images?.[0], '48px', 96)} alt="" width="48" height="48" />
      <div className="sticky-buy__info"><b>{p.short || p.name}</b><span>{inr(price)}{was ? <s>{inr(was)}</s> : null}</span></div>
      <div className="sticky-buy__btns">
        <AddToCart slug={slug} className="btn btn-outline btn-sm" />
        <BuyNow slug={slug} className="btn btn-primary btn-sm" />
      </div>
    </div>
  );
}
