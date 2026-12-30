# PromptToInvoice KSA — ZatToora

[![CI](https://github.com/tehseenahmed1995/ZatToora/actions/workflows/ci.yml/badge.svg)](https://github.com/tehseenahmed1995/ZatToora/actions/workflows/ci.yml)
[![Node 20](https://img.shields.io/badge/node-20-green?logo=node.js)](https://nodejs.org)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue?logo=typescript)](https://www.typescriptlang.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green?logo=mongodb)](https://www.mongodb.com/atlas)

AI-ready Saudi invoicing platform for small businesses: Arabic-RTL-first web
app + separate Express API over MongoDB Atlas, implementing 15% VAT in
integer halalas, gapless invoice numbering, a ZATCA Phase-1-style TLV QR code,
and dashboard KPIs. Built as a learning/portfolio project with a clean seam
for Stage-5 AI (text → invoice draft), which is intentionally not implemented.

## Honest scope note
This project follows ZATCA e-invoicing **Phase 1 (Generation) ideas**: mandatory
fields, 15% VAT, and the TLV QR code. It is **not a certified ZATCA solution**
and does **not** integrate with the Fatoora platform (Phase 2: XML invoice
format, cryptographic stamp, clearance and reporting). Payment gateways,
subscription billing, and native mobile apps are also out of scope.

## Repository layout
```
api/    Express + TypeScript REST API (auth, business, customers, products,
        invoices lifecycle, dashboard aggregations, AI stub, seed script)
web/    Next.js App Router + React + TypeScript Arabic/English RTL UI
docs/   implementation plan, deployment runbook, demo script, learning notes
```
Blueprint documents live at the repo root (`PromptToInvoice-KSA-Blueprint.*`).

## Architecture
```mermaid
flowchart LR
  W["web/ Next.js (Vercel)"] -->|"fetch /api + credentials"| A["api/ Express (Render/Railway)"]
  A --> M[("MongoDB Atlas")]
```
Request flow: web (locale routing `ar`/`en`) → routes → middleware (auth, Zod
validation, rate limits) → services (VAT/halala math, numbering, TLV QR,
invoice lifecycle) → Mongoose models → Atlas. Money lives only as integer
halalas; invoice numbers come from an atomic `$inc` counter
(`INV-YYYY-NNNNNN`); issued invoices are immutable snapshots with embedded
line items and a Base64 TLV QR payload.

## Local setup
Prerequisites: Node >= 20, Git, and a MongoDB Atlas free cluster (see
`docs/deploy-accounts.md` for the guided walkthrough).

### API
```bash
cd api
cp .env.example .env      # set MONGODB_URI and a long JWT_SECRET
npm install
npm run dev               # http://localhost:4000/api/health
```

### Web
```bash
cd web
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev                   # http://localhost:3000/ar
```

### Tests and demo scripts
```bash
cd api
npm test                    # unit suites (VAT, money, TLV QR, env, drafts)
TEST_MONGODB_URI=mongodb://localhost:27017/prompttoinvoice-test npm test
npm run qr:example          # prints + decodes the golden TLV payload
npm run seed                # Arabic demo data through the service layer
```
Demo credentials after seeding: owner `owner@demo.prompttoinvoice.sa` /
`Demo@12345`, accountant `accountant@demo.prompttoinvoice.sa` / `Demo@12345`.

## Features
- Register/login/logout with an httpOnly JWT cookie; owner and accountant roles.
- Business profile (Arabic/English name, 15-digit VAT number, CR, address, logo upload).
- Customers and products/services CRUD with search and pagination.
- Invoice drafts → issue (number + snapshots + QR + lock) → pay / cancel-with-reason;
  Overdue derived at read time.
- Invoice list filters (status, date range, search) and a print-ready
  Arabic/English layout with save-as-PDF via the browser.
- Dashboard: billed/collected/outstanding/overdue KPIs, status mix, monthly chart.
- Arabic RTL by default with a remembered English toggle; logical CSS utilities only.
- Stage-5 AI seam: shared `InvoiceDraft` Zod schema + authenticated, rate-limited
  `POST /api/ai/draft-invoice` stub answering a machine-coded 501.

## Security posture
bcryptjs cost 12; httpOnly/Secure/SameSite cookie scoped to `/api`; Zod
validation with unknown-field rejection on body/query/params/env; login and AI
rate limits; helmet and credentials CORS allow-list; logo uploads restricted
to PNG/JPEG ≤ 1 MB with random filenames; tenant isolation via `businessId`
filtering on every authenticated query (covered by tests); `ignore-scripts=true`
and pinned exact dependencies in both projects; secrets only via environment.

## Deployment
Follow `docs/deploy-accounts.md`: push to GitHub; Atlas cluster + least-privilege
user; Render/Railway service rooted at `api/`; Vercel project rooted at `web/`
with `NEXT_PUBLIC_API_URL`; set `CLIENT_ORIGIN` to the Vercel URL, then verify
cross-domain login with the early-login checklist and run the live smoke list.

## Roadmap
Stage 5 (AI): real `aiService.generateDraft` provider + Arabic text and Web
Speech voice input, always draft-only with server-side math. Later: credit
notes, password reset, CSV export, Hijri dates, ZATCA Phase 2 integration.

## License
Portfolio/learning project. No warranty; not a certified ZATCA solution.
