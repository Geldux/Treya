import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import SmartLink from '@/components/SmartLink';
import { getSite, getPublishedSite } from '@/lib/server/content';
import { pic } from '@/lib/image';
import { fillPage } from '@/lib/policy';

export async function generateStaticParams() { return (await getPublishedSite()).pages.list.filter((p) => p.slug !== 'faq' && !p.isDraft).map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const site = await getSite();
  const found = site.pages.list.find((x) => x.slug === slug);
  const p = found && fillPage(found, site.settings);
  return p && (!p.isDraft || site.preview) ? { title: p.title, description: String(p.intro || '').slice(0, 160) || undefined, alternates: { canonical: `/pages/${p.slug}/` } } : {};
}
const paras = (t) => String(t || '').split(/\n\s*\n/).filter(Boolean);

export default async function InfoPage({ params }) {
  const { slug } = await params;
  const site = await getSite();
  const found = site.pages.list.find((x) => x.slug === slug);
  if (!found || (found.isDraft && !site.preview)) notFound();
  const p = fillPage(found, site.settings);
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], [p.title]]} />
      <div className="container prose">
        <h1>{p.title}</h1>
        {paras(p.intro).map((t, i) => <p key={i}>{t}</p>)}
        {p.showLogo && <><img className="logo-block logo-light" {...pic('treya-logo', '320px', 640)} alt={`${site.settings.brandName} logo`} width="1002" height="692" /><img className="logo-block logo-dark" {...pic('treya-logo-light', '320px', 640)} alt="" aria-hidden="true" width="1002" height="692" /></>}
        {p.sections.map((s, i) => (
          <section key={i}>{s.heading && <h2>{s.heading}</h2>}{paras(s.text).map((t, j) => <p key={j}>{t}</p>)}</section>
        ))}
        {p.button?.label && <SmartLink href={p.button.link} className="btn btn-primary" style={{ marginTop: 16 }}>{p.button.label}</SmartLink>}
      </div>
    </>
  );
}
