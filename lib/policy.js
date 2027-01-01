// The info pages that used to ship as empty drafts. A saved copy that nobody has filled in
// is swapped for the written page. Anything the owner has edited is left alone.
const EMPTY = new Set([
  'Details to be added.',
  'Right now, answers you give in the hair test stay in your browser. They are not sent to Treya or anyone else.',
  'Your cart is saved in your own browser so it is there when you come back. You can clear it at any time.',
]);

const isPlaceholder = (p) => Boolean(p.isDraft) && !String(p.intro || '').trim()
  && (p.sections || []).length > 0 && p.sections.every((s) => EMPTY.has(String(s.text || '').trim()));

export function replacePlaceholders(saved, written) {
  if (!Array.isArray(saved) || !saved.some(isPlaceholder)) return saved;
  const bySlug = new Map(written.map((p) => [p.slug, p]));
  const list = saved.map((p) => (isPlaceholder(p) && bySlug.has(p.slug) ? structuredClone(bySlug.get(p.slug)) : p));
  const shipping = bySlug.get('shipping-policy');
  if (shipping && !list.some((p) => p.slug === shipping.slug)) list.push(structuredClone(shipping));
  return list;
}

// {brand} and {email} come from Brand and contact in the admin.
export function fillPage(page, settings = {}) {
  const fill = (t) => String(t || '').replaceAll('{brand}', settings.brandName || 'Treya').replaceAll('{email}', settings.email || '');
  return {
    ...page,
    title: fill(page.title),
    intro: fill(page.intro),
    sections: (page.sections || []).map((s) => ({ heading: fill(s.heading), text: fill(s.text) })),
  };
}
