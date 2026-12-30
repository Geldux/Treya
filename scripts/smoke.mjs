// Starts the packed server (deploy/app.js) and checks that the main pages answer.
// Usage: node scripts/smoke.mjs   (DATABASE_URL optional; with it, the database is checked too)
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const port = 3100 + Math.floor(Math.random() * 500);
const base = `http://127.0.0.1:${port}`;
const env = { ...process.env, PORT: String(port), BIND_HOST: '127.0.0.1', UPLOAD_DIR: process.env.UPLOAD_DIR || mkdtempSync(join(tmpdir(), 'treya-up-')) };
// A photo as if uploaded in the admin, to check that uploads are served and resized.
mkdirSync(join(env.UPLOAD_DIR, 'treya-media'), { recursive: true });
copyFileSync('public/images/product-shampoo.webp', join(env.UPLOAD_DIR, 'treya-media', 'smoke-test.webp'));
const server = spawn('node', ['app.js'], { cwd: 'deploy', env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
server.stdout.on('data', (d) => { log += d; });
server.stderr.on('data', (d) => { log += d; });

const checks = [
  ['/', 200], ['/collections/all-products/', 200], ['/products/scalp-oil/', 200], ['/cart/', 200],
  ['/checkout/', 200], ['/contact/', 200], ['/pages/faq/', 200], ['/pages/about-us/', 200],
  ['/hair-test/', 200], ['/order-status/', 200], ['/admin/login/', [200, 307]], ['/robots.txt', 200],
  ['/sitemap.xml', 200], ['/api/health/', 200], ['/_next/image/?url=%2Fimages%2Fproduct-shampoo.webp&w=640&q=75', 200],
  ['/media/treya-media/smoke-test.webp', 200], ['/_next/image/?url=%2Fmedia%2Ftreya-media%2Fsmoke-test.webp&w=480&q=75', 200],
  ['/media/treya-media/missing.webp', 404], ['/media/..%2F..%2Fetc%2Fpasswd', 404], ['/no-such-page/', 404],
];

async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try { await fetch(`${base}/api/health/`); return; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  throw new Error(`Server did not start.\n${log}`);
}

let failed = 0;
try {
  await waitUp();
  for (const [path, want] of checks) {
    const t = Date.now();
    const r = await fetch(base + path, { redirect: 'manual' });
    const ok = [].concat(want).includes(r.status);
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.status} ${String(Date.now() - t).padStart(5)} ms  ${path}`);
  }
  const health = await (await fetch(`${base}/api/health/`)).json();
  if ((process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED) && health.db !== 'ok') { failed++; console.log('FAIL database not reachable', health); }
  const home = await (await fetch(`${base}/`)).text();
  if (!home.includes('href="/contact/"')) { failed++; console.log('FAIL footer has no contact link'); }
} finally {
  server.kill();
}
if (failed) { console.error(`\n${failed} check(s) failed.\n${log.slice(-4000)}`); process.exit(1); }
console.log('\nAll checks passed.');
