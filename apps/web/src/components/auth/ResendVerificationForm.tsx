'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Loader2, Mail } from 'lucide-react';

export function ResendVerificationForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devUrl, setDevUrl] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setDevUrl(null);

    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await response.json()) as {
        emailDelivered?: boolean;
        devVerificationUrl?: string;
        error?: { message?: string };
      };

      if (!response.ok) {
        setMessage(data.error?.message || 'Unable to resend verification link right now.');
      } else if (data.emailDelivered) {
        setMessage('A new verification link has been sent to your email address.');
      } else if (data.devVerificationUrl) {
        setMessage('Development mode: click below to verify your email.');
        setDevUrl(data.devVerificationUrl);
      } else {
        setMessage(
          'If an unverified account exists for that email, a fresh verification link will be delivered once email delivery is configured.'
        );
      }
    } catch {
      setMessage('Network error while requesting a new link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 text-left">
      <label
        htmlFor="resend-email"
        className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
      >
        Request a new verification link
      </label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id="resend-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="flex-1 px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#faf9f6] dark:bg-stone-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-900"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white disabled:opacity-60 text-white dark:text-stone-950 transition-colors shrink-0"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
          <span>Resend Link</span>
        </button>
      </div>
      {message && (
        <p role="status" className="text-xs text-stone-600 dark:text-stone-300">
          {message}
        </p>
      )}
      {devUrl && (
        <Link href={devUrl} className="inline-block text-xs font-semibold text-teal-700 underline">
          Verify Email Now (Dev Link)
        </Link>
      )}
    </form>
  );
}
