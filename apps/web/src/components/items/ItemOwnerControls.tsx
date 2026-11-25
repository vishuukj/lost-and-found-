'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, RotateCcw, Trash2, XCircle } from 'lucide-react';
import type { ItemStatus } from '@lost-found/shared';

interface ItemOwnerControlsProps {
  itemId: string;
  currentStatus: ItemStatus;
}

export function ItemOwnerControls({ itemId, currentStatus }: ItemOwnerControlsProps) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function updateStatus(nextStatus: 'OPEN' | 'RECOVERED' | 'CLOSED') {
    setError(null);
    setBusyAction(nextStatus);

    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: { message?: string } };
        setError(body.error?.message || 'Unable to update item status.');
        setBusyAction(null);
        return;
      }

      router.refresh();
      setBusyAction(null);
    } catch {
      setError('Network error while updating item status.');
      setBusyAction(null);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Archive and remove this listing from public search?')) {
      return;
    }

    setError(null);
    setBusyAction('DELETE');

    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: { message?: string } };
        setError(body.error?.message || 'Unable to delete this listing.');
        setBusyAction(null);
        return;
      }

      router.push('/items');
      router.refresh();
    } catch {
      setError('Network error while deleting this listing.');
      setBusyAction(null);
    }
  }

  return (
    <div className="p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191816] space-y-3">
      <div>
        <h3 className="text-sm font-bold text-stone-900 dark:text-white">Manage Your Listing</h3>
        <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
          Update the recovery status once the item is returned or archive the report.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2.5">
        {currentStatus !== 'RECOVERED' && (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => updateStatus('RECOVERED')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white transition-colors"
          >
            {busyAction === 'RECOVERED' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>Mark as Recovered</span>
          </button>
        )}

        {currentStatus !== 'CLOSED' && (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => updateStatus('CLOSED')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 disabled:opacity-60 text-stone-800 dark:text-stone-200 transition-colors"
          >
            {busyAction === 'CLOSED' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <XCircle className="w-3.5 h-3.5" />
            )}
            <span>Close Listing</span>
          </button>
        )}

        {currentStatus !== 'OPEN' && (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => updateStatus('OPEN')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-brand-50 hover:bg-brand-100 dark:bg-stone-800 dark:hover:bg-stone-700 disabled:opacity-60 text-brand-900 dark:text-stone-100 transition-colors"
          >
            {busyAction === 'OPEN' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            <span>Reopen</span>
          </button>
        )}

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={handleDelete}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-950 disabled:opacity-60 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-900 transition-colors"
        >
          {busyAction === 'DELETE' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          <span>Remove Listing</span>
        </button>
      </div>
    </div>
  );
}
