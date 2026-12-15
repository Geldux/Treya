'use client';
import { uploadMedia } from '@/app/admin/actions';

// Shrinks a photo in the browser before upload: at most 2000 px wide, saved as WebP.
// Redrawing it also drops hidden data such as the camera's GPS location.
export async function prepareAndUpload(file) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type) && !/\.(jpe?g|png|webp|heic|avif)$/i.test(file.name)) {
    return { ok: false, error: 'Please choose a photo (JPG, PNG or WebP).' };
  }
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { return { ok: false, error: 'This photo could not be opened. Try a JPG or PNG.' }; }
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale); const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.84));
  if (!blob) return { ok: false, error: 'This photo could not be prepared.' };
  const fd = new FormData();
  fd.append('file', new File([blob], 'photo.webp', { type: 'image/webp' }));
  fd.append('name', file.name);
  fd.append('width', String(w));
  fd.append('height', String(h));
  try { return await uploadMedia(fd); } catch { return { ok: false, error: 'Upload failed. Check your connection and try again.' }; }
}
