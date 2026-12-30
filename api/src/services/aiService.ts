import { InvoiceDraft } from '../schemas/invoiceDraft';

/**
 * Stage-5 AI seam (blueprint section 11) - intentionally NOT implemented yet.
 *
 * Guardrails that any future provider-backed implementation must keep:
 *  - Draft only: nothing is saved and nothing is auto-issued; the user
 *    reviews the prefilled manual invoice form and confirms.
 *  - Structured output: the model must return JSON that parses against the
 *    shared InvoiceDraft Zod schema; anything else is rejected.
 *  - Server-side maths: unitPrice arrives as SAR decimals and is converted
 *    to halalas by the server, which recomputes VAT and totals; model
 *    totals are ignored.
 *  - Ask when unclear: missing facts surface as missingFields and the UI
 *    asks the user instead of guessing.
 *  - Minimal context: send only the user's text plus existing customer and
 *    item names for matching - never full records or credentials.
 *  - Abuse controls: authenticated route, per-user rate limit, input length
 *    cap (enforced by aiDraftRequestSchema), prompt text treated strictly
 *    as data (no tool access, no actions beyond drafting).
 */
export interface AiDraftContext {
  customerNames: string[];
  itemNames: string[];
}

export interface AiService {
  generateDraft(text: string, context: AiDraftContext): Promise<InvoiceDraft>;
}

export class NotImplementedAiService implements AiService {
  async generateDraft(): Promise<InvoiceDraft> {
    throw new Error('AI drafting is planned for Stage 5 and is not implemented yet');
  }
}

export const aiService: AiService = new NotImplementedAiService();
