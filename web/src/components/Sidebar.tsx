'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { LayoutDashboard, Users, Package, FileText, ChevronRight } from 'lucide-react';
import LocaleSwitch from './LocaleSwitch';
import LogoutButton from './LogoutButton';

export default function Sidebar({ locale, appName }: { locale: string; appName: string }) {
  const t = useTranslations('nav');
  const pathname = usePathname();

  const items = [
    { href: `/${locale}/dashboard`, label: t('dashboard'), Icon: LayoutDashboard },
    { href: `/${locale}/customers`, label: t('customers'), Icon: Users },
    { href: `/${locale}/products`,  label: t('products'),  Icon: Package },
    { href: `/${locale}/invoices`,  label: t('invoices'),  Icon: FileText },
  ];

  return (
    <aside className="flex w-full shrink-0 flex-col border-e border-slate-100 bg-white md:h-dvh md:w-64 print:hidden">
      {/* Logo */}
      <div className="flex h-16 items-center border-b border-slate-100 px-5">
        <Link href={`/${locale}/dashboard`} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <FileText size={16} aria-hidden />
          </div>
          <span className="text-sm font-bold text-slate-900">{appName}</span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-0.5 p-3 grow" aria-label="main navigation">
        {items.map(({ href, label, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-100
                ${active
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <Icon
                aria-hidden
                size={18}
                className={active ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'}
              />
              <span className="grow">{label}</span>
              {active && (
                <ChevronRight
                  size={14}
                  aria-hidden
                  className="text-brand-400 rtl:rotate-180"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-slate-100 p-3 space-y-1">
        <LocaleSwitch label={t('language')} />
        <LogoutButton label={t('logout')} locale={locale} />
      </div>
    </aside>
  );
}
