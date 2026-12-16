'use client';
import { useRef, useState } from 'react';
import { deleteMedia, listMedia } from '@/app/admin/actions';
import { prepareAndUpload } from './upload';
import { when } from './format';

export default function MediaLibrary({ initial, blobReady }) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState('');
  const [more, setMore] = useState(initial.length >= 200);
  const reload = async () => { const r = await listMedia(); setItems(r); setMore(r.length >= 200); };
  const showMore = async () => { const r = await listMedia(items.length); setItems((x) => [...x, ...r]); setMore(r.length >= 200); };
  const ref = useRef(null);
  const upload = async (files) => {
    setErr('');
    for (let i = 0; i < files.length; i++) {
      setBusy(`Uploading ${i + 1} of ${files.length}…`);
      const r = await prepareAndUpload(files[i]);
      if (!r.ok) { setErr(r.error); break; }
    }
    setBusy(''); await reload();
  };
  const remove = async (m) => {
    if (!confirm('Delete this photo?')) return;
    let r = await deleteMedia(m.id);
    if (!r.ok && r.used) {
      if (!confirm(`${r.error}\n\nDelete it anyway? Those places will show no photo until you choose another.`)) return;
      r = await deleteMedia(m.id, true);
    }
    if (!r.ok) setErr(r.error);
    await reload();
  };
  return (
    <div className="a-page">
      <div className="a-pagehead">
        <h1>Photos</h1>
        <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { upload([...e.target.files]); e.target.value = ''; }} />
        <button className="a-btn a-btn--primary" disabled={!blobReady || !!busy} onClick={() => ref.current?.click()}>{busy || '+ Upload photos'}</button>
      </div>
      <p className="a-sub">Photos are made smaller and saved as WebP before upload, which also removes hidden details like location. You can then pick them anywhere a photo is used.</p>
      {!blobReady && <p className="a-notice">Photo storage is not connected on this copy of the site yet.</p>}
      {err && <p className="a-error" role="alert">{err}</p>}
      {items.length === 0 ? <p className="a-help">No photos uploaded yet. The site’s own photos are always available in the photo picker.</p> : (
        <div className="a-grid a-grid--media">
          {items.map((m) => (
            <figure key={m.id} className="a-media">
              <img src={m.url} alt={m.name} loading="lazy" />
              <figcaption><b title={m.name}>{m.name}</b><small>{m.width && `${m.width}×${m.height} · `}{Math.round((m.size || 0) / 1024)} KB · {when(m.created_at)}</small>
                <span className="a-row">
                  <button className="a-btn a-btn--small" onClick={async () => { try { await navigator.clipboard.writeText(m.url); setCopied(m.id); } catch {} }}>{copied === m.id ? 'Copied' : 'Copy link'}</button>
                  <button className="a-btn a-btn--small a-btn--quiet" onClick={() => remove(m)}>Delete</button>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {more && <p style={{ marginTop: 16 }}><button className="a-btn" onClick={showMore}>Show more photos</button></p>}
    </div>
  );
}
