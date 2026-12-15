import { listOffers, listProducts } from '@/app/admin/actions';
import OfferList from '@/components/admin/OfferList';
export default async function Offers() {
  const [offers, products] = await Promise.all([listOffers(), listProducts()]);
  return <OfferList initial={offers} products={products} />;
}
