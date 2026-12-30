import Link from 'next/link';
import { useTranslations } from 'next-intl';
import LocaleSwitch from '@/components/LocaleSwitch';

/** Arabic landing page: hero, features, honest ZATCA scope note, and the
 * demo section (blueprint FR-16). */
export default function LandingPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  const t = useTranslations('landing');
  const tn = useTranslations('nav');

  const features = [
    { title: t('feature1Title'), body: t('feature1Body') },
    { title: t('feature2Title'), body: t('feature2Body') },
    { title: t('feature3Title'), body: t('feature3Body') },
    { title: t('feature4Title'), body: t('feature4Body') },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-10 flex items-center justify-between">
        <span className="text-lg font-bold text-brand-700">{tn('appName')}</span>
        <LocaleSwitch label={tn('language')} />
      </header>

      <section className="mb-12 text-center">
        <p className="mb-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700">{t('badge')}</p>
        <h1 className="mb-4 text-3xl font-bold leading-relaxed md:text-4xl">{t('title')}</h1>
        <p className="mx-auto mb-6 max-w-2xl text-slate-600">{t('subtitle')}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/${locale}/signup`} className="btn-primary">
            {t('ctaPrimary')}
          </Link>
          <Link href={`/${locale}/login`} className="btn-ghost">
            {t('ctaSecondary')}
          </Link>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="mb-4 text-xl font-bold">{t('featuresTitle')}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {features.map((feature) => (
            <article key={feature.title} className="card">
              <h3 className="mb-2 font-bold text-brand-700">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mb-12 rounded-xl border border-amber-300 bg-amber-50 p-5">
        <h2 className="mb-2 font-bold text-amber-900">{t('honestScopeTitle')}</h2>
        <p className="text-sm leading-relaxed text-amber-900">{t('honestScopeBody')}</p>
      </section>

      <section className="card mb-12 bg-brand-50">
        <h2 className="mb-2 text-lg font-bold">{t('demoTitle')}</h2>
        <p className="mb-4 text-sm text-slate-600">{t('demoBody')}</p>
        <Link href={`/${locale}/login`} className="btn-primary">
          {t('ctaSecondary')}
        </Link>
      </section>

      <footer className="border-t border-slate-200 pt-4 text-center text-xs text-slate-500">{t('footer')}</footer>
    </main>
  );
}
