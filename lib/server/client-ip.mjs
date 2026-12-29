import { isIP } from 'node:net';

// Trust only a header the ingress guarantees to overwrite, or an explicitly configured
// number of trusted proxy hops. Never take an arbitrary client-supplied first XFF entry.
export function trustedIp(headers, env = process.env) {
  if (env.VERCEL) {
    const v = (headers.get('x-vercel-forwarded-for') || headers.get('x-forwarded-for') || '').trim();
    return isIP(v) ? v : 'unknown';
  }
  const name = env.TREYA_TRUSTED_IP_HEADER;
  if (!['x-real-ip','cf-connecting-ip','x-forwarded-for'].includes(name)) return 'unknown';
  const raw = headers.get(name) || '';
  if (name !== 'x-forwarded-for') return isIP(raw.trim()) ? raw.trim() : 'unknown';
  const hops = Number(env.TREYA_TRUSTED_PROXY_HOPS);
  if (!Number.isInteger(hops) || hops < 1 || hops > 10) return 'unknown';
  const list = raw.split(',').map((s) => s.trim());
  const ip = list[list.length - hops];
  return ip && isIP(ip) ? ip : 'unknown';
}
