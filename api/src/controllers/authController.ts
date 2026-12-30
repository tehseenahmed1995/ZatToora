import type { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { Business } from '../models/Business';
import { User } from '../models/User';
import {
  clearSessionCookie,
  hashPassword,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../utils/auth';
import { conflict, unauthenticated } from '../utils/errors';

interface RegisterBody {
  name: string;
  email: string;
  password: string;
  businessNameAr: string;
  businessNameEn?: string;
  vatNumber: string;
  crNumber?: string;
  addressLine: string;
  city?: string;
}

/** Registration creates the owner user AND their business in one flow;
 * every later query is scoped to that businessId. */
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.validated.body as unknown as RegisterBody;
    const existing = await User.exists({ email: body.email });
    if (existing) {
      next(conflict('An account with this email already exists'));
      return;
    }

    const passwordHash = await hashPassword(body.password);

    // Temporary owner ObjectId is replaced with the real user id right after
    // the user row exists (user and business reference each other).
    const business = await Business.create({
      ownerId: new Types.ObjectId(),
      nameAr: body.businessNameAr,
      nameEn: body.businessNameEn,
      vatNumber: body.vatNumber,
      crNumber: body.crNumber,
      addressLine: body.addressLine,
      city: body.city,
    });

    const user = await User.create({
      email: body.email,
      name: body.name,
      passwordHash,
      role: 'owner',
      businessId: business._id,
    });

    business.ownerId = user._id;
    await business.save();

    setSessionCookie(res, signSessionToken(user));
    res.status(201).json({
      user: { id: String(user._id), email: user.email, name: user.name, role: user.role },
      business: { id: String(business._id), nameAr: business.nameAr },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.validated.body as unknown as { email: string; password: string };
    const user = await User.findOne({ email: body.email });
    const ok = user ? await verifyPassword(body.password, user.passwordHash) : false;
    if (!user || !ok) {
      next(unauthenticated('Invalid email or password'));
      return;
    }
    setSessionCookie(res, signSessionToken(user));
    res.json({
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
        businessId: String(user.businessId),
      },
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req: Request, res: Response): void {
  clearSessionCookie(res);
  res.json({ status: 'ok' });
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const business = await Business.findById(user.businessId);
    res.json({
      user: { id: user.id, email: user.email, role: user.role, businessId: user.businessId },
      business,
    });
  } catch (err) {
    next(err);
  }
}
