import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import { getSite } from '@/lib/server/content';
import { pic } from '@/lib/image';
export const metadata = { title: 'Blogs', description: 'Simple, honest reads on hair, scalp, food and routine.', alternates: { canonical: '/blogs/all/' } };
const fmt = (d) => { const t = new Date(d); return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
export default async function Blogs() {
  const { blog } = await getSite();
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Blogs']]} />
      <div className="container" style={{ paddingBottom: 48 }}>
        <div className="collection-head"><h1>{blog.title}</h1>{blog.intro && <p>{blog.intro}</p>}</div>
        <div className="blog-grid">
          {blog.posts.map((p) => (
            <Link href={`/blogs/all/${p.slug}/`} className="blog-card" key={p.slug}>
              {p.image && <img {...pic(p.image, '(min-width: 900px) 33vw, 92vw', 828)} alt="" loading="lazy" decoding="async" />}
              <div className="blog-card__body"><span className="meta">{[fmt(p.date), p.readTime].filter(Boolean).join(' · ')}</span><h2>{p.title}</h2><p>{p.excerpt}</p></div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
