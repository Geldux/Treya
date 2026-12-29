import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';

// The site can run on Vercel or on Cloudflare Workers. HOSTING=cloudflare is set in
// wrangler.jsonc, so this is only true on Cloudflare.
export const ON_CLOUDFLARE = process.env.HOSTING === 'cloudflare';

// Cloudflare bindings (photo bucket and so on) for the current request, or {} elsewhere.
export function cfEnv() {
  if (!ON_CLOUDFLARE) return {};
  try { return getCloudflareContext().env || {}; } catch { return {}; }
}

// The current request's context on Cloudflare (used to keep one database pool per request).
export function cfRequest() {
  if (!ON_CLOUDFLARE) return null;
  try { return getCloudflareContext().ctx || null; } catch { return null; }
}

// The visitor's address. Cloudflare sets CF-Connecting-IP itself and a visitor can't fake it;
// on Vercel the first X-Forwarded-For entry is the one Vercel set.
export function ipFrom(h) {
  const ip = ON_CLOUDFLARE
    ? h.get('cf-connecting-ip')
    : (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip');
  return (ip || '').slice(0, 64);
}
