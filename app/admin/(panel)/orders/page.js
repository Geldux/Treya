import { listOrders, orderStats } from '@/app/admin/actions';
import OrderList from '@/components/admin/OrderList';
export default async function Orders({ searchParams }) {
  const sp = await searchParams;
  const search = String(sp?.q || '').slice(0, 60);
  const [initial, stats] = await Promise.all([listOrders(search ? 'all' : 'to-ship', search), orderStats()]);
  return <OrderList initial={JSON.parse(JSON.stringify(initial))} stats={stats} search={search} />;
}
