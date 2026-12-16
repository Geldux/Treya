'use client';
import Link from 'next/link';
import AddToCart from './AddToCart';
import Price, { OfferTag } from './Price';
import { pic } from '@/lib/image';

export default function ProductCard({ p, short = false, level = 3 }) {
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <article className="product-card">
      <Link href={`/products/${p.slug}/`} className="product-card__img"><img {...pic(p.images?.[0], '(min-width: 1080px) 25vw, (min-width: 700px) 33vw, 50vw', 828)} alt={p.name} loading="lazy" decoding="async" width="555" height="555" /><OfferTag product={p} /></Link>
      <H className="product-card__title"><Link href={`/products/${p.slug}/`}>{short ? (p.short || p.name) : p.name}</Link></H>
      <Price product={p} />
      <AddToCart slug={p.slug} />
    </article>
  );
}
