'use client';
import { useState } from 'react';
import Accordion from './Accordion';

export default function FaqTabs({ tabs = [] }) {
  const [tab, setTab] = useState(0);
  const cur = tabs[tab] || tabs[0];
  if (!cur) return null;
  return (
    <>
      <div className="tabs" role="tablist" aria-label="FAQ topics">
        {tabs.map((t, i) => <button key={i} className="tab" role="tab" aria-selected={tab === i} onClick={() => setTab(i)}>{t.name}</button>)}
      </div>
      <div role="tabpanel"><Accordion key={tab} items={cur.items.map((x) => [x.q, x.a])} /></div>
    </>
  );
}
