# Running Treya on a Node.js host

The same code runs on Vercel (today) and on a plain Node.js server such as managed Node.js
hosting. Nothing changes on Vercel until the domain is moved.

## What differs from Vercel

| Part | On Vercel | On a Node.js server |
| --- | --- | --- |
| Server | Vercel Functions | `node app.js` in the built `deploy/` folder (Next.js standalone server) |
| Uploaded photos | Vercel Blob | Files in `UPLOAD_DIR/treya-media`, served at `/media/treya-media/...` |
| Photos already uploaded on Vercel | Blob | Keep loading from their Blob address; nothing to copy on switch day |
| Photo resizing | Vercel image service | Next.js with `sharp`, on the server |
| Saved shop pages | Vercel cache | Next.js cache in `deploy/.next` (rebuilt after each deploy) |
| Admin sign in bot check | Vercel BotID | Cloudflare Turnstile when its two keys are set; rate limits and the trap field always |
| Visitor address (rate limits) | first `X-Forwarded-For` entry | the entry the host's proxy adds (`TRUSTED_PROXY_HOPS`, default 1), or `CLIENT_IP_HEADER` |
| Health check | none | `GET /api/health/`: 200 when the site and database answer, 503 when the database does not |

## Settings on the host

| Name | Needed | Notes |
| --- | --- | --- |
| `DATABASE_URL_UNPOOLED` | Yes | Neon direct address (not the pooled one). |
| `UPLOAD_DIR` | Yes | Absolute path of a folder outside the app folder that deploys never replace, for example `/home/<account>/treya-uploads`. Back it up. |
| `NEXT_PUBLIC_SITE_URL` | Yes, at build time | `https://treya.store` |
| `PORT` | Usually set by the host | The server listens on it. |
| `BIND_HOST` | Optional | Address to listen on, default `0.0.0.0`. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | For online payment | Client's own Razorpay account. |
| `ADMIN_SETUP_CODE` | Only before the first owner exists | Already used on the live data. |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Recommended | Free from Cloudflare Turnstile; the site key is needed at build time. |
| `TRUSTED_PROXY_HOPS` / `CLIENT_IP_HEADER` | If the host says so | How the host's proxy passes on the visitor's address. |
| `PHOTO_STORAGE_GB` | Optional | Space shown on the admin Usage page, default 10. |

## Building

Build on GitHub, not on the host: some hosts limit heavy use of the server for more than about
90 seconds. Measured on 29 December 2026: the build takes about 8 seconds on 4 cores and peaks at
about 760 MB of memory across all build processes; the built `deploy/` folder is about 49 MB.

```bash
npm ci
npm run build:node   # standalone build, packed into deploy/
npm run smoke        # starts deploy/app.js and checks the main pages (add DATABASE_URL_UNPOOLED to check the database too)
npm run start:node   # run it
```

`deploy/` holds everything the server needs, including the `sharp` files for Linux x64. If the
host is not Linux x64, run `npm ci` and `npm run build:node` on a machine of the same kind.

The workflow **Build for the Node.js host** (`.github/workflows/deploy-node.yml`) does this on
GitHub when started by hand, and puts the result on the `production-build` branch. Point the
host's GitHub deploy at that branch, with `app.js` as the startup file and no build command. The
workflow needs the repository secret `DATABASE_URL_UNPOOLED` and the variable
`NEXT_PUBLIC_SITE_URL`.

## After switching

1. Open `https://treya.store/api/health/`: it should answer `{"ok":true,"db":"ok"}`.
2. Upload a photo in the admin, redeploy, and check the photo is still there.
3. In Razorpay, set the webhook to `https://treya.store/api/razorpay/webhook`.
4. Place a test cash order and, with test keys, a test paid order.

## Going back

The Vercel project stays as it is. Point the domain back at Vercel. Both use the same database, so
no orders are lost. Photos uploaded on the new host would need copying to Blob first.
