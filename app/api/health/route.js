import { query, dbConfigured } from '@/lib/server/db';

// For uptime monitoring and after a deploy: 200 when the site and its database answer,
// 503 when the database does not. Says nothing else about the setup.
export const dynamic = 'force-dynamic';

export async function GET() {
  let db = 'none';
  if (dbConfigured()) {
    try {
      await Promise.race([query('select 1'), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 5000))]);
      db = 'ok';
    } catch {
      db = 'down';
    }
  }
  const healthy = db === 'ok' || (db === 'none' && process.env.TREYA_REQUIRE_DB !== '1');
  return Response.json({ ok: healthy, db }, { status: healthy ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
