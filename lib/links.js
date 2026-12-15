// Only these kinds of links are allowed anywhere on the site: a page on this site
// ("/shop"), a section link ("#stories"), a secure web address, email or phone.
export function safeHref(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/^\/(?!\/)[^\s]*$/.test(s)) return s;
  if (/^#[\w-]*$/.test(s)) return s;
  if (/^https:\/\/[^\s/$.?#][^\s]*$/i.test(s)) return s;
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(s)) return s;
  if (/^tel:\+?[0-9 ()-]{6,20}$/.test(s)) return s;
  return null; // not allowed
}
export const isExternal = (href) => /^(https?:|mailto:|tel:)/i.test(href || '');
