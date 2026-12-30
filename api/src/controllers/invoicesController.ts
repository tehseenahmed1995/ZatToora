import type { Request, Response, NextFunction } from 'express';
import {
  cancelInvoice,
  createDraft,
  deleteDraft,
  getInvoice,
  issueInvoice,
  listInvoices,
  recordPayment,
  updateDraft,
  type DraftInput,
  type InvoiceListQuery,
  type IssueInput,
} from '../services/invoiceService';

function id(req: Request): string {
  return String(req.validated.params?.id);
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await listInvoices(req.user!, req.validated.query as unknown as InvoiceListQuery));
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.status(201).json(await createDraft(req.user!, req.validated.body as unknown as DraftInput));
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await getInvoice(req.user!, id(req)));
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await updateDraft(req.user!, id(req), req.validated.body as Partial<DraftInput>));
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await deleteDraft(req.user!, id(req));
    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
}

export async function issue(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await issueInvoice(req.user!, id(req), (req.validated.body ?? {}) as IssueInput));
  } catch (err) {
    next(err);
  }
}

export async function pay(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = (req.validated.body ?? {}) as { paidAt?: string };
    res.json(await recordPayment(req.user!, id(req), body.paidAt));
  } catch (err) {
    next(err);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.validated.body as unknown as { reason: string };
    res.json(await cancelInvoice(req.user!, id(req), body.reason));
  } catch (err) {
    next(err);
  }
}
