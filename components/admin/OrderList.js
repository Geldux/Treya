'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listOrders } from '@/app/admin/actions';
import { rupees, when } from './format';

export const STATUS = { pending: ['Waiting for payment', ''], paid: ['Paid', 'ok'], failed: ['Payment failed', 'warn'], abandoned: ['Not paid', ''], refunded: ['Refunded', 'warn'], partially_refunded: ['Partly refunded', 'warn'], cod: ['Cash on delivery', 'ok'] };
export const FULFIL = { new: 'New', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
const TABS = [['to-ship', 'To pack and ship'], ['on-the-way', 'On the way'], ['cod', 'Cash on delivery'], ['paid', 'All paid'], ['all', 'Everything']];

export default function OrderList({ initial, stats, search = '' }) {
  const [tab, setTab] = useState(search ? 'all' : 'to-ship');
  const [q, setQ] = useState(search);
  const [items, setItems] = useState(initial);
  const [more, setMore] = useState(initial.length >= 100);
  useEffect(() => {
    const t = setTimeout(async () => { const r = await listOrders(tab, q); setItems(r); setMore(r.length >= 100); }, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [tab, q]);
  const showMore = async () => { const r = await listOrders(tab, q, items.length); setItems((x) => [...x, ...r]); setMore(r.length >= 100); };
  return (
    <div className="a-page">
      <div className="a-pagehead">
        <h1>Orders</h1>
        <a className="a-btn" href={`/admin/orders-export/?status=${tab}`}>Download list</a>
      </div>
      <div className="a-tiles">
        <div className="a-tile"><b>{stats.to_ship}</b><span>Paid, waiting to ship</span></div>
        <div className="a-tile"><b>{stats.today}</b><span>Paid in the last 24 hours</span></div>
        <div className="a-tile"><b>{rupees(stats.month_sales)}</b><span>Sales this month</span></div>
      </div>
      <div className="a-filters">
        <input type="search" placeholder="Search by order, name, phone or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" />
        <div className="a-tabs">{TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      </div>
      {items.length === 0 ? <p className="a-help">{q ? 'No orders match your search.' : tab === 'to-ship' ? 'Nothing waiting to pack or ship.' : tab === 'on-the-way' ? 'No orders on the way.' : 'No orders yet.'}</p> : (
        <ul className="a-plist">
          {items.map((o) => {
            const [label, tone] = STATUS[o.status] || [o.status, ''];
            return (
              <li key={o.id} className="a-prow">
                <Link href={`/admin/orders/${o.id}`} className="a-prow__main a-prow__main--text">
                  <span><b>{o.number} · {rupees(o.total)}</b><small>{o.name}{o.city ? `, ${o.city}` : ''} · {when(o.paid_at || o.created_at)}</small>
                    <span className="a-row"><em className={`a-pill${tone ? ` a-pill--${tone}` : ''}`}>{label}</em>{(o.status === 'paid' || o.status === 'partially_refunded') && <em className={`a-pill${o.fulfilment === 'new' ? ' a-pill--warn' : ''}`}>{o.fulfilment === 'new' ? 'To pack' : o.fulfilment === 'packed' ? 'Packed, to ship' : FULFIL[o.fulfilment]}</em>}{o.status === 'cod' && Array.isArray(o.risk) && o.risk.length > 0 && !['delivered', 'cancelled'].includes(o.fulfilment) && <em className="a-pill a-pill--warn">Check first</em>}{o.inventory_review && <em className="a-pill a-pill--warn">Check stock</em>}{o.test && <em className="a-pill">Test</em>}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {more && <p style={{ marginTop: 16 }}><button className="a-btn" onClick={showMore}>Show more orders</button></p>}
    </div>
  );
}
