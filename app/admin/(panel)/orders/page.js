import { listOrders, orderStats } from '@/app/admin/actions';
import OrderList from '@/components/admin/OrderList';
export default async function Orders() {
  const [initial, stats] = await Promise.all([listOrders('to-ship'), orderStats()]);
  return <OrderList initial={initial} stats={stats} />;
}
