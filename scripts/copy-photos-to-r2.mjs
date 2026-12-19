// Copies photos uploaded to Vercel Blob into the Cloudflare R2 photo bucket and points the
// site at the new copies. Nothing is deleted: the Blob copies stay where they are.
//
// Dry run (lists what would be copied, changes nothing):
//   DATABASE_URL=... NEXT_PUBLIC_MEDIA_URL=https://media.example.in node scripts/copy-photos-to-r2.mjs
// Copy and update the site (needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID for wrangler):
//   ... node scripts/copy-photos-to-r2.mjs --apply
//
// Safe to run again: photos already copied are skipped.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';

const APPLY = process.argv.includes('--apply');
const BUCKET = process.env.R2_MEDIA_BUCKET || 'treya-media';
const MEDIA = (process.env.NEXT_PUBLIC_MEDIA_URL || '').replace(/\/+$/, '');
const DB = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '';
const BLOB = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/([\w./%-]+)$/i;

if (!DB || !MEDIA) {
  console.error('Set DATABASE_URL and NEXT_PUBLIC_MEDIA_URL first.');
  process.exit(1);
}

const client = new pg.Client({ connectionString: DB, ssl: { rejectUnauthorized: true }, options: '-c search_path=treya_site,public' });
await client.connect();
const { rows } = await client.query('select id, url, pathname from media order by created_at');
const todo = rows.filter((r) => BLOB.test(r.url));
console.log(`${rows.length} photos in the library, ${todo.length} still on Vercel Blob.`);

const dir = mkdtempSync(join(tmpdir(), 'treya-photos-'));
let done = 0;
try {
  for (const r of todo) {
    const key = decodeURIComponent(r.url.match(BLOB)[1]);
    const next = `${MEDIA}/${key}`;
    console.log(`${APPLY ? 'Copying' : 'Would copy'} ${r.url} -> ${next}`);
    if (!APPLY) continue;
    const res = await fetch(r.url);
    if (!res.ok) { console.error(`  Could not download (${res.status}), skipped.`); continue; }
    const file = join(dir, 'photo');
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    execFileSync('npx', ['wrangler', 'r2', 'object', 'put', `${BUCKET}/${key}`, '--file', file, '--remote',
      '--content-type', res.headers.get('content-type') || 'image/webp',
      '--cache-control', 'public, max-age=31536000, immutable'], { stdio: 'inherit' });
    // Point the library, the website text and the products at the new address, in one go.
    await client.query('begin');
    try {
      await client.query('update media set url = $2, pathname = $3 where id = $1', [r.id, next, key]);
      await client.query('update site_content set draft = replace(draft::text, $1, $2)::jsonb, published = replace(published::text, $1, $2)::jsonb where draft::text like $3 or published::text like $3', [r.url, next, `%${r.url}%`]);
      await client.query('update products set data = replace(data::text, $1, $2)::jsonb where data::text like $3', [r.url, next, `%${r.url}%`]);
      await client.query('commit');
      done++;
    } catch (e) {
      await client.query('rollback');
      throw e;
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
  await client.end();
}
console.log(APPLY ? `Copied ${done} of ${todo.length}. Publish any page once in the admin to refresh saved pages.` : 'Dry run only. Add --apply to copy.');
