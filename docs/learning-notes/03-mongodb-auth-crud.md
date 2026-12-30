# Lessons - Tasks 4-6 (MongoDB, auth, CRUD APIs)

## MongoDB vs MySQL/Eloquent
- A collection ≈ a table, but without fixed columns; a document ≈ a row with
  an `_id`. Invoices embed their line items because lines are always read and
  written with the parent and must snapshot prices at issue time.
- Indexes are declared on schemas and created via `syncIndexes()`; the
  partial unique index on `businessId + invoiceNumber` enforces gapless,
  duplicate-free numbering at the database layer as well as in the service.
- Atomic `findOneAndUpdate({ $inc: { seq: 1 } })` on a counter document is
  Mongo's answer to `SELECT ... FOR UPDATE` + increment - two concurrent
  issues can never take the same number (tested concurrently).
- Aggregations (`$match`, `$group`) are the `GROUP BY` pipeline behind the
  dashboard's billed/collected/overdue KPIs.

## Auth and security middleware
- bcryptjs cost 12 hashes passwords (Hash::make analogue); hashes never leave
  the service layer.
- Sessions are JWTs in an httpOnly cookie - unlike Sanctum's DB-backed token,
  the server stays stateless; `path=/api` scopes the cookie, and production
  flips to `SameSite=None; Secure` because web (Vercel) and API (Render) are
  different origins.
- Middleware chain order matters exactly like Laravel's HTTP kernel stack:
  helmet → cors → cookieParser → body limit → routes → errorHandler.
- `requireAuth`/`requireRole` mirror `auth:sanctum` gates; services re-check
  sensitive rules (defense in depth, e.g. owner-only cancel).
- Tenant isolation: every authenticated query filters `businessId` - the
  Mongo equivalent of Eloquent global scopes; cross-tenant reads simply 404,
  which the Supertest suite proves with two businesses.

## CRUD APIs
- Route → thin controller → service → model keeps controllers like Laravel's
  resource controllers: parse, delegate, respond.
- Zod `validate({ body, query, params })` replaces FormRequest validation and
  returns the machine-coded error shape the UI localizes later.
- Pagination shape (`items,total,page,limit`) is shared across customers,
  products, and invoices lists.
