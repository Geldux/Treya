import { requireAdmin } from '@/lib/server/auth';
import { query } from '@/lib/server/db';

// Downloads orders as a spreadsheet file (CSV) for packing and couriers.
export const dynamic = 'force-dynamic';
const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stops spreadsheet formulas
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(request) {
  await requireAdmin();
  const status = new URL(request.url).searchParams.get('status') || 'paid';
  const where = status === 'test' ? 'where test' : status === 'to-ship' ? "where not test and not inventory_review and status in ('paid', 'partially_refunded', 'cod') and fulfilment in ('new', 'packed')" : status === 'on-the-way' ? "where not test and fulfilment = 'shipped'" : status === 'all' ? 'where not test' : "where not test and status in ('paid', 'partially_refunded', 'refunded', 'cod')";
  const { rows } = await query(`select * from orders ${where} order by created_at desc limit 5000`);
  const head = ['Order', 'Test order', 'Stock review', 'Placed', 'Paid', 'Status', 'Progress', 'Name', 'Phone', 'Email', 'Address', 'Landmark', 'City', 'State', 'PIN', 'Items', 'Subtotal', 'Discount', 'Code', 'Delivery', 'GST', 'Total', 'Refunded', 'Invoice', 'Courier', 'Tracking', 'Razorpay payment', 'Notes'];
  const lines = rows.map((o) => [o.number, o.test ? 'DO NOT SHIP' : 'No', o.inventory_review ? 'DO NOT SHIP' : 'No', o.created_at?.toISOString(), o.paid_at?.toISOString() || '', o.status, o.fulfilment, o.customer.name, o.customer.phone, o.customer.email, o.customer.address, o.customer.landmark, o.customer.city, o.customer.state, o.customer.pincode,
    o.items.map((l) => `${l.qty} x ${l.name}`).join('; '), o.subtotal, o.discount, o.coupon_code || '', o.shipping, ((o.tax_paise || 0) / 100).toFixed(2), o.total, ((o.refunded_paise || 0) / 100).toFixed(2), o.invoice_number || '', o.courier || '', o.tracking_number || '', o.razorpay_payment_id || '', o.note].map(cell).join(','));
  return new Response(`﻿${[head.map(cell).join(','), ...lines].join('\r\n')}`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="treya-orders-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' },
  });
}
