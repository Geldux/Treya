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

Website edits are drafts until published. Every publish keeps a version (last 40) that can be loaded back from History. Unsaved edits are kept on the device and offered back after a lost connection.

## How it works

- Next.js app on Vercel. Public pages are built ahead and kept ready; every save refreshes them straight away, and they also refresh at least every 5 minutes so scheduled offers and promo lines start and stop on time.
- Data: Postgres (Neon, free plan, through the Vercel integration), schema `treya_site`. Tables are created automatically on first use. If no database is connected, the public site shows the built-in content from `lib/defaults.js`.
- Photos: Vercel Blob store `treya-blob`, under `treya-media/`. Photos are shrunk to at most 2000 px and saved as WebP in the browser before upload, which also strips location data. The server checks the real file type and size again.

## Security

- No public sign up. The first owner is created at `/admin/setup` with the one-time `ADMIN_SETUP_CODE`; the page closes once an owner exists. Everyone else is added by an owner in Team with a temporary password they must change.
- Passwords are stored as scrypt hashes. Sessions are random tokens in an httpOnly, Secure, SameSite cookie; only a hash of the token is stored, sessions expire after 7 idle days (30 days at most) and can be ended from My account.
- 5 wrong passwords for an email (or 20 from one network) lock sign in for 15 minutes. Optional 2-step sign in with an authenticator app.
- Every admin page and every save checks the session and role on the server. Roles: Owner (everything) and Editor (everything except Team and Activity). The last owner can't be removed.
- Every saved value is cleaned against the field list in `lib/admin/schemas.js`: unknown fields dropped, text trimmed and cut to length, links limited to site pages, https, mailto and tel, images limited to site photos and the Blob store. No HTML is ever rendered from saved text.
- Saves use version numbers, so two people editing the same thing can't silently overwrite each other.
- Coupon codes never reach the browser; the cart asks the server to check a typed code.
- Every change is written to the activity log with who made it.
- Payments are still switched off on the site.
- Sign in, first-owner setup and the cart's coupon box are protected against bots: an invisible Vercel BotID check (free basic mode, only active on Vercel), a hidden trap field that only bots fill in, and rate limits (sign in: 5 wrong passwords per email or 20 per network in 15 minutes; setup: 10 tries per network per hour; coupon codes: 10 tries per network in 15 minutes).
- Security headers on every page: a Content Security Policy (only this site's own scripts, styles and fonts; photos from the site and the Blob store; no framing by other sites), HSTS, no MIME sniffing, a strict referrer policy and an opener policy.

## Going live checklist

1. Connect the Neon database to the Production environment as well (Vercel › Storage › neon-bisque-horizon › Projects › treya › add Production).
2. Add `ADMIN_SETUP_CODE` for Production.
3. Deploy to production, open `/admin/setup`, create the owner, then turn on 2-step sign in.
