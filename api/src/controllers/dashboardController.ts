import type { Request, Response, NextFunction } from 'express';
import { dashboardMonthly, dashboardSummary } from '../services/invoiceService';

export async function summary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await dashboardSummary(req.user!.businessId));
  } catch (err) {
    next(err);
  }
}

export async function monthly(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ items: await dashboardMonthly(req.user!.businessId) });
  } catch (err) {
    next(err);
  }
}
