// Addresses uploaded photos may come from. Shared by the server and the browser.
// NEXT_PUBLIC_MEDIA_URL is the public address of the Cloudflare R2 photo bucket.
export const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL || '').replace(/\/+$/, '');

const BLOB = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/[\w./%-]+$/i;
export const isBlobUrl = (s) => BLOB.test(String(s || ''));

const escaped = MEDIA_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const OWN = MEDIA_URL ? new RegExp(`^${escaped}/[\\w./%-]+$`) : null;
export const isOwnMediaUrl = (s) => Boolean(OWN && OWN.test(String(s || '')));

export const isUploadUrl = (s) => isBlobUrl(s) || isOwnMediaUrl(s);
