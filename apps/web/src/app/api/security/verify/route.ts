import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
  VerifySecurityChallengeInputSchema,
  type ApiErrorResponse,
  type SecurityVerificationResponse,
} from '@lost-found/shared';
import {
  buildRateLimitHeaders,
  defaultRateLimitStore,
  getClientIdentifier,
} from '@/lib/rate-limit';
import {
  SECURITY_VERIFICATION_COOKIE,
  SecurityGateConfigError,
  createSecurityVerificationCookieValue,
  resolveSecurityGateSecret,
  resolveTurnstileConfig,
  sanitizeReturnToPath,
} from '@/lib/security-gate';
import {
  TurnstileServiceUnavailableError,
  verifyTurnstileToken,
} from '@/lib/turnstile';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const RATE_LIMIT_WINDOW_MS = 60_000;

function errorResponse(
  code: string,
  message: string,
  status: number,
  extraHeaders: Record<string, string> = {}
) {
  const body: ApiErrorResponse = { error: { code, message } };
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      ...extraHeaders,
    },
  });
}

export async function POST(request: Request) {
  const clientId = getClientIdentifier(request.headers);
  const rateLimit = defaultRateLimitStore.consume(`security-verify:${clientId}`, {
    limit: 20,
    windowMs: RATE_LIMIT_WINDOW_MS,
  });
  const rateHeaders = buildRateLimitHeaders(rateLimit);

  if (!rateLimit.allowed) {
    return errorResponse(
      'RATE_LIMITED',
      'Too many verification attempts. Please wait a moment and try again.',
      429,
      rateHeaders
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse('INVALID_JSON', 'Request body must be valid JSON.', 400, rateHeaders);
  }

  try {
    const input = VerifySecurityChallengeInputSchema.parse(rawBody);
    const turnstileConfig = resolveTurnstileConfig();

    if (!turnstileConfig.secretKey) {
      return errorResponse(
        'SERVICE_UNAVAILABLE',
        'Security verification is not configured on this server.',
        503,
        rateHeaders
      );
    }

    const verification = await verifyTurnstileToken({
      token: input.token,
      secretKey: turnstileConfig.secretKey,
      remoteIp: clientId,
    });

    if (!verification.success) {
      return errorResponse(
        'VERIFICATION_FAILED',
        'Security verification could not be confirmed. Please complete the check again.',
        403,
        rateHeaders
      );
    }

    const secret = resolveSecurityGateSecret();
    const userAgent = request.headers.get('user-agent') ?? '';
    const signedCookie = await createSecurityVerificationCookieValue({
      secret,
      userAgent,
      ttlSeconds: turnstileConfig.ttlSeconds,
    });

    const redirectTo = sanitizeReturnToPath(input.returnTo);
    const payload: SecurityVerificationResponse = {
      verified: true,
      redirectTo,
      expiresAt: signedCookie.expiresAt.toISOString(),
    };

    const response = NextResponse.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        ...rateHeaders,
      },
    });

    response.cookies.set({
      name: SECURITY_VERIFICATION_COOKIE,
      value: signedCookie.cookieValue,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: signedCookie.maxAgeSeconds,
    });

    return response;
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      const firstIssue = error.issues[0]?.message ?? 'Invalid verification request.';
      return errorResponse('VALIDATION_ERROR', firstIssue, 400, rateHeaders);
    }

    if (
      error instanceof TurnstileServiceUnavailableError ||
      error instanceof SecurityGateConfigError
    ) {
      return errorResponse('SERVICE_UNAVAILABLE', error.message, 503, rateHeaders);
    }

    logger.error('Unexpected error during security challenge verification', { error });
    return errorResponse(
      'INTERNAL_ERROR',
      'Unable to complete security verification right now.',
      500,
      rateHeaders
    );
  }
}
