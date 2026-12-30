import { Router } from 'express';
import * as ai from '../controllers/aiController';
import { requireAuth } from '../middleware/requireAuth';
import { aiLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { aiDraftRequestSchema } from '../schemas/invoiceDraft';

export const aiRouter = Router();

// Abuse controls are attached NOW so Stage 5 changes nothing about posture.
aiRouter.post('/draft-invoice', requireAuth, aiLimiter, validate({ body: aiDraftRequestSchema }), ai.draftInvoice);
