'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { useStore } from './Providers';
import { site, socialLinks } from '@/lib/site';
import { products } from '@/lib/data';

function Row({ href, icon, label, sub, onNav }) {
  const ext = href.startsWith('http') || href.startsWith('tel:') || href.startsWith('mailto:') || href === '#';
  const inner = (<><Icon name={icon} /><span>{label}{sub && <small>{sub}</small>}</span></>);
  return ext ? <a className="menu-row" href={href}>{inner}</a> : <Link className="menu-row" href={href} onClick={onNav}>{inner}</Link>;
}

function Group({ icon, label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button className="menu-row" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name={icon} /><span>{label}</span><Icon name="chevron" className="chev" />
      </button>
      {open && <div className="menu-sub">{children}</div>}
    </div>
  );
}

export default function MenuDrawer() {
  const { menuOpen, setMenuOpen } = useStore();
  const closeRef = useRef(null);
  const close = () => setMenuOpen(false);
  useEffect(() => { if (menuOpen) closeRef.current?.focus(); }, [menuOpen]);

  return (
    <>
      <div className={`overlay${menuOpen ? ' is-open' : ''}`} onClick={close} aria-hidden="true" />
      <nav className={`menu-drawer${menuOpen ? ' is-open' : ''}`} aria-label="Main menu" role="dialog" aria-modal="true" aria-hidden={!menuOpen} inert={!menuOpen ? true : undefined}>
        <div className="menu-drawer__top">
          <Link href="/" className="logo" onClick={close} aria-label="Treya home"><img src="/images/treya-logo-mark.webp" alt="Treya" width="640" height="345" /></Link>
          <button ref={closeRef} className="icon-btn" aria-label="Close menu" onClick={close}><Icon name="close" /></button>
        </div>
        <div className="menu-grid">
          <div>
            {site.whatsappHref && <Row href={site.whatsappHref} icon="whatsapp" label="Chat on WhatsApp" />}
            <Row href="/pages/return-policy/" icon="refund" label="Returns & Refunds" onNav={close} />
            <Row href="/hair-test/" icon="test" label="Take the Hair Test" onNav={close} />
            <Group icon="science" label="Hair Science">
              <Link href="/blogs/all/how-hair-grows/" onClick={close}>How hair grows</Link>
              <Link href="/blogs/all/stress-and-hair/" onClick={close}>Stress and hair</Link>
              <Link href="/blogs/all/foods-for-hair/" onClick={close}>Food for hair</Link>
            </Group>
          </div>
          <div>
            <Row href="/#stories" icon="stories" label="Customer Stories" onNav={close} />
            <Row href="/blogs/all/" icon="blog" label="Blogs" onNav={close} />
            <Row href="/collections/all-products/" icon="combo" label="Combos" onNav={close} />
            <Group icon="bag" label="All Products">
              <Link href="/collections/all-products/" onClick={close}>View all products</Link>
              {products.map((p) => <Link key={p.slug} href={`/products/${p.slug}/`} onClick={close}>{p.short}</Link>)}
            </Group>
            <Row href="/pages/money-back-policy/" icon="shield" label="Money Back Promise" onNav={close} />
          </div>
          <div>
            <Row href="/pages/about-us/" icon="leaf" label="Our Story" onNav={close} />
            <Row href={site.emailHref} icon="mail" label="Email us" sub={site.email} />
            {site.phoneHref && <Row href={site.phoneHref} icon="phone" label="Call us" sub={site.phone} />}
            <Row href="/pages/faq/" icon="help" label="FAQs" onNav={close} />
            <div className="menu-cta">
              <Link href="/hair-test/" className="btn btn-primary btn-block" onClick={close}>Take the hair test</Link>
            </div>
            {socialLinks().length > 0 && (
              <div className="socials">
                {socialLinks().map(([s, href]) => <a key={s} className="social" href={href} aria-label={s}><Icon name={s} /></a>)}
              </div>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
