import type { Request, Response, NextFunction } from 'express';
import type { HydratedDocument } from 'mongoose';
import { Business, IBusiness } from '../models/Business';
import { notFound } from '../utils/errors';

function serialize(business: HydratedDocument<IBusiness>) {
  return {
    id: String(business._id),
    nameAr: business.nameAr,
    nameEn: business.nameEn,
    vatNumber: business.vatNumber,
    crNumber: business.crNumber,
    addressLine: business.addressLine,
    city: business.city,
    phone: business.phone,
    email: business.email,
    logoPath: business.logoPath,
  };
}

export async function getBusiness(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const business = await Business.findById(req.user!.businessId);
    if (!business) {
      next(notFound('Business not found'));
      return;
    }
    res.json(serialize(business));
  } catch (err) {
    next(err);
  }
}

export async function updateBusiness(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const business = await Business.findByIdAndUpdate(
      req.user!.businessId,
      { $set: req.validated.body as Partial<IBusiness> },
      { new: true, runValidators: true },
    );
    if (!business) {
      next(notFound('Business not found'));
      return;
    }
    res.json(serialize(business));
  } catch (err) {
    next(err);
  }
}

export async function saveLogoPath(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'A logo file is required' } });
      return;
    }
    const business = await Business.findByIdAndUpdate(
      req.user!.businessId,
      { $set: { logoPath: `/uploads/${file.filename}` } },
      { new: true },
    );
    if (!business) {
      next(notFound('Business not found'));
      return;
    }
    res.json({ logoPath: business.logoPath });
  } catch (err) {
    next(err);
  }
}
