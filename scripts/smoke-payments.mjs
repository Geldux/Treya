// Synthetic gateway events against a disposable CI database and standalone server.
// Never point this test at production or the real Razorpay API.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import pg from 'pg';
if (!process.env.TEST_DATABASE_URL || !process.env.CI) throw new Error('CI database required');
const secret = 'treya_ci_webhook_only';
const base = 'http://127.0.0.1:3100';
const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
let cumulative = 0;
const mock = http.createServer((req, res) => {
  if (req.url === '/v1/payments/pay_TreyaSmoke1') {
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({id:'pay_TreyaSmoke1',order_id:'order_TreyaSmoke1',amount:44900,currency:'INR',status:cumulative===44900?'refunded':'captured',amount_refunded:cumulative}));
  } else { res.statusCode=404;res.end('{}'); }
});
await new Promise((resolve) => mock.listen(3101,'127.0.0.1',resolve));
const q = (sql,args) => pool.query(sql,args);
const payment = {id:'pay_TreyaSmoke1',order_id:'order_TreyaSmoke1',amount:44900,currency:'INR',status:'captured',method:'card'};
async function send(event, entity, id, badSignature = false) {
  const payload = event.startsWith('refund.') ? {refund:{entity}} : {payment:{entity}};
  const raw = JSON.stringify({event,payload});
  const signature = badSignature ? 'bad' : crypto.createHmac('sha256',secret).update(raw).digest('hex');
  return fetch(base+'/api/razorpay/webhook/', {method:'POST',headers:{'Content-Type':'application/json','x-razorpay-event-id':id,'x-razorpay-signature':signature},body:raw});
}
try {
  const stock = (await q("select data->>'stock' as stock from treya_site.products where slug='shampoo'")).rows[0]?.stock;
  await q(`insert into treya_site.orders(number,view_token,customer,items,subtotal,total,amount_paise,razorpay_order_id,test)
    values('TR999999999','fake_ci_token_never_public','{}','[{"slug":"shampoo","qty":1}]',449,449,44900,'order_TreyaSmoke1',true)`);
  const order = async () => (await q("select * from treya_site.orders where number='TR999999999'")).rows[0];
  assert.equal((await send('payment.captured',payment,'ci-invalid',true)).status,401);
  assert.equal((await order()).status,'pending');
  assert.equal((await send('payment.captured',{...payment,amount:1},'ci-mismatch')).status,200);
  assert.equal((await order()).status,'pending');
  await q("insert into treya_site.payment_events(event_id,event,lease_until,lease_token) values('ci-capture','payment.captured',now()+interval '2 minutes','deadworker')");
  assert.equal((await send('payment.captured',payment,'ci-capture')).status,503);
  await q("update treya_site.payment_events set lease_until=now()-interval '1 second' where event_id='ci-capture'");
  assert.equal((await send('payment.captured',payment,'ci-capture')).status,200);
  assert.equal(await (await send('payment.captured',payment,'ci-capture')).text(),'duplicate');
  const paid = await order();
  assert.equal(paid.status,'paid');
  assert.equal(paid.stock_taken,false);
  assert.match(paid.invoice_number,/^TEST\//);
  assert.equal((await q("select data->>'stock' as stock from treya_site.products where slug='shampoo'")).rows[0]?.stock,stock);
  const refund = {id:'rfnd_CI1',payment_id:payment.id,amount:10000};
  cumulative=10000;
  assert.equal((await send('refund.processed',refund,'ci-refund1')).status,200);
  assert.equal((await order()).refunded_paise,10000);
  assert.equal(await (await send('refund.processed',refund,'ci-refund1')).text(),'duplicate');
  cumulative=5000;
  assert.equal((await send('refund.processed',refund,'ci-refund-stale')).status,200);
  assert.equal((await order()).refunded_paise,10000);
  cumulative=44900;
  assert.equal((await send('refund.processed',{...refund,amount:34900},'ci-refund2')).status,200);
  assert.equal((await order()).refunded_paise,44900);
  assert.equal((await order()).status,'refunded');
  console.log('Synthetic signed payment, mismatch, lease recovery, replay, invoice, stock isolation and refund tests passed.');
} finally {
  await pool.end(); await new Promise(resolve=>mock.close(resolve));
}
