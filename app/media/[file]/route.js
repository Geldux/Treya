import { readPhoto } from '@/lib/server/media-store';
export const dynamic = 'force-dynamic';
export async function GET(_req, { params }) {
  const { file } = await params;
  try {
    const data = await readPhoto(file);
    if (data) return new Response(data, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  } catch (e) { if (e.code !== 'ENOENT') console.error('Photo read failed', e?.code || 'error'); }
  return new Response('Not found', { status: 404 });
}
