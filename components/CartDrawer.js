'use client';
import Link from 'next/link';
import Icon from './Icons';
import { useStore, useSite } from './Providers';
import { useCartLines } from './useCartLines';
import { inr } from './format';
import { pic } from '@/lib/image';
import { whatsappOrderHref } from '@/lib/order';
import CouponOffers from './CouponOffers';
import { checkoutOpen } from '@/lib/pricing';

export function CartLines() {
  const { setQty } = useStore();
  const { lines } = useCartLines();
  return lines.map(({ slug, qty, product: p, price }) => (
    <div className="cart-item" key={slug}>
      <img {...pic(p.images?.[0], '72px', 160)} alt="" width="72" height="72" decoding="async" />
      <div>
        <h4>{p.short || p.name}</h4>
        <span className="note">{p.size}</span>
        <div className="qty">
          <button aria-label={`Remove one ${p.short || p.name}`} onClick={() => setQty(slug, qty - 1)}><Icon name="minus" size={14} /></button>
          <span aria-live="polite">{qty}</span>
          <button aria-label={`Add one ${p.short || p.name}`} onClick={() => setQty(slug, qty + 1)} disabled={qty >= Math.min(20, p.max ?? 20)}><Icon name="plus" size={14} /></button>
        </div>
      </div>
      <b>{inr(price * qty)}</b>
    </div>
  ));
}

export default function CartDrawer() {
  const { count, cartOpen, setCartOpen, coupon } = useStore();
  const { settings, payments, paymentsReady } = useSite();
  const { lines, subtotal, discount, total } = useCartLines();
  const online = checkoutOpen(payments, paymentsReady, lines.map((l) => l.product));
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
          {lines.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', display: 'grid', gap: 14, justifyItems: 'center' }}>
              <p>Your cart is empty.</p>
              <Link href="/collections/all-products/" className="btn btn-dark" onClick={close}>Shop products</Link>
            </div>
          ) : <CartLines />}
        </div>
        {lines.length > 0 && (
          <div className="cart-drawer__foot">
            <CouponOffers limit={1} />
            {discount > 0 && <div className="cart-row"><span>Code discount</span><span>− {inr(discount)}</span></div>}
            <div className="cart-row strong"><span>{discount > 0 ? 'Total' : 'Subtotal'}</span><span>{inr(discount > 0 ? total : subtotal)}</span></div>
            {online && <Link href="/checkout/" className="btn btn-primary btn-block" onClick={close}>{settings.checkoutLabel || 'Checkout'}</Link>}
            {(() => {
              const wa = whatsappOrderHref(settings, payments, lines.filter((l) => l.product.inStock !== false), { subtotal, discount, total }, coupon);
              return wa ? <a className={`btn btn-block ${online ? 'btn-outline' : 'btn-primary'}`} href={wa} target="_blank" rel="noopener noreferrer">{payments.whatsappOrderLabel || 'Order on WhatsApp'}</a> : null;
            })()}
            <Link href="/cart/" className={`btn btn-block ${online || (payments?.whatsappOrders && settings.whatsapp) ? 'btn-outline' : 'btn-primary'}`} onClick={close}>View cart</Link>
            {settings.paymentNote && <p className="note">{settings.paymentNote}</p>}
          </div>
        )}
      </aside>
    </>
  );
}
