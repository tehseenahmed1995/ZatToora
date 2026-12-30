/** Date helpers. All stored dates are UTC; formatting for Arabic/English
 * display happens in the web layer via Intl (see blueprint section 14). */

export function startOfTodayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

export function toIsoString(date: Date): string {
  return date.toISOString();
}
