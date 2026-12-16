import HomeSections from '@/components/home/Sections';
import { getSite } from '@/lib/server/content';
import { abs } from '@/lib/site-url';
import { contact } from '@/lib/contact';
import { jsonLd } from '@/lib/json-ld';

export const metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const site = await getSite();
  const { settings } = site;
  const c = contact(settings);
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.brandName,
    url: abs('/'),
    logo: abs('/images/treya-logo-full.webp'),
    ...(c.email ? { email: c.email } : {}),
    ...(c.socials.length ? { sameAs: c.socials.map(([, href]) => href) } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(org) }} />
      <HomeSections site={site} />
    </>
  );
}
