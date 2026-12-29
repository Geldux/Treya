'use client';
import Link from 'next/link';
import Icon from './Icons';
import SmartLink from './SmartLink';
import { useSite } from './Providers';
import { contact } from '@/lib/contact';
import { pic } from '@/lib/image';

export default function Footer() {
  const { settings, navigation, paymentsReady, payments, publishedPages = [] } = useSite();
  const c = contact(settings);
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <img {...pic(settings.logoFooter, '170px', 384)} alt={settings.brandName} width="1002" height="692" loading="lazy" decoding="async" />
            <p>{settings.footerAbout}</p>
          </div>
          {navigation.footerColumns.map((col, i) => (
            <div className="footer-col" key={i}>
              <h2 className="footer-col__title">{col.title}</h2>
              {col.links.map((l, j) => <SmartLink key={j} href={l.link}>{l.label}</SmartLink>)}
            </div>
          ))}
          <div className="footer-col">
            <h2 className="footer-col__title">Contact</h2>
            {c.emailHref && <Link href="/contact/">Contact us</Link>}
            {c.emailHref && <a href={c.emailHref}>{c.email}</a>}
            {c.phoneHref && <a href={c.phoneHref}>{c.phone}</a>}
            {c.whatsappHref && <a href={c.whatsappHref}>WhatsApp</a>}
            {(paymentsReady || payments?.cod !== false) && <Link href="/order-status/">Find your order</Link>}
          </div>
        </div>
        <div className="footer-bottom">
          <div>
            {settings.company && <p>{settings.company}</p>}
            <p style={{ marginTop: 6 }}>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</p>
            <p className="footer-legal">{[['privacy-policy','Privacy policy'],['terms-of-service','Terms of service'],['return-policy','Return policy']].filter(([slug]) => publishedPages.includes(slug)).map(([slug,label]) => <Link key={slug} href={`/pages/${slug}/`}>{label}</Link>)}</p>
            {settings.disclaimer && <p style={{ marginTop: 6, fontSize: 12, color: 'rgba(255,250,238,0.6)' }}>{settings.disclaimer}</p>}
          </div>
          {c.socials.length > 0 && (
            <div className="socials" style={{ marginTop: 0 }}>
              {c.socials.map(([s, href]) => <a key={s} className="social" href={href} aria-label={s} target="_blank" rel="noopener noreferrer"><Icon name={s} /></a>)}
            </div>
          )}
        </div>
        <div className="footer-logo" aria-hidden="true" data-text={settings.brandName.toUpperCase()} />
      </div>
    </footer>
  );
}
