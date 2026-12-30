import { z } from 'zod';

/**
 * Stage-5 AI seam (blueprint section 11): the exact contract any future
 * model output must satisfy before it can prefill the manual invoice form.
 * The AI never saves anything and never computes money; the server converts
 * unitPrice (SAR, decimals allowed) to halalas and recomputes all totals.
 */
export const invoiceDraftSchema = z.strictObject({
  customerName: z.string().trim().min(1).max(160),
  currency: z.literal('SAR'),
  dueInDays: z.number().int().min(0).max(365).nullable(),
  items: z
    .array(
      z.strictObject({
        description: z.string().trim().min(1).max(240),
        quantity: z.number().positive().max(1_000_000),
        unitPrice: z.number().min(0),
        unit: z.string().trim().max(30).optional(),
      }),
    )
    .min(0)
    .max(100),
  notes: z.string().trim().max(500).nullable(),
  missingFields: z.array(z.enum(['customerName', 'dueInDays', 'items'])).default([]),
});

export type InvoiceDraft = z.infer<typeof invoiceDraftSchema>;

export const aiDraftRequestSchema = z.strictObject({
  text: z.string().trim().min(3).max(2000),
});
