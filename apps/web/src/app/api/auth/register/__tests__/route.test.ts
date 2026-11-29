import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthEmailAlreadyExistsError } from '@/lib/auth-service';
import { defaultRateLimitStore } from '@/lib/rate-limit';
import { POST } from '../route';

const mockRegister = vi.fn();

vi.mock('@/lib/auth-service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth-service')>();
  return {
    ...actual,
    registerWithEmailPassword: (...args: unknown[]) => mockRegister(...args),
  };
});

describe('/api/auth/register Route Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    defaultRateLimitStore.reset();
  });

  it('returns 201 when a new email/password account is registered', async () => {
    mockRegister.mockResolvedValueOnce({
      userId: '6740a1b2c3d4e5f607182901',
      email: 'aarav@example.com',
      requiresEmailVerification: true,
      emailDelivered: true,
    });

    const req = new Request('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword1',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.requiresEmailVerification).toBe(true);
  });

  it('returns 409 when email already exists', async () => {
    mockRegister.mockRejectedValueOnce(new AuthEmailAlreadyExistsError());

    const req = new Request('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.11' },
      body: JSON.stringify({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword1',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });
});
