import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { serverFetch } from '@/lib/api.server';
import { formatPlainSar } from '@/lib/format';
import Pagination from '@/components/Pagination';

interface Product {
  _id: string;
  name: string;
  unitPrice: number;
  vatRate: number;
  unit?: string;
}

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { search?: string; page?: string };
}) {
  const { locale } = params;
  const t = await getTranslations('products');
  const search = searchParams.search ?? '';
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);
  const limit = 20;
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) query.set('search', search);
  const data = await serverFetch<{ items: Product[]; total: number; page: number; limit: number }>(
    `/products?${query.toString()}`,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <Link href={`/${locale}/products/new`} className="btn-primary">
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
                <th>{t('unitPrice')}</th>
                <th>{t('unit')}</th>
                <th>{t('vatRate')}</th>
                <th>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((product) => (
                <tr key={product._id}>
                  <td>{product.name}</td>
                  <td>
                    <bdi>{formatPlainSar(product.unitPrice, locale)}</bdi>
                  </td>
                  <td>{product.unit ?? '—'}</td>
                  <td>
                    <bdi>{product.vatRate}%</bdi>
                  </td>
                  <td>
                    <Link href={`/${locale}/products/${product._id}`} className="btn-ghost">
                      {t('edit')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination basePath={`/${locale}/products`} query={{ search }} page={data.page} limit={data.limit} total={data.total} />
    </div>
  );
}
