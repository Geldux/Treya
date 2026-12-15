'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Icon from './Icons';
import { useStore } from './Providers';
import { site } from '@/lib/site';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { count, setMenuOpen, setCartOpen } = useStore();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link href="/" className="logo" aria-label="Treya home">
          <img src="/images/treya-logo-mark.webp" alt="Treya" width="640" height="345" />
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link href="/collections/all-products/">Shop</Link>
          <Link href="/hair-test/">Hair test</Link>
          <Link href="/pages/about-us/">Our story</Link>
          <Link href="/pages/faq/">FAQs</Link>
        </nav>
        <div className="site-header__actions">
          <Link href="/hair-test/" className="btn btn-primary btn-sm hide-mobile">Take the hair test</Link>
          {site.whatsappHref && <a href={site.whatsappHref} className="icon-btn" aria-label="Chat with us on WhatsApp"><Icon name="whatsapp" /></a>}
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
