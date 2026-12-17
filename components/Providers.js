'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const Ctx = createContext(null);
const SiteCtx = createContext(null);
const KEY = 'treya-cart-v1';
const COUPON_KEY = 'treya-coupon-v1';

// Cart lives only in this browser (localStorage). No payment is taken. `site` carries the
// published settings, menus, products and offers to the client parts of the page.
export function Providers({ children, site }) {
  const [items, setItems] = useState([]);
  const [coupon, setCouponState] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState('');
  const loaded = useRef(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setItems(JSON.parse(raw)); } catch {}
    try { const c = localStorage.getItem(COUPON_KEY); if (c) setCouponState(JSON.parse(c)); } catch {}
    loaded.current = true;
    document.documentElement.classList.remove('no-js');
  }, []);
  useEffect(() => { if (loaded.current) { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} } }, [items]);

  useEffect(() => {
    const lock = menuOpen || cartOpen;
    document.body.style.overflow = lock ? 'hidden' : '';
    if (!lock) return;
    const onKey = (e) => { if (e.key === 'Escape') { setMenuOpen(false); setCartOpen(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, cartOpen]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  // Most of one product in a cart: 20, or fewer when only that many are in stock.
  const products = site?.products;
  const cap = useCallback((slug, qty) => {
    const p = products?.find((x) => x.slug === slug);
    return Math.max(0, Math.min(qty, 20, p && p.max !== undefined ? p.max : 20));
  }, [products]);
  const add = useCallback((slug, qty = 1, { open = true } = {}) => {
    setItems((cur) => {
      const found = cur.find((i) => i.slug === slug);
      if (found) return cur.map((i) => (i.slug === slug ? { ...i, qty: Math.max(1, cap(slug, i.qty + qty)) } : i));
      return [...cur, { slug, qty: Math.max(1, cap(slug, qty)) }];
    });
    if (open) setCartOpen(true);
  }, [cap]);
  const setQty = useCallback((slug, qty) => setItems((cur) => (qty <= 0 ? cur.filter((i) => i.slug !== slug) : cur.map((i) => (i.slug === slug ? { ...i, qty: Math.max(1, cap(slug, qty)) } : i)))), [cap]);
  const clear = useCallback(() => setItems([]), []);
  const setCoupon = useCallback((c) => { setCouponState(c); try { c ? localStorage.setItem(COUPON_KEY, JSON.stringify(c)) : localStorage.removeItem(COUPON_KEY); } catch {} }, []);

  const value = useMemo(() => ({
    items, count: items.reduce((n, i) => n + i.qty, 0), add, setQty, clear, coupon, setCoupon,
    menuOpen, setMenuOpen, cartOpen, setCartOpen, showToast,
  }), [items, add, setQty, clear, coupon, setCoupon, menuOpen, cartOpen, showToast]);

  return (
    <SiteCtx.Provider value={site}>
      <Ctx.Provider value={value}>
        {children}
        <div className={`toast${toast ? ' is-visible' : ''}`} role="status" aria-live="polite">{toast}</div>
      </Ctx.Provider>
    </SiteCtx.Provider>
  );
}

export const useStore = () => useContext(Ctx);
export const useSite = () => useContext(SiteCtx);
