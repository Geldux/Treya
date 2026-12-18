import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import Gallery from '@/components/Gallery';
import Accordion from '@/components/Accordion';
import AddToCart, { BuyNow } from '@/components/AddToCart';
import Carousel from '@/components/Carousel';
import ProductCard from '@/components/ProductCard';
import Price from '@/components/Price';
import { ProductCoupons } from '@/components/CouponOffers';
import Icon from '@/components/Icons';
import { ReviewsCarousel } from '@/components/home/Sections';
import { getSite, getPublishedSite } from '@/lib/server/content';
import { img } from '@/lib/media';
import { pic } from '@/lib/image';
import { abs } from '@/lib/site-url';
import { jsonLd } from '@/lib/json-ld';
import { priceFor, cardProduct, available } from '@/lib/pricing';

export async function generateStaticParams() {
  const { products } = await getPublishedSite();
  return products.map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const site = await getSite();
  const p = site.products.find((x) => x.slug === slug);
  if (!p) return {};
  const image = img(p.images?.[0] || 'products-group');
  return {
    title: p.name,
    description: p.subtitle,
    alternates: { canonical: `/products/${p.slug}/` },
    openGraph: { type: 'website', siteName: site.settings.brandName, title: p.name, description: p.subtitle, images: [{ url: image, alt: p.name }] },
    twitter: { card: 'summary_large_image', images: [image] },
  };
}

const toItems = (list = []) => list.filter((x) => x.title || x.text).map((x) => [x.title, x.text]);

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const site = await getSite();
  const p = site.products.find((x) => x.slug === slug);
  if (!p) notFound();
  const pp = site.productPage;
  const gallery = (p.images?.length ? p.images : ['products-group']).map(img);
  const benefits = toItems(p.benefits);
  const howTo = toItems(p.howTo);
  const faqs = pp.faqs.map((f) => [f.q, f.a]);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.subtitle || undefined,
    image: gallery.map((g) => abs(g)),
    brand: { '@type': 'Brand', name: site.settings.brandName },
    offers: {
      '@type': 'Offer',
      url: abs(`/products/${p.slug}/`),
      priceCurrency: 'INR',
      price: String(priceFor(p, site.offers).price ?? p.price),
      availability: !available(p) ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <Breadcrumbs trail={[['Home', '/'], ['Products', '/collections/all-products/'], [p.short || p.name]]} />
      <div className="container">
        <div className="pdp">
          <Gallery images={gallery} alt={p.name} />
          <div className="pdp__info">
            <h1>{p.name}</h1>
            {p.subtitle && <p className="pdp__sub">{p.subtitle}</p>}
            {pp.badge && <span className="pdp__badge"><span><Icon name="leaf" /></span>{pp.badge}</span>}
            <div className="pdp__pricebox">
              <Price product={p} big />
              <ProductCoupons slug={p.slug} />
              <div className="pdp__meta">{pp.taxNote && <span className="note">{pp.taxNote}</span>}{p.size && <span className="note">Net quantity: {p.size}</span>}</div>
            </div>
            <div className="pdp__actions">
              <div className="pdp__buttons">
                <AddToCart slug={p.slug} className="btn btn-outline btn-block" />
                <BuyNow slug={p.slug} />
              </div>
              {site.settings.paymentNote && <p className="note">{site.settings.paymentNote}</p>}
            </div>
            {pp.perks?.length > 0 && <div className="pdp__perks">{pp.perks.map((k, i) => <div key={i}><Icon name={k.icon || 'leaf'} />{k.text}</div>)}</div>}
          </div>
        </div>

        {benefits.length > 0 && (
          <section className="pdp-block">
            {p.benefitImage && <img {...pic(p.benefitImage, '(min-width: 900px) 50vw, 92vw', 1080)} alt="" loading="lazy" decoding="async" />}
            <div><h2 className="h2">Benefits</h2><Accordion items={benefits} compact defaultOpen={0} /></div>
          </section>
        )}
        {howTo.length > 0 && (
          <section className="pdp-block flip">
            {p.howImage && <img {...pic(p.howImage, '(min-width: 900px) 50vw, 92vw', 1080)} alt="" loading="lazy" decoding="async" />}
            <div><h2 className="h2">How to use it</h2><Accordion items={howTo} compact defaultOpen={0} /></div>
          </section>
        )}
        {faqs.length > 0 && <section className="pdp-block single"><div><h2 className="h2">Questions</h2><Accordion items={faqs} compact /></div></section>}

        <section className="section" style={{ paddingTop: 0 }}><ReviewsCarousel title={pp.reviewsTitle} reviews={site.reviews} /></section>
        {site.products.length > 1 && (
          <section className="section" style={{ paddingTop: 0 }}>
            <Carousel kind="products" label="More products" head={<h2 className="h2">{pp.relatedTitle}</h2>}>
              {site.products.filter((x) => x.slug !== p.slug).slice(0, 12).map((x) => <ProductCard p={cardProduct(x)} key={x.slug} />)}
            </Carousel>
          </section>
        )}
      </div>
    </>
  );
}
