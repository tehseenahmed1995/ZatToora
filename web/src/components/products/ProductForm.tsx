'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { apiFetch, ApiError } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { productSchema, sarToHalalas } from '@/lib/zod';
import { halalasToInput } from '@/lib/money';

type Values = { name: string; unitPriceSar: string; vatRate: string; unit?: string };

/** SAR input is converted to integer halalas before submission; the API
 * stores money only as halalas. */
export default function ProductForm({
  locale,
  initial,
  productId,
}: {
  locale: string;
  initial?: { name: string; unitPrice: number; vatRate: number; unit?: string };
  productId?: string;
}) {
  const t = useTranslations();
  const tp = useTranslations('products');
  const router = useRouter();
  const [serverCode, setServerCode] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(productSchema),
    defaultValues: initial
      ? {
          name: initial.name,
          unitPriceSar: halalasToInput(initial.unitPrice),
          vatRate: String(initial.vatRate),
          unit: initial.unit,
        }
      : { name: '', unitPriceSar: '', vatRate: '15' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerCode(null);
    const payload = {
      name: values.name,
      unitPrice: sarToHalalas(values.unitPriceSar),
      vatRate: Number(values.vatRate),
      unit: values.unit || undefined,
    };
    try {
      if (productId) {
        await apiFetch(`/products/${productId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/products', { method: 'POST', body: JSON.stringify(payload) });
      }
      router.push(`/${locale}/products`);
      router.refresh();
    } catch (err) {
      setServerCode(err instanceof ApiError ? err.code : 'network');
    }
  });

  return (
    <form onSubmit={onSubmit} className="card mx-auto w-full max-w-xl" noValidate>
      <h1 className="mb-4 text-xl font-bold">{productId ? tp('editTitle') : tp('createTitle')}</h1>
      {serverCode ? (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {t(errorKey(serverCode))}
        </p>
      ) : null}
      <div className="mb-3">
        <label className="label" htmlFor="name">
          {tp('name')}
        </label>
        <input id="name" className="input" {...register('name')} />
        {errors.name ? <p className="mt-1 text-xs text-red-600">{t('errors.VALIDATION_ERROR')}</p> : null}
      </div>
      <div className="mb-3">
        <label className="label" htmlFor="unitPriceSar">
          {tp('unitPrice')}
        </label>
        <input id="unitPriceSar" dir="ltr" inputMode="decimal" className="input" {...register('unitPriceSar')} />
        {errors.unitPriceSar ? (
          <p className="mt-1 text-xs text-red-600">{t('errors.VALIDATION_ERROR')}</p>
        ) : null}
      </div>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="vatRate">
            {tp('vatRate')}
          </label>
          <input id="vatRate" dir="ltr" inputMode="numeric" className="input" {...register('vatRate')} />
        </div>
        <div>
          <label className="label" htmlFor="unit">
            {tp('unit')}
          </label>
          <input id="unit" className="input" {...register('unit')} />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {tp('save')}
        </button>
        <button type="button" className="btn-ghost" onClick={() => router.push(`/${locale}/products`)}>
          {tp('cancel')}
        </button>
      </div>
    </form>
  );
}
