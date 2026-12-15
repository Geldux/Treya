'use client';
import Link from 'next/link';
import { useState } from 'react';
import AddToCart from './AddToCart';
import { hairTest, products, img } from '@/lib/data';

// Front end only: answers stay in this page's memory and are never stored or sent anywhere.
function recommend(a) {
  const picks = new Set(['scalp-oil', 'shampoo']);
  if (a.concern === 'Thinning' || a.concern === 'Slow growth' || ['Stage 3', 'Stage 4', 'Widening part', 'Visible scalp'].includes(a.stage)) picks.add('hair-serum');
  if (a.diet === 'Vegan' || a.diet === 'Vegetarian' || a.stress === 'High' || a.sleep === 'Less than 5') picks.add('herb-capsules');
  if (a.scalp === 'Itchy or flaky' || a.concern === 'Dandruff or itchy scalp') picks.add('herb-powder');
  if (a.scalp === 'Dry') picks.add('conditioner');
  return products.filter((p) => picks.has(p.slug));
}

export default function HairTest() {
  const [i, setI] = useState(-1);
  const [answers, setAnswers] = useState({});
  const total = hairTest.length;

  if (i === -1) {
    return (
      <div className="quiz__card" style={{ display: 'grid', gap: 16 }}>
        <span className="eyebrow">Free hair test</span>
        <h1>Let’s understand your hair</h1>
        <p>Ten quick questions about your hair, scalp and routine. It takes about two minutes.</p>
        <p className="note">Your answers stay on this page. Nothing is saved or sent anywhere.</p>
        <button className="btn btn-primary" onClick={() => setI(0)}>Start the test</button>
      </div>
    );
  }

  if (i >= total) {
    const kit = recommend(answers);
    return (
      <div className="quiz__card quiz-result">
        <span className="eyebrow">Your suggested routine</span>
        <h1>Here’s a starting point for your hair</h1>
        <p>Based on your answers, these products could fit your routine. A hair coach can fine tune this with you.</p>
        <p className="note">This is general guidance, not medical advice. If your hair loss is sudden or patchy, please see a doctor.</p>
        <div className="product-grid">
          {kit.map((p) => (
            <div className="product-card" key={p.slug}>
              <Link href={`/products/${p.slug}/`} className="product-card__img"><img src={img(p.image)} alt={p.name} /></Link>
              <h3><Link href={`/products/${p.slug}/`}>{p.short}</Link></h3>
              <AddToCart slug={p.slug} />
            </div>
          ))}
        </div>
        <button className="btn btn-outline" onClick={() => { setAnswers({}); setI(-1); }}>Start again</button>
      </div>
    );
  }

  const q = hairTest[i];
  const opts = answers.gender === 'Female' && q.optionsFemale ? q.optionsFemale : q.options;
  const chosen = answers[q.id];
  const pick = (v) => { setAnswers({ ...answers, [q.id]: v }); setTimeout(() => setI(i + 1), 180); };

  return (
    <div className="quiz__card">
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i + 1} aria-label="Hair test progress"><span style={{ width: `${((i + 1) / total) * 100}%` }} /></div>
      <p className="note" style={{ marginBottom: 6 }}>Question {i + 1} of {total}</p>
      <h1 id="q">{q.q}</h1>
      <div className={`options${q.type === 'image' ? ' images' : ''}`} role="group" aria-labelledby="q">
        {opts.map((o) => {
          const [label, image] = Array.isArray(o) ? o : [o];
          return (
            <button key={label} className="option" aria-pressed={chosen === label} onClick={() => pick(label)}>
              {image && <img src={img(image)} alt="" />}{label}
            </button>
          );
        })}
      </div>
      <div className="quiz__nav">
        <button className="btn btn-outline" onClick={() => setI(i - 1)}>Back</button>
        {chosen && <button className="btn btn-dark" onClick={() => setI(i + 1)}>Next</button>}
      </div>
    </div>
  );
}
