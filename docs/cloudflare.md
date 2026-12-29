# Running Treya on Cloudflare

The site can run on Cloudflare Workers as well as on Vercel. The same code works on both;
Cloudflare is chosen at build time (`npm run cf:build`) and at run time (`HOSTING=cloudflare`
in `wrangler.jsonc`). Nothing changes on the Vercel site until the domain is pointed at Cloudflare.

## What runs where

| Part | On Vercel | On Cloudflare |
| --- | --- | --- |
| Site and admin | Vercel Functions | Workers, through OpenNext (`@opennextjs/cloudflare`) |
| Saved shop pages | Vercel cache | R2 bucket `treya-cache`, refreshed hourly and after each admin edit (two Durable Objects, created on deploy) |
| Database | Neon | Neon, unchanged (one small connection pool per request). The test copy uses its own Neon branch |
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

## Setting up the test copy (works from a phone browser)

Everything below is done at dash.cloudflare.com and console.neon.tech. Nothing here touches the
live site on Vercel.

1. **Cloudflare account.** Sign up for the free plan.
2. **Photo and page storage (R2).** Storage and databases, R2. Switch R2 on (it asks for a card;
   nothing is charged within the free amounts). Create three buckets, location Automatic:
   `treya-cache`, `treya-cache-test`, `treya-media`. On `treya-media`, open Settings, Public
   access, and allow the r2.dev address. Copy that address: it is `NEXT_PUBLIC_MEDIA_URL` for now.
3. **Test database.** In Neon, open the Treya project, Branches, New branch, name it
   `cloudflare-test`, from `main`. It starts as a copy of the live data and is kept apart from it.
   Open Connect on that branch, turn pooling off, and copy the address. It goes into the Worker
   as a secret in step 6, never into chat.
4. **Bot check (Turnstile).** Turnstile, Add widget, name `Treya admin`, mode Managed. Add the
   hostname after step 5 shows it (`treya-test.<your-name>.workers.dev`). Keep the site key and
   the secret key.
5. **Connect the code.** Workers and Pages, Create, Import a repository, connect GitHub, choose
   `Geldux/Treya`. Settings:
   - Project name: `treya-test` (must match, the test copy deploys under this name)
   - Production branch: `cloudflare`
   - Build command: `npm run cf:build`
   - Deploy command: `npx opennextjs-cloudflare deploy --env test`
   - Build variables: `SITE_NOINDEX` = `1`, `NEXT_PUBLIC_MEDIA_URL` = the r2.dev address,
     `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = the site key, `NEXT_PUBLIC_SITE_URL` = the workers.dev
     address (add it after the first build shows it, then build again)
6. **Secrets.** Worker `treya-test`, Settings, Variables and secrets, add as type Secret:
   `DATABASE_URL_UNPOOLED` (the Neon branch address) and `TURNSTILE_SECRET_KEY`. Optional:
   Razorpay test keys. Then Deployments, Retry the last build.

On the free plan the admin sign in will most likely be stopped by the 10 ms computing limit
(the password check takes about 87 ms on purpose, to slow down guessing). The shop pages and cash
orders work. The $5 Workers plan removes the limit.

## Setting up the live copy

Same as above with: project name `treya`, deploy command `npx opennextjs-cloudflare deploy`,
no `SITE_NOINDEX`, `NEXT_PUBLIC_SITE_URL` = `https://yourdomain.in`, the main Neon branch's
unpooled address, and production branch `main` once PR 11 is merged.

## From a computer instead

```bash
npm run cf:deploy:test    # needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
```

The token needs only: Account, Workers Scripts, Edit; Account, Workers R2 Storage, Edit;
Account, Account Settings, Read; and for the domain later, Zone, Workers Routes, Edit on that domain.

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
