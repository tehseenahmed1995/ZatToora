import { describe, expect, it } from 'vitest';
import { halalasToSar, halalasToSarString, sarToHalalas } from '../utils/money';
import { computeInvoiceTotals, computeLine, roundHalfUp } from '../services/vat';

describe('money conversion (halalas)', () => {
  it('parses SAR decimals into integer halalas', () => {
    expect(sarToHalalas('120')).toBe(12000);
    expect(sarToHalalas('120.5')).toBe(12050);
    expect(sarToHalalas('120.50')).toBe(12050);
    expect(sarToHalalas(120)).toBe(12000);
  });

  it('rounds a third decimal digit HALF UP to the nearest halala', () => {
    expect(sarToHalalas('120.505')).toBe(12051);
    expect(sarToHalalas('120.504')).toBe(12050);
  });

  it('rejects malformed amounts', () => {
    expect(() => sarToHalalas('abc')).toThrow();
    expect(() => sarToHalalas('12,50')).toThrow();
  });

  it('formats halalas back to fixed 2-decimal SAR strings', () => {
    expect(halalasToSarString(138000)).toBe('1380.00');
    expect(halalasToSarString(5)).toBe('0.05');
    expect(halalasToSarString(0)).toBe('0.00');
    expect(halalasToSar(120000)).toBe(1200);
  });

  it('does NOT inherit binary floating-point drift', () => {
    // 0.1 + 0.2 === 0.30000000000000004 in IEEE-754; halala math must not.
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(sarToHalalas('0.1') + sarToHalalas('0.2')).toBe(sarToHalalas('0.3'));
  });
});

describe('VAT computation', () => {
  it('reproduces the blueprint worked example: 10 hours at 120.00 SAR', () => {
    const line = computeLine({ quantity: 10, unitPrice: sarToHalalas('120'), vatRate: 15 });
    expect(line.subtotal).toBe(120000); // 1,200.00 SAR
    expect(line.vat).toBe(18000); //   180.00 SAR
    expect(line.total).toBe(138000); // 1,380.00 SAR
    const totals = computeInvoiceTotals([line]);
    expect(totals).toEqual({ subtotal: 120000, vat: 18000, total: 138000 });
  });

  it('applies per-line discounts before VAT', () => {
    const line = computeLine({
      quantity: 2,
      unitPrice: sarToHalalas('250'),
      discount: sarToHalalas('100'),
      vatRate: 15,
    });
    expect(line.subtotal).toBe(sarToHalalas('400'));
    expect(line.vat).toBe(sarToHalalas('60'));
    expect(line.total).toBe(sarToHalalas('460'));
  });

  it('rounds VAT HALF UP to the nearest halala', () => {
    // subtotal 33,333 halalas * 15% = 4,999.95 -> 5,000
    expect(roundHalfUp(4999.95)).toBe(5000);
    const line = computeLine({ quantity: 1, unitPrice: 33333, vatRate: 15 });
    expect(line.vat).toBe(5000);
  });

  it('rounds a fractional line subtotal HALF UP (fractional quantities)', () => {
    const line = computeLine({ quantity: 1.5, unitPrice: 1, vatRate: 0 });
    expect(line.subtotal).toBe(2); // 1.5 halalas -> 2
  });

  it('defaults VAT to 15% and supports 0% lines', () => {
    expect(computeLine({ quantity: 1, unitPrice: 100 }).vat).toBe(15);
    expect(computeLine({ quantity: 1, unitPrice: 100, vatRate: 0 }).vat).toBe(0);
  });

  it('sums invoice totals from ROUNDED lines so printed lines always add up', () => {
    const a = computeLine({ quantity: 1, unitPrice: 33333, vatRate: 15 }); // vat 5000
    const b = computeLine({ quantity: 1, unitPrice: 1001, vatRate: 15 }); // vat round(150.15)=150
    const totals = computeInvoiceTotals([a, b]);
    expect(totals.vat).toBe(a.vat + b.vat);
    expect(totals.total).toBe(a.total + b.total);
  });
});
