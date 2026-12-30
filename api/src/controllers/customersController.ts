import type { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { Customer, ICustomer } from '../models/Customer';
import { Invoice } from '../models/Invoice';
import { invalidState, notFound } from '../utils/errors';

function scope(req: Request): { businessId: Types.ObjectId } {
  return { businessId: new Types.ObjectId(req.user!.businessId) };
}

/** All handlers scope by req.user.businessId: cross-tenant reads and writes
 * simply do not match any document (404), which is the tenant isolation
 * guarantee tested in the API suite. */
export async function listCustomers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit, search } = req.validated.query as { page: number; limit: number; search?: string };
    const filter: Record<string, unknown> = { ...scope(req) };
    if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const total = await Customer.countDocuments(filter);
    const items = await Customer.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function createCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = {
      ...(req.validated.body as Partial<ICustomer>),
      businessId: scope(req).businessId,
    };
    const customer = await Customer.create(payload);
    res.status(201).json(customer);
  } catch (err) {
    next(err);
  }
}

function target(req: Request): { _id: string; businessId: Types.ObjectId } {
  return { _id: String(req.validated.params?.id), businessId: scope(req).businessId };
}

export async function getCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const customer = await Customer.findOne(target(req));
    if (!customer) {
      next(notFound('Customer not found'));
      return;
    }
    res.json(customer);
  } catch (err) {
    next(err);
  }
}

export async function updateCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const customer = await Customer.findOneAndUpdate(
      target(req),
      { $set: req.validated.body as Partial<ICustomer> },
      { new: true, runValidators: true },
    );
    if (!customer) {
      next(notFound('Customer not found'));
      return;
    }
    res.json(customer);
  } catch (err) {
    next(err);
  }
}

export async function deleteCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.validated.params?.id);
    const invoiced = await Invoice.exists({
      customerId: new Types.ObjectId(id),
      businessId: scope(req).businessId,
    });
    if (invoiced) {
      next(invalidState('This customer has invoices and cannot be deleted'));
      return;
    }
    const result = await Customer.deleteOne(target(req));
    if (result.deletedCount === 0) {
      next(notFound('Customer not found'));
      return;
    }
    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
}
