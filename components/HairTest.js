'use client';
import Link from 'next/link';
import { useState } from 'react';
import AddToCart from './AddToCart';
import { useSite } from './Providers';
import { pic } from '@/lib/image';

// Answers stay in this page's memory and are never stored or sent anywhere.
// Each answer can suggest products; the admin sets these in the hair test editor.
function recommend(test, answers, products) {
  const picks = new Set(test.alwaysSuggest || []);
  for (const q of test.questions) {
    const opts = answers.gender === 'Female' && q.optionsFemale?.length ? q.optionsFemale : q.options;
    const chosen = opts.find((o) => o.label === answers[q.id]);
    (chosen?.suggest || []).forEach((s) => picks.add(s));
  }
  return products.filter((p) => picks.has(p.slug));
}

export default function HairTest({ test }) {
  const { products } = useSite();
  const [i, setI] = useState(-1);
  const [answers, setAnswers] = useState({});
  const qs = test.questions.filter((q) => q.options?.length);
  const total = qs.length;

  if (i === -1) {
    return (
      <div className="quiz__card" style={{ display: 'grid', gap: 16 }}>
        <span className="eyebrow">Free hair test</span>
        <h1>{test.introTitle}</h1>
        {test.introText && <p>{test.introText}</p>}
        {test.introNote && <p className="note">{test.introNote}</p>}
        <button className="btn btn-primary" onClick={() => setI(0)}>Start the test</button>
      </div>
    );
  }

  if (i >= total) {
    const kit = recommend(test, answers, products);
    return (
      <div className="quiz__card quiz-result">
        <span className="eyebrow">Your suggested routine</span>
        <h1>{test.resultTitle}</h1>
        {test.resultText && <p>{test.resultText}</p>}
        {test.resultNote && <p className="note">{test.resultNote}</p>}
        <div className="product-grid">
          {kit.map((p) => (
            <div className="product-card" key={p.slug}>
              <Link href={`/products/${p.slug}/`} className="product-card__img"><img {...pic(p.images?.[0], '(min-width: 900px) 25vw, 50vw', 640)} alt={p.name} loading="lazy" decoding="async" /></Link>
              <h3><Link href={`/products/${p.slug}/`}>{p.short || p.name}</Link></h3>
              <AddToCart slug={p.slug} />
            </div>
          ))}
        </div>
        <button className="btn btn-outline" onClick={() => { setAnswers({}); setI(-1); }}>Start again</button>
      </div>
    );
  }

  const q = qs[i];
  const opts = answers.gender === 'Female' && q.optionsFemale?.length ? q.optionsFemale : q.options;
  const chosen = answers[q.id];
  const pick = (v) => { setAnswers({ ...answers, [q.id]: v }); setTimeout(() => setI(i + 1), 180); };

  return (
    <div className="quiz__card">
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i + 1} aria-label="Hair test progress"><span style={{ width: `${((i + 1) / total) * 100}%` }} /></div>
      <p className="note" style={{ marginBottom: 6 }}>Question {i + 1} of {total}</p>
      <h1 id="q">{q.q}</h1>
      <div className={`options${q.type === 'image' ? ' images' : ''}`} role="group" aria-labelledby="q">
        {opts.map((o) => (
          <button key={o.label} className="option" aria-pressed={chosen === o.label} onClick={() => pick(o.label)}>
            {q.type === 'image' && o.image && <img {...pic(o.image, '120px', 256)} alt="" decoding="async" />}{o.label}
          </button>
        ))}
      </div>
      <div className="quiz__nav">
        <button className="btn btn-outline" onClick={() => setI(i - 1)}>Back</button>
        {chosen && <button className="btn btn-dark" onClick={() => setI(i + 1)}>Next</button>}
      </div>
    </div>
  );
}
