import Carousel from '@/components/Carousel';
import Reveal from '@/components/Reveal';
import ProductCard from '@/components/ProductCard';
import { cardProduct } from '@/lib/pricing';
import ResultsTimeline from '@/components/ResultsTimeline';
import SmartLink from '@/components/SmartLink';
import Icon from '@/components/Icons';
import { pic } from '@/lib/image';

import { contact } from '@/lib/contact';
// Hide legacy placeholder captions in saved homepage content as well as defaults.
const caption = (value) => typeof value === 'string' && (
  /illustrat(?:ive|ion|ed)/i.test(value) ||
  /^(?:model photos?|photo is illustrative|photos feature models\.?|hair changes differ for every person and depend on regular use of the full plan\.?)$/i.test(value.trim())
) ? '' : value;
const srcOnly = ({ srcSet, src, sizes }) => ({ srcSet: srcSet || src, sizes });

// Each homepage section the admin can edit, hide or move. Every text comes from the
// saved homepage content; nothing here is fixed copy.

function Follicle() {
  return (
    <svg viewBox="0 0 300 320" role="img" aria-label="Diagram of a hair follicle under the scalp">
      <defs>
        <radialGradient id="fg" cx="50%" cy="60%" r="50%"><stop offset="0" stopColor="#d9f5c8" /><stop offset="1" stopColor="#7cc48a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle className="glow" cx="150" cy="210" r="110" fill="url(#fg)" />
      <path d="M20 90 C 90 70, 210 70, 280 90" stroke="#cfe9c0" strokeWidth="3" fill="none" opacity="0.7" />
      <path d="M150 20 C 148 80, 146 120, 140 160" stroke="#f4f1e4" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M140 160 C 115 180, 110 235, 150 262 C 190 235, 185 180, 160 160 Z" fill="#e9f7df" stroke="#b6e3a5" strokeWidth="3" />
      <circle cx="150" cy="232" r="16" fill="#8fd18e" />
      <path d="M110 200 C 80 205, 60 230, 70 260" stroke="#b6e3a5" strokeWidth="2" fill="none" opacity="0.8" />
      <path d="M190 200 C 220 205, 240 230, 230 260" stroke="#b6e3a5" strokeWidth="2" fill="none" opacity="0.8" />
    </svg>
  );
}

const Btn = ({ b, className }) => (b?.label ? <SmartLink href={b.link} className={className}>{b.label}</SmartLink> : null);
const Head = ({ s, extra, light, eyebrowClass = '' }) => (
  <>{s.eyebrow && <span className={`eyebrow${light ? ' light' : ''} ${eyebrowClass}`}>{s.eyebrow}</span>}{s.title && <h2 className="h2">{s.title}{extra}</h2>}{s.text && <p className="lead">{s.text}</p>}</>
);
const paras = (t) => String(t || '').split(/\n\s*\n/).filter(Boolean);

function Hero({ s }) {
  const stats = (s.stats || []).filter((st) => !st.sample);
  return (
    <section className="home-top">
      <div className="container hero-wrap">
        <div className="hero">
          <div className="hero__media">
            <picture>
              <source media="(min-width: 900px)" {...srcOnly(pic(s.image, '(min-width: 1240px) 1200px, 96vw'))} />
              <img {...pic(s.imageMobile || s.image, '92vw', 1080)} alt="" fetchPriority="high" decoding="async" width="900" height="817" />
            </picture>
          </div>
          <Reveal className="hero__content">
            {s.label && <span className="pill-label">{s.label}</span>}
            <h1>{s.title}</h1>
            {s.text && <p className="hero__sub">{s.text}</p>}
            <Btn b={s.button} className="btn btn-light" />
          </Reveal>
          {caption(s.footnote) && <span className="hero__footnote">{caption(s.footnote)}</span>}
        </div>
        {stats.length > 0 && (
          <div className="hero-stats">
            {stats.map((st, i) => (
              <div className="stat-tile" key={i}>
                <b>{st.value}</b>
                <span>{st.label}</span>
                <span className="badge-ico"><Icon name={st.icon || 'star'} /></span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Stories({ s }) {
  if (s.sample || !s.items?.length) return null;
  return (
    <section className="section" id="stories">
      <div className="container">
        <Carousel kind="stories" label={s.title || 'Stories'} head={<Head s={{ ...s, text: '' }} />}>
          {s.items.map((it, i) => (
            <article className="story-card" key={i}>
              <div className="story-card__photo">
                <img {...pic(it.after, '(min-width: 900px) 30vw, 70vw', 828)} alt="" loading="lazy" decoding="async" />
                <div className="story-card__thumbs">
                  <div className="story-thumb"><img {...pic(it.before, '160px', 384)} alt="Before" loading="lazy" decoding="async" /><span>MONTH 1</span></div>
                  <div className="story-thumb"><img {...pic(it.after, '160px', 384)} alt="After" loading="lazy" decoding="async" /><span>MONTH 6</span></div>
                </div>
              </div>
              <div className="story-card__quote">{it.quote}<span className="story-card__name">{it.name}</span></div>
            </article>
          ))}
        </Carousel>
        {caption(s.note) && <p className="illus-note">{caption(s.note)}</p>}
      </div>
    </section>
  );
}

function Causes({ s }) {
  return (
    <section className="section" style={{ paddingTop: 16 }}>
      <div className="container">
        <Carousel kind="causes" label={s.title} head={<Head s={s} />}>
          {s.items.map((c, i) => (
            <article className="cause-card" key={i}>
              <img {...pic(c.image, '(min-width: 1080px) 33vw, (min-width: 700px) 50vw, 85vw', 828)} alt="" loading="lazy" decoding="async" />
              <div className="cause-card__body"><h3>{c.title}</h3><p>{c.text}</p></div>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

function Research({ s }) {
  const pairs = (s.pairs || []).filter((p) => !/^story-\d+-/.test(String(p.before)));
  return (
    <section className="research">
      <div className="container research__grid">
        <Reveal>
          <Head s={s} light />
          {s.pills?.length > 0 && <div className="pills">{s.pills.map((p, i) => <span className="pill" key={i}><Icon name={p.icon || 'leaf'} />{p.text}</span>)}</div>}
          {s.link?.label && <SmartLink href={s.link.link} className="link-underline">{s.link.label} <Icon name="arrowRight" size={16} /></SmartLink>}
        </Reveal>
        {pairs.length > 0 && (
          <Carousel kind="ba" label="Before and after examples" light dots={false}>
            {pairs.map((p, i) => (
              <article className="ba-card" key={i}>
                <span className="ba-card__avatar"><img {...pic(p.after, '64px', 160)} alt="" loading="lazy" decoding="async" /></span>
                <div className="ba-card__pair">
                  <figure><figcaption>BEFORE</figcaption><img {...pic(p.before, '(min-width: 900px) 15vw, 40vw', 640)} alt="Before photo" loading="lazy" decoding="async" /></figure>
                  <figure><figcaption>AFTER</figcaption><img {...pic(p.after, '(min-width: 900px) 15vw, 40vw', 640)} alt="After photo" loading="lazy" decoding="async" /></figure>
                </div>
                {caption(s.note) && <p className="illus-note">{caption(s.note)}</p>}
              </article>
            ))}
          </Carousel>
        )}
      </div>
    </section>
  );
}

function Ask({ s, site }) {
  const c = contact(site.settings);
  return (
    <section className="section">
      <div className="container">
        <Reveal className="ask-card">
          <div className="ask-card__text">
            {s.eyebrow && <span className="eyebrow">{s.eyebrow}</span>}
            <h2>{s.title}</h2>
            {s.text && <p>{s.text}</p>}
            {c.emailHref && <a href={c.emailHref} className="btn btn-dark"><Icon name="mail" size={20} /> Email {c.email}</a>}
          </div>
          {s.image && <img {...pic(s.image, '(min-width: 900px) 50vw, 92vw', 1080)} alt="" loading="lazy" decoding="async" />}
        </Reveal>
      </div>
    </section>
  );
}

function Approach({ s }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <Carousel kind="holistic" label={s.title} head={<Head s={s} />}>
          {s.items.map((h, i) => (
            <article className="holistic-card" key={i}>
              <div className="holistic-card__text"><h3>{h.title}</h3><p>{h.text}</p></div>
              <img {...pic(h.image, '(min-width: 1080px) 33vw, (min-width: 700px) 50vw, 85vw', 828)} alt="" loading="lazy" decoding="async" />
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

function StageRow({ list }) {
  return (
    <div className="stage-row">
      {list.map((st, i) => (
        <div className="stage" key={i}>
          <div className="stage__img"><img {...pic(st.image, '(min-width: 900px) 160px, 30vw', 384)} alt="" loading="lazy" decoding="async" /><span className="stage__check"><Icon name="check" /></span></div>
          <span>{st.label}</span>
        </div>
      ))}
    </div>
  );
}
function Stages({ s }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <Reveal className="center"><Head s={s} /></Reveal>
        {s.men?.length > 0 && <><p className="stage-label">Men</p><StageRow list={s.men} /></>}
        {s.women?.length > 0 && <><p className="stage-label">Women</p><StageRow list={s.women} /></>}
      </div>
    </section>
  );
}

function Timeline({ s }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <Reveal className="results-panel">
          <div className="center"><Head s={s} /></div>
          <div style={{ marginTop: 24 }}><ResultsTimeline men={s.men} women={s.women} note={caption(s.note)} /></div>
        </Reveal>
      </div>
    </section>
  );
}

function Steps({ s }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <Carousel kind="steps" label={s.title} head={<Head s={s} />}>
          {s.items.map((st, i) => (
            <article className="step-card" key={i}>
              {st.step && <span className="step-chip">{st.step}</span>}
              <h3>{st.title}</h3>
              <p>{st.text}</p>
              {st.image && <img {...pic(st.image, '(min-width: 1080px) 33vw, (min-width: 700px) 50vw, 85vw', 828)} alt="" loading="lazy" decoding="async" />}
            </article>
          ))}
        </Carousel>
        {s.button?.label && <div className="cta-row"><Btn b={s.button} className="btn btn-primary" /></div>}
      </div>
    </section>
  );
}

function Science({ s }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <Reveal className="science">
          <div className="science__text">
            {s.eyebrow && <span className="eyebrow light">{s.eyebrow}</span>}
            <h2 className="h2">{s.title}</h2>
            {paras(s.text).map((t, i) => <p key={i}>{t}</p>)}
            {s.link?.label && <SmartLink href={s.link.link} className="link-underline">{s.link.label} <Icon name="arrowRight" size={16} /></SmartLink>}
          </div>
          <div className="follicle"><Follicle /></div>
        </Reveal>
      </div>
    </section>
  );
}

function Ingredients({ s }) {
  return (
    <section className="section ingredients">
      <div className="container">
        <Carousel kind="ing" label={s.title} head={<Head s={s} eyebrowClass="gold" />}>
          {s.items.map((g, i) => (
            <article className="ing-card" key={i}>
              <img {...pic(g.image, '(min-width: 900px) 240px, 50vw', 480)} alt="" loading="lazy" decoding="async" />
              <h3>{g.name}</h3>
              <p>{g.text}</p>
            </article>
          ))}
          {s.moreTitle && (
            <SmartLink href={s.moreButton?.link || '/collections/all-products/'} className="ing-card more"><b>{s.moreTitle}</b><span>{s.moreText}</span>{s.moreButton?.label && <span className="btn btn-outline btn-sm">{s.moreButton.label}</span>}</SmartLink>
          )}
        </Carousel>
      </div>
    </section>
  );
}

function PromiseSection({ s }) {
  return (
    <section className="section">
      <div className="container">
        <Reveal className="mb-card">
          <div className="mb-card__text">
            <Head s={{ eyebrow: s.eyebrow, title: s.title }} />
            {paras(s.text).map((t, i) => <p key={i}>{t}</p>)}
            <Btn b={s.button} className="btn btn-outline" />
          </div>
          <svg className="seal" viewBox="0 0 200 200" role="img" aria-label="Money back promise seal">
            <circle cx="100" cy="100" r="92" fill="#FFFAEE" stroke="#C59824" strokeWidth="4" strokeDasharray="6 6" />
            <circle cx="100" cy="100" r="72" fill="#15400B" />
            <text x="100" y="92" textAnchor="middle" fill="#FFFAEE" fontSize="20" fontWeight="800" fontFamily="sans-serif">MONEY</text>
            <text x="100" y="116" textAnchor="middle" fill="#FFFAEE" fontSize="20" fontWeight="800" fontFamily="sans-serif">BACK</text>
            <text x="100" y="138" textAnchor="middle" fill="#E2C46A" fontSize="12" fontWeight="700" fontFamily="sans-serif">PROMISE</text>
          </svg>
        </Reveal>
      </div>
    </section>
  );
}

export function ReviewsCarousel({ title, reviews, big = false }) {
  if (reviews.sample || !reviews.items?.length) return null;
  const stars = (n) => '★★★★★'.slice(0, Math.max(1, Math.min(5, n || 5)));
  const head = big
    ? <div className="g-head"><span className="g-logo"><Icon name="star" /></span><div><h2 className="h2">{title}</h2><span className="stars">★★★★★</span></div></div>
    : <h2 className="h2">{title}</h2>;
  return (
    <Carousel kind="reviews" label="Reviews" head={head}>
      {reviews.items.map((r, i) => (
        <article className="review-card" key={i}>
          <span className="stars" aria-label={`${r.rating || 5} out of 5 stars`}>{stars(r.rating)}</span>
          <p>{r.text}</p>
          <b>{r.name}</b>
        </article>
      ))}
    </Carousel>
  );
}

function Reviews({ s, site }) {
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container"><ReviewsCarousel title={s.title} reviews={site.reviews} big /></div>
    </section>
  );
}

function Products({ s, site }) {
  if (!site.products.length) return null;
  return (
    <section className="section" style={{ paddingTop: 0 }}>
      <div className="container">
        <Carousel kind="products" label={s.title} head={<Head s={s} />}>
          {site.products.map((p) => <ProductCard p={cardProduct(p)} key={p.slug} />)}
        </Carousel>
        {s.button?.label && <div className="cta-row"><Btn b={s.button} className="btn btn-outline" /></div>}
      </div>
    </section>
  );
}

// Extra blocks the admin can add anywhere on the homepage.
function TextImage({ s }) {
  return (
    <section className="section">
      <div className="container">
        <Reveal className={`text-image${s.imageLeft ? ' flip' : ''}`}>
          <div>
            <Head s={{ eyebrow: s.eyebrow, title: s.title }} />
            {paras(s.text).map((t, i) => <p key={i}>{t}</p>)}
            <Btn b={s.button} className="btn btn-primary" />
          </div>
          {s.image && <img {...pic(s.image, '(min-width: 900px) 50vw, 92vw', 1080)} alt="" loading="lazy" decoding="async" />}
        </Reveal>
      </div>
    </section>
  );
}
function Banner({ s }) {
  return (
    <section className="section">
      <div className="container">
        <Reveal className={`promo-banner promo-banner--${s.style || 'forest'}`}>
          <div>
            {s.eyebrow && <span className="eyebrow">{s.eyebrow}</span>}
            <h2 className="h2">{s.title}</h2>
            {paras(s.text).map((t, i) => <p key={i}>{t}</p>)}
          </div>
          <Btn b={s.button} className="btn btn-light" />
        </Reveal>
      </div>
    </section>
  );
}

export const SECTION_COMPONENTS = {
  hero: Hero, stories: Stories, causes: Causes, research: Research, ask: Ask, approach: Approach,
  stages: Stages, timeline: Timeline, steps: Steps, science: Science, ingredients: Ingredients,
  promise: PromiseSection, reviews: Reviews, products: Products, textImage: TextImage, banner: Banner,
};

export default function HomeSections({ site }) {
  return site.home.sections.filter((s) => !s.hidden && (s.type !== 'promise' || site.preview || site.pages.list.some((p) => p.slug === 'money-back-policy' && !p.isDraft))).map((s, i) => {
    const C = SECTION_COMPONENTS[s.type];
    return C ? <C key={s.id || i} s={s} site={site} /> : null;
  });
}
