import { localMedia } from '../media-path.mjs';
import { safeHref } from '../links';
import { BUILTIN_IMAGES } from '../media';
import { SECTION_TYPES } from './schemas';

// Cleans a value against its field list. Unknown keys are dropped, text is trimmed and cut
// to length, numbers are kept in range, and links and images must be safe. Returns the clean
// value and a list of plain problems to show the editor.

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const BLOB_HOST = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/[\w./%-]+$/i;

export const safeImage = (v) => {
  const s = String(v || '').trim();
  if (!s) return '';
  if (BUILTIN_IMAGES.includes(s)) return s;
  if (BLOB_HOST.test(s) || localMedia(s)) return s;
  return null;
};

export const toSlug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function clean(field, v, path, errors) {
  const label = path.length ? `${path.join(' › ')} › ${field.label}` : field.label;
  switch (field.type) {
    case 'text': case 'textarea': {
      let s = String(v ?? '').replace(CTRL, '');
      if (field.type === 'text') s = s.replace(/[\r\n]+/g, ' ');
      s = s.replace(/\r\n/g, '\n').trim().slice(0, field.max || 500);
      if (field.required && !s) errors.push(`${label} is needed.`);
      return s;
    }
    case 'email': {
      const s = String(v ?? '').trim().toLowerCase().slice(0, 120);
      if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) { errors.push(`${label} is not a valid email.`); return ''; }
      return s;
    }
    case 'number': {
      if (v === '' || v === null || v === undefined) { if (field.required) errors.push(`${label} is needed.`); return null; }
      let n = Math.round(Number(v));
      if (!Number.isFinite(n)) { errors.push(`${label} must be a number.`); return null; }
      if (field.min !== undefined && n < field.min) n = field.min;
      if (field.max !== undefined && n > field.max) n = field.max;
      return n;
    }
    case 'toggle': return v === true || v === 'true' || v === 'on';
    case 'select': {
      const ok = field.options.some(([val]) => val === v);
      return ok ? v : field.options[0][0];
    }
    case 'image': {
      const s = safeImage(v);
      if (s === null) { errors.push(`${label}: choose a photo from the library.`); return ''; }
      return s;
    }
    case 'images': {
      const arr = Array.isArray(v) ? v : [];
      return arr.map((x) => safeImage(x)).filter(Boolean).slice(0, field.max || 10);
    }
    case 'link': {
      const s = safeHref(v);
      if (s === null) { errors.push(`${label} is not a valid link. Use a page like /pages/about-us/ or a full https:// address.`); return ''; }
      return s;
    }
    case 'button': {
      const o = v && typeof v === 'object' ? v : {};
      const text = String(o.label ?? '').replace(CTRL, '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const href = safeHref(o.link);
      if (href === null) { errors.push(`${label} link is not valid. Use a page like /hair-test/ or a full https:// address.`); return { label: text, link: '' }; }
      if (text && !href) errors.push(`${label} needs a link, or clear its text to hide it.`);
      return { label: text, link: href };
    }
    case 'slug': {
      const s = toSlug(v);
      if (!s && field.required !== false) errors.push(`${label} is needed.`);
      return s;
    }
    case 'code': {
      const s = String(v ?? '').trim().toUpperCase();
      if (!s) return null;
      if (!/^[A-Z0-9_-]{3,24}$/.test(s)) { errors.push(`${label}: use 3 to 24 letters or numbers, no spaces.`); return null; }
      return s;
    }
    case 'date': {
      const s = String(v ?? '').trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
    }
    case 'datetime': {
      const s = String(v ?? '').trim();
      if (!s) return '';
      const d = new Date(s);
      return Number.isNaN(d.getTime()) ? '' : d.toISOString();
    }
    case 'products': {
      const arr = Array.isArray(v) ? v : [];
      return [...new Set(arr.map(String).filter((x) => SLUG.test(x)))].slice(0, 60);
    }
    case 'group': return cleanObject(field.fields, v, [...path, field.label], errors);
    case 'list': {
      const arr = Array.isArray(v) ? v.slice(0, field.max || 40) : [];
      return arr.map((item, i) => cleanObject(field.fields, item, [...path, `${field.label} ${i + 1}`], errors));
    }
    case 'sections': {
      const arr = Array.isArray(v) ? v.slice(0, 40) : [];
      const ids = new Set();
      return arr.filter((s) => s && SECTION_TYPES[s.type]).map((s, i) => {
        const def = SECTION_TYPES[s.type];
        let id = toSlug(s.id) || `${s.type}-${i}`;
        while (ids.has(id)) id = `${id}-x`;
        ids.add(id);
        return { id, type: s.type, hidden: s.hidden === true, ...cleanObject(def.fields, s, [...path, def.name], errors) };
      });
    }
    default: return undefined;
  }
}

export function cleanObject(fields, v, path = [], errors = []) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const out = {};
  for (const f of fields) {
    const c = clean(f, o[f.key], path, errors);
    if (c !== undefined) out[f.key] = c;
  }
  return out;
}

export function sanitize(fields, value) {
  const errors = [];
  const clean = cleanObject(fields, value, [], errors);
  return { value: clean, errors: [...new Set(errors)].slice(0, 12) };
}
