import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileText } from 'lucide-react';
import SignupForm from '@/components/auth/SignupForm';
import LocaleSwitch from '@/components/LocaleSwitch';

export default async function SignupPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  const ta = await getTranslations('auth');
  const tn = await getTranslations('nav');
  return (
    <div className="flex min-h-dvh bg-surface">

      {/* ── Brand panel (desktop) ── */}
      <div className="hidden lg:flex lg:w-5/12 flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 p-12 text-white">
        <div>
          <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
            <FileText size={24} aria-hidden />
          </div>
          <h1 className="mb-3 text-3xl font-extrabold leading-tight">{tn('appName')}</h1>
          <p className="text-brand-100 leading-relaxed text-sm max-w-xs">{ta('brandTagline')}</p>
        </div>
        <p className="text-xs text-brand-200">{ta('brandFooter')}</p>
      </div>

      {/* ── Form panel ── */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between px-6 py-4 lg:justify-end">
          <Link href={`/${locale}`} className="text-base font-bold text-brand-700 lg:hidden">
            {tn('appName')}
          </Link>
          <LocaleSwitch label={tn('language')} />
        </header>

        <div className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-xl">
            <SignupForm locale={locale} />
            <p className="mt-5 text-center text-sm text-slate-500">
              {ta('haveAccount')}{' '}
              <Link href={`/${locale}/login`} className="font-semibold text-brand-700 hover:underline">
                {ta('loginLink')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
