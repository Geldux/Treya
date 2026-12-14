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
            <h1>FAQs Treya.</h1>
            <p>Answers to the questions we hear most.</p>
            <Link href="/hair-test/" className="btn btn-dark" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>Take the hair test</Link>
          </div>
          <div className="page-hero__img hide-mobile" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '24px 0' }}>
            {['hair-coach', 'app-support', 'products-group', 'ingredients-board'].map((n) => <img key={n} src={img(n)} alt="" style={{ borderRadius: 18, height: '100%', objectFit: 'cover' }} />)}
          </div>
        </div>
      </section>
      <Breadcrumbs trail={[['Home', '/'], ['FAQs']]} />
      <div className="container" style={{ paddingBottom: 40 }}>
        <FaqTabs />
        <div className="ask-card" style={{ marginTop: 40 }}>
          <div className="ask-card__text"><h2>Have more questions?</h2><p>Our team is happy to help.</p><a href={site.phoneHref} className="btn btn-dark">Book a call</a></div>
          <img src={img('hair-coach')} alt="" loading="lazy" />
        </div>
      </div>
    </>
  );
}
