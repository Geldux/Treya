import Link from 'next/link';
import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import { posts, img } from '@/lib/data';
export function generateStaticParams() { return posts.map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }) { const { slug } = await params; const p = posts.find((x) => x.slug === slug); return p ? { title: p.title, description: p.excerpt } : {}; }
export default async function Post({ params }) {
  const { slug } = await params;
  const p = posts.find((x) => x.slug === slug);
  if (!p) notFound();
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Blogs', '/blogs/all/'], [p.title]]} />
      <article className="container article">
        <span className="meta">{new Date(p.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · {p.read}</span>
        <h1>{p.title}</h1>
        <img src={img(p.image)} alt="" />
        {p.body.map((t) => <p key={t}>{t}</p>)}
        <div className="ask-card" style={{ marginTop: 28 }}>
          <div className="ask-card__text"><h2>Not sure what’s causing your hair fall?</h2><p>The free hair test takes a few minutes.</p><Link href="/hair-test/" className="btn btn-primary">Take the hair test</Link></div>
        </div>
      </article>
    </>
  );
}
