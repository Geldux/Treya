'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const Ctx = createContext(null);
const KEY = 'treya-cart-v1';

// Cart lives only in this browser (localStorage). Nothing is sent anywhere and no payment is taken.
export function Providers({ children }) {
  const [items, setItems] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState('');
  const loaded = useRef(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setItems(JSON.parse(raw)); } catch {}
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

  const add = useCallback((slug, qty = 1) => {
    setItems((cur) => {
      const found = cur.find((i) => i.slug === slug);
      return found ? cur.map((i) => (i.slug === slug ? { ...i, qty: i.qty + qty } : i)) : [...cur, { slug, qty }];
    });
    setCartOpen(true);
  }, []);
  const setQty = useCallback((slug, qty) => setItems((cur) => (qty <= 0 ? cur.filter((i) => i.slug !== slug) : cur.map((i) => (i.slug === slug ? { ...i, qty } : i)))), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => ({
    items, count: items.reduce((n, i) => n + i.qty, 0), add, setQty, clear,
    menuOpen, setMenuOpen, cartOpen, setCartOpen, showToast,
  }), [items, add, setQty, clear, menuOpen, cartOpen, showToast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className={`toast${toast ? ' is-visible' : ''}`} role="status" aria-live="polite">{toast}</div>
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);
