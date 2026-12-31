// End-to-end checks against the packed Node.js server (deploy/) and a local PostgreSQL:
// first owner setup, admin sign in, photo upload that survives a redeploy, a cash order with
// stock and invoice, and online payments with a stand-in Razorpay (signature checks, duplicate
// webhooks, partial and full refunds). Nothing here talks to the real Razorpay.
//
// Usage: E2E_DATABASE_URL=postgresql://user@127.0.0.1:5432/db node scripts/e2e.mjs
// The database must be on this machine (localhost or 127.0.0.1); its treya_site schema is
// wiped first. Never point this at the live database.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const { encodeReply } = require('next/dist/compiled/react-server-dom-webpack/client.node');
const pg = require('pg');

const DB = process.env.E2E_DATABASE_URL || '';
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(DB)) { console.error('Set E2E_DATABASE_URL to a local database.'); process.exit(1); }

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`); };

// ---- stand-in Razorpay ----
const KEY_ID = 'rzp_test_e2eLocal1';
const KEY_SECRET = 'e2e_local_secret_value';
const WEBHOOK_SECRET = 'e2e_local_webhook_secret';
const rz = { orders: new Map(), payments: new Map(), refunds: [] };
const mock = createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c;
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  const auth = Buffer.from(String(req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString();
  if (auth !== `${KEY_ID}:${KEY_SECRET}`) return send(401, { error: { description: 'bad key' } });
  const data = body ? JSON.parse(body) : {};
  if (req.method === 'POST' && req.url === '/v1/orders') {
    const o = { id: `order_${crypto.randomBytes(7).toString('hex')}`, amount: data.amount, currency: data.currency, receipt: data.receipt, status: 'created' };
    rz.orders.set(o.id, o); return send(200, o);
  }
  let m = req.url.match(/^\/v1\/payments\/([\w]+)$/);
  if (req.method === 'GET' && m) { const p = rz.payments.get(m[1]); return p ? send(200, p) : send(404, { error: { description: 'no payment' } }); }
  m = req.url.match(/^\/v1\/payments\/([\w]+)\/refund$/);
  if (req.method === 'POST' && m) {
    const p = rz.payments.get(m[1]);
    if (!p) return send(404, { error: { description: 'no payment' } });
    if (p.amount_refunded + data.amount > p.amount) return send(400, { error: { description: 'too much' } });
    p.amount_refunded += data.amount;
    const r = { id: `rfnd_${crypto.randomBytes(6).toString('hex')}`, amount: data.amount, payment_id: p.id, status: 'processed' };
    rz.refunds.push(r); return send(200, r);
  }
  send(404, { error: { description: 'unknown' } });
});
await new Promise((r) => mock.listen(0, '127.0.0.1', r));
const RZ_URL = `http://127.0.0.1:${mock.address().port}`;

// ---- database: start clean ----
const db = new pg.Client({ connectionString: DB });
await db.connect();
await db.query('drop schema if exists treya_site cascade');
const q = async (sql, args) => (await db.query(sql, args)).rows;

// ---- the server ----
const UPLOAD_DIR = mkdtempSync(join(tmpdir(), 'treya-e2e-up-'));
const SETUP_CODE = 'e2e-setup-code-0123456789';
const port = 3700 + Math.floor(Math.random() * 200);
const base = `http://127.0.0.1:${port}`;
const env = {
  ...process.env, PORT: String(port), BIND_HOST: '127.0.0.1', UPLOAD_DIR, DATABASE_URL_UNPOOLED: DB,
  ADMIN_SETUP_CODE: SETUP_CODE, RAZORPAY_KEY_ID: KEY_ID, RAZORPAY_KEY_SECRET: KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET: WEBHOOK_SECRET, RAZORPAY_API_URL: RZ_URL, TREYA_TEST_STOCK: '1',
};
let server; let log = '';
async function startServer() {
  server = spawn('node', ['app.js'], { cwd: 'deploy', env, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stdout.on('data', (d) => { log += d; });
  server.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`${base}/api/health/`); if (r.ok) return; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server did not start.\n${log}`);
}
async function stopServer() { server.kill(); await new Promise((r) => server.once('exit', r)); }

// ---- calling server actions the way the browser does ----
const manifest = () => JSON.parse(readFileSync('deploy/.next/server/server-reference-manifest.json', 'utf8')).node;
const ids = Object.fromEntries(Object.entries(manifest()).map(([id, e]) => [e.exportedName, id]));
let cookie = '';
let ipCounter = 10;
async function action(name, args, page = '/') {
  const body = await encodeReply(args);
  const headers = { 'Next-Action': ids[name], Accept: 'text/x-component', Origin: base, 'X-Forwarded-For': `10.0.0.${ipCounter++ % 250}` };
  if (typeof body === 'string') headers['Content-Type'] = 'text/plain;charset=UTF-8';
  if (cookie) headers.Cookie = cookie;
  const r = await fetch(base + page, { method: 'POST', headers, body, redirect: 'manual' });
  const set = r.headers.getSetCookie?.() || [];
  for (const c of set) { const kv = c.split(';')[0]; if (kv.includes('treya_admin')) cookie = kv.endsWith('=') ? '' : kv; }
  const text = await r.text();
  const redirect = r.headers.get('x-action-redirect') || '';
  let value;
  for (const line of text.split('\n')) {
    const m = line.match(/^1:(\{.*|\[.*)$/);
    if (m) { try { value = JSON.parse(m[1]); } catch { /* not json */ } }
  }
  return { status: r.status, value, redirect, text };
}
const form = (fields) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.set(k, v); return f; };

try {
  await startServer();

  // ---- admin: first owner, sign in, roles ----
  const email = 'owner@example.test';
  const password = 'Lantern-Quiet-Harbor-58';
  let r = await action('setupOwnerAction', [null, form({ code: 'wrong-code-1234567', name: 'Owner', email, password, tr_hp_9: '' })], '/admin/setup/');
  check('Setup refuses a wrong setup code', r.value?.error && !(await q('select 1 from treya_site.admins')).length, r.value?.error);
  r = await action('setupOwnerAction', [null, form({ code: SETUP_CODE, name: 'Owner', email, password, tr_hp_9: '' })], '/admin/setup/');
  const owners = await q("select role from treya_site.admins where email = $1", [email]);
  check('First owner account is created with the setup code', owners[0]?.role === 'owner', r.redirect || r.value?.error || `status ${r.status}`);
  r = await action('setupOwnerAction', [null, form({ code: SETUP_CODE, name: 'Second', email: 'x@example.test', password, tr_hp_9: '' })], '/admin/setup/');
  check('Setup closes once an owner exists', (await q('select count(*)::int as n from treya_site.admins'))[0].n === 1);

  cookie = '';
  r = await action('loginAction', [null, form({ email, password: 'wrong-password-1', tr_hp_9: '' })], '/admin/login/');
  check('Sign in refuses a wrong password', r.value?.error && !cookie, r.value?.error);
  r = await action('loginAction', [null, form({ email, password, tr_hp_9: '' })], '/admin/login/');
  check('Owner can sign in', Boolean(cookie) && r.redirect.includes('/admin'), r.redirect || r.value?.error);
  const adminPage = await fetch(`${base}/admin/`, { headers: { Cookie: cookie }, redirect: 'manual' });
  check('Signed-in owner sees the admin dashboard', adminPage.status === 200, `status ${adminPage.status}`);
  const anon = await fetch(`${base}/admin/`, { redirect: 'manual' });
  check('Admin is closed without signing in', anon.status >= 300 && anon.status < 400, `status ${anon.status}`);
    const saved = cookie; cookie = '';
  const anonCall = await action('listOrders', ['all', ''], '/admin/');
  cookie = saved;
  check('Admin actions refuse callers who are not signed in', !Array.isArray(anonCall.value), `status ${anonCall.status}`);

  // ---- photos: upload, serve, resize, survive a redeploy, delete ----
  const photo = readFileSync('public/images/product-shampoo.webp');
  r = await action('uploadMedia', [form({ file: new File([photo], 'photo.webp', { type: 'image/webp' }), name: 'e2e-photo', width: '800', height: '800' })], '/admin/media/');
  const url = r.value?.media?.url || '';
  check('Photo upload is saved on the server', url.startsWith('/media/treya-media/e2e-photo-'), url || r.value?.error);
  const fake = await action('uploadMedia', [form({ file: new File([Buffer.from('<?php echo 1; ?>')], 'x.webp', { type: 'image/webp' }), name: 'bad' })], '/admin/media/');
  check('Upload refuses a file that is not a photo', Boolean(fake.value?.error), fake.value?.error);
  const big = await action('uploadMedia', [form({ file: new File([Buffer.alloc(5 * 1024 * 1024, 1)], 'big.webp', { type: 'image/webp' }), name: 'big' })], '/admin/media/');
  check('Upload refuses a file over 4 MB', big.status >= 400 || Boolean(big.value?.error), big.value?.error || `status ${big.status}`);
  let got = await fetch(base + url);
  check('Uploaded photo is served', got.status === 200 && (await got.arrayBuffer()).byteLength === photo.length);
  got = await fetch(`${base}/_next/image/?url=${encodeURIComponent(url)}&w=480&q=75`, { headers: { Accept: 'image/webp,image/*' } });
  check('Uploaded photo is resized', got.status === 200 && (got.headers.get('content-type') || '').includes('image/webp'), `status ${got.status} ${got.headers.get('content-type')} ${got.status !== 200 ? (await got.text()).slice(0, 120) : ''}`);

  await stopServer();
  execFileSync('node', ['scripts/pack-node.mjs'], { stdio: 'ignore' });
  await startServer();
  got = await fetch(base + url);
  check('Uploaded photo is still there after a redeploy', got.status === 200);
  check('Admin stays signed in after a redeploy', (await fetch(`${base}/admin/`, { headers: { Cookie: cookie }, redirect: 'manual' })).status === 200);

  // ---- a cash on delivery order: stock and invoice ----
  await db.query("update treya_site.products set data = data || '{\"trackStock\": true, \"stock\": 5, \"inStock\": true}'::jsonb where slug = 'shampoo'");
  const customer = { name: 'Test Buyer', email: 'buyer@example.test', phone: '9000000002', address: '12 Test Street, Test Area', city: 'Delhi', state: 'Delhi', pincode: '110001' };
  r = await action('placeCodOrder', [{ items: [{ slug: 'shampoo', qty: 2 }], couponCode: '', customer, company_site: '' }], '/checkout/');
  const cod = (await q('select id, number, status, total, stock_taken, invoice_number from treya_site.orders where number = $1', [r.value?.number]))[0];
  check('Cash order is placed', cod?.status === 'cod', r.value?.error || cod?.number);
  const stockAfter = (await q("select (data->>'stock')::int as s from treya_site.products where slug = 'shampoo'"))[0].s;
  check('Cash order takes stock off the count', stockAfter === 3, `stock ${stockAfter}`);
  r = await action('placeCodOrder', [{ items: [{ slug: 'shampoo', qty: 9 }], couponCode: '', customer: { ...customer, phone: '9000000003' }, company_site: '' }], '/checkout/');
  check('Order larger than the stock is refused', Boolean(r.value?.error), r.value?.error);
  const priced = await action('placeCodOrder', [{ items: [{ slug: 'shampoo', qty: 1, price: 1 }], couponCode: '', customer: { ...customer, phone: '9000000004' }, company_site: '' }], '/checkout/');
  const pricedRow = (await q('select total, subtotal from treya_site.orders where number = $1', [priced.value?.number]))[0];
  const listPrice = (await q("select (data->>'price')::int as p from treya_site.products where slug = 'shampoo'"))[0].p;
  check('Price sent by the browser is ignored', pricedRow?.subtotal === listPrice, `subtotal ${pricedRow?.subtotal}, price ${listPrice}`);
  r = await action('updateOrder', [cod.id, { fulfilment: 'delivered', note: '' }], '/admin/orders/');
  const codDone = (await q('select status, invoice_number from treya_site.orders where id = $1', [cod.id]))[0];
  check('Delivered cash order is marked paid and gets an invoice number', codDone.status === 'paid' && Boolean(codDone.invoice_number), `${codDone.status} ${codDone.invoice_number || ''}`);

  // ---- online payment with a stand-in Razorpay ----
  r = await action('startCheckout', [{ items: [{ slug: 'shampoo', qty: 1 }], couponCode: '', customer: { ...customer, phone: '9000000005' }, company_site: '' }], '/checkout/');
  const rzOrder = r.value?.razorpayOrderId;
  const online = (await q('select id, number, status, amount_paise from treya_site.orders where razorpay_order_id = $1', [rzOrder]))[0];
  check('Online checkout creates a pending order and a Razorpay order', online?.status === 'pending' && rz.orders.get(rzOrder)?.amount === online.amount_paise, r.value?.error || online?.number);
  const payId = `pay_${crypto.randomBytes(7).toString('hex')}`;
  rz.payments.set(payId, { id: payId, order_id: rzOrder, amount: online.amount_paise, currency: 'INR', status: 'captured', method: 'upi', amount_refunded: 0 });
  r = await action('confirmPayment', [{ razorpay_order_id: rzOrder, razorpay_payment_id: payId, razorpay_signature: 'a'.repeat(64) }], '/checkout/');
  const stillPending = (await q('select status from treya_site.orders where id = $1', [online.id]))[0].status;
  check('A wrong payment signature is refused', Boolean(r.value?.error) && stillPending === 'pending', r.value?.error);
  const sig = crypto.createHmac('sha256', KEY_SECRET).update(`${rzOrder}|${payId}`).digest('hex');
  r = await action('confirmPayment', [{ razorpay_order_id: rzOrder, razorpay_payment_id: payId, razorpay_signature: sig }], '/checkout/');
  const paid = (await q('select status, invoice_number, stock_taken from treya_site.orders where id = $1', [online.id]))[0];
  check('A correct payment is confirmed on the server', paid.status === 'paid' && paid.stock_taken && Boolean(paid.invoice_number), `${paid.status} ${paid.invoice_number || ''}`);

  // Amount mismatch: Razorpay says less was paid than the order total.
  r = await action('startCheckout', [{ items: [{ slug: 'shampoo', qty: 1 }], couponCode: '', customer: { ...customer, phone: '9000000006' }, company_site: '' }], '/checkout/');
  const short = { rz: r.value?.razorpayOrderId };
  const shortPay = `pay_${crypto.randomBytes(7).toString('hex')}`;
  rz.payments.set(shortPay, { id: shortPay, order_id: short.rz, amount: 100, currency: 'INR', status: 'captured', method: 'upi', amount_refunded: 0 });
  await action('confirmPayment', [{ razorpay_order_id: short.rz, razorpay_payment_id: shortPay, razorpay_signature: crypto.createHmac('sha256', KEY_SECRET).update(`${short.rz}|${shortPay}`).digest('hex') }], '/checkout/');
  check('A payment for the wrong amount does not mark the order paid', (await q('select status from treya_site.orders where razorpay_order_id = $1', [short.rz]))[0].status !== 'paid');

  // Webhooks
  const hook = async (payload, eventId, secret = WEBHOOK_SECRET) => {
    const raw = JSON.stringify(payload);
    const s = crypto.createHmac('sha256', secret).update(raw).digest('hex');
    const res = await fetch(`${base}/api/razorpay/webhook/`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': s, 'x-razorpay-event-id': eventId }, body: raw });
    return { status: res.status, text: await res.text() };
  };
  r = await action('startCheckout', [{ items: [{ slug: 'shampoo', qty: 1 }], couponCode: '', customer: { ...customer, phone: '9000000007' }, company_site: '' }], '/checkout/');
  const hookOrder = r.value?.razorpayOrderId;
  const hookRow = (await q('select id, amount_paise from treya_site.orders where razorpay_order_id = $1', [hookOrder]))[0];
  const hookPay = `pay_${crypto.randomBytes(7).toString('hex')}`;
  const captured = { event: 'payment.captured', payload: { payment: { entity: { id: hookPay, order_id: hookOrder, amount: hookRow.amount_paise, currency: 'INR', status: 'captured', method: 'card' } } } };
  let h = await hook(captured, 'evt_bad1', 'not-the-secret');
  check('Webhook with a bad signature is refused', h.status === 401, `status ${h.status}`);
  h = await hook(captured, 'evt_e2e_1');
  const hookPaid = (await q('select status, stock_taken from treya_site.orders where id = $1', [hookRow.id]))[0];
  check('Webhook marks a captured payment as paid', h.status === 200 && hookPaid.status === 'paid', `${h.status} ${hookPaid.status}`);
  const stockBefore = (await q("select (data->>'stock')::int as s from treya_site.products where slug = 'shampoo'"))[0].s;
  h = await hook(captured, 'evt_e2e_1');
  check('The same webhook event twice is handled once', h.text === 'duplicate', h.text);
  h = await hook(captured, 'evt_e2e_2');
  const stockAgain = (await q("select (data->>'stock')::int as s from treya_site.products where slug = 'shampoo'"))[0].s;
  check('A repeated payment event does not take stock twice', h.status === 200 && stockAgain === stockBefore, `stock ${stockBefore} then ${stockAgain}`);
  const paidRows = await q('select count(*)::int as n from treya_site.orders where razorpay_payment_id = $1', [hookPay]);
  check('One payment is recorded on one order only', paidRows[0].n === 1);

  // Refunds (owner only), partial then full
  rz.payments.set(hookPay, { id: hookPay, order_id: hookOrder, amount: hookRow.amount_paise, currency: 'INR', status: 'captured', method: 'card', amount_refunded: 0 });
  const half = Math.floor(hookRow.amount_paise / 200);
  r = await action('refundOrder', [hookRow.id, half, 'Part refund test'], '/admin/orders/');
  let ref = (await q('select status, refunded_paise from treya_site.orders where id = $1', [hookRow.id]))[0];
  check('Partial refund', r.value?.ok && ref.status === 'partially_refunded' && ref.refunded_paise === half * 100, `${ref.status} ${ref.refunded_paise}`);
  r = await action('refundOrder', [hookRow.id, hookRow.amount_paise, 'Too much'], '/admin/orders/');
  check('Refund larger than what is left is refused', Boolean(r.value?.error), r.value?.error);
  const left = (hookRow.amount_paise - half * 100) / 100;
  r = await action('refundOrder', [hookRow.id, left, 'Rest'], '/admin/orders/');
  ref = (await q('select status, refunded_paise from treya_site.orders where id = $1', [hookRow.id]))[0];
  check('Full refund of the rest', ref.status === 'refunded' && ref.refunded_paise === hookRow.amount_paise, `${ref.status} ${ref.refunded_paise}`);
  const audit = await q("select count(*)::int as n from treya_site.audit_log where action = 'Refunded order'");
  check('Refunds are in the activity log', audit[0].n === 2, `${audit[0].n} entries`);

  // A paid order to try refunds and stock on.
  const paidOrder = async (phone, qty = 1) => {
    const x = await action('startCheckout', [{ items: [{ slug: 'shampoo', qty }], couponCode: '', customer: { ...customer, phone }, company_site: '' }], '/checkout/');
    const rzId = x.value?.razorpayOrderId;
    const row = (await q('select id, amount_paise from treya_site.orders where razorpay_order_id = $1', [rzId]))[0];
    const pid = `pay_${crypto.randomBytes(7).toString('hex')}`;
    rz.payments.set(pid, { id: pid, order_id: rzId, amount: row.amount_paise, currency: 'INR', status: 'captured', method: 'upi', amount_refunded: 0 });
    const event = { event: 'payment.captured', payload: { payment: { entity: rz.payments.get(pid) } } };
    return { ...row, rz: rzId, pid, event };
  };
  const row = async (id) => (await q('select status, refunded_paise, stock_taken, inventory_review from treya_site.orders where id = $1', [id]))[0];
  const stockNow = async () => (await q("select (data->>'stock')::int as s from treya_site.products where slug = 'shampoo'"))[0].s;
  await db.query("update treya_site.products set data = data || '{\"trackStock\": true, \"stock\": 10, \"inStock\": true}'::jsonb where slug = 'shampoo'");

  const a = await paidOrder('9000000008');
  await hook(a.event, 'evt_a_paid');
  rz.payments.get(a.pid).amount_refunded = 10000; // refunded in the Razorpay dashboard, notice not yet received
  let sent = rz.refunds.length;
  r = await action('refundOrder', [a.id, 100, 'Again'], '/admin/orders/');
  let now = await row(a.id);
  check('A refund already made at Razorpay is not sent again', Boolean(r.value?.error) && rz.refunds.length === sent && now.refunded_paise === 10000 && now.status === 'partially_refunded', `${r.value?.error} ${now.refunded_paise}`);
  const toShip = await action('listOrders', ['to-ship', ''], '/admin/orders/');
  check('Test orders do not appear in real packing lists', Array.isArray(toShip.value) && !toShip.value.some((o) => o.id === a.id));
  sent = rz.refunds.length;
  const twice = await Promise.all([1, 2].map(() => action('refundOrder', [a.id, 50, 'Double click'], '/admin/orders/')));
  now = await row(a.id);
  check('Two refunds at the same moment send one', rz.refunds.length === sent + 1 && twice.filter((x) => x.value?.ok).length === 1 && now.refunded_paise === 15000, `${rz.refunds.length - sent} sent, ${now.refunded_paise}`);
  const notice = (total) => ({ event: 'refund.processed', payload: { refund: { entity: { id: 'rfnd_x', payment_id: a.pid, amount: 5000 } }, payment: { entity: { ...rz.payments.get(a.pid), amount_refunded: total } } } });
  await hook(notice(15000), 'evt_a_ref2');
  await hook(notice(10000), 'evt_a_ref1');
  now = await row(a.id);
  check('Late refund notices neither add twice nor lower the total', now.refunded_paise === 15000, `${now.refunded_paise}`);
  r = await action('refundOrder', [a.id, 10, 'After'], '/admin/orders/');
  check('The next refund still works', r.value?.ok && (await row(a.id)).refunded_paise === 16000, r.value?.error);

  // A webhook held by a server that stopped half way.
  const b = await paidOrder('9000000009');
  await db.query("insert into treya_site.payment_events (event_id, event, lease_until) values ('evt_b', 'payment.captured', now() + interval '2 minutes')");
  h = await hook(b.event, 'evt_b');
  check('An event still being worked on is asked for again later', h.status === 503 && (await row(b.id)).status === 'pending', `${h.status}`);
  await db.query("update treya_site.payment_events set lease_until = now() - interval '1 second' where event_id = 'evt_b'");
  h = await hook(b.event, 'evt_b');
  check('An event left unfinished is done on the retry', h.status === 200 && (await row(b.id)).status === 'paid', `${h.status}`);
  h = await hook(b.event, 'evt_b');
  check('A finished event is not done again', h.text === 'duplicate', h.text);
  await db.query("insert into treya_site.payment_events (event_id, event) values ('evt_old', 'payment.captured')");
  h = await hook(b.event, 'evt_old');
  check('Events saved before this change stay done', h.text === 'duplicate', h.text);

  // Two people pay for the last one.
  const c1 = await paidOrder('9000000010');
  const c2 = await paidOrder('9000000011');
  await db.query("update treya_site.products set data = data || '{\"stock\": 1}'::jsonb where slug = 'shampoo'");
  await hook(c1.event, 'evt_c1');
  await hook(c2.event, 'evt_c2');
  const first = await row(c1.id); const second = await row(c2.id);
  check('A paid order with no stock left is kept and marked', first.status === 'paid' && !first.inventory_review && second.status === 'paid' && second.inventory_review && (await stockNow()) === 0);
  await action('updateOrder', [c2.id, { fulfilment: 'cancelled', note: '' }], '/admin/orders/');
  check('Cancelling a short order does not invent stock', (await stockNow()) === 0 && !(await row(c2.id)).inventory_review, `stock ${await stockNow()}`);
  await action('updateOrder', [c1.id, { fulfilment: 'cancelled', note: '' }], '/admin/orders/');
  check('Cancelling a filled order returns its stock', (await stockNow()) === 1, `stock ${await stockNow()}`);

  // Editors can't refund
  await db.query("insert into treya_site.admins (email, name, role, password_hash) select 'editor@example.test', 'Editor', 'editor', password_hash from treya_site.admins where email = $1", [email]);
  const ownerCookie = cookie; cookie = '';
  await action('loginAction', [null, form({ email: 'editor@example.test', password, tr_hp_9: '' })], '/admin/login/');
  r = await action('refundOrder', [online.id, 1, 'Editor try'], '/admin/orders/');
  const onlineAfter = (await q('select refunded_paise from treya_site.orders where id = $1', [online.id]))[0];
  check('Editors cannot make refunds', onlineAfter.refunded_paise === 0, r.value?.error || `status ${r.status}`);
  cookie = ownerCookie;

  // Many shoppers at once for the last few items: nobody may buy stock that is not there.
  await db.query("update treya_site.products set data = data || '{\"trackStock\": true, \"stock\": 5, \"inStock\": true}'::jsonb where slug = 'conditioner'");
  const rush = await Promise.all(Array.from({ length: 20 }, (_, i) => action('placeCodOrder', [{ items: [{ slug: 'conditioner', qty: 1 }], couponCode: '', customer: { ...customer, phone: `91000000${String(i).padStart(2, '0')}` }, company_site: '' }], '/checkout/')));
  const won = rush.filter((x) => x.value?.ok).length;
  const rushLeft = (await q("select (data->>'stock')::int as s from treya_site.products where slug = 'conditioner'"))[0].s;
  check('20 shoppers at once for 5 items: exactly 5 orders go through', won === 5 && rushLeft === 0, `${won} orders, stock ${rushLeft}`);

  // The normal test gateway configuration must never reserve live stock or create real COD orders.
  await stopServer();
  env.TREYA_TEST_STOCK = '0';
  await startServer();
  await db.query("update treya_site.products set data = data || '{\"stock\": 5}'::jsonb where slug = 'shampoo'");
  const isolated = await paidOrder('9000000051');
  await hook(isolated.event, 'evt_isolated');
  check('Test payment preserves real stock', (await row(isolated.id)).status === 'paid' && !(await row(isolated.id)).stock_taken && (await stockNow()) === 5);
  r = await action('placeCodOrder', [{ items: [{ slug: 'shampoo', qty: 1 }], couponCode: '', customer: { ...customer, phone: '9000000052' }, company_site: '' }], '/checkout/');
  const testCod = (await q('select test, stock_taken from treya_site.orders where number = $1', [r.value?.number]))[0];
  check('Test COD is marked test and preserves stock', testCod?.test && !testCod.stock_taken && (await stockNow()) === 5);

  // Delete the uploaded photo
  const mediaId = (await q('select id from treya_site.media where url = $1', [url]))[0]?.id;
  r = await action('deleteMedia', [mediaId, true], '/admin/media/');
  got = await fetch(base + url);
  check('Deleting a photo removes the file', r.value?.ok && got.status === 404, `status ${got.status}`);
  // Logs: the server's own output must not hold anyone's details.
  const { scrub } = await import('../lib/server/log.js');
  const sample = scrub('Key (email)=(a.b@example.com) already exists; call +91 98765 43210 or 9876543210, pin 110001, postgresql://u:p@h/db, password=hunter2');
  check('Log cleaning hides emails, phone numbers, long numbers, addresses and passwords', !/example\.com|98765|43210|110001|hunter2|postgresql:/.test(sample), sample);
  const leaks = [customer.email, customer.phone, email, password, SETUP_CODE, KEY_SECRET, WEBHOOK_SECRET, customer.address].filter((v) => log.includes(v));
  check('Server log holds no customer, staff or secret values', leaks.length === 0, leaks.length ? `found ${leaks.length}` : `${log.split('\n').length} log lines checked`);
} catch (e) {
  check('Test run finished without errors', false, `${e.message}\n${log.slice(-3000)}`);
} finally {
  if (server && server.exitCode === null) await stopServer();
  mock.close();
  await db.end();
  rmSync(UPLOAD_DIR, { recursive: true, force: true });
}

if (process.env.E2E_LOG) writeFileSync(process.env.E2E_LOG, log);
const failed = results.filter((r) => !r.ok);
const report = [`# End-to-end check results`, '', `Run: ${new Date().toISOString()}`, '', '| Check | Result |', '| --- | --- |',
  ...results.map((r) => `| ${r.name} | ${r.ok ? 'pass' : `FAIL ${r.detail.split('\n')[0]}`} |`), ''].join('\n');
if (process.env.E2E_REPORT) { mkdirSync('docs/evidence', { recursive: true }); writeFileSync(process.env.E2E_REPORT, report); }
console.log(`\n${results.length - failed.length} of ${results.length} checks passed.`);
if (failed.length) process.exit(1);
