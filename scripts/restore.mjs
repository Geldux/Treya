// Puts a backup made by backup.mjs back: the tables into the database in
// DATABASE_URL_UNPOOLED and the photos into UPLOAD_DIR.
//
//   node --env-file=/path/to/restore.env tools/restore.mjs /path/to/backups/treya-20270101-020000
//
// The database must already have Treya's tables: start the site once with that database
// (open /api/health/), then run this. If the database already holds orders, add --replace
// to overwrite them; without it nothing is changed. Everyone has to sign in again afterwards.
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readFileSync, readdirSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { connect, SCHEMA } from './db-connect.mjs';

const dir = process.argv.slice(2).find((a) => !a.startsWith('--'));
const replace = process.argv.includes('--replace');
if (!dir || !existsSync(join(dir, 'database.json.gz'))) { console.error('Give the backup folder, for example: tools/restore.mjs /backups/treya-20270101-020000'); process.exit(1); }

const raw = readFileSync(join(dir, 'database.json.gz'));
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
if (createHash('sha256').update(raw).digest('hex') !== manifest.databaseSha256) { console.error('The database file does not match its manifest. It may be damaged; use another backup.'); process.exit(1); }
const backup = JSON.parse(gunzipSync(raw).toString());
if (backup.format !== 1 || backup.schema !== SCHEMA) { console.error('This is not a Treya backup.'); process.exit(1); }

const client = await connect();
try {
  const have = await client.query("select table_name from information_schema.tables where table_schema = $1", [SCHEMA]);
  const existing = new Set(have.rows.map((r) => r.table_name));
  const missing = Object.keys(backup.tables).filter((t) => !existing.has(t));
  if (missing.length) { console.error(`The database does not have Treya's tables yet (${missing.join(', ')}). Start the site once with this database, then run this again.`); process.exit(1); }
  const orders = await client.query(`select count(*)::int as n from ${SCHEMA}.orders`);
  if (orders.rows[0].n > 0 && !replace) { console.error(`This database already has ${orders.rows[0].n} orders. Nothing was changed. Run again with --replace to overwrite it.`); process.exit(1); }

  await client.query('begin');
  const names = Object.keys(backup.tables);
  // sessions points at admins, so it is emptied too; everyone signs in again.
  await client.query(`truncate ${[...names, 'sessions', 'login_attempts'].map((t) => `${SCHEMA}."${t}"`).join(', ')} cascade`);
  // Staff accounts first, because other tables may point at them.
  const order = names.sort((a, b) => (a === 'admins' ? -1 : b === 'admins' ? 1 : 0));
  for (const t of order) {
    const rows = backup.tables[t];
    for (let i = 0; i < rows.length; i += 500) {
      await client.query(`insert into ${SCHEMA}."${t}" overriding system value select * from json_populate_recordset(null::${SCHEMA}."${t}", $1::json)`, [JSON.stringify(rows.slice(i, i + 500))]);
    }
    // Number columns that count up by themselves continue after the restored rows.
    const ids = await client.query(
      "select column_name from information_schema.columns where table_schema = $1 and table_name = $2 and (is_identity = 'YES' or column_default like 'nextval(%')", [SCHEMA, t]);
    for (const { column_name: c } of ids.rows) {
      await client.query(`select setval(pg_get_serial_sequence('${SCHEMA}."${t}"', '${c}'), greatest(coalesce((select max("${c}") from ${SCHEMA}."${t}"), 0), 1), (select count(*) > 0 from ${SCHEMA}."${t}"))`);
    }
  }
  for (const [s, v] of Object.entries(backup.sequences || {})) {
    await client.query(`select setval('${SCHEMA}."${s}"', $1::bigint, $2)`, [v.last, v.called]);
  }
  await client.query('commit');
} catch (e) {
  await client.query('rollback').catch(() => {});
  console.error(`Restore stopped and nothing was changed: ${e.message}`);
  process.exit(1);
} finally {
  await client.end();
}

let photos = 0;
if (existsSync(join(dir, 'photos'))) {
  if (!process.env.UPLOAD_DIR) { console.error('The database is restored. Set UPLOAD_DIR and run again to put the photos back.'); process.exit(1); }
  const to = join(resolve(process.env.UPLOAD_DIR), 'treya-media');
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(join(dir, 'photos'))) { copyFileSync(join(dir, 'photos', f), join(to, f)); photos++; }
}
console.log(`Restored ${manifest.name}: ${Object.values(manifest.counts).reduce((a, b) => a + b, 0)} rows and ${photos} photos.`);
