// Addresses uploaded photos may have. Shared by the server and the browser.
// - Vercel Blob (photos uploaded while the site ran on Vercel; they keep working there)
// - /media/treya-media/... (photos saved on the server's own disk, see lib/server/storage.js)
const BLOB = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/[\w./%-]+$/i;
const LOCAL = /^\/media\/treya-media\/[\w-]+\.(webp|jpg|png)$/;

export const isBlobUrl = (s) => BLOB.test(String(s || ''));
export const isLocalUpload = (s) => LOCAL.test(String(s || ''));
export const isUploadUrl = (s) => isBlobUrl(s) || isLocalUpload(s);
