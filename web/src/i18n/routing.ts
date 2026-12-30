import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['ar', 'en'],
  defaultLocale: 'ar',
  // Arabic is the default experience; every locale gets an explicit prefix
  // so the language toggle is always predictable.
  localePrefix: 'always',
});
