# Lessons - Tasks 7 + 8 (invoice lifecycle, AI seam)

## Lifecycle as a state machine
- Draft → Issued → (Paid | Cancelled); Overdue is DERIVED at read time
  (`dueDate < today` and still Issued) and never stored - derived state that
  lives in two places eventually disagrees.
- Issuing is one conditional `findOneAndUpdate` that only matches
  `status: 'Draft'`: it assigns the number, snapshots seller/customer,
  recomputes halala totals, stores the QR payload, and locks the document.
  Every later mutation path refuses the transition - immutability enforced
  in the service layer, not only in the UI (tested).
- Cancellation requires the owner role and a stored reason; numbers are never
  reused. A production e-invoicing system would issue credit notes instead.

## Designing the Stage-5 seam
- The future AI is a thin adapter: `aiService.generateDraft(text, context)`
  returns an `InvoiceDraft` validated by a shared Zod schema
  (`schemas/invoiceDraft.ts`). The stub route returns a machine-coded 501
  behind auth + rate limiting NOW, so Stage 5 changes one implementation,
  zero contracts.
- Guardrails encoded in types/docs: draft-only output, JSON-only validated by
  Zod, server-side halala math (model totals ignored), missing facts surfaced
  as `missingFields`, minimal context (names only, never full records),
  prompt text treated strictly as data.
