import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import Gallery from '@/components/Gallery';
import Accordion from '@/components/Accordion';
import AddToCart from '@/components/AddToCart';
import Carousel from '@/components/Carousel';
import ProductCard from '@/components/ProductCard';
import Sample from '@/components/Sample';
import Icon from '@/components/Icons';
import { inr } from '@/components/format';
import { products, productFaqs, reviews, img } from '@/lib/data';

export function generateStaticParams() { return products.map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  return p ? { title: p.short, description: p.subtitle } : {};
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const gallery = [img(p.image), img('ingredients-board'), img('products-group'), img('ingredient-rosemary')];
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Products', '/collections/all-products/'], [p.short]]} />
      <div className="container">
        <div className="pdp">
          <Gallery images={gallery} alt={p.name} />
          <div className="pdp__info">
            <h1>{p.name}</h1>
            <p className="pdp__sub">{p.subtitle}</p>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="g-logo" style={{ width: 44, height: 44 }}><Icon name="leaf" size={22} /></span>
              <span style={{ fontWeight: 800, color: 'var(--ink)', letterSpacing: '0.04em', fontSize: 14 }}>MADE WITH HERBAL INGREDIENTS</span>
            </div>
            <span className="note">Incl. of all taxes</span>
            <p className="pdp__price">{inr(p.price)}{p.mrp > p.price && <> <small>MRP: <s>{inr(p.mrp)}</s></small> <span className="off">{Math.round((1 - p.price / p.mrp) * 100)}% off</span></>}</p>
            <p>Net quantity: {p.size}</p>
            <div className="pdp__actions">
              <AddToCart slug={p.slug} className="btn btn-lime btn-block">ADD TO CART</AddToCart>
              <p className="note">Payments are not switched on yet. No money is taken on this site.</p>
            </div>
          </div>
        </div>

        <section className="pdp-block">
          <img src={img('ingredients-board')} alt="" loading="lazy" />
          <div><h2 className="h2" style={{ marginBottom: 12 }}>Benefits</h2><Accordion items={p.benefits} compact defaultOpen={0} /></div>
        </section>
        <section className="pdp-block">
          <div><h2 className="h2" style={{ marginBottom: 12 }}>How does it work?</h2><Accordion items={p.howTo} compact defaultOpen={0} /></div>
          <img src={img(p.image)} alt="" loading="lazy" />
        </section>
        <section className="pdp-block" style={{ gridTemplateColumns: '1fr' }}>
          <div><h2 className="h2" style={{ marginBottom: 12 }}>FAQ’s</h2><Accordion items={productFaqs} compact /></div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <Carousel label="Reviews" head={<h2 className="h2">The result <Sample /></h2>}>
            {reviews.map((r, i) => (
              <article className="review-card" key={i}><span className="stars">★★★★★</span><p>{r.text}</p><b>{r.name}</b></article>
            ))}
          </Carousel>
        </section>
        <section className="section" style={{ paddingTop: 0 }}>
          <Carousel label="More products" head={<h2 className="h2">You may also like</h2>}>
            {products.filter((x) => x.slug !== p.slug).map((x) => <ProductCard p={x} key={x.slug} />)}
          </Carousel>
        </section>
      </div>
    </>
  );
}
