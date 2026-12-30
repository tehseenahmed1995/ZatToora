# Lessons - Tasks 9 + 15-17 (accounts, seed, deployment, docs)

## Seeding through the service layer
- `api/scripts/seed.ts` never inserts raw documents: it registers the demo
  business/users, then creates drafts and issues/pays/cancels them through
  `invoiceService`, so numbering, halala totals, snapshots, and QR payloads
  are produced by the exact production code paths (Laravel seeder calling
  actions/services instead of raw DB inserts).
- The script is idempotent: it wipes only the demo business's cascade and
  recreates everything, so demo dashboards stay realistic after reruns.

## PaaS deployment vs VPS habits
- You are used to configuring nginx/PHP-FPM/env on a server. On Render and
  Vercel the build/start commands and dashboard env vars replace that layer:
  `npm ci && npm run build` + `npm run start` for the API (root `api/`),
  auto-detected Next.js for `web/` (root `web/`).
- Environment discipline: `NODE_ENV=production`, a long rotated `JWT_SECRET`,
  a least-privilege Atlas DB user, and `CLIENT_ORIGIN` set to the exact
  Vercel URL so credentials CORS + the cookie pair stay tight.

## Cross-domain cookies
- Web on `*.vercel.app` and API on `*.onrender.com` are different sites, so
  the session cookie must be `SameSite=None; Secure` or browsers drop it on
  credentialed fetches. Test live login EARLY (docs/deploy-accounts.md has
  the checklist); the documented fallback is proxying `/api` on one domain.

## Documentation and commit hygiene
- The README is the artifact interviewers open first: run steps, honest ZATCA
  scope note, architecture, and test instructions.
- Small commits with intent-revealing messages (`feat(api): ...`) read like
  a changelog; reviewers read history before code.
