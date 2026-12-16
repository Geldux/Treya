import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import SmartLink from '@/components/SmartLink';
import { getSite, getPublishedSite } from '@/lib/server/content';
import { pic } from '@/lib/image';

export async function generateStaticParams() { return (await getPublishedSite()).pages.list.filter((p) => p.slug !== 'faq').map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = (await getSite()).pages.list.find((x) => x.slug === slug);
  return p ? { title: p.title, description: String(p.intro || '').slice(0, 160) || undefined, alternates: { canonical: `/pages/${p.slug}/` } } : {};
}
const paras = (t) => String(t || '').split(/\n\s*\n/).filter(Boolean);

export default async function InfoPage({ params }) {
  const { slug } = await params;
  const site = await getSite();
  const p = site.pages.list.find((x) => x.slug === slug);
  if (!p) notFound();
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], [p.title]]} />
      <div className="container prose">
        <h1>{p.title}</h1>
        {p.isDraft && <div className="callout">This page is a placeholder. Please add wording that suits {site.settings.brandName} before the site goes live.</div>}
        {paras(p.intro).map((t, i) => <p key={i}>{t}</p>)}
        {p.showLogo && <img className="logo-block" {...pic('treya-logo', '320px', 640)} alt={`${site.settings.brandName} logo`} width="1002" height="692" />}
        {p.sections.map((s, i) => (
          <section key={i}>{s.heading && <h2>{s.heading}</h2>}{paras(s.text).map((t, j) => <p key={j}>{t}</p>)}</section>
        ))}
        {p.button?.label && <SmartLink href={p.button.link} className="btn btn-primary" style={{ marginTop: 16 }}>{p.button.label}</SmartLink>}
      </div>
    </>
  );
}
