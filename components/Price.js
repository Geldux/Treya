'use client';
import { useSite } from './Providers';
import { priceFor, percentOff } from '@/lib/pricing';
import { inr } from './format';

// Shows a product's price after any running offer, with MRP or the old price struck out.
export default function Price({ product, big = false }) {
  const { offers } = useSite();
  const { price, was, offer } = priceFor(product, offers);
  const off = percentOff(price, was);
  if (big) {
    return (
      <p className="pdp__price">{inr(price)}{off > 0 && <><small>{offer ? 'Was' : 'MRP'} <s>{inr(was)}</s></small><span className="off">{off}% off</span></>}
        {offer?.badge && <span className="offer-tag">{offer.badge}</span>}</p>
    );
  }
  return (
    <span className="price">{inr(price)}{off > 0 && <> <s className="mrp">{inr(was)}</s> <span className="off">{off}% off</span></>}</span>
  );
}

export function OfferTag({ product }) {
  const { offers } = useSite();
  const { offer } = priceFor(product, offers);
  const label = offer?.badge || product.badge;
  return label ? <span className="card-tag">{label}</span> : null;
}
