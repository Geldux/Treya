import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { withDefaults } from '@/lib/server/content';
import PrintButton from '@/components/PrintButton';

export const metadata = { title: 'Packing slip' };

// One page to print and put in the box: the address label at the top, then what to pack.
export default async function PackingSlip({ params }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) notFound();
  const [{ rows }, docs] = await Promise.all([
    query('select number, status, items, customer, created_at, paid_at, shipping, total, note, test, inventory_review, fulfilment from orders where id = $1', [id]),
    query("select published from site_content where key = 'settings'"),
  ]);
  const o = rows[0];
  if (!o || o.inventory_review || o.fulfilment === 'cancelled' || !['paid','partially_refunded','cod'].includes(o.status)) notFound();
  const s = withDefaults('settings', docs.rows[0]?.published);
  const c = o.customer || {};
  const count = o.items.reduce((n, l) => n + l.qty, 0);
  return (
    <div className="inv-wrap">
      <div className="inv-actions no-print">
        <Link href={`/admin/orders/${id}`} className="btn btn-outline btn-sm">Back to order</Link>
        <PrintButton />
      </div>
      <article className="inv slip">
        {o.test && <h1>TEST ORDER — DO NOT SHIP</h1>}
        <section className="slip-label">
          <p className="slip-to">Deliver to</p>
          <p className="slip-name">{c.name}</p>
          <p>{c.address}{c.landmark ? `, near ${c.landmark}` : ''}</p>
          <p>{c.city}, {c.state}</p>
          <p className="slip-pin">PIN {c.pincode}</p>
          <p>Mobile +91 {c.phone}</p>
          <p className="slip-order">Order {o.number} · {o.status === 'cod' ? `Cash on delivery: collect ₹ ${Number(o.total).toLocaleString('en-IN')}` : 'Prepaid, no money to collect'}</p>
          <p className="slip-from">From: {s.brandName}{s.company ? `, ${s.company}` : ''}{s.phone ? ` · ${s.phone}` : ''}</p>
        </section>
        <section>
          <h2>Pack these items ({count})</h2>
          <table>
            <thead><tr><th className="l">Item</th><th>Qty</th><th>Packed</th></tr></thead>
            <tbody>
              {o.items.map((l) => (
                <tr key={l.slug}><td className="l">{l.name}{l.size ? `, ${l.size}` : ''}{l.sku ? <small>{l.sku}</small> : null}</td><td><b>{l.qty}</b></td><td>☐</td></tr>
              ))}
            </tbody>
          </table>
          {o.note && <p className="inv-small">Team note: {o.note}</p>}
          <p className="inv-small">Thank you for your order. Questions? {s.email}{s.phone ? ` · ${s.phone}` : ''}</p>
        </section>
      </article>
    </div>
  );
}
