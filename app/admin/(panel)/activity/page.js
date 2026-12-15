import { requireAdmin } from '@/lib/server/auth';
import { listActivity } from '@/app/admin/actions';
import { when } from '@/components/admin/format';
export default async function Activity() {
  const me = await requireAdmin();
  if (me.role !== 'owner') return <div className="a-page"><h1>Activity</h1><p>Only the owner can see the full activity list.</p></div>;
  const rows = await listActivity();
  return (
    <div className="a-page">
      <h1>Activity</h1>
      <p className="a-sub">The last 200 changes and sign ins, newest first.</p>
      <ul className="a-log">{rows.map((r, i) => <li key={i}><span>{r.action}{r.target ? `: ${r.target}` : ''}</span><small>{r.actor} · {when(r.at)}</small></li>)}</ul>
    </div>
  );
}
