'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Fields, LinkSuggestions } from './Form';
import { saveProduct, setProductStatus } from '@/app/admin/actions';
import { PRODUCT_FIELDS } from '@/lib/admin/schemas';
import { toSlug } from '@/lib/admin/sanitize';
import { percentOff } from '@/lib/pricing';
import { rupees } from './format';

const EMPTY = { name: '', short: '', slug: '', subtitle: '', size: '', price: null, mrp: null, inStock: true, badge: '', images: [], benefits: [], benefitImage: '', howTo: [], howImage: '' };

export default function ProductEditor({ product, products }) {
  const router = useRouter();
  const [p, setP] = useState(() => (product ? { ...EMPTY, ...product } : EMPTY));
  const [version, setVersion] = useState(product?.version || 0);
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (v) => {
    if (!slugTouched && v.name !== p.name) v = { ...v, slug: toSlug(v.name) };
    if (v.slug !== p.slug && v.name === p.name) setSlugTouched(true);
    setP(v); setDirty(true); setMsg(null);
  };
  const save = async () => {
    setBusy(true); setMsg(null);
    let r;
    try { r = await saveProduct(product?.id || null, p, version); } catch { r = { ok: false, error: 'Could not reach the server. Please try again.' }; }
    setBusy(false);
    if (!r.ok) { setMsg({ error: true, text: r.error, list: r.errors }); return; }
    setDirty(false);
    if (!product) { router.replace(`/admin/products/${r.product.id}`); router.refresh(); return; }
    setP({ ...EMPTY, ...r.product }); setVersion(r.product.version);
    setMsg({ text: 'Saved. The site shows it now.' });
  };
  const off = percentOff(p.price || 0, p.mrp || 0);

  return (
    <div className="a-page a-page--editor">
      <LinkSuggestions products={products} />
      <p className="a-crumb"><Link href="/admin/products">Products</Link> ›</p>
      <h1>{product ? p.name || 'Product' : 'New product'}</h1>
      {product && (
        <p className="a-status">
          <em className={`a-pill${product.status === 'live' ? ' a-pill--ok' : ''}`}>{product.status === 'live' ? 'On the site' : product.status === 'hidden' ? 'Hidden' : 'Archived'}</em>
          {product.status === 'live' && <a href={`/products/${product.slug}/`} target="_blank" rel="noopener" className="a-link"> View on site ↗</a>}
          {product.status !== 'live' && <button className="a-link" onClick={async () => { await setProductStatus(product.id, 'live'); router.refresh(); }}> Show on the site</button>}
        </p>
      )}
      {!product && <p className="a-sub">New products are shown on the site as soon as you save. You can hide them from the product list.</p>}
      {p.price > 0 && <p className="a-help">Customers see {rupees(p.price)}{off > 0 ? `, with MRP ${rupees(p.mrp)} struck out (${off}% off)` : ''}. Running offers can lower this further.</p>}
      <Fields fields={PRODUCT_FIELDS} value={p} onChange={change} ctx={{ path: 'product', products }} />
      {msg && (
        <div className={`a-toast${msg.error ? ' is-error' : ''}`} role={msg.error ? 'alert' : 'status'}>
          {msg.text}{msg.list?.length > 1 && <ul>{msg.list.slice(1, 6).map((e) => <li key={e}>{e}</li>)}</ul>}
        </div>
      )}
      <div className="a-savebar">
        <div className="a-savebar__more"><Link href="/admin/products" className="a-btn a-btn--quiet">Back</Link></div>
        <button className="a-btn a-btn--primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : product ? (dirty ? 'Save changes' : 'Saved') : 'Add product'}</button>
      </div>
    </div>
  );
}
