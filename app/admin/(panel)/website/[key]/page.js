import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { DOCS } from '@/lib/admin/schemas';
import { loadDoc } from '@/app/admin/actions';
import DocEditor from '@/components/admin/DocEditor';

export default async function EditDoc({ params }) {
  const { key } = await params;
  if (!DOCS[key]) notFound();
  await requireAdmin();
  const doc = await loadDoc(key);
  const { rows } = await query("select slug, data->>'name' as name, data->>'short' as short from products where status <> 'archived' order by sort");
  return <DocEditor docKey={key} initial={doc} products={rows} />;
}
