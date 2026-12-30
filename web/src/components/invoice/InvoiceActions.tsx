'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { apiFetch, ApiError } from '@/lib/api';
import { errorKey } from '@/lib/errors';

/** Lifecycle buttons: issue (draft), pay/cancel (issued), delete (draft),
 * print link (issued/paid). Every action re-reads server state afterwards;
 * the UI never trusts optimistic transitions for locked records. */
export default function InvoiceActions({
  locale,
  id,
  baseStatus,
  role,
}: {
  locale: string;
  id: string;
  baseStatus: 'Draft' | 'Issued' | 'Paid' | 'Cancelled';
  role: 'owner' | 'accountant';
}) {
  const t = useTranslations();
  const ti = useTranslations('invoices');
  const router = useRouter();
  const [serverCode, setServerCode] = useState<string | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const call = async (path: string, body?: Record<string, unknown>): Promise<void> => {
    setServerCode(null);
    setBusy(true);
    try {
      await apiFetch(path, { method: 'POST', body: JSON.stringify(body ?? {}) });
      router.refresh();
    } catch (err) {
      setServerCode(err instanceof ApiError ? err.code : 'network');
    } finally {
      setBusy(false);
    }
  };

  const removeDraft = async (): Promise<void> => {
    try {
      await apiFetch(`/invoices/${id}`, { method: 'DELETE' });
      router.push(`/${locale}/invoices`);
      router.refresh();
    } catch (err) {
      setServerCode(err instanceof ApiError ? err.code : 'network');
    }
  };

  return (
    <div className="no-print">
      {serverCode ? (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {t(errorKey(serverCode))}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {baseStatus === 'Draft' ? (
          <>
            <button
              type="button"
              className="btn-primary"
              disabled={busy}
              onClick={() => {
                if (window.confirm(ti('issueConfirm'))) void call(`/invoices/${id}/issue`);
              }}
            >
              {ti('issue')}
            </button>
            <button type="button" className="btn-ghost" disabled={busy} onClick={() => void removeDraft()}>
              {ti('deleteDraft')}
            </button>
          </>
        ) : null}
        {baseStatus === 'Issued' ? (
          <>
            <button
              type="button"
              className="btn-primary"
              disabled={busy}
              onClick={() => void call(`/invoices/${id}/payments`)}
            >
              {ti('pay')}
            </button>
            {role === 'owner' ? (
              <button type="button" className="btn-ghost" onClick={() => setShowCancel((v) => !v)}>
                {ti('cancelInvoice')}
              </button>
            ) : null}
          </>
        ) : null}
        {baseStatus === 'Issued' || baseStatus === 'Paid' ? (
          <Link href={`/${locale}/invoices/${id}/print`} className="btn-ghost">
            {ti('print')}
          </Link>
        ) : null}
      </div>
      {showCancel ? (
        <div className="mt-3 max-w-md">
          <label className="label" htmlFor="cancelReason">
            {ti('cancelReason')}
          </label>
          <textarea
            id="cancelReason"
            className="input"
            rows={2}
            placeholder={ti('cancelReasonPlaceholder')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <button
            type="button"
            className="btn-primary mt-2"
            disabled={busy || reason.trim().length < 3}
            onClick={() => void call(`/invoices/${id}/cancel`, { reason })}
          >
            {ti('cancelInvoice')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
