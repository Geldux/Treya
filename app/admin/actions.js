'use server';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { savePhoto, removePhoto, storageReady } from '@/lib/server/storage';
import QRCode from 'qrcode';
import { query, tx, dbConfigured } from '@/lib/server/db';
import {
  requireAdmin, hashPassword, verifyPassword, passwordProblem, burnTime, tooManyAttempts, recordFailure, clearFailures,
  startSession, getPendingSession, endSession, currentSessionHash, audit, safeEqual, housekeeping,
} from '@/lib/server/auth';
import { newSecret, verifyCode, otpauthUrl } from '@/lib/server/totp';
import { withDefaults, rowToProduct, rowToOffer, SITE_TAG } from '@/lib/server/content';
import { DOCS, PRODUCT_FIELDS, OFFER_FIELDS } from '@/lib/admin/schemas';
import { sanitize } from '@/lib/admin/sanitize';
import { looksLikeBot, trippedHoneypot, rateLimited, clientIp } from '@/lib/server/guard';
import { refundPayment, fetchPayment, markRefunded, takeStock, returnStock, paymentsConfigured, testMode, afterPaid } from '@/lib/server/payments';
import { logError } from '@/lib/server/log';
const realOnly = () => ' and not test';

// Every action below checks who is signed in on the server before doing anything.
// Nothing a browser sends is trusted: values are cleaned against the field lists first.

// Clears the shared copy of the site data, then rebuilds the pages from it.
const refreshSite = () => { updateTag(SITE_TAG); revalidatePath('/', 'layout'); };
const fail = (error) => ({ ok: false, error });
const friendly = (e) => {
  const m = String(e?.message || e);
  if (m.includes('NO_DATABASE')) return 'No database is connected yet, so changes can’t be saved.';
  if (m.includes('LAST_OWNER')) return 'There must always be at least one owner.';
  if (m.includes('duplicate key') && m.includes('slug')) return 'Another product already uses that web name. Please choose a different one.';
  if (m.includes('duplicate key') && m.includes('code')) return 'Another offer already uses that code.';
  if (m.includes('duplicate key') && m.includes('email')) return 'Someone with that email already has access.';
  if (m.startsWith('Only the owner') || m.startsWith('Please choose')) return m;
  logError('admin', e);
  return 'Something went wrong while saving. Please try again.';
};

// ---------------------------------------------------------------- sign in

export async function loginAction(_prev, form) {
  if (!dbConfigured()) return fail('No database is connected yet.');
  const email = String(form.get('email') || '').trim().toLowerCase().slice(0, 120);
  const password = String(form.get('password') || '').slice(0, 200);
  if (!email || !password) return fail('Enter your email and password.');
  // Bots get the same answer as a wrong password, so they learn nothing.
  if (trippedHoneypot(form)) { await burnTime(password); return fail('That email and password don’t match.'); }
  if (await looksLikeBot(form)) return fail('We couldn’t confirm this sign in. Please refresh the page and try again.');
  try {
    if (await tooManyAttempts(email)) return fail('Too many tries. Please wait 15 minutes and try again.');
    const { rows } = await query('select id, password_hash, totp_enabled, disabled from admins where email = $1', [email]);
    const a = rows[0];
    const ok = a ? await verifyPassword(password, a.password_hash) : (await burnTime(password), false);
    if (!a || !ok || a.disabled) {
      await recordFailure(email);
      return fail('That email and password don’t match.');
    }
    await clearFailures(email);
    if (a.totp_enabled) {
      await startSession(a.id, { mfaPending: true });
      return { ok: true, step: 'code' };
    }
    await startSession(a.id);
    await query('update admins set last_login_at = now() where id = $1', [a.id]);
    await audit({ email }, 'Signed in');
    await housekeeping();
  } catch (e) { return fail(friendly(e)); }
  redirect('/admin');
}

export async function loginCodeAction(_prev, form) {
  try {
    if (await looksLikeBot()) return fail('We couldn’t confirm this sign in. Please refresh the page and try again.');
    const s = await getPendingSession();
    if (!s || !s.pending) return fail('Your sign in timed out. Please start again.');
    const key = `code:${s.admin.email}`;
    if (await tooManyAttempts(key)) return fail('Too many tries. Please wait 15 minutes and try again.');
    const { rows } = await query('select totp_secret from admins where id = $1', [s.admin.id]);
    if (!verifyCode(rows[0]?.totp_secret || '', form.get('code'))) {
      await recordFailure(key);
      return fail('That code is not right. Check the time on your phone and try the newest code.');
    }
    await clearFailures(key);
    await query('delete from sessions where token_hash = $1', [s.tokenHash]);
    await startSession(s.admin.id);
    await query('update admins set last_login_at = now() where id = $1', [s.admin.id]);
    await audit(s.admin, 'Signed in with 2-step code');
    await housekeeping();
  } catch (e) { return fail(friendly(e)); }
  redirect('/admin');
}

export async function logoutAction() {
  await endSession();
  redirect('/admin/login');
}

// First owner. Only works while nobody has access yet, and only with the setup code
// kept in the hosting settings (ADMIN_SETUP_CODE), so a stranger can't claim the panel.
export async function setupOwnerAction(_prev, form) {
  const expected = process.env.ADMIN_SETUP_CODE || '';
  if (!dbConfigured()) return fail('No database is connected yet.');
  if (expected.length < 12) return fail('Setup is switched off. A setup code must be added in the hosting settings first.');
  const code = String(form.get('code') || '');
  const name = String(form.get('name') || '').trim().slice(0, 60);
  const email = String(form.get('email') || '').trim().toLowerCase().slice(0, 120);
  const password = String(form.get('password') || '');
  if (trippedHoneypot(form)) return fail('That setup code is not right.');
  if (await looksLikeBot(form)) return fail('We couldn’t confirm this request. Please refresh the page and try again.');
  try {
    if (await rateLimited(`setup-ip:${await clientIp()}`, 10, 60)) return fail('Too many tries. Please wait an hour.');
    if (await tooManyAttempts('setup')) return fail('Too many tries. Please wait 15 minutes.');
    if (!safeEqual(code, expected)) { await recordFailure('setup'); return fail('That setup code is not right.'); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email.');
    const problem = passwordProblem(password, email);
    if (problem) return fail(problem);
    const hash = await hashPassword(password);
    const created = await tx(async (c) => {
      await c.query('lock table admins in exclusive mode');
      const { rows } = await c.query('select count(*)::int as n from admins');
      if (rows[0].n > 0) return null;
      const r = await c.query("insert into admins (email, name, role, password_hash) values ($1, $2, 'owner', $3) returning id", [email, name, hash]);
      return r.rows[0].id;
    });
    if (!created) return fail('Setup is already done. Please sign in.');
    await startSession(created);
    await audit({ email }, 'Created the first owner account');
  } catch (e) { return fail(friendly(e)); }
  redirect('/admin');
}

// ---------------------------------------------------------------- website content

export async function loadDoc(key) {
  await requireAdmin();
  if (!DOCS[key]) return fail('Unknown section.');
  const { rows } = await query('select draft, published, version, updated_at, updated_by, published_at from site_content where key = $1', [key]);
  const r = rows[0];
  return {
    ok: true,
    draft: withDefaults(key, r?.draft),
    version: r?.version || 0,
    hasDraft: r ? JSON.stringify(r.draft) !== JSON.stringify(r.published) : false,
    updatedAt: r?.updated_at || null, updatedBy: r?.updated_by || '', publishedAt: r?.published_at || null,
  };
}

// publish=false keeps changes private as a draft. Sections marked live always publish.
export async function saveDoc(key, value, version, publish, force = false) {
  const admin = await requireAdmin();
  const def = DOCS[key];
  if (!def) return fail('Unknown section.');
  if (def.ownerOnly && admin.role !== 'owner') return fail('Only an owner can change this section.');
  const { value: cleaned, errors } = sanitize(def.fields, value);
  const clean = def.clean ? def.clean(cleaned) : cleaned;
  if (def.validate) errors.push(...def.validate(clean));
  if (errors.length) return { ok: false, error: errors[0], errors };
  const goLive = Boolean(publish || def.live);
  try {
    const out = await tx(async (c) => {
      const { rows } = await c.query('select version from site_content where key = $1 for update', [key]);
      const cur = rows[0]?.version || 0;
      if (!force && cur !== (version || 0)) return { conflict: true };
      if (!rows[0]) {
        await c.query('insert into site_content (key, draft, published, updated_by, published_at, published_by) values ($1, $2, $3, $4, $5, $6)',
          [key, clean, goLive ? clean : withDefaults(key, null), admin.email, goLive ? new Date() : null, goLive ? admin.email : '']);
      } else if (goLive) {
        await c.query('update site_content set draft = $2, published = $2, version = version + 1, updated_at = now(), updated_by = $3, published_at = now(), published_by = $3 where key = $1', [key, clean, admin.email]);
      } else {
        await c.query('update site_content set draft = $2, version = version + 1, updated_at = now(), updated_by = $3 where key = $1', [key, clean, admin.email]);
      }
      if (goLive) {
        await c.query('insert into content_versions (key, data, created_by) values ($1, $2, $3)', [key, clean, admin.email]);
        await c.query('delete from content_versions where key = $1 and id not in (select id from content_versions where key = $1 order by id desc limit 40)', [key]);
      }
      const v = await c.query('select version from site_content where key = $1', [key]);
      return { version: v.rows[0].version };
    });
    if (out.conflict) return { ok: false, conflict: true, error: 'Someone else saved this section after you opened it (maybe on another device).' };
    await audit(admin, goLive ? 'Published' : 'Saved draft', def.title);
    if (goLive) refreshSite();
    return { ok: true, version: out.version, value: clean, published: goLive };
  } catch (e) { return fail(friendly(e)); }
}

export async function discardDraft(key) {
  const admin = await requireAdmin();
  if (!DOCS[key]) return fail('Unknown section.');
  if (DOCS[key].ownerOnly && admin.role !== 'owner') return fail('Only an owner can change this section.');
  await query('update site_content set draft = published, version = version + 1, updated_at = now(), updated_by = $2 where key = $1', [key, admin.email]);
  await audit(admin, 'Threw away draft', DOCS[key].title);
  return loadDoc(key);
}

export async function listVersions(key) {
  await requireAdmin();
  const { rows } = await query('select id, created_at, created_by from content_versions where key = $1 order by id desc limit 40', [key]);
  return { ok: true, versions: rows.map((r) => ({ id: String(r.id), at: r.created_at, by: r.created_by })) };
}

export async function getVersion(id) {
  await requireAdmin();
  const { rows } = await query('select key, data from content_versions where id = $1', [Number(id) || 0]);
  if (!rows[0]) return fail('That version no longer exists.');
  return { ok: true, key: rows[0].key, data: withDefaults(rows[0].key, rows[0].data) };
}

// ---------------------------------------------------------------- products

export async function listProducts() {
  await requireAdmin();
  const { rows } = await query('select * from products order by status = \'archived\', sort, created_at');
  return rows.map(rowToProduct);
}

export async function saveProduct(id, value, version) {
  const admin = await requireAdmin();
  const { value: clean, errors } = sanitize(PRODUCT_FIELDS, value);
  if (clean.mrp && clean.mrp < clean.price) errors.push('MRP can’t be lower than the selling price. Leave MRP empty if there is none.');
  if (clean.hsn && !/^\d{4}(\d{2}){0,2}$/.test(clean.hsn)) errors.push('HSN code should be 4, 6 or 8 digits.');
  if (clean.trackStock && clean.stock === null) errors.push('Enter how many items are in stock, or switch off stock counting.');
  if (errors.length) return { ok: false, error: errors[0], errors };
  const { slug, ...data } = clean;
  try {
    if (!id) {
      const { rows } = await query(
        "insert into products (slug, data, sort, status, updated_by) values ($1, $2, coalesce((select max(sort) + 1 from products), 0), 'live', $3) returning *",
        [slug, data, admin.email]);
      await audit(admin, 'Added product', clean.name);
      refreshSite();
      return { ok: true, product: rowToProduct(rows[0]) };
    }
    const { rows } = await query(
      'update products set slug = $2, data = $3, version = version + 1, updated_at = now(), updated_by = $4 where id = $1 and version = $5 returning *',
      [id, slug, data, admin.email, version]);
    if (!rows[0]) return { ok: false, conflict: true, error: 'This product was changed somewhere else after you opened it. Reload to see the latest.' };
    await audit(admin, 'Edited product', clean.name);
    refreshSite();
    return { ok: true, product: rowToProduct(rows[0]) };
  } catch (e) { return fail(friendly(e)); }
}

export async function setProductStatus(id, status) {
  const admin = await requireAdmin();
  if (!['live', 'hidden', 'archived'].includes(status)) return fail('Unknown status.');
  const { rows } = await query("update products set status = $2, version = version + 1, updated_at = now(), updated_by = $3 where id = $1 returning data->>'name' as name", [id, status, admin.email]);
  if (!rows[0]) return fail('Product not found.');
  await audit(admin, { live: 'Showed product', hidden: 'Hid product', archived: 'Archived product' }[status], rows[0].name);
  refreshSite();
  return { ok: true };
}

export async function duplicateProduct(id) {
  const admin = await requireAdmin();
  try {
    const { rows } = await query('select * from products where id = $1', [id]);
    if (!rows[0]) return fail('Product not found.');
    const base = rows[0].slug.replace(/-copy(-\d+)?$/, '');
    let slug = `${base}-copy`; let n = 2;
    while ((await query('select 1 from products where slug = $1', [slug])).rows.length) slug = `${base}-copy-${n++}`;
    const data = { ...rows[0].data, name: `${rows[0].data.name} (copy)` };
    const r = await query("insert into products (slug, data, sort, status, updated_by) values ($1, $2, $3, 'hidden', $4) returning id", [slug, data, rows[0].sort + 1, admin.email]);
    await audit(admin, 'Duplicated product', rows[0].data.name);
    return { ok: true, id: r.rows[0].id };
  } catch (e) { return fail(friendly(e)); }
}

export async function moveProduct(id, dir) {
  const admin = await requireAdmin();
  await tx(async (c) => {
    const { rows } = await c.query("select id from products where status <> 'archived' order by sort, created_at for update");
    const ids = rows.map((r) => r.id);
    const i = ids.indexOf(id); const j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await c.query('update products p set sort = v.k - 1 from unnest($1::uuid[]) with ordinality as v(id, k) where p.id = v.id', [ids]);
  });
  await audit(admin, 'Changed product order');
  refreshSite();
  return { ok: true };
}

export async function deleteProduct(id) {
  const admin = await requireAdmin();
  const { rows } = await query("delete from products where id = $1 and status = 'archived' returning data->>'name' as name", [id]);
  if (!rows[0]) return fail('Only archived products can be deleted for good.');
  await audit(admin, 'Deleted product for good', rows[0].name);
  return { ok: true };
}

// ---------------------------------------------------------------- offers

export async function listOffers() {
  await requireAdmin();
  const { rows } = await query(`select o.*, (select count(*)::int from orders where coupon_code = o.code and status in ('paid', 'partially_refunded')) as uses
                                   from offers o order by created_at desc`);
  return rows.map(rowToOffer);
}

export async function saveOffer(id, value, version) {
  const admin = await requireAdmin();
  const { value: o, errors } = sanitize(OFFER_FIELDS, value);
  if (o.kind === 'percent' && o.value > 90) errors.push('A percent discount can be at most 90%.');
  if (o.startsAt && o.endsAt && new Date(o.endsAt) <= new Date(o.startsAt)) errors.push('The end must be after the start.');
  if (errors.length) return { ok: false, error: errors[0], errors };
  const vals = [o.name, o.kind, o.value, o.code, o.minOrder || 0, o.productSlugs, o.startsAt || null, o.endsAt || null, o.active, o.badge, admin.email, o.maxUses || null, Boolean(o.oncePerCustomer), o.showCode !== false];
  try {
    let row;
    if (!id) {
      ({ rows: [row] } = await query('insert into offers (name, kind, value, code, min_order, product_slugs, starts_at, ends_at, active, badge, updated_by, max_uses, once_per_customer, show_code) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) returning *', vals));
      await audit(admin, 'Created offer', o.name);
    } else {
      ({ rows: [row] } = await query('update offers set name=$1, kind=$2, value=$3, code=$4, min_order=$5, product_slugs=$6, starts_at=$7, ends_at=$8, active=$9, badge=$10, updated_by=$11, max_uses=$12, once_per_customer=$13, show_code=$14, updated_at=now(), version=version+1 where id=$15 and version=$16 returning *', [...vals, id, version]));
      if (!row) return { ok: false, conflict: true, error: 'This offer was changed somewhere else after you opened it. Reload to see the latest.' };
      await audit(admin, 'Edited offer', o.name);
    }
    refreshSite();
    return { ok: true, offer: rowToOffer(row) };
  } catch (e) { return fail(friendly(e)); }
}

export async function toggleOffer(id, active) {
  const admin = await requireAdmin();
  const { rows } = await query('update offers set active = $2, updated_at = now(), updated_by = $3, version = version + 1 where id = $1 returning name', [id, !!active, admin.email]);
  if (!rows[0]) return fail('Offer not found.');
  await audit(admin, active ? 'Switched on offer' : 'Switched off offer', rows[0].name);
  refreshSite();
  return { ok: true };
}

export async function deleteOffer(id) {
  const admin = await requireAdmin();
  const { rows } = await query('delete from offers where id = $1 returning name', [id]);
  if (!rows[0]) return fail('Offer not found.');
  await audit(admin, 'Deleted offer', rows[0].name);
  refreshSite();
  return { ok: true };
}

// ---------------------------------------------------------------- photos

const sniff = (b) => {
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return ['image/webp', 'webp'];
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return ['image/png', 'png'];
  return null;
};

// Newest first, 200 at a time ("Show more" asks for the next 200).
const MEDIA_PAGE = 200;
export async function listMedia(offset = 0) {
  await requireAdmin();
  const from = Math.max(0, Math.min(1_000_000, Number(offset) || 0));
  const { rows } = await query('select id, url, name, width, height, size, created_at from media order by created_at desc, id limit $1 offset $2', [MEDIA_PAGE, from]);
  return rows;
}

// Numbers for the Usage page: how full the free storage is.
export async function usageStats() {
  await requireAdmin();
  const [p, o, m, t, d] = await Promise.all([
    query("select count(*) filter (where status = 'live')::int as live, count(*) filter (where status = 'hidden')::int as hidden, count(*) filter (where status = 'archived')::int as archived from products"),
    query('select count(*)::int as n, count(*) filter (where code is not null)::int as codes from offers'),
    query('select count(*)::int as n, coalesce(sum(size), 0)::bigint as bytes from media'),
    query('select count(*)::int as n from admins where not disabled'),
    query('select pg_database_size(current_database())::bigint as bytes'),
  ]);
  return {
    products: p.rows[0], offers: o.rows[0], team: t.rows[0].n,
    photos: { count: m.rows[0].n, bytes: Number(m.rows[0].bytes) },
    databaseBytes: Number(d.rows[0].bytes),
  };
}

export async function uploadMedia(form) {
  const admin = await requireAdmin();
  if (!storageReady()) return fail('Photo storage is not connected yet.');
  const file = form.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') return fail('Choose a photo first.');
  if (file.size > 4 * 1024 * 1024) return fail('That photo is too big. Please use one under 4 MB.');
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) return fail('Only JPG, PNG or WebP photos can be uploaded.');
  const name = String(form.get('name') || 'photo').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 40) || 'photo';
  try {
    const blob = await savePhoto(`treya-media/${name}.${kind[1]}`, buf, kind[0]);
    const w = Math.min(20000, Math.max(0, Number(form.get('width')) || 0)) || null;
    const h = Math.min(20000, Math.max(0, Number(form.get('height')) || 0)) || null;
    const { rows } = await query('insert into media (url, pathname, name, width, height, size, created_by) values ($1,$2,$3,$4,$5,$6,$7) returning id, url, name, width, height, size, created_at', [blob.url, blob.pathname, name, w, h, buf.length, admin.email]);
    await audit(admin, 'Uploaded photo', name);
    return { ok: true, media: rows[0] };
  } catch (e) { return fail(friendly(e)); }
}

export async function mediaUsage(url) {
  await requireAdmin();
  const like = `%${String(url).replace(/[%_\\]/g, '\\$&')}%`;
  const a = await query('select key from site_content where draft::text like $1 or published::text like $1', [like]);
  const b = await query("select data->>'name' as name from products where data::text like $1", [like]);
  return [...a.rows.map((r) => DOCS[r.key]?.title || r.key), ...b.rows.map((r) => `Product: ${r.name}`)];
}

export async function deleteMedia(id, force = false) {
  const admin = await requireAdmin();
  const { rows } = await query('select url, name from media where id = $1', [id]);
  if (!rows[0]) return fail('Photo not found.');
  const used = await mediaUsage(rows[0].url);
  if (used.length && !force) return { ok: false, used, error: `This photo is used in: ${used.join(', ')}.` };
  try {
    await removePhoto(rows[0].url);
    await query('delete from media where id = $1', [id]);
    await audit(admin, 'Deleted photo', rows[0].name);
    return { ok: true };
  } catch (e) { return fail(friendly(e)); }
}

// ---------------------------------------------------------------- team (owner only)

export async function listTeam() {
  await requireAdmin('owner');
  const { rows } = await query('select id, email, name, role, disabled, totp_enabled, must_change_password, created_at, last_login_at from admins order by created_at');
  return rows;
}

export async function addTeamMember(_prev, form) {
  const admin = await requireAdmin('owner');
  const email = String(form.get('email') || '').trim().toLowerCase().slice(0, 120);
  const name = String(form.get('name') || '').trim().slice(0, 60);
  const role = form.get('role') === 'owner' ? 'owner' : 'editor';
  const password = String(form.get('password') || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email.');
  const problem = passwordProblem(password, email);
  if (problem) return fail(`Temporary password: ${problem}`);
  try {
    await query('insert into admins (email, name, role, password_hash, must_change_password) values ($1,$2,$3,$4,true)', [email, name, role, await hashPassword(password)]);
    await audit(admin, 'Gave access', `${email} (${role})`);
    revalidatePath('/admin/team');
    return { ok: true, message: `${email} can now sign in with the temporary password. They will be asked to choose their own.` };
  } catch (e) { return fail(friendly(e)); }
}

export async function updateTeamMember(id, changes) {
  const admin = await requireAdmin('owner');
  try {
    if (changes.role) await query('update admins set role = $2 where id = $1', [id, changes.role === 'owner' ? 'owner' : 'editor']);
    if (typeof changes.disabled === 'boolean') {
      if (id === admin.id && changes.disabled) return fail('You can’t switch off your own access.');
      await query('update admins set disabled = $2 where id = $1', [id, changes.disabled]);
      if (changes.disabled) await query('delete from sessions where admin_id = $1', [id]);
    }
    await audit(admin, 'Changed access', id, changes);
    revalidatePath('/admin/team');
    return { ok: true };
  } catch (e) { return fail(friendly(e)); }
}

export async function removeTeamMember(id) {
  const admin = await requireAdmin('owner');
  if (id === admin.id) return fail('You can’t remove yourself.');
  try {
    const { rows } = await query('delete from admins where id = $1 returning email', [id]);
    if (rows[0]) await audit(admin, 'Removed access', rows[0].email);
    revalidatePath('/admin/team');
    return { ok: true };
  } catch (e) { return fail(friendly(e)); }
}

export async function resetTeamPassword(id, password) {
  const admin = await requireAdmin('owner');
  const { rows } = await query('select email from admins where id = $1', [id]);
  if (!rows[0]) return fail('Person not found.');
  const problem = passwordProblem(password, rows[0].email);
  if (problem) return fail(problem);
  await query('update admins set password_hash = $2, must_change_password = true, totp_enabled = false, totp_secret = null where id = $1', [id, await hashPassword(password)]);
  await query('delete from sessions where admin_id = $1', [id]);
  await audit(admin, 'Reset password', rows[0].email);
  return { ok: true };
}

// ---------------------------------------------------------------- own account

export async function changePasswordAction(_prev, form) {
  const admin = await requireAdmin(undefined, { allowTemp: true });
  const current = String(form.get('current') || '');
  const next = String(form.get('next') || '');
  const key = `pw:${admin.email}`;
  if (await tooManyAttempts(key)) return fail('Too many tries. Please wait 15 minutes and try again.');
  const { rows } = await query('select password_hash from admins where id = $1', [admin.id]);
  if (!(await verifyPassword(current, rows[0].password_hash))) { await recordFailure(key); return fail('Your current password is not right.'); }
  if (next === current) return fail('Choose a new password that is different from the old one.');
  const problem = passwordProblem(next, admin.email);
  if (problem) return fail(problem);
  await query('update admins set password_hash = $2, must_change_password = false where id = $1', [admin.id, await hashPassword(next)]);
  await query('delete from sessions where admin_id = $1 and token_hash <> $2', [admin.id, await currentSessionHash()]);
  await audit(admin, 'Changed own password');
  return { ok: true, message: 'Password changed. Other devices were signed out.' };
}

export async function startTotp() {
  const admin = await requireAdmin();
  const secret = newSecret();
  await query('update admins set totp_secret = $2 where id = $1 and not totp_enabled', [admin.id, secret]);
  const qr = await QRCode.toString(otpauthUrl(secret, admin.email), { type: 'svg', margin: 1, width: 220 });
  return { ok: true, qr, secret };
}

export async function confirmTotp(code) {
  const admin = await requireAdmin();
  const key = `totp-setup:${admin.email}`;
  if (await tooManyAttempts(key)) return fail('Too many tries. Please wait 15 minutes and try again.');
  const { rows } = await query('select totp_secret from admins where id = $1', [admin.id]);
  if (!rows[0]?.totp_secret || !verifyCode(rows[0].totp_secret, code)) { await recordFailure(key); return fail('That code is not right. Try the newest code in the app.'); }
  await query('update admins set totp_enabled = true where id = $1', [admin.id]);
  await query('delete from sessions where admin_id = $1 and token_hash <> $2', [admin.id, await currentSessionHash()]);
  await audit(admin, 'Turned on 2-step sign in');
  return { ok: true };
}

export async function disableTotp(password) {
  const admin = await requireAdmin();
  const key = `pw:${admin.email}`;
  if (await tooManyAttempts(key)) return fail('Too many tries. Please wait 15 minutes and try again.');
  const { rows } = await query('select password_hash from admins where id = $1', [admin.id]);
  if (!(await verifyPassword(String(password || ''), rows[0].password_hash))) { await recordFailure(key); return fail('Your password is not right.'); }
  await query('update admins set totp_enabled = false, totp_secret = null where id = $1', [admin.id]);
  await audit(admin, 'Turned off 2-step sign in');
  return { ok: true };
}

export async function signOutEverywhere() {
  const admin = await requireAdmin(undefined, { allowTemp: true });
  await query('delete from sessions where admin_id = $1', [admin.id]);
  await audit(admin, 'Signed out on all devices');
  await endSession();
  redirect('/admin/login');
}

export async function listActivity() {
  await requireAdmin('owner');
  const { rows } = await query('select at, actor, action, target from audit_log order by id desc limit 200');
  return rows;
}


// ---------------------------------------------------------------- orders

const ORDER_STATUSES = ['pending', 'paid', 'failed', 'abandoned', 'refunded', 'partially_refunded', 'cod'];
const FULFILMENT = ['new', 'packed', 'shipped', 'delivered', 'cancelled'];

export async function listOrders(filter = 'paid', search = '', offset = 0) {
  await requireAdmin();
  const where = [];
  const args = [];
  if (filter === 'to-ship') where.push("status in ('paid', 'partially_refunded', 'cod') and fulfilment in ('new', 'packed') and not test");
  else if (filter === 'on-the-way') where.push("status in ('paid', 'partially_refunded', 'cod') and fulfilment = 'shipped' and not test");
  else if (ORDER_STATUSES.includes(filter)) { args.push(filter); where.push(`status = $${args.length}`); }
  const s = String(search || '').trim().slice(0, 60);
  if (s) {
    args.push(`%${s.replace(/[%_\\]/g, '\\$&')}%`);
    where.push(`(number ilike $${args.length} or customer->>'name' ilike $${args.length} or customer->>'phone' ilike $${args.length} or customer->>'email' ilike $${args.length})`);
  }
  args.push(Math.max(0, Math.min(1_000_000, Number(offset) || 0)));
  const { rows } = await query(
    `select id, number, status, fulfilment, customer->>'name' as name, customer->>'city' as city, total, created_at, paid_at, test, risk, inventory_review
       from orders ${where.length ? `where ${where.join(' and ')}` : ''} order by created_at desc limit 100 offset $${args.length}`, args);
  return rows;
}

export async function getOrder(id) {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) return null;
  const { rows } = await query('select * from orders where id = $1', [id]);
  if (!rows[0]) return null;
  const { view_token, ip, ...o } = rows[0];
  // The customer's own order page, so the team can send it with a shipping update.
  return { ...o, customer_path: `/checkout/success/?o=${encodeURIComponent(o.number)}&t=${encodeURIComponent(view_token)}` };
}

const oneLine = (v, max) => String(v ?? '').replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export async function updateOrder(id, changes) {
  const admin = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) return fail('Order not found.');
  const fulfilment = FULFILMENT.includes(changes?.fulfilment) ? changes.fulfilment : null;
  const note = String(changes?.note ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, 1000);
  const courier = oneLine(changes?.courier, 60);
  const trackingNumber = oneLine(changes?.trackingNumber, 60);
  const rawUrl = String(changes?.trackingUrl ?? '').trim();
  let trackingUrl = '';
  if (rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== 'https:' || u.username || u.password) throw new Error('bad');
      trackingUrl = u.toString().slice(0, 400);
    } catch { return fail('The tracking link must be a full https:// address from the courier.'); }
  }
  let soldOut = false;
  let collected = false;
  const out = await tx(async (c) => {
    const { rows } = await c.query('select id, number, status, fulfilment, items, stock_taken, stock_lines, test from orders where id = $1 for update', [id]);
    const o = rows[0];
    if (!o) return null;
    const paid = o.status === 'paid' || o.status === 'partially_refunded' || o.status === 'cod';
    const next = fulfilment && paid ? fulfilment : o.fulfilment;
    if (o.test && ['packed', 'shipped'].includes(next) && !['packed','shipped'].includes(o.fulfilment)) return { testShipping: true };
    // Cancelling puts the items back on the stock count; undoing a cancel takes them again.
    const restock = next === 'cancelled' && o.fulfilment !== 'cancelled' && o.stock_taken;
    if (restock) await returnStock(c, o);
    if (next !== 'cancelled' && o.fulfilment === 'cancelled' && !o.stock_taken && (o.status === 'paid' || o.status === 'cod')) soldOut = await takeStock(c, o);
    // Cash on delivery: once delivered, the courier has collected the money, so it counts as paid.
    if (o.status === 'cod' && next === 'delivered') {
      await c.query("update orders set status = 'paid', paid_at = coalesce(paid_at, now()) where id = $1", [id]);
      collected = true;
    }
    await c.query(
      `update orders set fulfilment = $2, note = $3, courier = $4, tracking_number = $5, tracking_url = $6,
              inventory_review = inventory_review and not ($2 <> fulfilment and $2 in ('packed', 'shipped', 'delivered', 'cancelled')),
              packed_at = case when $2 in ('packed', 'shipped', 'delivered') then coalesce(packed_at, now()) else packed_at end,
              shipped_at = case when $2 in ('shipped', 'delivered') then coalesce(shipped_at, now()) else shipped_at end,
              delivered_at = case when $2 = 'delivered' then coalesce(delivered_at, now()) else delivered_at end, updated_at = now()
        where id = $1`, [id, next, note, courier, trackingNumber, trackingUrl]);
    return { number: o.number, fulfilment: next, restocked: restock };
  });
  if (!out) return fail('Order not found.');
  if (out.testShipping) return fail('Test orders cannot be sent to customers.');
  if (collected) await afterPaid(id).catch((e) => logError('invoice after cash on delivery', e));
  await audit(admin, 'Updated order', `${out.number} · ${out.fulfilment}${collected ? ' · cash collected' : ''}`);
  if (out.restocked || soldOut) refreshSite();
  return { ok: true, fulfilment: out.fulfilment, restocked: out.restocked };
}

// Refund through Razorpay. Owners only. The money goes back to the customer's original
// payment method; Razorpay then confirms it and the order updates again from the webhook.
export async function refundOrder(id, rupees, reason) {
  const admin = await requireAdmin('owner');
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) return fail('Order not found.');
  if (!paymentsConfigured()) return fail('Razorpay is not connected, so refunds can only be made in the Razorpay dashboard.');
  if (await rateLimited(`refund:${admin.id}`, 10, 15)) return fail('Too many refunds in a short time. Please wait a few minutes.');
  const amount = Math.round(Number(rupees) * 100);
  const { rows } = await query('select number, status, amount_paise, refunded_paise, razorpay_payment_id, test from orders where id = $1', [id]);
  let o = rows[0];
  if (!o || o.test !== testMode() || !o.razorpay_payment_id || !['paid', 'partially_refunded'].includes(o.status)) return fail('Only paid orders can be refunded.');
  // One refund at a time for an order. The hold ends by itself after two minutes.
  const hold = await query("update orders set refund_lock_until = now() + interval '2 minutes' where id = $1 and (refund_lock_until is null or refund_lock_until < now()) returning id", [id]);
  if (!hold.rowCount) return fail('A refund for this order is already being made. Wait two minutes, then check the amount refunded.');
  let keepHold = false;
  try {
    o = (await query('select number, status, amount_paise, refunded_paise, razorpay_payment_id, test, refund_pending_total from orders where id = $1', [id])).rows[0];
    if (!o || !['paid', 'partially_refunded'].includes(o.status)) return fail('Only paid orders can be refunded.');
    if (o.refund_pending_total != null) return fail('An earlier refund is pending or its outcome is unknown. Check Razorpay and wait for the processed webhook; do not send another refund.');
    // Ask Razorpay what is already refunded, so a refund made there, or one whose answer was
    // lost, is not sent a second time.
    let before;
    try {
      before = Number((await fetchPayment(o.razorpay_payment_id)).amount_refunded) || 0;
    } catch (e) {
      logError('refund check', e);
      return fail('Could not reach Razorpay, so no refund was sent. Please try again.');
    }
    if (before > o.refunded_paise) {
      await markRefunded(o.razorpay_payment_id, before);
      return fail(`Razorpay shows ₹ ${(before / 100).toLocaleString('en-IN')} already refunded on this order. Nothing new was sent. Check the amount, then try again.`);
    }
    const left = o.amount_paise - o.refunded_paise;
    if (!(amount >= 100) || amount > left) return fail(`Enter an amount between ₹ 1 and ₹ ${(left / 100).toLocaleString('en-IN')}.`);
    let refund;
    // Persist the reservation before sending money; a crash or timeout cannot permit a duplicate.
    const reservation = await query('update orders set refund_pending_total = $2 where id = $1 and refund_pending_total is null and refunded_paise = $3 returning id', [id, o.refunded_paise + amount, o.refunded_paise]);
    if (!reservation.rowCount) return fail('The order changed. Refresh it and check the refund amount.');
    try {
      refund = await refundPayment(o.razorpay_payment_id, amount, { treya_order: o.number, reason: oneLine(reason, 200) || 'Refund' });
    } catch (e) {
      logError('refund', e);
      if (e?.status === 400 || e?.status === 401 || e?.status === 403 || e?.status === 404) {
        await query('update orders set refund_pending_total = null where id = $1 and refund_pending_total = $2', [id, o.refunded_paise + amount]);
        return fail(`Razorpay did not accept the refund: ${String(e?.data?.error?.description || 'please try again or use the Razorpay dashboard').slice(0, 200)}`);
      }
      keepHold = true;
      return fail('Razorpay did not answer, so the refund may or may not have gone through. Check the Razorpay dashboard before trying again.');
    }
    const done = Number(refund?.amount);
    if (refund?.status !== 'processed' || done !== amount) {
      await audit(admin, 'Refund awaiting confirmation', o.number, { refund: String(refund?.id || '').slice(0, 40) });
      return fail('Refund submitted; Razorpay has not confirmed processing yet. Do not retry. Check the dashboard and wait for the webhook.');
    }
    await markRefunded(o.razorpay_payment_id, o.refunded_paise + done, { log: false });
    await audit(admin, 'Refunded order', `${o.number} · ₹ ${(done / 100).toLocaleString('en-IN')}`, { refund: String(refund?.id || '').slice(0, 40), reason: oneLine(reason, 200) });
    return { ok: true, refunded: done };
  } finally {
    if (!keepHold) await query('update orders set refund_lock_until = null where id = $1', [id]).catch((e) => logError('refund hold', e));
  }
}

// People who have paid for an order, grouped by mobile number.
export async function listCustomers(search = '', offset = 0) {
  await requireAdmin();
  const args = [];
  let where = '';
  const s = String(search || '').trim().slice(0, 60);
  if (s) {
    args.push(`%${s.replace(/[%_\\]/g, '\\$&')}%`);
    where = "and (customer->>'name' ilike $1 or customer->>'phone' ilike $1 or customer->>'email' ilike $1 or customer->>'city' ilike $1)";
  }
  args.push(Math.max(0, Math.min(1_000_000, Number(offset) || 0)));
  const { rows } = await query(
    `select customer->>'phone' as phone,
            (array_agg(customer->>'name' order by created_at desc))[1] as name,
            (array_agg(customer->>'email' order by created_at desc))[1] as email,
            (array_agg(customer->>'city' order by created_at desc))[1] as city,
            (array_agg(customer->>'state' order by created_at desc))[1] as state,
            count(*)::int as orders, sum(total - refunded_paise / 100)::int as spent, max(paid_at) as last_order
       from orders where status in ('paid', 'partially_refunded', 'refunded')${realOnly()} ${where}
      group by customer->>'phone' order by max(paid_at) desc limit 100 offset $${args.length}`, args);
  return rows;
}

export async function orderStats() {
  await requireAdmin();
  const { rows } = await query(`select
      count(*) filter (where status in ('paid', 'partially_refunded', 'cod') and fulfilment in ('new', 'packed') and not test)::int as to_ship,
      count(*) filter (where status = 'paid' and paid_at > now() - interval '1 day')::int as today,
      coalesce(sum(total) filter (where status in ('paid', 'partially_refunded') and paid_at > date_trunc('month', now())${realOnly()}), 0)::int as month_sales
    from orders`);
  return rows[0];
}

// Sales for the dashboard. "Today" is the day in Indian time.
export async function salesSummary() {
  await requireAdmin();
  const { rows } = await query(`with o as (
      select total - refunded_paise / 100 as net, paid_at from orders
       where status in ('paid', 'partially_refunded', 'refunded') and paid_at > now() - interval '31 days'${realOnly()}),
    d as (select (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') as start)
    select
      coalesce(sum(net) filter (where paid_at >= (select start from d)), 0)::int as today,
      count(*) filter (where paid_at >= (select start from d))::int as today_orders,
      coalesce(sum(net) filter (where paid_at > now() - interval '7 days'), 0)::int as week,
      count(*) filter (where paid_at > now() - interval '7 days')::int as week_orders,
      coalesce(sum(net) filter (where paid_at > now() - interval '30 days'), 0)::int as month,
      count(*) filter (where paid_at > now() - interval '30 days')::int as month_orders
    from o`);
  return rows[0];
}
