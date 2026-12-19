# Running Treya on Cloudflare

The site can run on Cloudflare Workers as well as on Vercel. The same code works on both;
Cloudflare is chosen at build time (`npm run cf:build`) and at run time (`HOSTING=cloudflare`
in `wrangler.jsonc`). Nothing changes on the Vercel site until the domain is pointed at Cloudflare.

## What runs where

| Part | On Vercel | On Cloudflare |
| --- | --- | --- |
| Site and admin | Vercel Functions | Workers, through OpenNext (`@opennextjs/cloudflare`) |
| Saved shop pages | Vercel cache | R2 bucket `treya-cache`, refreshed hourly (Durable Object queue) and after each admin edit (D1 `treya-cache-tags`) |
| Database | Neon | Neon, unchanged (one small connection pool per request) |
| Uploaded photos | Vercel Blob | R2 bucket `treya-media` with a public address (`NEXT_PUBLIC_MEDIA_URL`). Photos already in Blob keep working from their Blob address |
| Photo resizing | Vercel image service | Cloudflare Images (`IMAGES` binding) |
| Admin sign in bot check | Vercel BotID | Cloudflare Turnstile |
| Visitor address for rate limits | `X-Forwarded-For` | `CF-Connecting-IP` |

The small `proxy.js` (middleware) was removed: every admin page and save already sends someone
with a temporary password to the change-password screen.

## Settings

Build settings (needed when the site is built, because they are written into the pages):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.in` (on the test copy, its workers.dev address) |
| `NEXT_PUBLIC_MEDIA_URL` | `https://media.yourdomain.in` (the photo bucket's public address) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key (public) |
| `SITE_NOINDEX` | `1` on the test copy only |

Secrets (add in the Cloudflare dashboard under the Worker's Settings, Variables and Secrets,
or with `npx wrangler secret put NAME`):

| Name | From |
| --- | --- |
| `DATABASE_URL_UNPOOLED` | Neon, the direct (unpooled) address, same as on Vercel |
| `ADMIN_SETUP_CODE` | Only while the owner account still has to be created |
| `TURNSTILE_SECRET_KEY` | Turnstile secret key |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay, when online payment is switched on |
| `BLOB_READ_WRITE_TOKEN` | Optional. Only needed to delete photos that are still in Vercel Blob |

## Commands

```bash
npm run cf:build          # build for Cloudflare
npm run cf:preview        # run the Cloudflare build on this computer
npm run cf:deploy:test    # deploy the test copy (treya-test)
npm run cf:deploy         # deploy the live copy (treya)
```

Deploying needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the environment. The token
needs only: Account, Workers Scripts, Edit; Account, Workers R2 Storage, Edit; Account, D1, Edit;
Account, Account Settings, Read; and for the custom domain later, Zone, Workers Routes, Edit on
that one domain.

One-time setup before the first deploy (after R2 is switched on in the dashboard):

```bash
npx wrangler r2 bucket create treya-cache
npx wrangler r2 bucket create treya-media
npx wrangler d1 create treya-cache-tags        # put the id it prints into wrangler.jsonc
# test copy
npx wrangler r2 bucket create treya-cache-test
npx wrangler d1 create treya-cache-tags-test   # id into the "test" section
```

Then give the `treya-media` bucket a public address: R2, treya-media, Settings, Custom Domains,
`media.yourdomain.in` (needs the domain on Cloudflare). Until then the test copy can use the
bucket's r2.dev address, which is fine for testing but rate limited.

## Photos already uploaded

They stay in Vercel Blob and keep loading from there after the move, so nothing has to be copied
on switch day. To bring them across later (before ever deleting the Vercel project):

```bash
DATABASE_URL=... NEXT_PUBLIC_MEDIA_URL=https://media.yourdomain.in node scripts/copy-photos-to-r2.mjs          # dry run
DATABASE_URL=... NEXT_PUBLIC_MEDIA_URL=https://media.yourdomain.in node scripts/copy-photos-to-r2.mjs --apply  # copy
```

The script copies each photo into R2 and points the library, website text and products at the
new address. It deletes nothing.

## Switching the domain

1. Add the domain to Cloudflare (free plan). Cloudflare reads the current DNS records; check that
   every record, especially MX (email), came across.
2. At the domain registrar, replace the two nameservers with the two Cloudflare gives. This can
   take from minutes to a day.
3. In the Worker, Settings, Domains and Routes, add `yourdomain.in` and `www.yourdomain.in` as
   Custom Domains.
4. In Razorpay, change the webhook address to `https://yourdomain.in/api/razorpay/webhook`.
5. Place a test cash order and a test paid order.

## Going back

The Vercel project stays as it is. To go back, point the domain at Vercel again (in Cloudflare
DNS, a CNAME to `cname.vercel-dns.com` for www and an A record to Vercel's address for the bare
domain, as Vercel's Domains page shows) and change the Razorpay webhook back. The database is the
same for both, so no orders are lost either way.
