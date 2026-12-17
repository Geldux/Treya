import Link from 'next/link';
import { requireAdmin } from '@/lib/server/auth';
import { logoutAction } from '@/app/admin/actions';

export default async function More() {
  const admin = await requireAdmin();
  const links = [
    ['/admin/website/announcement', 'Promo line at the top', 'Turn the top message on or off'],
    ['/admin/customers', 'Customers', 'Everyone who has bought, with their orders'],
    ['/admin/payments', 'Payments', 'Razorpay, delivery charges and discount codes'],
    ['/admin/website/tax', 'GST and invoices', 'Your GSTIN, tax rates and invoice numbers'],
    ['/admin/website', 'Website', 'Homepage, menus, pages, blog and more'],
    ['/admin/media', 'Photos', 'Upload and manage photos'],
    ['/admin/usage', 'Usage and limits', 'How full the free storage is, and what the site can handle'],
    ...(admin.role === 'owner' ? [['/admin/team', 'Team', 'Who can sign in to this panel'], ['/admin/activity', 'Activity', 'Every change, with who made it']] : []),
    ['/admin/account', 'My account', 'Password and 2-step sign in'],
  ];
  return (
    <div className="a-page">
      <h1>More</h1>
      <div className="a-cards">
        {links.map(([href, t, d]) => <Link key={href} href={href} className="a-cardlink"><b>{t}</b><span>{d}</span></Link>)}
      </div>
      <p style={{ marginTop: 24 }}>Signed in as {admin.email}</p>
      <form action={logoutAction}><button className="a-btn">Sign out</button></form>
    </div>
  );
}
