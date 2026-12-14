'use client';
import { useId, useState } from 'react';

export default function Accordion({ items, compact = false, defaultOpen = -1 }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={compact ? 'acc-compact' : ''}>
      {items.map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div className="acc-item" key={q}>
            <h3 style={{ margin: 0 }}>
              <button className="acc-btn" aria-expanded={isOpen} aria-controls={`${id}-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                {!compact && <span className="sign" aria-hidden="true">{isOpen ? '−' : '+'}</span>}
                <span>{q}</span>
                {compact && <span className="sign" aria-hidden="true">{isOpen ? '−' : '+'}</span>}
              </button>
            </h3>
            <div id={`${id}-${i}`} className={`acc-panel${isOpen ? ' is-open' : ''}`} role="region">
              <div>{Array.isArray(a) ? a.map((t) => <p key={t}>{t}</p>) : <p>{a}</p>}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
