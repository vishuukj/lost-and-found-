import { describe, it, expect, vi, beforeEach } from 'vitest';
import { defaultRateLimitStore } from '@/lib/rate-limit';
import { SECURITY_VERIFICATION_COOKIE } from '@/lib/security-gate';
import { TurnstileServiceUnavailableError } from '@/lib/turnstile';
import { POST } from '../route';

const mockVerifyTurnstile = vi.fn();

vi.mock('@/lib/turnstile', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/turnstile')>();
  return {
    ...actual,
    verifyTurnstileToken: (...args: unknown[]) => mockVerifyTurnstile(...args),
  };
});

describe('/api/security/verify Route Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    defaultRateLimitStore.reset();
  });

  it('sets signed HttpOnly cookie and returns sanitized redirectTo when token is valid', async () => {
    mockVerifyTurnstile.mockResolvedValueOnce({
      success: true,
      hostname: 'localhost',
      errorCodes: [],
    });

    const req = new Request('http://localhost:3000/api/security/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'user-agent': 'Mozilla/5.0 TestBrowser/1.0',
        'x-forwarded-for': '198.51.100.20',
      },
      body: JSON.stringify({
        token: '0.cloudflare-valid-token',
        returnTo: '/items?type=FOUND',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SECURITY_VERIFICATION_COOKIE}=`);
    expect(setCookie.toLowerCase()).toContain('httponly');

    const body = await res.json();
    expect(body.verified).toBe(true);
    expect(body.redirectTo).toBe('/items?type=FOUND');
  });

  it('sanitizes malicious open-redirect returnTo values back to /', async () => {
    mockVerifyTurnstile.mockResolvedValueOnce({
      success: true,
      errorCodes: [],
    });

    const req = new Request('http://localhost:3000/api/security/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '198.51.100.21',
      },
      body: JSON.stringify({
        token: '0.cloudflare-valid-token',
        returnTo: 'https://evil.example/steal',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.redirectTo).toBe('/');
  });

  it('returns 403 when Cloudflare rejects the verification token', async () => {
    mockVerifyTurnstile.mockResolvedValueOnce({
      success: false,
      errorCodes: ['invalid-input-response'],
    });

    const req = new Request('http://localhost:3000/api/security/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '198.51.100.22',
      },
      body: JSON.stringify({
        token: 'invalid-token',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe('VERIFICATION_FAILED');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('returns 400 on missing token and 503 when Turnstile service is unavailable', async () => {
    const badReq = new Request('http://localhost:3000/api/security/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.23' },
      body: JSON.stringify({ token: '' }),
    });
    const badRes = await POST(badReq);
    expect(badRes.status).toBe(400);

    mockVerifyTurnstile.mockRejectedValueOnce(new TurnstileServiceUnavailableError());
    const outageReq = new Request('http://localhost:3000/api/security/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.24' },
      body: JSON.stringify({ token: '0.valid-format' }),
    });
    const outageRes = await POST(outageReq);
    expect(outageRes.status).toBe(503);
  });
});
