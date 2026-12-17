import { notFound } from 'next/navigation';
import { getOrder } from '@/app/admin/actions';
import { requireAdmin } from '@/lib/server/auth';
import { testMode, paymentsConfigured } from '@/lib/server/payments';
import { SITE_URL } from '@/lib/site-url';
import OrderDetail from '@/components/admin/OrderDetail';
export default async function Order({ params }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  return <OrderDetail order={JSON.parse(JSON.stringify(order))} testMode={testMode()} isOwner={admin.role === 'owner'} paymentsOn={paymentsConfigured()} siteUrl={SITE_URL} />;
}
