'use client';
import { Children, useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icons';

// Manual carousel: swipe, drag the trackpad, or use the arrows. It never moves on its own.
export default function Carousel({ head, label, light = false, dots = true, children, className = '', kind = '' }) {
  const track = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(0);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft >= max - 4);
    const n = Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth - 0.05));
    setPages(n);
    setPage(max <= 0 ? 0 : Math.round((el.scrollLeft / max) * (n - 1)));
  }, []);

  useEffect(() => {
    measure();
    const el = track.current;
    el.addEventListener('scroll', measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', measure); ro.disconnect(); };
  }, [measure]);

  const step = (dir) => {
    const el = track.current;
    const first = el.firstElementChild;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 16;
    const w = first ? first.getBoundingClientRect().width + gap : el.clientWidth * 0.8;
    const perView = Math.max(1, Math.floor((el.clientWidth + gap) / w));
    el.scrollBy({ left: dir * w * perView, behavior: 'smooth' });
  };
  const goPage = (i) => {
    const el = track.current;
    el.scrollTo({ left: ((el.scrollWidth - el.clientWidth) * i) / Math.max(1, pages - 1), behavior: 'smooth' });
  };

  const arrows = (
    <div className="carousel__arrows">
      <button className={`arrow${light ? ' light' : ''}`} onClick={() => step(-1)} disabled={atStart} aria-label="Previous"><Icon name="arrowLeft" /></button>
      <button className={`arrow${light ? ' light' : ''}`} onClick={() => step(1)} disabled={atEnd} aria-label="Next"><Icon name="arrowRight" /></button>
    </div>
  );

  return (
    <div className={`carousel${kind ? ` c-${kind}` : ''}${light ? ' on-dark' : ''} ${className}`} role="region" aria-roledescription="carousel" aria-label={label}>
      {head ? <div className="section-head"><div>{head}</div>{arrows}</div> : <div className="section-head" style={{ justifyContent: 'flex-end', marginBottom: 12 }}>{arrows}</div>}
      <div className="carousel__track" ref={track} tabIndex={0} onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } }}>
        {Children.toArray(children).filter(Boolean).map((c, i, all) => <div key={i} className="slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${all.length}`}>{c}</div>)}
      </div>
      {dots && pages > 1 && (
        <div className="dots">
          {Array.from({ length: pages }).map((_, i) => (
            <button key={i} className={`dot${i === page ? ' is-active' : ''}`} onClick={() => goPage(i)} aria-label={`Go to slide group ${i + 1}`} aria-current={i === page ? 'true' : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
