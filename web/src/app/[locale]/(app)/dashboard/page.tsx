import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { serverFetch } from '@/lib/api.server';
import { formatDate, formatMonth, formatPlainSar } from '@/lib/format';
import MonthlyChart from '@/components/charts/MonthlyChart';
import StatusBadge from '@/components/invoice/StatusBadge';

interface Summary {
  billed: number;
  collected: number;
  outstanding: number;
  overdueTotal: number;
  overdueCount: number;
  counts: Record<string, number>;
}

interface InvoiceRow {
  id: string;
  status: string;
  invoiceNumber?: string;
  customerName?: string;
  dueDate?: string;
  total: number;
}

export default async function DashboardPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  const t = await getTranslations('dashboard');
  const ti = await getTranslations('invoices');

  const summary = await serverFetch<Summary>('/dashboard/summary');
  const monthly = await serverFetch<{ items: Array<{ month: string; billed: number; collected: number }> }>(
    '/dashboard/monthly',
  );
  const recent = await serverFetch<{ items: InvoiceRow[] }>('/invoices?limit=5');

  const kpis = [
    { label: t('billed'), value: formatPlainSar(summary.billed, locale) },
    { label: t('collected'), value: formatPlainSar(summary.collected, locale) },
    { label: t('outstanding'), value: formatPlainSar(summary.outstanding, locale) },
    { label: t('overdue'), value: formatPlainSar(summary.overdueTotal, locale) },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <section className="grid gap-4 md:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card">
            <p className="text-sm text-slate-500">{kpi.label}</p>
            <p className="mt-1 text-xl font-bold">
              <bdi>{kpi.value}</bdi>
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card md:col-span-2">
          <h2 className="mb-3 font-bold">{t('chartTitle')}</h2>
          <MonthlyChart
            data={monthly.items.map((point) => ({
              label: formatMonth(point.month, locale),
              billed: formatPlainSar(point.billed, locale),
              collected: formatPlainSar(point.collected, locale),
            }))}
            labels={{ billed: t('chartBilled'), collected: t('chartCollected') }}
          />
        </div>
        <div className="card">
          <h2 className="mb-3 font-bold">{t('countsTitle')}</h2>
          <ul className="space-y-2 text-sm">
            {(['Draft', 'Issued', 'Paid', 'Cancelled'] as const).map((status) => (
              <li key={status} className="flex items-center justify-between">
                <StatusBadge status={status} />
                <bdi>{summary.counts[status]}</bdi>
              </li>
            ))}
            <li className="flex items-center justify-between border-t border-slate-100 pt-2">
              <span className="text-sm text-slate-500">{t('overdueCount')}</span>
              <bdi>{summary.overdueCount}</bdi>
            </li>
          </ul>
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">{t('recentTitle')}</h2>
        {recent.items.length === 0 ? (
          <p className="text-sm text-slate-500">{ti('empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{ti('number')}</th>
                  <th>{ti('customer')}</th>
                  <th>{ti('status')}</th>
                  <th>{ti('dueDate')}</th>
                  <th>{ti('total')}</th>
                </tr>
              </thead>
              <tbody>
                {recent.items.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/${locale}/invoices/${row.id}`} className="text-brand-700 underline">
                        <bdi>{row.invoiceNumber ?? ti('draftBadge')}</bdi>
                      </Link>
                    </td>
                    <td>{row.customerName ?? '—'}</td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td>{formatDate(row.dueDate, locale)}</td>
                    <td>
                      <bdi>{formatPlainSar(row.total, locale)}</bdi>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
