import { amountInWords } from '@/lib/tax';
import PrintButton from './PrintButton';

const money = (paise) => (Math.round(paise) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '');
const METHOD = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later' };

// A printable invoice. The browser's Print or Save as PDF makes the PDF copy.
export default function Invoice({ data, back }) {
  const { order: o, tax: t, settings, note } = data;
  const c = o.customer || {};
  const seller = t.seller;
  const gst = Boolean(t.enabled && seller);
  const intra = t.intra;
  const tl = t.lines || [];
  const refunded = o.refunded_paise > 0;
  return (
    <div className="inv-wrap">
      <div className="inv-actions no-print">
        {back}
        <PrintButton />
      </div>
      {o.test && <p className="inv-test">Test order paid with Razorpay test keys. Not a real sale.</p>}
      <article className="inv">
        <header className="inv-top">
          <div>
            <h1>{gst ? 'Tax invoice' : 'Invoice'}</h1>
            <p className="inv-seller">
              <b>{seller?.legalName || settings.brandName}</b><br />
              {(seller?.address || settings.company || '').split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}
              {gst && <>GSTIN {seller.gstin}<br />State {seller.state} ({seller.stateCode})<br /></>}
              {[settings.email, settings.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
          <dl className="inv-meta">
            <div><dt>Invoice number</dt><dd>{o.invoice_number}</dd></div>
            <div><dt>Invoice date</dt><dd>{day(o.invoiced_at || o.paid_at)}</dd></div>
            <div><dt>Order number</dt><dd>{o.number}</dd></div>
            <div><dt>Order date</dt><dd>{day(o.created_at)}</dd></div>
          </dl>
        </header>

        <section className="inv-parties">
          <div>
            <h2>Billed and shipped to</h2>
            <p>
              <b>{c.name}</b><br />
              {c.address}{c.landmark ? `, ${c.landmark}` : ''}<br />
              {c.city}, {c.state} {c.pincode}<br />
              {c.phone}{c.email ? ` · ${c.email}` : ''}
            </p>
          </div>
          {gst && <div><h2>Place of supply</h2><p>{t.buyerState} ({t.buyerStateCode})</p></div>}
        </section>

        <div className="inv-table">
          <table>
            <thead>
              <tr>
                <th>#</th><th className="l">Item</th><th>Qty</th><th>Rate</th><th>Discount</th>
                {gst ? <><th>Taxable value</th><th>GST</th>{intra ? <><th>CGST</th><th>SGST</th></> : <th>IGST</th>}</> : null}
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {o.items.map((l, i) => {
                const x = tl[i] || { discount: 0, taxable: l.price * l.qty * 100, tax: 0, rate: 0 };
                const amount = x.taxable + x.tax;
                return (
                  <tr key={l.slug}>
                    <td data-l="#">{i + 1}</td>
                    <td className="l" data-l="Item">{l.name}{l.size ? `, ${l.size}` : ''}{l.hsn ? <small>HSN {l.hsn}</small> : null}</td>
                    <td data-l="Qty">{l.qty}</td>
                    <td data-l="Rate">{money(l.price * 100)}</td>
                    <td data-l="Discount">{x.discount ? money(x.discount) : '–'}</td>
                    {gst ? <><td data-l="Taxable value">{money(x.taxable)}</td><td data-l="GST">{x.rate}%</td>{intra ? <><td data-l="CGST">{money(Math.floor(x.tax / 2))}</td><td data-l="SGST">{money(x.tax - Math.floor(x.tax / 2))}</td></> : <td data-l="IGST">{money(x.tax)}</td>}</> : null}
                    <td data-l="Amount">{money(amount)}</td>
                  </tr>
                );
              })}
              {o.shipping > 0 && (
                <tr>
                  <td data-l="#">{o.items.length + 1}</td><td className="l" data-l="Item">Delivery charges</td><td data-l="Qty">1</td><td data-l="Rate">{money(o.shipping * 100)}</td><td data-l="Discount">–</td>
                  {gst ? <><td data-l="Taxable value">{money(t.shipping.taxable)}</td><td data-l="GST">{t.shipping.rate}%</td>{intra ? <><td data-l="CGST">{money(Math.floor(t.shipping.tax / 2))}</td><td data-l="SGST">{money(t.shipping.tax - Math.floor(t.shipping.tax / 2))}</td></> : <td data-l="IGST">{money(t.shipping.tax)}</td>}</> : null}
                  <td data-l="Amount">{money(t.shipping.taxable + t.shipping.tax)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <section className="inv-totals">
          <dl>
            {gst && <div><dt>Taxable value</dt><dd>₹ {money(t.taxable)}</dd></div>}
            {gst && intra && <><div><dt>CGST</dt><dd>₹ {money(t.cgst)}</dd></div><div><dt>SGST</dt><dd>₹ {money(t.sgst)}</dd></div></>}
            {gst && !intra && <div><dt>IGST</dt><dd>₹ {money(t.igst)}</dd></div>}
            {!gst && o.discount > 0 && <div><dt>Discount{o.coupon_code ? ` (code ${o.coupon_code})` : ''}</dt><dd>− ₹ {money(o.discount * 100)}</dd></div>}
            {t.roundOff ? <div><dt>Round off</dt><dd>{t.roundOff > 0 ? '' : '− '}₹ {money(Math.abs(t.roundOff))}</dd></div> : null}
            <div className="inv-grand"><dt>Total</dt><dd>₹ {money(o.total * 100)}</dd></div>
          </dl>
          <p className="inv-words">{amountInWords(o.total * 100)}</p>
          <p>Paid{o.payment_method ? ` by ${METHOD[o.payment_method] || o.payment_method}` : ''} on {day(o.paid_at)}{o.razorpay_payment_id ? ` · Payment ${o.razorpay_payment_id}` : ''}</p>
          {gst && t.inclusive && <p className="inv-small">Prices include GST.</p>}
          {refunded && <p className="inv-small">₹ {money(o.refunded_paise)} of this order was refunded.</p>}
        </section>

        <footer className="inv-foot">
          {note && <p>{note}</p>}
          <p className="inv-small">This is a computer generated invoice and needs no signature.</p>
        </footer>
      </article>
    </div>
  );
}
