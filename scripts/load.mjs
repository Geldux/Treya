// Load test against a copy of the site running on this machine only. Never point it at the
// live site or a host: that is an attack as far as the host can tell, and breaks their terms.
//
//   npm install --no-save autocannon
//   E2E_DATABASE_URL=postgresql://user@127.0.0.1:5432/db node scripts/load.mjs
//
// Starts deploy/app.js on a local database and, for 25, 50 and 100 visitors at once, loads
// a mix of shop pages and photos for 30 seconds each. Prints the speed and the server's memory.
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const autocannon = require(process.env.AUTOCANNON || 'autocannon');
const DB = process.env.E2E_DATABASE_URL || '';
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(DB)) { console.error('Set E2E_DATABASE_URL to a local database.'); process.exit(1); }
const SECONDS = Number(process.env.LOAD_SECONDS) || 30;
const port = 4100 + Math.floor(Math.random() * 100);
const base = `http://127.0.0.1:${port}`;
const server = spawn('node', ['app.js'], { cwd: 'deploy', env: { ...process.env, PORT: String(port), BIND_HOST: '127.0.0.1', DATABASE_URL_UNPOOLED: DB, UPLOAD_DIR: os.tmpdir() }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(`${base}/api/health/`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 500)); }

const paths = ['/', '/collections/all-products/', '/products/shampoo/', '/products/scalp-oil/', '/blogs/all/', '/contact/', '/_next/image/?url=%2Fimages%2Fproduct-shampoo.webp&w=640&q=75'];
for (const p of paths) await fetch(base + p); // warm up: first visits build the page caches
const rss = () => { try { return Math.round(Number(execFileSync('ps', ['-o', 'rss=', '-p', String(server.pid)]).toString().trim()) / 1024); } catch { return 0; } };

const rows = [];
for (const connections of [25, 50, 100]) {
  let peak = rss();
  const t = setInterval(() => { peak = Math.max(peak, rss()); }, 500);
  const r = await autocannon({
    url: base, connections, duration: SECONDS, timeout: 20,
    requests: paths.map((path) => ({ method: 'GET', path, headers: { Accept: 'text/html,image/webp,*/*' } })),
  });
  clearInterval(t);
  const ok = r['2xx']; const bad = r.non2xx + r.errors + r.timeouts;
  rows.push({ connections, rps: Math.round(r.requests.average), p50: r.latency.p50, p97_5: r.latency.p97_5, p99: r.latency.p99, max: r.latency.max, ok, bad, mb: peak });
  console.log(`${connections} at once: ${Math.round(r.requests.average)} requests a second, half answered within ${r.latency.p50} ms, 99% within ${r.latency.p99} ms, ${bad} failed of ${ok + bad}, server memory up to ${peak} MB`);
}
server.kill();

const cpu = os.cpus()[0]?.model || 'unknown CPU';
const report = ['# Local load test', '', `Run: ${new Date().toISOString()}. Machine: ${os.cpus().length} CPU cores (${cpu}), ${Math.round(os.totalmem() / 2 ** 30)} GB memory, Node.js ${process.version}.`,
  `The server and the load tool ran on the same machine, ${SECONDS} seconds per step, with the site's own pages and a resized photo in turn.`,
  'These are numbers for this test machine, not for any host.', '',
  '| Visitors at once | Requests a second | Half answered within | 99% answered within | Slowest | Failed | Server memory peak |', '| --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map((r) => `| ${r.connections} | ${r.rps} | ${r.p50} ms | ${r.p99} ms | ${r.max} ms | ${r.bad} of ${r.ok + r.bad} | ${r.mb} MB |`), ''].join('\n');
if (process.env.LOAD_REPORT) writeFileSync(process.env.LOAD_REPORT, report);
console.log(report);
