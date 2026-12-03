import { z } from 'zod';
import { isPlaceholderSecret } from './env';

export const SECURITY_VERIFICATION_COOKIE = 'lf_security_verified';
export const SECURITY_CHECK_PATH = '/security-check';
export const DEFAULT_SECURITY_VERIFICATION_TTL_SECONDS = 43_200; // 12 hours

/**
 * Official Cloudflare Turnstile dummy testing keys (always pass visible challenge).
 * Used ONLY in local development / non-production environments when real keys are omitted.
 * Docs: https://developers.cloudflare.com/turnstile/troubleshooting/testing/
 */
export const CLOUDFLARE_TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';
export const CLOUDFLARE_TURNSTILE_TEST_SECRET_KEY = '1x0000000000000000000000000000000AA';

const DEV_FALLBACK_COOKIE_SECRET = 'lf-dev-only-security-gate-secret-key-not-for-production-v1';

const SecurityCookiePayloadSchema = z.object({
  v: z.literal(1),
  iat: z.number().int().nonnegative(),
  exp: z.number().int().positive(),
  ua: z.string().regex(/^[a-f0-9]{16}$/),
});

export type SecurityCookiePayload = z.infer<typeof SecurityCookiePayloadSchema>;

export interface TurnstileConfig {
  enabled: boolean;
  siteKey: string;
  secretKey: string;
  usingTestKeys: boolean;
  ttlSeconds: number;
}

export class SecurityGateConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SecurityGateConfigError';
  }
}

function isLocalhostAppUrl(appUrl: string | undefined): boolean {
  if (!appUrl) {
    return false;
  }
  try {
    const parsed = new URL(appUrl);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]'
    );
  } catch {
    return false;
  }
}

function parseTtlSeconds(raw: string | undefined): number {
  if (!raw) {
    return DEFAULT_SECURITY_VERIFICATION_TTL_SECONDS;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 60 || parsed > 604_800) {
    return DEFAULT_SECURITY_VERIFICATION_TTL_SECONDS;
  }
  return parsed;
}

export function resolveTurnstileConfig(env: NodeJS.ProcessEnv = process.env): TurnstileConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const rawEnabled = env.SECURITY_GATE_ENABLED?.trim().toLowerCase();
  const explicitlyDisabled = rawEnabled === 'false' || rawEnabled === '0';
  const explicitlyEnabled = rawEnabled === 'true' || rawEnabled === '1';

  const siteKey = isPlaceholderSecret(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
    ? undefined
    : env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const secretKey = isPlaceholderSecret(env.TURNSTILE_SECRET_KEY)
    ? undefined
    : env.TURNSTILE_SECRET_KEY?.trim();

  const ttlSeconds = parseTtlSeconds(env.SECURITY_VERIFICATION_TTL_SECONDS);

  if (explicitlyDisabled) {
    return {
      enabled: false,
      siteKey: siteKey ?? CLOUDFLARE_TURNSTILE_TEST_SITE_KEY,
      secretKey: secretKey ?? CLOUDFLARE_TURNSTILE_TEST_SECRET_KEY,
      usingTestKeys: !(siteKey && secretKey),
      ttlSeconds,
    };
  }

  if (siteKey && secretKey) {
    return {
      enabled: nodeEnv === 'test' ? explicitlyEnabled : true,
      siteKey,
      secretKey,
      usingTestKeys: false,
      ttlSeconds,
    };
  }

  if (nodeEnv === 'development') {
    return {
      enabled: true,
      siteKey: CLOUDFLARE_TURNSTILE_TEST_SITE_KEY,
      secretKey: CLOUDFLARE_TURNSTILE_TEST_SECRET_KEY,
      usingTestKeys: true,
      ttlSeconds,
    };
  }

  if (nodeEnv === 'test') {
    return {
      enabled: explicitlyEnabled,
      siteKey: CLOUDFLARE_TURNSTILE_TEST_SITE_KEY,
      secretKey: CLOUDFLARE_TURNSTILE_TEST_SECRET_KEY,
      usingTestKeys: true,
      ttlSeconds,
    };
  }

  // Production without configured Turnstile keys: allow official test keys only on localhost
  if (isLocalhostAppUrl(env.NEXT_PUBLIC_APP_URL)) {
    return {
      enabled: true,
      siteKey: CLOUDFLARE_TURNSTILE_TEST_SITE_KEY,
      secretKey: CLOUDFLARE_TURNSTILE_TEST_SECRET_KEY,
      usingTestKeys: true,
      ttlSeconds,
    };
  }

  return {
    enabled: false,
    siteKey: '',
    secretKey: '',
    usingTestKeys: false,
    ttlSeconds,
  };
}

export function resolveSecurityGateSecret(env: NodeJS.ProcessEnv = process.env): string {
  const rawSecret = env.AUTH_SECRET || env.NEXTAUTH_SECRET;
  const cleanSecret = isPlaceholderSecret(rawSecret) ? undefined : rawSecret?.trim();

  if (cleanSecret && cleanSecret.length >= 32) {
    return `lf-security-gate-v1:${cleanSecret}`;
  }

  if (env.NODE_ENV === 'production' && !isLocalhostAppUrl(env.NEXT_PUBLIC_APP_URL)) {
    throw new SecurityGateConfigError(
      'AUTH_SECRET (at least 32 characters) is required to sign security verification cookies in production.'
    );
  }

  return `lf-security-gate-v1:${cleanSecret ?? DEV_FALLBACK_COOKIE_SECRET}`;
}

/**
 * Sanitizes a post-verification redirect target to prevent open-redirect vulnerabilities
 * and redirect loops back into `/security-check`.
 */
export function sanitizeReturnToPath(returnTo?: string | null): string {
  if (!returnTo) {
    return '/';
  }

  const trimmed = returnTo.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '/';
  }

  // Reject control characters or embedded schemes
  if (/[\u0000-\u001F\u007F\\]/.test(trimmed)) {
    return '/';
  }

  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') {
      return '/';
    }

    if (
      parsed.pathname === SECURITY_CHECK_PATH ||
      parsed.pathname.startsWith(`${SECURITY_CHECK_PATH}/`)
    ) {
      return '/';
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
}

const STATIC_ASSET_EXT_PATTERN =
  /\.(?:ico|png|jpg|jpeg|gif|webp|svg|avif|css|js|mjs|map|woff|woff2|ttf|otf|eot|txt|xml|webmanifest)$/i;

export function shouldBypassSecurityGatePath(pathname: string): boolean {
  if (
    pathname === SECURITY_CHECK_PATH ||
    pathname.startsWith(`${SECURITY_CHECK_PATH}/`) ||
    pathname.startsWith('/api/') ||
    pathname === '/api' ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/manifest.webmanifest'
  ) {
    return true;
  }

  return STATIC_ASSET_EXT_PATTERN.test(pathname);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }

  const paddedLength = Math.ceil(input.length / 4) * 4;
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(paddedLength, '=');

  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function computeUserAgentFingerprint(userAgent: string): Promise<string> {
  const normalized = (userAgent || 'unknown-ua').trim().slice(0, 512);
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(normalized)
  );
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    hex += bytes[i]!.toString(16).padStart(2, '0');
  }
  return hex;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export interface CreateSecurityCookieOptions {
  secret: string;
  userAgent: string;
  nowMs?: number;
  ttlSeconds?: number;
}

export interface CreatedSecurityCookie {
  cookieValue: string;
  expiresAt: Date;
  maxAgeSeconds: number;
}

export async function createSecurityVerificationCookieValue(
  options: CreateSecurityCookieOptions
): Promise<CreatedSecurityCookie> {
  const nowSeconds = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const maxAgeSeconds = options.ttlSeconds ?? DEFAULT_SECURITY_VERIFICATION_TTL_SECONDS;
  const expSeconds = nowSeconds + maxAgeSeconds;
  const ua = await computeUserAgentFingerprint(options.userAgent);

  const payload: SecurityCookiePayload = {
    v: 1,
    iat: nowSeconds,
    exp: expSeconds,
    ua,
  };

  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const payloadB64 = bytesToBase64Url(payloadBytes);
  const payloadAsciiBytes = new TextEncoder().encode(payloadB64);

  const key = await importHmacKey(options.secret);
  const signatureBuffer = await globalThis.crypto.subtle.sign('HMAC', key, payloadAsciiBytes);
  const sigB64 = bytesToBase64Url(new Uint8Array(signatureBuffer));

  return {
    cookieValue: `${payloadB64}.${sigB64}`,
    expiresAt: new Date(expSeconds * 1000),
    maxAgeSeconds,
  };
}

export interface VerifySecurityCookieOptions {
  cookieValue: string | undefined | null;
  secret: string;
  userAgent: string;
  nowMs?: number;
}

export async function verifySecurityVerificationCookieValue(
  options: VerifySecurityCookieOptions
): Promise<boolean> {
  const raw = options.cookieValue?.trim();
  if (!raw || raw.length > 2048) {
    return false;
  }

  const dotIndex = raw.indexOf('.');
  if (dotIndex <= 0 || dotIndex !== raw.lastIndexOf('.')) {
    return false;
  }

  const payloadB64 = raw.slice(0, dotIndex);
  const sigB64 = raw.slice(dotIndex + 1);

  const sigBytes = base64UrlToBytes(sigB64);
  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!sigBytes || !payloadBytes) {
    return false;
  }

  try {
    const key = await importHmacKey(options.secret);
    const payloadAsciiBytes = new TextEncoder().encode(payloadB64);
    const signatureValid = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as BufferSource,
      payloadAsciiBytes
    );

    if (!signatureValid) {
      return false;
    }

    const decodedJson = new TextDecoder().decode(payloadBytes);
    const parsed = SecurityCookiePayloadSchema.safeParse(JSON.parse(decodedJson));
    if (!parsed.success) {
      return false;
    }

    const nowSeconds = Math.floor((options.nowMs ?? Date.now()) / 1000);
    if (parsed.data.exp <= nowSeconds) {
      return false;
    }

    const expectedUa = await computeUserAgentFingerprint(options.userAgent);
    return parsed.data.ua === expectedUa;
  } catch {
    return false;
  }
}
