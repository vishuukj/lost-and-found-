'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import type { ApiErrorResponse, SecurityVerificationResponse } from '@lost-found/shared';

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact' | 'flexible';
  appearance?: 'always' | 'execute' | 'interaction-only';
  callback?: (token: string) => void;
  'error-callback'?: (errorCode?: string) => void;
  'expired-callback'?: () => void;
  'timeout-callback'?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-api-script';
const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type GateStatus =
  | 'loading-widget'
  | 'awaiting-challenge'
  | 'verifying-server'
  | 'verified'
  | 'error';

export interface TurnstileSecurityGateProps {
  siteKey: string;
  returnTo: string;
  siteTitle?: string;
}

function SpinningDotsIcon() {
  return (
    <svg
      className="h-7 w-7 animate-spin text-emerald-500"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="16" cy="4" r="2.2" fill="currentColor" fillOpacity="1" />
      <circle cx="24.5" cy="7.5" r="2.2" fill="currentColor" fillOpacity="0.85" />
      <circle cx="28" cy="16" r="2.2" fill="currentColor" fillOpacity="0.7" />
      <circle cx="24.5" cy="24.5" r="2.2" fill="currentColor" fillOpacity="0.55" />
      <circle cx="16" cy="28" r="2.2" fill="currentColor" fillOpacity="0.4" />
      <circle cx="7.5" cy="24.5" r="2.2" fill="currentColor" fillOpacity="0.28" />
      <circle cx="4" cy="16" r="2.2" fill="currentColor" fillOpacity="0.18" />
      <circle cx="7.5" cy="7.5" r="2.2" fill="currentColor" fillOpacity="0.1" />
    </svg>
  );
}

export function TurnstileSecurityGate({
  siteKey,
  returnTo,
  siteTitle = 'Lost & Found India',
}: TurnstileSecurityGateProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const isSubmittingRef = useRef(false);

  const [status, setStatus] = useState<GateStatus>('loading-widget');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitToken = useCallback(
    async (token: string) => {
      if (isSubmittingRef.current) {
        return;
      }
      isSubmittingRef.current = true;
      setStatus('verifying-server');
      setErrorMessage(null);

      try {
        const response = await fetch('/api/security/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token,
            returnTo,
          }),
        });

        if (!response.ok) {
          let message = 'Security verification failed. Please try again.';
          try {
            const errBody = (await response.json()) as ApiErrorResponse;
            if (errBody?.error?.message) {
              message = errBody.error.message;
            }
          } catch {
            // Keep default message
          }
          isSubmittingRef.current = false;
          setStatus('error');
          setErrorMessage(message);
          return;
        }

        const data = (await response.json()) as SecurityVerificationResponse;
        setStatus('verified');
        window.location.replace(data.redirectTo || '/');
      } catch {
        isSubmittingRef.current = false;
        setStatus('error');
        setErrorMessage(
          'Network error while confirming security check. Please check your connection and try again.'
        );
      }
    },
    [returnTo]
  );

  const mountTurnstileWidget = useCallback(() => {
    if (!containerRef.current || !window.turnstile) {
      return;
    }

    if (widgetIdRef.current) {
      try {
        window.turnstile.remove(widgetIdRef.current);
      } catch {
        // Ignore stale widget cleanup errors
      }
      widgetIdRef.current = null;
    }

    setStatus('awaiting-challenge');
    setErrorMessage(null);

    const id = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      theme: 'dark',
      appearance: 'always',
      callback: (token: string) => {
        void submitToken(token);
      },
      'error-callback': () => {
        isSubmittingRef.current = false;
        setStatus('error');
        setErrorMessage(
          'Unable to complete Cloudflare security challenge. Please disable script blockers or click Retry.'
        );
      },
      'expired-callback': () => {
        isSubmittingRef.current = false;
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
        }
      },
      'timeout-callback': () => {
        isSubmittingRef.current = false;
        setStatus('error');
        setErrorMessage('Security verification timed out. Please retry.');
      },
    });

    widgetIdRef.current = id;
  }, [siteKey, submitToken]);

  useEffect(() => {
    let cancelled = false;

    const handleLoad = () => {
      if (!cancelled) {
        mountTurnstileWidget();
      }
    };

    const handleError = () => {
      if (!cancelled) {
        setStatus('error');
        setErrorMessage(
          'Could not load Cloudflare Turnstile security service. Please check your internet connection or ad-blocker settings.'
        );
      }
    };

    if (window.turnstile) {
      mountTurnstileWidget();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = TURNSTILE_SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      script.addEventListener('load', handleLoad);
      script.addEventListener('error', handleError);

      return () => {
        cancelled = true;
        script?.removeEventListener('load', handleLoad);
        script?.removeEventListener('error', handleError);
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore cleanup error
          }
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore cleanup error
        }
        widgetIdRef.current = null;
      }
    };
  }, [mountTurnstileWidget]);

  const handleRetry = () => {
    isSubmittingRef.current = false;
    setErrorMessage(null);

    if (window.turnstile) {
      if (widgetIdRef.current) {
        setStatus('awaiting-challenge');
        window.turnstile.reset(widgetIdRef.current);
      } else {
        mountTurnstileWidget();
      }
    } else {
      const existingScript = document.getElementById(TURNSTILE_SCRIPT_ID);
      existingScript?.remove();
      window.location.reload();
    }
  };

  return (
    <main className="fixed inset-0 z-50 overflow-y-auto bg-black text-zinc-100 selection:bg-amber-500 selection:text-black">
      <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-between px-6 py-12 sm:px-12 sm:pt-32 sm:pb-10">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {siteTitle}
          </h1>

          <h2 className="mt-4 text-xl font-semibold text-zinc-100 sm:text-2xl">
            Performing security verification
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            This website uses a security service to protect against malicious bots. This page is
            displayed while the website verifies you are not a bot.
          </p>

          <div className="mt-8" role="status" aria-live="polite">
            {status === 'loading-widget' && (
              <div className="flex h-[65px] w-[300px] items-center justify-between border border-zinc-600 bg-[#222222] px-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <SpinningDotsIcon />
                  <span className="text-sm font-normal text-zinc-200">Verifying...</span>
                </div>
                <div className="flex flex-col items-end text-[10px] leading-tight text-zinc-400">
                  <span className="font-semibold tracking-wider text-zinc-200">CLOUDFLARE</span>
                  <span className="mt-0.5 text-[9px] text-zinc-400">Security Check</span>
                </div>
              </div>
            )}

            <div
              ref={containerRef}
              className={status === 'loading-widget' ? 'sr-only' : 'min-h-[65px]'}
            />

            {(status === 'verifying-server' || status === 'verified') && (
              <p className="mt-3 text-xs text-emerald-400">
                {status === 'verified'
                  ? 'Verification complete. Redirecting...'
                  : 'Confirming verification...'}
              </p>
            )}

            {status === 'error' && errorMessage && (
              <div
                role="alert"
                className="mt-4 max-w-md rounded border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <p>{errorMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-3 inline-flex items-center gap-1.5 rounded bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry verification
                </button>
              </div>
            )}
          </div>

          <noscript>
            <div className="mt-6 max-w-md rounded border border-amber-500/40 bg-amber-950/40 p-4 text-sm text-amber-200">
              Please enable JavaScript and cookies in your browser to complete the security
              verification and continue to {siteTitle}.
            </div>
          </noscript>
        </div>

        <footer className="mt-16 border-t border-zinc-800/80 pt-5 text-xs text-zinc-500">
          Performance &amp; security verification powered by Cloudflare Turnstile
        </footer>
      </div>
    </main>
  );
}
