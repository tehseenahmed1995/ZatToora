# Deployment Guide — PromptToInvoice KSA (ZatToora)

This document covers every step from a fresh clone to a live production URL.
It is split into two independent tracks:

- **Part A — Local development** (run on your own machine)
- **Part B — Production deployment** (Render API + Vercel web + MongoDB Atlas)

Each step states exactly which file to open, what to change, and how to verify it.

---

## Repo layout (reference)

```
ZatToora/
├── api/                      ← Express + TypeScript API
│   ├── .env.example          ← copy to .env for local dev
│   ├── .env                  ← your local secrets (git-ignored)
│   ├── src/
│   │   ├── config/env.ts     ← reads and validates process.env at boot
│   │   ├── utils/auth.ts     ← cookie settings (SameSite changes per NODE_ENV)
│   │   └── app.ts            ← CORS config reads CLIENT_ORIGIN from env
│   ├── dist/                 ← compiled output of `npm run build` (git-ignored)
│   └── scripts/seed.ts       ← Arabic demo data seeder
└── web/                      ← Next.js + React frontend
    ├── .env.example          ← copy to .env.local for local dev
    ├── .env.local            ← your local env (git-ignored)
    └── src/lib/api.ts        ← reads NEXT_PUBLIC_API_URL to know where the API is
```

---

## Part A — Local development

### A1. Clone and install

```bash
git clone https://github.com/tehseenahmed1995/ZatToora.git
cd ZatToora

# Install API dependencies
cd api && npm ci && cd ..

# Install web dependencies
cd web && npm ci && cd ..
```

---

### A2. Create the API environment file

**File to create:** `api/.env` (copied from `api/.env.example`)

```bash
cp api/.env.example api/.env
```

Then open `api/.env` in your editor and fill in every value:

```dotenv
# api/.env  — LOCAL DEVELOPMENT values

PORT=4000
NODE_ENV=development

# Your LERD local MongoDB (already running on your machine)
MONGODB_URI=mongodb://root:lerd@127.0.0.1:27017/prompttoinvoice?authSource=admin

# Generate once: openssl rand -hex 48
# Example (do NOT copy this — generate your own):
JWT_SECRET=a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2

# The web app origin — must match where you open the browser
CLIENT_ORIGIN=http://localhost:3000
```

> **What each variable controls:**
> - `PORT` → which port the API listens on
> - `NODE_ENV=development` → cookie is `SameSite=Lax` (no HTTPS needed locally) — **do not change this for local dev**
> - `MONGODB_URI` → your local LERD Mongo connection string
> - `JWT_SECRET` → signs every session token; must be at least 32 characters; keep it secret
> - `CLIENT_ORIGIN` → the CORS allow-list; must exactly match the browser URL of the web app

> **Never commit `api/.env`.** It is already in `.gitignore`.

---

### A3. Create the web environment file

**File to create:** `web/.env.local` (copied from `web/.env.example`)

```bash
cp web/.env.example web/.env.local
```

Open `web/.env.local`:

```dotenv
# web/.env.local  — LOCAL DEVELOPMENT values

# Where the browser (and Next.js server components) can reach the API
NEXT_PUBLIC_API_URL=http://localhost:4000
```

> **What this controls:**
> `api.ts` reads `NEXT_PUBLIC_API_URL` and prefixes every fetch with it.
> Locally the API is on port 4000, so `http://localhost:4000` is correct.

> **Never commit `web/.env.local`.** It is already in `.gitignore`.

---

### A4. Seed demo data (first time only)

This creates 8 Arabic customers, 8 products, and 20 invoices across statuses
in your local database:

```bash
cd api
npm run seed
```

Expected output:

```
--- Seed complete ---
Business: شركة النور للاستشارات (VAT 300000000000003)
Customers: 8, products: 8
Invoices: 14 issued (8 paid, 1 cancelled), 3 drafts

Demo credentials:
  Owner:      owner@demo.prompttoinvoice.sa / Demo@12345
  Accountant: accountant@demo.prompttoinvoice.sa / Demo@12345
```

> The seed script is **idempotent**: run it again at any time to reset demo data.

---

### A5. Start the API

**Option 1 — pm2 (recommended, survives terminal close):**

```bash
cd api
npm run build          # compiles TypeScript → api/dist/
pm2 start dist/src/server.js --name pti-api
pm2 save               # persists the process list
```

**Option 2 — development mode (hot-reload, tsx watch):**

```bash
cd api
npm run dev            # uses tsx --watch, no build step needed
```

> Verify it works:
> ```bash
> curl http://localhost:4000/api/health
> # Expected: {"status":"ok"}
> ```

---

### A6. Start the web dev server

Open a **second terminal**:

```bash
cd web
npx next dev -p 3000
```

> Verify it works: open `http://localhost:3000/ar` in your browser.
> You should see the Arabic landing page.
> Log in at `http://localhost:3000/ar/login` with the demo credentials from A4.

---

### A7. Local troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "Could not reach the server" on login | API is not running | Run `pm2 ls` or `curl http://localhost:4000/api/health`; restart with `pm2 restart pti-api` |
| Stuck on login page after correct credentials | Stale browser cookie from an old session | Open DevTools → Application → Cookies → delete `pti_session`, then try again |
| Dashboard shows 0 for everything | Seed was not run | Run `cd api && npm run seed` |
| `MONGODB_URI` connection error in API log | Wrong hostname or credentials | Check `api/.env` — for LERD local Mongo use `127.0.0.1`, not `lerd-mongo-9` |
| `JWT_SECRET must be at least 32 characters` on boot | Placeholder still in `.env` | Generate with `openssl rand -hex 48` and paste the result |

---

## Part B — Production deployment

### Overview

```
Browser
   │
   ├──→ Vercel (web/)        https://zattoora.vercel.app
   │         │
   │         └──→ Render (api/)   https://zattoora-api.onrender.com
   │                   │
   │                   └──→ MongoDB Atlas   cluster0.xxxxx.mongodb.net
```

The web app and the API are on **different origins**. The session cookie must
be `SameSite=None; Secure` for cross-site credentialed requests.
This is handled automatically when `NODE_ENV=production` in `api/src/utils/auth.ts`.

---

### B1. MongoDB Atlas (database)

**Where:** https://cloud.mongodb.com

1. **Sign up / log in** → create a new Project named `prompttoinvoice`.

2. **Build a cluster:**
   - Click **Build a Database** → choose **M0 Free** → pick the nearest region
   - Cluster name: `Cluster0` (the default)

3. **Create a database user:**
   - Left sidebar → **Database Access** → **Add New Database User**
   - Authentication: Password
   - Username: `pti-app`
   - Password: click **Autogenerate** → **copy and save this password** (you will need it in B3)
   - Built-in role: **Read and write to any database**
   - Click **Add User**

4. **Allow network access:**
   - Left sidebar → **Network Access** → **Add IP Address**
   - For **local development**: click **Add Current IP Address**
   - For **Render/Railway** (dynamic IPs): click **Allow Access from Anywhere** → `0.0.0.0/0`
     > This is a known trade-off for the free tier. Restrict it after demo.

5. **Get the connection string:**
   - Left sidebar → **Database** → click **Connect** on your cluster
   - Choose **Connect your application** → Driver: **Node.js** → Version: **5.5 or later**
   - Copy the string — it looks like:
     ```
     mongodb+srv://pti-app:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
     ```
   - Replace `<password>` with the password from step 3
   - Add the database name before the `?`:
     ```
     mongodb+srv://pti-app:YOURPASSWORD@cluster0.xxxxx.mongodb.net/prompttoinvoice?retryWrites=true&w=majority&appName=Cluster0
     ```
   - **Save this full string** — you will paste it into Render (B3) and your local `.env` (A2).

---

### B2. Update your local `.env` to use Atlas (optional but recommended)

> Do this if you want your local machine to also talk to Atlas instead of local Mongo.

**File:** `api/.env`

Change `MONGODB_URI` to the Atlas string from B1 step 5:

```dotenv
# api/.env  — if using Atlas locally

MONGODB_URI=mongodb+srv://pti-app:YOURPASSWORD@cluster0.xxxxx.mongodb.net/prompttoinvoice?retryWrites=true&w=majority&appName=Cluster0
```

Leave all other values unchanged.

---

### B3. Render — deploy the API

**Where:** https://render.com

1. **Sign up** using your GitHub account (tehseenahmed1995).

2. **New Web Service** → Connect a repository → select **ZatToora**.

3. Configure the service:

   | Setting | Value |
   |---|---|
   | **Name** | `zattoora-api` (or any name) |
   | **Root Directory** | `api` |
   | **Environment** | `Node` |
   | **Build Command** | `npm ci && npm run build` |
   | **Start Command** | `npm run start` |
   | **Instance Type** | Free |

4. **Add Environment Variables** (click **Advanced** → **Add Environment Variable**):

   | Key | Value | Notes |
   |---|---|---|
   | `NODE_ENV` | `production` | Tells the cookie to use `SameSite=None; Secure` |
   | `MONGODB_URI` | *(Atlas string from B1 step 5)* | Paste the full string including password |
   | `JWT_SECRET` | *(generate below)* | Run `openssl rand -hex 48` in your terminal, paste the output |
   | `CLIENT_ORIGIN` | *(leave blank for now — fill after B4)* | You will come back to this after Vercel is deployed |
   | `PORT` | `4000` | Optional — Render sets `PORT` automatically but explicit is cleaner |

5. Click **Create Web Service**. Render will clone the repo, run `npm ci && npm run build`, then `npm run start`.

6. **Verify** (wait ~2 minutes for first deploy):
   ```bash
   # Replace with your actual Render URL
   curl https://zattoora-api.onrender.com/api/health
   # Expected: {"status":"ok"}

   curl https://zattoora-api.onrender.com/api/auth/me
   # Expected: {"error":{"code":"UNAUTHENTICATED","message":"Authentication required"}}
   ```

7. **Copy your Render URL** (shown at top of the service page, e.g. `https://zattoora-api.onrender.com`). You need it in B4.

---

### B4. Vercel — deploy the web app

**Where:** https://vercel.com

1. **Sign up** using your GitHub account (tehseenahmed1995).

2. **Add New Project** → Import Git Repository → select **ZatToora**.

3. Configure:

   | Setting | Value |
   |---|---|
   | **Framework Preset** | Next.js (auto-detected) |
   | **Root Directory** | `web` |

4. **Add Environment Variables:**

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | `https://zattoora-api.onrender.com` *(your Render URL from B3 step 7)* |

5. Click **Deploy**. Vercel builds with `next build`.

6. **Copy your Vercel URL** (e.g. `https://zattoora.vercel.app`). You need it in B5.

---

### B5. Wire the two services together (CORS)

Now that both are deployed you can fill in the missing `CLIENT_ORIGIN` on Render.

1. Go to your Render service → **Environment** tab.

2. Find `CLIENT_ORIGIN` and set it to your **exact Vercel URL**, no trailing slash:
   ```
   https://zattoora.vercel.app
   ```

3. Click **Save Changes** — Render automatically redeploys the API with the updated value.

> **Why this matters:**
> `api/src/app.ts` reads `CLIENT_ORIGIN` from env and passes it to the CORS
> allow-list. Only requests from this exact origin are allowed to send credentials
> (the session cookie). If the value is wrong, the browser's preflight request
> gets rejected and login fails with a network error.

---

### B6. Seed production data

Run this once from your local machine, pointing at Atlas:

```bash
cd api

# Replace with your actual Atlas URI
MONGODB_URI="mongodb+srv://pti-app:YOURPASSWORD@cluster0.xxxxx.mongodb.net/prompttoinvoice?retryWrites=true&w=majority" \
NODE_ENV=production \
npm run seed
```

Expected output — same as local seed in A4. This creates the demo accounts in the production database.

---

### B7. Verify production login (cookie check)

This is the most important verification step — do it before sharing the demo link.

1. Open `https://zattoora.vercel.app/ar/login` in a **fresh private/incognito window**.

2. Log in with `owner@demo.prompttoinvoice.sa` / `Demo@12345`.

3. Open **DevTools → Application → Cookies** and find `pti_session` under the **API domain** (`zattoora-api.onrender.com`):

   | Attribute | Expected value |
   |---|---|
   | `HttpOnly` | ✓ checked |
   | `Secure` | ✓ checked |
   | `SameSite` | `None` |
   | `Path` | `/` |

4. Reload the page — you should stay on the dashboard (not redirected to login).

5. Toggle locale — `/en/dashboard` works without re-login.

> **If you are redirected back to login after a successful POST:**
> The cookie is not being set. Likely causes:
> - `NODE_ENV` is not `production` on Render → check the Render env tab.
> - `CLIENT_ORIGIN` on Render does not exactly match the Vercel URL (no trailing slash, correct scheme).
> - The browser is blocking `SameSite=None` cookies — test in Chrome; some browsers restrict them.

---

### B8. Production environment variables — complete reference

This table is the single reference for what goes where. Never put secrets in code or git.

#### `api/.env` (local development only — git-ignored)

| Variable | Example value | Description |
|---|---|---|
| `PORT` | `4000` | API listen port |
| `NODE_ENV` | `development` | Controls cookie SameSite + stack traces |
| `MONGODB_URI` | `mongodb://root:lerd@127.0.0.1:27017/prompttoinvoice?authSource=admin` | Local or Atlas URI |
| `JWT_SECRET` | *(output of `openssl rand -hex 48`)* | Session token signing key — min 32 chars |
| `CLIENT_ORIGIN` | `http://localhost:3000` | CORS allow-list — exact web app origin |

#### Render dashboard → Environment tab (production)

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | *(Atlas connection string with password)* |
| `JWT_SECRET` | *(generate with `openssl rand -hex 48` — different from local)* |
| `CLIENT_ORIGIN` | `https://zattoora.vercel.app` *(your exact Vercel URL)* |
| `PORT` | `4000` |

#### `web/.env.local` (local development only — git-ignored)

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` |

#### Vercel dashboard → Project Settings → Environment Variables (production)

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://zattoora-api.onrender.com` *(your exact Render URL)* |

---

### B9. After every code change

#### API change:

```bash
cd api
npm run build          # recompile TypeScript
git add . && git commit -m "..."
git push origin main   # Render auto-deploys on push to main
```

> No manual restart needed — Render watches `main` and redeploys automatically.

#### Web change:

```bash
cd web
git add . && git commit -m "..."
git push origin main   # Vercel auto-deploys on push to main
```

#### Rebuild pm2 locally after an API change:

```bash
cd api
npm run build
pm2 restart pti-api
```

---

### B10. Live smoke checklist

Run through this before sharing the demo URL:

- [ ] `https://<your-render-url>/api/health` returns `{"status":"ok"}`
- [ ] Landing page loads in Arabic at `https://<your-vercel-url>/ar`
- [ ] Language toggle switches to `/en` — layout flips to LTR
- [ ] Login with demo owner credentials lands on the Arabic dashboard
- [ ] Dashboard KPI cards show seeded numbers (not all zeros)
- [ ] Monthly chart has bars across several months
- [ ] Create a draft invoice → issue it → confirm the number is `INV-YYYY-000001` style and the form locks
- [ ] Record payment → status changes to Paid
- [ ] Open print view → save PDF in Arabic and English
- [ ] Scan the QR code on the printed invoice with a phone reader
- [ ] Log in as the accountant in a second browser profile — same business data, cannot cancel invoices
- [ ] 360 px viewport (browser DevTools → device toolbar) — nothing clips or overflows
