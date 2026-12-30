'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { apiFetch, ApiError } from '@/lib/api';
import { errorKey, fieldKey } from '@/lib/errors';
import { loginSchema } from '@/lib/zod';

type Values = { email: string; password: string };

/** Client component: React Hook Form + shared Zod schema calls the API;
 * error codes map to localized messages, never raw server strings. */
export default function LoginForm({ locale }: { locale: string }) {
  const t = useTranslations();
  const ta = useTranslations('auth');
  const router = useRouter();
  const [serverCode, setServerCode] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setServerCode(null);
    try {
      await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(values) });
      router.push(`/${locale}/dashboard`);
      router.refresh();
    } catch (err) {
      setServerCode(err instanceof ApiError ? err.code : 'network');
    }
  });

  return (
    <form onSubmit={onSubmit} className="card mx-auto w-full max-w-md" noValidate>
      <h1 className="mb-4 text-xl font-bold">{ta('loginTitle')}</h1>
      {serverCode ? (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {t(errorKey(serverCode))}
        </p>
      ) : null}
      <div className="mb-3">
        <label className="label" htmlFor="email">
          {ta('email')}
        </label>
        <input id="email" type="email" dir="ltr" inputMode="email" className="input" {...register('email')} />
        {errors.email ? <p className="mt-1 text-xs text-red-600">{t(fieldKey('email') ?? 'fields.email')}</p> : null}
      </div>
      <div className="mb-4">
        <label className="label" htmlFor="password">
          {ta('password')}
        </label>
        <input id="password" type="password" className="input" {...register('password')} />
      </div>
      <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
        {ta('submitLogin')}
      </button>
    </form>
  );
}
