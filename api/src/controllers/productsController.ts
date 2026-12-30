import type { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { IProduct, Product } from '../models/Product';
import { notFound } from '../utils/errors';

function scope(req: Request): { businessId: Types.ObjectId } {
  return { businessId: new Types.ObjectId(req.user!.businessId) };
}

export async function listProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit, search } = req.validated.query as { page: number; limit: number; search?: string };
    const filter: Record<string, unknown> = { ...scope(req) };
    if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const total = await Product.countDocuments(filter);
    const items = await Product.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.create({
      ...(req.validated.body as Partial<IProduct>),
      businessId: scope(req).businessId,
    });
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
}

function target(req: Request): { _id: string; businessId: Types.ObjectId } {
  return { _id: String(req.validated.params?.id), businessId: scope(req).businessId };
}

export async function getProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findOne(target(req));
    if (!product) {
      next(notFound('Product not found'));
      return;
    }
    res.json(product);
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await Product.findOneAndUpdate(
      target(req),
      { $set: req.validated.body as Partial<IProduct> },
      { new: true, runValidators: true },
    );
    if (!product) {
      next(notFound('Product not found'));
      return;
    }
    res.json(product);
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await Product.deleteOne(target(req));
    if (result.deletedCount === 0) {
      next(notFound('Product not found'));
      return;
    }
    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
}
