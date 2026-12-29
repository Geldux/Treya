// Checks that a backup can really be put back: backs up the local test database left by
// scripts/e2e.mjs, restores it into a second, empty local database, compares every table,
// the order numbers and the photos, then starts the site on the restored copy and signs in.
//
// Usage: E2E_DATABASE_URL=postgresql://user@127.0.0.1:5432/db node scripts/backup-check.mjs
// Local databases only. It creates and drops a database named <db>_restore_check.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync, mkdirSync, statSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pg = require('pg');
const { encodeReply } = require('next/dist/compiled/react-server-dom-webpack/client.node');

const SRC = process.env.E2E_DATABASE_URL || '';
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(SRC)) { console.error('Set E2E_DATABASE_URL to a local database.'); process.exit(1); }
const u = new URL(SRC);
const restoreName = `${u.pathname.slice(1)}_restore_check`;
const DST = Object.assign(new URL(SRC), { pathname: `/${restoreName}` }).toString();

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`); };
const run = (script, env, args = []) => spawnSync('node', [script, ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });

const tmp = mkdtempSync(join(tmpdir(), 'treya-backup-check-'));
const upload = join(tmp, 'uploads'); const backups = join(tmp, 'backups'); const restoredUploads = join(tmp, 'restored-uploads');
mkdirSync(join(upload, 'treya-media'), { recursive: true });
copyFileSync('public/images/product-shampoo.webp', join(upload, 'treya-media', 'check-photo-1.webp'));
copyFileSync('public/images/product-shampoo.webp', join(upload, 'treya-media', 'check-photo-2.webp'));

const admin = new pg.Client({ connectionString: Object.assign(new URL(SRC), { pathname: '/postgres' }).toString() });
await admin.connect();
await admin.query(`drop database if exists "${restoreName}"`);
await admin.query(`create database "${restoreName}"`);

const fingerprint = async (url) => {
  const c = new pg.Client({ connectionString: url }); await c.connect();
  const out = {};
  const { rows } = await c.query("select table_name from information_schema.tables where table_schema = 'treya_site' and table_type = 'BASE TABLE' and table_name not in ('sessions', 'login_attempts') order by 1");
  for (const { table_name: t } of rows) {
    const r = await c.query(`select count(*)::int as n, md5(coalesce(string_agg(x::text, '|' order by x::text), '')) as h from treya_site."${t}" x`);
    out[t] = `${r.rows[0].n}:${r.rows[0].h}`;
  }
  out.order_number_seq = (await c.query('select last_value::text from treya_site.order_number_seq')).rows[0].last_value;
  await c.end();
  return out;
};

let server;
try {
  const before = await fingerprint(SRC);
  check('Test database has orders to back up', Number(before.orders.split(':')[0]) > 0, `orders ${before.orders.split(':')[0]}`);

  let r = run('scripts/backup.mjs', { DATABASE_URL_UNPOOLED: SRC, UPLOAD_DIR: upload, BACKUP_DIR: backups });
  check('Backup runs', r.status === 0, (r.stdout || r.stderr).trim());
  r = run('scripts/backup.mjs', { DATABASE_URL_UNPOOLED: SRC, UPLOAD_DIR: upload, BACKUP_DIR: backups });
  const list = readdirSync(backups).filter((d) => d.startsWith('treya-')).sort();
  const second = join(backups, list[list.length - 1]);
  check('Second backup links unchanged photos instead of copying them', r.status === 0 && /2 photos \(2 unchanged\)/.test(r.stdout), r.stdout.trim());
  check('Backup files can be read only by their owner', (statSync(join(second, 'database.json.gz')).mode & 0o077) === 0);
  r = run('scripts/backup.mjs', { DATABASE_URL_UNPOOLED: SRC, UPLOAD_DIR: upload, BACKUP_DIR: backups, BACKUP_KEEP: '2' });
  const kept = readdirSync(backups).filter((d) => d.startsWith('treya-'));
  check('Old backups are removed past BACKUP_KEEP', r.status === 0 && kept.length === 2 && !kept.includes(list[0]), `${kept.length} kept`);
  r = run('scripts/backup.mjs', { DATABASE_URL_UNPOOLED: SRC, UPLOAD_DIR: upload, BACKUP_DIR: join(upload, 'inside') });
  check('Backup refuses a folder inside the public photo folder', r.status !== 0);

  // An empty database first gets Treya's tables by starting the site once.
  const port = 3950 + Math.floor(Math.random() * 40);
  const base = `http://127.0.0.1:${port}`;
  const start = async () => {
    server = spawn('node', ['app.js'], { cwd: 'deploy', env: { ...process.env, PORT: String(port), BIND_HOST: '127.0.0.1', DATABASE_URL_UNPOOLED: DST, UPLOAD_DIR: restoredUploads }, stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { try { const h = await fetch(`${base}/api/health/`); if (h.ok) return (await h.json()).db; } catch { /* starting */ } await new Promise((res) => setTimeout(res, 500)); }
    throw new Error('server did not start');
  };
  const stop = async () => { server.kill(); await new Promise((res) => server.once('exit', res)); server = null; };
  check('Site creates its tables in the empty database', (await start()) === 'ok');
  await stop();

  r = run('scripts/restore.mjs', { DATABASE_URL_UNPOOLED: DST, UPLOAD_DIR: restoredUploads }, [second]);
  check('Restore into the empty database', r.status === 0, (r.stdout || r.stderr).trim());
  r = run('scripts/restore.mjs', { DATABASE_URL_UNPOOLED: DST, UPLOAD_DIR: restoredUploads }, [second]);
  check('Restore refuses to overwrite orders without --replace', r.status !== 0 && /Nothing was changed/.test(r.stderr), r.stderr.trim());
  r = run('scripts/restore.mjs', { DATABASE_URL_UNPOOLED: DST, UPLOAD_DIR: restoredUploads }, [second, '--replace']);
  check('Restore with --replace', r.status === 0, (r.stdout || r.stderr).trim());

  const after = await fingerprint(DST);
  const diff = Object.keys(before).filter((k) => before[k] !== after[k]);
  check('Every table matches the original row for row', diff.length === 0, diff.length ? `different: ${diff.join(', ')}` : `${Object.keys(before).length - 1} tables`);
  const photosBack = readdirSync(join(restoredUploads, 'treya-media'));
  check('Photos are back', photosBack.length === 2 && readFileSync(join(restoredUploads, 'treya-media', 'check-photo-1.webp')).equals(readFileSync('public/images/product-shampoo.webp')));

  const damaged = join(tmp, 'damaged'); mkdirSync(damaged);
  copyFileSync(join(second, 'manifest.json'), join(damaged, 'manifest.json'));
  const gz = readFileSync(join(second, 'database.json.gz')); gz[gz.length - 10] ^= 0xff;
  writeFileSync(join(damaged, 'database.json.gz'), gz);
  r = run('scripts/restore.mjs', { DATABASE_URL_UNPOOLED: DST, UPLOAD_DIR: restoredUploads }, [damaged, '--replace']);
  check('A damaged backup is refused before anything changes', r.status !== 0 && /damaged/.test(r.stderr));

  // The restored shop works: owner signs in, a photo is served and new orders carry on numbering.
  await start();
  const ids = Object.fromEntries(Object.entries(JSON.parse(readFileSync('deploy/.next/server/server-reference-manifest.json', 'utf8')).node).map(([id, e]) => [e.exportedName, id]));
  const call = async (name, args, page, cookie = '') => {
    const body = await encodeReply(args);
    const headers = { 'Next-Action': ids[name], Accept: 'text/x-component', Origin: base, 'X-Forwarded-For': '10.1.1.1' };
    if (typeof body === 'string') headers['Content-Type'] = 'text/plain;charset=UTF-8';
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + page, { method: 'POST', headers, body, redirect: 'manual' });
    const set = (res.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).find((c) => c.includes('treya_admin') && !c.endsWith('=')) || '';
    const text = await res.text();
    const line = text.split('\n').find((l) => /^1:\{/.test(l));
    return { cookie: set, value: line ? JSON.parse(line.slice(2)) : undefined };
  };
  const f = new FormData(); f.set('email', 'owner@example.test'); f.set('password', 'Lantern-Quiet-Harbor-58'); f.set('tr_hp_9', '');
  const login = await call('loginAction', [null, f], '/admin/login/');
  check('Owner can sign in on the restored copy', Boolean(login.cookie));
  check('Restored photo is served', (await fetch(`${base}/media/treya-media/check-photo-2.webp`)).status === 200);
  const maxBefore = Number(before.order_number_seq);
  const o = await call('placeCodOrder', [{ items: [{ slug: 'scalp-oil', qty: 1 }], couponCode: '', customer: { name: 'After Restore', email: '', phone: '9000000099', address: '1 Restore Road, Test Area', city: 'Delhi', state: 'Delhi', pincode: '110001' }, company_site: '' }], '/checkout/');
  check('New orders continue the order numbers', o.value?.number === `TR${maxBefore + 1}`, o.value?.number || o.value?.error);
  await stop();
} catch (e) {
  check('Backup check finished without errors', false, e.message);
} finally {
  if (server) await new Promise((res) => { server.once('exit', res); server.kill(); });
  await admin.query(`drop database if exists "${restoreName}"`).catch(() => {});
  await admin.end();
  rmSync(tmp, { recursive: true, force: true });
}

const failed = results.filter((x) => !x.ok);
if (process.env.BACKUP_REPORT) {
  writeFileSync(process.env.BACKUP_REPORT, ['# Backup and restore check results', '', `Run: ${new Date().toISOString()}`, '', '| Check | Result |', '| --- | --- |',
    ...results.map((x) => `| ${x.name} | ${x.ok ? 'pass' : 'FAIL'} |`), ''].join('\n'));
}
console.log(`\n${results.length - failed.length} of ${results.length} checks passed.`);
if (failed.length) process.exit(1);
