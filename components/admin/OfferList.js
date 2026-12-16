'use client';
import Link from 'next/link';
import { useState } from 'react';
import { toggleOffer, deleteOffer, listOffers } from '@/app/admin/actions';
import { offerState, offerSummary } from './offerText';

export default function OfferList({ initial, products }) {
  const [items, setItems] = useState(initial);
  const [err, setErr] = useState('');
  const run = async (fn) => { setErr(''); const r = await fn(); if (!r.ok) setErr(r.error); setItems(await listOffers()); };
  return (
    <div className="a-page">
      <div className="a-pagehead">
        <h1>Offers</h1>
        <Link href="/admin/offers/new" className="a-btn a-btn--primary">+ New offer</Link>
      </div>
      <p className="a-sub">An offer without a code lowers the price everyone sees. An offer with a code gives a discount in the cart when the code is typed. Offers start and stop by themselves on the dates you set.</p>
      {err && <p className="a-error" role="alert">{err}</p>}
      {items.length === 0 && <div className="a-empty"><p>No offers yet.</p><Link href="/admin/offers/new" className="a-btn">Create your first offer</Link></div>}
      <ul className="a-plist">
        {items.map((o) => {
          const [state, tone] = offerState(o);
          return (
            <li key={o.id} className="a-prow">
              <Link href={`/admin/offers/${o.id}`} className="a-prow__main a-prow__main--text">
                <span><b>{o.name}</b><small>{offerSummary(o, products)}</small><span className="a-row"><em className={`a-pill${tone ? ` a-pill--${tone}` : ''}`}>{state}</em>{o.code && <em className="a-pill">Code {o.code}</em>}{o.code && <em className="a-pill">Used {o.uses || 0}{o.maxUses ? ` of ${o.maxUses}` : ''}</em>}</span></span>
              </Link>
              <div className="a-prow__tools">
                <label className="a-toggle a-toggle--small"><input type="checkbox" checked={o.active} onChange={(e) => run(() => toggleOffer(o.id, e.target.checked))} /><span className="a-toggle__ui" aria-hidden="true" /><span>{o.active ? 'On' : 'Off'}</span></label>
                <button className="a-btn a-btn--small a-btn--quiet" onClick={() => confirm(`Delete the offer “${o.name}”?`) && run(() => deleteOffer(o.id))}>Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
