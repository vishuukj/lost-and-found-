import Link from 'next/link';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { ZodError } from 'zod';
import {
  AuthInvalidVerificationTokenError,
  verifyEmailWithToken,
} from '@/lib/auth-service';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ResendVerificationForm } from '@/components/auth/ResendVerificationForm';

export const dynamic = 'force-dynamic';

interface VerifyEmailPageProps {
  searchParams: Promise<{
    token?: string;
  }>;
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { token } = await searchParams;

  let verifiedEmail: string | null = null;
  let errorMessage: string | null = null;

  if (!token) {
    errorMessage = 'Verification token is missing. Please open the full link from your email.';
  } else {
    try {
      const result = await verifyEmailWithToken({ token });
      verifiedEmail = result.email;
    } catch (error: unknown) {
      if (error instanceof ZodError || error instanceof AuthInvalidVerificationTokenError) {
        errorMessage =
          'This verification link is invalid, already used, or expired. Request a new link below.';
      } else {
        errorMessage = 'Unable to verify your email right now. Please try again shortly.';
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md p-6 sm:p-8 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/85 dark:bg-[#191816]/85 backdrop-blur-md shadow-sm text-center space-y-5">
          {verifiedEmail ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl font-bold text-stone-900 dark:text-stone-50">
                  Email Verified
                </h1>
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  Your email address <strong>{verifiedEmail}</strong> is now verified. You can sign
                  in with your email and password to report lost or found belongings.
                </p>
              </div>
              <Link
                href="/login?verified=1"
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 rounded-lg text-sm font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 transition-colors"
              >
                <span>Continue to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl font-bold text-stone-900 dark:text-stone-50">
                  Verification Could Not Be Completed
                </h1>
                <p className="text-sm text-stone-600 dark:text-stone-400">{errorMessage}</p>
              </div>
              <div className="pt-3 border-t border-stone-200 dark:border-stone-800">
                <ResendVerificationForm />
              </div>
              <Link
                href="/login"
                className="inline-block text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
              >
                Return to Sign In
              </Link>
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
