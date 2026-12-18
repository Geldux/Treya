'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/app/admin/actions';

const NAV = [
  ['/admin', 'Home', '⌂'],
  ['/admin/orders', 'Orders', '▤'],
  ['/admin/products', 'Products', '▦'],
  ['/admin/offers', 'Offers', '％'],
  ['/admin/website', 'Website', '✎'],
  ['/admin/more', 'More', '⋯'],
];
const MORE = [
  ['/admin/customers', 'Customers'],
  ['/admin/payments', 'Payments'],
  ['/admin/website/tax', 'GST and invoices'],
  ['/admin/website/announcement', 'Promo line'],
  ['/admin/media', 'Photos'],
  ['/admin/usage', 'Usage and limits'],
  ['/admin/team', 'Team', 'owner'],
  ['/admin/activity', 'Activity', 'owner'],
  ['/admin/account', 'My account'],
];

export default function Shell({ admin, children }) {
  const path = usePathname().replace(/\/$/, '') || '/admin';
  const active = (href) => (href === '/admin' ? path === '/admin' : path.startsWith(href) || (href === '/admin/more' && MORE.some(([h]) => path.startsWith(h) && !h.startsWith('/admin/website'))));
  return (
    <div className="a-shell">
      <aside className="a-side" aria-label="Admin menu">
        <Link href="/admin" className="a-side__brand"><img src="/images/treya-logo-mark.webp" alt="" /><span>Admin</span></Link>
        <nav>
          {NAV.slice(0, 5).map(([href, label, ic]) => <Link key={href} href={href} className={active(href) ? 'is-active' : ''}><i aria-hidden="true">{ic}</i>{label}</Link>)}
          <hr />
          {MORE.filter(([, , role]) => !role || admin.role === role).map(([href, label]) => <Link key={href} href={href} className={path.startsWith(href) ? 'is-active' : ''}>{label}</Link>)}
        </nav>
        <div className="a-side__foot">
          <a href="/" target="_blank" rel="noopener">View site ↗</a>
          <span title={admin.email}>{admin.name || admin.email}</span>
          <form action={logoutAction}><button className="a-link">Sign out</button></form>
        </div>
      </aside>
      <div className="a-main">
        <header className="a-top">
          <Link href="/admin" className="a-top__brand"><img src="/images/treya-logo-mark.webp" alt="Treya" /><span>Admin</span></Link>
          <a href="/" target="_blank" rel="noopener" className="a-btn a-btn--quiet">View site ↗</a>
        </header>
        <main className="a-content" id="admin-main">{children}</main>
      </div>
      <nav className="a-bottom" aria-label="Admin sections">
        {NAV.map(([href, label, ic]) => <Link key={href} href={href} className={active(href) ? 'is-active' : ''}><i aria-hidden="true">{ic}</i><span>{label}</span></Link>)}
      </nav>
    </div>
  );
}
