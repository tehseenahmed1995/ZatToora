'use client';

import Link from 'next/link';

export default function PrintButton({ label, backLabel, locale }: { label: string; backLabel: string; locale: string }) {
  return (
    <div className="no-print mb-4 flex gap-2">
      <button type="button" className="btn-primary" onClick={() => window.print()}>
        {label}
      </button>
      <Link href={`/${locale}/invoices`} className="btn-ghost">
        {backLabel}
      </Link>
    </div>
  );
}
