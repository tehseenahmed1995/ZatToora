import type { ReactNode } from 'react';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import '../globals.css';

/** Arabic-first font loaded once through next/font (blueprint section 14). */
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

/** lang and dir live on <html> and switch with the active locale; the whole
 * document mirrors because spacing uses logical CSS utilities only. */
export default function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={arabic.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
