import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { serverFetch } from '@/lib/api.server';
import Pagination from '@/components/Pagination';

interface Customer {
  _id: string;
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
}

export default async function CustomersPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { search?: string; page?: string; limit?: string };
}) {
  const { locale } = params;
  const t = await getTranslations('customers');
  const search = searchParams.search ?? '';
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);
  const limit = 20;
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) query.set('search', search);
  const data = await serverFetch<{ items: Customer[]; total: number; page: number; limit: number }>(
    `/customers?${query.toString()}`,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <Link href={`/${locale}/customers/new`} className="btn-primary">
          {t('add')}
        </Link>
      </div>

      <form method="GET" className="flex max-w-md gap-2">
        <input type="search" name="search" defaultValue={search} className="input" placeholder={t('search')} aria-label={t('search')} />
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
                <th>{t('name')}</th>
                <th>{t('vatNumber')}</th>
                <th>{t('email')}</th>
                <th>{t('phone')}</th>
                <th>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((customer) => (
                <tr key={customer._id}>
                  <td>{customer.name}</td>
                  <td>
                    {customer.vatNumber ? <bdi>{customer.vatNumber}</bdi> : '—'}
                  </td>
                  <td>
                    {customer.email ? (
                      <bdi>
                        <a href={`mailto:${customer.email}`} className="text-brand-700 underline">
                          {customer.email}
                        </a>
                      </bdi>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{customer.phone ? <bdi>{customer.phone}</bdi> : '—'}</td>
                  <td>
                    <Link href={`/${locale}/customers/${customer._id}`} className="btn-ghost">
                      {t('edit')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination basePath={`/${locale}/customers`} query={{ search }} page={data.page} limit={data.limit} total={data.total} />
    </div>
  );
}
