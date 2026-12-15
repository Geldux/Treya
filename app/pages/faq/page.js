import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import FaqTabs from '@/components/FaqTabs';
import { site } from '@/lib/site';
import { img } from '@/lib/data';
export const metadata = { title: 'FAQs' };
export default function Faq() {
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="page-hero__text">
            <h1>Questions, answered</h1>
            <p>Everything people ask us most about Treya, the hair test and your orders.</p>
            <Link href="/hair-test/" className="btn btn-primary">Take the hair test</Link>
          </div>
          <div className="page-hero__img hide-mobile">
            {['hair-coach', 'hero-wellness-mobile', 'products-group', 'ingredients-board'].map((n) => <img key={n} src={img(n)} alt="" />)}
          </div>
        </div>
      </section>
      <Breadcrumbs trail={[['Home', '/'], ['FAQs']]} />
      <div className="container" style={{ paddingBottom: 40 }}>
        <FaqTabs />
        <div className="ask-card" style={{ marginTop: 40 }}>
          <div className="ask-card__text"><h2>Have more questions?</h2><p>Write to us and our team will get back to you.</p><a href={site.emailHref} className="btn btn-dark">Email {site.email}</a></div>
          <img src={img('hair-coach')} alt="" loading="lazy" />
        </div>
      </div>
    </>
  );
}
