import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { draftMode } from 'next/headers';
import { query, dbConfigured } from './db';
import { getAdmin } from './auth';
import { defaultContent, defaultProducts, CONTENT_KEYS } from '../defaults';
import { replacePlaceholders } from '../policy';

// Fill in any field a saved document is missing (for example after a new field is added).
export function withDefaults(key, doc) {
  const base = defaultContent[key];
  if (!doc || typeof doc !== 'object') return structuredClone(base);
  const merged = { ...structuredClone(base), ...doc };
  return key === 'pages' ? { ...merged, list: replacePlaceholders(merged.list, base.list) } : merged;
}

export const rowToProduct = (r) => ({ id: r.id, slug: r.slug, status: r.status, sort: r.sort, version: r.version, ...r.data });
const publicCoupon = (o) => ({ code: o.code, kind: o.kind, value: o.value, minOrder: o.minOrder || 0, productSlugs: o.productSlugs, startsAt: o.startsAt, endsAt: o.endsAt, active: o.active });

export const rowToOffer = (r) => ({
  id: r.id, name: r.name, kind: r.kind, value: r.value, code: r.code, minOrder: r.min_order,
  productSlugs: r.product_slugs || [], startsAt: r.starts_at ? new Date(r.starts_at).toISOString() : '',
  endsAt: r.ends_at ? new Date(r.ends_at).toISOString() : '', active: r.active, badge: r.badge, version: r.version,
  maxUses: r.max_uses ?? null, oncePerCustomer: Boolean(r.once_per_customer), showCode: r.show_code !== false, uses: r.uses ?? undefined,
  updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : '',
});

// Everything the public pages need, in one place. Visitors see published content.
// A signed-in admin who turned on preview sees unpublished drafts instead.
export const getSite = cache(async () => {
  const preview = (await draftMode()).isEnabled ? Boolean(await getAdmin()) : false;
  return preview ? loadSite(true) : publishedSite();
});

// What visitors see is read from the database at most once an hour (or straight after a
// save, which clears this cache). Every page shares the one copy, so the free database
// can sleep most of the time instead of waking for each page. Offer and promo line start
// and end times are checked in the visitor's browser, so they still switch on time.
export const SITE_TAG = 'site';
const publishedSite = unstable_cache(() => loadSite(false), ['treya-site-v2'], { tags: [SITE_TAG], revalidate: 3600 });

// For generateStaticParams, which runs at build time without a visitor.
export const getPublishedSite = cache(() => publishedSite());

// Policy pages shown in the footer's bottom row, once each is published in the admin.
const LEGAL = [['privacy-policy', 'Privacy policy'], ['terms-of-service', 'Terms of service'], ['return-policy', 'Return policy'], ['shipping-policy', 'Shipping policy']];
const legalLinks = (site, preview) => {
  const live = new Map((site.pages?.list || []).filter((p) => preview || !p.isDraft).map((p) => [p.slug, p]));
  return LEGAL.filter(([slug]) => live.has(slug)).map(([slug, label]) => ({ label, link: `/pages/${slug}/` }));
};

// Remove links to unpublished pages and unverified story sections from public navigation.
function publicNavigation(input, preview) {
  const site = { ...input, legalLinks: legalLinks(input, preview) };
  if (preview) return site;
  const drafts = new Set((site.pages?.list || []).filter((p) => p.isDraft).map((p) => p.slug));
  const storiesVisible = (site.home?.sections || []).some((s) => s.type === 'stories' && !s.hidden && !s.sample && s.items?.length);
  const allowed = (link = '') => {
    const path = String(link).split(/[?#]/)[0];
    const page = path.match(/^\/pages\/([^/]+)\/?$/);
    return !(page && drafts.has(page[1])) && !(!storiesVisible && /#stories$/.test(link));
  };
  const cleanLinks = (links = []) => links
    .filter((l) => allowed(l.link))
    .map((l) => Array.isArray(l.children) ? { ...l, children: cleanLinks(l.children) } : l);
  const nav = site.navigation;
  if (!nav) return site;
  return { ...site, navigation: { ...nav,
    headerLinks: cleanLinks(nav.headerLinks),
    menu: cleanLinks(nav.menu),
    footerColumns: (nav.footerColumns || []).map((col) => ({ ...col, links: cleanLinks(col.links) })).filter((col) => col.links.length),
  } };
}

async function loadSite(preview) {
  if (!dbConfigured()) {
    return publicNavigation({ ...structuredClone(defaultContent), products: defaultProducts, offers: [], hasCoupons: false, coupons: [], preview: false }, preview);
  }
  const [docs, prods, offers] = await Promise.all([
    query(`select key, ${preview ? 'draft' : 'published'} as data from site_content`),
    query("select * from products where status = 'live' order by sort, created_at"),
    query("select * from offers where active and (ends_at is null or ends_at > now()) order by created_at"),
  ]);
  const saved = Object.fromEntries(docs.rows.map((r) => [r.key, r.data]));
  const content = Object.fromEntries(CONTENT_KEYS.map((k) => [k, withDefaults(k, saved[k])]));
  const all = offers.rows.map(rowToOffer);
  return publicNavigation({
    ...content,
    products: prods.rows.map(rowToProduct),
    offers: all.filter((o) => !o.code).map(({ code, ...o }) => o),
    hasCoupons: all.some((o) => o.code),
    // Codes the admin chose to show are listed for shoppers to apply. The discount only
    // counts when the shopper applies the code; the server checks it again at payment.
    coupons: all.filter((o) => o.code && o.showCode).map(publicCoupon),
    preview,
  }, preview);
}

export async function findProduct(slug) {
  const site = await getSite();
  return site.products.find((p) => p.slug === slug) || null;
}
