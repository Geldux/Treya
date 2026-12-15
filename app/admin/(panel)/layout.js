import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { requireAdmin } from '@/lib/server/auth';
import Shell from '@/components/admin/Shell';

export default async function PanelLayout({ children }) {
  const admin = await requireAdmin(undefined, { allowTemp: true });
  const path = (await headers()).get('x-treya-path') || '';
  if (admin.mustChangePassword && !path.startsWith('/admin/account')) redirect('/admin/account?first=1');
  return <Shell admin={admin}>{children}</Shell>;
}
