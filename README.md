# Treya

Online store for Treya hair care: storefront, checkout (Razorpay and cash on delivery) and an
admin panel, built with Next.js and PostgreSQL.

**Start here:** [docs/roadmap.md](docs/roadmap.md) has where the project stands, the decisions made,
open work and the next steps in order. [docs/plan.md](docs/plan.md) is the agreed production
hosting and deployment plan.

```bash
npm install
npm run dev     # local preview at http://localhost:3000 (works without a database, using built-in content)
npm run build   # production build
npm run start   # run the production build
```

- Admin panel guide: `docs/admin-panel.md`
- Design notes: `docs/design-spec.md`
- Content defaults (used until the admin saves its own): `lib/defaults.js`, `lib/pages.js`
- Styles: `app/globals.css`, `app/admin/admin.css`. Images: `public/images/`
