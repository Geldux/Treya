'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateOrder, refundOrder } from '@/app/admin/actions';
import { rupees, when } from './format';
import { STATUS, FULFIL } from './OrderList';

const Row = ({ children }) => <div className="a-row" style={{ justifyContent: 'space-between' }}>{children}</div>;

export default function OrderDetail({ order, testMode, isOwner, paymentsOn }) {
  const router = useRouter();
  const [fulfilment, setFulfilment] = useState(order.fulfilment);
  const [note, setNote] = useState(order.note || '');
  const [courier, setCourier] = useState(order.courier || '');
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || '');
  const [trackingUrl, setTrackingUrl] = useState(order.tracking_url || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const left = (order.amount_paise - order.refunded_paise) / 100;
  const [refundAmount, setRefundAmount] = useState(String(left));
  const [refundReason, setRefundReason] = useState('');
  const [refundMsg, setRefundMsg] = useState(null);
  const c = order.customer || {};
  const t = order.tax;
  const [label, tone] = STATUS[order.status] || [order.status, ''];
  const paid = order.status === 'paid' || order.status === 'partially_refunded';
  const address = [c.name, c.address, c.landmark, `${c.city}, ${c.state} ${c.pincode}`, `Phone ${c.phone}`].filter(Boolean).join('\n');

  const save = async () => {
    if (fulfilment === 'cancelled' && order.fulfilment !== 'cancelled' && !window.confirm('Cancel this order? Its items go back on the stock count. A refund is a separate step below.')) return;
    setBusy(true); setMsg(null);
    const r = await updateOrder(order.id, { fulfilment, note, courier, trackingNumber, trackingUrl }).catch(() => ({ ok: false, error: 'Could not save. Check your connection.' }));
    setBusy(false);
    setMsg(r.ok ? { text: r.restocked ? 'Saved. The items are back on the stock count.' : 'Saved.' } : { error: true, text: r.error });
    if (r.ok) router.refresh();
  };
  const refund = async () => {
    const amt = Number(refundAmount);
    if (!(amt >= 1 && amt <= left)) { setRefundMsg({ error: true, text: `Enter an amount between ₹ 1 and ${rupees(left)}.` }); return; }
    if (!window.confirm(`Refund ${rupees(amt)} to ${c.name || 'the customer'}? The money goes back to how they paid and this can’t be undone.`)) return;
    setBusy(true); setRefundMsg(null);
    const r = await refundOrder(order.id, amt, refundReason).catch(() => ({ ok: false, error: 'Could not reach the server. Check your connection, then look in Razorpay before trying again.' }));
    setBusy(false);
    setRefundMsg(r.ok ? { text: `Refund of ${rupees(r.refunded / 100)} sent to Razorpay. It usually reaches the customer in 5 to 7 working days.` } : { error: true, text: r.error });
    if (r.ok) router.refresh();
  };
  const dash = `https://dashboard.razorpay.com/app/payments/${order.razorpay_payment_id || ''}`;

  return (
    <div className="a-page">
      <p className="a-crumb"><Link href="/admin/orders">Orders</Link> ›</p>
      <div className="a-pagehead">
        <h1>Order {order.number}</h1>
        {order.invoice_number && <a className="a-btn" href={`/admin/invoice/${order.id}`} target="_blank" rel="noopener">Invoice {order.invoice_number}</a>}
      </div>
      <p className="a-sub"><em className={`a-pill${tone ? ` a-pill--${tone}` : ''}`}>{label}</em>{order.test && <em className="a-pill">Test order, no real money</em>} Placed {when(order.created_at)}{order.paid_at ? ` · paid ${when(order.paid_at)}` : ''}{order.payment_method ? ` · ${order.payment_method}` : ''}</p>
      {order.failure_reason && !paid && <p className="a-notice">{order.failure_reason}</p>}

      <div className="a-card a-fields">
        <b>Items</b>
        {order.items.map((l) => <Row key={l.slug}><span>{l.qty} × {l.name}{l.size ? ` (${l.size})` : ''}{l.sku ? <small> · {l.sku}</small> : null}</span><span>{rupees(l.price * l.qty)}</span></Row>)}
        <Row><span>Subtotal</span><span>{rupees(order.subtotal)}</span></Row>
        {order.discount > 0 && <Row><span>Code {order.coupon_code}</span><span>− {rupees(order.discount)}</span></Row>}
        <Row><span>Delivery</span><span>{order.shipping ? rupees(order.shipping) : 'Free'}</span></Row>
        {t?.enabled && <Row><span>GST{t.inclusive ? ' (included)' : ''}{t.intra ? ' · CGST + SGST' : ' · IGST'}</span><span>{rupees(order.tax_paise / 100)}</span></Row>}
        <Row><b>Total</b><b>{rupees(order.total)}</b></Row>
        {order.refunded_paise > 0 && <small>Refunded {rupees(order.refunded_paise / 100)}</small>}
      </div>

      <div className="a-card a-fields">
        <b>Deliver to</b>
        <p style={{ whiteSpace: 'pre-line', margin: 0 }}>{address}</p>
        <small>{c.email}</small>
        <span className="a-row">
          <button className="a-btn a-btn--small" onClick={async () => { try { await navigator.clipboard.writeText(address); setMsg({ text: 'Address copied.' }); } catch {} }}>Copy address</button>
          {c.phone && <a className="a-btn a-btn--small" href={`tel:+91${c.phone}`}>Call</a>}
          {c.phone && <a className="a-btn a-btn--small" href={`https://wa.me/91${c.phone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {c.email && <a className="a-btn a-btn--small" href={`mailto:${c.email}?subject=${encodeURIComponent(`Your order ${order.number}`)}`}>Email</a>}
        </span>
      </div>

      <div className="a-card a-fields">
        <b>Shipping</b>
        <label className="a-field"><span>Order progress</span>
          <select value={fulfilment} onChange={(e) => setFulfilment(e.target.value)} disabled={!paid}>
            {Object.entries(FULFIL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="a-grid2">
          <label className="a-field"><span>Courier</span><input value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={60} placeholder="Delhivery" /></label>
          <label className="a-field"><span>Tracking number</span><input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} maxLength={60} /></label>
        </div>
        <label className="a-field"><span>Tracking link (optional, the customer sees a Track button)</span><input value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} inputMode="url" placeholder="https://" maxLength={400} /></label>
        <label className="a-field"><span>Notes (only the team sees these)</span>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
        </label>
        <small>The customer sees the progress, courier and tracking on their order page.</small>
        {msg && <p className={msg.error ? 'a-error' : 'a-ok'} role="status">{msg.text}</p>}
        <button className="a-btn a-btn--primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </div>

      {order.razorpay_payment_id && (
        <div className="a-card a-fields">
          <b>Payment</b>
          <small>Razorpay payment {order.razorpay_payment_id}{testMode ? ' (test mode)' : ''}</small>
          <span className="a-row"><a className="a-btn a-btn--small" href={dash} target="_blank" rel="noopener noreferrer">Open in Razorpay ↗</a></span>
          {paid && left > 0 && (isOwner && paymentsOn ? (
            <>
              <div className="a-grid2">
                <label className="a-field"><span>Refund amount (₹, up to {left.toLocaleString('en-IN')})</span><input type="number" min="1" max={left} step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></label>
                <label className="a-field"><span>Reason (optional)</span><input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} maxLength={200} /></label>
              </div>
              {refundMsg && <p className={refundMsg.error ? 'a-error' : 'a-ok'} role="status">{refundMsg.text}</p>}
              <span className="a-row"><button className="a-btn a-btn--danger" disabled={busy} onClick={refund}>Refund</button></span>
            </>
          ) : <small>{isOwner ? 'Refunds open here once Razorpay is connected.' : 'Only an owner can refund an order.'}</small>)}
        </div>
      )}
    </div>
  );
}
