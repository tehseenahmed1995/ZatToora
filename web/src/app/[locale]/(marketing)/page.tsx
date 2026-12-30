import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileText, Zap, QrCode, Globe } from 'lucide-react';
import LocaleSwitch from '@/components/LocaleSwitch';

export default async function LandingPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  const t  = await getTranslations('landing');
  const tn = await getTranslations('nav');

  const features = [
    { key: 'feature1', Icon: Zap       },
    { key: 'feature2', Icon: FileText  },
    { key: 'feature3', Icon: QrCode    },
    { key: 'feature4', Icon: Globe     },
  ] as const;

  return (
    <div className="flex min-h-dvh flex-col bg-surface">

      {/* ── Topbar ── */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <span className="text-lg font-bold text-brand-700 tracking-tight">{tn('appName')}</span>
          <div className="flex items-center gap-3">
            <LocaleSwitch label={tn('language')} />
            <Link href={`/${locale}/login`} className="btn-ghost btn-sm hidden sm:inline-flex">
              {t('ctaSecondary')}
            </Link>
            <Link href={`/${locale}/signup`} className="btn-primary btn-sm">
              {t('ctaPrimary')}
            </Link>
          </div>
        </div>
      </header>

      <main className="grow">

        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-5 py-24 text-center text-white">
          {/* subtle grid overlay */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'linear-gradient(to right,#fff 1px,transparent 1px),linear-gradient(to bottom,#fff 1px,transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div className="relative mx-auto max-w-3xl">
            <span className="mb-5 inline-block rounded-full bg-white/20 px-4 py-1 text-sm font-medium backdrop-blur-sm">
              {t('badge')}
            </span>
            <h1 className="mb-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t('title')}
            </h1>
            <p className="mx-auto mb-8 max-w-xl text-lg text-brand-100 leading-relaxed">
              {t('subtitle')}
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href={`/${locale}/signup`} className="btn-lg rounded-xl bg-white font-bold text-brand-700 shadow-lg hover:bg-brand-50 transition-colors">
                {t('ctaPrimary')}
              </Link>
              <Link href={`/${locale}/login`} className="btn-lg rounded-xl border-2 border-white/40 bg-white/10 font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition-colors">
                {t('ctaSecondary')}
              </Link>
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section className="mx-auto max-w-6xl px-5 py-20">
          <p className="section-title mb-3 text-center">{t('featuresTitle')}</p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ key, Icon }) => (
              <article key={key} className="card-hover flex flex-col gap-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon size={20} aria-hidden />
                </div>
                <h3 className="font-semibold text-slate-900">
                  {t(`${key}Title` as Parameters<typeof t>[0])}
                </h3>
                <p className="text-sm leading-relaxed text-slate-500">
                  {t(`${key}Body` as Parameters<typeof t>[0])}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* ── Demo CTA strip ── */}
        <section className="bg-brand-700 px-5 py-16 text-center text-white">
          <h2 className="mb-3 text-2xl font-bold">{t('demoTitle')}</h2>
          <p className="mx-auto mb-6 max-w-md text-brand-100">{t('demoBody')}</p>
          <Link href={`/${locale}/login`} className="btn-lg inline-flex rounded-xl bg-white font-bold text-brand-700 shadow hover:bg-brand-50 transition-colors">
            {t('ctaSecondary')}
          </Link>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-100 bg-white py-6 text-center text-xs text-slate-400">
        {t('footer')}
      </footer>
    </div>
  );
}
