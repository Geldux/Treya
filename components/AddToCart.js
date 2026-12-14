'use client';
import { useStore } from './Providers';

export default function AddToCart({ slug, className = 'btn btn-dark btn-block', children = 'Add to Cart' }) {
  const { add, showToast } = useStore();
  return <button className={className} onClick={() => { add(slug); showToast('Added to cart'); }}>{children}</button>;
}
