import Link from 'next/link';
import { useTranslations } from 'next-intl';
import SignupForm from '@/components/auth/SignupForm';
import LocaleSwitch from '@/components/LocaleSwitch';

export default function SignupPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  const ta = useTranslations('auth');
  const tn = useTranslations('nav');
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-10 flex items-center justify-between">
        <span className="text-lg font-bold text-brand-700">{tn('appName')}</span>
        <LocaleSwitch label={tn('language')} />
      </header>
      <SignupForm locale={locale} />
      <p className="mt-4 text-center text-sm text-slate-600">
        {ta('haveAccount')}{' '}
        <Link href={`/${locale}/login`} className="font-medium text-brand-700 underline">
          {ta('loginLink')}
        </Link>
      </p>
    </main>
  );
}
