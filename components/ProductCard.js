'use client';
import Link from 'next/link';
import AddToCart from './AddToCart';
import Price, { OfferTag } from './Price';
import { img } from '@/lib/media';

export default function ProductCard({ p, short = false }) {
  return (
    <article className="product-card">
      <Link href={`/products/${p.slug}/`} className="product-card__img"><img src={img(p.images?.[0])} alt={p.name} loading="lazy" /><OfferTag product={p} /></Link>
      <h3><Link href={`/products/${p.slug}/`}>{short ? (p.short || p.name) : p.name}</Link></h3>
      <Price product={p} />
      <AddToCart slug={p.slug} />
    </article>
  );
}
