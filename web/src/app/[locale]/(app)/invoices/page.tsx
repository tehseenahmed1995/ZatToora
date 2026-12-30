import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { serverFetch } from '@/lib/api.server';
import { formatDate, formatPlainSar } from '@/lib/format';
import Pagination from '@/components/Pagination';
import StatusBadge from '@/components/invoice/StatusBadge';

interface InvoiceRow {
  id: string;
  status: string;
  baseStatus: string;
  invoiceNumber?: string;
  customerName?: string;
  issueDate?: string;
  dueDate?: string;
  total: number;
}

const STATUSES = ['Draft', 'Issued', 'Paid', 'Cancelled', 'Overdue'] as const;

export default async function InvoicesPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { search?: string; status?: string; from?: string; to?: string; page?: string };
}) {
  const { locale } = params;
  const t = await getTranslations('invoices');
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);
  const limit = 20;
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  for (const key of ['search', 'status', 'from', 'to'] as const) {
    const value = searchParams[key];
    if (value) query.set(key === 'search' ? 'search' : key, value);
  }
  const data = await serverFetch<{ items: InvoiceRow[]; total: number; page: number; limit: number }>(
    `/invoices?${query.toString()}`,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <Link href={`/${locale}/invoices/new`} className="btn-primary">
          {t('new')}
        </Link>
      </div>

      <form method="GET" className="flex flex-wrap max-w-3xl gap-2">
        <input type="search" name="search" defaultValue={searchParams.search ?? ''} className="input flex-1" placeholder={t('search')} aria-label={t('search')} />
        <select name="status" defaultValue={searchParams.status ?? ''} className="input" aria-label={t('status')}>
          <option value="">{t('statusAll')}</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(status as never)}
            </option>
          ))}
        </select>
        <input type="date" name="from" defaultValue={searchParams.from ?? ''} className="input" aria-label={t('issueDate')} />
        <input type="date" name="to" defaultValue={searchParams.to ?? ''} className="input" aria-label={t('dueDate')} />
        <button type="submit" className="btn-ghost">
          {t('search')}
        </button>
      </form>

      <div className="card overflow-x-auto">
        {data.items.length === 0 ? (
          <p className="text-sm text-slate-500">{t('empty')}</p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th>{t('number')}</th>
                <th>{t('customer')}</th>
                <th>{t('status')}</th>
                <th>{t('issueDate')}</th>
                <th>{t('dueDate')}</th>
                <th>{t('total')}</th>
                <th>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link href={`/${locale}/invoices/${row.id}`} className="text-brand-700 underline">
                      <bdi>{row.invoiceNumber ?? t('draftBadge')}</bdi>
                    </Link>
                  </td>
                  <td>{row.customerName ?? '—'}</td>
                  <td>
                    <StatusBadge status={row.status} />
                  </td>
                  <td>{formatDate(row.issueDate, locale)}</td>
                  <td>{formatDate(row.dueDate, locale)}</td>
                  <td>
                    <bdi>{formatPlainSar(row.total, locale)}</bdi>
                  </td>
                  <td>
                    <Link href={`/${locale}/invoices/${row.id}`} className="btn-ghost">
                      {t('view')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination
        basePath={`/${locale}/invoices`}
        query={{ search: searchParams.search, status: searchParams.status, from: searchParams.from, to: searchParams.to }}
        page={data.page}
        limit={data.limit}
        total={data.total}
      />
    </div>
  );
}
