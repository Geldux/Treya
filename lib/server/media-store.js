import 'server-only';
import crypto from 'node:crypto';
import path from 'node:path';
import { mkdir, writeFile, unlink, readFile, stat, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import sharp from 'sharp';
import { put, del } from '@vercel/blob';
import { localMedia, mediaFile } from '../media-path.mjs';

const directory = () => {
  const dir = process.env.TREYA_MEDIA_DIR || '';
  if (!dir) return '';
  if (!path.isAbsolute(dir)) throw new Error('TREYA_MEDIA_DIR must be absolute');
  return path.resolve(dir);
};
export const mediaConfigured = () => Boolean(process.env.TREYA_MEDIA_DIR || process.env.BLOB_READ_WRITE_TOKEN);
export async function mediaHealthy() {
  const dir = directory();
  if (!dir) return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  await mkdir(dir, { recursive: true, mode: 0o750 });
  await access(dir, constants.R_OK | constants.W_OK);
  return true;
}
export async function storePhoto(buf) {
  const image = sharp(buf, { limitInputPixels: 25_000_000, failOn: 'error' });
  const metadata = await image.metadata();
  if (!['jpeg','png','webp'].includes(metadata.format) || (metadata.pages || 1) > 1) throw new Error('Unsupported photo');
  const { data, info } = await image.rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  if (data.length > 4 * 1024 * 1024) throw new Error('Photo too large after resizing');
  const name = crypto.randomBytes(16).toString('hex') + '.webp';
  const dir = directory();
  let stored;
  if (dir) {
    await mkdir(dir, { recursive: true, mode: 0o750 });
    await writeFile(path.join(dir, name), data, { flag: 'wx', mode: 0o640 });
    stored = { url: '/media/' + name, pathname: 'media/' + name };
  } else {
    stored = await put('treya-media/' + name, data, { access: 'public', contentType: 'image/webp', addRandomSuffix: false, cacheControlMaxAge: 31536000 });
  }
  return { ...stored, width: info.width, height: info.height, size: data.length };
}
export async function readPhoto(name) {
  const dir = directory();
  if (!dir || !mediaFile(name)) return null;
  const file = path.join(dir, name);
  const meta = await stat(file);
  if (!meta.isFile() || meta.size > 4 * 1024 * 1024) return null;
  return readFile(file);
}
export async function deletePhoto(url) {
  if (localMedia(url)) {
    const dir = directory();
    if (!dir) throw new Error('Local photo storage is not configured');
    await unlink(path.join(dir, url.split('/').pop())).catch((e) => { if (e.code !== 'ENOENT') throw e; });
  } else if (/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/treya-media\//i.test(url)) {
    await del(url);
  } else throw new Error('Invalid stored photo URL');
}
