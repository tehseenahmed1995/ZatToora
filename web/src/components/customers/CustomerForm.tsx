'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { apiFetch, ApiError } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { customerSchema } from '@/lib/zod';

type Values = {
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
};

export default function CustomerForm({
  locale,
  initial,
  customerId,
}: {
  locale: string;
  initial?: Values;
  customerId?: string;
}) {
  const t = useTranslations();
  const tc = useTranslations('customers');
  const router = useRouter();
  const [serverCode, setServerCode] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(customerSchema), defaultValues: initial ?? { name: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setServerCode(null);
    const payload = {
      name: values.name,
      vatNumber: values.vatNumber || undefined,
      email: values.email || undefined,
      phone: values.phone || undefined,
      address: values.address || undefined,
      notes: values.notes || undefined,
    };
    try {
      if (customerId) {
        await apiFetch(`/customers/${customerId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/customers', { method: 'POST', body: JSON.stringify(payload) });
      }
      router.push(`/${locale}/customers`);
      router.refresh();
    } catch (err) {
      setServerCode(err instanceof ApiError ? err.code : 'network');
    }
  });

  const Row = ({ id, label, ltr = false }: { id: keyof Values; label: string; ltr?: boolean }) => (
    <div className="mb-3">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="input" dir={ltr ? 'ltr' : undefined} {...register(id)} />
      {errors[id] ? <p className="mt-1 text-xs text-red-600">{t('errors.VALIDATION_ERROR')}</p> : null}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="card mx-auto w-full max-w-xl" noValidate>
      <h1 className="mb-4 text-xl font-bold">{customerId ? tc('editTitle') : tc('createTitle')}</h1>
      {serverCode ? (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {t(errorKey(serverCode))}
        </p>
      ) : null}
      <Row id="name" label={tc('name')} />
      <Row id="vatNumber" label={tc('vatNumber')} ltr />
      <Row id="email" label={tc('email')} ltr />
      <Row id="phone" label={tc('phone')} ltr />
      <Row id="address" label={tc('address')} />
      <Row id="notes" label={tc('notes')} />
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {tc('save')}
        </button>
        <button type="button" className="btn-ghost" onClick={() => router.push(`/${locale}/customers`)}>
          {tc('cancel')}
        </button>
      </div>
    </form>
  );
}
