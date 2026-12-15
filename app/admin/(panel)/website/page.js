import Link from 'next/link';
import { requireAdmin } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { DOCS, DOC_ORDER } from '@/lib/admin/schemas';
import { when } from '@/components/admin/format';

export default async function Website() {
  await requireAdmin();
  const { rows } = await query('select key, draft, published, published_at, published_by from site_content');
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  return (
    <div className="a-page">
      <h1>Website</h1>
      <p className="a-sub">Choose what to change. Edits stay private until you press Publish, so you can check them first with Preview.</p>
      <div className="a-cards">
        {DOC_ORDER.map((k) => {
          const r = byKey[k];
          const draft = r && JSON.stringify(r.draft) !== JSON.stringify(r.published);
          return (
            <Link key={k} href={`/admin/website/${k}`} className="a-cardlink">
              <b>{DOCS[k].title}</b>
              <span>{DOCS[k].help}</span>
              <small>{draft ? <em className="a-pill a-pill--warn">Unpublished changes</em> : r?.published_at ? `Published ${when(r.published_at)}` : 'Not changed yet'}</small>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
