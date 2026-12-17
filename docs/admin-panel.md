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

## GST, invoices and store tools

- GST and invoices (Website › GST and invoices, owners only): GST on or off, business name, GSTIN (format checked, and its first two digits must match the state), registered address, state, whether prices include GST, the default rate, the rate on delivery, the invoice prefix and a note. Each product can set its own GST rate (0, 3, 5, 12, 18, 28 or 40 percent, or the store default) and an HSN code.
- The server works out GST for every order in paise: the code discount is spread over the items it covers, the delivery charge is taxed at its own rate, and the split is CGST + SGST when the customer is in the business's state and IGST otherwise. When prices include GST the total stays the same and the GST inside it is shown; when they do not, GST is added and the total is rounded to whole rupees with a round off line. Each order keeps a copy of the seller's GST details, so an invoice never changes later.
- Invoices: an order gets its invoice number only once it is paid, in order within each Indian financial year (`TRY/26-27/0001`). The customer opens it from their order page (`/invoice/?o=…&t=…`, private link, paid orders only, hidden from search engines); the team opens any invoice from the order. Print or Save as PDF gives the PDF.
- Stock: a product can count stock. Paid orders take items off the count once, the product shows out of stock at zero and the shop pages refresh by themselves, the cart and checkout never allow more than is left, cancelling an order puts the items back, and the dashboard warns when stock falls to the level set on the product.
- Delivering an order: the order page shows the buyer's name, mobile, email and full address, the items, GST and payment, and one next step at a time: print the packing slip (address label plus a packing list) and mark packed, add the courier and tracking number and mark shipped, then mark delivered. Each step records its time, and Send update on WhatsApp opens a ready message with the tracking and the customer's order link. Fixing a mistake or cancelling sits behind one link. The Orders list has To pack and ship and On the way tabs.
- Orders: courier, tracking number and tracking link (https only) are shown to the customer with the order's progress. Owners can refund all or part of an order from the order page; the refund goes through Razorpay and is written in the activity log.
- Customers: everyone who has paid, grouped by mobile number, with orders and amount spent; search and download as CSV.
- Customers can find an order with its number and their mobile number at `/order-status/` (8 tries per 15 minutes per network, with the bot check and trap field).
- Checkout: returning customers see their saved details and pay in one tap, email is optional, discount codes can be added on the checkout page, and product pages have a Buy now button that goes straight to checkout.
- Owner only: Payments and delivery, GST and invoices, refunds, team and activity.

## Status

Live: the database is connected to Production and the first owner account exists, so `/admin/setup` is closed. `ADMIN_SETUP_CODE` can be deleted from the Vercel project settings.

## Testing

The admin flows (setup, sign in limits, 2-step, temporary passwords, roles, products, photos, promo line, drafts and publish, version conflicts, offers, coupon codes and their limits, team changes, activity log, payments, GST, invoices, stock, refunds, order lookup and customers) were checked end to end against a real Postgres database with a production build.
