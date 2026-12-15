import Link from 'next/link';
import Icon from './Icons';
import { site, socialLinks } from '@/lib/site';

const cols = [
  ['Your journey', [['Take the hair test', '/hair-test/'], ['Shop products', '/collections/all-products/'], ['Customer stories', '/#stories'], ['Blogs', '/blogs/all/']]],
  ['Company', [['Our story', '/pages/about-us/'], ['FAQs', '/pages/faq/'], ['Money back promise', '/pages/money-back-policy/']]],
  ['Legal', [['Privacy policy', '/pages/privacy-policy/'], ['Terms of service', '/pages/terms-of-service/'], ['Return policy', '/pages/return-policy/']]],
];

export default function Footer() {
  const socials = socialLinks();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src="/images/treya-logo-light.webp" alt="Treya" width="1002" height="692" loading="lazy" />
            <p>Hair care built around you: a free hair test, a plan made for your hair, and real people to guide you.</p>
          </div>
          {cols.map(([h, links]) => (
            <div className="footer-col" key={h}>
              <h4>{h}</h4>
              {links.map(([t, href]) => <Link key={t} href={href}>{t}</Link>)}
            </div>
          ))}
          <div className="footer-col">
            <h4>Contact</h4>
            <a href={site.emailHref}>{site.email}</a>
            {site.phoneHref && <a href={site.phoneHref}>{site.phone}</a>}
            {site.whatsappHref && <a href={site.whatsappHref}>WhatsApp</a>}
          </div>
        </div>
        <div className="footer-bottom">
          <div>
            <p>{site.company}</p>
            <p style={{ marginTop: 6 }}>© {new Date().getFullYear()} Treya. All rights reserved.</p>
            <p style={{ marginTop: 6, fontSize: 12, color: 'rgba(255,250,238,0.6)' }}>Treya products are for cosmetic and wellness use. They are not meant to diagnose, treat or cure any disease. Results differ from person to person.</p>
          </div>
          {socials.length > 0 && (
            <div className="socials" style={{ marginTop: 0 }}>
              {socials.map(([s, href]) => <a key={s} className="social" href={href} aria-label={s}><Icon name={s} /></a>)}
            </div>
          )}
        </div>
        <div className="footer-logo" aria-hidden="true">TREYA</div>
      </div>
    </footer>
  );
}
