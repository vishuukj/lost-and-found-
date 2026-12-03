'use client';

import { useActionState, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Loader2, Mail, MailCheck, Sparkles } from 'lucide-react';
import { signInWithEmailPassword, type CredentialsLoginState } from '@/app/login/actions';

export interface DemoCredentialsHint {
  email: string;
  password: string;
}

interface EmailPasswordAuthFormProps {
  callbackUrl?: string;
  demoCredentials?: DemoCredentialsHint | null;
}

const INITIAL_LOGIN_STATE: CredentialsLoginState = {};

export function EmailPasswordAuthForm({
  callbackUrl,
  demoCredentials,
}: EmailPasswordAuthFormProps) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [loginState, loginFormAction, isLoggingIn] = useActionState(
    signInWithEmailPassword,
    INITIAL_LOGIN_STATE
  );
  const signInFormRef = useRef<HTMLFormElement | null>(null);
  const signInEmailRef = useRef<HTMLInputElement | null>(null);
  const signInPasswordRef = useRef<HTMLInputElement | null>(null);

  // Registration state
  const [fullName, setFullName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [registeredInfo, setRegisteredInfo] = useState<{
    email: string;
    emailDelivered: boolean;
    devVerificationUrl?: string;
  } | null>(null);

  // Resend verification state
  const [resendBusy, setResendBusy] = useState(false);
  const [resendStatus, setResendStatus] = useState<{
    message: string;
    devVerificationUrl?: string;
  } | null>(null);

  const hasMinLen = registerPassword.length >= 8;
  const hasLower = /[a-z]/.test(registerPassword);
  const hasUpper = /[A-Z]/.test(registerPassword);
  const hasDigit = /[0-9]/.test(registerPassword);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRegisterError(null);
    setResendStatus(null);

    if (registerPassword !== confirmPassword) {
      setRegisterError('Passwords do not match.');
      return;
    }

    setRegisterBusy(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: registerEmail.trim(),
          password: registerPassword,
        }),
      });

      const data = (await response.json()) as {
        email?: string;
        emailDelivered?: boolean;
        devVerificationUrl?: string;
        error?: { message?: string };
      };

      if (!response.ok || !data.email) {
        setRegisterError(data.error?.message || 'Unable to create your account. Please try again.');
        setRegisterBusy(false);
        return;
      }

      setRegisteredInfo({
        email: data.email,
        emailDelivered: Boolean(data.emailDelivered),
        devVerificationUrl: data.devVerificationUrl,
      });
      setRegisterBusy(false);
    } catch {
      setRegisterError('Network error while creating your account. Please try again.');
      setRegisterBusy(false);
    }
  }

  async function handleResend(targetEmail: string) {
    setResendBusy(true);
    setResendStatus(null);

    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });

      const data = (await response.json()) as {
        sent?: boolean;
        emailDelivered?: boolean;
        devVerificationUrl?: string;
        error?: { message?: string };
      };

      if (!response.ok) {
        setResendStatus({
          message: data.error?.message || 'Could not resend verification email right now.',
        });
      } else if (data.emailDelivered) {
        setResendStatus({
          message: `A fresh verification link was sent to ${targetEmail}.`,
        });
      } else if (data.devVerificationUrl) {
        setResendStatus({
          message: 'Development mode: email delivery is not configured. Use the link below to verify:',
          devVerificationUrl: data.devVerificationUrl,
        });
      } else {
        setResendStatus({
          message:
            'If an unverified account exists for this email and email delivery (RESEND_API_KEY) is configured, a new link has been sent.',
        });
      }
    } catch {
      setResendStatus({
        message: 'Network error while requesting a new verification link.',
      });
    } finally {
      setResendBusy(false);
    }
  }

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#faf9f6] dark:bg-stone-950 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-900 dark:focus:ring-stone-400';

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Authentication mode"
        className="grid grid-cols-2 p-1 rounded-lg bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          onClick={() => {
            setMode('signin');
            setRegisterError(null);
          }}
          className={`py-2 rounded-md text-xs font-semibold transition-colors ${
            mode === 'signin'
              ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => {
            setMode('register');
            setResendStatus(null);
          }}
          className={`py-2 rounded-md text-xs font-semibold transition-colors ${
            mode === 'register'
              ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
          }`}
        >
          Create Account
        </button>
      </div>

      {mode === 'signin' ? (
        <form ref={signInFormRef} action={loginFormAction} className="space-y-4">
          <input type="hidden" name="callbackUrl" value={callbackUrl ?? ''} />

          {demoCredentials && (
            <div className="p-3.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 text-xs text-stone-800 dark:text-stone-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quick Demo Login (Local Dev)</span>
                </span>
              </div>
              <div className="font-mono text-[11px] bg-white/80 dark:bg-stone-950/70 rounded px-2.5 py-1.5 border border-amber-200/70 dark:border-amber-900/60 space-y-0.5">
                <div>
                  <span className="text-stone-500 dark:text-stone-400">Email:</span>{' '}
                  <span className="select-all font-semibold">{demoCredentials.email}</span>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400">Password:</span>{' '}
                  <span className="select-all font-semibold">{demoCredentials.password}</span>
                </div>
              </div>
              <button
                type="button"
                disabled={isLoggingIn}
                onClick={() => {
                  if (signInEmailRef.current && signInPasswordRef.current) {
                    signInEmailRef.current.value = demoCredentials.email;
                    signInPasswordRef.current.value = demoCredentials.password;
                    signInFormRef.current?.requestSubmit();
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-amber-700 hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500 disabled:opacity-60 text-white transition-colors"
              >
                <span>Use Demo Credentials &amp; Sign In</span>
              </button>
            </div>
          )}

          {loginState.message && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-900 dark:text-red-200 text-xs space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
                <p className="leading-relaxed">{loginState.message}</p>
              </div>

              {loginState.errorCode === 'EmailNotVerified' && loginState.email && (
                <button
                  type="button"
                  disabled={resendBusy}
                  onClick={() => handleResend(loginState.email!)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 border border-red-200 dark:border-red-800 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
                >
                  {resendBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>Resend verification email</span>
                </button>
              )}
            </div>
          )}

          {resendStatus && (
            <div
              role="status"
              className="p-3.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200 text-xs space-y-2"
            >
              <p>{resendStatus.message}</p>
              {resendStatus.devVerificationUrl && (
                <Link
                  href={resendStatus.devVerificationUrl}
                  className="inline-block font-semibold underline break-all"
                >
                  Verify email now
                </Link>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="signin-email"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1"
            >
              Email Address
            </label>
            <input
              ref={signInEmailRef}
              id="signin-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={loginState.email ?? ''}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1"
            >
              Password
            </label>
            <input
              ref={signInPasswordRef}
              id="signin-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white disabled:opacity-60 text-white dark:text-stone-950 shadow-sm transition-colors"
          >
            {isLoggingIn ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign in with Email</span>
            )}
          </button>
        </form>
      ) : registeredInfo ? (
        <div className="p-5 rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-3 text-xs text-teal-950 dark:text-teal-200">
          <div className="flex items-start gap-2.5">
            <MailCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-sm">Verify your email to continue</p>
              <p className="leading-relaxed">
                Account created for <strong>{registeredInfo.email}</strong>.{' '}
                {registeredInfo.emailDelivered
                  ? 'We sent a 24-hour verification link to your inbox. Click it before signing in.'
                  : registeredInfo.devVerificationUrl
                    ? 'Click the verification button below to confirm your email and activate your account:'
                    : 'Configure RESEND_API_KEY and EMAIL_FROM in your deployment environment to deliver verification emails automatically.'}
              </p>
            </div>
          </div>

          {registeredInfo.devVerificationUrl && (
            <div className="pt-1">
              <Link
                href={registeredInfo.devVerificationUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verify Email &amp; Activate Account</span>
              </Link>
            </div>
          )}

          {resendStatus && <p className="font-medium">{resendStatus.message}</p>}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={resendBusy}
              onClick={() => handleResend(registeredInfo.email)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-stone-900 border border-teal-300 dark:border-teal-800 text-teal-900 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-stone-800 transition-colors"
            >
              {resendBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Resend link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRegisteredInfo(null);
                setMode('signin');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-300 hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleRegister} className="space-y-4">
          {registerError && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-900 dark:text-red-200 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
              <p>{registerError}</p>
            </div>
          )}

          <div>
            <label
              htmlFor="register-name"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1"
            >
              Full Name
            </label>
            <input
              id="register-name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Ananya Iyer"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1"
            >
              Email Address
            </label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={registerEmail}
              onChange={(e) => setRegisterEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1"
            >
              Password
            </label>
            <input
              id="register-password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={registerPassword}
              onChange={(e) => setRegisterPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className={inputClass}
            />
            <ul className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-stone-500 dark:text-stone-400">
              <li className={hasMinLen ? 'text-teal-700 dark:text-teal-400 font-medium' : ''}>
                • 8+ characters
              </li>
              <li className={hasUpper ? 'text-teal-700 dark:text-teal-400 font-medium' : ''}>
                • 1 uppercase letter
              </li>
              <li className={hasLower ? 'text-teal-700 dark:text-teal-400 font-medium' : ''}>
                • 1 lowercase letter
              </li>
              <li className={hasDigit ? 'text-teal-700 dark:text-teal-400 font-medium' : ''}>
                • 1 number
              </li>
            </ul>
          </div>

          <div>
            <label
              htmlFor="register-confirm"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1"
            >
              Confirm Password
            </label>
            <input
              id="register-confirm"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={registerBusy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white disabled:opacity-60 text-white dark:text-stone-950 shadow-sm transition-colors"
          >
            {registerBusy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account &amp; Send Verification</span>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
