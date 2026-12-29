'use client';
import { useState } from 'react';
import ImagePicker from './ImagePicker';
import { img } from '@/lib/media';
import { SECTION_TYPES } from '@/lib/admin/schemas';

// Draws an editing form from a field list (see lib/admin/schemas.js).
// value is the whole object; onChange receives the new whole object.

const blank = (fields) => Object.fromEntries(fields.map((f) => [f.key, f.type === 'list' || f.type === 'images' || f.type === 'products' ? [] : f.type === 'toggle' ? (f.key === 'on' || f.key === 'show' || f.key === 'active') : f.type === 'button' ? { label: '', link: '' } : f.type === 'group' ? blank(f.fields) : f.type === 'select' ? f.options[0][0] : f.type === 'number' ? null : '']));

// IST is shown in the date pickers; values are stored as exact moments in time.
const toLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() + 330 * 60000);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16);
};
const fromLocal = (v) => (v ? new Date(`${v}:00+05:30`).toISOString() : '');

function Help({ text }) { return text ? <p className="a-help">{text}</p> : null; }

export function Field({ field, value, onChange, ctx }) {
  const id = `f-${ctx.path}-${field.key}`.replace(/[^\w-]/g, '-');
  switch (field.type) {
    case 'text': case 'email': case 'slug': case 'code':
      return (
        <label className="a-field" htmlFor={id}>
          <span>{field.label}{field.required && <em> *</em>}</span>
          <input id={id} type={field.type === 'email' ? 'email' : 'text'} value={value ?? ''} maxLength={field.max || 160} placeholder={field.placeholder || ''}
            autoCapitalize={field.type === 'code' ? 'characters' : field.type === 'slug' || field.type === 'email' ? 'none' : 'sentences'}
            onChange={(e) => onChange(field.type === 'code' ? e.target.value.toUpperCase() : e.target.value)} />
          {field.max && field.type === 'text' && (value || '').length > field.max * 0.8 && <small className="a-count">{(value || '').length}/{field.max}</small>}
        </label>
      );
    case 'textarea':
      return (
        <label className="a-field" htmlFor={id}>
          <span>{field.label}</span>
          <textarea id={id} value={value ?? ''} maxLength={field.max || 1200} rows={field.rows || Math.min(8, Math.max(3, Math.ceil((value || '').length / 60)))} placeholder={field.placeholder || ''} onChange={(e) => onChange(e.target.value)} />
        </label>
      );
    case 'number':
      return (
        <label className="a-field" htmlFor={id}>
          <span>{field.label}{field.required && <em> *</em>}</span>
          <input id={id} type="number" inputMode="numeric" value={value ?? ''} min={field.min} max={field.max} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
        </label>
      );
    case 'toggle':
      return (
        <label className="a-toggle">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span className="a-toggle__ui" aria-hidden="true" />
          <span>{field.label}</span>
        </label>
      );
    case 'select':
      return (
        <label className="a-field" htmlFor={id}>
          <span>{field.label}</span>
          <select id={id} value={value ?? field.options[0][0]} onChange={(e) => onChange(e.target.value)}>
            {field.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      );
    case 'link':
      return (
        <label className="a-field" htmlFor={id}>
          <span>{field.label}</span>
          <input id={id} type="text" inputMode="url" autoCapitalize="none" value={value ?? ''} placeholder="/pages/about-us/ or https://…" onChange={(e) => onChange(e.target.value)} list="a-site-links" />
        </label>
      );
    case 'button':
      return (
        <fieldset className="a-group a-inline">
          <legend>{field.label}</legend>
          <label className="a-field"><span>Text (empty hides it)</span><input type="text" value={value?.label ?? ''} maxLength={40} onChange={(e) => onChange({ ...value, label: e.target.value })} /></label>
          <label className="a-field"><span>Goes to</span><input type="text" inputMode="url" autoCapitalize="none" value={value?.link ?? ''} placeholder="/hair-test/" list="a-site-links" onChange={(e) => onChange({ ...value, link: e.target.value })} /></label>
        </fieldset>
      );
    case 'date':
      return <label className="a-field" htmlFor={id}><span>{field.label}</span><input id={id} type="date" value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></label>;
    case 'datetime':
      return (
        <label className="a-field" htmlFor={id}>
          <span>{field.label} <small>(India time)</small></span>
          <div className="a-row">
            <input id={id} type="datetime-local" value={toLocal(value)} onChange={(e) => onChange(fromLocal(e.target.value))} />
            {value && <button type="button" className="a-btn a-btn--quiet" onClick={() => onChange('')}>Clear</button>}
          </div>
        </label>
      );
    case 'image':
      return <ImageField label={field.label} value={value} onChange={onChange} />;
    case 'images':
      return <ImagesField field={field} value={value || []} onChange={onChange} />;
    case 'products':
      return <ProductsField field={field} value={value || []} onChange={onChange} products={ctx.products || []} />;
    case 'group':
      return (
        <fieldset className="a-group">
          <legend>{field.label}</legend>
          <Fields fields={field.fields} value={value || {}} onChange={onChange} ctx={{ ...ctx, path: `${ctx.path}-${field.key}` }} />
        </fieldset>
      );
    case 'list':
      return <ListField field={field} value={value || []} onChange={onChange} ctx={ctx} />;
    case 'sections':
      return <SectionsField value={value || []} onChange={onChange} ctx={ctx} />;
    default:
      return null;
  }
}

export function Fields({ fields, value, onChange, ctx = { path: 'root' } }) {
  return (
    <div className="a-fields">
      {fields.map((f) => (
        <Field key={f.key} field={f} value={value?.[f.key]} ctx={ctx} onChange={(v) => onChange({ ...value, [f.key]: v })} />
      ))}
    </div>
  );
}

function ImageField({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="a-field">
      <span>{label}</span>
      <div className="a-image">
        {value ? <img src={img(value)} alt="" /> : <div className="a-image__empty">No photo</div>}
        <div className="a-row">
          <button type="button" className="a-btn" onClick={() => setOpen(true)}>{value ? 'Change' : 'Choose photo'}</button>
          {value && <button type="button" className="a-btn a-btn--quiet" onClick={() => onChange('')}>Remove</button>}
        </div>
      </div>
      {open && <ImagePicker onClose={() => setOpen(false)} onPick={(v) => { onChange(v); setOpen(false); }} />}
    </div>
  );
}

function ImagesField({ field, value, onChange }) {
  const [open, setOpen] = useState(false);
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="a-field">
      <span>{field.label}</span>
      <div className="a-thumbs">
        {value.map((v, i) => (
          <div className="a-thumb" key={`${v}-${i}`}>
            <img src={img(v)} alt="" />
            {i === 0 && <b className="a-thumb__main">Main</b>}
            <div className="a-thumb__tools">
              <button type="button" aria-label="Move left" onClick={() => move(i, -1)} disabled={i === 0}>‹</button>
              <button type="button" aria-label="Remove photo" onClick={() => onChange(value.filter((_, k) => k !== i))}>✕</button>
              <button type="button" aria-label="Move right" onClick={() => move(i, 1)} disabled={i === value.length - 1}>›</button>
            </div>
          </div>
        ))}
        {value.length < (field.max || 10) && <button type="button" className="a-thumb a-thumb--add" onClick={() => setOpen(true)}>+ Add photo</button>}
      </div>
      {open && <ImagePicker onClose={() => setOpen(false)} onPick={(v) => { onChange([...value, v]); setOpen(false); }} />}
    </div>
  );
}

function ProductsField({ field, value, onChange, products }) {
  return (
    <fieldset className="a-group">
      <legend>{field.label}</legend>
      {products.length === 0 && <p className="a-help">No products yet.</p>}
      <div className="a-chips">
        {products.map((p) => {
          const on = value.includes(p.slug);
          return (
            <button type="button" key={p.slug} className={`a-chip${on ? ' is-on' : ''}`} aria-pressed={on}
              onClick={() => onChange(on ? value.filter((s) => s !== p.slug) : [...value, p.slug])}>{p.short || p.name}</button>
          );
        })}
      </div>
    </fieldset>
  );
}

function summary(item, field, i) {
  const t = field.itemTitle && item?.[field.itemTitle];
  return (typeof t === 'string' && t.trim()) ? t : `${field.label.replace(/s$/, '')} ${i + 1}`;
}

function ListField({ field, value, onChange, ctx }) {
  const [open, setOpen] = useState(value.length === 1 ? 0 : -1);
  const set = (i, v) => onChange(value.map((x, k) => (k === i ? v : x)));
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); setOpen(j); };
  const full = value.length >= (field.max || 40);
  return (
    <fieldset className="a-group a-list">
      <legend>{field.label} <small>({value.length})</small></legend>
      {value.map((item, i) => (
        <div className={`a-item${open === i ? ' is-open' : ''}`} key={i}>
          <div className="a-item__head">
            <button type="button" className="a-item__title" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              {(item?.image || item?.after) && <img src={img(item.image || item.after)} alt="" />}
              <span>{summary(item, field, i)}</span>
              {item?.on === false && <em className="a-pill">Off</em>}
            </button>
            <div className="a-item__tools">
              <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === value.length - 1}>↓</button>
              <button type="button" aria-label="Duplicate" disabled={full} onClick={() => { const a = [...value]; a.splice(i + 1, 0, structuredClone(item)); onChange(a); setOpen(i + 1); }}>⧉</button>
              <button type="button" aria-label="Delete" onClick={() => { if (confirm(`Delete “${summary(item, field, i)}”?`)) { onChange(value.filter((_, k) => k !== i)); setOpen(-1); } }}>🗑</button>
            </div>
          </div>
          {open === i && (
            <div className="a-item__body">
              <Fields fields={field.fields} value={item} onChange={(v) => set(i, v)} ctx={{ ...ctx, path: `${ctx.path}-${field.key}-${i}` }} />
            </div>
          )}
        </div>
      ))}
      {!full && <button type="button" className="a-btn a-btn--add" onClick={() => { onChange([...value, blank(field.fields)]); setOpen(value.length); }}>+ {field.addLabel || `Add ${field.label.toLowerCase().replace(/s$/, '').replace(/ \(.*$/, '')}`}</button>}
    </fieldset>
  );
}

function SectionsField({ value, onChange, ctx }) {
  const [open, setOpen] = useState(-1);
  const [adding, setAdding] = useState(false);
  const set = (i, v) => onChange(value.map((x, k) => (k === i ? v : x)));
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); setOpen(j === open || i === open ? j : open); };
  return (
    <div className="a-sections">
      {value.map((s, i) => {
        const def = SECTION_TYPES[s.type];
        if (!def) return null;
        return (
          <div className={`a-item${open === i ? ' is-open' : ''}${s.hidden ? ' is-hidden' : ''}`} key={s.id || i}>
            <div className="a-item__head">
              <button type="button" className="a-item__title" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                <span className="a-num">{i + 1}</span>
                <span>{def.name}{s.title && def.name !== s.title ? <small>{s.title}</small> : null}</span>
                {s.hidden && <em className="a-pill">Hidden</em>}
              </button>
              <div className="a-item__tools">
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === value.length - 1}>↓</button>
                <button type="button" aria-label={s.hidden ? 'Show block' : 'Hide block'} title={s.hidden ? 'Show' : 'Hide'} onClick={() => set(i, { ...s, hidden: !s.hidden })}>{s.hidden ? '◌' : '●'}</button>
                <button type="button" aria-label="Delete block" onClick={() => { if (confirm(`Delete the “${def.name}” block? You can add it back later, but its text would be lost.`)) { onChange(value.filter((_, k) => k !== i)); setOpen(-1); } }}>🗑</button>
              </div>
            </div>
            {open === i && (
              <div className="a-item__body">
                {def.note && <p className="a-help">{def.note}</p>}
                <Fields fields={def.fields} value={s} onChange={(v) => set(i, v)} ctx={{ ...ctx, path: `${ctx.path}-s${i}` }} />
              </div>
            )}
          </div>
        );
      })}
      {adding ? (
        <div className="a-addmenu">
          <p>Add a block at the end:</p>
          {Object.entries(SECTION_TYPES).filter(([type, d]) => d.addable || !value.some((s) => s.type === type)).map(([type, d]) => (
            <button type="button" className="a-btn" key={type} onClick={() => {
              onChange([...value, { id: `${type}-${Date.now().toString(36)}`, type, hidden: false, ...blank(d.fields) }]);
              setAdding(false); setOpen(value.length);
            }}>{d.name}</button>
          ))}
          <button type="button" className="a-btn a-btn--quiet" onClick={() => setAdding(false)}>Cancel</button>
        </div>
      ) : <button type="button" className="a-btn a-btn--add" onClick={() => setAdding(true)}>+ Add a block</button>}
      <Help text="Tip: ● means the block is shown, ◌ means it is hidden from visitors." />
    </div>
  );
}

export const SITE_LINKS = ['/', '/collections/all-products/', '/hair-test/', '/cart/', '/pages/faq/', '/contact/', '/pages/about-us/', '/pages/money-back-policy/', '/pages/privacy-policy/', '/pages/terms-of-service/', '/pages/return-policy/', '/blogs/all/', '/#stories'];
export function LinkSuggestions({ products = [] }) {
  return <datalist id="a-site-links">{[...SITE_LINKS, ...products.map((p) => `/products/${p.slug}/`)].map((l) => <option key={l} value={l} />)}</datalist>;
}
