import { dbConfigured, query } from '@/lib/server/db';
import { mediaHealthy } from '@/lib/server/media-store';
import { paymentsConfigured, testOrders } from '@/lib/server/payments';
export const dynamic = 'force-dynamic';
export async function GET() {
  let database = false, media = false;
  try { if (dbConfigured()) { await query('select 1'); database = true; } } catch {}
  try { media = await mediaHealthy(); } catch {}
  const ready = database && media;
  return Response.json({ ready, database, media, onlinePaymentsConfigured: paymentsConfigured(), testOrders: testOrders() }, { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
