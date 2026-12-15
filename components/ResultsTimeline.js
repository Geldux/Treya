'use client';
import { useState } from 'react';

export default function ResultsTimeline({ men = [], women = [], note }) {
  const tabs = [['male', 'MEN', men], ['female', 'WOMEN', women]].filter(([, , l]) => l.length);
  const [g, setG] = useState(tabs[0]?.[0] || 'male');
  const list = (tabs.find(([k]) => k === g) || tabs[0])?.[2] || [];
  return (
    <div style={{ textAlign: 'center' }}>
      {tabs.length > 1 && (
        <div className="seg" role="tablist" aria-label="Choose results">
          {tabs.map(([k, label]) => (
            <button key={k} role="tab" id={`tl-${k}`} aria-selected={g === k} aria-controls="tl-panel" onClick={() => setG(k)}>{label}</button>
          ))}
        </div>
      )}
      <div className="timeline" id="tl-panel" role="tabpanel" aria-labelledby={`tl-${g}`} style={{ textAlign: 'left' }} tabIndex={0}>
        {list.map((t, n) => (
          <div className="tl-item" key={n}>
            <span className="tl-badge" aria-hidden="true"><span>{n + 1}<small>MONTH</small></span></span>
            <div className="tl-line" />
            <b>{t.title}</b>
            <p>{t.text}</p>
          </div>
        ))}
      </div>
      {note && <p className="footnote">{note}</p>}
    </div>
  );
}
