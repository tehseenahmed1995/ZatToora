import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { TrendingUp, TrendingDown, Clock, AlertCircle } from 'lucide-react';
import { serverFetch } from '@/lib/api.server';
import { formatDate, formatMonth, formatSar } from '@/lib/format';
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

const KPI_META = [
  { key: 'billed',      icon: TrendingUp,   bg: 'bg-brand-50',   icon_color: 'text-brand-600',  val_color: 'text-brand-700'  },
  { key: 'collected',   icon: TrendingUp,   bg: 'bg-emerald-50', icon_color: 'text-emerald-600', val_color: 'text-emerald-700'},
  { key: 'outstanding', icon: Clock,        bg: 'bg-blue-50',    icon_color: 'text-blue-500',    val_color: 'text-blue-700'   },
  { key: 'overdue',     icon: AlertCircle,  bg: 'bg-red-50',     icon_color: 'text-red-500',     val_color: 'text-red-700'    },
] as const;

export default async function DashboardPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  const t  = await getTranslations('dashboard');
  const ti = await getTranslations('invoices');

  const [summary, monthly, recent] = await Promise.all([
    serverFetch<Summary>('/dashboard/summary'),
    serverFetch<{ items: Array<{ month: string; billed: number; collected: number }> }>('/dashboard/monthly'),
    serverFetch<{ items: InvoiceRow[] }>('/invoices?limit=5'),
  ]);

  const kpiValues: Record<string, number> = {
    billed:      summary.billed,
    collected:   summary.collected,
    outstanding: summary.outstanding,
    overdue:     summary.overdueTotal,
  };

  return (
    <div className="space-y-7">
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">{t('title')}</h1>
        <Link href={`/${locale}/invoices/new`} className="btn-primary btn-sm">
          + {ti('new')}
        </Link>
      </div>

      {/* KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_META.map(({ key, icon: Icon, bg, icon_color, val_color }) => (
          <div key={key} className="card flex items-center gap-4">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bg}`}>
              <Icon size={20} aria-hidden className={icon_color} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500">{t(key as Parameters<typeof t>[0])}</p>
              <p className={`mt-0.5 text-xl font-bold ${val_color}`}>
                <bdi>{formatSar(kpiValues[key] ?? 0, locale)}</bdi>
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Chart + status mix */}
      <section className="grid gap-5 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-4 font-semibold text-slate-700">{t('chartTitle')}</h2>
          <MonthlyChart
            data={monthly.items.map((p) => ({
              label:     formatMonth(p.month, locale),
              billed:    formatSar(p.billed,    locale),
              collected: formatSar(p.collected, locale),
            }))}
            labels={{ billed: t('chartBilled'), collected: t('chartCollected') }}
          />
        </div>

        <div className="card">
          <h2 className="mb-4 font-semibold text-slate-700">{t('countsTitle')}</h2>
          <ul className="space-y-3">
            {(['Draft', 'Issued', 'Paid', 'Cancelled'] as const).map((status) => (
              <li key={status} className="flex items-center justify-between">
                <StatusBadge status={status} />
                <span className="text-sm font-semibold text-slate-700">
                  <bdi>{summary.counts[status] ?? 0}</bdi>
                </span>
              </li>
            ))}
            <li className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs text-slate-500">{t('overdueCount')}</span>
              <span className="text-sm font-semibold text-red-600">
                <bdi>{summary.overdueCount}</bdi>
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* Recent invoices */}
      <section className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-700">{t('recentTitle')}</h2>
          <Link href={`/${locale}/invoices`} className="text-xs font-medium text-brand-600 hover:underline">
            {t('viewAll')}
          </Link>
        </div>

        {recent.items.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">{ti('empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{ti('number')}</th>
                  <th>{ti('customer')}</th>
                  <th>{ti('status')}</th>
                  <th>{ti('dueDate')}</th>
                  <th className="text-end">{ti('total')}</th>
                </tr>
              </thead>
              <tbody>
                {recent.items.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/${locale}/invoices/${row.id}`} className="font-medium text-brand-700 hover:underline">
                        <bdi>{row.invoiceNumber ?? ti('draftBadge')}</bdi>
                      </Link>
                    </td>
                    <td className="text-slate-600">{row.customerName ?? '—'}</td>
                    <td><StatusBadge status={row.status} /></td>
                    <td className="text-slate-500">{formatDate(row.dueDate, locale)}</td>
                    <td className="text-end font-medium">
                      <bdi>{formatSar(row.total, locale)}</bdi>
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
