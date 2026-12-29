import 'server-only';

// The site runs on Vercel today and on a plain Node.js server (managed Node.js hosting)
// after the move. Only a few things differ between the two; they are kept here.
export const ON_VERCEL = Boolean(process.env.VERCEL);

// The visitor's address, for rate limits and order risk checks.
// On Vercel the first X-Forwarded-For entry is the one Vercel set.
// Behind any other host's proxy, a visitor can put anything at the start of X-Forwarded-For,
// so the entry added by the host's own proxy (the last one, or TRUSTED_PROXY_HOPS from the
// end) is used. CLIENT_IP_HEADER names a header the host's proxy sets on its own, such as
// x-real-ip, when the host documents one.
export function ipFrom(h) {
  const forwarded = (h.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean);
  let ip = '';
  if (ON_VERCEL) ip = forwarded[0] || h.get('x-real-ip') || '';
  else if (process.env.CLIENT_IP_HEADER) ip = h.get(process.env.CLIENT_IP_HEADER) || '';
  else {
    const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS) || 1);
    ip = forwarded[forwarded.length - hops] || h.get('x-real-ip') || '';
  }
  return String(ip).trim().slice(0, 64);
}
