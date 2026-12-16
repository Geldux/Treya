'use client';
import Link from 'next/link';
import { useState } from 'react';
import { updateOrder } from '@/app/admin/actions';
import { rupees, when } from './format';
import { STATUS, FULFIL } from './OrderList';

export default function OrderDetail({ order, testMode }) {
  const [fulfilment, setFulfilment] = useState(order.fulfilment);
  const [note, setNote] = useState(order.note || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const c = order.customer || {};
  const [label, tone] = STATUS[order.status] || [order.status, ''];
  const address = [c.name, c.address, c.landmark, `${c.city}, ${c.state} ${c.pincode}`, `Phone ${c.phone}`].filter(Boolean).join('\n');
  const save = async () => {
    setBusy(true); setMsg(null);
    const r = await updateOrder(order.id, { fulfilment, note }).catch(() => ({ ok: false, error: 'Could not save. Check your connection.' }));
    setBusy(false);
    setMsg(r.ok ? { text: 'Saved.' } : { error: true, text: r.error });
  };
  const dash = `https://dashboard.razorpay.com/app/payments/${order.razorpay_payment_id || ''}`;
  return (
    <div className="a-page">
      <p className="a-crumb"><Link href="/admin/orders">Orders</Link> ›</p>
      <h1>Order {order.number}</h1>
      <p className="a-sub"><em className={`a-pill${tone ? ` a-pill--${tone}` : ''}`}>{label}</em> Placed {when(order.created_at)}{order.paid_at ? ` · paid ${when(order.paid_at)}` : ''}{order.payment_method ? ` · ${order.payment_method}` : ''}</p>
      {order.failure_reason && order.status !== 'paid' && <p className="a-notice">{order.failure_reason}</p>}

      <div className="a-card a-fields">
        <b>Items</b>
        {order.items.map((l) => <div key={l.slug} className="a-row" style={{ justifyContent: 'space-between' }}><span>{l.qty} × {l.name}{l.size ? ` (${l.size})` : ''}</span><span>{rupees(l.price * l.qty)}</span></div>)}
        <div className="a-row" style={{ justifyContent: 'space-between' }}><span>Subtotal</span><span>{rupees(order.subtotal)}</span></div>
        {order.discount > 0 && <div className="a-row" style={{ justifyContent: 'space-between' }}><span>Code {order.coupon_code}</span><span>− {rupees(order.discount)}</span></div>}
        <div className="a-row" style={{ justifyContent: 'space-between' }}><span>Delivery</span><span>{order.shipping ? rupees(order.shipping) : 'Free'}</span></div>
        <div className="a-row" style={{ justifyContent: 'space-between' }}><b>Total</b><b>{rupees(order.total)}</b></div>
        {order.refunded_paise > 0 && <small>Refunded {rupees(order.refunded_paise / 100)}</small>}
      </div>

      <div className="a-card a-fields">
        <b>Deliver to</b>
        <p style={{ whiteSpace: 'pre-line', margin: 0 }}>{address}</p>
        <small>{c.email}</small>
        <span className="a-row">
          <button className="a-btn a-btn--small" onClick={async () => { try { await navigator.clipboard.writeText(address); setMsg({ text: 'Address copied.' }); } catch {} }}>Copy address</button>
          {c.phone && <a className="a-btn a-btn--small" href={`tel:+91${c.phone}`}>Call</a>}
          {c.email && <a className="a-btn a-btn--small" href={`mailto:${c.email}?subject=${encodeURIComponent(`Your order ${order.number}`)}`}>Email</a>}
        </span>
      </div>

      <div className="a-card a-fields">
        <b>Shipping and notes</b>
        <label className="a-field"><span>Order progress</span>
          <select value={fulfilment} onChange={(e) => setFulfilment(e.target.value)} disabled={order.status !== 'paid' && order.status !== 'partially_refunded'}>
            {Object.entries(FULFIL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="a-field"><span>Notes (only the team sees these, for example the courier and tracking number)</span>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
        </label>
        {msg && <p className={msg.error ? 'a-error' : 'a-ok'} role="status">{msg.text}</p>}
        <button className="a-btn a-btn--primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </div>

      {order.razorpay_payment_id && (
        <div className="a-card a-fields">
          <b>Payment</b>
          <small>Razorpay payment {order.razorpay_payment_id}{testMode ? ' (test mode)' : ''}</small>
          <span className="a-row"><a className="a-btn a-btn--small" href={dash} target="_blank" rel="noopener noreferrer">Open in Razorpay ↗</a></span>
          <small>Refunds are made in Razorpay. The order updates here by itself once Razorpay confirms the refund.</small>
        </div>
      )}
    </div>
  );
}
