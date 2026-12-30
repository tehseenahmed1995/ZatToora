import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { LayoutDashboard, Users, Package, FileText } from 'lucide-react';
import LocaleSwitch from './LocaleSwitch';
import LogoutButton from './LogoutButton';

/** App navigation. Icons are non-directional; the logout chevron mirrors
 * with rtl:rotate-180 (blueprint section 14 icon rules). */
export default function Sidebar({ locale, appName }: { locale: string; appName: string }) {
  const t = useTranslations('nav');
  const items = [
    { href: `/${locale}/dashboard`, label: t('dashboard'), Icon: LayoutDashboard },
    { href: `/${locale}/customers`, label: t('customers'), Icon: Users },
    { href: `/${locale}/products`, label: t('products'), Icon: Package },
    { href: `/${locale}/invoices`, label: t('invoices'), Icon: FileText },
  ];
  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 border-e border-slate-200 bg-white p-4 md:h-dvh md:w-64">
      <Link href={`/${locale}/dashboard`} className="text-lg font-bold text-brand-700">
        {appName}
      </Link>
      <nav className="flex flex-col gap-1" aria-label={t('dashboard')}>
        {items.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-brand-50">
            <Icon aria-hidden size={16} className="me-2 inline-block" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        <LocaleSwitch label={t('language')} />
        <LogoutButton label={t('logout')} locale={locale} />
      </div>
    </aside>
  );
}
