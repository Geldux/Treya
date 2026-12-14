import { notFound } from 'next/navigation';
import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import { infoPages } from '@/lib/pages';
import { img } from '@/lib/data';

export function generateStaticParams() { return Object.keys(infoPages).map((slug) => ({ slug })); }
export async function generateMetadata({ params }) { const { slug } = await params; return infoPages[slug] ? { title: infoPages[slug].title } : {}; }

export default async function InfoPage({ params }) {
  const { slug } = await params;
  const p = infoPages[slug];
  if (!p) notFound();
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], [p.title]]} />
      <div className="container prose">
        <h1>{p.title}</h1>
        {p.draft && <div className="callout">This page is a placeholder. Please add wording that suits Treya before the site goes live.</div>}
        <p>{p.intro}</p>
        {p.logo && <img src={img('treya-logo-full')} alt="Treya logo" style={{ maxWidth: 320, borderRadius: 16, margin: '20px 0' }} />}
        {p.sections.map(([h, paras]) => (
          <section key={h}><h2>{h}</h2>{paras.map((t) => <p key={t}>{t}</p>)}</section>
        ))}
        {slug === 'about-us' && <Link href="/hair-test/" className="btn btn-lime" style={{ marginTop: 16 }}>TAKE THE HAIR TEST</Link>}
      </div>
    </>
  );
}
