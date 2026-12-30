import { useTranslations } from 'next-intl';

const STYLES: Record<string, string> = {
  Draft: 'bg-slate-100 text-slate-700',
  Issued: 'bg-brand-50 text-brand-700',
  Overdue: 'bg-red-100 text-red-700',
  Paid: 'bg-emerald-100 text-emerald-700',
  Cancelled: 'bg-amber-100 text-amber-800',
};

/** Localized status chip; the Latin-ish status key itself never renders. */
export default function StatusBadge({ status }: { status: string }) {
  const ti = useTranslations('invoices');
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status] ?? STYLES.Draft}`}>
      {ti(status as never)}
    </span>
  );
}
