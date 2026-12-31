# Launch handoff — 31 December 2026
This branch is a candidate, not a production launch. Do not merge PR #13 wholesale over PR #14: its changes overlap. Review the GitHub checks for this branch.

## Changes
- Node 22+; update Blob SDK to 3.0.1; fail CI on high-severity dependency findings.
- Test Razorpay/COD orders do not change the real inventory, coupon use, sales reports, packing queue or exports. The stock simulator works solely with loopback database and mock gateway in tests. Historical test orders may have changed inventory before this fix; reconcile actual quantities manually before launch, do not mass-restock.
- A configured webhook secret is mandatory; live keys require explicit opt-in. Captured payment, stock and invoice are saved transactionally; refund submissions persist a reservation to prevent retries after ambiguous outcomes. A stuck refund must be investigated in Razorpay before an authorized database correction; do not clear it blindly.
- Node build no longer needs a production DB secret; shop layout and sitemap read runtime data. Set repository variable NEXT_PUBLIC_SITE_URL=https://treya.store and run the Build for the Node.js host workflow after the PR is merged.
- Backups include referenced legacy public Blob images with a SHA-256 inventory; they are not automatically migrated to new URLs. Keep Blob available until images are copied and links updated deliberately.

## Owner and hosting gates (mandatory before accepting real orders)
1. Confirm hosting supports Node 22+, persistent external UPLOAD_DIR, HTTPS, outbound direct PostgreSQL, trusted real-IP headers, cron and offsite backups. Keep current Vercel project until migration verified. Use an isolated database for staging; Vercel preview provisioning is a separate integration configuration issue.
2. Export the full database privately using npm run backup with a private env file; never place it under public/ or send admin password hashes / TOTP / customer addresses in an unencrypted chat archive. Restore to a fresh test database first. Validate legacy photos and all published pages.
3. Confirm legal entity/address, GST status, contact mailbox ownership, shipping charges/serviceability/delivery times, cancellations, damaged items and return/refund terms, privacy/data retention and customer grievance process. Review and publish Privacy, Terms, Shipping and Returns pages in admin. Do not publish unapproved claims, terms or identity. Existing unapproved drafts remain hidden. Check every link returns 200.
4. Check support email info@treya.store in the admin's published settings (saved DB values override code defaults); configure mailbox and delivery/notifications if required. Order emails are not currently implemented; use tracking and support until a transactional provider is selected and tested.
5. For staging set TREYA_TEST_ORDERS=1, TREYA_ALLOW_LIVE_PAYMENTS=0, TREYA_REQUIRE_DB=1, SITE_NOINDEX=1, and test keys plus webhook secret. Test payment success/failure, repeat webhooks, pending and processed refunds, COD, stock, tax, invoices, admin roles, media, order tracking. Never ship test orders.
6. Production only after owner approves: set TREYA_TEST_ORDERS=0, use verified live keys and a distinct webhook secret, set TREYA_ALLOW_LIVE_PAYMENTS=1, TREYA_REQUIRE_DB=1; verify HTTPS webhook https://treya.store/api/razorpay/webhook/ (payment.captured, payment.failed, refund.processed, and order.paid if desired). Remove SITE_NOINDEX only when ready. Run a controlled actual payment/refund with owner approval. Keep the test and live records separate.
7. Verify health, cron backup and restoration, logs, SSL, DNS, tracking, mobile checkout, correct content/stock, return/privacy terms and site monitoring. Reconcile old test stock and archive test rows only following a fresh backup. Never delete order records during migration.

No host has been purchased, no live credentials changed, and no legal policies have been approved by this branch.
