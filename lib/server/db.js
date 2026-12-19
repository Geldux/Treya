import 'server-only';
import pg from 'pg';
import { ON_CLOUDFLARE, cfRequest } from './hosting';

// One small connection pool per server instance. DATABASE_URL comes from the Neon
// integration on Vercel. Without it the public site falls back to the built-in content
// in lib/defaults.js and the admin panel explains that no database is connected.
const SCHEMA = 'treya_site';
// The direct (unpooled) address is preferred: the pooled one cannot keep a search_path.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

export const dbConfigured = () => Boolean(url);

let pool;
let ready;
let migrated = false;

function makePool() {
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes('host=/');
  return new pg.Pool({
    // Neon's address says sslmode=require; spell out the full certificate check it already gets.
    connectionString: url.replace(/sslmode=(prefer|require|verify-ca)\b/, 'sslmode=verify-full'),
    max: 3,
    idleTimeoutMillis: ON_CLOUDFLARE ? 1_000 : 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: local ? false : { rejectUnauthorized: true },
    options: `-c search_path=${SCHEMA},public`,
  });
}

// On Cloudflare a connection can't be shared between two visitors' requests, so each
// request gets its own small pool (kept on that request and dropped with it).
const requestPools = new WeakMap();
function getPool() {
  if (ON_CLOUDFLARE) {
    const ctx = cfRequest();
    if (ctx) {
      let p = requestPools.get(ctx);
      if (!p) { p = makePool(); requestPools.set(ctx, p); }
      return p;
    }
    return makePool();
  }
  if (!pool) pool = makePool();
  return pool;
}

// Every table lives in its own schema so nothing else in the database is touched.
// Statements are idempotent and run once per server instance, under an advisory lock.
const MIGRATION = `
create schema if not exists ${SCHEMA};
set search_path to ${SCHEMA}, public;

create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null default '',
  role text not null check (role in ('owner','editor')),
  password_hash text not null,
  must_change_password boolean not null default false,
  totp_secret text,
  totp_enabled boolean not null default false,
  disabled boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists sessions (
  token_hash text primary key,
  admin_id uuid not null references admins(id) on delete cascade,
  mfa_pending boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  user_agent text not null default '',
  ip text not null default ''
);
create index if not exists sessions_admin_idx on sessions(admin_id);

create table if not exists login_attempts (
  id bigint generated always as identity primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists login_attempts_key_idx on login_attempts(key, at);

create table if not exists site_content (
  key text primary key,
  draft jsonb not null,
  published jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text not null default '',
  published_at timestamptz,
  published_by text not null default ''
);

create table if not exists content_versions (
  id bigint generated always as identity primary key,
  key text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  created_by text not null default ''
);
create index if not exists content_versions_key_idx on content_versions(key, created_at desc);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  data jsonb not null,
  status text not null default 'live' check (status in ('live','hidden','archived')),
  sort integer not null default 0,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);

create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('percent','flat')),
  value integer not null check (value > 0),
  code text unique check (code is null or code ~ '^[A-Z0-9_-]{3,24}$'),
  min_order integer not null default 0 check (min_order >= 0),
  product_slugs text[] not null default '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  badge text not null default '',
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text not null default '',
  check (kind <> 'percent' or value <= 90),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  pathname text not null,
  name text not null default '',
  width integer,
  height integer,
  size integer,
  created_at timestamptz not null default now(),
  created_by text not null default ''
);

create table if not exists audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null default '',
  action text not null,
  target text not null default '',
  detail jsonb
);
create index if not exists audit_log_at_idx on audit_log(at desc);

create sequence if not exists order_number_seq start 1001;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  view_token text not null,
  status text not null default 'pending' check (status in ('pending','paid','failed','abandoned','refunded','partially_refunded','cod')),
  fulfilment text not null default 'new' check (fulfilment in ('new','packed','shipped','delivered','cancelled')),
  customer jsonb not null,
  items jsonb not null,
  subtotal integer not null,
  discount integer not null default 0,
  shipping integer not null default 0,
  total integer not null check (total > 0),
  amount_paise integer not null check (amount_paise > 0),
  coupon_code text,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  payment_method text not null default '',
  failure_reason text not null default '',
  refunded_paise integer not null default 0,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz,
  ip text not null default ''
);
create index if not exists orders_created_idx on orders(created_at desc);
create index if not exists orders_status_idx on orders(status, created_at desc);

alter table offers add column if not exists max_uses integer check (max_uses is null or max_uses > 0);
alter table offers add column if not exists once_per_customer boolean not null default false;
alter table offers add column if not exists show_code boolean not null default true;

alter table orders add column if not exists tax jsonb;
alter table orders add column if not exists tax_paise integer not null default 0;
alter table orders add column if not exists invoice_number text unique;
alter table orders add column if not exists invoiced_at timestamptz;
alter table orders add column if not exists courier text not null default '';
alter table orders add column if not exists tracking_number text not null default '';
alter table orders add column if not exists tracking_url text not null default '';
alter table orders add column if not exists shipped_at timestamptz;
alter table orders add column if not exists stock_taken boolean not null default false;
alter table orders add column if not exists test boolean not null default false;
alter table orders add column if not exists packed_at timestamptz;
alter table orders add column if not exists delivered_at timestamptz;
alter table orders add column if not exists prepaid_discount integer not null default 0;
-- Cash on delivery orders wait in 'cod' until the parcel is delivered and the cash collected.
do $cod$ begin
  if exists (select 1 from pg_constraint where conname = 'orders_status_check' and pg_get_constraintdef(oid) not like '%cod%') then
    alter table orders drop constraint orders_status_check;
    alter table orders add constraint orders_status_check check (status in ('pending','paid','failed','abandoned','refunded','partially_refunded','cod'));
  end if;
end $cod$;
create index if not exists orders_cod_idx on orders (created_at desc) where status = 'cod';
-- Reasons to check a cash on delivery order before shipping it (see lib/server/risk.js).
alter table orders add column if not exists risk jsonb not null default '[]'::jsonb;
create index if not exists orders_cod_phone_idx on orders ((customer->>'phone')) where status = 'cod';
create index if not exists orders_ip_idx on orders (ip, created_at desc);
create index if not exists orders_phone_idx on orders ((customer->>'phone')) where status in ('paid', 'partially_refunded', 'refunded');

create table if not exists invoice_counters (
  fy text primary key,
  last integer not null default 0
);

create table if not exists payment_events (
  event_id text primary key,
  event text not null,
  received_at timestamptz not null default now()
);

create or replace function guard_last_owner() returns trigger language plpgsql as $$
begin
  if old.role = 'owner' and not old.disabled and (tg_op = 'DELETE' or new.role <> 'owner' or new.disabled) then
    if (select count(*) from admins where role = 'owner' and not disabled and id <> old.id) = 0 then
      raise exception 'LAST_OWNER';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists admins_last_owner on admins;
create trigger admins_last_owner before update or delete on admins for each row execute function guard_last_owner();
`;

async function migrate() {
  const client = await getPool().connect();
  try {
    await client.query('select pg_advisory_lock(727401)');
    await client.query(MIGRATION);
    await seedIfEmpty(client);
  } finally {
    await client.query('select pg_advisory_unlock(727401)').catch(() => {});
    client.release();
  }
}

// First run only: copy the built-in products into the database so the admin starts
// with what the site already shows. Content documents need no seed: a missing document
// is read from lib/defaults.js until the admin first saves it.
async function seedIfEmpty(client) {
  const { rows } = await client.query('select count(*)::int as n from products');
  if (rows[0].n > 0) return;
  const { defaultProducts } = await import('../defaults.js');
  let sort = 0;
  for (const p of defaultProducts) {
    const { slug, ...data } = p;
    await client.query('insert into products (slug, data, sort, updated_by) values ($1, $2, $3, $4) on conflict (slug) do nothing', [slug, data, sort++, 'setup']);
  }
}

export async function db() {
  if (!dbConfigured()) throw new Error('NO_DATABASE');
  if (ON_CLOUDFLARE) {
    // A promise started in one request can't be awaited from another on Cloudflare, so each
    // request runs the (safe to repeat, locked) setup itself until one has finished it.
    if (!migrated) { await migrate(); migrated = true; }
    return getPool();
  }
  if (!ready) ready = migrate().catch((e) => { ready = undefined; throw e; });
  await ready;
  return getPool();
}

export async function query(text, params) {
  const p = await db();
  return p.query(text, params);
}

export async function tx(fn) {
  const p = await db();
  const client = await p.connect();
  try {
    await client.query('begin');
    const out = await fn(client);
    await client.query('commit');
    return out;
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
