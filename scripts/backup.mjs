// Makes a backup of the shop: every table in the treya_site schema (products, pages,
// orders, customers' delivery details, invoices, staff accounts, activity log) and the
// uploaded photos. Needs only Node.js, no pg_dump.
//
//   node --env-file=/path/to/backup.env tools/backup.mjs
//
// backup.env holds DATABASE_URL_UNPOOLED, UPLOAD_DIR and BACKUP_DIR. Keep BACKUP_DIR
// outside the website folder and outside any public folder: backups hold customer details.
// BACKUP_KEEP says how many backups to keep (default 14). Photos that an earlier backup
// already has are linked, not copied again, so daily backups stay small.
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync, readdirSync, existsSync, statSync, linkSync, copyFileSync, rmSync, renameSync, chmodSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { connect, SCHEMA, SKIP } from './db-connect.mjs';

const BACKUP_DIR = resolve(process.env.BACKUP_DIR || '');
const UPLOAD_DIR = process.env.UPLOAD_DIR ? resolve(process.env.UPLOAD_DIR) : '';
const KEEP = Math.max(1, Number(process.env.BACKUP_KEEP) || 14);
if (!process.env.BACKUP_DIR) { console.error('Set BACKUP_DIR to a folder outside the website.'); process.exit(1); }
if (UPLOAD_DIR && (BACKUP_DIR === UPLOAD_DIR || BACKUP_DIR.startsWith(`${UPLOAD_DIR}/`))) { console.error('BACKUP_DIR must not be inside UPLOAD_DIR, which the site serves.'); process.exit(1); }

mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o700 });
// Names sort by time. Two runs in the same second wait for the next one.
let name;
for (;;) {
  name = `treya-${new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-')}`;
  if (!existsSync(join(BACKUP_DIR, name))) break;
  await new Promise((r) => setTimeout(r, 250));
}
const work = join(BACKUP_DIR, `.${name}.partial`);
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { mode: 0o700 });

const client = await connect();
let tables;
let sequences;
try {
  // One snapshot for every table, so an order and its stock change are always saved together.
  await client.query('begin isolation level repeatable read read only');
  const { rows } = await client.query(
    "select table_name from information_schema.tables where table_schema = $1 and table_type = 'BASE TABLE' order by table_name", [SCHEMA]);
  tables = {};
  for (const { table_name: t } of rows) {
    if (SKIP.has(t)) continue;
    const data = await client.query(`select coalesce(json_agg(x), '[]'::json) as rows from ${SCHEMA}."${t}" x`);
    tables[t] = data.rows[0].rows;
  }
  const seq = await client.query(
    "select sequence_name from information_schema.sequences where sequence_schema = $1", [SCHEMA]);
  sequences = {};
  for (const { sequence_name: s } of seq.rows) {
    const v = await client.query(`select last_value, is_called from ${SCHEMA}."${s}"`);
    sequences[s] = { last: String(v.rows[0].last_value), called: v.rows[0].is_called };
  }
  await client.query('commit');
} finally {
  await client.end();
}

const db = gzipSync(Buffer.from(JSON.stringify({ format: 1, schema: SCHEMA, made: new Date().toISOString(), tables, sequences })));
writeFileSync(join(work, 'database.json.gz'), db, { mode: 0o600 });

// Photos: names never change once uploaded, so the newest earlier backup's copy can be linked.
const earlier = existsSync(BACKUP_DIR) ? readdirSync(BACKUP_DIR).filter((d) => /^treya-\d{8}-\d{6}$/.test(d)).sort() : [];
const prevPhotos = earlier.length ? join(BACKUP_DIR, earlier[earlier.length - 1], 'photos') : '';
let photos = 0; let linked = 0; let photoBytes = 0;
const src = UPLOAD_DIR ? join(UPLOAD_DIR, 'treya-media') : '';
if (src && existsSync(src)) {
  mkdirSync(join(work, 'photos'), { mode: 0o700 });
  for (const f of readdirSync(src)) {
    if (!/^[\w-]+\.(webp|jpg|png)$/.test(f)) continue;
    const from = join(src, f); const to = join(work, 'photos', f);
    const size = statSync(from).size;
    const old = prevPhotos && join(prevPhotos, f);
    if (old && existsSync(old) && statSync(old).size === size) {
      try { linkSync(old, to); linked++; } catch { copyFileSync(from, to); }
    } else copyFileSync(from, to);
    photos++; photoBytes += size;
  }
}

const counts = Object.fromEntries(Object.entries(tables).map(([t, r]) => [t, r.length]));
const manifest = { name, made: new Date().toISOString(), counts, photos, photoBytes, databaseSha256: createHash('sha256').update(db).digest('hex') };
writeFileSync(join(work, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
renameSync(work, join(BACKUP_DIR, name));
chmodSync(join(BACKUP_DIR, name), 0o700);

// Keep the newest BACKUP_KEEP backups.
const all = readdirSync(BACKUP_DIR).filter((d) => /^treya-\d{8}-\d{6}$/.test(d)).sort();
for (const old of all.slice(0, Math.max(0, all.length - KEEP))) rmSync(join(BACKUP_DIR, old), { recursive: true, force: true });

console.log(`Backup ${name}: ${Object.values(counts).reduce((a, b) => a + b, 0)} rows in ${Object.keys(counts).length} tables, ${photos} photos (${linked} unchanged), database file ${(db.length / 1024).toFixed(1)} KB.`);
