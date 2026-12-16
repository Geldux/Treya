import Breadcrumbs from '@/components/Breadcrumbs';
import ProductCard from '@/components/ProductCard';
import { cardProduct } from '@/lib/pricing';
import { getSite } from '@/lib/server/content';
export async function generateMetadata() { const pp = (await getSite()).productPage; return { title: pp.shopTitle, description: pp.shopText || undefined, alternates: { canonical: '/collections/all-products/' } }; }
export default async function Collection() {
  const { products, productPage } = await getSite();
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], [productPage.shopTitle]]} />
      <div className="container" style={{ paddingBottom: 48 }}>
        <div className="collection-head"><h1>{productPage.shopTitle}</h1>{productPage.shopText && <p>{productPage.shopText}</p>}</div>
        {products.length ? <div className="product-grid">{products.map((p) => <ProductCard p={cardProduct(p)} key={p.slug} level={2} />)}</div> : <p>New products are coming soon.</p>}
      </div>
    </>
  );
}
