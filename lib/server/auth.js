import 'server-only';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { query, dbConfigured } from './db';

const scrypt = promisify(crypto.scrypt);
const PROD = process.env.NODE_ENV === 'production';
export const COOKIE = PROD ? '__Host-treya_admin' : 'treya_admin';
const IDLE_DAYS = 7;
const MAX_DAYS = 30;

// ---- passwords (scrypt, random salt, constant time compare) ----
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw.normalize('NFKC'), salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}
export async function verifyPassword(pw, stored) {
  try {
    const [alg, N, r, p, salt, hash] = String(stored).split('$');
    if (alg !== 'scrypt') return false;
    const expected = Buffer.from(hash, 'base64');
    const key = await scrypt(pw.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 });
    return crypto.timingSafeEqual(key, expected);
  } catch { return false; }
}
// Used when an email is unknown, so a wrong email takes as long as a wrong password.
const DUMMY = 'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');
export const burnTime = (pw) => verifyPassword(pw || 'x', DUMMY);

export function passwordProblem(pw, email = '') {
  if (typeof pw !== 'string' || pw.length < 10) return 'Use at least 10 characters.';
  if (pw.length > 200) return 'That password is too long.';
  if (email && pw.toLowerCase().includes(email.split('@')[0].toLowerCase())) return 'Don’t use your email name in the password.';
  if (/^(.)\1+$/.test(pw) || ['password123', '1234567890', 'qwertyuiop'].includes(pw.toLowerCase())) return 'That password is too easy to guess.';
  return '';
}

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const safeEqual = (a, b) => {
  const x = Buffer.from(sha256(String(a))); const y = Buffer.from(sha256(String(b)));
  return crypto.timingSafeEqual(x, y);
};

async function clientInfo() {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || '';
  return { ip: ip.slice(0, 64), ua: (h.get('user-agent') || '').slice(0, 200) };
}

// ---- rate limit: 5 wrong tries per email and 20 per network in 15 minutes ----
export async function tooManyAttempts(email) {
  const { ip } = await clientInfo();
  const { rows } = await query(
    `select count(*) filter (where key = $1)::int as e, count(*) filter (where key = $2)::int as i
       from login_attempts where at > now() - interval '15 minutes' and key in ($1, $2)`,
    [`email:${email}`, `ip:${ip}`],
  );
  return rows[0].e >= 5 || rows[0].i >= 20;
}
export async function recordFailure(email) {
  const { ip } = await clientInfo();
  await query('insert into login_attempts (key) values ($1), ($2)', [`email:${email}`, `ip:${ip}`]);
  await query("delete from login_attempts where at < now() - interval '1 day'");
}
export async function clearFailures(email) {
  await query('delete from login_attempts where key = $1', [`email:${email}`]);
}

// ---- sessions: random token in an httpOnly cookie, only its hash is stored ----
export async function startSession(adminId, { mfaPending = false } = {}) {
  const token = crypto.randomBytes(32).toString('base64url');
  const { ip, ua } = await clientInfo();
  await query(
    `insert into sessions (token_hash, admin_id, mfa_pending, expires_at, user_agent, ip)
     values ($1, $2, $3, now() + ($4 || ' days')::interval, $5, $6)`,
    [sha256(token), adminId, mfaPending, mfaPending ? '0.01' : String(IDLE_DAYS), ua, ip],
  );
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: PROD, sameSite: 'lax', path: '/', maxAge: mfaPending ? 900 : IDLE_DAYS * 86400 });
}

async function readSession({ allowPending = false } = {}) {
  if (!dbConfigured()) return null;
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const hash = sha256(token);
  const { rows } = await query(
    `select s.token_hash, s.mfa_pending, s.last_seen_at, s.created_at, a.id, a.email, a.name, a.role,
            a.must_change_password, a.totp_enabled
       from sessions s join admins a on a.id = s.admin_id
      where s.token_hash = $1 and s.expires_at > now() and not a.disabled
        and s.created_at > now() - interval '${MAX_DAYS} days'`,
    [hash],
  );
  const s = rows[0];
  if (!s) return null;
  if (s.mfa_pending && !allowPending) return null;
  if (!s.mfa_pending && Date.now() - new Date(s.last_seen_at).getTime() > 5 * 60_000) {
    await query(`update sessions set last_seen_at = now(), expires_at = now() + interval '${IDLE_DAYS} days' where token_hash = $1`, [hash]);
  }
  return { tokenHash: hash, pending: s.mfa_pending, admin: { id: s.id, email: s.email, name: s.name, role: s.role, mustChangePassword: s.must_change_password, totpEnabled: s.totp_enabled } };
}

export async function getPendingSession() { return readSession({ allowPending: true }); }

export async function getAdmin() {
  try { return (await readSession())?.admin || null; } catch { return null; }
}

export async function currentSessionHash() { return (await readSession())?.tokenHash || null; }

// Every admin page and every save calls this on the server. Roles: owner, editor.
// Someone still on a temporary password can only change it (allowTemp), nothing else.
export async function requireAdmin(role, { allowTemp = false } = {}) {
  const s = await readSession();
  if (!s) redirect('/admin/login');
  if (s.admin.mustChangePassword && !allowTemp) redirect('/admin/account/?first=1');
  if (role === 'owner' && s.admin.role !== 'owner') throw new Error('Only the owner can do this.');
  return s.admin;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query('delete from sessions where token_hash = $1', [sha256(token)]).catch(() => {});
  jar.delete(COOKIE);
}

// Clears out old records so the free database stays small: ended sessions, and activity
// older than two years. Runs after each successful sign in.
export async function housekeeping() {
  await query(`delete from sessions where expires_at < now() or created_at < now() - interval '${MAX_DAYS} days'`).catch(() => {});
  await query("delete from audit_log where at < now() - interval '2 years'").catch(() => {});
  // Checkouts that were started but never paid are marked abandoned after two days.
  await query("update orders set status = 'abandoned', updated_at = now() where status in ('pending', 'failed') and created_at < now() - interval '2 days'").catch(() => {});
}

export async function audit(actor, action, target = '', detail = null) {
  await query('insert into audit_log (actor, action, target, detail) values ($1, $2, $3, $4)', [actor?.email || String(actor || ''), action, String(target).slice(0, 200), detail]);
}
