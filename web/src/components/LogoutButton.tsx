'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export default function LogoutButton({ label, locale }: { label: string; locale: string }) {
  const router = useRouter();
  const logout = async (): Promise<void> => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } finally {
      router.push(`/${locale}/login`);
      router.refresh();
    }
  };
  return (
    <button type="button" onClick={() => void logout()} className="btn-ghost w-full justify-start">
      <LogOut aria-hidden size={16} className="rtl:rotate-180" />
      <span>{label}</span>
    </button>
  );
}
