'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateOrder, refundOrder } from '@/app/admin/actions';
import { rupees, when } from './format';
import { STATUS, FULFIL } from './OrderList';

const Row = ({ children }) => <div className="a-row" style={{ justifyContent: 'space-between' }}>{children}</div>;
const METHOD = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later', cod: 'cash on delivery' };

export default function OrderDetail({ order, testMode, isOwner, paymentsOn, siteUrl }) {
  const router = useRouter();
  const [fulfilment, setFulfilment] = useState(order.fulfilment);
  const [note, setNote] = useState(order.note || '');
  const [courier, setCourier] = useState(order.courier || '');
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || '');
  const [trackingUrl, setTrackingUrl] = useState(order.tracking_url || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const left = (order.amount_paise - order.refunded_paise) / 100;
  const [refundAmount, setRefundAmount] = useState(String(left));
  const [refundReason, setRefundReason] = useState('');
  const [refundMsg, setRefundMsg] = useState(null);
  const c = order.customer || {};
  const t = order.tax;
  const [label, tone] = STATUS[order.status] || [order.status, ''];
  const cod = order.status === 'cod';
  const paid = order.status === 'paid' || order.status === 'partially_refunded' || cod;
  const now = order.fulfilment;
  const first = (c.name || '').split(' ')[0] || 'the customer';
  const address = [c.name, c.address, c.landmark && `Near ${c.landmark}`, `${c.city}, ${c.state} ${c.pincode}`, `Phone ${c.phone}`].filter(Boolean).join('\n');
  const orderLink = siteUrl && order.customer_path ? `${siteUrl}${order.customer_path}` : '';

  const save = async (next, okText) => {
    setBusy(true); setMsg(null);
    const r = await updateOrder(order.id, { fulfilment: next, note, courier, trackingNumber, trackingUrl })
      .catch(() => ({ ok: false, error: 'Could not save. Check your connection.' }));
    setBusy(false);
    if (r.ok) { setFulfilment(r.fulfilment); setMsg({ text: r.restocked ? 'Saved. The items are back on the stock count.' : okText || 'Saved.' }); router.refresh(); }
    else setMsg({ error: true, text: r.error });
  };
  const cancel = () => {
    if (!window.confirm('Cancel this order? Its items go back on the stock count. To return the money, use Refund below.')) return;
    save('cancelled', 'Order cancelled.');
  };
  const refund = async () => {
    const amt = Number(refundAmount);
    if (!(amt >= 1 && amt <= left)) { setRefundMsg({ error: true, text: `Enter an amount between ₹ 1 and ${rupees(left)}.` }); return; }
    if (!window.confirm(`Refund ${rupees(amt)} to ${c.name || 'the customer'}? The money goes back to how they paid and this can’t be undone.`)) return;
    setBusy(true); setRefundMsg(null);
    const r = await refundOrder(order.id, amt, refundReason).catch(() => ({ ok: false, error: 'Could not reach the server. Check your connection, then look in Razorpay before trying again.' }));
    setBusy(false);
    setRefundMsg(r.ok ? { text: `Refund of ${rupees(r.refunded / 100)} sent to Razorpay. It usually reaches the customer in 5 to 7 working days.` } : { error: true, text: r.error });
    router.refresh();
  };
  const waText = () => {
    const lines = now === 'delivered'
      ? [`Hi ${first}, your order ${order.number} has been delivered. Thank you for shopping with us.`]
      : now === 'shipped'
        ? [`Hi ${first}, your order ${order.number} is on its way${courier ? ` with ${courier}` : ''}.`, trackingNumber && `Tracking number: ${trackingNumber}`, trackingUrl && `Track it here: ${trackingUrl}`]
        : [`Hi ${first}, thank you for your order ${order.number}. We are getting it ready.`];
    if (cod && now !== 'delivered') lines.push(`Please keep ₹ ${Number(order.total).toLocaleString('en-IN')} ready to pay in cash or UPI when it arrives.`);
    if (orderLink) lines.push(`Your order and invoice: ${orderLink}`);
    return `https://wa.me/91${c.phone}?text=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`;
  };
  const dash = `https://dashboard.razorpay.com/app/payments/${order.razorpay_payment_id || ''}`;
  const steps = [[order.payment_method === 'cod' ? 'Ordered' : 'Paid', order.payment_method === 'cod' ? order.created_at : order.paid_at], ['Packed', order.packed_at], ['Shipped', order.shipped_at], ['Delivered', order.delivered_at]];

  return (
    <div className="a-page">
      <p className="a-crumb"><Link href="/admin/orders">Orders</Link> ›</p>
      <div className="a-pagehead">
        <h1>Order {order.number}</h1>
        <span className="a-row">
          {paid && !order.inventory_review && now !== 'cancelled' && <a className="a-btn" href={`/admin/slip/${order.id}`} target="_blank" rel="noopener">Packing slip</a>}
          {order.invoice_number && <a className="a-btn" href={`/admin/invoice/${order.id}`} target="_blank" rel="noopener">Invoice</a>}
        </span>
      </div>
      <p className="a-sub"><em className={`a-pill${tone ? ` a-pill--${tone}` : ''}`}>{label}</em>{paid && <em className="a-pill">{FULFIL[now]}</em>}{order.test && <em className="a-pill">Test order, no real money</em>} Placed {when(order.created_at)}</p>
      {order.failure_reason && !paid && <p className="a-notice">{order.failure_reason}</p>}
      {cod && now !== 'delivered' && now !== 'cancelled' && Array.isArray(order.risk) && order.risk.length > 0 && (
        <div className="a-notice">
          <b>Check this order before you ship it</b>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{order.risk.map((r) => <li key={r}>{r}</li>)}</ul>
          <small>A quick call or WhatsApp to {first} to confirm the order and address saves a wasted return trip.</small>
          {c.phone && <span className="a-row"><a className="a-btn" href={`tel:+91${c.phone}`}>Call {c.phone}</a></span>}
        </div>
      )}

      {order.inventory_review && <div className="a-notice"><b>Stock review required</b><p>Payment was received. Update inventory, then save order progress before packing or shipping.</p></div>}
      {order.test && <p className="a-notice">Test only. Do not ship or collect money.</p>}
      {paid && !order.inventory_review && now !== 'cancelled' && (
        <div className="a-card a-fields a-next">
          <ol className="a-steps">{steps.map(([s, at]) => <li key={s} className={at ? 'is-done' : ''}><b>{s}</b><small>{at ? when(at) : ''}</small></li>)}</ol>
          {now === 'new' && (
            <>
              <b>Next: pack the order</b>
              <small>Print the packing slip, put the items in the box with the slip, then mark it packed.</small>
              <span className="a-row">
                <a className="a-btn" href={`/admin/slip/${order.id}`} target="_blank" rel="noopener">Print packing slip</a>
                <button className="a-btn a-btn--primary" disabled={busy} onClick={() => save('packed', 'Marked as packed.')}>Mark as packed</button>
              </span>
            </>
          )}
          {now === 'packed' && (
            <>
              <b>Next: hand it to the courier</b>
              <div className="a-grid2">
                <label className="a-field"><span>Courier</span><input value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={60} placeholder="Delhivery, Blue Dart, India Post" /></label>
                <label className="a-field"><span>Tracking number (AWB)</span><input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} maxLength={60} /></label>
              </div>
              <label className="a-field"><span>Tracking link (optional)</span><input value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} inputMode="url" placeholder="https://" maxLength={400} /></label>
              <span className="a-row"><button className="a-btn a-btn--primary" disabled={busy} onClick={() => save('shipped', 'Marked as shipped. The customer now sees the courier and tracking on their order page.')}>Mark as shipped</button></span>
            </>
          )}
          {now === 'shipped' && (
            <>
              <b>Next: confirm delivery</b>
              <small>Shipped{courier ? ` with ${courier}` : ''}{trackingNumber ? `, tracking ${trackingNumber}` : ''}. When the courier shows it delivered, mark it here.{cod ? ` The courier collects ${rupees(order.total)} in cash; marking it delivered counts it as paid and makes the invoice.` : ''}</small>
              <span className="a-row">
                {trackingUrl && <a className="a-btn" href={trackingUrl} target="_blank" rel="noopener noreferrer">Track parcel ↗</a>}
                <button className="a-btn a-btn--primary" disabled={busy} onClick={() => save('delivered', cod ? 'Marked as delivered and paid. The invoice is ready.' : 'Marked as delivered.')}>{cod ? 'Mark as delivered and paid' : 'Mark as delivered'}</button>
              </span>
            </>
          )}
          {now === 'delivered' && <b>Delivered. Nothing more to do.</b>}
          {c.phone && !order.test && <span className="a-row"><a className="a-btn a-btn--small" href={waText()} target="_blank" rel="noopener noreferrer">Send update on WhatsApp</a><small>Opens WhatsApp with a ready message for {first}.</small></span>}
          {msg && <p className={msg.error ? 'a-error' : 'a-ok'} role="status">{msg.text}</p>}
        </div>
      )}
      {paid && now === 'cancelled' && <p className="a-notice">This order is cancelled.{order.refunded_paise < order.amount_paise ? ' Use Refund below to return the money.' : ''}</p>}

      <div className="a-card a-fields">
        <b>Buyer and delivery address</b>
        <dl className="a-dl">
          <div><dt>Name</dt><dd>{c.name}</dd></div>
          <div><dt>Mobile</dt><dd>{c.phone ? <a href={`tel:+91${c.phone}`}>+91 {c.phone}</a> : '–'}</dd></div>
          <div><dt>Email</dt><dd>{c.email ? <a href={`mailto:${c.email}?subject=${encodeURIComponent(`Your order ${order.number}`)}`}>{c.email}</a> : 'Not given'}</dd></div>
          <div><dt>Address</dt><dd>{c.address}</dd></div>
          {c.landmark && <div><dt>Landmark</dt><dd>{c.landmark}</dd></div>}
          <div><dt>City</dt><dd>{c.city}</dd></div>
          <div><dt>State</dt><dd>{c.state}</dd></div>
          <div><dt>PIN code</dt><dd>{c.pincode}</dd></div>
        </dl>
        <span className="a-row">
          <button className="a-btn a-btn--small" onClick={async () => { try { await navigator.clipboard.writeText(address); setMsg({ text: 'Address copied.' }); } catch {} }}>Copy address</button>
          {c.phone && <a className="a-btn a-btn--small" href={`tel:+91${c.phone}`}>Call</a>}
          {c.phone && <a className="a-btn a-btn--small" href={`https://wa.me/91${c.phone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        </span>
      </div>

      <div className="a-card a-fields">
        <b>Items</b>
        {order.items.map((l) => <Row key={l.slug}><span>{l.qty} × {l.name}{l.size ? ` (${l.size})` : ''}{l.sku ? <small> · {l.sku}</small> : null}</span><span>{rupees(l.price * l.qty)}</span></Row>)}
        <Row><span>Subtotal</span><span>{rupees(order.subtotal)}</span></Row>
        {order.discount > 0 && <Row><span>Code {order.coupon_code}</span><span>− {rupees(order.discount)}</span></Row>}
        <Row><span>Delivery</span><span>{order.shipping ? rupees(order.shipping) : 'Free'}</span></Row>
        {t?.enabled && <Row><span>GST{t.inclusive ? ' (included)' : ''}{t.intra ? ' · CGST + SGST' : ' · IGST'}</span><span>{rupees(order.tax_paise / 100)}</span></Row>}
        <Row><b>Total</b><b>{rupees(order.total)}</b></Row>
        {order.prepaid_discount > 0 && <small>Prices include {rupees(order.prepaid_discount)} off for paying online.</small>}
        <small>{cod ? `Cash on delivery: the courier collects ${rupees(order.total)}.` : ''}{order.paid_at ? `Paid ${when(order.paid_at)}${order.payment_method ? ` by ${METHOD[order.payment_method] || order.payment_method}` : ''}` : 'Not paid'}{order.invoice_number ? ` · Invoice ${order.invoice_number}` : ''}</small>
        {order.refunded_paise > 0 && <small>Refunded {rupees(order.refunded_paise / 100)}</small>}
      </div>

      <div className="a-card a-fields">
        <b>Notes for the team</b>
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} aria-label="Notes for the team" />
        <span className="a-row"><button className="a-btn" disabled={busy} onClick={() => save(fulfilment)}>Save notes</button></span>
        {paid && (
          <>
            <button className="a-link" onClick={() => setShowMore((v) => !v)}>{showMore ? 'Hide' : 'Fix a mistake or cancel the order'}</button>
            {showMore && (
              <>
                <label className="a-field"><span>Order progress</span>
                  <select value={fulfilment} onChange={(e) => setFulfilment(e.target.value)}>
                    {Object.entries(FULFIL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <div className="a-grid2">
                  <label className="a-field"><span>Courier</span><input value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={60} /></label>
                  <label className="a-field"><span>Tracking number</span><input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} maxLength={60} /></label>
                </div>
                <label className="a-field"><span>Tracking link</span><input value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} inputMode="url" maxLength={400} /></label>
                <span className="a-row">
                  <button className="a-btn" disabled={busy} onClick={() => (fulfilment === 'cancelled' && now !== 'cancelled' ? cancel() : save(fulfilment))}>Save changes</button>
                  {now !== 'cancelled' && <button className="a-btn a-btn--danger" disabled={busy} onClick={cancel}>Cancel order</button>}
                </span>
              </>
            )}
          </>
        )}
      </div>

      {order.razorpay_payment_id && (
        <div className="a-card a-fields">
          <b>Payment</b>
          <small>Razorpay payment {order.razorpay_payment_id}{testMode ? ' (test mode)' : ''}</small>
          <span className="a-row"><a className="a-btn a-btn--small" href={dash} target="_blank" rel="noopener noreferrer">Open in Razorpay ↗</a></span>
          {order.refund_pending_paise > 0 && <p className="a-notice">Refund pending verification. Check Razorpay before any further refund.</p>}
          {paid && left > 0 && (isOwner && paymentsOn && order.test === testMode && !order.refund_pending_paise ? (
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
