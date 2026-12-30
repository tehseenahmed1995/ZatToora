import { describe, expect, it } from 'vitest';
import { invoiceDraftSchema } from '../schemas/invoiceDraft';

describe('InvoiceDraft contract (Stage-5 AI seam)', () => {
  const valid = {
    customerName: 'شركة الأفق للتجارة',
    currency: 'SAR',
    dueInDays: 30,
    items: [{ description: 'استشارة', quantity: 10, unitPrice: 120 }],
    notes: null,
    missingFields: [],
  };

  it('accepts a valid draft', () => {
    expect(invoiceDraftSchema.parse(valid)).toEqual(valid);
  });

  it('accepts nullable dueInDays and notes plus optional unit', () => {
    const parsed = invoiceDraftSchema.parse({
      ...valid,
      dueInDays: null,
      notes: 'الدفع خلال 30 يوم',
      items: [{ description: 'تصميم', quantity: 2, unitPrice: 500, unit: 'ساعة' }],
    });
    expect(parsed.dueInDays).toBeNull();
    expect(parsed.notes).toBe('الدفع خلال 30 يوم');
  });

  it('rejects unknown fields (schema-as-contract)', () => {
    expect(invoiceDraftSchema.safeParse({ ...valid, totals: 1380 }).success).toBe(false);
  });

  it('rejects a non-SAR currency and negative prices', () => {
    expect(invoiceDraftSchema.safeParse({ ...valid, currency: 'USD' }).success).toBe(false);
    expect(
      invoiceDraftSchema.safeParse({ ...valid, items: [{ description: 'x', quantity: 1, unitPrice: -1 }] }).success,
    ).toBe(false);
  });

  it('lists missing facts via missingFields with a closed enum', () => {
    expect(invoiceDraftSchema.safeParse({ ...valid, missingFields: ['customerName', 'nonsense'] }).success).toBe(false);
    expect(invoiceDraftSchema.parse({ ...valid, missingFields: ['dueInDays'] }).missingFields).toEqual(['dueInDays']);
  });
});
