import { Types } from 'mongoose';
import { Counter } from '../models/Counter';

/**
 * Gapless per-business invoice numbering: INV-YYYY-NNNNNN.
 *
 * The sequence is taken from a per-business/per-year counter with an
 * ATOMIC findOneAndUpdate($inc) (Laravel analogue: SELECT ... FOR UPDATE
 * then increment, but without the row-lock ceremony). Two concurrent
 * issues can therefore never receive the same number.
 */
export async function nextInvoiceNumber(businessId: string, now: Date = new Date()): Promise<string> {
  const year = now.getUTCFullYear();
  const counter = await Counter.findOneAndUpdate(
    { businessId: new Types.ObjectId(businessId), year },
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  );
  if (!counter) {
    throw new Error('Failed to allocate invoice number');
  }
  return `INV-${year}-${String(counter.seq).padStart(6, '0')}`;
}
