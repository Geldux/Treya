import { query, dbConfigured } from '@/lib/server/db';
import { validWebhookSignature, markPaid, markFailed, markRefunded, settlePayment } from '@/lib/server/payments';
import { logError } from '@/lib/server/log';

// Razorpay calls this address when a payment changes (set it up in Razorpay › Webhooks).
// Every call is checked against RAZORPAY_WEBHOOK_SECRET, and each event is handled once
// even if Razorpay sends it again.
export const dynamic = 'force-dynamic';

const ok = (body = 'ok') => new Response(body, { status: 200, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  if (!dbConfigured()) return new Response('not ready', { status: 503 });
  const raw = await request.text();
  if (raw.length > 200_000) return new Response('too large', { status: 413 });
  if (!validWebhookSignature(raw, request.headers.get('x-razorpay-signature'))) return new Response('bad signature', { status: 401 });

  let body;
  try { body = JSON.parse(raw); } catch { return new Response('bad body', { status: 400 }); }
  const event = String(body?.event || '');
  const eventId = String(request.headers.get('x-razorpay-event-id') || '').slice(0, 100);
  if (eventId) {
    const ins = await query('insert into payment_events (event_id, event) values ($1, $2) on conflict do nothing', [eventId, event]);
    if (ins.rowCount === 0) return ok('duplicate');
  }

  try {
    const payment = body?.payload?.payment?.entity;
    if ((event === 'payment.captured' || event === 'order.paid') && payment?.order_id && payment.currency === 'INR') {
      const paid = await markPaid(payment.order_id, payment);
      if (!paid) {
        const { rows } = await query('select number, status, amount_paise from orders where razorpay_order_id = $1', [payment.order_id]);
        if (rows[0] && rows[0].status !== 'paid' && rows[0].amount_paise !== Number(payment.amount)) {
          await query("update orders set note = left(note || ' Payment amount did not match the order; check in Razorpay.', 1000), updated_at = now() where razorpay_order_id = $1", [payment.order_id]);
          await query('insert into audit_log (actor, action, target) values ($1, $2, $3)', ['Razorpay', 'Payment amount did not match', rows[0].number]);
        }
      }
    } else if (event === 'payment.authorized' && payment?.order_id) {
      const { rows } = await query('select id, status, amount_paise, razorpay_order_id from orders where razorpay_order_id = $1', [payment.order_id]);
      if (rows[0] && rows[0].status !== 'paid') await settlePayment(rows[0], payment);
    } else if (event === 'payment.failed' && payment?.order_id) {
      await markFailed(payment.order_id, payment.error_description || payment.error_reason || 'Payment failed');
    } else if (event === 'refund.processed' || event === 'refund.created') {
      const refund = body?.payload?.refund?.entity;
      if (refund?.payment_id && event === 'refund.processed') {
        const p = body?.payload?.payment?.entity;
        await markRefunded(refund.payment_id, p?.amount_refunded ?? refund.amount);
      }
    }
    await query("delete from payment_events where received_at < now() - interval '30 days'").catch(() => {});
    return ok();
  } catch (e) {
    logError('razorpay webhook', e);
    // Let Razorpay retry: forget the event so the retry is processed.
    if (eventId) await query('delete from payment_events where event_id = $1', [eventId]).catch(() => {});
    return new Response('error', { status: 500 });
  }
}
