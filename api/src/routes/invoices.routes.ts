import { Router } from 'express';
import * as invoices from '../controllers/invoicesController';
import { requireAuth, requireRole } from '../middleware/requireAuth';
import { validate } from '../middleware/validate';
import {
  idParams,
  invoiceCancelSchema,
  invoiceCreateSchema,
  invoiceIssueSchema,
  invoiceListQuery,
  invoicePaymentSchema,
  invoiceUpdateSchema,
} from '../schemas';

export const invoicesRouter = Router();
invoicesRouter.use(requireAuth);

invoicesRouter.get('/', validate({ query: invoiceListQuery }), invoices.list);
invoicesRouter.post('/', validate({ body: invoiceCreateSchema }), invoices.create);
invoicesRouter.get('/:id', validate({ params: idParams }), invoices.getOne);
invoicesRouter.put('/:id', validate({ params: idParams, body: invoiceUpdateSchema }), invoices.update);
invoicesRouter.delete('/:id', validate({ params: idParams }), invoices.remove);
invoicesRouter.post('/:id/issue', validate({ params: idParams, body: invoiceIssueSchema }), invoices.issue);
invoicesRouter.post('/:id/payments', validate({ params: idParams, body: invoicePaymentSchema }), invoices.pay);
invoicesRouter.post(
  '/:id/cancel',
  requireRole('owner'),
  validate({ params: idParams, body: invoiceCancelSchema }),
  invoices.cancel,
);
