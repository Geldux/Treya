import Link from 'next/link';
import { requireAdmin } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { withDefaults, rowToOffer } from '@/lib/server/content';
import { offerLive } from '@/lib/pricing';
import { DOCS } from '@/lib/admin/schemas';
import { when } from '@/components/admin/format';

export default async function AdminHome() {
  const admin = await requireAdmin();
  const [prods, offers, docs, recent, orders] = await Promise.all([
    query("select status, coalesce((data->>'inStock')::boolean, true) as in_stock from products"),
    query('select * from offers'),
    query('select key, draft, published, published_at from site_content'),
    query('select at, actor, action, target from audit_log order by id desc limit 8'),
    query("select count(*) filter (where status = 'paid' and fulfilment in ('new', 'packed'))::int as to_ship from orders").catch(() => ({ rows: [{ to_ship: 0 }] })),
  ]);
  const p = prods.rows;
  const live = p.filter((r) => r.status === 'live').length;
  const hidden = p.filter((r) => r.status === 'hidden').length;
  const out = p.filter((r) => r.status === 'live' && !r.in_stock).length;
  const of = offers.rows.map(rowToOffer);
  const running = of.filter((o) => offerLive(o)).length;
  const later = of.filter((o) => o.active && o.startsAt && new Date(o.startsAt) > new Date()).length;
  const bar = withDefaults('announcement', docs.rows.find((r) => r.key === 'announcement')?.published);
  const barOn = bar.messages.filter((m) => m.on && m.text && (!m.endsAt || new Date(m.endsAt) > new Date())).length;
  const drafts = docs.rows.filter((r) => JSON.stringify(r.draft) !== JSON.stringify(r.published)).map((r) => r.key);
  const hour = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="a-page">
      <h1>{hello}{admin.name ? `, ${admin.name.split(' ')[0]}` : ''}</h1>
      <p className="a-sub">Here is how the site looks right now.</p>

      {drafts.length > 0 && (
        <div className="a-notice">
          <b>Not published yet:</b> {drafts.map((k, i) => <span key={k}>{i > 0 && ', '}<Link href={`/admin/website/${k}`}>{DOCS[k]?.title || k}</Link></span>)}. Visitors still see the older version.
        </div>
      )}

      <div className="a-tiles">
        <Link href="/admin/orders" className="a-tile"><b>{orders.rows[0].to_ship}</b><span>Orders to ship</span></Link>
        <Link href="/admin/products" className="a-tile"><b>{live}</b><span>Products on the site</span>{(hidden > 0 || out > 0) && <small>{[hidden && `${hidden} hidden`, out && `${out} out of stock`].filter(Boolean).join(' · ')}</small>}</Link>
        <Link href="/admin/offers" className="a-tile"><b>{running}</b><span>Offers running now</span>{later > 0 && <small>{later} starting later</small>}</Link>
        <Link href="/admin/website/announcement" className="a-tile"><b>{barOn ? 'On' : 'Off'}</b><span>Promo line at the top</span>{barOn > 0 && <small>{bar.messages.find((m) => m.on && m.text)?.text}</small>}</Link>
      </div>

      <h2 className="a-h2">Quick actions</h2>
      <div className="a-quick">
        <Link href="/admin/website/announcement" className="a-btn">Change the promo line</Link>
        <Link href="/admin/products/new" className="a-btn">Add a product</Link>
        <Link href="/admin/offers/new" className="a-btn">Start an offer</Link>
        <Link href="/admin/website/home" className="a-btn">Edit the homepage</Link>
        <Link href="/admin/media" className="a-btn">Upload photos</Link>
      </div>

      <h2 className="a-h2">Recent changes</h2>
      {recent.rows.length === 0 ? <p className="a-help">No changes yet.</p> : (
        <ul className="a-log">
          {recent.rows.map((r, i) => <li key={i}><span>{r.action}{r.target ? `: ${r.target}` : ''}</span><small>{r.actor} · {when(r.at)}</small></li>)}
        </ul>
      )}
    </div>
  );
}
