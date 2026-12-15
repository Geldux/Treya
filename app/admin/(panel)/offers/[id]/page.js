import { notFound } from 'next/navigation';
import { listOffers, listProducts } from '@/app/admin/actions';
import OfferEditor from '@/components/admin/OfferEditor';
export default async function EditOffer({ params }) {
  const { id } = await params;
  const [offers, products] = await Promise.all([listOffers(), listProducts()]);
  const o = id === 'new' ? null : offers.find((x) => x.id === id);
  if (id !== 'new' && !o) notFound();
  return <OfferEditor offer={o} products={products.filter((p) => p.status !== 'archived')} />;
}
