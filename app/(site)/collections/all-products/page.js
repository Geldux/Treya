import Breadcrumbs from '@/components/Breadcrumbs';
import ProductCard from '@/components/ProductCard';
import { getSite } from '@/lib/server/content';
export async function generateMetadata() { return { title: (await getSite()).productPage.shopTitle }; }
export default async function Collection() {
  const { products, productPage } = await getSite();
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], [productPage.shopTitle]]} />
      <div className="container" style={{ paddingBottom: 48 }}>
        <div className="collection-head"><h1>{productPage.shopTitle}</h1>{productPage.shopText && <p>{productPage.shopText}</p>}</div>
        {products.length ? <div className="product-grid">{products.map((p) => <ProductCard p={p} key={p.slug} />)}</div> : <p>New products are coming soon.</p>}
      </div>
    </>
  );
}
