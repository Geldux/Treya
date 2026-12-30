import 'server-only';
import crypto from 'node:crypto';
import path from 'node:path';
import { mkdir, writeFile, unlink, rename } from 'node:fs/promises';
import { put as blobPut, del as blobDel } from '@vercel/blob';
import { isBlobUrl, isLocalUpload } from '../media-hosts';

// Where photos uploaded in the admin are kept.
// - UPLOAD_DIR set (a plain Node.js server): files go in UPLOAD_DIR/treya-media and are served
//   at /media/treya-media/... (app/media/[...path]/route.js). UPLOAD_DIR must be a folder that
//   deploys never replace, outside the app's own folder, and it must be backed up.
// - Otherwise, on Vercel: Vercel Blob (BLOB_READ_WRITE_TOKEN).
// Photos uploaded earlier to Vercel Blob keep loading from their Blob address after a move.

export const uploadDir = () => (process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : '');

export function storageReady() {
  return Boolean(uploadDir() || process.env.BLOB_READ_WRITE_TOKEN);
}

// path like 'treya-media/shampoo.webp'. Returns the public address and the stored path.
export async function savePhoto(name, buf, contentType) {
  const root = uploadDir();
  if (root) {
    const dir = path.join(root, 'treya-media');
    await mkdir(dir, { recursive: true });
    const base = path.basename(name).replace(/[^\w.-]+/g, '-');
    const ext = path.extname(base) || '.webp';
    const file = `${path.basename(base, ext).slice(0, 40) || 'photo'}-${crypto.randomBytes(9).toString('base64url')}${ext}`;
    const tmp = path.join(dir, `.${file}.tmp`);
    await writeFile(tmp, buf, { flag: 'wx' });
    await rename(tmp, path.join(dir, file));
    return { url: `/media/treya-media/${file}`, pathname: `treya-media/${file}` };
  }
  const r = await blobPut(name, buf, { access: 'public', contentType, addRandomSuffix: true, cacheControlMaxAge: 31536000 });
  return { url: r.url, pathname: r.pathname };
}

export async function removePhoto(url) {
  const root = uploadDir();
  if (root && isLocalUpload(url)) {
    await unlink(path.join(root, 'treya-media', path.basename(url))).catch((e) => { if (e.code !== 'ENOENT') throw e; });
    return;
  }
  // A photo from Vercel Blob can only be removed while its key is set; otherwise it stays in
  // the old store and is simply no longer listed.
  if (isBlobUrl(url) && process.env.BLOB_READ_WRITE_TOKEN) await blobDel(url);
}
