import { SITE_URL, INDEXABLE } from '@/lib/site-url';

export default function robots() {
  if (!INDEXABLE) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin/', '/cart/', '/_next/image'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
