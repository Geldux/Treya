# Treya: production hosting and deployment plan

> **Update, 2 January 2027:** the host is now **Hostinger** (a paid Node.js plan, not bought yet), not
> MilesWeb. Treya was built and test paid on Hostinger's free plan. Where this file says MilesWeb,
> read it as the earlier plan. Photos across a redeploy, the daily backup and the payment webhook
> still need to be proven on Hostinger before real payments are taken.

Agreed on 29 December 2026. The ₹3,526 plan below is the preferred choice, not yet a verified
production environment. The remaining hosting compatibility questions in section 2 must be
answered before it is bought.

## 1. Selected hosting

Managed Node.js hosting instead of an unmanaged VPS, because the client should be able to run the
business without managing server infrastructure.

Provider: MilesWeb India
Plan: Unlimited Node.js Hosting
URL: https://www.milesweb.in/hosting/nodejs-hosting

Pricing
- Billing period: 12 months
- First-year hosting: ₹2,988 excluding GST
- First-year total: ₹3,525.84 including GST
- Advertised renewal: ₹449/month excluding GST
- Annual renewal: ₹6,357.84 including GST at the current quoted rate

Hosting specifications
- 3 vCPU
- 3 GB RAM
- 75 GB NVMe storage
- Unmetered bandwidth, subject to fair usage
- One Node.js web application
- India data centre
- GitHub integration and automatic deployment
- SSH access
- Node.js version selection
- Environment variable management
- npm package management
- Free SSL and CDN
- Unlimited email accounts
- Daily and on-demand backups
- 24/7 technical support
- UPI payment available

## 2. Mandatory pre-purchase verification

Get written confirmation from MilesWeb on:
- Node.js 22 compatibility.
- Continuous server-side Next.js execution using production build and start commands or their equivalent.
- Enough RAM during application builds.
- Compatibility with the project's Next.js version and dependencies, including Sharp.
- Persistent writable storage that survives application redeployment.
- Outbound PostgreSQL connectivity on port 5432 or the required connection-pooler port.
- Outbound HTTPS connectivity to Razorpay APIs.
- Incoming Razorpay webhook accessibility.
- Actual Node.js process, memory and execution limits.
- Commercial e-commerce usage.
- Whether the storefront and admin panel can run as one Node.js application.
- Backup retention, restoration procedures and refund eligibility.

Do not buy until the critical compatibility requirements are confirmed.

## 3. Existing product audit

Review the whole repository before making changes.
- Preserve the storefront design and branding.
- Preserve the admin panel and all business features.
- Identify Vercel-specific dependencies and deployment settings.
- Verify Next.js production server compatibility.
- Review the existing PostgreSQL database integration (Prisma, if any).
- Audit authentication, authorization, product management, order management and payment functionality.
- Identify filesystem dependencies and possible data-loss risks.
- Do not rewrite working functionality unnecessarily.

Prepare a prioritized implementation roadmap and resolve issues systematically.

## 4. Target architecture

- Frontend: existing Next.js storefront.
- Backend: existing Next.js server-side application and API routes.
- Admin: existing Treya admin panel.
- Hosting: MilesWeb managed Node.js hosting, India.
- Database: persistent PostgreSQL through the existing or an approved external provider.
- Image storage: persistent hosting directory outside the deployment folder, or compatible object storage if necessary.
- Payment gateway: Razorpay.
- Domain: treya.store.
- Business email: info@treya.store.
- Deployment: GitHub integration.
- SSL: managed HTTPS certificates.
- Security: provider firewall plus application-level protection.

Do not introduce unnecessary paid infrastructure.

## 5. Razorpay payment integration

Implement or audit a production-grade Razorpay integration. The Razorpay merchant account must be
owned by the client, and settlements must go directly to the client's verified bank account.

Payment lifecycle
1. Validate the customer's cart server-side.
2. Recalculate product prices, discounts, taxes, shipping charges and stock from the database.
3. Create a pending Treya order and Razorpay order.
4. Open the official Razorpay Checkout.
5. Receive payment confirmation.
6. Verify the payment signature server-side using the stored Razorpay order ID.
7. Confirm the captured payment status, amount and currency.
8. Update the database atomically.
9. Confirm the customer's order only after successful verification.
10. Reconcile payment status through Razorpay webhooks.

Webhook security
- Verify the HMAC-SHA256 signature against the original raw request body.
- Use a dedicated webhook secret.
- Reject invalid signatures.
- Handle duplicate webhook events idempotently.
- Support delayed, repeated and out-of-order events.
- Reconcile captured payments and refunds.
- Keep secure audit logs.
- Never fulfil an order based only on browser-side payment confirmation.
- Set up alerts for failed webhook deliveries.

Environment variables (set in the MilesWeb hosting panel)
- RAZORPAY_KEY_ID
- RAZORPAY_KEY_SECRET
- RAZORPAY_WEBHOOK_SECRET
- DATABASE_URL
- AUTH_SECRET
- Any existing authentication, email and storage settings.

Never commit secret values to GitHub, expose them in client-side bundles or write them to logs.
Use separate Razorpay Test Mode and Live Mode credentials.

## 6. Admin panel requirements

The client should manage daily operations entirely through the Treya admin panel. Verify:
- Product creation, editing and deletion.
- Product image uploads.
- Categories and product variants.
- Inventory and stock management.
- Prices and discounts.
- Coupon management.
- Customer management.
- Order management.
- Shipping and tracking.
- Payment status and payment history.
- Full and partial refunds.
- COD configuration.
- Invoices.
- Sales and revenue analytics.
- Website content management.
- Support enquiries.
- Authorized staff accounts and permissions.

Every sensitive backend action needs secure role-based authorization. Refunds and sensitive
administrative changes need audit trails. Review existing functionality first; do not assume every
listed feature already exists.

## 7. Database and storage reliability

- Use persistent PostgreSQL, not temporary deployment storage.
- Keep product images outside directories overwritten during deployment.
- Apply database migrations safely.
- Avoid destructive migrations without verified backups.
- Configure appropriate database connection pooling.
- Product, customer, inventory and order data must survive redeployment.
- Database constraints prevent duplicate payment records.
- Automated backups, including external PostgreSQL and image storage where applicable.
- Test restoration before launch.

## 8. Security requirements

- HTTPS enforcement.
- Secure authentication cookies.
- Admin two-factor authentication where supported.
- Strong role-based access control.
- Brute-force protection and login rate limiting.
- API rate limiting.
- Input validation.
- CSRF protection where applicable.
- XSS and injection prevention.
- Secure file upload validation.
- File size and MIME-type restrictions.
- Security headers and an appropriate Content Security Policy.
- Dependency vulnerability scanning.
- Sensitive data redaction from logs.
- No hardcoded credentials.
- Secure password reset.
- Least-privilege database access.
- Payment and refund audit logs.

## 9. Traffic and performance

Initial target: about 10,000 to 60,000 visits a month, with higher levels judged by real load
tests. These are planning estimates, not guaranteed capacities.

Optimize: Next.js rendering and caching; image sizes and modern formats; CDN use; database queries
and indexes; JavaScript bundle size; API response times; catalogue pagination; checkout performance.

Never publicly cache personalized checkout, customer or admin data.

Run authorized load tests at 25, 50 and 100 simultaneous virtual users before launch, subject to
the host's testing policy. Measure response latency, error rate, CPU and RAM use, database
connections, checkout reliability, admin performance and recovery after spikes. Do not promise a
traffic capacity until benchmarked.

## 10. Deployment and ongoing maintenance

Set up: GitHub-based deployments; a protected production branch; a separate staging or local
testing workflow; automated build and test checks; safe deployment and rollback; uptime
monitoring; error tracking and alerts; backup checks; SSL renewal monitoring; storage monitoring.

The client should not need SSH, command-line tools or GitHub for daily operation. The host manages
the underlying infrastructure; application-level maintenance stays with the developers.

## 11. Production acceptance tests

Complete and document before launch:
- Storefront and mobile responsiveness.
- Admin panel operations.
- Customer registration and authentication.
- Product and inventory management.
- Cart and checkout.
- Successful and failed Razorpay test payments.
- Invalid signature rejection.
- Duplicate payment prevention.
- Webhook recovery.
- Full and partial refunds.
- Order and inventory consistency.
- Product image persistence after redeployment.
- Database backup and restoration.
- SSL for root domain and www.
- Business email.
- Performance and security testing.
- Live payment check after client approval and KYC activation.

## 12. Execution order

1. Audit the existing repository.
2. Identify all compatibility requirements and launch blockers.
3. Prepare a complete implementation roadmap.
4. Verify MilesWeb compatibility before purchase.
5. Implement only necessary changes.
6. Test everything before public deployment.
7. Prepare a client-friendly management guide.
8. Provide the final deployment report and maintenance instructions.

Do not call Treya production-ready until all critical checks have passed with evidence. Do not
activate real payments or incur extra costs without approval.
