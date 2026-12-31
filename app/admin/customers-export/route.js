import { requireAdmin } from '@/lib/server/auth';
import { query } from '@/lib/server/db';

// Downloads the customer list as a spreadsheet file (CSV).
export const dynamic = 'force-dynamic';
const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stops spreadsheet formulas
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET() {
  await requireAdmin();
  const { rows } = await query(
    `select customer->>'phone' as phone,
            (array_agg(customer->>'name' order by created_at desc))[1] as name,
            (array_agg(customer->>'email' order by created_at desc))[1] as email,
            (array_agg(customer->>'city' order by created_at desc))[1] as city,
            (array_agg(customer->>'state' order by created_at desc))[1] as state,
            count(*)::int as orders, sum(total - refunded_paise / 100)::int as spent, min(paid_at) as first_order, max(paid_at) as last_order
       from orders where status in ('paid', 'partially_refunded', 'refunded') and not test
      group by customer->>'phone' order by max(paid_at) desc limit 20000`);
  const head = ['Name', 'Phone', 'Email', 'City', 'State', 'Orders', 'Spent', 'First order', 'Last order'];
  const lines = rows.map((r) => [r.name, r.phone, r.email, r.city, r.state, r.orders, r.spent, r.first_order?.toISOString(), r.last_order?.toISOString()].map(cell).join(','));
  return new Response(`\uFEFF${[head.map(cell).join(','), ...lines].join('\r\n')}`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="treya-customers-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' },
  });
}
