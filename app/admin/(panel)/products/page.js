import { listProducts } from '@/app/admin/actions';
import ProductList from '@/components/admin/ProductList';
export default async function Products() {
  return <ProductList initial={await listProducts()} />;
}
