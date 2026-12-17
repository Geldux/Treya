import { listCustomers } from '@/app/admin/actions';
import CustomerList from '@/components/admin/CustomerList';
export default async function Customers() {
  const initial = await listCustomers();
  return <CustomerList initial={JSON.parse(JSON.stringify(initial))} />;
}
