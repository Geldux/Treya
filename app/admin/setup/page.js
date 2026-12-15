import { redirect } from 'next/navigation';
import { dbConfigured, query } from '@/lib/server/db';
import SetupForm from '@/components/admin/SetupForm';

export default async function Setup() {
  if (!dbConfigured()) redirect('/admin/login');
  const { rows } = await query('select count(*)::int as n from admins');
  if (rows[0].n > 0) redirect('/admin/login');
  return <SetupForm enabled={(process.env.ADMIN_SETUP_CODE || '').length >= 12} />;
}
