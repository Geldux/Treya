# Treya admin panel

The panel lives at `/admin`. It works on a phone (bottom menu) and on a computer (side menu).

## What can be changed

| Area | Where | Goes live |
| --- | --- | --- |
| Promo line at the top of every page (several messages, colours, start and end dates) | Website › Promo line | As soon as you save |
| Products: add, edit, duplicate, hide, archive, delete, reorder, photos, prices, MRP, stock, benefits, how to use | Products | As soon as you save |
| Offers: percent or rupees off, for chosen products or all, automatic price cuts or coupon codes, minimum cart value, start and end dates | Offers | As soon as you save |
| Homepage blocks (edit, hide, reorder, add new text or banner blocks), brand and contact, header, menu, footer, product page parts, reviews, FAQ, info and policy pages, blog, hair test | Website | When you press Publish (Preview first) |
| Photos | Photos, or the photo picker on any photo field | Upload is immediate |
| Who can sign in | Team (owner only) | Immediate |
| How full the free storage is | More › Usage and limits | Read only |
| Orders, shipping progress, notes, download | Orders | Immediate |
| Online payments, delivery charges, WhatsApp orders, thank you message | Website › Payments and delivery | As soon as you save |

Website edits are drafts until published. Every publish keeps a version (last 40) that can be loaded back from History. Unsaved edits are kept on the device and offered back after a lost connection.

## How it works

- Next.js app on Vercel. Public pages are built ahead and kept ready; every save refreshes them straight away. The site data is read from the database at most once an hour (one shared copy for all pages), so the free database can sleep. Scheduled offers and promo lines start and stop on time because the visitor's browser checks their dates.
- Data: Postgres (Neon, free plan, through the Vercel integration), schema `treya_site`. Tables are created automatically on first use. If no database is connected, the public site shows the built-in content from `lib/defaults.js`.
- Photos: Vercel Blob store `treya-blob`, under `treya-media/`. Photos are shrunk to at most 2000 px and saved as WebP in the browser before upload, which also strips location data. The server checks the real file type and size again.

## Security

- No public sign up. The first owner is created at `/admin/setup` with the one-time `ADMIN_SETUP_CODE`; the page closes once an owner exists. Everyone else is added by an owner in Team with a temporary password they must change.
- Passwords are stored as scrypt hashes. Sessions are random tokens in an httpOnly, Secure, SameSite cookie; only a hash of the token is stored, sessions expire after 7 idle days (30 days at most) and can be ended from My account.
- 5 wrong passwords for an email (or 20 from one network) lock sign in for 15 minutes. The same limit applies to the current password when changing it or turning off 2-step sign in, and to 2-step codes. Optional 2-step sign in with an authenticator app.
- Someone on a temporary password is sent to My account on every page until they choose their own.
- Ended sessions are deleted after each sign in; the activity log keeps two years.
- Every admin page and every save checks the session and role on the server. Roles: Owner (everything) and Editor (everything except Team and Activity). The last owner can't be removed.
- Every saved value is cleaned against the field list in `lib/admin/schemas.js`: unknown fields dropped, text trimmed and cut to length, links limited to site pages, https, mailto and tel, images limited to site photos and the Blob store. No HTML is ever rendered from saved text.
- Saves use version numbers, so two people editing the same thing can't silently overwrite each other.
- Coupon codes never reach the browser; the cart asks the server to check a typed code.
- Every change is written to the activity log with who made it.
- Payments are still switched off on the site.
- Sign in, first-owner setup and the cart's coupon box are protected against bots: an invisible Vercel BotID check (free basic mode, only active on Vercel), a hidden trap field that only bots fill in, and rate limits (sign in: 5 wrong passwords per email or 20 per network in 15 minutes; setup: 10 tries per network per hour; coupon codes: 10 tries per network in 15 minutes).
- Security headers on every page: a Content Security Policy (only this site's own scripts, styles and fonts; photos from the site and the Blob store; no framing by other sites), HSTS, no MIME sniffing, a strict referrer policy and an opener policy.

## Payments (Razorpay)

- Checkout page `/checkout/`: the customer gives delivery details, the server prices the cart from the database (live products, automatic offers, discount code with its limits, delivery charge, smallest order), saves the order and creates a Razorpay order for exactly that amount. Prices sent by the browser are ignored.
- After payment, the server checks Razorpay's signature (HMAC-SHA256 of `order_id|payment_id` with the key secret), reads the payment from Razorpay, checks order and amount, captures it if only authorized, and marks the order paid once.
- Webhook `/api/razorpay/webhook` (events `payment.captured`, `order.paid`, `payment.authorized`, `payment.failed`, `refund.processed`) checks `X-Razorpay-Signature` against `RAZORPAY_WEBHOOK_SECRET` over the raw body, ignores repeated event IDs, and never marks paid when the amount differs.
- Environment variables: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (Production and Preview). Checkout appears only when the keys are set and Payments and delivery › online payments is on. Keys never go to the browser except the public key ID.
- Admin: Orders (to ship, paid, all; search; progress and notes; download as CSV with formula-safe cells), Payments (status of keys and webhook), Payments and delivery settings, discount codes with total and once-per-customer limits.
- Unpaid checkouts turn to "Not paid" after two days. Checkout is limited to 10 tries per network in 15 minutes, with the bot check and trap field.

## Status

Live: the database is connected to Production and the first owner account exists, so `/admin/setup` is closed. `ADMIN_SETUP_CODE` can be deleted from the Vercel project settings.

## Testing

The admin flows (setup, sign in limits, 2-step, temporary passwords, roles, products, photos, promo line, drafts and publish, version conflicts, offers, coupon codes and their limits, team changes, activity log) were checked end to end against a real Postgres database with a production build.
