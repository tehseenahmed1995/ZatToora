'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { errorKey, fieldKey } from '@/lib/errors';
import { signupSchema } from '@/lib/zod';

type Values = {
  name: string;
  email: string;
  password: string;
  businessNameAr: string;
  businessNameEn?: string;
  vatNumber: string;
  crNumber?: string;
  addressLine: string;
  city?: string;
};

export default function SignupForm({ locale }: { locale: string }) {
  const t  = useTranslations();
  const ta = useTranslations('auth');
  const router = useRouter();
  const [serverCode, setServerCode] = useState<string | null>(null);
  const [serverFields, setServerFields] = useState<Record<string, string>>({});
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(signupSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setServerCode(null);
    setServerFields({});
    try {
      await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(values) });
      router.refresh();
      router.push(`/${locale}/dashboard`);
    } catch (err) {
      if (err instanceof ApiError) {
        setServerCode(err.code);
        setServerFields(err.fields);
      } else {
        setServerCode('network');
      }
    }
  });

  const fieldErr = (name: keyof Values): string | null => {
    if (errors[name]) return t(fieldKey(name) ?? `fields.${name}`);
    const path = Object.keys(serverFields).find((k) => k.endsWith(`.${name}`));
    return path ? t(errorKey('VALIDATION_ERROR')) : null;
  };

  const Field = ({
    id, label, ltr = false, type = 'text', hint,
  }: { id: keyof Values; label: string; ltr?: boolean; type?: string; hint?: string }) => (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {hint ? <p className="mb-1 text-xs text-slate-400">{hint}</p> : null}
      <input
        id={id}
        type={type}
        dir={ltr ? 'ltr' : undefined}
        autoComplete={type === 'email' ? 'email' : type === 'password' ? 'new-password' : undefined}
        className={`input ${fieldErr(id) ? 'input-error' : ''}`}
        {...register(id)}
      />
      {fieldErr(id) ? <p className="mt-1 text-xs text-red-600">{fieldErr(id)}</p> : null}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{ta('signupTitle')}</h2>
        <p className="mt-1 text-sm text-slate-500">{ta('signupSubtitle')}</p>
      </div>

      {serverCode ? (
        <div role="alert" className="alert-error flex items-start gap-2">
          <span className="mt-0.5 shrink-0">⚠</span>
          <span>{t(errorKey(serverCode))}</span>
        </div>
      ) : null}

      {/* personal */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="name"  label={ta('name')} />
        <Field id="email" label={ta('email')} ltr type="email" />
      </div>
      <Field id="password" label={ta('password')} type="password" hint={ta('passwordHint')} />

      {/* business */}
      <p className="section-title pt-2">{ta('businessSection')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="businessNameAr" label={ta('businessNameAr')} />
        <Field id="businessNameEn" label={ta('businessNameEn')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="vatNumber" label={ta('vatNumber')} ltr hint="15 digits" />
        <Field id="crNumber"  label={ta('crNumber')}  ltr />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="addressLine" label={ta('addressLine')} />
        <Field id="city"        label={ta('city')} />
      </div>

      <button type="submit" className="btn-primary w-full justify-center" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 size={16} aria-hidden className="animate-spin" /> : null}
        {ta('submitSignup')}
      </button>
    </form>
  );
}
