// Shared by the backup and restore tools: opens one connection the same way the site does.
import pg from 'pg';

export function databaseUrl() {
  return process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

export async function connect(url = databaseUrl()) {
  if (!url) throw new Error('No database address. Set DATABASE_URL_UNPOOLED.');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes('host=/');
  const client = new pg.Client({
    connectionString: url.replace(/sslmode=(prefer|require|verify-ca)\b/, 'sslmode=verify-full'),
    ssl: local ? false : { rejectUnauthorized: true },
    connectionTimeoutMillis: 15_000,
  });
  await client.connect();
  return client;
}

export const SCHEMA = 'treya_site';
// Sign-in sessions and sign-in attempts are left out: they expire on their own, and a
// restored copy should make everyone sign in again.
export const SKIP = new Set(['sessions', 'login_attempts']);
