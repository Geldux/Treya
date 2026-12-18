'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { setProductStatus, duplicateProduct, moveProduct, deleteProduct, listProducts } from '@/app/admin/actions';
import { img } from '@/lib/media';
import { rupees } from './format';

const LABEL = { live: 'On the site', hidden: 'Hidden', archived: 'Archived' };

export default function ProductList({ initial }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('active');
  const [err, setErr] = useState('');
  const refresh = async () => setItems(await listProducts());
  const run = async (fn) => { setErr(''); const r = await fn(); if (r && !r.ok) setErr(r.error); await refresh(); return r; };

  const shown = items.filter((p) => (filter === 'archived' ? p.status === 'archived' : p.status !== 'archived'))
    .filter((p) => !q || `${p.name} ${p.short} ${p.slug}`.toLowerCase().includes(q.toLowerCase()));
  const order = items.filter((p) => p.status !== 'archived');

  return (
    <div className="a-page">
      <div className="a-pagehead">
        <h1>Products</h1>
        <Link href="/admin/products/new" className="a-btn a-btn--primary">+ Add product</Link>
      </div>
      <p className="a-sub">Changes to products go live as soon as you save. Use the arrows to set the order on the site.</p>
      <div className="a-filters">
        <input type="search" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <div className="a-tabs">
          <button aria-pressed={filter === 'active'} onClick={() => setFilter('active')}>Products</button>
          <button aria-pressed={filter === 'archived'} onClick={() => setFilter('archived')}>Archived</button>
        </div>
      </div>
      {err && <p className="a-error" role="alert">{err}</p>}
      {shown.length === 0 && <p className="a-help">{q ? 'No products match your search.' : filter === 'archived' ? 'No archived products.' : 'No products yet.'}</p>}
      <ul className="a-plist">
        {shown.map((p) => {
          const pos = order.findIndex((x) => x.id === p.id);
          return (
            <li key={p.id} className={`a-prow is-${p.status}`}>
              <Link href={`/admin/products/${p.id}`} className="a-prow__main">
                <img src={img(p.images?.[0])} alt="" />
                <span><b>{p.name}</b><small>{rupees(p.price)}{p.mrp > p.price ? ` · MRP ${rupees(p.mrp)}` : ''} · {p.size}</small>
                  <span className="a-row"><em className={`a-pill${p.status === 'live' ? ' a-pill--ok' : ''}`}>{LABEL[p.status]}</em>{(p.inStock === false || (p.trackStock && !(p.stock > 0))) && <em className="a-pill a-pill--warn">Out of stock</em>}{p.trackStock && p.stock > 0 && <em className={`a-pill${p.lowStockAt && p.stock <= p.lowStockAt ? ' a-pill--warn' : ''}`}>{p.stock} in stock</em>}</span></span>
              </Link>
              <div className="a-prow__tools">
                {p.status !== 'archived' && <>
                  <button className="a-icon" aria-label="Move up" disabled={pos <= 0} onClick={() => run(() => moveProduct(p.id, -1))}>↑</button>
                  <button className="a-icon" aria-label="Move down" disabled={pos === order.length - 1} onClick={() => run(() => moveProduct(p.id, 1))}>↓</button>
                  <button className="a-btn a-btn--small" onClick={() => run(() => setProductStatus(p.id, p.status === 'live' ? 'hidden' : 'live'))}>{p.status === 'live' ? 'Hide' : 'Show'}</button>
                  <button className="a-btn a-btn--small" onClick={async () => { const r = await run(() => duplicateProduct(p.id)); if (r?.ok) router.push(`/admin/products/${r.id}`); }}>Duplicate</button>
                  <button className="a-btn a-btn--small a-btn--quiet" onClick={() => confirm(`Archive “${p.name}”? It disappears from the site but you can bring it back.`) && run(() => setProductStatus(p.id, 'archived'))}>Archive</button>
                </>}
                {p.status === 'archived' && <>
                  <button className="a-btn a-btn--small" onClick={() => run(() => setProductStatus(p.id, 'hidden'))}>Restore</button>
                  <button className="a-btn a-btn--small a-btn--danger" onClick={() => confirm(`Delete “${p.name}” for good? This can’t be undone.`) && run(() => deleteProduct(p.id))}>Delete for good</button>
                </>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
