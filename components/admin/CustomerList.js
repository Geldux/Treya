'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listCustomers } from '@/app/admin/actions';
import { rupees, when } from './format';

export default function CustomerList({ initial }) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState(initial);
  const [more, setMore] = useState(initial.length >= 100);
  const [first, setFirst] = useState(true);
  useEffect(() => {
    if (first) { setFirst(false); return undefined; }
    const t = setTimeout(async () => { const r = await listCustomers(q); setItems(r); setMore(r.length >= 100); }, 300);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const showMore = async () => { const r = await listCustomers(q, items.length); setItems((x) => [...x, ...r]); setMore(r.length >= 100); };
  return (
    <div className="a-page">
      <div className="a-pagehead">
        <h1>Customers</h1>
        <a className="a-btn" href="/admin/customers-export/">Download list</a>
      </div>
      <p className="a-sub">Everyone who has paid for an order, newest first. One row for each mobile number.</p>
      <div className="a-filters">
        <input type="search" placeholder="Search by name, phone, email or city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
      </div>
      {items.length === 0 ? <p className="a-help">{q ? 'No customers match your search.' : 'No paid orders yet.'}</p> : (
        <ul className="a-plist">
          {items.map((c) => (
            <li key={c.phone} className="a-prow">
              <Link href={`/admin/orders?q=${encodeURIComponent(c.phone)}`} className="a-prow__main a-prow__main--text">
                <span><b>{c.name} · {rupees(c.spent)}</b>
                  <small>{c.phone}{c.email ? ` · ${c.email}` : ''}{c.city ? ` · ${c.city}` : ''}</small>
                  <small>{c.orders} {c.orders === 1 ? 'order' : 'orders'} · last {when(c.last_order)}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more && <p style={{ marginTop: 16 }}><button className="a-btn" onClick={showMore}>Show more customers</button></p>}
    </div>
  );
}
