'use client';
import { useStore, useSite } from './Providers';

export default function AddToCart({ slug, className = 'btn btn-dark btn-block', children }) {
  const { add, showToast } = useStore();
  const { products, settings } = useSite();
  const p = products.find((x) => x.slug === slug);
  if (!p) return null;
  if (p.inStock === false) return <button className={className} disabled aria-disabled="true" style={{ opacity: 0.55, cursor: 'not-allowed' }}>Out of stock</button>;
  return <button className={className} onClick={() => { add(slug); showToast('Added to cart'); }}>{children || settings.addToCartLabel || 'Add to cart'}</button>;
}
