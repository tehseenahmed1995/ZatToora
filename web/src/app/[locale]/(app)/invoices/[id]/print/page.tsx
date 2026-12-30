import { getTranslations } from 'next-intl/server';
import { serverFetch } from '@/lib/api.server';
import { formatDate, formatPlainSar } from '@/lib/format';
import QrImage from '@/components/invoice/QrImage';
import PrintButton from '@/components/invoice/PrintButton';
import StatusBadge from '@/components/invoice/StatusBadge';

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
  invoiceNumber?: string;
  issueDate?: string;
  dueDate?: string;
  paidAt?: string;
  cancelReason?: string;
  notes?: string;
  lines: InvoiceLine[];
  subtotal: number;
  vat: number;
  total: number;
  qrPayload?: string;
  sellerSnapshot?: { nameAr: string; nameEn?: string; vatNumber: string; addressLine: string; city?: string };
  customerSnapshot?: { name: string; vatNumber?: string; email?: string; phone?: string; address?: string };
}

/** Print/PDF sheet: all Phase-1-style fields with Western digits, plus the
 * TLV QR. Save-as-PDF uses the browser print dialog (no headless browser). */
export default async function InvoicePrintPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const { locale, id } = params;
  const t = await getTranslations('invoices');
  const invoice = await serverFetch<Invoice>(`/invoices/${id}`);
  const seller = invoice.sellerSnapshot;
  const buyer = invoice.customerSnapshot;

  return (
    <div className="mx-auto max-w-3xl">
      <PrintButton label={t('print')} backLabel={t('backToList')} locale={locale} />

      <article className="print-sheet card space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-xl font-bold">{seller?.nameAr}</h1>
            {seller?.nameEn ? <p className="text-sm text-slate-600">{seller.nameEn}</p> : null}
            <p className="mt-1 text-sm">
              {t('vatNumber')}: <bdi>{seller?.vatNumber}</bdi>
            </p>
            <p className="text-sm text-slate-600">
              {seller?.addressLine}
              {seller?.city ? ` — ${seller.city}` : ''}
            </p>
          </div>
          <div className="text-end">
            <p className="mb-1">
              <StatusBadge status={invoice.status} />
            </p>
            {invoice.invoiceNumber ? <bdi className="text-lg font-bold">{invoice.invoiceNumber}</bdi> : null}
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-2">
          <div>
            <h2 className="mb-1 text-sm font-bold text-slate-500">{t('buyer')}</h2>
            <p className="font-medium">{buyer?.name}</p>
            {buyer?.vatNumber ? (
              <p className="text-sm">
                {t('vatNumber')}: <bdi>{buyer.vatNumber}</bdi>
              </p>
            ) : null}
            {buyer?.email ? (
              <p className="text-sm">
                <bdi>{buyer.email}</bdi>
              </p>
            ) : null}
            {buyer?.phone ? (
              <p className="text-sm">
                <bdi>{buyer.phone}</bdi>
              </p>
            ) : null}
            {buyer?.address ? <p className="text-sm text-slate-600">{buyer.address}</p> : null}
          </div>
          <div className="space-y-1 text-sm md:text-end">
            <p>
              {t('issuedOn')}: {formatDate(invoice.issueDate, locale)}
            </p>
            <p>
              {t('dueOn')}: {formatDate(invoice.dueDate, locale)}
            </p>
            {invoice.paidAt ? (
              <p>
                {t('paidOn')}: {formatDate(invoice.paidAt, locale)}
              </p>
            ) : null}
          </div>
        </section>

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

        <section className="flex flex-wrap items-start justify-between gap-6">
          <div className="w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <span>{t('subtotal')}</span>
              <bdi>{formatPlainSar(invoice.subtotal, locale)}</bdi>
            </div>
            <div className="flex justify-between">
              <span>{t('vatAmount')}</span>
              <bdi>{formatPlainSar(invoice.vat, locale)}</bdi>
            </div>
            <div className="flex justify-between text-base font-bold">
              <span>{t('grandTotal')}</span>
              <bdi>{formatPlainSar(invoice.total, locale)}</bdi>
            </div>
            {invoice.cancelReason ? (
              <p className="mt-2 text-slate-600">
                {t('cancelledBecause')}: {invoice.cancelReason}
              </p>
            ) : null}
            {invoice.notes ? <p className="text-slate-600">{invoice.notes}</p> : null}
          </div>
          {invoice.qrPayload ? (
            <figure className="flex flex-col items-center gap-2">
              <QrImage payload={invoice.qrPayload} size={180} />
              <figcaption className="text-xs text-slate-500">{t('qrCaption')}</figcaption>
            </figure>
          ) : null}
        </section>
      </article>
    </div>
  );
}
