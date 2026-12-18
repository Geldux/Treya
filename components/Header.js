'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Icon from './Icons';
import SmartLink from './SmartLink';
import { useStore, useSite } from './Providers';
import { contact } from '@/lib/contact';
import ThemeLogo from './ThemeLogo';
import ThemeToggle from './ThemeToggle';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { count, setMenuOpen, setCartOpen } = useStore();
  const { settings, navigation } = useSite();
  const c = contact(settings);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link href="/" className="logo" aria-label={`${settings.brandName} home`}>
          <ThemeLogo settings={settings} sizes="(min-width: 900px) 104px, 82px" priority />
        </Link>
        <nav className="site-nav" aria-label="Main">
          {navigation.headerLinks.map((l, i) => <SmartLink key={i} href={l.link}>{l.label}</SmartLink>)}
        </nav>
        <div className="site-header__actions">
          {navigation.headerButton?.label && <SmartLink href={navigation.headerButton.link} className="btn btn-primary btn-sm hide-mobile">{navigation.headerButton.label}</SmartLink>}
          {c.whatsappHref && <a href={c.whatsappHref} className="icon-btn" aria-label="Chat with us on WhatsApp"><Icon name="whatsapp" /></a>}
          <ThemeToggle />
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
