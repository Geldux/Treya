'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { findOrder } from '@/lib/server/public-actions';

export default function OrderLookup() {
  const router = useRouter();
  const [number, setNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const trap = useRef(null);
  return (
    <form className="co-card lookup" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setErr('');
      const r = await findOrder({ number, phone, company_site: trap.current?.value || '' }).catch(() => ({ error: 'Could not check right now. Please try again.' }));
      setBusy(false);
      if (r?.url) router.push(r.url); else setErr(r?.error || 'We could not find that order.');
    }}>
      <input ref={trap} type="text" name="company_site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="co-hp" defaultValue="" />
      <label className="co-field"><span>Order number</span><input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="TR1001" required maxLength={14} autoCapitalize="characters" /></label>
      <label className="co-field"><span>Mobile number</span><input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="numeric" required maxLength={14} autoComplete="tel-national" /></label>
      {err && <p className="co-error" role="alert">{err}</p>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Checking…' : 'Find my order'}</button>
    </form>
  );
}
