import { z } from 'zod';
import { logger } from './logger';

export const CLOUDFLARE_SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

const SITEVERIFY_TIMEOUT_MS = 8_000;

const TurnstileSiteverifyResponseSchema = z.object({
  success: z.boolean(),
  challenge_ts: z.string().optional(),
  hostname: z.string().optional(),
  'error-codes': z.array(z.string()).optional().default([]),
  action: z.string().optional(),
  cdata: z.string().optional(),
});

export interface VerifyTurnstileTokenInput {
  token: string;
  secretKey: string;
  remoteIp?: string;
  fetchImpl?: typeof fetch;
}

export interface VerifyTurnstileTokenResult {
  success: boolean;
  hostname?: string;
  errorCodes: string[];
}

export class TurnstileServiceUnavailableError extends Error {
  constructor(message = 'Security verification service is temporarily unavailable.') {
    super(message);
    this.name = 'TurnstileServiceUnavailableError';
  }
}

export async function verifyTurnstileToken(
  input: VerifyTurnstileTokenInput
): Promise<VerifyTurnstileTokenResult> {
  const fetchFn = input.fetchImpl ?? globalThis.fetch;

  const formData = new URLSearchParams();
  formData.set('secret', input.secretKey);
  formData.set('response', input.token);
  if (input.remoteIp && input.remoteIp !== 'unknown-client') {
    formData.set('remoteip', input.remoteIp);
  }

  let response: Response;
  try {
    response = await fetchFn(CLOUDFLARE_SITEVERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
      signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch (error: unknown) {
    logger.error('Failed to reach Cloudflare Turnstile siteverify endpoint', {
      error,
    });
    throw new TurnstileServiceUnavailableError();
  }

  if (!response.ok) {
    logger.error('Cloudflare Turnstile siteverify returned non-OK status', {
      status: response.status,
    });
    throw new TurnstileServiceUnavailableError();
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch (error: unknown) {
    logger.error('Cloudflare Turnstile siteverify returned invalid JSON', {
      error,
    });
    throw new TurnstileServiceUnavailableError();
  }

  const parsed = TurnstileSiteverifyResponseSchema.safeParse(json);
  if (!parsed.success) {
    logger.error('Cloudflare Turnstile siteverify response failed schema validation', {
      issues: parsed.error.issues.map((i) => i.message),
    });
    throw new TurnstileServiceUnavailableError();
  }

  if (!parsed.data.success) {
    logger.warn('Cloudflare Turnstile challenge verification rejected', {
      errorCodes: parsed.data['error-codes'],
    });
  }

  return {
    success: parsed.data.success,
    hostname: parsed.data.hostname,
    errorCodes: parsed.data['error-codes'],
  };
}
