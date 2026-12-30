import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { serverFetch } from '@/lib/api.server';
import { formatDate, formatPlainSar } from '@/lib/format';
import InvoiceForm from '@/components/invoice/InvoiceForm';
import InvoiceActions from '@/components/invoice/InvoiceActions';
import StatusBadge from '@/components/invoice/StatusBadge';
import QrImage from '@/components/invoice/QrImage';

interface InvoiceLine {
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  vatRate: number;
  subtotal: number;
  vat: number;
  total: number;
}

interface Invoice {
  id: string;
  status: string;
  baseStatus: 'Draft' | 'Issued' | 'Paid' | 'Cancelled';
  invoiceNumber?: string;
  issueDate?: string;
  dueDate?: string;
  paidAt?: string;
  cancelReason?: string;
  notes?: string;
  customerId: string;
  customerName?: string;
  lines: InvoiceLine[];
  subtotal: number;
  vat: number;
  total: number;
  qrPayload?: string;
  sellerSnapshot?: { nameAr: string; nameEn?: string; vatNumber: string; addressLine: string; city?: string };
  customerSnapshot?: { name: string; vatNumber?: string; email?: string; phone?: string; address?: string };
}

interface CustomerRow {
  _id: string;
  name: string;
}

interface ProductRow {
  _id: string;
  name: string;
  unitPrice: number;
  vatRate: number;
  unit?: string;
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const { locale, id } = params;
  const t = await getTranslations('invoices');
  const invoice = await serverFetch<Invoice>(`/invoices/${id}`);
  const me = await serverFetch<{ user: { role: 'owner' | 'accountant' } }>('/auth/me');

  if (invoice.baseStatus === 'Draft') {
    const [customers, products] = await Promise.all([
      serverFetch<{ items: CustomerRow[] }>('/customers?page=1&limit=100'),
      serverFetch<{ items: ProductRow[] }>('/products?page=1&limit=100'),
    ]);
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <StatusBadge status={invoice.baseStatus} />
          {invoice.customerName ? <span className="text-slate-600">{invoice.customerName}</span> : null}
        </div>
        <InvoiceForm
          locale={locale}
          customers={customers.items.map((customer) => ({ id: customer._id, name: customer.name }))}
          products={products.items.map((product) => ({
            name: product.name,
            unitPrice: product.unitPrice,
            vatRate: product.vatRate,
            unit: product.unit,
          }))}
          initial={{
            id: invoice.id,
            customerId: invoice.customerId,
            dueDate: invoice.dueDate,
            notes: invoice.notes,
            lines: invoice.lines.map((line) => ({
              description: line.description,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              discount: line.discount,
              vatRate: line.vatRate,
            })),
          }}
        />
        <InvoiceActions locale={locale} id={invoice.id} baseStatus={invoice.baseStatus} role={me.user.role} />
      </div>
    );
  }

  const seller = invoice.sellerSnapshot;
  const buyer = invoice.customerSnapshot;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <StatusBadge status={invoice.status} />
          {invoice.invoiceNumber ? (
            <bdi className="text-lg font-bold">{invoice.invoiceNumber}</bdi>
          ) : null}
        </div>
        <Link href={`/${locale}/invoices`} className="btn-ghost no-print">
          {t('backToList')}
        </Link>
      </div>

      <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{t('lockedNote')}</p>

      <InvoiceActions locale={locale} id={invoice.id} baseStatus={invoice.baseStatus} role={me.user.role} />

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-2 font-bold">{t('seller')}</h2>
          <p className="font-medium">{seller?.nameAr}</p>
          {seller?.nameEn ? <p className="text-sm text-slate-600">{seller.nameEn}</p> : null}
          <p>
            <span className="text-sm text-slate-500">{t('vatNumber')}: </span>
            <bdi>{seller?.vatNumber}</bdi>
          </p>
          <p className="text-sm text-slate-600">
            {seller?.addressLine}
            {seller?.city ? ` — ${seller.city}` : ''}
          </p>
        </div>
        <div className="card">
          <h2 className="mb-2 font-bold">{t('buyer')}</h2>
          <p className="font-medium">{buyer?.name ?? invoice.customerName}</p>
          {buyer?.vatNumber ? (
            <p>
              <span className="text-sm text-slate-500">{t('vatNumber')}: </span>
              <bdi>{buyer.vatNumber}</bdi>
            </p>
          ) : null}
          {buyer?.email ? (
            <p>
              <bdi>{buyer.email}</bdi>
            </p>
          ) : null}
          {buyer?.address ? <p className="text-sm text-slate-600">{buyer.address}</p> : null}
        </div>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-3 font-bold">{t('linesTitle')}</h2>
        <table className="table-base">
          <thead>
            <tr>
              <th>{t('description')}</th>
              <th>{t('quantity')}</th>
              <th>{t('unitPriceSar')}</th>
              <th>{t('discountSar')}</th>
              <th>{t('lineSubtotal')}</th>
              <th>{t('vatRate')}</th>
              <th>{t('lineVat')}</th>
              <th>{t('lineTotal')}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, index) => (
              <tr key={index}>
                <td>{line.description}</td>
                <td>
                  <bdi>{line.quantity}</bdi>
                </td>
                <td>
                  <bdi>{formatPlainSar(line.unitPrice, locale)}</bdi>
                </td>
                <td>
                  <bdi>{formatPlainSar(line.discount, locale)}</bdi>
                </td>
                <td>
                  <bdi>{formatPlainSar(line.subtotal, locale)}</bdi>
                </td>
                <td>
                  <bdi>{line.vatRate}%</bdi>
                </td>
                <td>
                  <bdi>{formatPlainSar(line.vat, locale)}</bdi>
                </td>
                <td>
                  <bdi>{formatPlainSar(line.total, locale)}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 ms-auto w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between">
            <span>{t('subtotal')}</span>
            <bdi>{formatPlainSar(invoice.subtotal, locale)}</bdi>
          </div>
          <div className="flex justify-between">
            <span>{t('vatAmount')}</span>
            <bdi>{formatPlainSar(invoice.vat, locale)}</bdi>
          </div>
          <div className="flex justify-between font-bold">
            <span>{t('grandTotal')}</span>
            <bdi>{formatPlainSar(invoice.total, locale)}</bdi>
          </div>
        </div>
      </section>

      <section className="card grid gap-4 md:grid-cols-2">
        <div className="space-y-2 text-sm">
          <p>
            <span className="text-slate-500">{t('issuedOn')}: </span>
            {formatDate(invoice.issueDate, locale)}
          </p>
          <p>
            <span className="text-slate-500">{t('dueOn')}: </span>
            {formatDate(invoice.dueDate, locale)}
          </p>
          {invoice.paidAt ? (
            <p>
              <span className="text-slate-500">{t('paidOn')}: </span>
              {formatDate(invoice.paidAt, locale)}
            </p>
          ) : null}
          {invoice.cancelReason ? (
            <p>
              <span className="text-slate-500">{t('cancelledBecause')}: </span>
              {invoice.cancelReason}
            </p>
          ) : null}
          {invoice.notes ? <p className="text-slate-600">{invoice.notes}</p> : null}
        </div>
        {invoice.qrPayload ? (
          <figure className="flex flex-col items-center gap-2">
            <QrImage payload={invoice.qrPayload} />
            <figcaption className="text-xs text-slate-500">{t('qrCaption')}</figcaption>
          </figure>
        ) : null}
      </section>
    </div>
  );
}
