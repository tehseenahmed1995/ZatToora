'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { Languages } from 'lucide-react';

/** Locale toggle: swaps the first path segment and remembers the choice in
 * the NEXT_LOCALE cookie for a year (blueprint FR-15). */
export default function LocaleSwitch({ label }: { label: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (): void => {
    const next = locale === 'ar' ? 'en' : 'ar';
    const segments = pathname.split('/');
    segments[1] = next;
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000`;
    router.push(segments.join('/'));
  };

  return (
    <button type="button" onClick={switchLocale} className="btn-ghost" aria-label={label}>
      <Languages aria-hidden className="ms-1 inline-block" size={16} />
      <span>{label}</span>
    </button>
  );
}
