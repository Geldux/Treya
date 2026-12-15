import Link from 'next/link';
import AddToCart from './AddToCart';
import { img } from '@/lib/data';
import { inr } from './format';

export default function ProductCard({ p }) {
  return (
    <article className="product-card">
      <Link href={`/products/${p.slug}/`} className="product-card__img"><img src={img(p.image)} alt={p.name} loading="lazy" /></Link>
      <h3><Link href={`/products/${p.slug}/`}>{p.name}</Link></h3>
      <span className="price">{inr(p.price)}{p.mrp > p.price && <> <s className="mrp">{inr(p.mrp)}</s> <span className="off">{Math.round((1 - p.price / p.mrp) * 100)}% off</span></>}</span>
      <AddToCart slug={p.slug} />
    </article>
  );
}
