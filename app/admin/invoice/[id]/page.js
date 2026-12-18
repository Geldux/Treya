import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/server/auth';
import { invoiceForAdmin } from '@/lib/server/invoice';
import Invoice from '@/components/Invoice';

export const metadata = { title: 'Invoice' };

export default async function AdminInvoice({ params }) {
  await requireAdmin();
  const { id } = await params;
  const data = await invoiceForAdmin(id);
  if (!data) notFound();
  return <Invoice data={data} back={<Link href={`/admin/orders/${id}`} className="btn btn-outline btn-sm">Back to order</Link>} />;
}
