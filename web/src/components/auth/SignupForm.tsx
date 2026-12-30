'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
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

/** VAT/CR/email inputs render dir="ltr" with inputMode hints per the RTL
 * design guide (Latin data stays readable inside an RTL page). */
export default function SignupForm({ locale }: { locale: string }) {
  const t = useTranslations();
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

  const fieldError = (name: keyof Values): string | null => {
    if (errors[name]) return t(fieldKey(name) ?? `fields.${name}`);
    const path = Object.keys(serverFields).find((key) => key.endsWith(`.${name}`));
    return path ? t(errorKey('VALIDATION_ERROR')) : null;
  };

  const Row = ({
    id,
    label,
    ltr = false,
    type = 'text',
    optional = false,
  }: {
    id: keyof Values;
    label: string;
    ltr?: boolean;
    type?: string;
    optional?: boolean;
  }) => (
    <div className="mb-3">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        dir={ltr ? 'ltr' : undefined}
        inputMode={ltr ? 'text' : undefined}        className="input"
        {...register(id, { required: !optional })}
      />
      {fieldError(id) ? <p className="mt-1 text-xs text-red-600">{fieldError(id)}</p> : null}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="card mx-auto w-full max-w-xl" noValidate>
      <h1 className="mb-4 text-xl font-bold">{ta('signupTitle')}</h1>
      {serverCode ? (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {t(errorKey(serverCode))}
        </p>
      ) : null}
      <Row id="name" label={ta('name')} />
      <Row id="email" label={ta('email')} ltr type="email" />
      <Row id="password" label={`${ta('password')} — ${ta('passwordHint')}`} type="password" />
      <Row id="businessNameAr" label={ta('businessNameAr')} />
      <Row id="businessNameEn" label={ta('businessNameEn')} optional />
      <Row id="vatNumber" label={ta('vatNumber')} ltr />
      <Row id="crNumber" label={ta('crNumber')} ltr optional />
      <Row id="addressLine" label={ta('addressLine')} />
      <Row id="city" label={ta('city')} optional />
      <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
        {ta('submitSignup')}
      </button>
    </form>
  );
}
