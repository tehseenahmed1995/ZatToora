/**
 * Intl formatting rules from blueprint section 14:
 *  - Western digits on invoices and money (nu-latn) even in Arabic.
 *  - Gregorian calendar for dates (plain ar-SA defaults to Hijri).
 *  - Latin tokens (numbers, emails) sit in <bdi>/dir="ltr" containers.
 */

export function formatSar(halalas: number, locale: string): string {
  const region = locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-SA';
  return new Intl.NumberFormat(region, { style: 'currency', currency: 'SAR' }).format(halalas / 100);
}

export function formatPlainSar(halalas: number, locale: string): string {
  const region = locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-SA';
  return new Intl.NumberFormat(region, {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(halalas / 100);
}

export function formatDate(iso: string | undefined, locale: string): string {
  if (!iso) return '—';
  const region = locale === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB';
  return new Intl.DateTimeFormat(region, { dateStyle: 'medium' }).format(new Date(iso));
}

export function formatMonth(month: string, locale: string): string {
  const region = locale === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB';
  const [year, mon] = month.split('-');
  return new Intl.DateTimeFormat(region, { month: 'short', year: 'numeric' }).format(
    new Date(Date.UTC(Number(year), Number(mon) - 1, 1)),
  );
}
