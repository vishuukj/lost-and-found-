import Link from 'next/link';
import Image from 'next/image';
import { AlertCircle, ArrowLeft, CheckCircle2, Compass, Lock, LogOut } from 'lucide-react';
import { auth } from '@/auth';
import { getOAuthProviderStatuses } from '@/lib/auth-providers';
import {
  DEMO_ACCOUNT_EMAIL,
  DEMO_ACCOUNT_PASSWORD,
  isDevDemoEnabled,
} from '@/lib/dev-demo';
import { EmailPasswordAuthForm } from '@/components/auth/EmailPasswordAuthForm';
import { OAuthSignInButtons } from '@/components/auth/OAuthSignInButtons';
import { signOutUser } from '@/app/login/actions';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export const dynamic = 'force-dynamic';

interface LoginPageProps {
  searchParams: Promise<{
    error?: string;
    provider?: string;
    callbackUrl?: string;
    verified?: string;
  }>;
}

function getAuthErrorMessage(error?: string): string | null {
  if (!error) {
    return null;
  }

  switch (error) {
    case 'ProviderNotConfigured':
      return 'Google authentication is not configured yet. Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET in your environment variables and restart the server.';
    case 'AccountDisabled':
      return 'This account has been deactivated. Contact support if you believe this is an error.';
    case 'EmailRequired':
      return 'Google did not share an email address. Please grant email permission to sign in.';
    case 'DatabaseUnavailable':
      return 'Unable to reach MongoDB to complete sign-in. Ensure MongoDB is running and DATABASE_URL is configured.';
    case 'AccessDenied':
      return 'Sign-in was cancelled or access was denied.';
    case 'OAuthAccountNotLinked':
      return 'This email is already associated with another sign-in method. Verify your email or sign in with your existing method.';
    case 'OAuthCallbackError':
    case 'OAuthSignin':
      return 'We could not verify your sign-in with Google. Please check your OAuth redirect URI and try again.';
    case 'Configuration':
      return 'Authentication provider configuration is invalid. Please verify your OAuth environment variables.';
    default:
      return 'Unable to sign in right now. Please try again.';
  }
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const [session, providers] = await Promise.all([
    auth(),
    Promise.resolve(getOAuthProviderStatuses()),
  ]);

  const hasConfiguredOAuth = providers.some((p) => p.configured);
  const demoCredentials = isDevDemoEnabled()
    ? { email: DEMO_ACCOUNT_EMAIL, password: DEMO_ACCOUNT_PASSWORD }
    : null;
  const errorMessage =
    params.error === 'ProviderNotConfigured' && !hasConfiguredOAuth
      ? null
      : getAuthErrorMessage(params.error);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1 flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Lost &amp; Found India</span>
            </Link>

            <div className="flex items-center gap-3 pt-1">
              <div className="w-10 h-10 rounded-lg bg-brand-900 dark:bg-stone-100 text-white dark:text-stone-950 flex items-center justify-center shadow-sm">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
                  Sign in to your account
                </h1>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Use verified email &amp; password or Google to report and recover items.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-7 rounded-xl border border-stone-200/80 dark:border-stone-800/80 bg-white/85 dark:bg-[#191816]/85 backdrop-blur-md shadow-sm space-y-5">
            {params.verified === '1' && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200 text-xs"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-teal-700 dark:text-teal-400" />
                <p>
                  <strong>Email verified!</strong> You can now sign in with your email and password.
                </p>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-900 dark:text-red-200 text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
                <div className="space-y-1">
                  <p className="font-semibold text-xs">Sign-in could not be completed</p>
                  <p className="text-xs leading-relaxed opacity-90">{errorMessage}</p>
                </div>
              </div>
            )}

            {session?.user ? (
              <div className="space-y-5 text-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Authenticated Session Active</span>
                </div>

                <div className="flex flex-col items-center gap-2">
                  {session.user.image && (
                    <Image
                      src={session.user.image}
                      alt={session.user.name || 'User avatar'}
                      width={56}
                      height={56}
                      className="w-14 h-14 rounded-full object-cover border border-stone-200 dark:border-stone-700"
                    />
                  )}
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">
                      {session.user.name || 'Verified User'}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {session.user.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                      Role: {session.user.role}
                    </span>
                    {session.user.provider && (
                      <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold capitalize bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                        via {session.user.provider === 'credentials' ? 'email' : session.user.provider}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <Link
                    href="/report"
                    className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-brand-900 hover:bg-brand-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-950 transition-colors"
                  >
                    Report an Item
                  </Link>
                  <form action={signOutUser} className="flex-1">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <>
                <EmailPasswordAuthForm
                  callbackUrl={params.callbackUrl}
                  demoCredentials={demoCredentials}
                />

                {hasConfiguredOAuth && (
                  <>
                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-stone-200 dark:border-stone-800" />
                      <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-stone-400">
                        or continue with
                      </span>
                      <div className="flex-grow border-t border-stone-200 dark:border-stone-800" />
                    </div>

                    <OAuthSignInButtons providers={providers} callbackUrl={params.callbackUrl} />
                  </>
                )}

                <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex items-start gap-2.5 text-xs text-stone-500 dark:text-stone-400">
                  <Lock className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-400 mt-0.5" />
                  <p className="leading-relaxed">
                    Privacy-first sign-in aligned with India&apos;s DPDP Act. Passwords are salted
                    and scrypt-hashed; OAuth access tokens are never stored.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
