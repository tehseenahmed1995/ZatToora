# Lessons - Tasks 10-14 (Next.js, RTL, screens, print/QR)

## React vs Blade
- A component is a reusable Blade partial whose props come from JavaScript
  instead of the view composer; state (`useState`, React Hook Form) replaces
  form request round-trips for instant feedback.
- App Router server components render on the server like classic Blade views;
  client components (`'use client'`) hydrate interactivity only where needed -
  forms, the chart, the QR renderer, action buttons. Server pages call the API
  through `lib/api.server.ts` so `next/headers` never leaks into client
  bundles.
- Layouts (`[locale]/layout.tsx`, `(app)/layout.tsx`) compose chrome the way
  Blade layouts extend a parent, including the authenticated guard that
  redirects unauthenticated users to the localized login page.

## Arabic RTL first
- `dir` lives on `<html>` and flips with the locale; one stylesheet serves
  both directions because every utility is LOGICAL (`ms/me/ps/pe/text-start`)
  - physical `left/right` classes are banned by convention.
- Fonts: IBM Plex Sans Arabic via `next/font` with `--font-arabic`.
- Numbers/dates: `Intl` with `ar-SA-u-nu-latn` (Western digits on invoices)
  and `ar-SA-u-ca-gregory-nu-latn` (plain `ar-SA` defaults to Hijri).
- Mixed-direction tokens (emails, VAT numbers, invoice numbers) are wrapped
  in `<bdi>` or `dir="ltr"` inputs; only directional icons mirror
  (`rtl:rotate-180`), never logos or checkmarks.
- Charts keep numeric axes LTR inside a `dir="ltr"` wrapper while labels and
  legends localize.

## Forms and authoritative state
- React Hook Form + shared Zod resolvers give typed client validation that
  mirrors the API's; SAR inputs convert to integer halalas on submit, and
  after saving the UI renders SERVER totals, never client arithmetic.
- Field arrays power the invoice lines; the product `<select>` prefills a
  line's description, price, and VAT rate.
- Issued invoices render read-only; the edit attempt on a locked record
  surfaces the API's coded error, localized to Arabic.

## Print/PDF
- `@media print` rules hide `.no-print`, flatten the sheet, and size the QR
  at 32 mm; the browser's own save-as-PDF produces the artifact - no
  headless-browser dependency (supply-chain + weight win).
- The print sheet includes all Phase-1-style fields: seller/buyer identity,
  VAT numbers, national address, invoice number, issue/due dates, item
  descriptions/quantities/prices, VAT, total, and the scannable TLV QR.
