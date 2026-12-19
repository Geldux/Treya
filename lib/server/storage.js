import 'server-only';
import crypto from 'node:crypto';
import { put as blobPut, del as blobDel } from '@vercel/blob';
import { cfEnv, ON_CLOUDFLARE } from './hosting';
import { MEDIA_URL, isBlobUrl } from '../media-hosts';

// Where uploaded photos are kept.
// On Cloudflare: the R2 bucket bound as MEDIA_BUCKET, served from NEXT_PUBLIC_MEDIA_URL
// (a public address for that bucket, for example https://media.yourdomain.in).
// On Vercel: Vercel Blob (BLOB_READ_WRITE_TOKEN).
// Photos uploaded earlier to Vercel Blob keep working from their Blob address after a move.

const bucket = () => (ON_CLOUDFLARE ? cfEnv().MEDIA_BUCKET || null : null);

export function storageReady() {
  if (ON_CLOUDFLARE) return Boolean(bucket() && MEDIA_URL);
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

// path like 'treya-media/shampoo.webp'. Returns the public address and the stored path.
export async function savePhoto(path, buf, contentType) {
  const b = bucket();
  if (ON_CLOUDFLARE) {
    if (!b || !MEDIA_URL) throw new Error('NO_STORAGE');
    const suffix = crypto.randomBytes(9).toString('base64url');
    const key = path.replace(/(\.\w+)?$/, (ext) => `-${suffix}${ext}`);
    await b.put(key, buf, { httpMetadata: { contentType, cacheControl: 'public, max-age=31536000, immutable' } });
    return { url: `${MEDIA_URL}/${key}`, pathname: key };
  }
  const r = await blobPut(path, buf, { access: 'public', contentType, addRandomSuffix: true, cacheControlMaxAge: 31536000 });
  return { url: r.url, pathname: r.pathname };
}

export async function removePhoto(url) {
  const b = bucket();
  if (b && MEDIA_URL && url.startsWith(`${MEDIA_URL}/`)) {
    await b.delete(decodeURIComponent(url.slice(MEDIA_URL.length + 1)));
    return;
  }
  if (isBlobUrl(url)) {
    // A photo from before the move. It can only be removed while the Blob key is set;
    // otherwise it stays in the old store and is simply no longer listed.
    if (process.env.BLOB_READ_WRITE_TOKEN) await blobDel(url);
  }
}
