import { notFound } from 'next/navigation';
import { getOrder } from '@/app/admin/actions';
import { testMode } from '@/lib/server/payments';
import OrderDetail from '@/components/admin/OrderDetail';
export default async function Order({ params }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  return <OrderDetail order={JSON.parse(JSON.stringify(order))} testMode={testMode()} />;
}
