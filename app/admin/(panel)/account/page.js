import { requireAdmin } from '@/lib/server/auth';
import Account from '@/components/admin/Account';
export default async function AccountPage({ searchParams }) {
  const me = await requireAdmin(undefined, { allowTemp: true });
  const { first } = await searchParams;
  return <Account me={me} first={first === '1' || me.mustChangePassword} />;
}
