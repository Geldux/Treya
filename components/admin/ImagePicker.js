'use client';
import { useEffect, useRef, useState } from 'react';
import { listMedia } from '@/app/admin/actions';
import { prepareAndUpload } from './upload';
import { BUILTIN_IMAGES, img } from '@/lib/media';

export default function ImagePicker({ onPick, onClose }) {
  const [tab, setTab] = useState('mine');
  const [media, setMedia] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [more, setMore] = useState(false);
  const fileRef = useRef(null);
  useEffect(() => { listMedia().then((r) => { setMedia(r); setMore(r.length >= 200); }).catch(() => setMedia([])); }, []);
  const showMore = async () => { const r = await listMedia(media.length); setMedia((m) => [...m, ...r]); setMore(r.length >= 200); };
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);

  const upload = async (files) => {
    setErr(''); setBusy(true);
    for (const f of files) {
      const r = await prepareAndUpload(f);
      if (!r.ok) { setErr(r.error); break; }
      setMedia((m) => [r.media, ...(m || [])]);
      if (files.length === 1) { setBusy(false); onPick(r.media.url); return; }
    }
    setBusy(false);
  };

  return (
    <div className="a-modal" role="dialog" aria-modal="true" aria-label="Choose a photo">
      <div className="a-modal__box">
        <div className="a-modal__head">
          <h2>Choose a photo</h2>
          <button type="button" className="a-btn a-btn--quiet" onClick={onClose}>Close</button>
        </div>
        <div className="a-tabs">
          <button type="button" aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>Your uploads</button>
          <button type="button" aria-pressed={tab === 'site'} onClick={() => setTab('site')}>Site photos</button>
        </div>
        {tab === 'mine' && (
          <div className="a-upload">
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload([...e.target.files])} />
            <button type="button" className="a-btn a-btn--primary" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? 'Uploading…' : 'Upload from phone or computer'}</button>
            {err && <p className="a-error" role="alert">{err}</p>}
          </div>
        )}
        <div className="a-grid">
          {tab === 'mine' && media === null && <p className="a-help">Loading…</p>}
          {tab === 'mine' && media?.length === 0 && <p className="a-help">Nothing uploaded yet.</p>}
          {(tab === 'mine' ? (media || []).map((m) => [m.url, m.name]) : BUILTIN_IMAGES.map((n) => [n, n])).map(([v, name]) => (
            <button type="button" className="a-grid__item" key={v} onClick={() => onPick(v)} title={name}>
              <img src={img(v)} alt={name} loading="lazy" />
            </button>
          ))}
          {tab === 'mine' && more && <button type="button" className="a-btn" onClick={showMore}>Show more</button>}
        </div>
      </div>
    </div>
  );
}
