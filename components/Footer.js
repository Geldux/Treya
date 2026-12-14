import Link from 'next/link';
import Icon from './Icons';
import { site } from '@/lib/site';

const cols = [
  ['Your journey', [['Take the hair test', '/hair-test/'], ['Shop products', '/collections/all-products/'], ['Customer stories', '/#stories'], ['Blogs', '/blogs/all/']]],
  ['Company', [['Our story', '/pages/about-us/'], ['FAQs', '/pages/faq/'], ['Contact us', `mailto:${site.email}`]]],
  ['Legal', [['Privacy policy', '/pages/privacy-policy/'], ['Terms of service', '/pages/terms-of-service/'], ['Return policy', '/pages/return-policy/'], ['Money back promise', '/pages/money-back-policy/']]],
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <a className="footer-phone" href={site.phoneHref}><Icon name="phone" size={18} /> {site.phone}</a>
        <div className="footer-grid">
          {cols.map(([h, links]) => (
            <div className="footer-col" key={h}>
              <h4>{h}</h4>
              {links.map(([t, href]) => (href.startsWith('mailto') ? <a key={t} href={href}>{t}</a> : <Link key={t} href={href}>{t}</Link>))}
            </div>
          ))}
          <div className="footer-col">
            <h4>Hair centres</h4>
            <a href="#">Locations coming soon</a>
          </div>
          <div className="footer-app">
            <h4 style={{ color: '#fff', fontSize: 16 }}>Get the Treya app</h4>
            <p style={{ fontSize: 14, marginTop: 6 }}>Track your routine, follow your diet plan and chat with your coach.</p>
            <div className="store-badges">
              <a className="store-badge" href={site.playStoreHref}><Icon name="play" size={18} /><span>GET IT ON<b>Google Play</b></span></a>
              <a className="store-badge" href={site.appStoreHref}><Icon name="apple" size={18} /><span>Download on the<b>App Store</b></span></a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <div>
            <p>{site.company}</p>
            <p style={{ marginTop: 6 }}>© {new Date().getFullYear()} Treya. All rights reserved.</p>
            <p style={{ marginTop: 6, fontSize: 12, color: '#a8a8a8' }}>Treya products are for cosmetic and wellness use. They are not meant to diagnose, treat or cure any disease. Results differ from person to person.</p>
          </div>
          <div>
            <p style={{ fontWeight: 700, color: '#fff', marginBottom: 8 }}>Catch us on</p>
            <div className="socials" style={{ marginTop: 0 }}>
              {['instagram', 'youtube', 'facebook', 'linkedin', 'x'].map((s) => <a key={s} className="social" href={site.social[s]} aria-label={s}><Icon name={s} /></a>)}
            </div>
          </div>
        </div>
        <div className="footer-logo" aria-hidden="true">TREYA</div>
      </div>
    </footer>
  );
}
