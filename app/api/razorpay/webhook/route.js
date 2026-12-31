import { query, dbConfigured } from '@/lib/server/db';
import { validWebhookSignature, paymentsConfigured, markPaid, markFailed, markRefunded, settlePayment, fetchPayment } from '@/lib/server/payments';
import { logError } from '@/lib/server/log';

// Razorpay calls this address when a payment changes (set it up in Razorpay › Webhooks).
// Every call is checked against RAZORPAY_WEBHOOK_SECRET, and each event is handled once
// even if Razorpay sends it again.
export const dynamic = 'force-dynamic';

const ok = (body = 'ok') => new Response(body, { status: 200, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  if (!dbConfigured() || !paymentsConfigured()) return new Response('not ready', { status: 503 });
  const raw = await request.text();
  if (raw.length > 200_000) return new Response('too large', { status: 413 });
  if (!validWebhookSignature(raw, request.headers.get('x-razorpay-signature'))) return new Response('bad signature', { status: 401 });

  let body;
  try { body = JSON.parse(raw); } catch { return new Response('bad body', { status: 400 }); }
  const event = String(body?.event || '');
  const eventId = String(request.headers.get('x-razorpay-event-id') || '').slice(0, 100);
  if (eventId) {
    // Hold the event for two minutes. It is marked done only after its work is saved, so if the
    // server stops half way, a retry from Razorpay does the work.
    const claim = await query(
      `insert into payment_events (event_id, event, lease_until) values ($1, $2, now() + interval '2 minutes')
       on conflict (event_id) do update set lease_until = now() + interval '2 minutes'
         where payment_events.processed_at is null and payment_events.lease_until < now()
       returning event_id`, [eventId, event]);
    if (claim.rowCount === 0) {
      const { rows } = await query('select processed_at, lease_until from payment_events where event_id = $1', [eventId]);
      // Events saved before this had neither value; they were handled.
      if (!rows[0] || rows[0].processed_at || !rows[0].lease_until) return ok('duplicate');
      return new Response('busy, try again', { status: 503 });
    }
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
        // The total refunded so far, not the size of this one refund.
        let total = body?.payload?.payment?.entity?.amount_refunded;
        if (!(total > 0)) {
          const { rows } = await query('select 1 from orders where razorpay_payment_id = $1', [refund.payment_id]);
          if (rows.length) total = (await fetchPayment(refund.payment_id)).amount_refunded;
        }
        await markRefunded(refund.payment_id, total);
      }
    }
    if (eventId) await query('update payment_events set processed_at = now(), lease_until = null where event_id = $1', [eventId]);
    await query("delete from payment_events where received_at < now() - interval '30 days'").catch(() => {});
    return ok();
  } catch (e) {
    logError('razorpay webhook', e);
    // Let Razorpay retry: release the hold so the retry is processed.
    if (eventId) await query("update payment_events set lease_until = now() - interval '1 second' where event_id = $1 and processed_at is null", [eventId]).catch(() => {});
    return new Response('error', { status: 500 });
  }
}
