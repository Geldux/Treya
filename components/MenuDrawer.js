'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import SmartLink from './SmartLink';
import { useStore, useSite } from './Providers';
import { contact } from '@/lib/contact';
import { pic } from '@/lib/image';
import { safeHref, isExternal } from '@/lib/links';

function Row({ href, icon, label, sub, onNav }) {
  const h = safeHref(href);
  if (!h) return null;
  const inner = (<><Icon name={icon || 'leaf'} /><span>{label}{sub && <small>{sub}</small>}</span></>);
  return isExternal(h) ? <a className="menu-row" href={h}>{inner}</a> : <Link className="menu-row" href={h} onClick={onNav}>{inner}</Link>;
}

function Group({ icon, label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button className="menu-row" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name={icon || 'leaf'} /><span>{label}</span><Icon name="chevron" className="chev" />
      </button>
      {open && <div className="menu-sub">{children}</div>}
    </div>
  );
}

export default function MenuDrawer() {
  const { menuOpen, setMenuOpen } = useStore();
  const { settings, navigation, products } = useSite();
  const c = contact(settings);
  const closeRef = useRef(null);
  const close = () => setMenuOpen(false);
  useEffect(() => { if (menuOpen) closeRef.current?.focus(); }, [menuOpen]);

  const items = navigation.menu.map((m, i) => (m.children?.length
    ? <Group key={i} icon={m.icon} label={m.label}>{m.children.map((ch, j) => <SmartLink key={j} href={ch.link} onClick={close}>{ch.label}</SmartLink>)}</Group>
    : <Row key={i} href={m.link} icon={m.icon} label={m.label} onNav={close} />));
  if (navigation.menuShowProducts && products.length) {
    items.splice(Math.min(items.length, 6), 0, (
      <Group key="products" icon="bag" label="All Products">
        <Link href="/collections/all-products/" onClick={close}>View all products</Link>
        {products.map((p) => <Link key={p.slug} href={`/products/${p.slug}/`} onClick={close}>{p.short || p.name}</Link>)}
      </Group>
    ));
  }
  const extra = [
    c.whatsappHref && <Row key="wa" href={c.whatsappHref} icon="whatsapp" label="Chat on WhatsApp" />,
    c.emailHref && <Row key="em" href={c.emailHref} icon="mail" label="Email us" sub={c.email} />,
    c.phoneHref && <Row key="ph" href={c.phoneHref} icon="phone" label="Call us" sub={c.phone} />,
  ].filter(Boolean);
  const all = [...items, ...extra];
  const per = Math.ceil(all.length / 3);
  const cols = [all.slice(0, per), all.slice(per, per * 2), all.slice(per * 2)];

  return (
    <>
      <div className={`overlay${menuOpen ? ' is-open' : ''}`} onClick={close} aria-hidden="true" />
      <nav className={`menu-drawer${menuOpen ? ' is-open' : ''}`} aria-label="Main menu" role="dialog" aria-modal="true" aria-hidden={!menuOpen} inert={!menuOpen ? true : undefined}>
        <div className="menu-drawer__top">
          <Link href="/" className="logo" onClick={close} aria-label={`${settings.brandName} home`}><img {...pic(settings.logo, '104px', 256)} alt={settings.brandName} width="640" height="345" /></Link>
          <button ref={closeRef} className="icon-btn" aria-label="Close menu" onClick={close}><Icon name="close" /></button>
        </div>
        <div className="menu-grid">
          {cols.map((col, i) => (
            <div key={i}>
              {col}
              {i === 2 && (
                <>
                  {navigation.menuButton?.label && <div className="menu-cta"><SmartLink href={navigation.menuButton.link} className="btn btn-primary btn-block" onClick={close}>{navigation.menuButton.label}</SmartLink></div>}
                  {c.socials.length > 0 && (
                    <div className="socials">
                      {c.socials.map(([s, href]) => <a key={s} className="social" href={href} aria-label={s} target="_blank" rel="noopener noreferrer"><Icon name={s} /></a>)}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </nav>
    </>
  );
}
