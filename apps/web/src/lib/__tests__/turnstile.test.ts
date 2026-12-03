import { describe, it, expect, vi } from 'vitest';
import {
  CLOUDFLARE_SITEVERIFY_URL,
  TurnstileServiceUnavailableError,
  verifyTurnstileToken,
} from '../turnstile';

describe('verifyTurnstileToken', () => {
  it('verifies token against Cloudflare siteverify and returns success', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          hostname: 'localhost',
          'error-codes': [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const result = await verifyTurnstileToken({
      token: '0.valid-turnstile-token',
      secretKey: '1x0000000000000000000000000000000AA',
      remoteIp: '203.0.113.42',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(result.success).toBe(true);
    expect(result.hostname).toBe('localhost');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0]?.[0]).toBe(CLOUDFLARE_SITEVERIFY_URL);

    const requestInit = mockFetch.mock.calls[0]?.[1] as RequestInit;
    expect(requestInit.method).toBe('POST');
    expect(String(requestInit.body)).toContain('response=0.valid-turnstile-token');
    expect(String(requestInit.body)).toContain('remoteip=203.0.113.42');
  });

  it('returns success=false with errorCodes when Cloudflare rejects the token', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          'error-codes': ['invalid-input-response'],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const result = await verifyTurnstileToken({
      token: 'bad-token',
      secretKey: 'secret',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(result.success).toBe(false);
    expect(result.errorCodes).toEqual(['invalid-input-response']);
  });

  it('throws TurnstileServiceUnavailableError on network failure or 5xx upstream status', async () => {
    const failingFetch = vi.fn().mockRejectedValueOnce(new Error('ECONNRESET'));
    await expect(
      verifyTurnstileToken({
        token: 'tok',
        secretKey: 'sec',
        fetchImpl: failingFetch as unknown as typeof fetch,
      })
    ).rejects.toThrow(TurnstileServiceUnavailableError);

    const serverErrorFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }));
    await expect(
      verifyTurnstileToken({
        token: 'tok',
        secretKey: 'sec',
        fetchImpl: serverErrorFetch as unknown as typeof fetch,
      })
    ).rejects.toThrow(TurnstileServiceUnavailableError);
  });
});
