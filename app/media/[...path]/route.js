import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { uploadDir } from '@/lib/server/storage';

// Serves photos uploaded in the admin from UPLOAD_DIR (plain Node.js hosting only).
// Only file names the uploader itself creates are accepted, so nothing else on the disk
// can be reached from here.
export const dynamic = 'force-dynamic';
const TYPES = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
const NAME = /^[\w-]+\.(webp|jpg|png)$/;

export async function GET(_request, { params }) {
  const root = uploadDir();
  const parts = (await params).path || [];
  if (!root || parts.length !== 2 || parts[0] !== 'treya-media' || !NAME.test(parts[1])) return new Response('Not found', { status: 404 });
  const file = path.join(root, 'treya-media', parts[1]);
  try {
    const [info, body] = await Promise.all([stat(file), readFile(file)]);
    return new Response(body, {
      headers: {
        'Content-Type': TYPES[path.extname(file)],
        'Content-Length': String(info.size),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
