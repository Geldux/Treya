import Link from 'next/link';
import AddToCart from './AddToCart';
import Sample from './Sample';
import { img } from '@/lib/data';
import { inr } from './format';

export default function ProductCard({ p }) {
  return (
    <article className="product-card">
      <Link href={`/products/${p.slug}/`} className="product-card__img"><img src={img(p.image)} alt={p.name} loading="lazy" /></Link>
      <h3><Link href={`/products/${p.slug}/`}>{p.name}</Link></h3>
      <span className="price">{inr(p.price)} <Sample show={p.price === 0} /></span>
      <AddToCart slug={p.slug} />
    </article>
  );
}
