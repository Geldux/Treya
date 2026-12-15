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
  const gallery = (p.gallery || [p.image]).map(img);
  const kit = p.slug.endsWith('-kit');
  const benefitImg = kit ? 'ingredients-board' : p.gallery[2];
  const howImg = kit ? 'products-group' : p.gallery[1];
  const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Products', '/collections/all-products/'], [p.short]]} />
      <div className="container">
        <div className="pdp">
          <Gallery images={gallery} alt={p.name} />
          <div className="pdp__info">
            <h1>{p.name}</h1>
            <p className="pdp__sub">{p.subtitle}</p>
            <span className="pdp__badge"><span><Icon name="leaf" /></span>Made with herbal ingredients</span>
            <div className="pdp__pricebox">
              <p className="pdp__price">{inr(p.price)}{off > 0 && <><small>MRP <s>{inr(p.mrp)}</s></small><span className="off">{off}% off</span></>}</p>
              <div className="pdp__meta"><span className="note">Incl. of all taxes</span><span className="note">Net quantity: {p.size}</span></div>
            </div>
            <div className="pdp__actions">
              <AddToCart slug={p.slug} className="btn btn-primary btn-block">Add to cart</AddToCart>
              <p className="note">Payments are not switched on yet. No money is taken on this site.</p>
            </div>
            <div className="pdp__perks">
              <div><Icon name="leaf" />Herbal blend</div>
              <div><Icon name="people" />Coach support</div>
              <div><Icon name="shield" />Money back promise</div>
            </div>
          </div>
        </div>

        <section className="pdp-block">
          <img src={img(benefitImg)} alt="" loading="lazy" />
          <div><h2 className="h2">Benefits</h2><Accordion items={p.benefits} compact defaultOpen={0} /></div>
        </section>
        <section className="pdp-block flip">
          <img src={img(howImg)} alt="" loading="lazy" />
          <div><h2 className="h2">How to use it</h2><Accordion items={p.howTo} compact defaultOpen={0} /></div>
        </section>
        <section className="pdp-block single">
          <div><h2 className="h2">Questions</h2><Accordion items={productFaqs} compact /></div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <Carousel kind="reviews" label="Reviews" head={<h2 className="h2">What people say <Sample /></h2>}>
            {reviews.map((r, i) => (
              <article className="review-card" key={i}><span className="stars">★★★★★</span><p>{r.text}</p><b>{r.name}</b></article>
            ))}
          </Carousel>
        </section>
        <section className="section" style={{ paddingTop: 0 }}>
          <Carousel kind="products" label="More products" head={<h2 className="h2">You may also like</h2>}>
            {products.filter((x) => x.slug !== p.slug).map((x) => <ProductCard p={x} key={x.slug} />)}
          </Carousel>
        </section>
      </div>
    </>
  );
}
