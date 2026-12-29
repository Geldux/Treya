# Treya: managed Node.js deployment and handover

Status: implementation candidate; no host purchased, no DNS or production credentials changed.
This branch keeps Vercel working while preparing the plain Node target.

## Before purchase
Confirm Node 22, Linux x64/glibc compatibility, persistent writable directory outside release,
restart/process supervisor, reverse proxy port and trusted IP header, TLS, outgoing Neon PostgreSQL
and Razorpay HTTPS, 10 GB or more upload storage, bandwidth, backups and restoration, email service
and UPI. Confirm the app can start a prebuilt release without npm install/build. Never expose Node's
port directly to the internet.

## Build and deploy
Build on GitHub Actions or a compatible Linux x64 machine with Node 22. CI uses a disposable
PostgreSQL database, no production secrets, unit tests, build memory/time and standalone smoke tests.
```sh
npm ci
npm test
TREYA_STANDALONE=1 NEXT_PUBLIC_SITE_URL=https://treya.store npm run build
bash scripts/package-standalone.sh
```
Extract the resulting archive to a **new** release directory; do not overwrite the current release.
The archive has Next's server.js, node_modules, .next/static and public assets. Set the environment in
the hosting panel (not the repo) and launch with `node server.js`; set PORT to the host-assigned port
and HOSTNAME to the bind address required by the managed proxy. Check the health URL
`/api/health/` (200 requires database and photo storage; 503 otherwise). Configure SSL and verify
HTTPS before changing DNS. Keep previous release available; database changes are additive. Back up
the database first, and stop checkout before switching the live deployment.

## Environment (values private)
- DATABASE_URL_UNPOOLED: existing Neon direct connection, verified TLS.
- TREYA_STANDALONE=1 at **build time** and runtime.
- NEXT_PUBLIC_SITE_URL: https://treya.store at **build time** and runtime.
- TREYA_MEDIA_DIR: persistent absolute directory owned by the app user, outside the deploy folder;
  no public-write access; use app's /media/ route. Ensure enough disk space and include it in backups.
- TREYA_TRUSTED_IP_HEADER: only after provider confirms overwrite at ingress (x-real-ip or
  cf-connecting-ip) or trusted x-forwarded-for with TREYA_TRUSTED_PROXY_HOPS matching actual topology.
  Unconfigured/invalid IP falls back to a shared 'unknown' throttle bucket. Verify spoofed headers
  cannot change rate-limit identity before opening traffic.
- RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET: test keys first.
- TREYA_TEST_ORDERS=1 for staging (including COD); test orders do not change real stock, invoice
  counters, sales, customer totals, or shipping exports. New live keys are disabled unless
  TREYA_ALLOW_LIVE_PAYMENTS=1 and TREYA_TEST_ORDERS is not 1.
- BLOB_READ_WRITE_TOKEN: optional compatibility with existing Vercel photos. Local storage takes
  priority for new uploads. No credentials in the release archive.
- ADMIN_SETUP_CODE: only if setting up a new database with no owner. Existing owner already exists.
- Vercel-only BotID is bypassed on plain Node; DB-backed rate limiting, honeypot and admin 2FA remain.
  Optional separate CAPTCHA/WAF must be tested with the host; do not assume Vercel BotID works there.

## Photos and backups
New uploads are re-encoded to WebP with real dimensions, capped pixels and size; URLs are random
and immutable. Prior Vercel Blob URLs remain readable until migration. Inventory media rows and
all draft/published/product/order references; download each approved legacy blob, save the original
and a validated resized WebP under generated filenames, verify checksums and HTTP responses.
Update references and media rows in a DB transaction after backup, retaining the original URLs and
files in the rollback manifest. Do not delete the old blob store until all references (including
historical order snapshots) and restores pass. This migration requires the actual chosen host and
storage; it has not been executed. Make encrypted daily PostgreSQL dumps and persistent media
backups to independent client-controlled storage; test restoring to an isolated DB and folder.

## Razorpay checkout and webhooks
Use the test webhook URL https://treya.store/api/razorpay/webhook/ only after DNS/TLS is ready.
Keep current Vercel URL until then. Same webhook secret in Razorpay and host.
Select payment.captured, order.paid, payment.failed, refund.processed (payment.authorized also
supported if enabled). Replay signed events; duplicate deliveries must not add stock or refund
amounts. A captured payment with unavailable stock is retained and flagged for review. Do not
ship until the admin replenishes and saves the order. Refunds reconcile cumulative provider amounts;
if a request's outcome is unclear it is locked to prevent duplicate refunds. An owner should check
the specific payment in the Razorpay dashboard and contact the developer if the lock remains; only
clear a lock after confirming no refund exists or is pending, with an audited, backed-up DB repair.
Never blindly retry. Use dashboard test mode for test refunds. Test invoices/slips are not for
shipping or tax reporting. Old test orders created before stock isolation may have changed their
stock; reconcile counts with the owner rather than automatically rewriting historical inventory.

## Acceptance gate
- Verify deployed commit and /api/health/, shop, all product images, mobile layouts, search/SEO,
  admin login/2FA, owner/editor permissions, draft/publish, upload and delete, host restart persistence.
- Test checkout: success, failure, cancellation, double callback/webhook replay, amount mismatch,
  COD and cancellation, invoice generation, last-unit stock race, partial and full refunds,
  customer tracking, CSV exports. Use test keys and synthetic customer details only.
- Confirm policy pages, company/address/contact, pricing, GST and shipping with client. Do not
  create made-up business/legal information or publish a coupon without approval.
- Confirm data and photo backup restore, TLS, real IP, monitoring, live account KYC, and client
  ownership. Only then switch DNS and live keys with permission. Repeat payment acceptance with
  approved low-value real transaction after activation, never assume test-mode success proves live.
- Daily operation: client signs in at /admin, checks inventory review and COD risk, packs approved
  real orders, records tracking, updates delivery/cash collection, handles refunds as owner, and
  manages products/content. Never ship orders marked Test. Keep 2FA enabled and check backups.
