import Link from 'next/link';
import Invoice from '@/components/Invoice';
import { invoiceForCustomer } from '@/lib/server/invoice';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Invoice', robots: { index: false, follow: false } };

// Opens only with the order's private link, and only after the order is paid.
export default async function CustomerInvoice({ searchParams }) {
  const sp = await searchParams;
  const number = String(sp?.o || '').slice(0, 20);
  const token = String(sp?.t || '').slice(0, 60);
  const data = await invoiceForCustomer(number, token).catch(() => null);
  if (!data) {
    return (
      <div className="inv-wrap inv-missing">
        <h1>Invoice not available</h1>
        <p>The invoice opens once the payment for the order is confirmed. Please check the link, or try again in a minute.</p>
        <Link href="/" className="btn btn-primary">Back to the shop</Link>
      </div>
    );
  }
  const back = <Link href={`/checkout/success/?o=${encodeURIComponent(number)}&t=${encodeURIComponent(token)}`} className="btn btn-outline btn-sm">Back to your order</Link>;
  return <Invoice data={data} back={back} />;
}
