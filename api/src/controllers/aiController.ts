import type { Request, Response, NextFunction } from 'express';
import { notImplemented } from '../utils/errors';

/**
 * Stage-5 seam: authenticated, rate-limited, schema-validated route that
 * answers with a machine-readable "not implemented" code. When the AI phase
 * lands, this handler calls aiService.generateDraft(text, minimalContext)
 * and returns the Zod-validated InvoiceDraft for user review - nothing else
 * about the contract changes.
 */
export function draftInvoice(_req: Request, _res: Response, next: NextFunction): void {
  next(notImplemented('AI drafting is planned for Stage 5 and is not implemented yet'));
}
