import { getPublishedSite } from '@/lib/server/content';
import { abs } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const site = await getPublishedSite();
  const now = new Date();
  const page = (path, priority = 0.6, changeFrequency = 'weekly') => ({ url: abs(path), lastModified: now, changeFrequency, priority });
  return [
    page('/', 1, 'daily'),
    page('/collections/all-products/', 0.9, 'daily'),
    page('/hair-test/', 0.9),
    page('/pages/faq/', 0.5, 'monthly'),
    page('/contact/', 0.4, 'monthly'),
    page('/blogs/all/', 0.5),
    ...site.products.map((p) => page(`/products/${p.slug}/`, 0.8, 'daily')),
    ...site.pages.list.filter((p) => p.slug !== 'faq' && !p.isDraft).map((p) => page(`/pages/${p.slug}/`, 0.3, 'monthly')),
    ...site.blog.posts.map((p) => page(`/blogs/all/${p.slug}/`, 0.5, 'monthly')),
  ];
}
