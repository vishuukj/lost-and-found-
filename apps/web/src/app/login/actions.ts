'use server';

import { redirect } from 'next/navigation';
import { AuthError } from 'next-auth';
import {
  LoginWithEmailInputSchema,
  OAuthProviderIdSchema,
  type OAuthProviderId,
} from '@lost-found/shared';
import { signIn, signOut } from '@/auth';
import { isOAuthProviderConfigured } from '@/lib/auth-providers';

export interface CredentialsLoginState {
  errorCode?: string;
  message?: string;
  email?: string;
}

function sanitizeRedirectPath(redirectTo?: string): string {
  if (!redirectTo || !redirectTo.startsWith('/') || redirectTo.startsWith('//')) {
    return '/';
  }
  return redirectTo;
}

export async function signInWithProvider(
  provider: OAuthProviderId,
  redirectTo?: string
): Promise<void> {
  const parsedProvider = OAuthProviderIdSchema.parse(provider);
  const safeRedirect = sanitizeRedirectPath(redirectTo);

  if (!isOAuthProviderConfigured(parsedProvider)) {
    redirect(`/login?error=ProviderNotConfigured&provider=${parsedProvider}`);
  }

  await signIn(parsedProvider, { redirectTo: safeRedirect });
}

export async function signInWithEmailPassword(
  _prevState: CredentialsLoginState,
  formData: FormData
): Promise<CredentialsLoginState> {
  const rawEmail = String(formData.get('email') ?? '');
  const rawPassword = String(formData.get('password') ?? '');
  const rawCallback = String(formData.get('callbackUrl') ?? '');

  const parsed = LoginWithEmailInputSchema.safeParse({
    email: rawEmail,
    password: rawPassword,
  });

  if (!parsed.success) {
    return {
      errorCode: 'ValidationError',
      message: parsed.error.issues[0]?.message ?? 'Please enter a valid email and password.',
      email: rawEmail,
    };
  }

  const safeRedirect = sanitizeRedirectPath(rawCallback || undefined);

  try {
    await signIn('credentials', {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: safeRedirect,
    });
    return {};
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      const errorCode = 'code' in error && typeof error.code === 'string' ? error.code : error.type;

      switch (errorCode) {
        case 'EmailNotVerified':
          return {
            errorCode: 'EmailNotVerified',
            message:
              'Your email address is not verified yet. Check your inbox for the verification link or resend it below.',
            email: parsed.data.email,
          };
        case 'AccountDisabled':
          return {
            errorCode: 'AccountDisabled',
            message: 'This account has been deactivated. Contact support for assistance.',
            email: parsed.data.email,
          };
        case 'DatabaseUnavailable':
          return {
            errorCode: 'DatabaseUnavailable',
            message: 'Unable to reach MongoDB right now. Please try again shortly.',
            email: parsed.data.email,
          };
        default:
          return {
            errorCode: 'InvalidCredentials',
            message: 'Invalid email or password.',
            email: parsed.data.email,
          };
      }
    }

    // Re-throw Next.js redirect errors so successful sign-in navigates cleanly
    throw error;
  }
}

export async function signOutUser(): Promise<void> {
  await signOut({ redirectTo: '/' });
}
