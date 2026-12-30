import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

/** Shared pagination. Directional chevrons mirror in RTL. */
export default function Pagination({
  basePath,
  query,
  page,
  limit,
  total,
}: {
  basePath: string;
  query: Record<string, string | undefined>;
  page: number;
  limit: number;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;

  const href = (target: number): string => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) params.set(key, value);
    }
    params.set('page', String(target));
    params.set('limit', String(limit));
    return `${basePath}?${params.toString()}`;
  };

  return (
    <nav className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn-ghost">
          <ChevronLeft aria-hidden size={16} className="rtl:rotate-180" />
        </Link>
      ) : (
        <span />
      )}
      <bdi>
        {page} / {pages}
      </bdi>
      {page < pages ? (
        <Link href={href(page + 1)} className="btn-ghost">
          <ChevronRight aria-hidden size={16} className="rtl:rotate-180" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
