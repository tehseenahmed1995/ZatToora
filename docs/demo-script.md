# Five-minute demo script and interview Q&A (Task 17)

Demo credentials after seeding:
- Owner: `owner@demo.prompttoinvoice.sa` / `Demo@12345`
- Accountant: `accountant@demo.prompttoinvoice.sa` / `Demo@12345`

## 0:00 - Landing page (Arabic, toggle to English)
Say: the problem for Saudi small businesses - manual invoices, VAT mistakes,
English-first tools - and who this is for (freelancers, small service firms).

## 0:30 - Log in to the live app; dashboard
Point at the KPI cards (billed, collected, outstanding, overdue) and the
monthly chart; note that every number comes from MongoDB aggregations over
halala integers.

## 1:30 - Create an invoice manually
Pick a customer, add two line items, show the live totals as you type. Say:
the client math is display-only; the Express service recomputes every amount
in integer halalas with half-up rounding before persisting.

## 2:30 - Issue the invoice; open the print view
Show the sequential `INV-YYYY-NNNNNN` number, the lock note (immutable after
issue), and the ZATCA Phase-1-style QR. Mention the TLV structure and that
the length byte counts UTF-8 bytes (Arabic names are longer in bytes than
characters).

## 3:30 - The AI seam
Call `POST /api/ai/draft-invoice` (authenticated) and show the 501 contract,
or show `schemas/invoiceDraft.ts` in the code. Say: Stage 5 plugs in here -
the model only drafts JSON validated by this Zod schema; the server converts
prices to halalas, recomputes totals, and the user confirms; nothing
auto-issues.

## 4:30 - Show the code
`api/src/services/vat.ts` (rounding rule comment), `api/src/services/zatcaQr.ts`
(TLV encoder), and `api/src/tests/zatcaQr.test.ts` (golden payload test).
Close with the roadmap: credit notes, password reset, Phase 2 integration.

## Likely questions - short strong answers
- **Why a separate Express API instead of only Next.js?** Clear service
  boundaries and real Node/Express skills; the API can later serve a mobile
  app unchanged.
- **Why MongoDB for invoices?** An invoice with embedded line items is a
  document and an immutable snapshot; money is stored as integers and numbering
  uses an atomic counter. For heavy reporting or multi-document transactions I
  would reconsider the choice.
- **How do you avoid floating-point money errors?** Integer halalas, a tested
  half-up rounding rule, and totals summed from rounded lines.
- **How do you prevent the AI from inventing amounts?** It only drafts; JSON is
  validated by Zod; the server recomputes; the user confirms; nothing
  auto-issues.
- **How did you handle RTL?** Logical Tailwind utilities, `dir` from the
  locale on `<html>`, Arabic-first font, mirrored directional icons only,
  `<bdi>` for mixed tokens, Intl with `nu-latn` digits, and a QA checklist.
- **Is it ZATCA compliant?** It follows Phase-1 ideas (fields, 15% VAT, TLV
  QR). It is not certified and does not integrate with Phase 2/Fatoora;
  Phase 2 needs onboarding, the XML format, a cryptographic stamp, and
  clearance/reporting.
- **How is the app secured?** bcrypt cost 12, httpOnly JWT cookie, Zod at
  every boundary, tenant filtering on every query, rate limits, helmet,
  install scripts disabled, secrets only in env vars.
- **What next?** Credit notes, password reset, Phase 2 integration, Hijri
  date option, better reporting.
