# Deployment accounts walkthrough (Task 9 / Task 16 runbook)

Goal: wire the repo to GitHub, MongoDB Atlas, Render (or Railway), and Vercel,
then deploy with a cross-domain cookie login that works on the live URLs.
Every step is clickable UI work - no CLI sign-ins required.

## 0. Prerequisites
- Node.js >= 20 and Git installed locally.
- The repo root: `/home/tehseen/DevSpace/Node/ZatToora` (contains `api/` and `web/`).
- Enable 2FA on every account you create below (GitHub, Atlas, Render/Railway, Vercel, email).

## 1. GitHub
1. Create an account at github.com, then a new **empty private repo** (suggested name `ZatToora`). Do not add README/license (the local repo already has them).
2. From the workspace root:
   ```bash
   git remote add origin git@github.com:<user>/ZatToora.git   # or the HTTPS URL
   git push -u origin main
   ```
3. Verification: the repo shows the `docs/implementation-plan.md` file and both project folders.
4. Hygiene: enable Dependabot alerts (Repo → Settings → Code security).

## 2. MongoDB Atlas (free tier)
1. Sign up at cloud.mongodb.com; create an organization/project named `prompttoinvoice`.
2. **Build a database → M0 (Free)** cluster in the nearest region.
3. Database access → **Add new database user**:
   - Username: `pti-app`; password: a long random value (store it in a password manager).
   - Role: `readWrite` on a database named `prompttoinvoice` (built-in role "Read and write to any database" is the quick option; the scoped role is better).
4. Network access → **Add IP address**: for local development add your current IP; for Render/Railway outbound you may need `0.0.0.0/0` (allow-from-anywhere) because egress IPs are dynamic - note this as a known trade-off for the demo tier and restrict it back later.
5. Get the connection string (Database → Connect → Drivers → Node.js): replace `<password>` and set the DB name:
   `mongodb+srv://pti-app:<password>@cluster0.xxxxx.mongodb.net/prompttoinvoice?retryWrites=true&w=majority`
6. Verification (curl not applicable; use the app itself):
   ```bash
   cd api && cp .env.example .env   # fill MONGODB_URI + JWT_SECRET
   npm run seed                      # writes Arabic demo data through the service layer
   ```

## 3. Render (or Railway) - the API
1. Sign up at render.com (or railway.app) with GitHub, and import the repo.
2. **New Web Service**:
   - Root directory: `api`
   - Build command: `npm ci && npm run build`
   - Start command: `npm run start`
   - Instance: free tier.
3. Environment variables:
   - `MONGODB_URI` (Atlas string from step 2.5)
   - `JWT_SECRET` - generate with `openssl rand -hex 48`
   - `NODE_ENV=production`
   - `CLIENT_ORIGIN` - the final Vercel URL from step 4 (set it after the first deploy, then redeploy the API once).
4. Verification from any machine:
   ```bash
   curl https://<render-app>.onrender.com/api/health          # {"status":"ok"}
   curl -i https://<render-app>.onrender.com/api/auth/me       # 401 with the JSON error shape
   ```
5. Seed production data once (from your machine, pointing the same Atlas URI):
   ```bash
   cd api && MONGODB_URI=<atlas-uri> NODE_ENV=production npm run seed
   ```

## 4. Vercel - the web app (execute AFTER Task 10 exists - it does now)
1. Sign up at vercel.com with GitHub; **Add New Project** and import the same repo.
2. Root directory: `web`; framework auto-detects Next.js.
3. Environment variable: `NEXT_PUBLIC_API_URL=https://<render-app>.onrender.com`
4. Deploy; copy the production URL (e.g. `https://zattoora.vercel.app`) and set it as `CLIENT_ORIGIN` on Render, then redeploy the API.

## 5. Cross-domain cookie plan (do this early, not on demo day)
- The API sets the session cookie `pti_session` with `httpOnly`, `Secure`,
  `SameSite=None`, `path=/api` **in production** (see `api/src/utils/auth.ts`).
- CORS on the API allows exactly the Vercel origin with credentials
  (`api/src/app.ts` uses `CLIENT_ORIGIN`).
- Early verification checklist:
  1. Open the Vercel URL in a normal browser window; sign up a fresh account.
  2. Confirm the browser DevTools → Application → Cookies shows `pti_session`
     on the **API domain** (HttpOnly, Secure, SameSite=None).
  3. Reload `/ar/dashboard`; you stay logged in.
  4. Toggle to `/en/dashboard`; still logged in; layout flips to LTR.
  5. If a browser blocks third-party cookies entirely, use the documented
     fallback: serve the web app and API behind one domain (proxy `/api` on
     Vercel to the Render service) so the cookie becomes first-party again.

## 6. Live smoke checklist (Task 16 gate)
- [ ] Landing page renders in Arabic; language toggle switches to English.
- [ ] Login with the seeded demo owner works across domains.
- [ ] Dashboard KPIs and monthly chart render seeded numbers.
- [ ] Create a draft, issue it, confirm it locks, record payment.
- [ ] Open the print view in both locales; save PDF via the browser.
- [ ] Scan the QR with a phone reader; decode shows the five TLV fields.
- [ ] 360 px viewport: sidebar collapses usable, nothing clips.
- [ ] Tenant isolation: log in as the demo accountant on another browser
      profile and confirm the same business data (accountant role) while a
      second registered business sees none of it.

## 7. Where each secret lives
| Secret | Where | Never in |
|---|---|---|
| Atlas password / URI | Atlas user + Render env + local `.env` | git |
| JWT_SECRET | Render env + local `.env` | git |
| NEXT_PUBLIC_API_URL | Vercel env (non-secret) | - |
