import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import Sidebar from '@/components/Sidebar';
import { serverFetch } from '@/lib/api.server';
import { ApiError } from '@/lib/api.server';

/** Authenticated shell: server-side guard via /auth/me with the session
 * cookie forwarded; failures land on the localized login page. */
export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;
  let authenticated = false;
  try {
    await serverFetch('/auth/me');
    authenticated = true;
  } catch (err) {
    if (!(err instanceof ApiError) || err.code === 'network') {
      console.error('auth guard failed', err);
    }
  }
  if (!authenticated) redirect(`/${locale}/login`);

  const t = await getTranslations('nav');
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <Sidebar locale={locale} appName={t('appName')} />
      <main className="grow p-4 md:p-8">{children}</main>
    </div>
  );
}
