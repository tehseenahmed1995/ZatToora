import type { ReactNode } from 'react';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import '../globals.css';

/**
 * Arabic-first font loaded once through next/font (blueprint section 14).
 */
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

/**
 * Root locale layout.
 *
 * lang + dir live on <html> so the whole document mirrors via logical CSS.
 * NextIntlClientProvider is mounted here so every 'use client' component
 * that calls useTranslations() has the context it needs — without it those
 * components crash with "context from NextIntlClientProvider was not found".
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;
  // Load the JSON catalog server-side and hand it to the provider.
  const messages = await getMessages();

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={arabic.variable}>
      <body className="font-sans">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
