'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Fields, LinkSuggestions } from './Form';
import { saveDoc, discardDraft, listVersions, getVersion, loadDoc } from '@/app/admin/actions';
import { DOCS } from '@/lib/admin/schemas';
import { when } from './format';

const PREVIEW_PATH = { home: '/', settings: '/', navigation: '/', announcement: '/', reviews: '/', productPage: '/collections/all-products/', faq: '/pages/faq/', pages: '/pages/about-us/', blog: '/blogs/all/', hairTest: '/hair-test/' };

export default function DocEditor({ docKey, initial, products }) {
  const def = DOCS[docKey];
  const storeKey = `treya-admin-${docKey}`;
  const [value, setValue] = useState(initial.draft);
  const [version, setVersion] = useState(initial.version);
  const [hasDraft, setHasDraft] = useState(initial.hasDraft);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const [conflict, setConflict] = useState(false);
  const [backup, setBackup] = useState(null);
  const [history, setHistory] = useState(null);
  const [preview, setPreview] = useState(null);
  const timer = useRef();

  // Keep a copy of unsaved edits on this device, so a lost connection or closed tab loses nothing.
  useEffect(() => {
    try {
      const b = JSON.parse(localStorage.getItem(storeKey) || 'null');
      if (b && b.version === initial.version && JSON.stringify(b.value) !== JSON.stringify(initial.draft)) setBackup(b);
      else localStorage.removeItem(storeKey);
    } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dirty) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { try { localStorage.setItem(storeKey, JSON.stringify({ value, version, at: Date.now() })); } catch {} }, 600);
  }, [value, dirty, version, storeKey]);
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (v) => { setValue(v); setDirty(true); setMsg(null); };

  const save = useCallback(async (publish, force = false) => {
    setBusy(publish ? 'publish' : 'save'); setMsg(null);
    let r;
    try { r = await saveDoc(docKey, value, version, publish, force); } catch { r = { ok: false, error: 'Could not reach the server. Your edits are kept on this device; try again when you are back online.' }; }
    setBusy('');
    if (r.conflict) { setConflict(true); return r; }
    if (!r.ok) { setMsg({ error: true, text: r.error, list: r.errors }); return r; }
    setValue(r.value); setVersion(r.version); setDirty(false); setConflict(false);
    setHasDraft(!r.published);
    try { localStorage.removeItem(storeKey); } catch {}
    setMsg({ text: r.published ? (def.live ? 'Saved. It is live on the site now.' : 'Published. Visitors see it now.') : 'Draft saved. Only admins can see it in Preview.' });
    return r;
  }, [docKey, value, version, def.live, storeKey]);

  const openPreview = async () => {
    if (dirty) { const r = await save(false); if (!r?.ok) return; }
    setPreview({ path: PREVIEW_PATH[docKey] || '/', width: 390, n: Date.now() });
  };

  const reloadLatest = async () => {
    const d = await loadDoc(docKey);
    setValue(d.draft); setVersion(d.version); setHasDraft(d.hasDraft); setDirty(false); setConflict(false);
    try { localStorage.removeItem(storeKey); } catch {}
  };

  return (
    <div className="a-page a-page--editor">
      <LinkSuggestions products={products} />
      <p className="a-crumb"><Link href="/admin/website">Website</Link> ›</p>
      <h1>{def.title}</h1>
      <p className="a-sub">{def.help}</p>
      {!def.live && <p className="a-status">{dirty ? <em className="a-pill a-pill--warn">Changes not saved</em> : hasDraft ? <em className="a-pill a-pill--warn">Saved as draft, not published</em> : <em className="a-pill a-pill--ok">Same as the live site</em>}{initial.publishedAt && <small> Last published {when(initial.publishedAt)}</small>}</p>}

      {backup && (
        <div className="a-notice">
          You have edits on this device from {when(backup.at)} that were not saved.
          <div className="a-row">
            <button className="a-btn a-btn--primary" onClick={() => { setValue(backup.value); setDirty(true); setBackup(null); }}>Bring them back</button>
            <button className="a-btn a-btn--quiet" onClick={() => { localStorage.removeItem(storeKey); setBackup(null); }}>Throw them away</button>
          </div>
        </div>
      )}
      {conflict && (
        <div className="a-notice a-notice--error" role="alert">
          Someone saved this section after you opened it (maybe you, on another device).
          <div className="a-row">
            <button className="a-btn" onClick={reloadLatest}>Load their version (lose my edits)</button>
            <button className="a-btn a-btn--danger" onClick={() => save(def.live, true)}>Keep my version</button>
          </div>
        </div>
      )}

      <Fields fields={def.fields} value={value} onChange={change} ctx={{ path: docKey, products }} />

      {history && (
        <div className="a-modal" role="dialog" aria-modal="true" aria-label="Earlier versions">
          <div className="a-modal__box">
            <div className="a-modal__head"><h2>Earlier versions</h2><button className="a-btn a-btn--quiet" onClick={() => setHistory(null)}>Close</button></div>
            <p className="a-help">Choose a version to load it into the form. Nothing changes on the site until you publish.</p>
            {history.length === 0 ? <p>No earlier versions yet. A version is kept every time you publish.</p> : (
              <ul className="a-log">
                {history.map((h) => (
                  <li key={h.id}><span>{when(h.at)} <small>by {h.by}</small></span>
                    <button className="a-btn" onClick={async () => { const r = await getVersion(h.id); if (r.ok) { change(r.data); setHistory(null); setMsg({ text: 'Older version loaded. Check it, then press Publish to put it back on the site.' }); } }}>Load this</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {preview && (
        <div className="a-modal a-modal--wide" role="dialog" aria-modal="true" aria-label="Preview">
          <div className="a-modal__box a-preview">
            <div className="a-modal__head">
              <h2>Preview</h2>
              <div className="a-row">
                <button className="a-btn" aria-pressed={preview.width === 390} onClick={() => setPreview({ ...preview, width: 390 })}>Phone</button>
                <button className="a-btn" aria-pressed={preview.width === 1280} onClick={() => setPreview({ ...preview, width: 1280 })}>Computer</button>
                <a className="a-btn" href={`/admin/preview?to=${encodeURIComponent(preview.path)}`} target="_blank" rel="noopener">New tab</a>
                <button className="a-btn a-btn--quiet" onClick={() => setPreview(null)}>Close</button>
              </div>
            </div>
            <div className="a-preview__frame"><iframe key={preview.n + preview.width} title="Site preview" src={`/admin/preview?to=${encodeURIComponent(preview.path)}`} style={{ width: preview.width }} /></div>
          </div>
        </div>
      )}

      {msg && (
        <div className={`a-toast${msg.error ? ' is-error' : ''}`} role={msg.error ? 'alert' : 'status'}>
          {msg.text}
          {msg.list?.length > 1 && <ul>{msg.list.slice(1, 6).map((e) => <li key={e}>{e}</li>)}</ul>}
        </div>
      )}

      <div className="a-savebar">
        <div className="a-savebar__more">
          {!def.live && <button className="a-btn a-btn--quiet" onClick={async () => setHistory((await listVersions(docKey)).versions)}>History</button>}
          {!def.live && hasDraft && !dirty && <button className="a-btn a-btn--quiet" onClick={async () => { if (confirm('Throw away the unpublished changes and go back to what is live?')) { const d = await discardDraft(docKey); setValue(d.draft); setVersion(d.version); setHasDraft(false); setMsg({ text: 'Back to the live version.' }); } }}>Undo draft</button>}
        </div>
        {def.live ? (
          <button className="a-btn a-btn--primary" disabled={!!busy || !dirty} onClick={() => save(true)}>{busy ? 'Saving…' : dirty ? 'Save and go live' : 'Saved'}</button>
        ) : (
          <>
            <button className="a-btn" disabled={!!busy} onClick={openPreview}>Preview</button>
            <button className="a-btn" disabled={!!busy || !dirty} onClick={() => save(false)}>{busy === 'save' ? 'Saving…' : 'Save draft'}</button>
            <button className="a-btn a-btn--primary" disabled={!!busy || (!dirty && !hasDraft)} onClick={() => { if (confirm('Publish these changes to the live site?')) save(true); }}>{busy === 'publish' ? 'Publishing…' : 'Publish'}</button>
          </>
        )}
      </div>
    </div>
  );
}
