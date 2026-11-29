import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthInvalidVerificationTokenError } from '@/lib/auth-service';
import { defaultRateLimitStore } from '@/lib/rate-limit';
import { GET, POST } from '../route';

const mockVerifyEmail = vi.fn();

vi.mock('@/lib/auth-service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth-service')>();
  return {
    ...actual,
    verifyEmailWithToken: (...args: unknown[]) => mockVerifyEmail(...args),
  };
});

describe('/api/auth/verify-email Route Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    defaultRateLimitStore.reset();
  });

  it('GET verifies a valid token and returns 200', async () => {
    const token = 'a'.repeat(64);
    mockVerifyEmail.mockResolvedValueOnce({ verified: true, email: 'ananya@example.com' });

    const req = new Request(`http://localhost:3000/api/auth/verify-email?token=${token}`, {
      headers: { 'x-forwarded-for': '203.0.113.22' },
    });

    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ verified: true, email: 'ananya@example.com' });
  });

  it('POST returns 400 when verification token is expired or invalid', async () => {
    mockVerifyEmail.mockRejectedValueOnce(new AuthInvalidVerificationTokenError());

    const req = new Request('http://localhost:3000/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.23' },
      body: JSON.stringify({ token: 'b'.repeat(64) }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe('INVALID_TOKEN');
  });
});
