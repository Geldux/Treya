'use client';
import { useState } from 'react';
import Accordion from './Accordion';
import { faqTabs } from '@/lib/data';

export default function FaqTabs() {
  const keys = Object.keys(faqTabs);
  const [tab, setTab] = useState(keys[0]);
  return (
    <>
      <div className="tabs" role="tablist" aria-label="FAQ topics">
        {keys.map((k) => <button key={k} className="tab" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{k}</button>)}
      </div>
      <div role="tabpanel"><Accordion key={tab} items={faqTabs[tab]} /></div>
    </>
  );
}
