import { describe, it, expect, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '../middleware';
import {
  SECURITY_VERIFICATION_COOKIE,
  createSecurityVerificationCookieValue,
  resolveSecurityGateSecret,
} from '../lib/security-gate';

describe('Security Verification Middleware Gate', () => {
  const originalGateEnabled = process.env.SECURITY_GATE_ENABLED;

  afterEach(() => {
    if (originalGateEnabled === undefined) {
      delete process.env.SECURITY_GATE_ENABLED;
    } else {
      process.env.SECURITY_GATE_ENABLED = originalGateEnabled;
    }
  });

  it('redirects first-time unverified visitors to /security-check with returnTo preserved', async () => {
    process.env.SECURITY_GATE_ENABLED = 'true';

    const req = new NextRequest('http://localhost:3000/items?type=LOST', {
      headers: { 'user-agent': 'Mozilla/5.0 GateTest/1.0' },
    });

    const res = await middleware(req);
    expect(res.status).toBe(307);
    const location = res.headers.get('location');
    expect(location).toBe('http://localhost:3000/security-check?returnTo=%2Fitems%3Ftype%3DLOST');
  });

  it('allows visitors with a valid signed verification cookie through to the requested page', async () => {
    process.env.SECURITY_GATE_ENABLED = 'true';
    const userAgent = 'Mozilla/5.0 GateTest/1.0';
    const secret = resolveSecurityGateSecret();
    const cookie = await createSecurityVerificationCookieValue({
      secret,
      userAgent,
    });

    const req = new NextRequest('http://localhost:3000/report', {
      headers: {
        'user-agent': userAgent,
        cookie: `${SECURITY_VERIFICATION_COOKIE}=${cookie.cookieValue}`,
      },
    });

    const res = await middleware(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it('redirects already-verified visitors away from /security-check to their destination', async () => {
    process.env.SECURITY_GATE_ENABLED = 'true';
    const userAgent = 'Mozilla/5.0 GateTest/1.0';
    const secret = resolveSecurityGateSecret();
    const cookie = await createSecurityVerificationCookieValue({
      secret,
      userAgent,
    });

    const req = new NextRequest('http://localhost:3000/security-check?returnTo=%2Flogin', {
      headers: {
        'user-agent': userAgent,
        cookie: `${SECURITY_VERIFICATION_COOKIE}=${cookie.cookieValue}`,
      },
    });

    const res = await middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/login');
  });

  it('bypasses API health endpoints without requiring a verification cookie', async () => {
    process.env.SECURITY_GATE_ENABLED = 'true';

    const req = new NextRequest('http://localhost:3000/api/health/live');
    const res = await middleware(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });
});
