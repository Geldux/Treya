'use client';
import Link from 'next/link';
import Icon from './Icons';
import { useStore } from './Providers';
import { products, img } from '@/lib/data';
import { inr } from './format';

export function CartLines() {
  const { items, setQty } = useStore();
  return items.map((i) => {
    const p = products.find((x) => x.slug === i.slug);
    if (!p) return null;
    return (
      <div className="cart-item" key={i.slug}>
        <img src={img(p.image)} alt="" />
        <div>
          <h4>{p.short}</h4>
          <span className="note">{p.size}</span>
          <div className="qty">
            <button aria-label={`Remove one ${p.short}`} onClick={() => setQty(i.slug, i.qty - 1)}><Icon name="minus" size={14} /></button>
            <span aria-live="polite">{i.qty}</span>
            <button aria-label={`Add one ${p.short}`} onClick={() => setQty(i.slug, i.qty + 1)}><Icon name="plus" size={14} /></button>
          </div>
        </div>
        <b>{inr(p.price * i.qty)}</b>
      </div>
    );
  });
}

export function cartTotal(items) {
  return items.reduce((s, i) => s + (products.find((p) => p.slug === i.slug)?.price || 0) * i.qty, 0);
}

export default function CartDrawer() {
  const { items, count, cartOpen, setCartOpen } = useStore();
  const close = () => setCartOpen(false);
  return (
    <>
      <div className={`overlay${cartOpen ? ' is-open' : ''}`} onClick={close} aria-hidden="true" />
      <aside className={`cart-drawer${cartOpen ? ' is-open' : ''}`} role="dialog" aria-modal="true" aria-label="Your cart" aria-hidden={!cartOpen} inert={!cartOpen ? true : undefined}>
        <div className="cart-drawer__head">
          <h3>Your cart ({count})</h3>
          <button className="icon-btn" style={{ color: 'var(--ink)' }} onClick={close} aria-label="Close cart"><Icon name="close" /></button>
        </div>
        <div className="cart-drawer__body">
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', display: 'grid', gap: 14, justifyItems: 'center' }}>
              <p>Your cart is empty.</p>
              <Link href="/collections/all-products/" className="btn btn-dark" onClick={close}>Shop products</Link>
            </div>
          ) : <CartLines />}
        </div>
        {items.length > 0 && (
          <div className="cart-drawer__foot">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: 'var(--ink)' }}><span>Subtotal</span><span>{inr(cartTotal(items))}</span></div>
            <Link href="/cart/" className="btn btn-primary btn-block" onClick={close}>View cart</Link>
            <p className="note">Payments are not switched on yet. No money is taken on this site.</p>
          </div>
        )}
      </aside>
    </>
  );
}
