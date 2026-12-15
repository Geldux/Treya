import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/server/auth';
import { safeHref } from '@/lib/links';

// Turns on preview of unpublished changes for a signed-in admin, then opens the page.
export async function GET(req) {
  if (!(await getAdmin())) redirect('/admin/login');
  const to = safeHref(new URL(req.url).searchParams.get('to'));
  (await draftMode()).enable();
  redirect(to && to.startsWith('/') ? to : '/');
}
