import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import SmartLink from '@/components/SmartLink';
import { getSite, getPublishedSite } from '@/lib/server/content';
import { pic } from '@/lib/image';
export async function generateStaticParams() { return (await getPublishedSite()).blog.posts.map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }) { const { slug } = await params; const p = (await getSite()).blog.posts.find((x) => x.slug === slug); return p ? { title: p.title, description: p.excerpt, alternates: { canonical: `/blogs/all/${p.slug}/` }, openGraph: { type: 'article', title: p.title, description: p.excerpt } } : {}; }
const paras = (t) => String(t || '').split(/\n\s*\n/).filter(Boolean);
export default async function Post({ params }) {
  const { slug } = await params;
  const { blog } = await getSite();
  const p = blog.posts.find((x) => x.slug === slug);
  if (!p) notFound();
  const d = new Date(p.date);
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Blogs', '/blogs/all/'], [p.title]]} />
      <article className="container article">
        <span className="meta">{[Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), p.readTime].filter(Boolean).join(' · ')}</span>
        <h1>{p.title}</h1>
        {p.image && <img {...pic(p.image, '(min-width: 900px) 760px, 92vw', 1080)} alt="" fetchPriority="high" />}
        {paras(p.body).map((t, i) => <p key={i}>{t}</p>)}
        {blog.ctaTitle && (
          <div className="ask-card" style={{ marginTop: 28 }}>
            <div className="ask-card__text"><h2>{blog.ctaTitle}</h2>{blog.ctaText && <p>{blog.ctaText}</p>}{blog.ctaButton?.label && <SmartLink href={blog.ctaButton.link} className="btn btn-primary">{blog.ctaButton.label}</SmartLink>}</div>
          </div>
        )}
      </article>
    </>
  );
}
