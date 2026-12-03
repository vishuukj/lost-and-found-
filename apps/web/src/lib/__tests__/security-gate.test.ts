import { describe, it, expect } from 'vitest';
import {
  CLOUDFLARE_TURNSTILE_TEST_SITE_KEY,
  SecurityGateConfigError,
  createSecurityVerificationCookieValue,
  resolveSecurityGateSecret,
  resolveTurnstileConfig,
  sanitizeReturnToPath,
  shouldBypassSecurityGatePath,
  verifySecurityVerificationCookieValue,
} from '../security-gate';

describe('security-gate utilities', () => {
  it('sanitizes returnTo paths and blocks open redirects and loops', () => {
    expect(sanitizeReturnToPath(undefined)).toBe('/');
    expect(sanitizeReturnToPath('')).toBe('/');
    expect(sanitizeReturnToPath('/items?category=electronics#top')).toBe(
      '/items?category=electronics#top'
    );
    expect(sanitizeReturnToPath('https://attacker.example/phish')).toBe('/');
    expect(sanitizeReturnToPath('//attacker.example/phish')).toBe('/');
    expect(sanitizeReturnToPath('/\\attacker.example')).toBe('/');
    expect(sanitizeReturnToPath('/security-check')).toBe('/');
    expect(sanitizeReturnToPath('/security-check?returnTo=/items')).toBe('/');
  });

  it('bypasses system, API, and static paths while gating application pages', () => {
    expect(shouldBypassSecurityGatePath('/security-check')).toBe(true);
    expect(shouldBypassSecurityGatePath('/api/security/verify')).toBe(true);
    expect(shouldBypassSecurityGatePath('/api/health/live')).toBe(true);
    expect(shouldBypassSecurityGatePath('/_next/static/chunks/main.js')).toBe(true);
    expect(shouldBypassSecurityGatePath('/favicon.ico')).toBe(true);
    expect(shouldBypassSecurityGatePath('/logo.svg')).toBe(true);

    expect(shouldBypassSecurityGatePath('/')).toBe(false);
    expect(shouldBypassSecurityGatePath('/items')).toBe(false);
    expect(shouldBypassSecurityGatePath('/login')).toBe(false);
    expect(shouldBypassSecurityGatePath('/report')).toBe(false);
  });

  it('resolves Turnstile config across development, test, and production environments', () => {
    const devDefault = resolveTurnstileConfig({
      NODE_ENV: 'development',
    } as unknown as NodeJS.ProcessEnv);
    expect(devDefault.enabled).toBe(true);
    expect(devDefault.usingTestKeys).toBe(true);
    expect(devDefault.siteKey).toBe(CLOUDFLARE_TURNSTILE_TEST_SITE_KEY);

    const devDisabled = resolveTurnstileConfig({
      NODE_ENV: 'development',
      SECURITY_GATE_ENABLED: 'false',
    } as unknown as NodeJS.ProcessEnv);
    expect(devDisabled.enabled).toBe(false);

    const prodRealKeys = resolveTurnstileConfig({
      NODE_ENV: 'production',
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: '0x4AAAAAAABBBBBBBBBBBBBB',
      TURNSTILE_SECRET_KEY: '0x4AAAAAAACCCCCCCCCCCCCCCCCCCCCCCC',
    } as unknown as NodeJS.ProcessEnv);
    expect(prodRealKeys.enabled).toBe(true);
    expect(prodRealKeys.usingTestKeys).toBe(false);
    expect(prodRealKeys.siteKey).toBe('0x4AAAAAAABBBBBBBBBBBBBB');

    const prodUnconfiguredRemote = resolveTurnstileConfig({
      NODE_ENV: 'production',
      NEXT_PUBLIC_APP_URL: 'https://lostfoundindia.org',
    } as unknown as NodeJS.ProcessEnv);
    expect(prodUnconfiguredRemote.enabled).toBe(false);
  });

  it('requires strong AUTH_SECRET in remote production when resolving cookie secret', () => {
    expect(() =>
      resolveSecurityGateSecret({
        NODE_ENV: 'production',
        NEXT_PUBLIC_APP_URL: 'https://lostfoundindia.org',
        AUTH_SECRET: 'short',
      } as unknown as NodeJS.ProcessEnv)
    ).toThrow(SecurityGateConfigError);

    const secret = resolveSecurityGateSecret({
      NODE_ENV: 'production',
      NEXT_PUBLIC_APP_URL: 'https://lostfoundindia.org',
      AUTH_SECRET: 'c9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1d0',
    } as unknown as NodeJS.ProcessEnv);
    expect(secret).toContain('lf-security-gate-v1:');
  });

  it('signs and verifies HMAC-SHA256 cookies and rejects tampering, expiry, or UA mismatch', async () => {
    const secret = 'lf-security-gate-v1:test-secret-with-at-least-32-characters-long';
    const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0';
    const nowMs = 1_760_000_000_000;

    const created = await createSecurityVerificationCookieValue({
      secret,
      userAgent,
      nowMs,
      ttlSeconds: 3600,
    });

    expect(
      await verifySecurityVerificationCookieValue({
        cookieValue: created.cookieValue,
        secret,
        userAgent,
        nowMs: nowMs + 60_000,
      })
    ).toBe(true);

    // Expired cookie
    expect(
      await verifySecurityVerificationCookieValue({
        cookieValue: created.cookieValue,
        secret,
        userAgent,
        nowMs: nowMs + 3_601_000,
      })
    ).toBe(false);

    // Different User-Agent
    expect(
      await verifySecurityVerificationCookieValue({
        cookieValue: created.cookieValue,
        secret,
        userAgent: 'curl/8.5.0',
        nowMs: nowMs + 10_000,
      })
    ).toBe(false);

    // Tampered signature
    const tampered = `${created.cookieValue.slice(0, -2)}aa`;
    expect(
      await verifySecurityVerificationCookieValue({
        cookieValue: tampered,
        secret,
        userAgent,
        nowMs: nowMs + 10_000,
      })
    ).toBe(false);
  });
});
