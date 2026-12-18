'use client';
import { useRouter } from 'next/navigation';
import { useStore, useSite } from './Providers';
import { checkoutOpen } from '@/lib/pricing';

export default function AddToCart({ slug, className = 'btn btn-dark btn-block', children }) {
  const { add, showToast } = useStore();
  const { products, settings } = useSite();
  const p = products.find((x) => x.slug === slug);
  if (!p) return null;
  if (p.inStock === false) return <button className={className} disabled aria-disabled="true" style={{ opacity: 0.55, cursor: 'not-allowed' }}>Out of stock</button>;
  return <button className={className} onClick={() => { add(slug); showToast('Added to cart'); }}>{children || settings.addToCartLabel || 'Add to cart'}</button>;
}

// Straight to checkout with this product in the cart, skipping the cart drawer.
export function BuyNow({ slug, className = 'btn btn-primary btn-block' }) {
  const router = useRouter();
  const { items, add } = useStore();
  const { products, payments, paymentsReady } = useSite();
  const p = products.find((x) => x.slug === slug);
  if (!p || p.inStock === false || !checkoutOpen(payments, paymentsReady, [p])) return null;
  return (
    <button className={className} onClick={() => {
      if (!items.some((i) => i.slug === slug)) add(slug, 1, { open: false });
      router.push('/checkout/');
    }}>{payments.buyNowLabel || 'Buy now'}</button>
  );
}
