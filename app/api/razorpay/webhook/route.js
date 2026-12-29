import crypto from 'node:crypto';
import { query, dbConfigured } from '@/lib/server/db';
import { validWebhookSignature, markPaid, markFailed, markRefunded, settlePayment, fetchPayment, testMode } from '@/lib/server/payments';

export const dynamic = 'force-dynamic';
const reply = (body, status = 200) => new Response(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  if (!dbConfigured()) return reply('not ready', 503);
  const raw = await request.text();
  if (raw.length > 200_000) return reply('too large', 413);
  if (!validWebhookSignature(raw, request.headers.get('x-razorpay-signature'))) return reply('bad signature', 401);
  let body;
  try { body = JSON.parse(raw); } catch { return reply('bad body', 400); }
  const event = String(body?.event || '');
  const eventId = request.headers.get('x-razorpay-event-id')?.slice(0, 100) || crypto.createHash('sha256').update(raw).digest('hex');
  const lease = crypto.randomUUID();
  try {
    const claim = await query(`insert into payment_events (event_id,event,lease_until,lease_token)
      values ($1,$2,now() + interval '2 minutes',$3)
      on conflict (event_id) do update set lease_until = excluded.lease_until, lease_token = excluded.lease_token
      where payment_events.processed_at is null and (payment_events.lease_until is null or payment_events.lease_until < now())
      returning event_id`, [eventId, event, lease]);
    if (!claim.rowCount) {
      const { rows } = await query('select processed_at from payment_events where event_id = $1', [eventId]);
      return rows[0]?.processed_at ? reply('duplicate') : reply('retry', 503);
    }
    const payment = body?.payload?.payment?.entity;
    if (['payment.captured', 'order.paid', 'payment.authorized'].includes(event) && payment?.order_id) {
      const { rows } = await query('select * from orders where razorpay_order_id = $1 and test = $2', [payment.order_id, testMode()]);
      const order = rows[0];
      if (order && !['paid','partially_refunded','refunded'].includes(order.status)) {
        if (order.amount_paise !== Number(payment.amount) || payment.currency !== 'INR') {
          await query('insert into audit_log (actor, action, target) values ($1,$2,$3)', ['Razorpay','Payment does not match order; investigate',order.number]);
        } else {
          const done = event === 'payment.authorized' ? await settlePayment(order, payment) : await markPaid(payment.order_id, payment);
          if (!done) throw new Error('Payment not settled');
        }
      }
    } else if (event === 'payment.failed' && payment?.order_id) {
      await markFailed(payment.order_id, payment.error_description || payment.error_reason || 'Payment failed');
    } else if (event === 'refund.processed') {
      const refund = body?.payload?.refund?.entity;
      if (refund?.payment_id) {
        const { rows } = await query('select id from orders where razorpay_payment_id = $1 and test = $2', [refund.payment_id, testMode()]);
        if (rows.length) {
          const canonical = await fetchPayment(refund.payment_id);
          if (canonical.id !== refund.payment_id || !Number.isSafeInteger(canonical.amount_refunded) || canonical.amount_refunded <= 0) throw new Error('Refund not reconciled yet');
          await markRefunded(canonical.id, canonical.amount_refunded);
        }
      }
    }
    await query('update payment_events set processed_at = now(), lease_until = null, lease_token = null where event_id = $1 and lease_token = $2', [eventId, lease]);
    await query("delete from payment_events where processed_at < now() - interval '30 days'").catch(() => {});
    return reply('ok');
  } catch (e) {
    console.error('Webhook failed', e?.message);
    await query('update payment_events set lease_until = null, lease_token = null where event_id = $1 and lease_token = $2 and processed_at is null', [eventId, lease]).catch(() => {});
    return reply('error', 500);
  }
}
