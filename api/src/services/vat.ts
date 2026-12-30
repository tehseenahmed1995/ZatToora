/**
 * VAT calculation - the single source of truth for money math
 * (blueprint section 10.1). Controllers and the UI never recompute
 * persisted totals.
 *
 * Rounding rule: HALF UP to the nearest halala. We use
 * Math.floor(x + 0.5) instead of Math.round(x) so the intent is explicit
 * and half values round away from zero consistently for positive money.
 * All inputs and outputs are integer halalas except quantity and vatRate.
 */

export interface VatLineInput {
  quantity: number;
  /** integer halalas */
  unitPrice: number;
  /** integer halalas */
  discount?: number;
  vatRate?: number;
}

export interface ComputedLine {
  /** integer halalas */
  subtotal: number;
  /** integer halalas */
  vat: number;
  /** integer halalas */
  total: number;
}

export function roundHalfUp(value: number): number {
  return Math.floor(value + 0.5);
}

export function computeLine(input: VatLineInput): ComputedLine {
  const discount = input.discount ?? 0;
  const vatRate = input.vatRate ?? 15;
  if (input.quantity < 0 || input.unitPrice < 0 || discount < 0) {
    throw new Error('Line amounts must be non-negative');
  }
  const subtotal = roundHalfUp(input.quantity * input.unitPrice - discount);
  const vat = roundHalfUp((subtotal * vatRate) / 100);
  return { subtotal, vat, total: subtotal + vat };
}

export interface InvoiceTotals {
  subtotal: number;
  vat: number;
  total: number;
}

/** Invoice totals are the SUM OF ROUNDED LINE VALUES, so the printed lines
 * always add up to the printed totals. */
export function computeInvoiceTotals(lines: ComputedLine[]): InvoiceTotals {
  return lines.reduce<InvoiceTotals>(
    (acc, line) => ({
      subtotal: acc.subtotal + line.subtotal,
      vat: acc.vat + line.vat,
      total: acc.total + line.total,
    }),
    { subtotal: 0, vat: 0, total: 0 },
  );
}
