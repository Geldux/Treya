import { requireAdmin } from '@/lib/server/auth';
import { listTeam } from '@/app/admin/actions';
import TeamManager from '@/components/admin/TeamManager';
export default async function Team() {
  const me = await requireAdmin();
  if (me.role !== 'owner') return <div className="a-page"><h1>Team</h1><p>Only the owner can manage who has access.</p></div>;
  return <TeamManager me={me} initial={await listTeam()} />;
}
