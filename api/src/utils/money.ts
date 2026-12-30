/**
 * Money handling: every persisted amount is an INTEGER number of halalas
 * (1 SAR = 100 halalas). Floating-point SAR values exist only at the edges:
 * parsing API input and formatting for display. This mirrors storing prices
 * as integer cents and is the only safe way to avoid float drift.
 */

/** Parse a decimal SAR value (number or string like "120.50") into integer halalas,
 * rounding HALF UP to the nearest halala. Throws on malformed input. */
export function sarToHalalas(input: number | string): number {
  const raw = typeof input === 'number' ? String(input) : input.trim();
  if (!/^-?\d+(\.\d{1,3})?$/.test(raw)) {
    throw new Error(`Invalid SAR amount: ${JSON.stringify(input)}`);
  }
  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [wholePart, fracPart = ''] = unsigned.split('.');
  const fracPadded = (fracPart + '00').slice(0, 2); // beyond 2 digits: truncate extra pad logic below
  const remainder = fracPart.length > 2 ? Number(fracPart.slice(2, 3) >= '5' ? 1 : 0) : 0;
  const halalas = Number(wholePart) * 100 + Number(fracPadded) + remainder;
  return negative ? -halalas : halalas;
}

/** Format integer halalas as a fixed 2-decimal SAR string, e.g. 138000 -> "1380.00". */
export function halalasToSarString(halalas: number): string {
  const sign = halalas < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(halalas));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}

/** Integer halalas -> decimal SAR number (display/comparison only, never persisted). */
export function halalasToSar(halalas: number): number {
  return Number(halalasToSarString(halalas));
}

/** True when a value is a safe integer suitable for persisted money fields. */
export function isIntegerMoney(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}
