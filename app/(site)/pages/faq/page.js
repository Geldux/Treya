import Breadcrumbs from '@/components/Breadcrumbs';
import FaqTabs from '@/components/FaqTabs';
import SmartLink from '@/components/SmartLink';
import { getSite } from '@/lib/server/content';
import { contact } from '@/lib/contact';
import { img } from '@/lib/media';
export const metadata = { title: 'FAQs' };
export default async function Faq() {
  const { faq, settings } = await getSite();
  const c = contact(settings);
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="page-hero__text">
            <h1>{faq.title}</h1>
            {faq.text && <p>{faq.text}</p>}
            {faq.button?.label && <SmartLink href={faq.button.link} className="btn btn-primary">{faq.button.label}</SmartLink>}
          </div>
          <div className="page-hero__img hide-mobile">
            {['hair-coach', 'hero-wellness-mobile', 'products-group', 'ingredients-board'].map((n) => <img key={n} src={img(n)} alt="" />)}
          </div>
        </div>
      </section>
      <Breadcrumbs trail={[['Home', '/'], ['FAQs']]} />
      <div className="container" style={{ paddingBottom: 40 }}>
        <FaqTabs tabs={faq.tabs} />
        <div className="ask-card" style={{ marginTop: 40 }}>
          <div className="ask-card__text"><h2>{faq.askTitle}</h2>{faq.askText && <p>{faq.askText}</p>}{c.emailHref && <a href={c.emailHref} className="btn btn-dark">Email {c.email}</a>}</div>
          <img src={img('hair-coach')} alt="" loading="lazy" />
        </div>
      </div>
    </>
  );
}
