/**
 * Client-side display math. IMPORTANT (single source of truth): these
 * helpers only power LIVE totals while the user types. The server recomputes
 * every persisted amount in integer halalas (see api/src/services/vat.ts);
 * the UI always renders server-returned totals after saving.
 * Rounding mirrors the server rule: HALF UP to the nearest halala.
 */

export function parseSarToHalalas(value: string | number): number {
  const raw = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return Number.NaN;
  }
  const [whole, frac = ''] = raw.split('.');
  const fracPadded = (frac + '00').slice(0, 2);
  return Number(whole) * 100 + Number(fracPadded);
}

export function halalasToInput(halalas: number): string {
  const abs = Math.trunc(halalas);
  return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export interface LiveLine {
  quantity: number;
  unitPrice: number;
  discount: number;
  vatRate: number;
}

export function liveLineTotals(line: LiveLine): { subtotal: number; vat: number; total: number } {
  const roundHalfUp = (n: number) => Math.floor(n + 0.5);
  const subtotal = roundHalfUp(line.quantity * line.unitPrice - line.discount);
  const vat = roundHalfUp((subtotal * line.vatRate) / 100);
  return { subtotal, vat, total: subtotal + vat };
}
