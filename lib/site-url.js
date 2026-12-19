// The public address of the site. Set NEXT_PUBLIC_SITE_URL once a custom domain is added
// (for example https://treya.com); until then the Vercel production address is used.
const raw = process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
  || 'http://localhost:3000';
export const SITE_URL = raw.replace(/\/+$/, '');
export const abs = (path = '/') => (path.startsWith('http') ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`);

// Only the live site is shown to search engines. Preview and test links stay out of Google
// (on Cloudflare, a test copy is built with SITE_NOINDEX=1).
export const INDEXABLE = process.env.SITE_NOINDEX !== '1' && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production');
