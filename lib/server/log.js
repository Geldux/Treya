// Error logs without personal details. Every line the server writes goes through scrub(),
// so an email address, a phone number, a long number (PIN code, card, account, one-time
// code), a database address or a password-like value never lands in the host's log files.
// Razorpay order and payment ids are kept: they hold nothing personal and help support.
import { inspect } from 'node:util';

const RULES = [
  [/postgres(?:ql)?:\/\/\S+/gi, '[database address]'],
  [/[^\s@<>"'(),;:]+@[^\s@<>"'(),;:]+\.[a-z]{2,}/gi, '[email]'],
  [/(?<![\w-])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g, '[phone]'],
  [/(?<![\w-])\d{6,}(?![\w-])/g, '[number]'],
  [/\b(bearer|basic)\s+[\w.~+/=-]+/gi, '$1 [hidden]'],
  [/\b(password|secret|token|code|otp|key_secret|authorization|cookie)(["']?\s*[:=]\s*["']?)[^\s"',;}]+/gi, '$1$2[hidden]'],
  // Database errors repeat the value that clashed, as in Key (email)=(someone@example.com).
  [/\(([\w, ]+)\)=\((?:[^()]|\([^()]*\))*\)/g, '($1)=([hidden])'],
];

export function scrub(value) {
  let s = String(value ?? '');
  for (const [re, to] of RULES) s = s.replace(re, to);
  return s;
}

const clean = (a) => {
  if (typeof a === 'string') return scrub(a);
  if (a instanceof Error) return scrub(a.stack || `${a.name}: ${a.message}`);
  if (a && typeof a === 'object') return scrub(inspect(a, { depth: 3, breakLength: Infinity }));
  return a;
};

// Wraps the server's console once, so Next.js's own error lines are cleaned too.
export function installLogScrub() {
  if (globalThis.__treyaLogScrub) return;
  globalThis.__treyaLogScrub = true;
  for (const level of ['log', 'info', 'warn', 'error']) {
    const write = console[level].bind(console);
    console[level] = (...args) => write(...args.map(clean));
  }
}

// One line per error, easy to search in the host's log viewer.
export function logError(where, err, extra = {}) {
  const line = { at: new Date().toISOString(), level: 'error', where, message: scrub(err?.message || err).slice(0, 500) };
  if (err?.code) line.code = String(err.code).slice(0, 40);
  if (err?.status) line.status = err.status;
  // The reference number a visitor's error page shows; the prefix keeps the cleaning from hiding it.
  if (err?.digest) line.ref = `ref-${String(err.digest).slice(0, 40)}`;
  for (const [k, v] of Object.entries(extra)) line[k] = scrub(v).slice(0, 200);
  console.error(JSON.stringify(line));
}
