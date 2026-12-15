'use client';
import Link from 'next/link';
import { useStore } from './Providers';
import { CartLines, cartTotal } from './CartDrawer';
import { inr } from './format';

export default function CartView() {
  const { items, clear } = useStore();
  if (!items.length) return <div style={{ textAlign: 'center', padding: '40px 0', display: 'grid', gap: 14, justifyItems: 'center' }}><p>Your cart is empty.</p><Link href="/collections/all-products/" className="btn btn-dark">Shop products</Link></div>;
  return (
    <div style={{ display: 'grid', gap: 18, maxWidth: 640 }}>
      <div><CartLines /></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: 'var(--ink)', fontSize: 18 }}><span>Subtotal</span><span>{inr(cartTotal(items))}</span></div>
      <button className="btn btn-primary btn-block" disabled aria-disabled="true" style={{ opacity: 0.6, cursor: 'not-allowed' }}>Checkout coming soon</button>
      <p className="note">Payments are not switched on yet, so no order is placed and no money is taken.</p>
      <button className="btn btn-outline" onClick={clear}>Clear cart</button>
    </div>
  );
}
