import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/server/auth';
import { dbConfigured, query } from '@/lib/server/db';
import LoginForm from '@/components/admin/LoginForm';

export default async function Login() {
  if (!dbConfigured()) return <NoDb />;
  if (await getAdmin()) redirect('/admin');
  const { rows } = await query('select count(*)::int as n from admins');
  if (rows[0].n === 0) redirect('/admin/setup');
  return <LoginForm />;
}

function NoDb() {
  return (
    <div className="a-auth"><div className="a-card">
      <h1>Treya admin</h1>
      <p>The admin panel needs its database connected before anyone can sign in.</p>
    </div></div>
  );
}
