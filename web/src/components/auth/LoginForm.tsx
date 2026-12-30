'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { errorKey, fieldKey } from '@/lib/errors';
import { loginSchema } from '@/lib/zod';

type Values = { email: string; password: string };

export default function LoginForm({ locale }: { locale: string }) {
  const t  = useTranslations();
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
      router.refresh();
      router.push(`/${locale}/dashboard`);
    } catch (err) {
      setServerCode(err instanceof ApiError ? err.code : 'network');
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{ta('loginTitle')}</h2>
        <p className="mt-1 text-sm text-slate-500">{ta('loginSubtitle')}</p>
      </div>

      {serverCode ? (
        <div role="alert" className="alert-error flex items-start gap-2">
          <span className="mt-0.5 shrink-0">⚠</span>
          <span>{t(errorKey(serverCode))}</span>
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="email">{ta('email')}</label>
        <input
          id="email"
          type="email"
          dir="ltr"
          inputMode="email"
          autoComplete="email"
          className={`input ${errors.email ? 'input-error' : ''}`}
          {...register('email')}
        />
        {errors.email ? (
          <p className="mt-1 text-xs text-red-600">{t(fieldKey('email') ?? 'fields.email')}</p>
        ) : null}
      </div>

      <div>
        <label className="label" htmlFor="password">{ta('password')}</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className={`input ${errors.password ? 'input-error' : ''}`}
          {...register('password')}
        />
      </div>

      <button type="submit" className="btn-primary w-full justify-center" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 size={16} aria-hidden className="animate-spin" /> : null}
        {ta('submitLogin')}
      </button>
    </form>
  );
}
