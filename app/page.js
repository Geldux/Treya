import Link from 'next/link';
import Carousel from '@/components/Carousel';
import Reveal from '@/components/Reveal';
import Sample from '@/components/Sample';
import ProductCard from '@/components/ProductCard';
import ResultsTimeline from '@/components/ResultsTimeline';
import Icon from '@/components/Icons';
import { site } from '@/lib/site';
import { img, heroStats, stories, rootCauses, researchPills, holistic, stagesMale, stagesFemale, steps, ingredients, reviews, products } from '@/lib/data';

function Follicle() {
  return (
    <svg viewBox="0 0 300 320" role="img" aria-label="Illustration of a hair follicle under the scalp">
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

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="home-top">
        <div className="container hero-wrap">
          <div className="hero">
            <div className="hero__media">
              <picture>
                <source media="(min-width: 900px)" srcSet={img('hero-wellness')} />
                <img src={img('hero-wellness-mobile')} alt="" fetchPriority="high" />
              </picture>
            </div>
            <Reveal className="hero__content">
              <span className="pill-label">Hair care made for you</span>
              <h1>Find what’s behind your hair fall, then care for it from the root</h1>
              <p className="hero__sub">A free two-minute hair test, a plan made for your hair, and a coach to guide you.</p>
              <Link href="/hair-test/" className="btn btn-light">Take the free hair test</Link>
            </Reveal>
            <span className="hero__footnote">Photo is illustrative</span>
          </div>
          <div className="hero-stats">
            {heroStats.map((s) => (
              <div className="stat-tile" key={s.label}>
                <b>{s.value}</b>
                <span>{s.label} <Sample show={s.sample} /></span>
                <span className="badge-ico"><Icon name={s.icon === 'google' ? 'star' : s.icon} /></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Success stories */}
      <section className="section" id="stories">
        <div className="container">
          <Carousel kind="stories" label="Customer stories" head={<><span className="eyebrow">Real people, real routines</span><h2 className="h2">Customer stories <Sample /></h2></>}>
            {stories.map((s) => (
              <article className="story-card" key={s.id}>
                <div className="story-card__photo">
                  <img src={img(s.after)} alt="" loading="lazy" />
                  <div className="story-card__thumbs">
                    <div className="story-thumb"><img src={img(s.before)} alt="Before" loading="lazy" /><span>MONTH 1</span></div>
                    <div className="story-thumb"><img src={img(s.after)} alt="After" loading="lazy" /><span>MONTH 6</span></div>
                  </div>
                </div>
                <div className="story-card__quote">
                  {s.quote}
                  <span className="story-card__name">{s.name}</span>
                </div>
              </article>
            ))}
          </Carousel>
          <p className="illus-note">Photos are illustrative models, not customers.</p>
        </div>
      </section>

      {/* Root causes */}
      <section className="section" style={{ paddingTop: 16 }}>
        <div className="container">
          <Carousel kind="causes" label="Root causes of hair fall" head={<><span className="eyebrow">Why hair falls</span><h2 className="h2">Hair fall rarely has just one cause</h2><p className="lead">Our hair test looks at six areas of your health and lifestyle together.</p></>}>
            {rootCauses.map((c) => (
              <article className="cause-card" key={c.title}>
                <img src={img(c.image)} alt="" loading="lazy" />
                <div className="cause-card__body"><h3>{c.title}</h3><p>{c.text}</p></div>
              </article>
            ))}
          </Carousel>
        </div>
      </section>

      {/* Research */}
      <section className="research">
        <div className="container research__grid">
          <Reveal>
            <span className="eyebrow light">Built on research</span>
            <h2 className="h2">A plan shaped by what we learn from every hair test</h2>
            <p className="lead">We track how people respond over months and keep improving the kits and advice we offer.</p>
            <div className="pills">
              {researchPills.map((p) => <span className="pill" key={p.text}><Icon name={p.icon} />{p.text}</span>)}
            </div>
            <Link href="/blogs/all/" className="link-underline">View our research <Icon name="arrowRight" size={16} /></Link>
          </Reveal>
          <Carousel kind="ba" label="Before and after examples" light dots={false}>
            {stories.slice(0, 3).map((s) => (
              <article className="ba-card" key={s.id}>
                <span className="ba-card__avatar"><img src={img(s.after)} alt="" loading="lazy" /></span>
                <div className="ba-card__pair">
                  <figure><figcaption>BEFORE</figcaption><img src={img(s.before)} alt="Illustrative before photo" loading="lazy" /></figure>
                  <figure><figcaption>AFTER</figcaption><img src={img(s.after)} alt="Illustrative after photo" loading="lazy" /></figure>
                </div>
                <p className="illus-note">Illustrative model photos</p>
              </article>
            ))}
          </Carousel>
        </div>
      </section>

      {/* Questions */}
      <section className="section">
        <div className="container">
          <Reveal className="ask-card">
            <div className="ask-card__text">
              <span className="eyebrow">Have questions?</span>
              <h2>Talk to a hair coach before you start</h2>
              <p>Ask about your hair, the hair test or any product. Write to us and a hair coach will reply.</p>
              <a href={site.emailHref} className="btn btn-dark"><Icon name="mail" size={20} /> Email {site.email}</a>
            </div>
            <img src={img('hair-coach')} alt="A Treya hair coach" loading="lazy" />
          </Reveal>
        </div>
      </section>

      {/* Holistic approach */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Carousel kind="holistic" label="Our approach" head={<><span className="eyebrow">Our approach</span><h2 className="h2">Three things working together</h2></>}>
            {holistic.map((h) => (
              <article className="holistic-card" key={h.title}>
                <div className="holistic-card__text"><h3>{h.title}</h3><p>{h.text}</p></div>
                <img src={img(h.image)} alt="" loading="lazy" />
              </article>
            ))}
          </Carousel>
        </div>
      </section>

      {/* Honest expectations */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="center">
            <span className="eyebrow">Honest expectations</span>
            <h2 className="h2">Treya is made for these stages</h2>
            <p className="lead">If your hair loss is beyond these stages, we will tell you so and suggest seeing a doctor.</p>
          </Reveal>
          <p className="stage-label">Men</p>
          <div className="stage-row">
            {stagesMale.map((s) => (
              <div className="stage" key={s.label}>
                <div className="stage__img"><img src={img(s.image)} alt="" loading="lazy" /><span className="stage__check"><Icon name="check" /></span></div>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <p className="stage-label">Women</p>
          <div className="stage-row">
            {stagesFemale.map((s) => (
              <div className="stage" key={s.label}>
                <div className="stage__img"><img src={img(s.image)} alt="" loading="lazy" /><span className="stage__check"><Icon name="check" /></span></div>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Results timeline */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="results-panel">
            <div className="center">
              <span className="eyebrow">What to expect</span>
              <h2 className="h2">How change usually looks, month by month</h2>
            </div>
            <div style={{ marginTop: 24 }}><ResultsTimeline /></div>
          </Reveal>
        </div>
      </section>

      {/* How to get started */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Carousel kind="steps" label="How to get started" head={<><span className="eyebrow">Getting started</span><h2 className="h2">How to get started</h2></>}>
            {steps.map((s) => (
              <article className="step-card" key={s.step}>
                <span className="step-chip">{s.step}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <img src={img(s.image)} alt="" loading="lazy" />
              </article>
            ))}
          </Carousel>
          <div className="cta-row"><Link href="/hair-test/" className="btn btn-primary">Take the hair test</Link></div>
        </div>
      </section>

      {/* Follicle science */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="science">
            <div className="science__text">
              <span className="eyebrow light">Hair science</span>
              <h2 className="h2">Healthy hair starts below the scalp</h2>
              <p>Each strand grows from a tiny follicle. When the follicle gets what it needs, from good blood flow to the right nutrients, hair has a better chance to grow strong.</p>
              <Link href="/blogs/all/how-hair-grows/" className="link-underline">Read how hair grows <Icon name="arrowRight" size={16} /></Link>
            </div>
            <div className="follicle"><Follicle /></div>
          </Reveal>
        </div>
      </section>

      {/* Ingredients */}
      <section className="section ingredients">
        <div className="container">
          <Carousel kind="ing" label="Ingredients" head={<><span className="eyebrow gold">From nature</span><h2 className="h2">Ingredients we work with</h2></>}>
            {ingredients.map((g) => (
              <article className="ing-card" key={g.name}>
                <img src={img(g.image)} alt="" loading="lazy" />
                <h3>{g.name}</h3>
                <p>{g.text}</p>
              </article>
            ))}
            <Link href="/collections/all-products/" className="ing-card more"><b>More in every kit</b><span>See what goes into each product</span><span className="btn btn-outline btn-sm">Explore products</span></Link>
          </Carousel>
        </div>
      </section>

      {/* Money back */}
      <section className="section">
        <div className="container">
          <Reveal className="mb-card">
            <div className="mb-card__text">
              <span className="eyebrow">Our promise</span>
              <h2 className="h2">Follow the plan. If it does not help, we will make it right.</h2>
              <p>Terms of our money back promise will be published before launch.</p>
              <Link href="/pages/money-back-policy/" className="btn btn-outline">Check eligibility</Link>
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

      {/* Reviews */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Carousel kind="reviews" label="Reviews" head={<div className="g-head"><span className="g-logo"><Icon name="star" /></span><div><h2 className="h2">What people say</h2><span className="stars">★★★★★</span> <Sample /></div></div>}>
            {reviews.map((r, i) => (
              <article className="review-card" key={i}>
                <span className="stars" aria-label="5 out of 5 stars">★★★★★</span>
                <p>{r.text}</p>
                <b>{r.name}</b>
              </article>
            ))}
          </Carousel>
        </div>
      </section>

      {/* Products */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Carousel kind="products" label="Hair essentials" head={<><span className="eyebrow">Shop</span><h2 className="h2">Hair essentials</h2></>}>
            {products.map((p) => <ProductCard p={p} key={p.slug} />)}
          </Carousel>
          <div className="cta-row"><Link href="/collections/all-products/" className="btn btn-outline">View all products</Link></div>
        </div>
      </section>
    </>
  );
}
