import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import type { ApiErrorResponse } from '@lost-found/shared';
import {
  AuthInvalidVerificationTokenError,
  AuthPersistenceError,
  verifyEmailWithToken,
} from '@/lib/auth-service';
import {
  buildRateLimitHeaders,
  defaultRateLimitStore,
  getClientIdentifier,
} from '@/lib/rate-limit';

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

async function handleVerify(request: Request, token: unknown) {
  const clientId = getClientIdentifier(request.headers);
  const rateLimit = defaultRateLimitStore.consume(`auth-verify-email:${clientId}`, {
    limit: 20,
    windowMs: RATE_LIMIT_WINDOW_MS,
  });
  const rateHeaders = buildRateLimitHeaders(rateLimit);

  if (!rateLimit.allowed) {
    return errorResponse(
      'RATE_LIMITED',
      'Too many verification attempts. Please wait a minute and try again.',
      429,
      rateHeaders
    );
  }

  try {
    const result = await verifyEmailWithToken({ token });
    return NextResponse.json(result, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        ...rateHeaders,
      },
    });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return errorResponse(
        'VALIDATION_ERROR',
        'Invalid verification token format.',
        400,
        rateHeaders
      );
    }

    if (error instanceof AuthInvalidVerificationTokenError) {
      return errorResponse('INVALID_TOKEN', error.message, 400, rateHeaders);
    }

    if (error instanceof AuthPersistenceError) {
      return errorResponse('SERVICE_UNAVAILABLE', error.message, 503, rateHeaders);
    }

    return errorResponse('INTERNAL_ERROR', 'Unable to verify email right now.', 500, rateHeaders);
  }
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  return handleVerify(request, token);
}

export async function POST(request: Request) {
  let body: { token?: unknown };
  try {
    body = (await request.json()) as { token?: unknown };
  } catch {
    return errorResponse('INVALID_JSON', 'Request body must be valid JSON.', 400);
  }
  return handleVerify(request, body.token);
}
