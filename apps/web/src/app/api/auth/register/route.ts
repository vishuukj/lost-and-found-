import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import type { ApiErrorResponse } from '@lost-found/shared';
import {
  AuthEmailAlreadyExistsError,
  AuthPersistenceError,
  registerWithEmailPassword,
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

export async function POST(request: Request) {
  const clientId = getClientIdentifier(request.headers);
  const rateLimit = defaultRateLimitStore.consume(`auth-register:${clientId}`, {
    limit: 10,
    windowMs: RATE_LIMIT_WINDOW_MS,
  });
  const rateHeaders = buildRateLimitHeaders(rateLimit);

  if (!rateLimit.allowed) {
    return errorResponse(
      'RATE_LIMITED',
      'Too many registration attempts. Please try again in a minute.',
      429,
      rateHeaders
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('INVALID_JSON', 'Request body must be valid JSON.', 400, rateHeaders);
  }

  try {
    const result = await registerWithEmailPassword(body);
    return NextResponse.json(result, {
      status: 201,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        ...rateHeaders,
      },
    });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      const firstIssue = error.issues[0]?.message ?? 'Invalid registration details.';
      return errorResponse('VALIDATION_ERROR', firstIssue, 400, rateHeaders);
    }

    if (error instanceof AuthEmailAlreadyExistsError) {
      return errorResponse('EMAIL_ALREADY_EXISTS', error.message, 409, rateHeaders);
    }

    if (error instanceof AuthPersistenceError) {
      return errorResponse('SERVICE_UNAVAILABLE', error.message, 503, rateHeaders);
    }

    return errorResponse('INTERNAL_ERROR', 'Unable to create account right now.', 500, rateHeaders);
  }
}
