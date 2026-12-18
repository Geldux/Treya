import Link from 'next/link';
import { requireAdmin } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { withDefaults } from '@/lib/server/content';
import { paymentsConfigured, testMode, webhookSecret } from '@/lib/server/payments';
import { SITE_URL } from '@/lib/site-url';

export default async function Payments() {
  await requireAdmin();
  const { rows } = await query("select key, published from site_content where key in ('payments', 'tax')");
  const p = withDefaults('payments', rows.find((r) => r.key === 'payments')?.published);
  const tax = withDefaults('tax', rows.find((r) => r.key === 'tax')?.published);
  const keys = paymentsConfigured();
  const hook = Boolean(webhookSecret());
  const live = keys && p.onlinePayments !== false;
  const Row = ({ ok, label, text }) => <li className="a-prow"><div className="a-prow__main a-prow__main--text"><span><b>{label}</b><small>{text}</small><span className="a-row"><em className={`a-pill ${ok ? 'a-pill--ok' : 'a-pill--warn'}`}>{ok ? 'Ready' : 'Needs attention'}</em></span></span></div></li>;
  return (
    <div className="a-page">
      <h1>Payments</h1>
      <p className="a-sub">{live ? `Customers can pay online${testMode() ? ' in Razorpay test mode (no real money)' : ''}.` : 'Online payment is not open to customers yet.'}</p>
      <ul className="a-plist">
        <Row ok={keys} label="Razorpay keys" text={keys ? `Connected in ${testMode() ? 'test' : 'live'} mode.` : 'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the hosting settings, then redeploy.'} />
        <Row ok={hook} label="Payment confirmations (webhook)" text={hook ? `Set. Razorpay sends confirmations to ${SITE_URL}/api/razorpay/webhook` : `Add RAZORPAY_WEBHOOK_SECRET in the hosting settings and the webhook ${SITE_URL}/api/razorpay/webhook in Razorpay.`} />
        <Row ok={!tax.enabled || Boolean(tax.gstin)} label="GST and invoices" text={tax.enabled ? `GST on, GSTIN ${tax.gstin}. Prices ${tax.pricesIncludeTax ? 'include' : 'are before'} GST.` : 'GST is off, so invoices show no tax. Switch it on in GST and invoices if you are registered.'} />
        <Row ok={p.onlinePayments !== false} label="Online payments switch" text={p.onlinePayments !== false ? 'On.' : 'Off. Turn it on in Payments and delivery.'} />
      </ul>
      <div className="a-quick" style={{ marginTop: 16 }}>
        <Link href="/admin/website/payments" className="a-btn a-btn--primary">Payment and delivery settings</Link>
        <Link href="/admin/website/tax" className="a-btn">GST and invoices</Link>
        <Link href="/admin/offers/new" className="a-btn">New discount code</Link>
        <Link href="/admin/orders" className="a-btn">Orders</Link>
        <a href="https://dashboard.razorpay.com/" target="_blank" rel="noopener noreferrer" className="a-btn">Razorpay dashboard ↗</a>
      </div>
      <h2 className="a-h2">Current settings</h2>
      <div className="a-card a-fields">
        <p>Delivery: {p.shippingFee ? `₹ ${p.shippingFee} per order${p.freeShippingAbove ? `, free from ₹ ${p.freeShippingAbove}` : ''}` : 'free'}.</p>
        {p.minOrder ? <p>Smallest order: ₹ {p.minOrder}.</p> : null}
        <p>WhatsApp orders: {p.whatsappOrders ? 'on' : 'off'}.</p>
        <p className="a-help">Payment methods (UPI, cards, net banking, wallets, EMI), refunds and payouts to your bank are managed in the Razorpay dashboard. The secret keys stay in the hosting settings and are never shown or stored in this panel.</p>
      </div>
    </div>
  );
}
