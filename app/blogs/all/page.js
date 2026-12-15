import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import { posts, img } from '@/lib/data';
export const metadata = { title: 'Blogs' };
const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export default function Blogs() {
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Blogs']]} />
      <div className="container" style={{ paddingBottom: 48 }}>
        <div className="collection-head"><h1>Hair care, explained simply</h1><p>Plain guides on hair fall, scalp care, food and routine.</p></div>
        <div className="blog-grid">
          {posts.map((p) => (
            <Link href={`/blogs/all/${p.slug}/`} className="blog-card" key={p.slug}>
              <img src={img(p.image)} alt="" loading="lazy" />
              <div className="blog-card__body"><span className="meta">{fmt(p.date)} · {p.read}</span><h2>{p.title}</h2><p>{p.excerpt}</p></div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
