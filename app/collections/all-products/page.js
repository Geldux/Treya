import Breadcrumbs from '@/components/Breadcrumbs';
import ProductCard from '@/components/ProductCard';
import { products } from '@/lib/data';
export const metadata = { title: 'All products' };
export default function Collection() {
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['All products']]} />
      <div className="container" style={{ paddingBottom: 48 }}>
        <div className="collection-head"><h1>All products</h1><p>Every Treya product, also available on its own.</p></div>
        <div className="product-grid">{products.map((p) => <ProductCard p={p} key={p.slug} />)}</div>
      </div>
    </>
  );
}
