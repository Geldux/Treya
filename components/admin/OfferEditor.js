'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Fields } from './Form';
import { saveOffer } from '@/app/admin/actions';
import { OFFER_FIELDS } from '@/lib/admin/schemas';
import { priceFor } from '@/lib/pricing';
import { offerState, offerSummary } from './offerText';
import { rupees } from './format';

const EMPTY = { name: '', kind: 'percent', value: 10, code: '', minOrder: null, productSlugs: [], badge: '', startsAt: '', endsAt: '', active: true, showCode: true };

export default function OfferEditor({ offer, products }) {
  const router = useRouter();
  const [o, setO] = useState(() => (offer ? { ...EMPTY, ...offer, code: offer.code || '' } : EMPTY));
  const [version, setVersion] = useState(offer?.version || 0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const change = (v) => { setO(v); setDirty(true); setMsg(null); };
  const save = async () => {
    setBusy(true);
    let r;
    try { r = await saveOffer(offer?.id || null, o, version); } catch { r = { ok: false, error: 'Could not reach the server. Please try again.' }; }
    setBusy(false);
    if (!r.ok) { setMsg({ error: true, text: r.error }); return; }
    setDirty(false);
    if (!offer) { router.replace('/admin/offers'); router.refresh(); return; }
    setO({ ...EMPTY, ...r.offer, code: r.offer.code || '' }); setVersion(r.offer.version);
    setMsg({ text: 'Saved. The site uses it now.' });
  };
  // Show what a few products would cost with this offer (automatic offers only).
  const sample = !o.code ? products.filter((p) => !o.productSlugs.length || o.productSlugs.includes(p.slug)).slice(0, 3) : [];
  const [state] = offerState({ ...o, active: o.active });

  return (
    <div className="a-page a-page--editor">
      <p className="a-crumb"><Link href="/admin/offers">Offers</Link> ›</p>
      <h1>{offer ? o.name || 'Offer' : 'New offer'}</h1>
      <div className="a-notice a-notice--info"><b>{state}.</b> {o.value ? offerSummary({ ...o, code: o.code || null }, products) : 'Set the discount amount.'}</div>
      {sample.length > 0 && o.value > 0 && (
        <div className="a-previewprices">
          {sample.map((p) => { const r = priceFor(p, [{ ...o, code: null, active: true, startsAt: '', endsAt: '', value: Number(o.value) }]); return <span key={p.slug}>{p.short || p.name}: <s>{rupees(p.price)}</s> <b>{rupees(r.price)}</b></span>; })}
        </div>
      )}
      <Fields fields={OFFER_FIELDS} value={o} onChange={change} ctx={{ path: 'offer', products }} />
      {msg && <div className={`a-toast${msg.error ? ' is-error' : ''}`} role={msg.error ? 'alert' : 'status'}>{msg.text}</div>}
      <div className="a-savebar">
        <div className="a-savebar__more"><Link href="/admin/offers" className="a-btn a-btn--quiet">Back</Link></div>
        <button className="a-btn a-btn--primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : offer ? (dirty ? 'Save changes' : 'Saved') : 'Create offer'}</button>
      </div>
    </div>
  );
}
