'use client';
import { useSite, useStore } from './Providers';
import { priceFor, cartTotals } from '@/lib/pricing';

// Cart lines priced from the current published products and offers.
export function useCartLines() {
  const { products, offers } = useSite();
  const { items, coupon } = useStore();
  const lines = items.map((i) => {
    const p = products.find((x) => x.slug === i.slug);
    if (!p) return null;
    return { ...i, product: p, price: priceFor(p, offers).price };
  }).filter(Boolean);
  return { lines, ...cartTotals(lines, coupon) };
}
