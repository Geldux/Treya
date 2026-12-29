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

## Backups

The site makes its own backups with two small tools that ship inside `deploy/tools/`. They need
only Node.js, no `pg_dump`.

- `tools/backup.mjs` saves every shop table in one consistent snapshot (products, pages,
  offers, orders, invoices, staff accounts, activity log) and copies the uploaded photos. Sign-in
  sessions are left out on purpose. Each backup is a folder named `treya-YYYYMMDD-HHMMSS` with
  `database.json.gz`, `photos/` and `manifest.json` (row counts and a checksum). Photos that the
  previous backup already holds are linked, not copied again. The newest `BACKUP_KEEP` backups
  are kept (default 14).
- `tools/restore.mjs <backup folder>` puts a backup back. It refuses a damaged backup, and it
  refuses to overwrite a database that already has orders unless `--replace` is added. On a new,
  empty database, start the site once (open `/api/health/`) so it creates its tables, then run it.

Set-up on the host (the owner or client does this, as it holds the database address):

1. Make a folder outside the website folder and outside `public_html`, for example
   `~/treya-backups`. Backups hold customers' names, phone numbers and addresses.
2. Make a file outside the website folder, for example `~/treya-backup.env`, readable only by the
   account (`chmod 600`), with three lines: `DATABASE_URL_UNPOOLED=...`, `UPLOAD_DIR=...` (the same
   folder the site uses) and `BACKUP_DIR=~/treya-backups` written as a full path.
3. Add a daily cron job in the hosting panel, at a quiet hour:
   `cd ~/path-to-site && node --env-file=$HOME/treya-backup.env tools/backup.mjs`
4. Once a week, download the newest backup folder from the hosting file manager and keep it
   somewhere the client owns (their computer or their own Google Drive). A backup that lives only
   on the same server is lost with the server.

Never put a backup in the repository, in a GitHub Actions artifact or in a public folder.

Neon also keeps its own short restore history for the database; check the client's Neon plan for
how far back it goes.

## Logs and errors

Every line the server writes goes through `lib/server/log.js`, which hides email addresses, phone
numbers, long numbers (PIN codes, card or account numbers, one-time codes), database addresses
and password-like values before they reach the host's log files. Each failed request also writes
one line of JSON with `"level":"error"`, the page, and a `ref-...` reference that matches the
one a visitor sees on the error page. Search the host's Node.js app log for `"level":"error"`.

## Uptime monitor

Suggested: UptimeRobot's free plan. Its help page says the free plan may be used for business
sites; it checks every 5 minutes and sends email alerts. Add one HTTP(s) monitor for
`https://treya.store/api/health/` and send alerts to `info@treya.store`. The health check answers
503 when the database cannot be reached, so the monitor also catches a database problem. The
account is opened by the client or owner, not by developers.

## Tests and evidence

Run on GitHub for every pull request (`.github/workflows/ci.yml`), with a throwaway PostgreSQL:

- `scripts/smoke.mjs`: main pages, photos, health check, error pages.
- `scripts/e2e.mjs`: first owner setup, sign in, roles, photo upload and resizing, photo kept after
  a redeploy, cash order with stock and invoice, 20 shoppers at once for 5 items, online payment with
  a stand-in Razorpay (signature, wrong amount, webhooks, repeated events, partial and full refunds),
  and a check that the server log holds no customer, staff or secret values.
- `scripts/backup-check.mjs`: backup, restore into a second empty database, every table compared
  row for row, photos back, sign in and new order numbers on the restored copy.

Results from the last local run are in `docs/evidence/`. `scripts/load.mjs` is a load test for a
copy on your own machine only (`npm install --no-save autocannon` first); never run it against the
live site or a host. Its last result is in `docs/evidence/load.md`.

## After switching

1. Open `https://treya.store/api/health/`: it should answer `{"ok":true,"db":"ok"}`.
2. Upload a photo in the admin, redeploy, and check the photo is still there.
3. Run the backup once by hand and check a `treya-...` folder appears in the backup folder.
4. In Razorpay, set the webhook to `https://treya.store/api/razorpay/webhook`.
5. Add the uptime monitor.
6. Place a test cash order and, with test keys, a test paid order.

## Going back

The Vercel project stays as it is. Point the domain back at Vercel. Both use the same database, so
no orders are lost. Photos uploaded on the new host would need copying to Blob first.
