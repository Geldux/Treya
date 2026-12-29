import { requireAdmin } from '@/lib/server/auth';
import Shell from '@/components/admin/Shell';

// Someone with a temporary password is sent to the change-password screen by the sign-in
// check that every admin page and every admin save runs (requireAdmin without allowTemp).
export default async function PanelLayout({ children }) {
  const admin = await requireAdmin(undefined, { allowTemp: true });
  return <Shell admin={admin}>{children}</Shell>;
}
