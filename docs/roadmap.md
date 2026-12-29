# Treya: where things stand and what comes next

Last updated: 30 December 2026. Keep this file current: anyone picking the work up should be able
to continue from this file and `docs/plan.md` alone.

## 1. Where the project stands

- **Live today:** the store runs on Vercel at `treya-sigma.vercel.app` (free plan), from `main`.
  The Vercel project is not linked to GitHub: a push to `main` does not deploy. Deploys are made by
  hand from a chosen commit.
- **Database:** Neon PostgreSQL (free plan). All tables live in the `treya_site` schema and are
  created and upgraded by the app itself on first use (`lib/server/db.js`). There is no Prisma.
- **Photos:** built-in photos are in `public/images/`. Existing Vercel uploads remain there. This branch adds persistent local WebP storage for new uploads; migration of old files waits for hosting.
- **Payments:** owner configured Razorpay test API keys and webhook and redeployed Vercel. Test checkout opened; a captured payment and delivery of its signed webhook still need end-to-end verification. No live keys enabled.
- **Owner account:** created. GST is switched off. No own domain yet.
- **Target:** move to MilesWeb managed Node.js hosting with the domain `treya.store` and email
  `info@treya.store` (see `docs/plan.md`). Not bought yet.

## 2. Decisions made, and why

| Decision | Why |
| --- | --- |
| Leave Vercel | The free plan does not allow commercial use, and Pro costs $20 a month with a card. |
| Not Cloudflare | It needs a card on file, and the free plan's 10 ms limit per request is too low for the admin sign in (the password check takes about 87 ms on purpose). The Cloudflare work stays in PR 11 for reference. |
| Managed Node.js hosting, paid yearly by UPI | No card needed, and the client does not have to look after a server. |
| MilesWeb Unlimited Node.js plan | Preferred choice, pending the written answers listed in `docs/plan.md` section 2. |
| Keep Neon PostgreSQL | Free, already holds the live data, works from any host. |
| No shared developer accounts in production | Everything the client relies on (hosting, Razorpay, photo storage, email) must be in the client's own name. |
| Policy pages later | The owner will write them. Until a policy page is published, the site hides links to it. |

## 3. Open pull requests

- **#11 `cloudflare`:** Cloudflare Workers support (not going ahead), plus two fixes to carry over:
  policy links only for published pages, and an email-only `/contact` page. Do not merge as is.

## 4. How to run, test and deploy

```bash
npm install
npm run dev               # http://localhost:3000; without DATABASE_URL the site uses built-in content
npm run build && npm run start
```

- Admin: `/admin`. The first owner is created once at `/admin/setup` with `ADMIN_SETUP_CODE`
  (already done on the live site).
- Database tables are created automatically on first request when a database address is set.
- Deploying today: Vercel, by hand. Target: MilesWeb GitHub deploy (to be set up, see section 7).

## 5. Settings (environment variables)

Names only. Values are kept in the hosting panel, never in the repository.

| Name | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL_UNPOOLED` (or `DATABASE_URL`) | Yes | Neon address. The direct (unpooled) one is preferred. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public address, for example `https://treya.store`. Used at build time. |
| `ADMIN_SETUP_CODE` | Only before the first owner exists | One-time code for `/admin/setup`. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | For online payment | From the client's own Razorpay account. Test keys first. |
| `BLOB_READ_WRITE_TOKEN` | Vercel only | Vercel Blob photo storage. To be replaced on the new host. |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional | Bot check on admin sign in when not on Vercel (in PR 11). |

The plan also lists `AUTH_SECRET`: the current code does not use one (admin sessions are random
tokens stored hashed in the database).

## 6. Known problems a client would notice

- Policy pages (privacy, terms, returns, money back) are unpublished, and the live footer still
  links to three of them. Addressed in this implementation branch; not live.
- No contact page. Added in this implementation branch; not live.
- In the live admin data: the Hair Oil badge reads "1"; coupon LOVE (69% off above ₹300) is shown to
  every shopper; the footer company line is a placeholder; the home page "money back promise"
  points to an unpublished policy.
- README and some docs still describe earlier stages; update as work lands.

## 7. Hosting notes for MilesWeb (from their public pages, 29 Dec 2026)

- Shared and cloud plans may not use 25% or more of system resources for longer than 90 seconds.
  A Next.js build on the server may break this rule, so plan to build in GitHub Actions and ship
  the finished build.
- Scheduled jobs no more often than every 15 minutes.
- Their backups are an extra; do not rely on them. Neon and photo backups must be our own.
- One Node.js app per plan, so staging needs another place (local or a second app).
- Not stated: Node.js versions, a persistent folder for uploads, ports, process limits. These are
  in the written questions for MilesWeb.

## 8. Next steps, in order

| # | Step | Waits on |
| --- | --- | --- |
| 1 | Check every item of `docs/plan.md` sections 5 to 8 against the code (there, partly there, missing) | Developers |
| 2 | Make the site run on a plain Node.js server: photos in a folder outside the deploy folder, image resizing with sharp, page cache, bot check without Vercel, real visitor address behind the host's proxy, a health check | Developers |
| 3 | Bring over the PR 11 fixes (policy links, contact page) | Developers |
| 4 | Automated build and test checks on every pull request; build in GitHub Actions | Developers |
| 5 | Measure build memory and time against the 3 GB plan | Developers |
| 6 | Written answers from MilesWeb to `docs/plan.md` section 2 | Owner |
| 7 | Buy hosting (yearly, UPI) | Owner's yes |
| 8 | Client details: legal name, address, GSTIN, Razorpay account after KYC, final products and prices, shipping rules | Client |
| 9 | Point `treya.store` at the new host, set up `info@treya.store` | Owner's yes |
| 10 | Acceptance tests from `docs/plan.md` section 11, with evidence | Developers |
| 11 | Client management guide and final deployment report | Developers |
| 12 | Live payments after client KYC | Client and owner's yes |

Rules for this repository: no secrets, customer data or personal contact details in commits;
commits and pull requests are written in the developers' own names.

## 9. Implementation candidate (30 December)
See `docs/node-hosting-runbook.md` for packaging, environment, migration, handover and
acceptance. This branch implements portable media, health, trusted ingress, atomic request
throttles, test isolation, transaction-safe stock and online invoice creation, recoverable webhook
processing and cumulative refund reconciliation. It filters draft policy links and adds contact.
The build/test workflow is intended for Linux/Node 22 with disposable Postgres; the actual host,
proxy topology, existing-media migration, KYC, client details, and full browser/payment acceptance
remain launch gates. Do not merge PR 11's Cloudflare runtime. Review coupon LOVE, placeholder
company details and the badge with the client; no commercial settings are changed here.

### Plan audit: remaining requirements
- Implemented existing operational features: product records/images, stock, prices and offers,
  coupons, customer grouping, orders, COD, shipping, invoices, owner-only refunds, staff roles,
  owner-managed password resets, content and sales. Guest checkout is intentional currently.
- Scope decisions still needed: customer registration/login, multi-variant products and category
  management, and a support ticket inbox are not implemented as independent modules. Confirm with
  client before changing the existing catalogue or collecting extra customer credentials.
- Operational setup still required: encrypted scheduled backups and restore, uptime/error alerts,
  webhook failure alert email, actual quota/proxy configuration, WAF/CAPTCHA decision, branch
  protection and hosting load test. CI's disposable database is not the production backup or a
  proof of real provider settlement.
- The initial branch CI completed 8/8 tests (including PostgreSQL contention), Node 22 build,
  standalone start/health, contact/home and image requests, and unsigned webhook rejection.
  Build peak RSS reported by time: 743116 KiB; this is not a hosting capacity benchmark.
