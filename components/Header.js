'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon, { Wordmark } from './Icons';
import { useStore } from './Providers';
import { site } from '@/lib/site';

export default function Header() {
  const path = usePathname();
  const home = path === '/';
  const [scrolled, setScrolled] = useState(false);
  const { count, setMenuOpen, setCartOpen } = useStore();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-header${home ? ' is-transparent' : ''}${scrolled ? ' is-scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link href="/" aria-label="Treya home"><Wordmark /></Link>
        <div className="site-header__actions">
          <Link href="/hair-test/" className="btn btn-white hide-mobile">TAKE THE HAIR TEST<sup>™</sup></Link>
          <Link href="/cart/" className="btn btn-ghost-white hide-mobile">My Orders</Link>
          <a href={site.whatsappHref} className="icon-btn" aria-label="Chat with us on WhatsApp"><Icon name="whatsapp" /></a>
          <button className="icon-btn" aria-label={`Open cart, ${count} items`} onClick={() => setCartOpen(true)}>
            <Icon name="cart" />
            {count > 0 && <span className="cart-count">{count}</span>}
          </button>
          <button className="icon-btn" aria-label="Open menu" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}><Icon name="menu" /></button>
        </div>
      </div>
    </header>
  );
}
