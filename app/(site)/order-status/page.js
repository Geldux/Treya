import Breadcrumbs from '@/components/Breadcrumbs';
import OrderLookup from '@/components/OrderLookup';

export const metadata = { title: 'Find your order', robots: { index: false, follow: true } };

export default function OrderStatus() {
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Find your order']]} />
      <div className="container co-done">
        <h1>Find your order</h1>
        <p>Enter your order number and the mobile number you used at checkout to see its progress and invoice.</p>
        <OrderLookup />
      </div>
    </>
  );
}
