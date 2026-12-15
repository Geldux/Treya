'use client';
import { useState } from 'react';
import { timeline } from '@/lib/data';

export default function ResultsTimeline() {
  const [g, setG] = useState('male');
  return (
    <div style={{ textAlign: 'center' }}>
      <div className="seg" role="tablist" aria-label="Choose results">
        {['male', 'female'].map((k) => (
          <button key={k} role="tab" id={`tl-${k}`} aria-selected={g === k} aria-controls="tl-panel" onClick={() => setG(k)}>{k === 'male' ? 'MEN' : 'WOMEN'}</button>
        ))}
      </div>
      <div className="timeline" id="tl-panel" role="tabpanel" aria-labelledby={`tl-${g}`} style={{ textAlign: 'left' }} tabIndex={0}>
        {timeline[g].map((t, n) => (
          <div className="tl-item" key={t.kit}>
            <span className="tl-badge" aria-hidden="true"><span>{n + 1}<small>MONTH</small></span></span>
            <div className="tl-line" />
            <b>{t.kit}</b>
            <p>{t.text}</p>
          </div>
        ))}
      </div>
      <p className="footnote">Illustration only. Hair changes differ for every person and depend on regular use of the full plan.</p>
    </div>
  );
}
