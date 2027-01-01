# Treya: where things stand and what comes next

> **Update, 2 January 2027:** the host is now **Hostinger** (a paid Node.js plan, not bought yet), not
> MilesWeb. Treya was built and test paid on Hostinger's free plan. Where this file says MilesWeb,
> read it as the earlier plan. Photos across a redeploy, the daily backup and the payment webhook
> still need to be proven on Hostinger before real payments are taken.

Last updated: 29 December 2026. Keep this file current: anyone picking the work up should be able
to continue from this file and `docs/plan.md` alone.

## 1. Where the project stands

- **Live today:** the store runs on Vercel at `treya-sigma.vercel.app` (free plan), from `main`.
  The Vercel project is not linked to GitHub: a push to `main` does not deploy. Deploys are made by
  hand from a chosen commit.
- **Database:** Neon PostgreSQL (free plan). All tables live in the `treya_site` schema and are
  created and upgraded by the app itself on first use (`lib/server/db.js`). There is no Prisma.
- **Photos:** built-in photos are in `public/images/`. Photos uploaded in the admin go to Vercel Blob.
- **Payments:** Razorpay code is in place but no keys are set, so only cash on delivery shows.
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

- **#11 `cloudflare`:** Cloudflare Workers support. Not going ahead; its two useful fixes were
  carried into the `node-hosting` branch. Can be closed.
- **`node-hosting`:** runs on a plain Node.js server as well as Vercel (`docs/node-hosting.md`),
  policy links only for published pages, email-only `/contact` page, health check, automated
  checks on GitHub. Waiting for review; not live.

## 4. How to run, test and deploy

```bash
npm install
npm run dev               # http://localhost:3000; without DATABASE_URL the site uses built-in content
npm run build && npm run start
```

- Admin: `/admin`. The first owner is created once at `/admin/setup` with `ADMIN_SETUP_CODE`
  (already done on the live site).
- Database tables are created automatically on first request when a database address is set.
- Deploying today: Vercel, by hand. Target: MilesWeb, built on GitHub and deployed from the `production-build` branch (`docs/node-hosting.md`).

## 5. Settings (environment variables)

Names only. Values are kept in the hosting panel, never in the repository.

| Name | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL_UNPOOLED` (or `DATABASE_URL`) | Yes | Neon address. The direct (unpooled) one is preferred. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public address, for example `https://treya.store`. Used at build time. |
| `ADMIN_SETUP_CODE` | Only before the first owner exists | One-time code for `/admin/setup`. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | For online payment | From the client's own Razorpay account. Test keys first. |
| `BLOB_READ_WRITE_TOKEN` | Vercel only | Vercel Blob photo storage. |
| `UPLOAD_DIR` | Node.js host | Folder for uploaded photos that deploys never replace. See `docs/node-hosting.md`. |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Recommended off Vercel | Free Cloudflare Turnstile bot check on admin sign in. |

The plan also lists `AUTH_SECRET`: the current code does not use one (admin sessions are random
tokens stored hashed in the database).

## 6. Known problems a client would notice

- Policy pages (privacy, terms, returns, money back) are unpublished, and the live footer still
  links to three of them. Fixed on `node-hosting`, not live.
- No contact page. Added on `node-hosting`, not live.
- In the live admin data: the Hair Oil badge reads "1"; coupon LOVE (69% off above ₹300) is shown to
  every shopper; the footer company line is a placeholder; the home page "money back promise"
  points to an unpublished policy.
- README and some docs still describe earlier stages; update as work lands.
- On the live site, cash orders placed at the same moment could take more than the stock count
  (found by the new checks). Fixed on `node-hosting`, not live.
- Paid orders always take their stock, because the money is already paid. If two people pay for
  the very last item at the same moment, the count stops at 0 and one order needs a restock or a
  refund. This is by design and rare.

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
| 1 | Done: plan checked against the code (section 9) | Developers |
| 2 | Done on `node-hosting`: plain Node.js server support, PR 11 fixes, automated checks, build measured (about 760 MB, 8 s) | Developers |
| 3 | Review and merge `node-hosting` | Owner's yes |
| 4 | Done on `node-hosting`: end-to-end checks, backups with a tested restore, local load test, cleaned error logs (`docs/node-hosting.md`) | Developers |
| 4a | Decide whether order emails are needed for launch | Owner |
| 4b | Open the uptime monitor account and set up the daily backup cron on the host | Owner or client |
| 5 | Written answers from MilesWeb to `docs/plan.md` section 2 | Owner |
| 6 | Buy hosting (yearly, UPI) | Owner's yes |
| 7 | Client details: legal name, address, GSTIN, Razorpay account after KYC, final products and prices, shipping rules | Client |
| 8 | Point `treya.store` at the new host, set up `info@treya.store` | Owner's yes |
| 9 | Acceptance tests from `docs/plan.md` section 11, with evidence | Developers |
| 10 | Client management guide and final deployment report | Developers |
| 11 | Live payments after client KYC | Client and owner's yes |

## 9. Plan checked against the code (29 December 2026)

There = works today. Partly = some of it. Missing = not built.

### Payments (plan section 5)

| Item | Status | Where |
| --- | --- | --- |
| Cart checked and totals worked out on the server from the database | There | `lib/server/payments.js` `quoteCart` |
| Pending order and Razorpay order created together | There | `lib/server/checkout-actions.js` `startCheckout` |
| Official Razorpay Checkout | There | `components/Checkout.js` |
| Payment signature checked on the server against the stored order | There | `confirmPayment`, `validPaymentSignature` |
| Captured status, amount and currency checked before marking paid | There | `settlePayment`; webhook also checks currency |
| Paid update, stock and invoice number done once, in a transaction | There | `markPaid`, `afterPaid` |
| Order confirmed only after the server check | There | browser result alone never marks paid |
| Webhook: signature on the raw body, own secret, bad signatures refused | There | `app/api/razorpay/webhook/route.js` |
| Webhook: repeated events handled once, retried on error | There | `payment_events` table |
| Refund events reconciled | There | `markRefunded` |
| Audit log of payments and refunds | There | `audit_log` table |
| Alerts for failed webhook deliveries | Missing | Razorpay's own dashboard emails can cover this |
| Separate test and live keys | There | test keys mark orders and invoices as tests |

### Admin panel (plan section 6)

| Item | Status | Notes |
| --- | --- | --- |
| Products: add, edit, hide, archive, delete, order | There | |
| Product photo uploads | There | needs `UPLOAD_DIR` (or Blob on Vercel) |
| Categories | Missing | one catalogue page today |
| Product variants (sizes, colours) | Missing | each pack size is its own product |
| Stock counts and low stock warning | There | cash orders can no longer take more than the stock (fixed 29 Dec) |
| Prices, MRP and discounts | There | |
| Coupons (limits, once per customer, shown or hidden codes) | There | |
| Customers | Partly | list of buyers by phone; no customer accounts |
| Orders, packing slip, status | There | |
| Shipping and tracking details | There | courier, tracking number and link per order |
| Payment status and history | There | Payments page |
| Full and partial refunds | There | owner only |
| Cash on delivery settings | There | |
| GST invoices | There | |
| Sales figures | Partly | last 31 days summary |
| Website text and pages | There | drafts, preview, publish, versions |
| Support enquiries | Missing | contact is by email |
| Staff accounts and roles | There | owner and editor; 2-step sign in available |
| Order emails to customers | Missing | |

### Data and storage (plan section 7)

| Item | Status | Notes |
| --- | --- | --- |
| Persistent PostgreSQL | There | Neon |
| Photos outside the deploy folder | There | `UPLOAD_DIR` (this branch) |
| Safe, repeatable database setup | There | `lib/server/db.js`, additive changes only |
| Connection pooling | There | small pool per server |
| No duplicate payment records | There | unique Razorpay order and payment ids |
| Our own backups of the database and photos | There | `tools/backup.mjs`, daily cron on the host; weekly copy off the host is a manual step |
| Restore tested | There | `scripts/backup-check.mjs` runs on every pull request |

### Security (plan section 8)

| Item | Status | Notes |
| --- | --- | --- |
| HTTPS and security headers, CSP | There | `next.config.mjs` |
| Secure session cookies | There | httpOnly, secure, host-only |
| Two-step sign in for admins | There | optional per person |
| Roles checked on every admin action | There | `requireAdmin` in each action |
| Sign in rate limits and brute-force protection | There | |
| Rate limits on checkout, coupons and order lookup | There | |
| Input checks | There | `lib/admin/sanitize.js`, checkout checks |
| Form posts only from the site itself | There | Next.js server actions; public address allowed by name |
| Upload checks (type from the file itself, 4 MB limit) | There | |
| Package security scan | Partly | report-only step in the checks on GitHub |
| Password reset | Partly | the owner sets a new password for staff; no email reset |
| No secrets in code | There | |
| Least-privilege database user | Partly | to review with the host setup |
| Error tracking and uptime alerts | Partly | errors logged without personal details (`lib/server/log.js`); uptime monitor chosen, account still to open |

Rules for this repository: no secrets, customer data or personal contact details in commits;
commits and pull requests are written in the developers' own names.
