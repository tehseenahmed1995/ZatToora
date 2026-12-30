'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { halalasToInput, liveLineTotals, parseSarToHalalas } from '@/lib/money';
import { invoiceFormSchema, sarToHalalas } from '@/lib/zod';
import { formatPlainSar } from '@/lib/format';

export interface ProductOption {
  name: string;
  unitPrice: number;
  vatRate: number;
  unit?: string;
}

type LineValues = {
  description: string;
  quantity: string;
  unitPriceSar: string;
  discountSar: string;
  vatRate: string;
};

type Values = {
  customerId: string;
  dueDate?: string;
  notes?: string;
  lines: LineValues[];
};

/** Invoice draft editor. LIVE totals use client math for instant feedback,
 * but the server is authoritative: after saving, the UI renders the totals
 * computed in halalas by the API. */
export default function InvoiceForm({
  locale,
  customers,
  products,
  initial,
}: {
  locale: string;
  customers: Array<{ id: string; name: string }>;
  products: ProductOption[];
  initial?: {
    id: string;
    customerId: string;
    dueDate?: string;
    notes?: string;
    lines: Array<{
      description: string;
      quantity: number;
      unitPrice: number;
      discount: number;
      vatRate: number;
    }>;
  };
}) {
  const t = useTranslations();
  const ti = useTranslations('invoices');
  const router = useRouter();
  const [serverCode, setServerCode] = useState<string | null>(null);

  const defaults: Values = initial
    ? {
        customerId: initial.customerId,
        dueDate: initial.dueDate ? initial.dueDate.slice(0, 10) : undefined,
        notes: initial.notes,
        lines: initial.lines.map((line) => ({
          description: line.description,
          quantity: String(line.quantity),
          unitPriceSar: halalasToInput(line.unitPrice),
          discountSar: halalasToInput(line.discount),
          vatRate: String(line.vatRate),
        })),
      }
    : {
        customerId: customers[0]?.id ?? '',
        lines: [
          {
            description: '',
            quantity: '1',
            unitPriceSar: '',
            discountSar: '0',
            vatRate: '15',
          },
        ],
      };

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(invoiceFormSchema), defaultValues: defaults });
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  const lines = watch('lines');

  const totals = useMemo(() => {
    let subtotal = 0;
    let vat = 0;
    let total = 0;
    for (const line of lines ?? []) {
      const unitPrice = parseSarToHalalas(line.unitPriceSar || '0');
      const discount = parseSarToHalalas(line.discountSar || '0');
      const quantity = Number(line.quantity || '0');
      const vatRate = Number(line.vatRate || '0');
      if ([unitPrice, discount, quantity, vatRate].some((n) => Number.isNaN(n) || n < 0)) continue;
      const computed = liveLineTotals({ quantity, unitPrice, discount, vatRate });
      subtotal += computed.subtotal;
      vat += computed.vat;
      total += computed.total;
    }
    return { subtotal, vat, total };
  }, [lines]);

  const applyProduct = (index: number, name: string): void => {
    const product = products.find((p) => p.name === name);
    if (!product) return;
    setValue(`lines.${index}.description`, product.name);
    setValue(`lines.${index}.unitPriceSar`, halalasToInput(product.unitPrice));
    setValue(`lines.${index}.vatRate`, String(product.vatRate));
  };

  const onSubmit = handleSubmit(async (values) => {
    setServerCode(null);
    const payload = {
      customerId: values.customerId,
      dueDate: values.dueDate ? new Date(`${values.dueDate}T00:00:00Z`).toISOString() : undefined,
      notes: values.notes || undefined,
      lines: values.lines.map((line) => ({
        description: line.description,
        quantity: Number(line.quantity),
        unitPrice: sarToHalalas(line.unitPriceSar),
        discount: sarToHalalas(line.discountSar || '0'),
        vatRate: Number(line.vatRate),
      })),
    };
    try {
      const saved = initial
        ? await apiFetch<{ id: string }>(`/invoices/${initial.id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ id: string }>('/invoices', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      router.push(`/${locale}/invoices/${saved.id}`);
      router.refresh();
    } catch (err) {
      setServerCode(err instanceof ApiError ? err.code : 'network');
    }
  });

  return (
    <form onSubmit={onSubmit} className="card mx-auto w-full max-w-4xl" noValidate>
      <h1 className="mb-4 text-xl font-bold">
        {initial ? ti('formEditTitle') : ti('formTitle')}
      </h1>
      {serverCode ? (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {t(errorKey(serverCode))}
        </p>
      ) : null}

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <div>
          <label className="label" htmlFor="customerId">
            {ti('customer')}
          </label>
          <select id="customerId" className="input" {...register('customerId', { required: true })}>
            <option value="">{ti('selectCustomer')}</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
          {errors.customerId ? (
            <p className="mt-1 text-xs text-red-600">{t('errors.VALIDATION_ERROR')}</p>
          ) : null}
        </div>
        <div>
          <label className="label" htmlFor="dueDate">
            {ti('dueDate')}
          </label>
          <input id="dueDate" type="date" className="input" {...register('dueDate')} />
        </div>
        <div>
          <label className="label" htmlFor="notes">
            {ti('notes')}
          </label>
          <input id="notes" className="input" {...register('notes')} />
        </div>
      </div>

      <fieldset className="mb-4">
        <legend className="label">{ti('lines')}</legend>
        <div className="space-y-3">
          {fields.map((field, index) => (
            <div key={field.id} className="grid items-end gap-2 rounded-lg border border-slate-200 p-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <label className="label" htmlFor={`desc-${index}`}>
                  {ti('description')}
                </label>
                <select
                  id={`product-${index}`}
                  className="input mb-2"
                  defaultValue=""
                  onChange={(event) => applyProduct(index, event.target.value)}
                  aria-label={ti('description')}
                >
                  <option value="">—</option>
                  {products.map((product) => (
                    <option key={product.name} value={product.name}>
                      {product.name}
                    </option>
                  ))}
                </select>
                <input id={`desc-${index}`} className="input" {...register(`lines.${index}.description`)} />
              </div>
              <div className="md:col-span-1">
                <label className="label" htmlFor={`qty-${index}`}>
                  {ti('quantity')}
                </label>
                <input
                  id={`qty-${index}`}
                  dir="ltr"
                  inputMode="decimal"
                  className="input"
                  {...register(`lines.${index}.quantity`)}
                />
              </div>
              <div className="md:col-span-2">
                <label className="label" htmlFor={`price-${index}`}>
                  {ti('unitPriceSar')}
                </label>
                <input
                  id={`price-${index}`}
                  dir="ltr"
                  inputMode="decimal"
                  className="input"
                  {...register(`lines.${index}.unitPriceSar`)}
                />
              </div>
              <div className="md:col-span-2">
                <label className="label" htmlFor={`discount-${index}`}>
                  {ti('discountSar')}
                </label>
                <input
                  id={`discount-${index}`}
                  dir="ltr"
                  inputMode="decimal"
                  className="input"
                  {...register(`lines.${index}.discountSar`)}
                />
              </div>
              <div className="md:col-span-1">
                <label className="label" htmlFor={`vat-${index}`}>
                  {ti('vatRate')}
                </label>
                <input
                  id={`vat-${index}`}
                  dir="ltr"
                  inputMode="numeric"
                  className="input"
                  {...register(`lines.${index}.vatRate`)}
                />
              </div>
              <div className="md:col-span-2 flex items-end justify-end">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => remove(index)}
                  aria-label={ti('removeLine')}
                  disabled={fields.length === 1}
                >
                  <Trash2 aria-hidden size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn-ghost mt-3"
          onClick={() =>
            append({ description: '', quantity: '1', unitPriceSar: '', discountSar: '0', vatRate: '15' })
          }
        >
          <Plus aria-hidden size={16} />
          {ti('addLine')}
        </button>
      </fieldset>

      <div className="ms-auto mb-4 w-full max-w-xs space-y-1 rounded-lg bg-brand-50 p-3 text-sm">
        <div className="flex justify-between">
          <span>{ti('subtotal')}</span>
          <bdi>{formatPlainSar(totals.subtotal, locale)}</bdi>
        </div>
        <div className="flex justify-between">
          <span>{ti('vatAmount')}</span>
          <bdi>{formatPlainSar(totals.vat, locale)}</bdi>
        </div>
        <div className="flex justify-between font-bold">
          <span>{ti('grandTotal')}</span>
          <bdi>{formatPlainSar(totals.total, locale)}</bdi>
        </div>
      </div>

      <button type="submit" className="btn-primary" disabled={isSubmitting}>
        {initial ? ti('updateDraft') : ti('saveDraft')}
      </button>
    </form>
  );
}
